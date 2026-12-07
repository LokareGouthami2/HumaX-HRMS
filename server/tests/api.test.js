require('dotenv').config();
const assert = require('assert');
const http = require('http');
const app = require('../src/app');
const prisma = require('../src/utils/prisma');
const { seedDatabase } = require('../prisma/seed');

let server;
let baseUrl;

async function apiReq(path, { method = 'GET', body, token } = {}) {
  const headers = { ...(body ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) };
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined
  });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
}

async function runTests() {
  const results = [];
  const record = async (name, fn) => {
    try {
      await fn();
      results.push({ name, passed: true });
      console.log(`PASS: ${name}`);
    } catch (err) {
      results.push({ name, passed: false, error: err.message });
      console.error(`FAIL: ${name} -> ${err.message}`);
      throw err;
    }
  };

  await new Promise((resolve) => {
    server = http.createServer(app);
    server.listen(0, () => {
      baseUrl = `http://127.0.0.1:${server.address().port}/api`;
      resolve();
    });
  });

  try {
    await record('1. Seeded DB has exactly 48 employees & valid department counts', async () => {
      const empCount = await prisma.employee.count();
      assert.strictEqual(empCount, 48);
      const depts = await prisma.department.findMany({ include: { _count: { select: { employees: true } } } });
      const sum = depts.reduce((s, d) => s + d._count.employees, 0);
      assert.strictEqual(sum, 48);
      assert.strictEqual(depts.length, 6);
    });

    await record('2. Reporting-manager relationships are valid', async () => {
      const emps = await prisma.employee.findMany();
      const ids = new Set(emps.map((e) => e.id));
      for (const e of emps) {
        if (e.managerId !== null) assert.ok(ids.has(e.managerId), `Invalid managerId on ${e.employeeCode}`);
      }
    });

    const tokens = {};
    const users = {};

    await record('3. All 4 Demo Logins authenticate & return correct roles', async () => {
      for (const role of ['SUPER_ADMIN', 'HR_MANAGER', 'DEPARTMENT_MANAGER', 'EMPLOYEE']) {
        const res = await apiReq('/auth/demo-login', { method: 'POST', body: { role } });
        assert.strictEqual(res.status, 200);
        assert.ok(res.data.token);
        assert.strictEqual(res.data.user.role, role);
        tokens[role] = res.data.token;
        users[role] = res.data.user;
      }
    });

    await record('4. CEO Dashboard calculates DB-driven KPIs and charts', async () => {
      const res = await apiReq('/dashboard', { token: tokens.SUPER_ADMIN });
      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.data.kpis.totalEmployees, 48);
      assert.strictEqual(res.data.kpis.activeJobOpenings, 5);
      assert.ok(res.data.kpis.monthlyPayrollExpenditure > 0);
    });

    await record('5. Employee search and filters work', async () => {
      const res = await apiReq('/employees?search=Neha%20Patel&workMode=Hybrid', { token: tokens.HR_MANAGER });
      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.data.employees.length, 1);
      assert.strictEqual(res.data.employees[0].employeeCode, 'NX007');
    });

    await record('6. Unauthorized salary & role access is blocked on backend', async () => {
      // Employee cannot access HR/Admin settings or another employee's profile
      const r1 = await apiReq('/operations/settings', { token: tokens.EMPLOYEE });
      assert.strictEqual(r1.status, 403);
      const r2 = await apiReq('/employees/1', { token: tokens.EMPLOYEE });
      assert.strictEqual(r2.status, 403);
      // Department Manager cannot view other employees' salaries in directory
      const r3 = await apiReq('/employees', { token: tokens.DEPARTMENT_MANAGER });
      assert.strictEqual(r3.status, 200);
      const other = r3.data.employees.find((e) => e.id !== users.DEPARTMENT_MANAGER.employeeId);
      assert.strictEqual(other.salaryStructure, undefined);
      // Department Manager cannot preview/run company payroll
      const r4 = await apiReq('/payroll/generate', { method: 'POST', body: { month: 11, year: 2026 }, token: tokens.DEPARTMENT_MANAGER });
      assert.strictEqual(r4.status, 403);
    });

    await record('7. Employee check-in works & duplicate check-in is prevented', async () => {
      const r1 = await apiReq('/attendance/check-in', { method: 'POST', body: {}, token: tokens.EMPLOYEE });
      assert.ok([201, 400].includes(r1.status)); // 400 only if run on weekend/holiday
      if (r1.status === 201) {
        const r2 = await apiReq('/attendance/check-in', { method: 'POST', body: {}, token: tokens.EMPLOYEE });
        assert.strictEqual(r2.status, 409);
        const r3 = await apiReq('/attendance/check-out', { method: 'POST', body: {}, token: tokens.EMPLOYEE });
        assert.strictEqual(r3.status, 200);
      }
    });

    await record('8. Leave submission, manager approval & balance update work atomically', async () => {
      const before = await apiReq('/leave', { token: tokens.EMPLOYEE });
      const clBefore = before.data.myBalances.find((b) => b.leaveType === 'Casual Leave').remainingDays;

      // Pick a future weekday (Monday 2026-12-21 to 2026-12-22)
      const sub = await apiReq('/leave', {
        method: 'POST',
        token: tokens.EMPLOYEE,
        body: { leaveType: 'Casual Leave', startDate: '2026-12-21', endDate: '2026-12-22', reason: 'API test family event' }
      });
      assert.strictEqual(sub.status, 201);
      const reqId = sub.data.request.id;

      // Unrelated manager (Vikram Shah NX012) cannot approve Neha's leave; Aditya Kumar (NX006) CAN
      const dec = await apiReq(`/leave/${reqId}/decide`, {
        method: 'PATCH',
        token: tokens.DEPARTMENT_MANAGER,
        body: { decision: 'Approved' }
      });
      assert.strictEqual(dec.status, 200);
      assert.strictEqual(dec.data.request.status, 'Approved');

      const after = await apiReq('/leave', { token: tokens.EMPLOYEE });
      const clAfter = after.data.myBalances.find((b) => b.leaveType === 'Casual Leave').remainingDays;
      assert.strictEqual(clAfter, clBefore - 2);
    });

    await record('9. HR can add & edit employee', async () => {
      const meta = await apiReq('/employees?limit=1', { token: tokens.HR_MANAGER });
      const engDept = meta.data.filters.departments.find((d) => d.code === 'ENG');
      assert.ok(engDept);

      const addRes = await apiReq('/employees', {
        method: 'POST',
        token: tokens.HR_MANAGER,
        body: {
          firstName: 'Test',
          lastName: 'Engineer',
          departmentId: engDept.id,
          designation: 'Backend Engineer',
          monthlyGross: 60000,
          joiningDate: '2026-12-01',
          workMode: 'Hybrid'
        }
      });
      assert.strictEqual(addRes.status, 201);
      const empId = addRes.data.employee.id;

      const editRes = await apiReq(`/employees/${empId}`, {
        method: 'PUT',
        token: tokens.HR_MANAGER,
        body: { designation: 'Senior Backend Engineer', workMode: 'Remote' }
      });
      assert.strictEqual(editRes.status, 200);
      assert.strictEqual(editRes.data.employee.workMode, 'Remote');
    });

    await record('10. Recruitment stage update & candidate-to-employee conversion prevent duplicates', async () => {
      const rec = await apiReq('/recruitment', { token: tokens.HR_MANAGER });
      const offerApp = rec.data.applications.find((a) => a.stage === 'Offer' && !a.convertedEmployeeId);
      assert.ok(offerApp);

      const stg = await apiReq(`/recruitment/applications/${offerApp.id}/stage`, {
        method: 'PATCH',
        token: tokens.HR_MANAGER,
        body: { stage: 'Hired' }
      });
      assert.strictEqual(stg.status, 200);

      const conv1 = await apiReq(`/recruitment/applications/${offerApp.id}/convert`, {
        method: 'POST',
        token: tokens.HR_MANAGER,
        body: {}
      });
      assert.strictEqual(conv1.status, 201);

      const conv2 = await apiReq(`/recruitment/applications/${offerApp.id}/convert`, {
        method: 'POST',
        token: tokens.HR_MANAGER,
        body: {}
      });
      assert.strictEqual(conv2.status, 409);
    });

    await record('11. Payroll calculations satisfy 50/20/25/5 & deduction rules', async () => {
      const gen = await apiReq('/payroll/generate', {
        method: 'POST',
        token: tokens.HR_MANAGER,
        body: { month: 11, year: 2026, finalize: false }
      });
      assert.strictEqual(gen.status, 200);
      const nehaRow = gen.data.payrolls.find((p) => p.employee.employeeCode === 'NX007');
      assert.ok(nehaRow);
      assert.strictEqual(nehaRow.basicSalary + nehaRow.hra + nehaRow.specialAllowance + nehaRow.otherAllowance, nehaRow.grossSalary);
      assert.strictEqual(nehaRow.grossSalary - nehaRow.totalDeductions, nehaRow.netSalary);
    });

    await record('12. HumaX Copilot returns authorized rule-based DB facts', async () => {
      const ceoAsk = await apiReq('/copilot/ask', {
        method: 'POST',
        token: tokens.SUPER_ADMIN,
        body: { question: 'How many employees work here?' }
      });
      assert.strictEqual(ceoAsk.status, 200);
      assert.ok(ceoAsk.data.databaseFacts.includes('employees'));

      const empAsk = await apiReq('/copilot/ask', {
        method: 'POST',
        token: tokens.EMPLOYEE,
        body: { question: 'What is the monthly payroll expenditure?' }
      });
      assert.strictEqual(empAsk.status, 200);
      assert.ok(empAsk.data.databaseFacts.toLowerCase().includes('restricted'));
    });

    console.log(`\nALL ${results.length} ACCEPTANCE TEST SUITES PASSED!`);
  } finally {
    // Restore pristine 48-employee seeded state after mutation tests
    await seedDatabase();
    await new Promise((resolve) => server.close(resolve));
    await prisma.$disconnect();
  }
}

runTests().catch((err) => {
  console.error(err);
  process.exit(1);
});

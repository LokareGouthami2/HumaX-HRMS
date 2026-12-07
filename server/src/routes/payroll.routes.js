const express = require('express');
const { z } = require('zod');
const prisma = require('../utils/prisma');
const { authenticate, authorizeRoles } = require('../middleware/auth');
const { countWorkingDaysInMonth, calculateMonthlyPayroll, getISTDateParts } = require('../utils/hrHelpers');
const { logAudit } = require('../utils/audit');

const router = express.Router();
router.use(authenticate);

router.get('/', async (req, res, next) => {
  try {
    const { month, year } = req.query;
    const role = req.user.role;
    const { year: curYear, month: curMonth } = getISTDateParts(new Date());

    // Strict salary confidentiality: DEPARTMENT_MANAGER and EMPLOYEE only see their own payslips!
    const canManagePayroll = ['SUPER_ADMIN', 'HR_MANAGER'].includes(role);
    const where = {};
    if (!canManagePayroll) {
      where.employeeId = req.user.employeeId;
    } else {
      if (month) where.month = Number(month);
      if (year) where.year = Number(year);
    }

    const payrolls = await prisma.payroll.findMany({
      where,
      include: {
        employee: {
          select: {
            id: true,
            employeeCode: true,
            fullName: true,
            designation: true,
            joiningDate: true,
            workMode: true,
            department: { select: { id: true, code: true, name: true } }
          }
        }
      },
      orderBy: [{ year: 'desc' }, { month: 'desc' }, { employee: { employeeCode: 'asc' } }],
      take: 300
    });

    let departmentAnalytics = [];
    if (canManagePayroll) {
      const targetY = Number(year) || curYear;
      const targetM = Number(month) || (curMonth === 1 ? 12 : curMonth - 1);
      const monthRows = await prisma.payroll.findMany({
        where: { year: targetY, month: targetM },
        include: { employee: { include: { department: true } } }
      });
      const deptMap = new Map();
      for (const r of monthRows) {
        const dName = r.employee.department.name;
        if (!deptMap.has(dName)) deptMap.set(dName, { department: dName, gross: 0, net: 0, headcount: 0 });
        const d = deptMap.get(dName);
        d.gross += r.grossSalary;
        d.net += r.netSalary;
        d.headcount += 1;
      }
      departmentAnalytics = Array.from(deptMap.values());
    }

    res.json({
      canManagePayroll,
      disclaimer: 'All payroll figures are illustrative demonstration calculations only and do not represent statutory Indian payroll compliance.',
      payrolls,
      departmentAnalytics
    });
  } catch (err) {
    next(err);
  }
});

router.post('/generate', authorizeRoles('SUPER_ADMIN', 'HR_MANAGER'), async (req, res, next) => {
  try {
    const schema = z.object({
      month: z.coerce.number().int().min(1).max(12),
      year: z.coerce.number().int().min(2023).max(2030),
      finalize: z.boolean().default(false)
    });
    const { month, year, finalize } = schema.parse(req.body);

    const monthEnd = `${year}-${String(month).padStart(2, '0')}-${String(new Date(Date.UTC(year, month, 0)).getUTCDate()).padStart(2, '0')}`;
    const monthStart = `${year}-${String(month).padStart(2, '0')}-01`;

    const [holidays, employees, unpaidLeaves] = await Promise.all([
      prisma.holiday.findMany(),
      prisma.employee.findMany({
        where: {
          employmentStatus: { not: 'Inactive' },
          joiningDate: { lte: monthEnd }
        },
        include: { salaryStructure: true, department: true }
      }),
      prisma.leaveRequest.findMany({
        where: {
          leaveType: 'Unpaid Leave',
          status: 'Approved',
          startDate: { lte: monthEnd },
          endDate: { gte: monthStart }
        }
      })
    ]);

    const holidaySet = new Set(holidays.map((h) => h.date));
    const workingDays = countWorkingDaysInMonth(year, month, holidaySet);

    const unpaidMap = new Map();
    for (const ul of unpaidLeaves) {
      unpaidMap.set(ul.employeeId, (unpaidMap.get(ul.employeeId) || 0) + ul.workingDays);
    }

    const generated = [];
    for (const emp of employees) {
      if (!emp.salaryStructure) continue;
      const unpaidDays = unpaidMap.get(emp.id) || 0;
      const calc = calculateMonthlyPayroll(emp.salaryStructure.monthlyGross, workingDays, unpaidDays);
      const status = finalize ? 'Paid' : 'Preview';

      const row = await prisma.payroll.upsert({
        where: { employeeId_month_year: { employeeId: emp.id, month, year } },
        update: {
          workingDays: calc.workingDays,
          unpaidLeaveDays: calc.unpaidLeaveDays,
          grossSalary: calc.monthlyGross,
          basicSalary: calc.basicSalary,
          hra: calc.hra,
          specialAllowance: calc.specialAllowance,
          otherAllowance: calc.otherAllowance,
          illustrativeDeduction: calc.illustrativeDeduction,
          unpaidLeaveDeduction: calc.unpaidLeaveDeduction,
          totalDeductions: calc.totalDeductions,
          netSalary: calc.netSalary,
          status,
          approvedById: finalize ? req.user.employeeId : null,
          paidAt: finalize ? new Date() : null
        },
        create: {
          employeeId: emp.id,
          month,
          year,
          workingDays: calc.workingDays,
          unpaidLeaveDays: calc.unpaidLeaveDays,
          grossSalary: calc.monthlyGross,
          basicSalary: calc.basicSalary,
          hra: calc.hra,
          specialAllowance: calc.specialAllowance,
          otherAllowance: calc.otherAllowance,
          illustrativeDeduction: calc.illustrativeDeduction,
          unpaidLeaveDeduction: calc.unpaidLeaveDeduction,
          totalDeductions: calc.totalDeductions,
          netSalary: calc.netSalary,
          status,
          approvedById: finalize ? req.user.employeeId : null,
          paidAt: finalize ? new Date() : null
        },
        include: {
          employee: { select: { employeeCode: true, fullName: true, designation: true, department: true } }
        }
      });
      generated.push(row);
    }

    await logAudit({
      userId: req.user.id,
      action: finalize ? 'FINALIZE_PAYROLL' : 'PREVIEW_PAYROLL',
      entityType: 'Payroll',
      entityId: `${year}-${month}`,
      details: `${finalize ? 'Finalized' : 'Previewed'} illustrative payroll for ${month}/${year} (${generated.length} employees).`
    });

    res.json({ payrolls: generated, workingDays, month, year });
  } catch (err) {
    next(err);
  }
});

router.get('/export/csv', authorizeRoles('SUPER_ADMIN', 'HR_MANAGER'), async (req, res, next) => {
  try {
    const { month, year } = req.query;
    const where = {};
    if (month) where.month = Number(month);
    if (year) where.year = Number(year);

    const rows = await prisma.payroll.findMany({
      where,
      include: { employee: { include: { department: true } } },
      orderBy: [{ year: 'desc' }, { month: 'desc' }, { employee: { employeeCode: 'asc' } }]
    });

    const headers = ['Year', 'Month', 'Employee ID', 'Name', 'Department', 'Gross INR', 'Basic INR', 'HRA INR', 'Special INR', 'Other INR', 'Deductions INR', 'Net INR', 'Status'];
    const csvRows = rows.map((r) => [
      r.year,
      r.month,
      r.employee.employeeCode,
      `"${r.employee.fullName}"`,
      `"${r.employee.department.name}"`,
      r.grossSalary,
      r.basicSalary,
      r.hra,
      r.specialAllowance,
      r.otherAllowance,
      r.totalDeductions,
      r.netSalary,
      r.status
    ].join(','));

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="nexora-illustrative-payroll.csv"');
    res.send([headers.join(','), ...csvRows].join('\n'));
  } catch (err) {
    next(err);
  }
});

module.exports = router;

const express = require('express');
const bcrypt = require('bcryptjs');
const { z } = require('zod');
const prisma = require('../utils/prisma');
const { authenticate, authorizeRoles, getAuthorizedTeamIds, canViewSalary } = require('../middleware/auth');
const { addMonths, calculateSalaryBreakdown, getISTDateParts } = require('../utils/hrHelpers');
const { logAudit } = require('../utils/audit');

const router = express.Router();
router.use(authenticate);

router.get('/', async (req, res, next) => {
  try {
    const { search = '', departmentId, designation, workMode, status, page = 1, limit = 15 } = req.query;
    const role = req.user.role;

    const where = {};
    if (role === 'DEPARTMENT_MANAGER') {
      const teamIds = await getAuthorizedTeamIds(req.user);
      where.id = { in: teamIds };
    }
    if (search.trim()) {
      const s = search.trim();
      where.OR = [
        { fullName: { contains: s } },
        { employeeCode: { contains: s } },
        { email: { contains: s } },
        { designation: { contains: s } }
      ];
    }
    if (departmentId && departmentId !== 'ALL') where.departmentId = Number(departmentId);
    if (designation && designation !== 'ALL') where.designation = designation;
    if (workMode && workMode !== 'ALL') where.workMode = workMode;
    if (status && status !== 'ALL') where.employmentStatus = status;

    const take = Math.min(100, Math.max(1, Number(limit)));
    const skip = (Math.max(1, Number(page)) - 1) * take;

    const [total, employees, departments] = await Promise.all([
      prisma.employee.count({ where }),
      prisma.employee.findMany({
        where,
        include: {
          department: true,
          manager: { select: { id: true, employeeCode: true, fullName: true, designation: true } },
          salaryStructure: ['SUPER_ADMIN', 'HR_MANAGER'].includes(role)
        },
        orderBy: { employeeCode: 'asc' },
        skip,
        take
      }),
      prisma.department.findMany({ orderBy: { code: 'asc' } })
    ]);

    // Strip confidential salary unless SUPER_ADMIN, HR_MANAGER, or self
    const sanitized = employees.map((e) => {
      const copy = { ...e };
      if (!canViewSalary(req.user, e.id)) {
        delete copy.salaryStructure;
      }
      return copy;
    });

    const designations = [...new Set((await prisma.employee.findMany({ select: { designation: true } })).map((d) => d.designation))];

    res.json({
      employees: sanitized,
      pagination: { total, page: Number(page), limit: take, totalPages: Math.ceil(total / take) },
      filters: { departments, designations }
    });
  } catch (err) {
    next(err);
  }
});

router.get('/org-chart', async (req, res, next) => {
  try {
    const employees = await prisma.employee.findMany({
      where: { employmentStatus: { not: 'Inactive' } },
      select: {
        id: true,
        employeeCode: true,
        fullName: true,
        designation: true,
        workMode: true,
        avatarInitials: true,
        avatarColor: true,
        managerId: true,
        department: { select: { id: true, code: true, name: true } }
      },
      orderBy: { employeeCode: 'asc' }
    });
    res.json({ nodes: employees });
  } catch (err) {
    next(err);
  }
});

router.get('/export/csv', authorizeRoles('SUPER_ADMIN', 'HR_MANAGER'), async (req, res, next) => {
  try {
    const employees = await prisma.employee.findMany({
      include: { department: true, manager: true, salaryStructure: true },
      orderBy: { employeeCode: 'asc' }
    });

    const headers = ['Employee ID', 'Full Name', 'Email', 'Department', 'Designation', 'Manager', 'Joining Date', 'Work Mode', 'Status', 'Monthly Gross (INR)'];
    const rows = employees.map((e) => [
      e.employeeCode,
      `"${e.fullName}"`,
      e.email,
      `"${e.department.name}"`,
      `"${e.designation}"`,
      `"${e.manager?.fullName || 'None'}"`,
      e.joiningDate,
      e.workMode,
      e.employmentStatus,
      e.salaryStructure?.monthlyGross || 0
    ].join(','));

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="nexora-employees.csv"');
    res.send([headers.join(','), ...rows].join('\n'));
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (req.user.role === 'EMPLOYEE' && req.user.employeeId !== id) {
      // Employees can view basic colleague profile? Better: block full private profile, allow only self or manager/HR/Admin
      return res.status(403).json({ error: 'Access denied. You can only view your own detailed employee profile.' });
    }
    if (req.user.role === 'DEPARTMENT_MANAGER') {
      const teamIds = await getAuthorizedTeamIds(req.user);
      if (!teamIds.includes(id)) {
        return res.status(403).json({ error: 'Access denied. Employee is outside your reporting team.' });
      }
    }

    const { year: currentYear } = getISTDateParts(new Date());
    const allowSalary = canViewSalary(req.user, id);

    const employee = await prisma.employee.findUnique({
      where: { id },
      include: {
        department: true,
        manager: { select: { id: true, employeeCode: true, fullName: true, designation: true, avatarInitials: true, avatarColor: true } },
        directReports: { select: { id: true, employeeCode: true, fullName: true, designation: true, avatarInitials: true, avatarColor: true } },
        salaryStructure: allowSalary,
        payrolls: allowSalary ? { orderBy: [{ year: 'desc' }, { month: 'desc' }], take: 6 } : false,
        attendances: { orderBy: { date: 'desc' }, take: 30 },
        leaveBalances: { where: { year: currentYear } },
        leaveRequests: { orderBy: { createdAt: 'desc' }, take: 15 },
        goals: { orderBy: { targetDate: 'asc' } },
        performanceReviews: {
          orderBy: [{ year: 'desc' }, { quarter: 'desc' }],
          include: { reviewer: { select: { fullName: true, designation: true } } }
        },
        assets: true,
        onboardingTasks: { orderBy: { id: 'asc' } },
        user: { select: { role: true, isActive: true, lastLogin: true, createdAt: true, updatedAt: true } }
      }
    });

    if (!employee) return res.status(404).json({ error: 'Employee not found.' });

    res.json({ employee, salaryVisible: allowSalary });
  } catch (err) {
    next(err);
  }
});

router.post('/', authorizeRoles('SUPER_ADMIN', 'HR_MANAGER'), async (req, res, next) => {
  try {
    const schema = z.object({
      firstName: z.string().min(1),
      lastName: z.string().min(1),
      departmentId: z.coerce.number().int().positive(),
      designation: z.string().min(2),
      monthlyGross: z.coerce.number().int().min(5000),
      managerId: z.coerce.number().int().nullable().optional(),
      joiningDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      workMode: z.enum(['Hybrid', 'Office', 'Remote']),
      employmentType: z.enum(['Full-Time', 'Internship']).default('Full-Time'),
      city: z.string().default('Bengaluru'),
      skills: z.array(z.string()).optional()
    });
    const data = schema.parse(req.body);

    const dept = await prisma.department.findUnique({ where: { id: data.departmentId } });
    if (!dept) return res.status(400).json({ error: 'Selected department does not exist.' });

    const existingCount = await prisma.employee.count();
    const employeeCode = `NX${String(existingCount + 1).padStart(3, '0')}`;
    const fullName = `${data.firstName.trim()} ${data.lastName.trim()}`;
    const email = `${data.firstName.trim().toLowerCase()}.${data.lastName.trim().toLowerCase().replace(/\s+/g, '')}@nexora.example`;
    const initials = `${data.firstName[0]}${data.lastName[0]}`.toUpperCase();
    const probationEndDate = addMonths(data.joiningDate, 3);
    const { dateStr: todayStr, year: currentYear } = getISTDateParts(new Date());
    const passwordHash = await bcrypt.hash('Nexora@2026', 10);

    const created = await prisma.$transaction(async (tx) => {
      const emp = await tx.employee.create({
        data: {
          employeeCode,
          firstName: data.firstName.trim(),
          lastName: data.lastName.trim(),
          fullName,
          email,
          avatarInitials: initials,
          avatarColor: '#6366F1',
          dateOfBirth: '1997-06-15',
          city: data.city,
          emergencyContactName: `${data.lastName} Family Contact (Demo)`,
          emergencyContactPhone: '+91-90000-99999 (Demo)',
          departmentId: data.departmentId,
          designation: data.designation,
          managerId: data.managerId || null,
          employmentType: data.employmentType,
          joiningDate: data.joiningDate,
          probationEndDate,
          workLocation: data.workMode === 'Remote' ? `Remote (${data.city})` : 'Nexora Innovation Campus, Bengaluru',
          workMode: data.workMode,
          employmentStatus: probationEndDate > todayStr ? 'Probation' : 'Active',
          skills: JSON.stringify(data.skills || ['Collaboration', 'Problem Solving']),
          experienceSummary: `${data.designation} joined Nexora on ${data.joiningDate}.`,
          documentsMeta: JSON.stringify({
            offerLetter: { status: 'Verified', uploadedOn: data.joiningDate, fileName: `${employeeCode}_Offer_Demo.pdf` },
            employmentAgreement: { status: 'Pending Review', uploadedOn: data.joiningDate, fileName: `${employeeCode}_Agreement_Demo.pdf` },
            educationCertificate: { status: 'Pending Review', uploadedOn: data.joiningDate, fileName: `${employeeCode}_Degree_Demo.pdf` },
            policyAcknowledgement: { status: 'Pending', acknowledgedOn: null }
          })
        }
      });

      const breakdown = calculateSalaryBreakdown(data.monthlyGross);
      await tx.salaryStructure.create({ data: { employeeId: emp.id, ...breakdown } });

      await tx.user.create({
        data: {
          email,
          passwordHash,
          role: 'EMPLOYEE',
          isActive: true,
          employeeId: emp.id
        }
      });

      const policies = await tx.leavePolicy.findMany();
      for (const p of policies) {
        await tx.leaveBalance.create({
          data: {
            employeeId: emp.id,
            year: currentYear,
            leaveType: p.leaveType,
            totalDays: p.annualDays,
            usedDays: 0,
            pendingDays: 0,
            remainingDays: p.annualDays
          }
        });
      }

      const defaultOnboarding = [
        ['Offer acceptance', 'Documentation', 'HR Manager'],
        ['Employee profile completion', 'Self Service', fullName],
        ['Document submission', 'Documentation', fullName],
        ['Company policy acknowledgement', 'Compliance', fullName],
        ['Laptop allocation', 'IT Assets', 'Operations Executive'],
        ['IT account setup', 'IT Setup', 'DevOps Engineer'],
        ['HR orientation', 'Culture', 'HR Executive']
      ];
      for (const [taskName, category, assignedTo] of defaultOnboarding) {
        await tx.onboardingTask.create({
          data: {
            employeeId: emp.id,
            taskName,
            category,
            assignedTo,
            dueDate: addMonths(data.joiningDate, 0),
            status: 'Pending'
          }
        });
      }

      return emp;
    });

    await logAudit({
      userId: req.user.id,
      action: 'CREATE_EMPLOYEE',
      entityType: 'Employee',
      entityId: created.id,
      details: `Created employee ${created.employeeCode} (${created.fullName}).`
    });

    res.status(201).json({ employee: created });
  } catch (err) {
    next(err);
  }
});

router.put('/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const isAdminOrHR = ['SUPER_ADMIN', 'HR_MANAGER'].includes(req.user.role);
    const isSelf = req.user.employeeId === id;

    if (!isAdminOrHR && !isSelf) {
      return res.status(403).json({ error: 'Not authorized to edit this employee record.' });
    }

    if (!isAdminOrHR && isSelf) {
      const selfSchema = z.object({
        city: z.string().min(2).optional(),
        emergencyContactName: z.string().min(2).optional(),
        emergencyContactPhone: z.string().min(4).optional()
      });
      const selfData = selfSchema.parse(req.body);
      const updated = await prisma.employee.update({ where: { id }, data: selfData });
      return res.json({ employee: updated });
    }

    const adminSchema = z.object({
      departmentId: z.coerce.number().int().positive().optional(),
      designation: z.string().min(2).optional(),
      managerId: z.coerce.number().int().nullable().optional(),
      workMode: z.enum(['Hybrid', 'Office', 'Remote']).optional(),
      employmentStatus: z.enum(['Active', 'Probation', 'On Notice', 'Inactive']).optional(),
      city: z.string().optional(),
      monthlyGross: z.coerce.number().int().min(5000).optional()
    });
    const parsed = adminSchema.parse(req.body);
    const { monthlyGross, ...empData } = parsed;

    const updated = await prisma.$transaction(async (tx) => {
      const emp = await tx.employee.update({ where: { id }, data: empData });
      if (monthlyGross) {
        const breakdown = calculateSalaryBreakdown(monthlyGross);
        await tx.salaryStructure.upsert({
          where: { employeeId: id },
          update: breakdown,
          create: { employeeId: id, ...breakdown }
        });
      }
      return emp;
    });

    await logAudit({
      userId: req.user.id,
      action: 'UPDATE_EMPLOYEE',
      entityType: 'Employee',
      entityId: id,
      details: `Updated profile for employee ID ${id}.`
    });

    res.json({ employee: updated });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id/deactivate', authorizeRoles('SUPER_ADMIN', 'HR_MANAGER'), async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (req.user.employeeId === id) {
      return res.status(400).json({ error: 'Cannot deactivate your own currently active account.' });
    }

    await prisma.$transaction([
      prisma.employee.update({ where: { id }, data: { employmentStatus: 'Inactive' } }),
      prisma.user.updateMany({ where: { employeeId: id }, data: { isActive: false } })
    ]);

    await logAudit({
      userId: req.user.id,
      action: 'DEACTIVATE_EMPLOYEE',
      entityType: 'Employee',
      entityId: id,
      details: `Soft-deactivated employee ID ${id} while retaining historical records.`
    });

    res.json({ success: true, message: 'Employee deactivated; historical records preserved.' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;

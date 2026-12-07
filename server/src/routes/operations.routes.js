const express = require('express');
const { z } = require('zod');
const prisma = require('../utils/prisma');
const { authenticate, authorizeRoles } = require('../middleware/auth');
const { addDays, getISTDateParts } = require('../utils/hrHelpers');
const { logAudit } = require('../utils/audit');
const { seedDatabase } = require('../../prisma/seed');

const router = express.Router();
router.use(authenticate);

// --- Announcements ---
router.get('/announcements', async (req, res, next) => {
  try {
    const announcements = await prisma.announcement.findMany({
      include: { author: { select: { email: true, employee: { select: { fullName: true, designation: true } } } } },
      orderBy: [{ isPinned: 'desc' }, { publishedAt: 'desc' }]
    });
    res.json({ announcements });
  } catch (err) {
    next(err);
  }
});

router.post('/announcements', authorizeRoles('SUPER_ADMIN', 'HR_MANAGER'), async (req, res, next) => {
  try {
    const schema = z.object({
      title: z.string().min(4),
      content: z.string().min(10),
      category: z.string().default('General'),
      priority: z.enum(['Normal', 'High']).default('Normal'),
      isPinned: z.boolean().default(false)
    });
    const data = schema.parse(req.body);
    const announcement = await prisma.announcement.create({
      data: { ...data, authorId: req.user.id }
    });
    res.status(201).json({ announcement });
  } catch (err) {
    next(err);
  }
});

// --- Unified Company Calendar ---
router.get('/calendar', async (req, res, next) => {
  try {
    const { year: curYear } = getISTDateParts(new Date());
    const [holidays, interviews, approvedLeaves, employees] = await Promise.all([
      prisma.holiday.findMany({ orderBy: { date: 'asc' } }),
      ['SUPER_ADMIN', 'HR_MANAGER', 'DEPARTMENT_MANAGER'].includes(req.user.role)
        ? prisma.interview.findMany({
            include: { application: { include: { candidate: true, jobOpening: true } } }
          })
        : Promise.resolve([]),
      prisma.leaveRequest.findMany({
        where: { status: 'Approved' },
        include: { employee: { select: { fullName: true, department: { select: { code: true } } } } }
      }),
      prisma.employee.findMany({
        where: { employmentStatus: { not: 'Inactive' } },
        select: { id: true, fullName: true, dateOfBirth: true, joiningDate: true }
      })
    ]);

    const events = [];
    for (const h of holidays) {
      events.push({ id: `hol-${h.id}`, date: h.date, title: h.name, type: 'Holiday', details: h.type });
    }
    for (const iv of interviews) {
      events.push({
        id: `int-${iv.id}`,
        date: iv.scheduledAt.toISOString().slice(0, 10),
        title: `Interview: ${iv.application.candidate.fullName}`,
        type: 'Interview',
        details: `${iv.application.jobOpening.title} (${iv.roundName})`
      });
    }
    for (const lv of approvedLeaves) {
      events.push({
        id: `lv-${lv.id}`,
        date: lv.startDate,
        title: `${lv.employee.fullName} — ${lv.leaveType}`,
        type: 'Leave',
        details: `${lv.startDate} to ${lv.endDate} (${lv.workingDays}d)`
      });
    }
    for (const emp of employees) {
      events.push({
        id: `bday-${emp.id}`,
        date: `${curYear}-${emp.dateOfBirth.slice(5)}`,
        title: `${emp.fullName}'s Birthday`,
        type: 'Birthday',
        details: 'Nexora Celebration'
      });
      if (Number(emp.joiningDate.slice(0, 4)) < curYear) {
        const yrs = curYear - Number(emp.joiningDate.slice(0, 4));
        events.push({
          id: `anniv-${emp.id}`,
          date: `${curYear}-${emp.joiningDate.slice(5)}`,
          title: `${emp.fullName} — ${yrs} Yr Anniversary`,
          type: 'Anniversary',
          details: `Joined ${emp.joiningDate}`
        });
      }
    }

    events.sort((a, b) => a.date.localeCompare(b.date));
    res.json({ events });
  } catch (err) {
    next(err);
  }
});

// --- Offboarding ---
router.get('/offboarding', authorizeRoles('SUPER_ADMIN', 'HR_MANAGER', 'EMPLOYEE'), async (req, res, next) => {
  try {
    const where = req.user.role === 'EMPLOYEE' ? { employeeId: req.user.employeeId } : {};
    const [requests, employees] = await Promise.all([
      prisma.offboardingRequest.findMany({
        where,
        include: {
          employee: { select: { id: true, employeeCode: true, fullName: true, designation: true, employmentStatus: true, department: { select: { name: true } } } }
        },
        orderBy: { createdAt: 'desc' }
      }),
      ['SUPER_ADMIN', 'HR_MANAGER'].includes(req.user.role)
        ? prisma.employee.findMany({
            where: { employmentStatus: { not: 'Inactive' } },
            select: { id: true, employeeCode: true, fullName: true, designation: true },
            orderBy: { employeeCode: 'asc' }
          })
        : Promise.resolve([])
    ]);
    res.json({ requests, employees });
  } catch (err) {
    next(err);
  }
});

router.post('/offboarding', async (req, res, next) => {
  try {
    const schema = z.object({
      employeeId: z.coerce.number().int().positive().optional(),
      resignationDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
      reason: z.string().min(5)
    });
    const data = schema.parse(req.body);
    const targetEmpId = ['SUPER_ADMIN', 'HR_MANAGER'].includes(req.user.role) && data.employeeId
      ? data.employeeId
      : req.user.employeeId;

    const { dateStr } = getISTDateParts(new Date());
    const resignDate = data.resignationDate || dateStr;
    const lastWorkingDay = addDays(resignDate, 30);

    const request = await prisma.$transaction(async (tx) => {
      const created = await tx.offboardingRequest.create({
        data: {
          employeeId: targetEmpId,
          resignationDate: resignDate,
          lastWorkingDay,
          noticePeriodDays: 30,
          reason: data.reason,
          status: 'Initiated'
        }
      });
      await tx.employee.update({
        where: { id: targetEmpId },
        data: { employmentStatus: 'On Notice' }
      });
      return created;
    });

    res.status(201).json({ request });
  } catch (err) {
    next(err);
  }
});

router.patch('/offboarding/:id', authorizeRoles('SUPER_ADMIN', 'HR_MANAGER'), async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const schema = z.object({
      knowledgeTransferDone: z.boolean().optional(),
      assetReturnDone: z.boolean().optional(),
      exitInterviewNotes: z.string().optional(),
      status: z.enum(['Initiated', 'In Progress', 'Completed', 'Cancelled']).optional()
    });
    const data = schema.parse(req.body);

    const existing = await prisma.offboardingRequest.findUnique({ where: { id } });
    if (!existing) return res.status(404).json({ error: 'Offboarding request not found.' });

    const updated = await prisma.$transaction(async (tx) => {
      const reqRow = await tx.offboardingRequest.update({
        where: { id },
        data: {
          ...data,
          ...(data.status === 'Completed' ? { approvedById: req.user.employeeId } : {})
        }
      });

      // Soft-deactivate upon completion while retaining historical records
      if (data.status === 'Completed') {
        await tx.employee.update({ where: { id: existing.employeeId }, data: { employmentStatus: 'Inactive' } });
        await tx.user.updateMany({ where: { employeeId: existing.employeeId }, data: { isActive: false } });
      }
      return reqRow;
    });

    await logAudit({
      userId: req.user.id,
      action: 'UPDATE_OFFBOARDING',
      entityType: 'OffboardingRequest',
      entityId: id,
      details: `Updated offboarding #${id} (status: ${updated.status}).`
    });

    res.json({ request: updated });
  } catch (err) {
    next(err);
  }
});

// --- Company Settings, Customization, Audit Logs, Demo Reset ---
router.get('/settings', authorizeRoles('SUPER_ADMIN', 'HR_MANAGER'), async (req, res, next) => {
  try {
    const [organization, departments, leavePolicies, holidays, auditLogs] = await Promise.all([
      prisma.organization.findFirst({ include: { settings: true } }),
      prisma.department.findMany({ include: { _count: { select: { employees: true } } }, orderBy: { code: 'asc' } }),
      prisma.leavePolicy.findMany({ orderBy: { id: 'asc' } }),
      prisma.holiday.findMany({ orderBy: { date: 'asc' } }),
      req.user.role === 'SUPER_ADMIN'
        ? prisma.auditLog.findMany({ orderBy: { createdAt: 'desc' }, take: 30, include: { user: { select: { email: true, role: true } } } })
        : Promise.resolve([])
    ]);

    res.json({ organization, departments, leavePolicies, holidays, auditLogs });
  } catch (err) {
    next(err);
  }
});

router.put('/settings', authorizeRoles('SUPER_ADMIN'), async (req, res, next) => {
  try {
    const schema = z.object({
      name: z.string().min(2).optional(),
      tagline: z.string().min(2).optional(),
      industry: z.string().optional(),
      primaryColor: z.string().optional(),
      secondaryColor: z.string().optional(),
      logoInitials: z.string().max(4).optional(),
      workStartTime: z.string().optional(),
      workEndTime: z.string().optional(),
      gracePeriodMinutes: z.coerce.number().int().min(0).max(60).optional(),
      defaultTheme: z.enum(['dark', 'light']).optional()
    });
    const data = schema.parse(req.body);
    const org = await prisma.organization.findFirst({ include: { settings: true } });
    if (!org) return res.status(404).json({ error: 'Organization not found.' });

    const { name, tagline, industry, ...settingsFields } = data;
    await prisma.$transaction(async (tx) => {
      if (name || tagline || industry) {
        await tx.organization.update({
          where: { id: org.id },
          data: {
            ...(name ? { name } : {}),
            ...(tagline ? { tagline } : {}),
            ...(industry ? { industry } : {})
          }
        });
      }
      if (Object.keys(settingsFields).length > 0) {
        await tx.organizationSettings.update({
          where: { organizationId: org.id },
          data: settingsFields
        });
      }
    });

    await logAudit({
      userId: req.user.id,
      action: 'UPDATE_ORG_SETTINGS',
      entityType: 'OrganizationSettings',
      entityId: org.id,
      details: 'Updated company customization & policy settings.'
    });

    const updatedOrg = await prisma.organization.findFirst({ include: { settings: true } });
    res.json({ organization: updatedOrg });
  } catch (err) {
    next(err);
  }
});

router.post('/holidays', authorizeRoles('SUPER_ADMIN', 'HR_MANAGER'), async (req, res, next) => {
  try {
    const schema = z.object({
      date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      name: z.string().min(2),
      type: z.enum(['National', 'Festival', 'Regional', 'Company Holiday']).default('Company Holiday')
    });
    const data = schema.parse(req.body);
    const holiday = await prisma.holiday.create({ data });
    res.status(201).json({ holiday });
  } catch (err) {
    next(err);
  }
});

router.post('/demo-reset', authorizeRoles('SUPER_ADMIN'), async (req, res, next) => {
  try {
    if (process.env.DEMO_MODE !== 'true') {
      return res.status(403).json({ error: 'Demo reset is only allowed when DEMO_MODE=true.' });
    }
    await seedDatabase();
    res.json({ message: 'Demonstration database safely reset to initial 48 Nexora employees.' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;

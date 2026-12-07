const express = require('express');
const { z } = require('zod');
const prisma = require('../utils/prisma');
const { authenticate, authorizeRoles, getAuthorizedTeamIds } = require('../middleware/auth');
const { getISTDateParts, isWeekend, calculateHoursWorked } = require('../utils/hrHelpers');
const { logAudit, createNotification } = require('../utils/audit');

const router = express.Router();
router.use(authenticate);

router.get('/today', async (req, res, next) => {
  try {
    const { dateStr, timeStr } = getISTDateParts(new Date());
    const empId = req.user.employeeId;
    const [todayRecord, holiday] = await Promise.all([
      empId ? prisma.attendance.findUnique({ where: { employeeId_date: { employeeId: empId, date: dateStr } } }) : null,
      prisma.holiday.findUnique({ where: { date: dateStr } })
    ]);

    res.json({
      date: dateStr,
      currentTimeIST: timeStr,
      isWeekend: isWeekend(dateStr),
      holiday,
      record: todayRecord || { status: isWeekend(dateStr) ? 'Weekend' : holiday ? 'Holiday' : 'Not Checked In', date: dateStr }
    });
  } catch (err) {
    next(err);
  }
});

router.get('/', async (req, res, next) => {
  try {
    const { date, month, year, departmentId, employeeId } = req.query;
    const role = req.user.role;
    const where = {};

    if (role === 'EMPLOYEE') {
      where.employeeId = req.user.employeeId;
    } else if (role === 'DEPARTMENT_MANAGER') {
      const teamIds = await getAuthorizedTeamIds(req.user);
      where.employeeId = employeeId && teamIds.includes(Number(employeeId)) ? Number(employeeId) : { in: teamIds };
    } else {
      if (employeeId) where.employeeId = Number(employeeId);
      if (departmentId && departmentId !== 'ALL') {
        where.employee = { departmentId: Number(departmentId) };
      }
    }

    if (date) {
      where.date = date;
    } else if (month && year) {
      const prefix = `${year}-${String(month).padStart(2, '0')}`;
      where.date = { startsWith: prefix };
    } else {
      const { dateStr } = getISTDateParts(new Date());
      where.date = { startsWith: dateStr.slice(0, 7) };
    }

    const records = await prisma.attendance.findMany({
      where,
      include: {
        employee: {
          select: {
            id: true,
            employeeCode: true,
            fullName: true,
            designation: true,
            workMode: true,
            avatarInitials: true,
            avatarColor: true,
            department: { select: { id: true, code: true, name: true } }
          }
        }
      },
      orderBy: [{ date: 'desc' }, { employee: { employeeCode: 'asc' } }],
      take: 500
    });

    res.json({ records });
  } catch (err) {
    next(err);
  }
});

router.post('/check-in', async (req, res, next) => {
  try {
    const empId = req.user.employeeId;
    if (!empId) return res.status(400).json({ error: 'No employee profile linked to this account.' });

    const { dateStr, timeStr, hour, minute } = getISTDateParts(new Date());
    const emp = await prisma.employee.findUnique({ where: { id: empId } });
    if (!emp || emp.employmentStatus === 'Inactive') {
      return res.status(403).json({ error: 'Inactive employees cannot check in.' });
    }
    if (dateStr < emp.joiningDate) {
      return res.status(400).json({ error: 'Cannot record attendance before employee joining date.' });
    }

    const [existing, holiday] = await Promise.all([
      prisma.attendance.findUnique({ where: { employeeId_date: { employeeId: empId, date: dateStr } } }),
      prisma.holiday.findUnique({ where: { date: dateStr } })
    ]);

    if (existing) {
      if (existing.status === 'On Leave') {
        return res.status(400).json({ error: 'You are on approved leave today.' });
      }
      if (existing.checkIn) {
        return res.status(409).json({ error: 'Duplicate check-in prevented. You have already checked in today.' });
      }
    }

    if (isWeekend(dateStr)) {
      return res.status(400).json({ error: 'Today is a weekly holiday (Saturday/Sunday).' });
    }
    if (holiday) {
      return res.status(400).json({ error: `Today is a company holiday: ${holiday.name}.` });
    }

    const isLate = hour > 9 || (hour === 9 && minute > 15);
    const status = emp.workMode === 'Remote' ? 'Remote' : 'Present';

    const record = await prisma.attendance.upsert({
      where: { employeeId_date: { employeeId: empId, date: dateStr } },
      update: { checkIn: timeStr, status, isLate },
      create: {
        employeeId: empId,
        date: dateStr,
        checkIn: timeStr,
        status,
        isLate,
        workingHours: 0
      }
    });

    await logAudit({
      userId: req.user.id,
      action: 'ATTENDANCE_CHECK_IN',
      entityType: 'Attendance',
      entityId: record.id,
      details: `${emp.employeeCode} checked in at ${timeStr} IST (${status}${isLate ? ', Late' : ''}).`
    });

    res.status(201).json({ record, message: `Checked in at ${timeStr} IST.` });
  } catch (err) {
    next(err);
  }
});

router.post('/check-out', async (req, res, next) => {
  try {
    const empId = req.user.employeeId;
    if (!empId) return res.status(400).json({ error: 'No employee profile linked to this account.' });

    const { dateStr, timeStr } = getISTDateParts(new Date());
    const existing = await prisma.attendance.findUnique({
      where: { employeeId_date: { employeeId: empId, date: dateStr } }
    });

    if (!existing || !existing.checkIn) {
      return res.status(400).json({ error: 'Cannot check out before checking in.' });
    }
    if (existing.checkOut) {
      return res.status(409).json({ error: 'You have already checked out today.' });
    }

    const hours = calculateHoursWorked(existing.checkIn, timeStr);
    const updatedStatus = hours > 0 && hours < 4 ? 'Half Day' : existing.status;

    const record = await prisma.attendance.update({
      where: { id: existing.id },
      data: {
        checkOut: timeStr,
        workingHours: hours,
        status: updatedStatus
      }
    });

    await logAudit({
      userId: req.user.id,
      action: 'ATTENDANCE_CHECK_OUT',
      entityType: 'Attendance',
      entityId: record.id,
      details: `Checked out at ${timeStr} IST (${hours} hrs).`
    });

    res.json({ record, message: `Checked out at ${timeStr} IST. Working hours: ${hours}h.` });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/regularize', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const schema = z.object({ note: z.string().min(5) });
    const { note } = schema.parse(req.body);

    const record = await prisma.attendance.findUnique({ where: { id } });
    if (!record) return res.status(404).json({ error: 'Attendance record not found.' });
    if (record.employeeId !== req.user.employeeId && !['SUPER_ADMIN', 'HR_MANAGER'].includes(req.user.role)) {
      return res.status(403).json({ error: 'You can only request regularization for your own attendance.' });
    }

    const updated = await prisma.attendance.update({
      where: { id },
      data: {
        regularizationRequested: true,
        regularizationNote: note,
        regularizationStatus: 'Pending'
      }
    });

    res.json({ record: updated });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id/review', authorizeRoles('SUPER_ADMIN', 'HR_MANAGER', 'DEPARTMENT_MANAGER'), async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const schema = z.object({
      decision: z.enum(['Approved', 'Rejected'])
    });
    const { decision } = schema.parse(req.body);

    const existing = await prisma.attendance.findUnique({ where: { id }, include: { employee: { include: { user: true } } } });
    if (!existing) return res.status(404).json({ error: 'Attendance record not found.' });

    if (req.user.role === 'DEPARTMENT_MANAGER') {
      const teamIds = await getAuthorizedTeamIds(req.user);
      if (!teamIds.includes(existing.employeeId) || existing.employeeId === req.user.employeeId) {
        return res.status(403).json({ error: 'You can only review regularization requests for your direct team.' });
      }
    }

    const updated = await prisma.attendance.update({
      where: { id },
      data: {
        regularizationStatus: decision,
        reviewedById: req.user.employeeId,
        ...(decision === 'Approved' ? { status: existing.employee.workMode === 'Remote' ? 'Remote' : 'Present', isLate: false, workingHours: existing.workingHours || 8 } : {})
      }
    });

    await createNotification({
      userId: existing.employee.user?.id,
      title: `Attendance Regularization ${decision}`,
      message: `Your attendance regularization for ${existing.date} was ${decision.toLowerCase()}.`,
      type: decision === 'Approved' ? 'success' : 'warning',
      link: '/attendance'
    });

    res.json({ record: updated });
  } catch (err) {
    next(err);
  }
});

router.get('/export/csv', authorizeRoles('SUPER_ADMIN', 'HR_MANAGER', 'DEPARTMENT_MANAGER'), async (req, res, next) => {
  try {
    const { month, year } = req.query;
    const { dateStr } = getISTDateParts(new Date());
    const prefix = month && year ? `${year}-${String(month).padStart(2, '0')}` : dateStr.slice(0, 7);

    const where = { date: { startsWith: prefix } };
    if (req.user.role === 'DEPARTMENT_MANAGER') {
      where.employeeId = { in: await getAuthorizedTeamIds(req.user) };
    }

    const records = await prisma.attendance.findMany({
      where,
      include: { employee: { include: { department: true } } },
      orderBy: [{ date: 'desc' }, { employee: { employeeCode: 'asc' } }]
    });

    const headers = ['Date', 'Employee ID', 'Name', 'Department', 'Status', 'Check In', 'Check Out', 'Hours', 'Late'];
    const rows = records.map((r) => [
      r.date,
      r.employee.employeeCode,
      `"${r.employee.fullName}"`,
      `"${r.employee.department.name}"`,
      r.status,
      r.checkIn || '',
      r.checkOut || '',
      r.workingHours,
      r.isLate ? 'Yes' : 'No'
    ].join(','));

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="nexora-attendance-${prefix}.csv"`);
    res.send([headers.join(','), ...rows].join('\n'));
  } catch (err) {
    next(err);
  }
});

module.exports = router;

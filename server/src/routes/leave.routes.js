const express = require('express');
const { z } = require('zod');
const prisma = require('../utils/prisma');
const { authenticate, authorizeRoles, getAuthorizedTeamIds } = require('../middleware/auth');
const { addDays, calculateWorkingDaysBetween, getISTDateParts, isWeekend } = require('../utils/hrHelpers');
const { logAudit, createNotification } = require('../utils/audit');

const router = express.Router();
router.use(authenticate);

router.get('/', async (req, res, next) => {
  try {
    const { year, status } = req.query;
    const { year: currentYear } = getISTDateParts(new Date());
    const targetYear = Number(year) || currentYear;
    const role = req.user.role;

    const reqWhere = {};
    if (status && status !== 'ALL') reqWhere.status = status;

    if (role === 'EMPLOYEE') {
      reqWhere.employeeId = req.user.employeeId;
    } else if (role === 'DEPARTMENT_MANAGER') {
      const teamIds = await getAuthorizedTeamIds(req.user);
      reqWhere.employeeId = { in: teamIds };
    }

    const [policies, balances, requests, holidays] = await Promise.all([
      prisma.leavePolicy.findMany({ orderBy: { id: 'asc' } }),
      req.user.employeeId
        ? prisma.leaveBalance.findMany({
            where: { employeeId: req.user.employeeId, year: targetYear },
            orderBy: { id: 'asc' }
          })
        : Promise.resolve([]),
      prisma.leaveRequest.findMany({
        where: reqWhere,
        include: {
          employee: {
            select: {
              id: true,
              employeeCode: true,
              fullName: true,
              designation: true,
              managerId: true,
              avatarInitials: true,
              avatarColor: true,
              department: { select: { id: true, code: true, name: true } }
            }
          }
        },
        orderBy: { createdAt: 'desc' }
      }),
      prisma.holiday.findMany({ orderBy: { date: 'asc' } })
    ]);

    res.json({ policies, myBalances: balances, requests, holidays });
  } catch (err) {
    next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const empId = req.user.employeeId;
    if (!empId) return res.status(400).json({ error: 'No employee profile linked to this account.' });

    const schema = z.object({
      leaveType: z.string().min(3),
      startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      reason: z.string().min(5, 'Please provide a brief reason for your leave.')
    });
    const { leaveType, startDate, endDate, reason } = schema.parse(req.body);

    if (endDate < startDate) {
      return res.status(400).json({ error: 'End date cannot be earlier than start date.' });
    }

    const holidays = await prisma.holiday.findMany();
    const holidaySet = new Set(holidays.map((h) => h.date));
    const workingDays = calculateWorkingDaysBetween(startDate, endDate, holidaySet);
    if (workingDays <= 0) {
      return res.status(400).json({ error: 'Selected date range contains no working days.' });
    }

    // Prevent overlapping requests
    const overlap = await prisma.leaveRequest.findFirst({
      where: {
        employeeId: empId,
        status: { in: ['Pending', 'Approved'] },
        AND: [{ startDate: { lte: endDate } }, { endDate: { gte: startDate } }]
      }
    });
    if (overlap) {
      return res.status(409).json({
        error: `Overlapping leave request already exists (${overlap.startDate} to ${overlap.endDate}, status: ${overlap.status}).`
      });
    }

    const year = Number(startDate.slice(0, 4));
    const emp = await prisma.employee.findUnique({
      where: { id: empId },
      include: { manager: { include: { user: true } } }
    });

    const created = await prisma.$transaction(async (tx) => {
      const balance = await tx.leaveBalance.findUnique({
        where: { employeeId_year_leaveType: { employeeId: empId, year, leaveType } }
      });

      if (!balance) {
        throw Object.assign(new Error(`Leave balance record not found for ${leaveType} (${year}).`), { status: 400 });
      }
      if (leaveType !== 'Unpaid Leave' && balance.remainingDays < workingDays) {
        throw Object.assign(
          new Error(`Insufficient ${leaveType} balance. Requested ${workingDays} days, available ${balance.remainingDays} days.`),
          { status: 400 }
        );
      }

      const reqRecord = await tx.leaveRequest.create({
        data: {
          employeeId: empId,
          leaveType,
          startDate,
          endDate,
          workingDays,
          reason,
          status: 'Pending'
        }
      });

      await tx.leaveBalance.update({
        where: { id: balance.id },
        data: {
          pendingDays: { increment: workingDays },
          remainingDays: { decrement: workingDays }
        }
      });

      return reqRecord;
    });

    if (emp?.manager?.user?.id) {
      await createNotification({
        userId: emp.manager.user.id,
        title: `New Leave Request from ${emp.fullName}`,
        message: `${emp.fullName} requested ${workingDays} day(s) of ${leaveType} (${startDate} to ${endDate}).`,
        type: 'action',
        link: '/leave'
      });
    }

    await logAudit({
      userId: req.user.id,
      action: 'SUBMIT_LEAVE_REQUEST',
      entityType: 'LeaveRequest',
      entityId: created.id,
      details: `${emp.employeeCode} submitted ${leaveType} for ${workingDays} working day(s) (${startDate} to ${endDate}).`
    });

    res.status(201).json({ request: created });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id/decide', authorizeRoles('SUPER_ADMIN', 'HR_MANAGER', 'DEPARTMENT_MANAGER'), async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const schema = z.object({
      decision: z.enum(['Approved', 'Rejected']),
      rejectionReason: z.string().optional()
    });
    const { decision, rejectionReason } = schema.parse(req.body);

    const existing = await prisma.leaveRequest.findUnique({
      where: { id },
      include: { employee: { include: { user: true } } }
    });
    if (!existing) return res.status(404).json({ error: 'Leave request not found.' });
    if (existing.status !== 'Pending') {
      return res.status(400).json({ error: `Request is already ${existing.status}.` });
    }

    if (existing.employeeId === req.user.employeeId && req.user.role !== 'SUPER_ADMIN') {
      return res.status(403).json({ error: 'You cannot approve or reject your own leave request.' });
    }

    if (req.user.role === 'DEPARTMENT_MANAGER') {
      const teamIds = await getAuthorizedTeamIds(req.user);
      if (!teamIds.includes(existing.employeeId)) {
        return res.status(403).json({
          error: 'Access denied. You can only approve or reject leave requests within your reporting team.'
        });
      }
    }

    const holidays = await prisma.holiday.findMany();
    const holidaySet = new Set(holidays.map((h) => h.date));
    const year = Number(existing.startDate.slice(0, 4));

    const updated = await prisma.$transaction(async (tx) => {
      const reqUpdated = await tx.leaveRequest.update({
        where: { id },
        data: {
          status: decision,
          approvedById: req.user.employeeId,
          rejectionReason: decision === 'Rejected' ? (rejectionReason || 'Not approved due to scheduling constraints.') : null,
          decidedAt: new Date()
        }
      });

      const balance = await tx.leaveBalance.findUnique({
        where: {
          employeeId_year_leaveType: {
            employeeId: existing.employeeId,
            year,
            leaveType: existing.leaveType
          }
        }
      });

      if (balance) {
        if (decision === 'Approved') {
          await tx.leaveBalance.update({
            where: { id: balance.id },
            data: {
              pendingDays: Math.max(0, balance.pendingDays - existing.workingDays),
              usedDays: { increment: existing.workingDays }
            }
          });
        } else {
          await tx.leaveBalance.update({
            where: { id: balance.id },
            data: {
              pendingDays: Math.max(0, balance.pendingDays - existing.workingDays),
              remainingDays: { increment: existing.workingDays }
            }
          });
        }
      }

      // Update attendance calendar for approved leave days
      if (decision === 'Approved') {
        let cur = existing.startDate;
        while (cur <= existing.endDate) {
          if (!isWeekend(cur) && !holidaySet.has(cur)) {
            await tx.attendance.upsert({
              where: { employeeId_date: { employeeId: existing.employeeId, date: cur } },
              update: { status: 'On Leave', workingHours: 0, isLate: false },
              create: { employeeId: existing.employeeId, date: cur, status: 'On Leave', workingHours: 0, isLate: false }
            });
          }
          cur = addDays(cur, 1);
        }
      }

      return reqUpdated;
    });

    await createNotification({
      userId: existing.employee.user?.id,
      title: `Leave Request ${decision}`,
      message: `Your ${existing.leaveType} (${existing.startDate} to ${existing.endDate}) was ${decision.toLowerCase()}.`,
      type: decision === 'Approved' ? 'success' : 'warning',
      link: '/leave'
    });

    await logAudit({
      userId: req.user.id,
      action: `LEAVE_${decision.toUpperCase()}`,
      entityType: 'LeaveRequest',
      entityId: id,
      details: `${decision} leave request #${id} for ${existing.employee.fullName}.`
    });

    res.json({ request: updated });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id/cancel', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const existing = await prisma.leaveRequest.findUnique({ where: { id } });
    if (!existing) return res.status(404).json({ error: 'Leave request not found.' });
    if (existing.employeeId !== req.user.employeeId && !['SUPER_ADMIN', 'HR_MANAGER'].includes(req.user.role)) {
      return res.status(403).json({ error: 'You can only cancel your own leave requests.' });
    }
    if (existing.status !== 'Pending') {
      return res.status(400).json({ error: 'Only pending leave requests can be cancelled.' });
    }

    const year = Number(existing.startDate.slice(0, 4));
    const updated = await prisma.$transaction(async (tx) => {
      const reqUpdated = await tx.leaveRequest.update({
        where: { id },
        data: { status: 'Cancelled' }
      });
      await tx.leaveBalance.updateMany({
        where: { employeeId: existing.employeeId, year, leaveType: existing.leaveType },
        data: {
          pendingDays: { decrement: existing.workingDays },
          remainingDays: { increment: existing.workingDays }
        }
      });
      return reqUpdated;
    });

    res.json({ request: updated });
  } catch (err) {
    next(err);
  }
});

module.exports = router;

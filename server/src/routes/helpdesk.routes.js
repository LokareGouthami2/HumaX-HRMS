const express = require('express');
const { z } = require('zod');
const prisma = require('../utils/prisma');
const { authenticate, authorizeRoles } = require('../middleware/auth');
const { createNotification } = require('../utils/audit');

const router = express.Router();
router.use(authenticate);

router.get('/', async (req, res, next) => {
  try {
    const { status, category } = req.query;
    const role = req.user.role;
    const where = {};

    if (!['SUPER_ADMIN', 'HR_MANAGER'].includes(role)) {
      where.employeeId = req.user.employeeId;
    }
    if (status && status !== 'ALL') where.status = status;
    if (category && category !== 'ALL') where.category = category;

    const [tickets, hrAgents] = await Promise.all([
      prisma.supportTicket.findMany({
        where,
        include: {
          employee: { select: { id: true, employeeCode: true, fullName: true, designation: true } },
          assignedTo: { select: { id: true, employeeCode: true, fullName: true } },
          comments: {
            include: { author: { select: { email: true, employee: { select: { fullName: true } } } } },
            orderBy: { createdAt: 'asc' }
          }
        },
        orderBy: { createdAt: 'desc' }
      }),
      ['SUPER_ADMIN', 'HR_MANAGER'].includes(role)
        ? prisma.employee.findMany({
            where: { department: { code: { in: ['HR', 'ENG', 'FIN'] } }, employmentStatus: { not: 'Inactive' } },
            select: { id: true, employeeCode: true, fullName: true, designation: true }
          })
        : Promise.resolve([])
    ]);

    res.json({ tickets, hrAgents });
  } catch (err) {
    next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const schema = z.object({
      category: z.enum(['Attendance', 'Leave', 'Payroll', 'IT Support', 'Documents', 'General HR Support']),
      priority: z.enum(['Low', 'Medium', 'High']).default('Medium'),
      subject: z.string().min(4),
      description: z.string().min(8)
    });
    const data = schema.parse(req.body);
    const count = await prisma.supportTicket.count();
    const ticketCode = `TKT-${101 + count}`;

    const hrLead = await prisma.employee.findUnique({ where: { employeeCode: 'NX004' } });

    const ticket = await prisma.supportTicket.create({
      data: {
        ticketCode,
        employeeId: req.user.employeeId,
        assignedToId: hrLead?.id || null,
        category: data.category,
        priority: data.priority,
        subject: data.subject,
        description: data.description,
        status: 'Open'
      }
    });

    res.status(201).json({ ticket });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id', authorizeRoles('SUPER_ADMIN', 'HR_MANAGER'), async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const schema = z.object({
      status: z.enum(['Open', 'In Progress', 'Resolved', 'Closed']).optional(),
      assignedToId: z.coerce.number().int().nullable().optional()
    });
    const data = schema.parse(req.body);

    const updated = await prisma.supportTicket.update({
      where: { id },
      data: {
        ...data,
        ...(data.status && ['Resolved', 'Closed'].includes(data.status) ? { resolvedAt: new Date() } : {})
      },
      include: { employee: { include: { user: true } } }
    });

    await createNotification({
      userId: updated.employee.user?.id,
      title: `Ticket ${updated.ticketCode} Updated`,
      message: `Status changed to ${updated.status}.`,
      type: 'info',
      link: '/helpdesk'
    });

    res.json({ ticket: updated });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/comments', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const schema = z.object({ message: z.string().min(2) });
    const { message } = schema.parse(req.body);

    const ticket = await prisma.supportTicket.findUnique({ where: { id } });
    if (!ticket) return res.status(404).json({ error: 'Ticket not found.' });
    if (ticket.employeeId !== req.user.employeeId && !['SUPER_ADMIN', 'HR_MANAGER'].includes(req.user.role)) {
      return res.status(403).json({ error: 'Not authorized to comment on this ticket.' });
    }

    const comment = await prisma.ticketComment.create({
      data: { ticketId: id, authorId: req.user.id, message }
    });

    res.status(201).json({ comment });
  } catch (err) {
    next(err);
  }
});

module.exports = router;

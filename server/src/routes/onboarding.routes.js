const express = require('express');
const { z } = require('zod');
const prisma = require('../utils/prisma');
const { authenticate } = require('../middleware/auth');

const router = express.Router();
router.use(authenticate);

router.get('/', async (req, res, next) => {
  try {
    const role = req.user.role;
    const where = role === 'EMPLOYEE' ? { employeeId: req.user.employeeId } : {};

    const tasks = await prisma.onboardingTask.findMany({
      where,
      include: {
        employee: {
          select: {
            id: true,
            employeeCode: true,
            fullName: true,
            designation: true,
            joiningDate: true,
            avatarInitials: true,
            avatarColor: true,
            department: { select: { name: true, code: true } }
          }
        }
      },
      orderBy: [{ employeeId: 'desc' }, { id: 'asc' }]
    });

    const grouped = [];
    const map = new Map();
    for (const t of tasks) {
      if (!map.has(t.employeeId)) {
        const entry = { employee: t.employee, tasks: [], completedCount: 0, totalCount: 0, progressPercent: 0 };
        map.set(t.employeeId, entry);
        grouped.push(entry);
      }
      const g = map.get(t.employeeId);
      g.tasks.push(t);
      g.totalCount++;
      if (t.status === 'Completed') g.completedCount++;
      g.progressPercent = Math.round((g.completedCount / g.totalCount) * 100);
    }

    res.json({ cohorts: grouped });
  } catch (err) {
    next(err);
  }
});

router.patch('/tasks/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const schema = z.object({
      status: z.enum(['Pending', 'In Progress', 'Completed'])
    });
    const { status } = schema.parse(req.body);

    const task = await prisma.onboardingTask.findUnique({ where: { id } });
    if (!task) return res.status(404).json({ error: 'Onboarding task not found.' });

    const isAdminOrHR = ['SUPER_ADMIN', 'HR_MANAGER'].includes(req.user.role);
    const isSelf = req.user.employeeId === task.employeeId;
    if (!isAdminOrHR && !isSelf) {
      return res.status(403).json({ error: 'Not authorized to update this onboarding task.' });
    }

    const updated = await prisma.onboardingTask.update({
      where: { id },
      data: {
        status,
        completedAt: status === 'Completed' ? new Date() : null
      }
    });

    res.json({ task: updated });
  } catch (err) {
    next(err);
  }
});

module.exports = router;

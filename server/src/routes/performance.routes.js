const express = require('express');
const { z } = require('zod');
const prisma = require('../utils/prisma');
const { authenticate, authorizeRoles, getAuthorizedTeamIds } = require('../middleware/auth');

const router = express.Router();
router.use(authenticate);

router.get('/', async (req, res, next) => {
  try {
    const role = req.user.role;
    let empWhere = {};
    if (role === 'EMPLOYEE') {
      empWhere = { employeeId: req.user.employeeId };
    } else if (role === 'DEPARTMENT_MANAGER') {
      const ids = await getAuthorizedTeamIds(req.user);
      empWhere = { employeeId: { in: ids } };
    }

    const [goals, reviews, teamMembers] = await Promise.all([
      prisma.goal.findMany({
        where: empWhere,
        include: {
          employee: {
            select: {
              id: true,
              employeeCode: true,
              fullName: true,
              designation: true,
              department: { select: { name: true } }
            }
          }
        },
        orderBy: [{ targetDate: 'asc' }, { id: 'desc' }]
      }),
      prisma.performanceReview.findMany({
        where: empWhere,
        include: {
          employee: { select: { id: true, employeeCode: true, fullName: true, designation: true } },
          reviewer: { select: { id: true, fullName: true, designation: true } }
        },
        orderBy: [{ year: 'desc' }, { quarter: 'desc' }]
      }),
      role === 'EMPLOYEE'
        ? Promise.resolve([])
        : prisma.employee.findMany({
            where: role === 'DEPARTMENT_MANAGER'
              ? { id: { in: await getAuthorizedTeamIds(req.user) } }
              : { employmentStatus: { not: 'Inactive' } },
            select: { id: true, employeeCode: true, fullName: true, designation: true }
          })
    ]);

    res.json({ goals, reviews, teamMembers });
  } catch (err) {
    next(err);
  }
});

router.post('/goals', authorizeRoles('SUPER_ADMIN', 'HR_MANAGER', 'DEPARTMENT_MANAGER'), async (req, res, next) => {
  try {
    const schema = z.object({
      employeeId: z.coerce.number().int().positive(),
      title: z.string().min(3),
      description: z.string().min(5),
      category: z.string().default('Delivery'),
      targetDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/)
    });
    const data = schema.parse(req.body);

    if (req.user.role === 'DEPARTMENT_MANAGER') {
      const teamIds = await getAuthorizedTeamIds(req.user);
      if (!teamIds.includes(data.employeeId)) {
        return res.status(403).json({ error: 'Cannot assign goals outside your reporting team.' });
      }
    }

    const goal = await prisma.goal.create({ data });
    res.status(201).json({ goal });
  } catch (err) {
    next(err);
  }
});

router.patch('/goals/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const goal = await prisma.goal.findUnique({ where: { id } });
    if (!goal) return res.status(404).json({ error: 'Goal not found.' });

    const isSelf = goal.employeeId === req.user.employeeId;
    const isAdminOrHR = ['SUPER_ADMIN', 'HR_MANAGER'].includes(req.user.role);
    let isManager = false;
    if (req.user.role === 'DEPARTMENT_MANAGER') {
      const teamIds = await getAuthorizedTeamIds(req.user);
      isManager = teamIds.includes(goal.employeeId);
    }

    if (!isSelf && !isAdminOrHR && !isManager) {
      return res.status(403).json({ error: 'Not authorized to update this goal.' });
    }

    const schema = z.object({
      progressPercent: z.coerce.number().int().min(0).max(100).optional(),
      selfAssessment: z.string().optional(),
      managerFeedback: z.string().optional(),
      status: z.enum(['Not Started', 'In Progress', 'Completed']).optional()
    });
    const data = schema.parse(req.body);

    // Only managers/HR/Admin can edit managerFeedback
    if (!isAdminOrHR && !isManager) {
      delete data.managerFeedback;
    }

    if (data.progressPercent === 100 && !data.status) {
      data.status = 'Completed';
    }

    const updated = await prisma.goal.update({ where: { id }, data });
    res.json({ goal: updated });
  } catch (err) {
    next(err);
  }
});

router.post('/reviews', authorizeRoles('SUPER_ADMIN', 'HR_MANAGER', 'DEPARTMENT_MANAGER'), async (req, res, next) => {
  try {
    const schema = z.object({
      employeeId: z.coerce.number().int().positive(),
      quarter: z.enum(['Q1', 'Q2', 'Q3', 'Q4']),
      year: z.coerce.number().int().min(2023).max(2030),
      rating: z.coerce.number().min(1).max(5),
      strengths: z.string().min(5),
      improvements: z.string().min(5),
      trainingRecommendations: z.string().optional()
    });
    const data = schema.parse(req.body);

    if (req.user.role === 'DEPARTMENT_MANAGER') {
      const teamIds = await getAuthorizedTeamIds(req.user);
      if (!teamIds.includes(data.employeeId)) {
        return res.status(403).json({ error: 'Cannot review employees outside your reporting team.' });
      }
    }

    const review = await prisma.performanceReview.create({
      data: {
        ...data,
        reviewerId: req.user.employeeId || 1,
        status: 'Completed'
      }
    });
    res.status(201).json({ review });
  } catch (err) {
    next(err);
  }
});

module.exports = router;

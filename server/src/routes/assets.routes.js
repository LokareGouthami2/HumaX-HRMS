const express = require('express');
const { z } = require('zod');
const prisma = require('../utils/prisma');
const { authenticate, authorizeRoles } = require('../middleware/auth');
const { getISTDateParts } = require('../utils/hrHelpers');
const { logAudit } = require('../utils/audit');

const router = express.Router();
router.use(authenticate);

router.get('/', async (req, res, next) => {
  try {
    const { status, type } = req.query;
    const role = req.user.role;
    const where = {};

    if (role === 'EMPLOYEE') {
      where.assignedEmployeeId = req.user.employeeId;
    } else {
      if (status && status !== 'ALL') where.status = status;
      if (type && type !== 'ALL') where.assetType = type;
    }

    const [assets, employees] = await Promise.all([
      prisma.asset.findMany({
        where,
        include: {
          assignedEmployee: {
            select: { id: true, employeeCode: true, fullName: true, designation: true, department: { select: { name: true } } }
          }
        },
        orderBy: { assetCode: 'asc' }
      }),
      ['SUPER_ADMIN', 'HR_MANAGER'].includes(role)
        ? prisma.employee.findMany({
            where: { employmentStatus: { not: 'Inactive' } },
            select: { id: true, employeeCode: true, fullName: true },
            orderBy: { employeeCode: 'asc' }
          })
        : Promise.resolve([])
    ]);

    res.json({ assets, employees });
  } catch (err) {
    next(err);
  }
});

router.post('/', authorizeRoles('SUPER_ADMIN', 'HR_MANAGER'), async (req, res, next) => {
  try {
    const schema = z.object({
      assetType: z.enum(['Laptop', 'Monitor', 'Keyboard', 'Mouse', 'Headset', 'Employee ID Card']),
      modelName: z.string().min(2),
      serialNumber: z.string().min(3),
      condition: z.enum(['New', 'Good', 'Fair', 'Needs Repair']).default('New'),
      assignedEmployeeId: z.coerce.number().int().nullable().optional()
    });
    const data = schema.parse(req.body);
    const count = await prisma.asset.count();
    const assetCode = `AST-${String(count + 101).padStart(3, '0')}`;
    const { dateStr } = getISTDateParts(new Date());

    const asset = await prisma.asset.create({
      data: {
        assetCode,
        assetType: data.assetType,
        modelName: data.modelName,
        serialNumber: data.serialNumber,
        condition: data.condition,
        assignedEmployeeId: data.assignedEmployeeId || null,
        assignedDate: data.assignedEmployeeId ? dateStr : null,
        status: data.assignedEmployeeId ? 'Assigned' : 'Available'
      }
    });

    res.status(201).json({ asset });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id/assign', authorizeRoles('SUPER_ADMIN', 'HR_MANAGER'), async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const schema = z.object({
      employeeId: z.coerce.number().int().positive(),
      condition: z.enum(['New', 'Good', 'Fair', 'Needs Repair']).optional()
    });
    const { employeeId, condition } = schema.parse(req.body);
    const { dateStr } = getISTDateParts(new Date());

    const asset = await prisma.asset.update({
      where: { id },
      data: {
        assignedEmployeeId: employeeId,
        assignedDate: dateStr,
        returnDate: null,
        status: 'Assigned',
        ...(condition ? { condition } : {})
      }
    });

    await logAudit({
      userId: req.user.id,
      action: 'ASSIGN_ASSET',
      entityType: 'Asset',
      entityId: id,
      details: `Assigned ${asset.assetCode} to employee ID ${employeeId}.`
    });

    res.json({ asset });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id/return', authorizeRoles('SUPER_ADMIN', 'HR_MANAGER'), async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const { dateStr } = getISTDateParts(new Date());
    const condition = req.body?.condition || 'Good';

    const asset = await prisma.asset.update({
      where: { id },
      data: {
        assignedEmployeeId: null,
        returnDate: dateStr,
        status: condition === 'Needs Repair' ? 'Under Maintenance' : 'Returned',
        condition
      }
    });

    res.json({ asset });
  } catch (err) {
    next(err);
  }
});

module.exports = router;

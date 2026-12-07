const express = require('express');
const bcrypt = require('bcryptjs');
const { z } = require('zod');
const prisma = require('../utils/prisma');
const { signToken, authenticate } = require('../middleware/auth');
const { logAudit } = require('../utils/audit');

const router = express.Router();

const DEMO_ACCOUNTS = {
  SUPER_ADMIN: 'arjun.mehta@nexora.example',
  HR_MANAGER: 'priya.sharma@nexora.example',
  DEPARTMENT_MANAGER: 'aditya.kumar@nexora.example',
  EMPLOYEE: 'neha.patel@nexora.example'
};

function setAuthCookie(res, token) {
  res.cookie('humax_token', token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 7 * 24 * 60 * 60 * 1000
  });
}

function formatUserPayload(user) {
  return {
    id: user.id,
    email: user.email,
    role: user.role,
    isDemoAccount: user.isDemoAccount,
    employeeId: user.employeeId,
    employee: user.employee
      ? {
          id: user.employee.id,
          employeeCode: user.employee.employeeCode,
          firstName: user.employee.firstName,
          lastName: user.employee.lastName,
          fullName: user.employee.fullName,
          avatarInitials: user.employee.avatarInitials,
          avatarColor: user.employee.avatarColor,
          designation: user.employee.designation,
          workMode: user.employee.workMode,
          employmentStatus: user.employee.employmentStatus,
          department: user.employee.department
        }
      : null
  };
}

router.post('/login', async (req, res, next) => {
  try {
    const schema = z.object({
      email: z.string().email(),
      password: z.string().min(4)
    });
    const { email, password } = schema.parse(req.body);

    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase().trim() },
      include: { employee: { include: { department: true } } }
    });

    if (!user || !user.isActive) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    await prisma.user.update({
      where: { id: user.id },
      data: { lastLogin: new Date() }
    });

    const token = signToken({ userId: user.id, role: user.role });
    setAuthCookie(res, token);

    await logAudit({
      userId: user.id,
      action: 'USER_LOGIN',
      entityType: 'User',
      entityId: user.id,
      details: `${user.email} signed in (${user.role}).`
    });

    res.json({ token, user: formatUserPayload(user) });
  } catch (err) {
    next(err);
  }
});

router.post('/demo-login', async (req, res, next) => {
  try {
    const schema = z.object({
      role: z.enum(['SUPER_ADMIN', 'HR_MANAGER', 'DEPARTMENT_MANAGER', 'EMPLOYEE'])
    });
    const { role } = schema.parse(req.body);
    const demoEmail = DEMO_ACCOUNTS[role];

    const user = await prisma.user.findUnique({
      where: { email: demoEmail },
      include: { employee: { include: { department: true } } }
    });

    if (!user || !user.isDemoAccount || !user.isActive) {
      return res.status(404).json({ error: 'Fictional demo account not found. Please run database seed.' });
    }

    await prisma.user.update({
      where: { id: user.id },
      data: { lastLogin: new Date() }
    });

    const token = signToken({ userId: user.id, role: user.role });
    setAuthCookie(res, token);

    await logAudit({
      userId: user.id,
      action: 'DEMO_LOGIN',
      entityType: 'User',
      entityId: user.id,
      details: `Demo session started as ${role} (${user.email}).`
    });

    res.json({ token, user: formatUserPayload(user) });
  } catch (err) {
    next(err);
  }
});

router.post('/logout', (req, res) => {
  res.clearCookie('humax_token');
  res.json({ message: 'Logged out successfully.' });
});

router.get('/me', authenticate, async (req, res) => {
  const org = await prisma.organization.findFirst({ include: { settings: true } });
  res.json({
    user: formatUserPayload(req.user),
    organization: org
      ? {
          name: org.name,
          shortName: org.shortName,
          tagline: org.tagline,
          isDemoData: org.isDemoData,
          settings: org.settings
        }
      : null
  });
});

router.get('/public-summary', async (req, res, next) => {
  try {
    const [org, empCount, deptCount, jobCount] = await Promise.all([
      prisma.organization.findFirst({ include: { settings: true } }),
      prisma.employee.count({ where: { employmentStatus: { not: 'Inactive' } } }),
      prisma.department.count(),
      prisma.jobOpening.count({ where: { status: 'Open' } })
    ]);
    res.json({
      product: {
        name: 'HumaX HRMS',
        tagline: 'Empowering People. Simplifying Work.',
        developer: 'Gouthami Lokare'
      },
      fictionalClient: org
        ? {
            name: org.name,
            shortName: org.shortName,
            industry: org.industry,
            headquarters: org.headquarters,
            isDemoData: org.isDemoData,
            activeEmployees: empCount,
            departments: deptCount,
            openPositions: jobCount
          }
        : null
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;

const jwt = require('jsonwebtoken');
const prisma = require('../utils/prisma');

const JWT_SECRET = process.env.JWT_SECRET || 'humax-local-dev-secret-2026-nexora-demo';

function signToken(payload) {
  return jwt.sign(payload, JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d'
  });
}

async function authenticate(req, res, next) {
  try {
    let token = req.cookies?.humax_token;
    if (!token && req.headers.authorization?.startsWith('Bearer ')) {
      token = req.headers.authorization.slice(7);
    }
    if (!token) {
      return res.status(401).json({ error: 'Authentication required. Please log in.' });
    }

    const decoded = jwt.verify(token, JWT_SECRET);
    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      include: {
        employee: {
          include: {
            department: true
          }
        }
      }
    });

    if (!user || !user.isActive) {
      return res.status(401).json({ error: 'Account is inactive or no longer exists.' });
    }

    req.user = {
      id: user.id,
      email: user.email,
      role: user.role,
      isDemoAccount: user.isDemoAccount,
      employeeId: user.employeeId,
      employee: user.employee
    };

    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired session token.' });
  }
}

function authorizeRoles(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required.' });
    }
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        error: 'Access denied. You do not have permission to perform this action.'
      });
    }
    next();
  };
}

async function getAuthorizedTeamIds(user) {
  if (!user.employeeId) return [];
  const all = await prisma.employee.findMany({
    select: { id: true, managerId: true, departmentId: true }
  });
  // Direct reports + department members managed by this manager
  const teamSet = new Set([user.employeeId]);
  const queue = [user.employeeId];
  while (queue.length > 0) {
    const cur = queue.shift();
    for (const emp of all) {
      if (emp.managerId === cur && !teamSet.has(emp.id)) {
        teamSet.add(emp.id);
        queue.push(emp.id);
      }
    }
  }
  return Array.from(teamSet);
}

function canViewSalary(reqUser, targetEmployeeId) {
  if (['SUPER_ADMIN', 'HR_MANAGER'].includes(reqUser.role)) return true;
  return reqUser.employeeId && reqUser.employeeId === Number(targetEmployeeId);
}

module.exports = {
  signToken,
  authenticate,
  authorizeRoles,
  getAuthorizedTeamIds,
  canViewSalary
};

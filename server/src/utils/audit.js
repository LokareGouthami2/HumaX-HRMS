const prisma = require('./prisma');

async function logAudit({ userId = null, action, entityType, entityId = null, details }) {
  try {
    await prisma.auditLog.create({
      data: {
        userId,
        action,
        entityType,
        entityId: entityId ? String(entityId) : null,
        details
      }
    });
  } catch (err) {
    console.error('Audit log error:', err.message);
  }
}

async function createNotification({ userId, title, message, type = 'info', link = null }) {
  if (!userId) return null;
  try {
    return await prisma.notification.create({
      data: { userId, title, message, type, link }
    });
  } catch (err) {
    console.error('Notification error:', err.message);
    return null;
  }
}

module.exports = { logAudit, createNotification };

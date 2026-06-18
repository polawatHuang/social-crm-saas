const { PrismaClient } = require('@prisma/client');
const { success, error } = require('../utils/response');

const prisma = new PrismaClient();

const list = async (req, res) => {
  try {
    const { page = 1, limit = 20, unread } = req.query;
    const where = { workspaceId: req.workspace.id, userId: req.user.userId };
    if (unread === 'true') where.isRead = false;

    const [total, items, unreadCount] = await Promise.all([
      prisma.notification.count({ where }),
      prisma.notification.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (Number(page) - 1) * Number(limit),
        take: Number(limit),
      }),
      prisma.notification.count({ where: { ...where, isRead: false } }),
    ]);
    return success(res, items, 200, { page: Number(page), limit: Number(limit), total, unreadCount });
  } catch (err) {
    return error(res, err.message, 500);
  }
};

const markRead = async (req, res) => {
  try {
    await prisma.notification.update({
      where: { id: req.params.id },
      data: { isRead: true },
    });
    return success(res, null);
  } catch (err) {
    return error(res, err.message, 500);
  }
};

const markAllRead = async (req, res) => {
  try {
    await prisma.notification.updateMany({
      where: { workspaceId: req.workspace.id, userId: req.user.userId, isRead: false },
      data: { isRead: true },
    });
    return success(res, null);
  } catch (err) {
    return error(res, err.message, 500);
  }
};

module.exports = { list, markRead, markAllRead };

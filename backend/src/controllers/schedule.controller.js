const { PrismaClient } = require('@prisma/client');
const { success, error } = require('../utils/response');

const prisma = new PrismaClient();

const list = async (req, res) => {
  try {
    const { page = 1, limit = 20, status, channelId } = req.query;
    const where = { workspaceId: req.workspace.id };
    if (status) where.status = status;
    if (channelId) where.channelId = channelId;

    const [total, items] = await Promise.all([
      prisma.scheduledPost.count({ where }),
      prisma.scheduledPost.findMany({
        where,
        include: {
          contentPlan: { select: { id: true, title: true, caption: true, platform: true, mediaUrls: true } },
          channel: { select: { id: true, platform: true, name: true } },
        },
        orderBy: { scheduledAt: 'asc' },
        skip: (Number(page) - 1) * Number(limit),
        take: Number(limit),
      }),
    ]);
    return success(res, items, 200, { page: Number(page), limit: Number(limit), total });
  } catch (err) {
    return error(res, err.message, 500);
  }
};

const calendar = async (req, res) => {
  try {
    const { from, to } = req.query;
    const where = { workspaceId: req.workspace.id };
    if (from || to) {
      where.scheduledAt = {};
      if (from) where.scheduledAt.gte = new Date(from);
      if (to) where.scheduledAt.lte = new Date(to);
    }
    const items = await prisma.scheduledPost.findMany({
      where,
      include: {
        contentPlan: { select: { title: true, platform: true } },
        channel: { select: { platform: true, name: true } },
      },
    });
    return success(res, items);
  } catch (err) {
    return error(res, err.message, 500);
  }
};

const create = async (req, res) => {
  try {
    const post = await prisma.scheduledPost.create({
      data: { ...req.body, workspaceId: req.workspace.id },
      include: { channel: true, contentPlan: true },
    });
    return success(res, post, 201);
  } catch (err) {
    return error(res, err.message, 500);
  }
};

const update = async (req, res) => {
  try {
    const post = await prisma.scheduledPost.update({
      where: { id: req.params.id },
      data: req.body,
    });
    return success(res, post);
  } catch (err) {
    return error(res, err.message, 500);
  }
};

const remove = async (req, res) => {
  try {
    await prisma.scheduledPost.delete({ where: { id: req.params.id } });
    return success(res, null);
  } catch (err) {
    return error(res, err.message, 500);
  }
};

module.exports = { list, calendar, create, update, remove };

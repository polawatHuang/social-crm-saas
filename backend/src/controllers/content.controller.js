const { PrismaClient } = require('@prisma/client');
const { success, error } = require('../utils/response');
const { emitToWorkspace } = require('../socket');

const prisma = new PrismaClient();

const list = async (req, res) => {
  try {
    const { page = 1, limit = 20, status, platform } = req.query;
    const where = { workspaceId: req.workspace.id };
    if (status) where.status = status;
    if (platform) where.platform = platform;

    const [total, items] = await Promise.all([
      prisma.contentPlan.count({ where }),
      prisma.contentPlan.findMany({
        where,
        include: { creator: { select: { id: true, name: true, avatarUrl: true } } },
        orderBy: { createdAt: 'desc' },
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
    const items = await prisma.contentPlan.findMany({
      where,
      include: { creator: { select: { id: true, name: true } } },
      orderBy: { scheduledAt: 'asc' },
    });
    return success(res, items);
  } catch (err) {
    return error(res, err.message, 500);
  }
};

const get = async (req, res) => {
  try {
    const item = await prisma.contentPlan.findFirst({
      where: { id: req.params.id, workspaceId: req.workspace.id },
      include: {
        creator: { select: { id: true, name: true, avatarUrl: true } },
        approver: { select: { id: true, name: true, avatarUrl: true } },
        scheduledPosts: { include: { channel: true } },
      },
    });
    if (!item) return error(res, 'Not found', 404);
    return success(res, item);
  } catch (err) {
    return error(res, err.message, 500);
  }
};

const create = async (req, res) => {
  try {
    const item = await prisma.contentPlan.create({
      data: { ...req.body, workspaceId: req.workspace.id, createdBy: req.user.userId },
    });
    return success(res, item, 201);
  } catch (err) {
    return error(res, err.message, 500);
  }
};

const update = async (req, res) => {
  try {
    const item = await prisma.contentPlan.update({
      where: { id: req.params.id },
      data: req.body,
    });
    return success(res, item);
  } catch (err) {
    return error(res, err.message, 500);
  }
};

const remove = async (req, res) => {
  try {
    await prisma.contentPlan.delete({ where: { id: req.params.id } });
    return success(res, null);
  } catch (err) {
    return error(res, err.message, 500);
  }
};

const submit = async (req, res) => {
  try {
    const item = await prisma.contentPlan.update({
      where: { id: req.params.id },
      data: { status: 'REVIEW' },
    });
    emitToWorkspace(req.workspace.id, 'content:submitted', item);
    return success(res, item);
  } catch (err) {
    return error(res, err.message, 500);
  }
};

const approve = async (req, res) => {
  try {
    const item = await prisma.contentPlan.update({
      where: { id: req.params.id },
      data: { status: 'APPROVED', approvedBy: req.user.userId },
    });
    emitToWorkspace(req.workspace.id, 'content:approved', item);
    return success(res, item);
  } catch (err) {
    return error(res, err.message, 500);
  }
};

const reject = async (req, res) => {
  try {
    const item = await prisma.contentPlan.update({
      where: { id: req.params.id },
      data: { status: 'DRAFT', rejectionNote: req.body.note },
    });
    return success(res, item);
  } catch (err) {
    return error(res, err.message, 500);
  }
};

module.exports = { list, calendar, get, create, update, remove, submit, approve, reject };

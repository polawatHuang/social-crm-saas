const { PrismaClient } = require('@prisma/client');
const { success, error } = require('../utils/response');

const prisma = new PrismaClient();

const list = async (req, res) => {
  try {
    const { page = 1, limit = 20, status } = req.query;
    const where = { workspaceId: req.workspace.id };
    if (status) where.status = status;

    const [total, items] = await Promise.all([
      prisma.campaign.count({ where }),
      prisma.campaign.findMany({
        where,
        include: { _count: { select: { contentPlans: true } } },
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

const get = async (req, res) => {
  try {
    const item = await prisma.campaign.findFirst({
      where: { id: req.params.id, workspaceId: req.workspace.id },
      include: { contentPlans: true },
    });
    if (!item) return error(res, 'Not found', 404);
    return success(res, item);
  } catch (err) {
    return error(res, err.message, 500);
  }
};

const create = async (req, res) => {
  try {
    const item = await prisma.campaign.create({
      data: { ...req.body, workspaceId: req.workspace.id, createdBy: req.user.userId },
    });
    return success(res, item, 201);
  } catch (err) {
    return error(res, err.message, 500);
  }
};

const update = async (req, res) => {
  try {
    const item = await prisma.campaign.update({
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
    await prisma.campaign.delete({ where: { id: req.params.id } });
    return success(res, null);
  } catch (err) {
    return error(res, err.message, 500);
  }
};

module.exports = { list, get, create, update, remove };

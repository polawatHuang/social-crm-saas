const { PrismaClient } = require('@prisma/client');
const { success, error } = require('../utils/response');

const prisma = new PrismaClient();

const list = async (req, res) => {
  try {
    const { page = 1, limit = 20, status, platform, paymentStatus, shippingStatus, search } = req.query;
    const where = { workspaceId: req.workspace.id };
    if (status) where.status = status;
    if (platform) where.platform = platform;
    if (paymentStatus) where.paymentStatus = paymentStatus;
    if (shippingStatus) where.shippingStatus = shippingStatus;
    if (search) where.externalOrderId = { contains: search };

    const [total, items] = await Promise.all([
      prisma.order.count({ where }),
      prisma.order.findMany({
        where,
        include: { customer: { select: { id: true, name: true, phone: true, avatarUrl: true } } },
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
    const order = await prisma.order.findFirst({
      where: { id: req.params.id, workspaceId: req.workspace.id },
      include: { customer: true },
    });
    if (!order) return error(res, 'Order not found', 404);
    return success(res, order);
  } catch (err) {
    return error(res, err.message, 500);
  }
};

const create = async (req, res) => {
  try {
    const order = await prisma.order.create({
      data: { ...req.body, workspaceId: req.workspace.id },
      include: { customer: true },
    });
    return success(res, order, 201);
  } catch (err) {
    return error(res, err.message, 500);
  }
};

const update = async (req, res) => {
  try {
    const order = await prisma.order.update({
      where: { id: req.params.id },
      data: req.body,
    });
    return success(res, order);
  } catch (err) {
    return error(res, err.message, 500);
  }
};

const addTimeline = async (req, res) => {
  try {
    const order = await prisma.order.findFirst({ where: { id: req.params.id } });
    const timeline = Array.isArray(order.timeline) ? order.timeline : [];
    timeline.push({ ...req.body, timestamp: new Date().toISOString() });
    const updated = await prisma.order.update({
      where: { id: req.params.id },
      data: { timeline },
    });
    return success(res, updated);
  } catch (err) {
    return error(res, err.message, 500);
  }
};

module.exports = { list, get, create, update, addTimeline };

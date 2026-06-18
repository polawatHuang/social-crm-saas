const { PrismaClient } = require('@prisma/client');
const { success, error } = require('../utils/response');

const prisma = new PrismaClient();

const list = async (req, res) => {
  try {
    const { page = 1, limit = 20, search, platform } = req.query;
    const where = { workspaceId: req.workspace.id };
    if (platform) where.platform = platform;
    if (search) where.OR = [{ name: { contains: search } }, { sku: { contains: search } }];

    const [total, items] = await Promise.all([
      prisma.product.count({ where }),
      prisma.product.findMany({
        where,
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
    const product = await prisma.product.findFirst({
      where: { id: req.params.id, workspaceId: req.workspace.id },
    });
    if (!product) return error(res, 'Product not found', 404);
    return success(res, product);
  } catch (err) {
    return error(res, err.message, 500);
  }
};

const create = async (req, res) => {
  try {
    const product = await prisma.product.create({
      data: { ...req.body, workspaceId: req.workspace.id },
    });
    return success(res, product, 201);
  } catch (err) {
    return error(res, err.message, 500);
  }
};

const update = async (req, res) => {
  try {
    const product = await prisma.product.update({
      where: { id: req.params.id },
      data: req.body,
    });
    return success(res, product);
  } catch (err) {
    return error(res, err.message, 500);
  }
};

const remove = async (req, res) => {
  try {
    await prisma.product.update({ where: { id: req.params.id }, data: { isActive: false } });
    return success(res, null);
  } catch (err) {
    return error(res, err.message, 500);
  }
};

module.exports = { list, get, create, update, remove };

const { PrismaClient } = require('@prisma/client');
const { success, error } = require('../utils/response');

const prisma = new PrismaClient();

const list = async (req, res) => {
  try {
    const { page = 1, limit = 20, search, tag, stage } = req.query;
    const where = { workspaceId: req.workspace.id };

    if (search) {
      where.OR = [
        { name: { contains: search } },
        { email: { contains: search } },
        { phone: { contains: search } },
      ];
    }

    if (tag) {
      where.tags = { some: { tag } };
    }

    const [total, items] = await Promise.all([
      prisma.customer.count({ where }),
      prisma.customer.findMany({
        where,
        include: {
          tags: true,
          lead: { select: { stage: true, score: true } },
          _count: { select: { orders: true, conversations: true } },
        },
        orderBy: { lastActivityAt: 'desc' },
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
    const customer = await prisma.customer.findFirst({
      where: { id: req.params.id, workspaceId: req.workspace.id },
      include: {
        tags: true,
        notes: { include: { author: { select: { id: true, name: true, avatarUrl: true } } }, orderBy: { createdAt: 'desc' } },
        lead: true,
        _count: { select: { orders: true, conversations: true } },
      },
    });
    if (!customer) return error(res, 'Customer not found', 404);
    return success(res, customer);
  } catch (err) {
    return error(res, err.message, 500);
  }
};

const create = async (req, res) => {
  try {
    const customer = await prisma.customer.create({
      data: { ...req.body, workspaceId: req.workspace.id },
    });
    return success(res, customer, 201);
  } catch (err) {
    return error(res, err.message, 500);
  }
};

const update = async (req, res) => {
  try {
    const customer = await prisma.customer.update({
      where: { id: req.params.id },
      data: { ...req.body, lastActivityAt: new Date() },
    });
    return success(res, customer);
  } catch (err) {
    return error(res, err.message, 500);
  }
};

const remove = async (req, res) => {
  try {
    await prisma.customer.delete({ where: { id: req.params.id } });
    return success(res, null);
  } catch (err) {
    return error(res, err.message, 500);
  }
};

const addTag = async (req, res) => {
  try {
    const { tag } = req.body;
    await prisma.customerTag.upsert({
      where: { customerId_tag: { customerId: req.params.id, tag } },
      create: { customerId: req.params.id, workspaceId: req.workspace.id, tag },
      update: {},
    });
    return success(res, null);
  } catch (err) {
    return error(res, err.message, 500);
  }
};

const removeTag = async (req, res) => {
  try {
    await prisma.customerTag.deleteMany({
      where: { customerId: req.params.id, tag: req.params.tag },
    });
    return success(res, null);
  } catch (err) {
    return error(res, err.message, 500);
  }
};

const addNote = async (req, res) => {
  try {
    const note = await prisma.customerNote.create({
      data: {
        customerId: req.params.id,
        workspaceId: req.workspace.id,
        authorId: req.user.userId,
        content: req.body.content,
      },
      include: { author: { select: { id: true, name: true, avatarUrl: true } } },
    });
    return success(res, note, 201);
  } catch (err) {
    return error(res, err.message, 500);
  }
};

const getOrders = async (req, res) => {
  try {
    const orders = await prisma.order.findMany({
      where: { customerId: req.params.id, workspaceId: req.workspace.id },
      orderBy: { createdAt: 'desc' },
    });
    return success(res, orders);
  } catch (err) {
    return error(res, err.message, 500);
  }
};

const getConversations = async (req, res) => {
  try {
    const conversations = await prisma.conversation.findMany({
      where: { customerId: req.params.id, workspaceId: req.workspace.id },
      include: { channel: { select: { platform: true, name: true } } },
      orderBy: { lastMessageAt: 'desc' },
    });
    return success(res, conversations);
  } catch (err) {
    return error(res, err.message, 500);
  }
};

const getRecommendations = async (req, res) => {
  try {
    const customer = await prisma.customer.findFirst({
      where: { id: req.params.id },
      include: { tags: true, orders: { take: 10, orderBy: { createdAt: 'desc' } } },
    });
    const tagNames = customer.tags.map((t) => t.tag);
    const products = await prisma.product.findMany({
      where: { workspaceId: req.workspace.id, isActive: true },
      take: 5,
    });
    return success(res, { products, tags: tagNames });
  } catch (err) {
    return error(res, err.message, 500);
  }
};

module.exports = { list, get, create, update, remove, addTag, removeTag, addNote, getOrders, getConversations, getRecommendations };

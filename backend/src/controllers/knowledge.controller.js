const { PrismaClient } = require('@prisma/client');
const { success, error } = require('../utils/response');
const { callMiniMax } = require('../utils/minimax');

const prisma = new PrismaClient();

const list = async (req, res) => {
  try {
    const { page = 1, limit = 20, type, search } = req.query;
    const where = { workspaceId: req.workspace.id };
    if (type) where.type = type;
    if (search) where.OR = [{ title: { contains: search } }, { content: { contains: search } }];

    const [total, items] = await Promise.all([
      prisma.knowledgeBase.count({ where }),
      prisma.knowledgeBase.findMany({
        where,
        select: { id: true, title: true, type: true, tags: true, viewCount: true, createdAt: true, updatedAt: true },
        orderBy: { updatedAt: 'desc' },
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
    const item = await prisma.knowledgeBase.findFirst({
      where: { id: req.params.id, workspaceId: req.workspace.id },
    });
    if (!item) return error(res, 'Not found', 404);
    await prisma.knowledgeBase.update({ where: { id: item.id }, data: { viewCount: { increment: 1 } } });
    return success(res, item);
  } catch (err) {
    return error(res, err.message, 500);
  }
};

const create = async (req, res) => {
  try {
    const item = await prisma.knowledgeBase.create({
      data: { ...req.body, workspaceId: req.workspace.id, createdBy: req.user.userId },
    });
    return success(res, item, 201);
  } catch (err) {
    return error(res, err.message, 500);
  }
};

const update = async (req, res) => {
  try {
    const item = await prisma.knowledgeBase.update({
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
    await prisma.knowledgeBase.delete({ where: { id: req.params.id } });
    return success(res, null);
  } catch (err) {
    return error(res, err.message, 500);
  }
};

const search = async (req, res) => {
  try {
    const { query } = req.body;
    const articles = await prisma.knowledgeBase.findMany({
      where: {
        workspaceId: req.workspace.id,
        OR: [{ title: { contains: query } }, { content: { contains: query } }],
      },
      take: 5,
    });

    let aiAnswer = null;
    if (articles.length > 0 && process.env.MINIMAX_API_KEY) {
      const context = articles.map((a) => `${a.title}: ${a.content.substring(0, 500)}`).join('\n\n');
      aiAnswer = await callMiniMax([
        { role: 'user', content: `Based on this knowledge base, answer: "${query}"\n\n${context}` },
      ]);
    }

    return success(res, { articles, aiAnswer });
  } catch (err) {
    return error(res, err.message, 500);
  }
};

module.exports = { list, get, create, update, remove, search };

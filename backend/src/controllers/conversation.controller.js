const { PrismaClient } = require('@prisma/client');
const { success, error } = require('../utils/response');
const { emitToWorkspace, emitToConversation } = require('../socket');

const prisma = new PrismaClient();

const list = async (req, res) => {
  try {
    const { page = 1, limit = 50, status, channelId, platform, agentId, search, isPinned } = req.query;
    const where = { workspaceId: req.workspace.id };
    if (status) where.status = status;
    if (channelId) where.channelId = channelId;
    if (platform) where.channel = { platform };
    if (agentId) where.assignedAgentId = agentId;
    if (isPinned === 'true') where.isPinned = true;
    if (search) {
      where.customer = { ...(where.customer || {}), name: { contains: search } };
    }

    const [total, items] = await Promise.all([
      prisma.conversation.count({ where }),
      prisma.conversation.findMany({
        where,
        include: {
          customer: { select: { id: true, name: true, avatarUrl: true, phone: true } },
          channel: { select: { id: true, platform: true, name: true } },
          assignedAgent: { select: { id: true, name: true, avatarUrl: true } },
          messages: { take: 1, orderBy: { createdAt: 'desc' }, select: { content: true, contentType: true, createdAt: true } },
        },
        orderBy: [{ isPinned: 'desc' }, { lastMessageAt: 'desc' }],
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
    const conversation = await prisma.conversation.findFirst({
      where: { id: req.params.id, workspaceId: req.workspace.id },
      include: {
        customer: true,
        channel: true,
        assignedAgent: { select: { id: true, name: true, avatarUrl: true } },
      },
    });
    if (!conversation) return error(res, 'Not found', 404);
    return success(res, conversation);
  } catch (err) {
    return error(res, err.message, 500);
  }
};

const create = async (req, res) => {
  try {
    const conversation = await prisma.conversation.create({
      data: { ...req.body, workspaceId: req.workspace.id },
      include: { customer: true, channel: true },
    });
    emitToWorkspace(req.workspace.id, 'conversation:new', conversation);
    return success(res, conversation, 201);
  } catch (err) {
    return error(res, err.message, 500);
  }
};

const update = async (req, res) => {
  try {
    const conversation = await prisma.conversation.update({
      where: { id: req.params.id },
      data: req.body,
      include: { customer: true, channel: true, assignedAgent: { select: { id: true, name: true, avatarUrl: true } } },
    });
    emitToWorkspace(req.workspace.id, 'conversation:updated', conversation);
    return success(res, conversation);
  } catch (err) {
    return error(res, err.message, 500);
  }
};

const assign = async (req, res) => {
  try {
    const { agentId } = req.body;
    const conversation = await prisma.conversation.update({
      where: { id: req.params.id },
      data: { assignedAgentId: agentId },
      include: { assignedAgent: { select: { id: true, name: true, avatarUrl: true } } },
    });
    emitToWorkspace(req.workspace.id, 'conversation:updated', conversation);
    return success(res, conversation);
  } catch (err) {
    return error(res, err.message, 500);
  }
};

const resolve = async (req, res) => {
  try {
    const conversation = await prisma.conversation.update({
      where: { id: req.params.id },
      data: { status: 'RESOLVED' },
    });
    emitToWorkspace(req.workspace.id, 'conversation:updated', conversation);
    return success(res, conversation);
  } catch (err) {
    return error(res, err.message, 500);
  }
};

module.exports = { list, get, create, update, assign, resolve };

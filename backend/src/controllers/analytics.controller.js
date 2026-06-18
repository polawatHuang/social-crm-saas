const { PrismaClient } = require('@prisma/client');
const { success, error } = require('../utils/response');

const prisma = new PrismaClient();

const overview = async (req, res) => {
  try {
    const wid = req.workspace.id;
    const { from, to } = req.query;
    const dateFilter = {};
    if (from) dateFilter.gte = new Date(from);
    if (to) dateFilter.lte = new Date(to);
    const createdFilter = Object.keys(dateFilter).length ? { createdAt: dateFilter } : {};

    const [customers, orders, conversations, leads, revenue] = await Promise.all([
      prisma.customer.count({ where: { workspaceId: wid, ...createdFilter } }),
      prisma.order.count({ where: { workspaceId: wid, ...createdFilter } }),
      prisma.conversation.count({ where: { workspaceId: wid, ...createdFilter } }),
      prisma.lead.count({ where: { workspaceId: wid } }),
      prisma.order.aggregate({
        where: { workspaceId: wid, paymentStatus: 'PAID', ...createdFilter },
        _sum: { totalAmount: true },
      }),
    ]);

    const openConvs = await prisma.conversation.count({ where: { workspaceId: wid, status: 'OPEN' } });
    const resolvedConvs = await prisma.conversation.count({ where: { workspaceId: wid, status: 'RESOLVED', ...createdFilter } });

    return success(res, {
      customers,
      orders,
      conversations,
      openConversations: openConvs,
      resolvedConversations: resolvedConvs,
      leads,
      revenue: revenue._sum.totalAmount || 0,
    });
  } catch (err) {
    return error(res, err.message, 500);
  }
};

const conversations = async (req, res) => {
  try {
    const wid = req.workspace.id;

    const byStatus = await prisma.conversation.groupBy({
      by: ['status'],
      where: { workspaceId: wid },
      _count: true,
    });

    const members = await prisma.workspaceMember.findMany({
      where: { workspaceId: wid, isActive: true },
      include: { user: { select: { id: true, name: true, avatarUrl: true } } },
    });

    const agentStats = await Promise.all(
      members.map(async (m) => {
        const count = await prisma.conversation.count({
          where: { workspaceId: wid, assignedAgentId: m.userId },
        });
        return { agent: m.user, conversationCount: count };
      })
    );

    return success(res, { byStatus, agentStats });
  } catch (err) {
    return error(res, err.message, 500);
  }
};

const content = async (req, res) => {
  try {
    const wid = req.workspace.id;
    const byStatus = await prisma.contentPlan.groupBy({
      by: ['status'],
      where: { workspaceId: wid },
      _count: true,
    });
    const byPlatform = await prisma.contentPlan.groupBy({
      by: ['platform'],
      where: { workspaceId: wid },
      _count: true,
    });
    return success(res, { byStatus, byPlatform });
  } catch (err) {
    return error(res, err.message, 500);
  }
};

const agents = async (req, res) => {
  try {
    const wid = req.workspace.id;
    const members = await prisma.workspaceMember.findMany({
      where: { workspaceId: wid, isActive: true, role: { in: ['AGENT', 'SALES', 'MANAGER'] } },
      include: { user: { select: { id: true, name: true, avatarUrl: true } } },
    });
    const stats = await Promise.all(
      members.map(async (m) => {
        const [total, resolved, open] = await Promise.all([
          prisma.conversation.count({ where: { workspaceId: wid, assignedAgentId: m.userId } }),
          prisma.conversation.count({ where: { workspaceId: wid, assignedAgentId: m.userId, status: 'RESOLVED' } }),
          prisma.conversation.count({ where: { workspaceId: wid, assignedAgentId: m.userId, status: 'OPEN' } }),
        ]);
        return { ...m.user, role: m.role, total, resolved, open };
      })
    );
    return success(res, stats);
  } catch (err) {
    return error(res, err.message, 500);
  }
};

const revenue = async (req, res) => {
  try {
    const wid = req.workspace.id;
    const byPlatform = await prisma.order.groupBy({
      by: ['platform'],
      where: { workspaceId: wid, paymentStatus: 'PAID' },
      _sum: { totalAmount: true },
      _count: true,
    });
    return success(res, { byPlatform });
  } catch (err) {
    return error(res, err.message, 500);
  }
};

const realtime = async (req, res) => {
  try {
    const wid = req.workspace.id;
    const [openConvs, todayOrders, activeMembers] = await Promise.all([
      prisma.conversation.count({ where: { workspaceId: wid, status: 'OPEN' } }),
      prisma.order.count({
        where: {
          workspaceId: wid,
          createdAt: { gte: new Date(new Date().setHours(0, 0, 0, 0)) },
        },
      }),
      prisma.workspaceMember.count({ where: { workspaceId: wid, isActive: true } }),
    ]);
    return success(res, { openConversations: openConvs, todayOrders, activeMembers, timestamp: new Date() });
  } catch (err) {
    return error(res, err.message, 500);
  }
};

module.exports = { overview, conversations, content, agents, revenue, realtime };

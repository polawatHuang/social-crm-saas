const { PrismaClient } = require('@prisma/client');
const { success, error } = require('../utils/response');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

const listMembers = async (req, res) => {
  try {
    const members = await prisma.workspaceMember.findMany({
      where: { workspaceId: req.workspace.id },
      include: { user: { select: { id: true, name: true, email: true, avatarUrl: true, isActive: true, createdAt: true } } },
      orderBy: { joinedAt: 'asc' },
    });
    return success(res, members);
  } catch (err) {
    return error(res, err.message, 500);
  }
};

const invite = async (req, res) => {
  try {
    const { email, name, role, password } = req.body;
    const currentUser = await prisma.user.findUnique({ where: { id: req.user.userId } });

    let user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      const passwordHash = await bcrypt.hash(password || 'TempPass123!', 12);
      user = await prisma.user.create({
        data: { email, name, passwordHash, orgId: currentUser.orgId },
      });
    }

    const existing = await prisma.workspaceMember.findFirst({
      where: { workspaceId: req.workspace.id, userId: user.id },
    });

    if (existing) {
      const updated = await prisma.workspaceMember.update({
        where: { id: existing.id },
        data: { role, isActive: true },
        include: { user: { select: { id: true, name: true, email: true, avatarUrl: true } } },
      });
      return success(res, updated);
    }

    const member = await prisma.workspaceMember.create({
      data: { workspaceId: req.workspace.id, userId: user.id, role },
      include: { user: { select: { id: true, name: true, email: true, avatarUrl: true } } },
    });
    return success(res, member, 201);
  } catch (err) {
    return error(res, err.message, 500);
  }
};

const updateMember = async (req, res) => {
  try {
    const member = await prisma.workspaceMember.update({
      where: { id: req.params.memberId },
      data: req.body,
      include: { user: { select: { id: true, name: true, email: true, avatarUrl: true } } },
    });
    return success(res, member);
  } catch (err) {
    return error(res, err.message, 500);
  }
};

const removeMember = async (req, res) => {
  try {
    await prisma.workspaceMember.update({
      where: { id: req.params.memberId },
      data: { isActive: false },
    });
    return success(res, null);
  } catch (err) {
    return error(res, err.message, 500);
  }
};

module.exports = { listMembers, invite, updateMember, removeMember };

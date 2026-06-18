const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const { PrismaClient } = require('@prisma/client');
const { signAccessToken, signRefreshToken, verifyRefreshToken } = require('../utils/jwt');

const prisma = new PrismaClient();

const register = async ({ orgName, workspaceName, email, password, name }) => {
  const existingUser = await prisma.user.findUnique({ where: { email } });
  if (existingUser) throw { status: 409, message: 'Email already registered' };

  const passwordHash = await bcrypt.hash(password, 12);
  const orgSlug = orgName.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '') + '-' + Date.now();
  const wsSlug = workspaceName.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');

  const result = await prisma.$transaction(async (tx) => {
    const org = await tx.organization.create({
      data: { name: orgName, slug: orgSlug, plan: 'FREE' },
    });

    const user = await tx.user.create({
      data: { orgId: org.id, email, passwordHash, name },
    });

    const workspace = await tx.workspace.create({
      data: { orgId: org.id, name: workspaceName, slug: wsSlug },
    });

    await tx.workspaceMember.create({
      data: { workspaceId: workspace.id, userId: user.id, role: 'OWNER' },
    });

    await tx.subscription.create({
      data: { orgId: org.id, plan: 'FREE', status: 'TRIAL', seats: 5 },
    });

    return { org, user, workspace };
  });

  const { user, workspace } = result;
  const accessToken = signAccessToken({ userId: user.id, orgId: user.orgId });
  const refreshToken = signRefreshToken({ userId: user.id });

  await prisma.refreshToken.create({
    data: {
      userId: user.id,
      token: refreshToken,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    },
  });

  return {
    accessToken,
    refreshToken,
    user: { id: user.id, email: user.email, name: user.name, avatarUrl: user.avatarUrl },
    workspace: { id: workspace.id, name: workspace.name, slug: workspace.slug },
  };
};

const login = async ({ email, password, deviceInfo }) => {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || !user.isActive) throw { status: 401, message: 'Invalid credentials' };

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) throw { status: 401, message: 'Invalid credentials' };

  const member = await prisma.workspaceMember.findFirst({
    where: { userId: user.id, isActive: true },
    include: { workspace: true },
    orderBy: { joinedAt: 'asc' },
  });

  const accessToken = signAccessToken({ userId: user.id, orgId: user.orgId });
  const refreshToken = signRefreshToken({ userId: user.id });

  await prisma.refreshToken.create({
    data: {
      userId: user.id,
      token: refreshToken,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      deviceInfo,
    },
  });

  return {
    accessToken,
    refreshToken,
    user: { id: user.id, email: user.email, name: user.name, avatarUrl: user.avatarUrl, orgId: user.orgId },
    workspace: member?.workspace ? {
      id: member.workspace.id,
      name: member.workspace.name,
      slug: member.workspace.slug,
      role: member.role,
    } : null,
  };
};

const refresh = async (token) => {
  let payload;
  try {
    payload = verifyRefreshToken(token);
  } catch {
    throw { status: 401, message: 'Invalid or expired refresh token' };
  }

  const stored = await prisma.refreshToken.findUnique({ where: { token } });
  if (!stored || stored.expiresAt < new Date()) {
    throw { status: 401, message: 'Refresh token not found or expired' };
  }

  await prisma.refreshToken.delete({ where: { token } });

  const newRefreshToken = signRefreshToken({ userId: payload.userId });
  await prisma.refreshToken.create({
    data: {
      userId: payload.userId,
      token: newRefreshToken,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    },
  });

  const accessToken = signAccessToken({ userId: payload.userId });
  return { accessToken, refreshToken: newRefreshToken };
};

const logout = async (token) => {
  if (token) {
    await prisma.refreshToken.deleteMany({ where: { token } }).catch(() => {});
  }
};

const getMe = async (userId) => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, email: true, name: true, avatarUrl: true, orgId: true, createdAt: true },
  });
  if (!user) throw { status: 404, message: 'User not found' };

  const memberships = await prisma.workspaceMember.findMany({
    where: { userId, isActive: true },
    include: { workspace: { select: { id: true, name: true, slug: true } } },
  });

  return { ...user, workspaces: memberships.map((m) => ({ ...m.workspace, role: m.role })) };
};

module.exports = { register, login, refresh, logout, getMe };

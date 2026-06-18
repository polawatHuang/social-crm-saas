const router = require('express').Router();
const { authenticate } = require('../middleware/auth');
const { success, error } = require('../utils/response');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

// List workspaces for current user
router.get('/', authenticate, async (req, res) => {
  try {
    const members = await prisma.workspaceMember.findMany({
      where: { userId: req.user.userId, isActive: true },
      include: { workspace: { include: { organization: { select: { name: true, plan: true, logoUrl: true } } } } },
    });
    const workspaces = members.map((m) => ({
      id: m.workspace.id,
      name: m.workspace.name,
      slug: m.workspace.slug,
      timezone: m.workspace.timezone,
      role: m.role,
      organization: m.workspace.organization,
    }));
    return success(res, workspaces);
  } catch (err) {
    return error(res, err.message, 500);
  }
});

// Create workspace under same org
router.post('/', authenticate, async (req, res) => {
  try {
    const { name } = req.body;
    const user = await prisma.user.findUnique({ where: { id: req.user.userId } });
    const slug = name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
    const workspace = await prisma.workspace.create({
      data: { orgId: user.orgId, name, slug },
    });
    await prisma.workspaceMember.create({
      data: { workspaceId: workspace.id, userId: user.id, role: 'OWNER' },
    });
    return success(res, workspace, 201);
  } catch (err) {
    return error(res, err.message, 500);
  }
});

// Update workspace
router.patch('/:id', authenticate, async (req, res) => {
  try {
    const member = await prisma.workspaceMember.findFirst({
      where: { workspaceId: req.params.id, userId: req.user.userId, isActive: true },
    });
    if (!member) return error(res, 'Forbidden', 403);
    const { name, timezone, settings } = req.body;
    const workspace = await prisma.workspace.update({
      where: { id: req.params.id },
      data: { ...(name && { name }), ...(timezone && { timezone }), ...(settings && { settings }) },
    });
    return success(res, workspace);
  } catch (err) {
    return error(res, err.message, 500);
  }
});

module.exports = router;

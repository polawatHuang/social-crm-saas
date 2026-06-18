const { PrismaClient } = require('@prisma/client');
const { error } = require('../utils/response');

const prisma = new PrismaClient();

const resolveWorkspace = async (req, res, next) => {
  const workspaceId = req.headers['x-workspace-id'];
  if (!workspaceId) {
    return error(res, 'Workspace ID required', 400, 'WORKSPACE_REQUIRED');
  }

  try {
    const member = await prisma.workspaceMember.findFirst({
      where: { workspaceId, userId: req.user.userId, isActive: true },
      include: { workspace: true },
    });

    if (!member) {
      return error(res, 'Access denied to workspace', 403, 'WORKSPACE_FORBIDDEN');
    }

    req.workspace = member.workspace;
    req.workspaceMember = member;
    next();
  } catch (err) {
    return error(res, 'Workspace resolution failed', 500);
  }
};

module.exports = { resolveWorkspace };

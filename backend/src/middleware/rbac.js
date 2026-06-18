const { error } = require('../utils/response');

const ROLE_HIERARCHY = {
  SUPER_ADMIN: 8,
  OWNER: 7,
  MANAGER: 6,
  MARKETING: 5,
  SALES: 5,
  AGENT: 4,
  CONTENT_CREATOR: 3,
  VIEWER: 1,
};

const PERMISSIONS = {
  SUPER_ADMIN: ['*'],
  OWNER: ['*'],
  MANAGER: ['conversations:*', 'customers:*', 'content:*', 'orders:*', 'analytics:read', 'team:read', 'settings:read'],
  MARKETING: ['content:*', 'campaigns:*', 'analytics:read', 'customers:read'],
  SALES: ['customers:*', 'orders:*', 'conversations:read', 'analytics:read'],
  AGENT: ['conversations:*', 'customers:read', 'orders:read'],
  CONTENT_CREATOR: ['content:*', 'files:*'],
  VIEWER: ['conversations:read', 'customers:read', 'analytics:read'],
};

const checkPermission = (resource, action) => (req, res, next) => {
  if (!req.workspaceMember) {
    return error(res, 'Workspace context required', 400);
  }

  const role = req.workspaceMember.role;
  const rolePerms = PERMISSIONS[role] || [];

  const hasWildcard = rolePerms.includes('*');
  const hasResourceWildcard = rolePerms.includes(`${resource}:*`);
  const hasExact = rolePerms.includes(`${resource}:${action}`);

  if (hasWildcard || hasResourceWildcard || hasExact) {
    return next();
  }

  return error(res, 'Permission denied', 403, 'FORBIDDEN');
};

module.exports = { checkPermission, ROLE_HIERARCHY };

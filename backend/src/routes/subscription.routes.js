const router = require('express').Router();
const { authenticate } = require('../middleware/auth');
const { resolveWorkspace } = require('../middleware/workspace');
const { PrismaClient } = require('@prisma/client');
const { success, error } = require('../utils/response');

const prisma = new PrismaClient();
router.use(authenticate, resolveWorkspace);

router.get('/', async (req, res) => {
  try {
    const workspace = await prisma.workspace.findUnique({
      where: { id: req.workspace.id },
      include: { organization: { include: { subscriptions: { orderBy: { createdAt: 'desc' }, take: 1 } } } },
    });
    return success(res, workspace?.organization?.subscriptions?.[0] || null);
  } catch (err) {
    return error(res, err.message, 500);
  }
});

module.exports = router;

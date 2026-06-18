const router = require('express').Router();
const { authenticate } = require('../middleware/auth');
const { resolveWorkspace } = require('../middleware/workspace');
const { PrismaClient } = require('@prisma/client');
const { success, error } = require('../utils/response');

const prisma = new PrismaClient();
router.use(authenticate, resolveWorkspace);

router.get('/', async (req, res) => {
  try {
    const { platform, isActive } = req.query;
    const where = { workspaceId: req.workspace.id };
    if (platform) where.platform = platform;
    if (isActive !== undefined) where.isActive = isActive === 'true';
    const channels = await prisma.socialChannel.findMany({ where });
    return success(res, channels);
  } catch (err) {
    return error(res, err.message, 500);
  }
});

router.post('/', async (req, res) => {
  try {
    const channel = await prisma.socialChannel.create({
      data: { ...req.body, workspaceId: req.workspace.id },
    });
    return success(res, channel, 201);
  } catch (err) {
    return error(res, err.message, 500);
  }
});

router.patch('/:id', async (req, res) => {
  try {
    const channel = await prisma.socialChannel.update({
      where: { id: req.params.id },
      data: req.body,
    });
    return success(res, channel);
  } catch (err) {
    return error(res, err.message, 500);
  }
});

router.delete('/:id', async (req, res) => {
  try {
    await prisma.socialChannel.update({
      where: { id: req.params.id },
      data: { isActive: false },
    });
    return success(res, null);
  } catch (err) {
    return error(res, err.message, 500);
  }
});

module.exports = router;

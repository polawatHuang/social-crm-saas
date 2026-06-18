const router = require('express').Router();
const { authenticate } = require('../middleware/auth');
const { resolveWorkspace } = require('../middleware/workspace');
const { PrismaClient } = require('@prisma/client');
const { success, error } = require('../utils/response');

const prisma = new PrismaClient();
router.use(authenticate, resolveWorkspace);

router.get('/', async (req, res) => {
  try {
    const replies = await prisma.savedReply.findMany({
      where: { workspaceId: req.workspace.id },
      orderBy: { title: 'asc' },
    });
    return success(res, replies);
  } catch (err) {
    return error(res, err.message, 500);
  }
});

router.post('/', async (req, res) => {
  try {
    const { title, content, shortcut } = req.body;
    const reply = await prisma.savedReply.create({
      data: { workspaceId: req.workspace.id, title, content, shortcut },
    });
    return success(res, reply, 201);
  } catch (err) {
    return error(res, err.message, 500);
  }
});

router.patch('/:id', async (req, res) => {
  try {
    const reply = await prisma.savedReply.update({
      where: { id: req.params.id },
      data: req.body,
    });
    return success(res, reply);
  } catch (err) {
    return error(res, err.message, 500);
  }
});

router.delete('/:id', async (req, res) => {
  try {
    await prisma.savedReply.delete({ where: { id: req.params.id } });
    return success(res, null);
  } catch (err) {
    return error(res, err.message, 500);
  }
});

module.exports = router;

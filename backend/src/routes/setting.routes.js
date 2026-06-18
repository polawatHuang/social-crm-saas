const router = require('express').Router();
const { authenticate } = require('../middleware/auth');
const { resolveWorkspace } = require('../middleware/workspace');
const { PrismaClient } = require('@prisma/client');
const { success, error } = require('../utils/response');

const prisma = new PrismaClient();
router.use(authenticate, resolveWorkspace);

router.get('/', async (req, res) => {
  try {
    const settings = await prisma.setting.findMany({ where: { workspaceId: req.workspace.id } });
    const obj = Object.fromEntries(settings.map((s) => [s.key, s.value]));
    return success(res, obj);
  } catch (err) {
    return error(res, err.message, 500);
  }
});

router.put('/', async (req, res) => {
  try {
    const entries = Object.entries(req.body);
    await Promise.all(
      entries.map(([key, value]) =>
        prisma.setting.upsert({
          where: { workspaceId_key: { workspaceId: req.workspace.id, key } },
          create: { workspaceId: req.workspace.id, key, value },
          update: { value },
        })
      )
    );
    return success(res, null);
  } catch (err) {
    return error(res, err.message, 500);
  }
});

module.exports = router;

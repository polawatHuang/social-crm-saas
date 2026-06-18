const router = require('express').Router();
const { authenticate } = require('../middleware/auth');
const { resolveWorkspace } = require('../middleware/workspace');
const controller = require('../controllers/analytics.controller');

router.use(authenticate, resolveWorkspace);

router.get('/overview', controller.overview);
router.get('/conversations', controller.conversations);
router.get('/content', controller.content);
router.get('/agents', controller.agents);
router.get('/revenue', controller.revenue);
router.get('/realtime', controller.realtime);

module.exports = router;

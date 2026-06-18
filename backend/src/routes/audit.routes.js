const router = require('express').Router();
const { authenticate } = require('../middleware/auth');
const { resolveWorkspace } = require('../middleware/workspace');
const controller = require('../controllers/audit.controller');

router.use(authenticate, resolveWorkspace);

router.get('/', controller.list);

module.exports = router;

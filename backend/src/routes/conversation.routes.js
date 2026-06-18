const router = require('express').Router();
const { authenticate } = require('../middleware/auth');
const { resolveWorkspace } = require('../middleware/workspace');
const controller = require('../controllers/conversation.controller');

router.use(authenticate, resolveWorkspace);

router.get('/', controller.list);
router.get('/:id', controller.get);
router.post('/', controller.create);
router.patch('/:id', controller.update);
router.post('/:id/assign', controller.assign);
router.post('/:id/resolve', controller.resolve);

module.exports = router;

const router = require('express').Router();
const { authenticate } = require('../middleware/auth');
const { resolveWorkspace } = require('../middleware/workspace');
const controller = require('../controllers/customer.controller');

router.use(authenticate, resolveWorkspace);

router.get('/', controller.list);
router.get('/:id', controller.get);
router.post('/', controller.create);
router.patch('/:id', controller.update);
router.delete('/:id', controller.remove);
router.post('/:id/tags', controller.addTag);
router.delete('/:id/tags/:tag', controller.removeTag);
router.post('/:id/notes', controller.addNote);
router.get('/:id/orders', controller.getOrders);
router.get('/:id/conversations', controller.getConversations);
router.get('/:id/recommendations', controller.getRecommendations);

module.exports = router;

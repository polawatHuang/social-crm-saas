const router = require('express').Router();
const { authenticate } = require('../middleware/auth');
const { resolveWorkspace } = require('../middleware/workspace');
const controller = require('../controllers/schedule.controller');

router.use(authenticate, resolveWorkspace);

router.get('/', controller.list);
router.get('/calendar', controller.calendar);
router.post('/', controller.create);
router.patch('/:id', controller.update);
router.delete('/:id', controller.remove);

module.exports = router;

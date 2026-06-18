const router = require('express').Router();
const { authenticate } = require('../middleware/auth');
const { resolveWorkspace } = require('../middleware/workspace');
const controller = require('../controllers/team.controller');

router.use(authenticate, resolveWorkspace);

router.get('/members', controller.listMembers);
router.post('/invite', controller.invite);
router.patch('/members/:memberId', controller.updateMember);
router.delete('/members/:memberId', controller.removeMember);

module.exports = router;

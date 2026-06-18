const router = require('express').Router();
const { authenticate } = require('../middleware/auth');
const { resolveWorkspace } = require('../middleware/workspace');
const controller = require('../controllers/message.controller');
const { upload } = require('../middleware/upload');

router.use(authenticate, resolveWorkspace);

router.get('/conversation/:conversationId', controller.list);
router.post('/conversation/:conversationId', controller.send);
router.post('/conversation/:conversationId/note', controller.addNote);
router.post('/conversation/:conversationId/attachment', upload.single('file'), controller.sendAttachment);

module.exports = router;

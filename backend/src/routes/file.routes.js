const router = require('express').Router();
const { authenticate } = require('../middleware/auth');
const { resolveWorkspace } = require('../middleware/workspace');
const controller = require('../controllers/file.controller');
const { upload } = require('../middleware/upload');

router.use(authenticate, resolveWorkspace);

router.get('/', controller.list);
router.post('/upload', upload.single('file'), controller.upload);
router.post('/upload-multiple', upload.array('files', 10), controller.uploadMultiple);
router.delete('/:id', controller.remove);

module.exports = router;

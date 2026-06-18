const router = require('express').Router();
const { authenticate } = require('../middleware/auth');
const { resolveWorkspace } = require('../middleware/workspace');
const controller = require('../controllers/ai.controller');

router.use(authenticate, resolveWorkspace);

router.post('/reply-suggestion', controller.replySuggestion);
router.post('/summarize-chat', controller.summarizeChat);
router.post('/generate-caption', controller.generateCaption);
router.post('/generate-hashtags', controller.generateHashtags);
router.post('/generate-campaign', controller.generateCampaign);
router.post('/sentiment-analysis', controller.sentimentAnalysis);
router.post('/lead-score', controller.leadScore);
router.post('/generate-report', controller.generateReport);
router.post('/monthly-plan', controller.monthlyPlan);
router.post('/chat', controller.chat);

module.exports = router;

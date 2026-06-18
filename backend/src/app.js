const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const cookieParser = require('cookie-parser');
const path = require('path');

const authRoutes = require('./routes/auth.routes');
const workspaceRoutes = require('./routes/workspace.routes');
const conversationRoutes = require('./routes/conversation.routes');
const messageRoutes = require('./routes/message.routes');
const customerRoutes = require('./routes/customer.routes');
const leadRoutes = require('./routes/lead.routes');
const contentRoutes = require('./routes/content.routes');
const scheduleRoutes = require('./routes/schedule.routes');
const orderRoutes = require('./routes/order.routes');
const productRoutes = require('./routes/product.routes');
const aiRoutes = require('./routes/ai.routes');
const analyticsRoutes = require('./routes/analytics.routes');
const teamRoutes = require('./routes/team.routes');
const notificationRoutes = require('./routes/notification.routes');
const knowledgeRoutes = require('./routes/knowledge.routes');
const fileRoutes = require('./routes/file.routes');
const auditRoutes = require('./routes/audit.routes');
const automationRoutes = require('./routes/automation.routes');
const savedReplyRoutes = require('./routes/savedReply.routes');
const channelRoutes = require('./routes/channel.routes');
const settingRoutes = require('./routes/setting.routes');
const campaignRoutes = require('./routes/campaign.routes');
const subscriptionRoutes = require('./routes/subscription.routes');

const app = express();

app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true,
}));
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Serve uploaded files
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/workspaces', workspaceRoutes);
app.use('/api/conversations', conversationRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/customers', customerRoutes);
app.use('/api/leads', leadRoutes);
app.use('/api/content', contentRoutes);
app.use('/api/schedule', scheduleRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/products', productRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/team', teamRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/knowledge', knowledgeRoutes);
app.use('/api/files', fileRoutes);
app.use('/api/audit', auditRoutes);
app.use('/api/automations', automationRoutes);
app.use('/api/saved-replies', savedReplyRoutes);
app.use('/api/channels', channelRoutes);
app.use('/api/settings', settingRoutes);
app.use('/api/campaigns', campaignRoutes);
app.use('/api/subscription', subscriptionRoutes);

// Aliases for frontend path conventions
app.use('/api/content-plans', contentRoutes);
app.use('/api/scheduled-posts', scheduleRoutes);
app.use('/api/audit-logs', auditRoutes);

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status || 500).json({
    success: false,
    error: { message: err.message || 'Internal server error' },
  });
});

module.exports = app;

const { callMiniMax } = require('../utils/minimax');
const { success, error } = require('../utils/response');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function getApiKey(workspaceId) {
  const row = await prisma.setting.findUnique({
    where: { workspaceId_key: { workspaceId, key: 'minimax_api_key' } },
  });
  return row?.value || process.env.MINIMAX_API_KEY || null;
}

const replySuggestion = async (req, res) => {
  try {
    const apiKey = await getApiKey(req.workspace.id);
    const { conversationId, tone = 'professional' } = req.body;
    const messages = await prisma.message.findMany({
      where: { conversationId },
      orderBy: { createdAt: 'desc' },
      take: 10,
    });
    const history = messages.reverse().map((m) => `${m.senderType}: ${m.content}`).join('\n');
    const prompt = `You are a helpful customer service agent. Based on this conversation history, suggest a reply in Thai or English matching the customer's language. Tone: ${tone}.\n\nConversation:\n${history}\n\nSuggested reply:`;
    const reply = await callMiniMax([{ role: 'user', content: prompt }], '', 0.7, apiKey);
    return success(res, { suggestion: reply });
  } catch (err) {
    return error(res, err.message, 500);
  }
};

const summarizeChat = async (req, res) => {
  try {
    const apiKey = await getApiKey(req.workspace.id);
    const { conversationId } = req.body;
    const messages = await prisma.message.findMany({
      where: { conversationId, isInternal: false },
      orderBy: { createdAt: 'asc' },
    });
    const history = messages.map((m) => `${m.senderType}: ${m.content}`).join('\n');
    const summary = await callMiniMax([
      { role: 'user', content: `Summarize this customer service conversation in 3-5 bullet points:\n\n${history}` },
    ], '', 0.7, apiKey);
    return success(res, { summary });
  } catch (err) {
    return error(res, err.message, 500);
  }
};

const generateCaption = async (req, res) => {
  try {
    const apiKey = await getApiKey(req.workspace.id);
    const { topic, platform, tone = 'engaging', language = 'Thai' } = req.body;
    const caption = await callMiniMax([
      { role: 'user', content: `Write a social media caption for ${platform} about: "${topic}". Language: ${language}. Tone: ${tone}. Include emojis. Max 3 paragraphs.` },
    ], '', 0.7, apiKey);
    return success(res, { caption });
  } catch (err) {
    return error(res, err.message, 500);
  }
};

const generateHashtags = async (req, res) => {
  try {
    const apiKey = await getApiKey(req.workspace.id);
    const { topic, platform, count = 20 } = req.body;
    const result = await callMiniMax([
      { role: 'user', content: `Generate ${count} relevant hashtags for a ${platform} post about: "${topic}". Return only the hashtags separated by spaces.` },
    ], '', 0.7, apiKey);
    return success(res, { hashtags: result });
  } catch (err) {
    return error(res, err.message, 500);
  }
};

const generateCampaign = async (req, res) => {
  try {
    const apiKey = await getApiKey(req.workspace.id);
    const { brief, budget, duration, channels } = req.body;
    const result = await callMiniMax([
      { role: 'user', content: `Create a complete social media campaign plan for: "${brief}". Budget: ${budget}. Duration: ${duration}. Channels: ${channels?.join(', ')}. Include: objectives, target audience, content ideas, posting schedule, KPIs.` },
    ], '', 0.7, apiKey);
    return success(res, { campaign: result });
  } catch (err) {
    return error(res, err.message, 500);
  }
};

const sentimentAnalysis = async (req, res) => {
  try {
    const apiKey = await getApiKey(req.workspace.id);
    const { text } = req.body;
    const result = await callMiniMax([
      { role: 'user', content: `Analyze the sentiment of this message and return JSON with fields: sentiment (POSITIVE/NEGATIVE/NEUTRAL), score (0-100), intent, emotions[]. Message: "${text}"` },
    ], '', 0.7, apiKey);
    let parsed;
    try { parsed = JSON.parse(result); } catch { parsed = { sentiment: 'NEUTRAL', score: 50, raw: result }; }
    return success(res, parsed);
  } catch (err) {
    return error(res, err.message, 500);
  }
};

const leadScore = async (req, res) => {
  try {
    const apiKey = await getApiKey(req.workspace.id);
    const { customerId } = req.body;
    const customer = await prisma.customer.findFirst({
      where: { id: customerId },
      include: { orders: true, conversations: true, tags: true, lead: true },
    });
    const context = `Customer: ${customer.name}, Orders: ${customer.orders.length}, LTV: ${customer.lifetimeValue}, Tags: ${customer.tags.map(t=>t.tag).join(', ')}`;
    const result = await callMiniMax([
      { role: 'user', content: `Score this lead from 0-100 based on: ${context}. Return JSON: { score: number, reasoning: string, recommendations: string[] }` },
    ], '', 0.7, apiKey);
    let parsed;
    try { parsed = JSON.parse(result); } catch { parsed = { score: 50, reasoning: result }; }
    if (customer.lead) {
      await prisma.lead.update({ where: { id: customer.lead.id }, data: { score: parsed.score } });
    }
    return success(res, parsed);
  } catch (err) {
    return error(res, err.message, 500);
  }
};

const generateReport = async (req, res) => {
  try {
    const apiKey = await getApiKey(req.workspace.id);
    const { metrics, period } = req.body;
    const result = await callMiniMax([
      { role: 'user', content: `Generate a business performance report for period: ${period}. Metrics: ${JSON.stringify(metrics)}. Include: executive summary, key findings, recommendations, next steps.` },
    ], '', 0.7, apiKey);
    return success(res, { report: result });
  } catch (err) {
    return error(res, err.message, 500);
  }
};

const monthlyPlan = async (req, res) => {
  try {
    const apiKey = await getApiKey(req.workspace.id);
    const { month, year, industry, channels, goals } = req.body;
    const result = await callMiniMax([
      { role: 'user', content: `Create a monthly content calendar for ${month} ${year}. Industry: ${industry}. Channels: ${channels?.join(', ')}. Goals: ${goals}. Return 20-30 content ideas with dates, captions, and hashtag suggestions.` },
    ], '', 0.7, apiKey);
    return success(res, { plan: result });
  } catch (err) {
    return error(res, err.message, 500);
  }
};

const chat = async (req, res) => {
  try {
    const apiKey = await getApiKey(req.workspace.id);
    const { messages, context } = req.body;
    const systemPrompt = `You are an AI assistant for a Social CRM platform. Context: ${JSON.stringify(context || {})}. Help with customer service, content creation, analytics insights, and business advice. Respond in the same language as the user.`;
    const reply = await callMiniMax(messages, systemPrompt, 0.7, apiKey);
    return success(res, { reply });
  } catch (err) {
    return error(res, err.message, 500);
  }
};

module.exports = { replySuggestion, summarizeChat, generateCaption, generateHashtags, generateCampaign, sentimentAnalysis, leadScore, generateReport, monthlyPlan, chat };

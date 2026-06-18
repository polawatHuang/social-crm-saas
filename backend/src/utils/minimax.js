const https = require('https');

const MINIMAX_BASE_URL = 'https://api.minimaxi.chat/v1';

async function callMiniMax(messages, systemPrompt = '', temperature = 0.7, apiKey = null) {
  const key = apiKey || process.env.MINIMAX_API_KEY;
  if (!key) throw new Error('MiniMax API key not configured. Please add it in Settings → AI API Keys.');

  const body = JSON.stringify({
    model: 'MiniMax-Text-01',
    messages: [
      ...(systemPrompt ? [{ role: 'system', content: systemPrompt }] : []),
      ...messages,
    ],
    temperature,
    stream: false,
  });

  return new Promise((resolve, reject) => {
    const url = new URL(`${MINIMAX_BASE_URL}/text/chatcompletion_v2`);
    const options = {
      hostname: url.hostname,
      path: url.pathname,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${key}`,
        'Content-Length': Buffer.byteLength(body),
      },
    };

    const req = https.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => (data += chunk));
      res.on('end', () => {
        try {
          const parsed = JSON.parse(data);
          const content = parsed?.choices?.[0]?.message?.content || '';
          resolve(content);
        } catch (e) {
          reject(new Error('Failed to parse MiniMax response'));
        }
      });
    });

    req.on('error', reject);
    req.write(body);
    req.end();
  });
}

module.exports = { callMiniMax };

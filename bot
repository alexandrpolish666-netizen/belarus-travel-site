// Standalone Telegram Bot script for GitHub Pages (Node.js 20.6+ / 22+, zero npm dependencies)
// Run: node --env-file=.env bot/bot.mjs

const BOT_TOKEN = (process.env.TELEGRAM_BOT_TOKEN || '').trim();
const RAW_MINI_APP_URL = (
  process.env.MINI_APP_URL ||
  'https://alexandrpolish666-netizen.github.io/belarus-travel-site/'
).trim();
const MINI_APP_URL = RAW_MINI_APP_URL.includes('?')
  ? RAW_MINI_APP_URL
  : `${RAW_MINI_APP_URL}?v=20261202-tg6`;

if (!/^\d{5,}:[A-Za-z0-9_-]{20,}$/.test(BOT_TOKEN)) {
  console.error('Error: set a valid TELEGRAM_BOT_TOKEN in environment variables or .env');
  process.exit(1);
}

if (!/^https:\/\//i.test(MINI_APP_URL)) {
  console.error('Error: MINI_APP_URL must start with https://');
  process.exit(1);
}

async function tgApi(method, body) {
  const res = await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/${method}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok || !data.ok) {
    throw new Error(data.description || `Telegram API error ${res.status}`);
  }
  return data.result;
}

await tgApi('setChatMenuButton', {
  menu_button: {
    type: 'web_app',
    text: 'Путеводитель',
    web_app: { url: MINI_APP_URL },
  },
});

console.log(`Telegram bot started (long polling). Mini App URL: ${MINI_APP_URL}`);

let offset = 0;
while (true) {
  try {
    const updates = await tgApi('getUpdates', {
      offset,
      timeout: 25,
      allowed_updates: ['message'],
    });

    for (const update of updates) {
      offset = Math.max(offset, update.update_id + 1);
      const msg = update.message;
      const text = typeof msg?.text === 'string' ? msg.text.trim() : '';
      if (!msg?.chat?.id || !/^\/start(?:@[A-Za-z0-9_]+)?(?:\s|$)/i.test(text)) continue;

      const firstName = msg.from?.first_name?.trim() || 'путешественник';
      await tgApi('sendMessage', {
        chat_id: msg.chat.id,
        text:
          `Привет, ${firstName}! Добро пожаловать в интерактивный путеводитель по архитектуре Беларуси.\n\n` +
          `Внутри доступны карта, маршруты, карточки памятников, 3D-спутники, чат с Алисой и «Спроси зубра».`,
        reply_markup: {
          inline_keyboard: [
            [{ text: 'Открыть путеводитель', web_app: { url: MINI_APP_URL } }],
          ],
        },
      });
    }
  } catch (err) {
    console.error('Polling error:', err.message);
    await new Promise((r) => setTimeout(r, 3000));
  }
}

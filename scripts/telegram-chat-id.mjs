// Prints the chat ids that have written to your bot.
// Run: node --env-file=.env.local scripts/telegram-chat-id.mjs
const token = process.env.TELEGRAM_BOT_TOKEN;
if (!token) {
  console.error('Спочатку впишіть TELEGRAM_BOT_TOKEN у файл .env.local');
  process.exit(1);
}

const res = await fetch(`https://api.telegram.org/bot${token}/getUpdates`);
const data = await res.json();
if (!data.ok) {
  console.error('Telegram не прийняв токен:', data.description);
  process.exit(1);
}

const chats = new Map();
for (const update of data.result) {
  const chat = update.message?.chat ?? update.my_chat_member?.chat;
  if (chat) chats.set(chat.id, chat.title ?? chat.first_name ?? chat.username ?? '');
}

if (chats.size === 0) {
  console.log('Повідомлень ще немає. Напишіть своєму боту будь-що і запустіть команду знову.');
} else {
  for (const [id, title] of chats) console.log(`TELEGRAM_CHAT_ID=${id}   (${title})`);
}

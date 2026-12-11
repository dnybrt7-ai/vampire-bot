// 🔮 دستور Blood — هر ۲۴ ساعت یک پیشگویی برای هر نفر
import { PROPHECIES, BLOOD_COOLDOWN_MS, BLOOD_HEADERS } from '../prophecies.js';
import { send, esc } from '../telegram.js';

const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

function remaining(ms) {
  const total = Math.ceil(ms / 60000);
  const h = Math.floor(total / 60);
  const mi = total % 60;
  if (h > 0 && mi > 0) return `${h} ساعت و ${mi} دقیقه`;
  return h > 0 ? `${h} ساعت` : `${mi} دقیقه`;
}

export async function onBlood(env, m, user) {
  const key = `blood:${user.id}`;
  const opts = { reply_parameters: { message_id: m.message_id, allow_sending_without_reply: true } };
  const last = await env.DB.get(key, 'json'); // { at, idx }
  const now = Date.now();

  if (last && now - last.at < BLOOD_COOLDOWN_MS && PROPHECIES[last.idx]) {
    const left = remaining(BLOOD_COOLDOWN_MS - (now - last.at));
    return send(
      env, m.chat.id,
      `⏳ <b>${esc(user.name)}</b>، جام خون هنوز خاموش است.\nپیشگوییِ امروزت:\n\n<blockquote>${esc(PROPHECIES[last.idx])}</blockquote>\n🕯 پیشگویی بعدی: ${left} دیگر`,
      opts
    );
  }

  // پرهیز از تکرارِ بلافاصله‌ی همان پیشگویی قبلی
  let idx;
  do { idx = Math.floor(Math.random() * PROPHECIES.length); }
  while (PROPHECIES.length > 1 && last && idx === last.idx);

  await env.DB.put(key, JSON.stringify({ at: now, idx }));
  return send(
    env, m.chat.id,
    `${pick(BLOOD_HEADERS)}\n\n<b>${esc(user.name)}</b>\n<blockquote>${esc(PROPHECIES[idx])}</blockquote>`,
    opts
  );
}

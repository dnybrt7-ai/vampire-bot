// 👤 ساخت و ارسال پروفایل
import { esc, send, sendPhoto } from './telegram.js';

const dash = (v) => (v && String(v).trim() ? esc(v) : '-');

export function profileText(u, withPhoto = !!u.photo) {
  return (
    `👤 اسم: <b>${esc(u.name)}</b>\n` +
    `🏰 خاندان: ${dash(u.family)}\n` +
    `👑 لقب: ${dash(u.nick)}\n` +
    `⚔️ فعالیت: ${dash(u.activity)}\n` +
    `🕯 ترم: ${dash(u.term)}` +
    (withPhoto ? '' : '\n🖼 تصویر: -')
  );
}

export async function sendProfile(env, chat, u, extra = {}) {
  if (u.photo) {
    const r = await sendPhoto(env, chat, u.photo, profileText(u, true), extra);
    if (r.ok) return r;
  }
  return send(env, chat, profileText(u, false), extra);
}

export const intro = (u) => `<b>${esc(u.name)}</b> — ${esc(u.family || '-')}`;

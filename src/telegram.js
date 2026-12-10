// 📡 توابع کمکی تلگرام
const API = 'https://api.telegram.org/bot';

export async function tg(env, method, params = {}) {
  try {
    const res = await fetch(`${API}${env.BOT_TOKEN}/${method}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(params),
    });
    return await res.json();
  } catch (e) {
    return { ok: false, description: String(e) };
  }
}

export const esc = (s) =>
  String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export const send = (env, chat_id, text, extra = {}) =>
  tg(env, 'sendMessage', {
    chat_id, text, parse_mode: 'HTML',
    link_preview_options: { is_disabled: true }, ...extra,
  });

export const sendPhoto = (env, chat_id, photo, caption, extra = {}) =>
  tg(env, 'sendPhoto', { chat_id, photo, caption, parse_mode: 'HTML', ...extra });

export const copy = (env, chat_id, from_chat_id, message_id, extra = {}) =>
  tg(env, 'copyMessage', { chat_id, from_chat_id, message_id, ...extra });

export const answerCb = (env, id, text = '', show_alert = false) =>
  tg(env, 'answerCallbackQuery', { callback_query_id: id, text, show_alert });

export const editText = (env, chat_id, message_id, text, extra = {}) =>
  tg(env, 'editMessageText', { chat_id, message_id, text, parse_mode: 'HTML', ...extra });

export const del = (env, chat_id, message_id) =>
  tg(env, 'deleteMessage', { chat_id, message_id });

export const btn = (text, data) => ({ text, callback_data: data });
export const urlBtn = (text, url) => ({ text, url });
export const kb = (rows) => ({ inline_keyboard: rows });
export const mention = (id, name) => `<a href="tg://user?id=${id}">${esc(name)}</a>`;

let me = null;
export async function botInfo(env) {
  if (!me) {
    const r = await tg(env, 'getMe');
    me = r.result;
  }
  return me;
}
export const botUsername = async (env) => (await botInfo(env)).username;
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

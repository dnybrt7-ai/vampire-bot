// 🔑 فعال‌سازی ربات در گروه (با رمز، توسط کارمند در پیوی)
import { isStaff } from '../config.js';
import { T } from '../texts.js';
import { send, del, urlBtn, kb, botUsername } from '../telegram.js';
import { getGroup, saveGroup, deleteGroup, setState, clearState } from '../db.js';

const GROUP_TYPES = ['group', 'supergroup'];

export async function promptActivation(env, chat) {
  const bot = await botUsername(env);
  return send(env, chat.id, T.activateGroup, {
    reply_markup: kb([[urlBtn(T.activateBtn, `https://t.me/${bot}?start=act_${chat.id}`)]]),
  });
}

// ربات به گروه اضافه یا از آن حذف شد
export async function onMyChatMember(env, upd) {
  const chat = upd.chat;
  if (!GROUP_TYPES.includes(chat.type)) return;
  const from = upd.old_chat_member?.status;
  const to = upd.new_chat_member?.status;

  if (to === 'left' || to === 'kicked') return deleteGroup(env, chat.id);

  if (['member', 'administrator'].includes(to) && ['left', 'kicked'].includes(from)) {
    const g = await getGroup(env, chat.id);
    if (!g) await saveGroup(env, { id: chat.id, title: chat.title || '', active: false });
    if (!g?.active) return promptActivation(env, chat);
  }
}

// کاربر با دکمهٔ گروه وارد پیوی شد: /start act_<chatId>
export async function startActivation(env, m, chatId) {
  if (!isStaff(m.from.id)) return send(env, m.chat.id, T.notStaff);
  if (!env.ACTIVATION_PASSWORD) return send(env, m.chat.id, T.noPassword);
  const g = await getGroup(env, chatId);
  await setState(env, m.from.id, { step: 'password', chat: chatId });
  return send(env, m.chat.id, T.askPassword(g?.title));
}

export async function onPassword(env, m, st) {
  const uid = m.from.id;
  const text = (m.text || '').trim();

  if (text === '.') {
    await clearState(env, uid);
    return send(env, m.chat.id, T.cancelled);
  }
  if (!m.text) return send(env, m.chat.id, T.wrongPassword);
  del(env, m.chat.id, m.message_id); // رمز را از چت پاک می‌کنیم (اگر شد)

  if (text !== String(env.ACTIVATION_PASSWORD)) return send(env, m.chat.id, T.wrongPassword);

  const r = await send(env, st.chat, T.groupActivated);
  if (!r.ok) {
    await clearState(env, uid);
    return send(env, m.chat.id, T.activationFail);
  }
  const g = (await getGroup(env, st.chat)) || { id: st.chat, title: '' };
  g.active = true;
  await saveGroup(env, g);
  await clearState(env, uid);
  return send(env, m.chat.id, T.activationDone);
}

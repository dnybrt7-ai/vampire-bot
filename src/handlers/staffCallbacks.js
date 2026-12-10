// 🛡 دکمه‌های شیشه‌ای کارمندان: ترم، حذف، ریپلای
import { TERM_CODES, isStaff } from '../config.js';
import { T } from '../texts.js';
import { send, editText, answerCb } from '../telegram.js';
import { getUser, saveUser, deleteUser, setState } from '../db.js';
import { intro } from '../profile.js';

export async function onStaffCallback(env, cb) {
  if (!isStaff(cb.from.id)) return answerCb(env, cb.id, T.staffOnly, true);
  const [kind, id, val] = cb.data.split(':');
  const chat = cb.message.chat.id;
  const mid = cb.message.message_id;
  const u = await getUser(env, Number(id));

  if (!u) {
    await answerCb(env, cb.id, T.gone, true);
    return editText(env, chat, mid, T.gone);
  }

  switch (kind) {
    case 'term': {
      if (!(val in TERM_CODES)) return answerCb(env, cb.id);
      u.term = TERM_CODES[val];
      await saveUser(env, u);
      await answerCb(env, cb.id);
      return editText(env, chat, mid, T.termSet(u.name, u.term));
    }
    case 'del': {
      await answerCb(env, cb.id);
      if (val !== 'y') return editText(env, chat, mid, T.deleteCancelled);
      await deleteUser(env, u);
      return editText(env, chat, mid, T.deleted(u.name));
    }
    case 'rp': {
      await setState(env, cb.from.id, { step: 'reply', target: u.id });
      await answerCb(env, cb.id);
      return send(env, chat, T.replyPrompt(intro(u)));
    }
  }
}

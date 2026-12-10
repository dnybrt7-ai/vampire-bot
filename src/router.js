// 🚦 مسیریابی آپدیت‌های تلگرام
import { isStaff } from './config.js';
import { answerCb } from './telegram.js';
import { getState } from './db.js';
import { onPrivate } from './handlers/private.js';
import { onGroup } from './handlers/group.js';
import { onMyChatMember } from './handlers/activation.js';
import { onRegFamily } from './handlers/register.js';
import { onEditCallback, onEditFamily } from './handlers/edit.js';
import { onStaffCallback } from './handlers/staffCallbacks.js';

async function onCallback(env, cb) {
  if (!cb.message) return answerCb(env, cb.id);
  const [kind, ...rest] = (cb.data || '').split(':');

  if (kind === 'fam') {
    const st = await getState(env, cb.from.id);
    const family = rest.join(':');
    if (st?.step === 'reg_family') return onRegFamily(env, cb, st, family);
    if (st?.step === 'edit_family') return onEditFamily(env, cb, family);
    return answerCb(env, cb.id);
  }
  if (kind === 'ed') return onEditCallback(env, cb);
  if (['term', 'del', 'rp'].includes(kind)) return onStaffCallback(env, cb);
  return answerCb(env, cb.id);
}

export async function handleUpdate(env, up) {
  if (up.my_chat_member) return onMyChatMember(env, up.my_chat_member);
  if (up.callback_query) return onCallback(env, up.callback_query);

  const m = up.message;
  if (!m || !m.from || m.from.is_bot) return;
  if (m.chat.type === 'private') return onPrivate(env, m);
  if (['group', 'supergroup'].includes(m.chat.type)) return onGroup(env, m);
}

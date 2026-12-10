// 💬 همهٔ پیام‌های پیوی ربات
import { isStaff } from '../config.js';
import { getUser, getState, clearState } from '../db.js';
import { sendProfile } from '../profile.js';
import { beginRegistration, onRegState } from './register.js';
import { showEditMenu, onEditState } from './edit.js';
import { parseStaffCommand, runStaffCommand } from './staff.js';
import { onStaffState } from './staffState.js';
import { onPassword, startActivation } from './activation.js';
import { relayToStaff } from './relay.js';
import { send } from '../telegram.js';
import { T } from '../texts.js';

async function onStart(env, m) {
  const payload = (m.text.split(/\s+/)[1] || '').trim();
  if (payload.startsWith('act_')) return startActivation(env, m, payload.slice(4));

  const u = await getUser(env, m.from.id);
  if (!u) return beginRegistration(env, m.chat.id, m.from);
  await clearState(env, m.from.id);
  return send(env, m.chat.id, T.welcomeBack(u.name));
}

export async function onPrivate(env, m) {
  const uid = m.from.id;
  const text = (m.text || '').trim();

  if (/^\/start(@\w+)?(\s|$)/i.test(text)) return onStart(env, m);

  const staff = isStaff(uid);
  const sc = staff && m.text ? parseStaffCommand(text) : null;
  const st = await getState(env, uid);

  if (st) {
    // وسط لقب/فعالیت اگر دستور کارمند بزند، مرحله لغو و دستور اجرا می‌شود
    if (sc && (st.step === 'nick' || st.step === 'activity')) {
      await clearState(env, uid);
      return runStaffCommand(env, m, sc);
    }
    if (st.step.startsWith('reg_')) return onRegState(env, m, st);
    if (st.step.startsWith('edit_')) return onEditState(env, m, st);
    if (st.step === 'password') return onPassword(env, m, st);
    if (staff) return onStaffState(env, m, st);
    return clearState(env, uid);
  }

  if (sc) return runStaffCommand(env, m, sc);

  const user = await getUser(env, uid);
  if (!user) return beginRegistration(env, m.chat.id, m.from);

  const c = text.replace(/^\//, '').toLowerCase();
  if (c === 'edit') return showEditMenu(env, m.chat.id);
  if (c === 'profile' || c === 'پروفایل') return sendProfile(env, m.chat.id, user);

  if (staff) return; // کارمند بیرون از روندها پیام عادی نمی‌فرستد
  return relayToStaff(env, m, user);
}

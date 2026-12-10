// 🛠 ویرایش پروفایل (فقط اسم، خاندان، سوگندنامه، تصویر)
import { FAMILIES, OATH_MIN_LENGTH, OATH_MAX_LENGTH } from '../config.js';
import { T, fText } from '../texts.js';
import { send, editText, answerCb, btn, kb } from '../telegram.js';
import { getUser, saveUser, setState, clearState, setName, freeName } from '../db.js';
import { sendProfile } from '../profile.js';
import { checkName, familyKb } from './register.js';

const editKb = () =>
  kb([
    [btn('🕯 نام', 'ed:name'), btn('🏰 خاندان', 'ed:family')],
    [btn('📜 سوگندنامه', 'ed:oath'), btn('🖼 تصویر', 'ed:photo')],
    [btn('✖️ بستن', 'ed:close')],
  ]);

export const showEditMenu = (env, chat) => send(env, chat, T.editMenu, { reply_markup: editKb() });

export async function onEditCallback(env, cb) {
  const uid = cb.from.id;
  const chat = cb.message.chat.id;
  const what = cb.data.split(':')[1];
  await answerCb(env, cb.id);
  if (!(await getUser(env, uid))) return;

  if (what === 'close') {
    await clearState(env, uid);
    return editText(env, chat, cb.message.message_id, T.editClosed);
  }
  if (!['name', 'family', 'oath', 'photo'].includes(what)) return;
  await setState(env, uid, { step: `edit_${what}` });
  if (what === 'family') return send(env, chat, T.editAskFamily, { reply_markup: familyKb() });
  return send(env, chat, T.editAsk[what]);
}

export async function onEditFamily(env, cb, family) {
  const uid = cb.from.id;
  const user = await getUser(env, uid);
  if (!user || !FAMILIES.includes(family)) return answerCb(env, cb.id);
  user.family = family;
  await saveUser(env, user);
  await clearState(env, uid);
  await answerCb(env, cb.id);
  await editText(env, cb.message.chat.id, cb.message.message_id, T.familyPicked(family));
  await send(env, cb.message.chat.id, T.editDone);
  return sendProfile(env, cb.message.chat.id, user);
}

export async function onEditState(env, m, st) {
  const uid = m.from.id;
  const chat = m.chat.id;
  const text = (m.text || '').trim();

  if (/^(لغو|cancel|\/cancel)$/i.test(text)) {
    await clearState(env, uid);
    return send(env, chat, T.editCancelled);
  }
  const user = await getUser(env, uid);
  if (!user) return clearState(env, uid);

  switch (st.step) {
    case 'edit_family':
      return send(env, chat, T.useButtons, { reply_markup: familyKb() });

    case 'edit_name': {
      if (!m.text) return send(env, chat, T.nameInvalid);
      const err = await checkName(env, text, uid);
      if (err) return send(env, chat, err);
      const old = user.name;
      if (old.toLowerCase() !== text.toLowerCase()) {
        await setName(env, text, uid);
        await freeName(env, old);
      }
      user.name = text;
      user.username = m.from.username || user.username || '';
      await saveUser(env, user);
      await clearState(env, uid);
      await send(env, chat, fText(text));
      break;
    }
    case 'edit_oath': {
      if (!m.text) return send(env, chat, T.oathInvalid);
      if (text.length < OATH_MIN_LENGTH) return send(env, chat, T.oathShort(OATH_MIN_LENGTH));
      if (text.length > OATH_MAX_LENGTH) return send(env, chat, T.oathLong(OATH_MAX_LENGTH));
      user.oath = text;
      await saveUser(env, user);
      await clearState(env, uid);
      break;
    }
    case 'edit_photo': {
      if (m.photo?.length) user.photo = m.photo[m.photo.length - 1].file_id;
      else if (text === '.') user.photo = '';
      else return send(env, chat, T.editAsk.photo);
      await saveUser(env, user);
      await clearState(env, uid);
      break;
    }
    default:
      return;
  }
  await send(env, chat, T.editDone);
  return sendProfile(env, chat, user);
}

// 📝 روند ثبت‌نام
import { FAMILIES, NAME_REGEX, OATH_MIN_LENGTH, OATH_MAX_LENGTH, SPECIAL_NAMES } from '../config.js';
import { T, fText } from '../texts.js';
import { send, editText, answerCb, btn, kb } from '../telegram.js';
import { getByName, setName, saveUser, setState, clearState } from '../db.js';
import { sendProfile } from '../profile.js';

export const familyKb = () => kb([FAMILIES.map((f) => btn(f, `fam:${f}`))]);

// بررسی اسم (فرمت + تکراری + رزرو) — خروجی: متن خطا یا null
export async function checkName(env, text, userId) {
  if (!NAME_REGEX.test(text)) return T.nameInvalid;
  const sp = SPECIAL_NAMES[text.toLowerCase()];
  if (sp?.reservedFor && Number(sp.reservedFor) !== userId) return T.nameTaken;
  const owner = await getByName(env, text);
  if (owner && owner !== userId) return T.nameTaken;
  return null;
}

export async function beginRegistration(env, chatId, from) {
  await setState(env, from.id, { step: 'reg_name', data: {} });
  await send(env, chatId, T.registerIntro);
  await send(env, chatId, T.askName);
}

export async function onRegState(env, m, st) {
  const uid = m.from.id;
  const chat = m.chat.id;
  const text = (m.text || '').trim();

  switch (st.step) {
    case 'reg_name': {
      if (!m.text) return send(env, chat, T.nameInvalid);
      const err = await checkName(env, text, uid);
      if (err) return send(env, chat, err);
      st.data.name = text;
      st.step = 'reg_family';
      await setState(env, uid, st);
      await send(env, chat, fText(text)); // متن F
      return send(env, chat, T.askFamily, { reply_markup: familyKb() });
    }
    case 'reg_family':
      return send(env, chat, T.useButtons, { reply_markup: familyKb() });

    case 'reg_oath': {
      if (!m.text) return send(env, chat, T.oathInvalid);
      if (text.length < OATH_MIN_LENGTH) return send(env, chat, T.oathShort(OATH_MIN_LENGTH));
      if (text.length > OATH_MAX_LENGTH) return send(env, chat, T.oathLong(OATH_MAX_LENGTH));
      st.data.oath = text;
      st.step = 'reg_photo';
      await setState(env, uid, st);
      return send(env, chat, T.welcome(st.data.name, st.data.family));
    }
    case 'reg_photo': {
      let photo = '';
      if (m.photo?.length) photo = m.photo[m.photo.length - 1].file_id;
      else if (text !== '.') return send(env, chat, T.photoAgain);
      return finishRegistration(env, m, st.data, photo);
    }
  }
}

// انتخاب خاندان با دکمه (در حین ثبت‌نام)
export async function onRegFamily(env, cb, st, family) {
  if (!FAMILIES.includes(family)) return answerCb(env, cb.id);
  st.data.family = family;
  st.step = 'reg_oath';
  await setState(env, cb.from.id, st);
  await answerCb(env, cb.id);
  await editText(env, cb.message.chat.id, cb.message.message_id, T.familyPicked(family));
  return send(env, cb.message.chat.id, T.askOath);
}

async function finishRegistration(env, m, d, photo) {
  const uid = m.from.id;
  const chat = m.chat.id;

  // بررسی دوباره (شاید همزمان کسی همین اسم را گرفته باشد)
  const err = await checkName(env, d.name, uid);
  if (err) {
    await setState(env, uid, { step: 'reg_name', data: {} });
    await send(env, chat, err);
    return send(env, chat, T.askName);
  }

  const u = {
    id: uid,
    username: m.from.username || '',
    name: d.name,
    family: d.family,
    oath: d.oath,
    photo,
    nick: '',
    activity: '',
    term: '',
    createdAt: Date.now(),
  };
  await setName(env, u.name, u.id);
  await saveUser(env, u);
  await clearState(env, uid);
  await send(env, chat, T.registered);
  return sendProfile(env, chat, u);
}

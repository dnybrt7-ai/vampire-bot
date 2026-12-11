// 🏰 دستورهای گروه: T1..T4، Profile، Swear
import { GROUP_COMMANDS, TAG_BATCH_SIZE, CHECK_MEMBERSHIP } from '../config.js';
import { T } from '../texts.js';
import { send, tg, mention, urlBtn, kb, botInfo, sleep } from '../telegram.js';
import { getGroup, getUser, listUsers } from '../db.js';
import { sendProfile } from '../profile.js';
import { promptActivation } from './activation.js';
import { onBlood } from './blood.js';

// متن پیام → نام دستور (یا null).  "T1" یا "/T1" یا "/T1@botname"
export function parseGroupCommand(text, botName) {
  let t = text.trim();
  if (t.startsWith('/')) {
    const first = t.slice(1).split(/\s+/)[0];
    const [c, at] = first.split('@');
    if (at && at.toLowerCase() !== botName.toLowerCase()) return null; // دستورِ ربات دیگر
    t = c;
  }
  return GROUP_COMMANDS[t.toLowerCase()] ?? null;
}

export async function onGroup(env, m) {
  if (!m.text) return;
  const me = await botInfo(env);
  const cmd = parseGroupCommand(m.text, me.username);
  if (!cmd) return;

  // گروه باید فعال شده باشد
  const g = await getGroup(env, m.chat.id);
  if (!g?.active) return promptActivation(env, m.chat);

  const replyToCmd = { reply_parameters: { message_id: m.message_id, allow_sending_without_reply: true } };

  // فرستنده باید ثبت‌نام کرده باشد
  const sender = await getUser(env, m.from.id);
  if (!sender) {
    return send(env, m.chat.id, T.oathMissing, {
      ...replyToCmd,
      reply_markup: kb([[urlBtn(T.oathBtn, `https://t.me/${me.username}?start=oath`)]]),
    });
  }

  if (cmd === 'blood') return onBlood(env, m, sender);

  // هدفِ دستور: اگر ریپلای شده، همان شخص؛ وگرنه خودِ فرستنده
  const replied = m.reply_to_message;
  const targetFrom = replied?.from && !m.reply_to_message.forum_topic_created ? replied.from : null;

  if (cmd === 'profile' || cmd === 'swear') {
    let target = sender;
    if (targetFrom) {
      if (targetFrom.is_bot) return send(env, m.chat.id, T.botTarget, replyToCmd);
      target = targetFrom.id === m.from.id ? sender : await getUser(env, targetFrom.id);
      if (!target) return send(env, m.chat.id, T.profileNotFound, replyToCmd);
    }
    if (cmd === 'profile') return sendProfile(env, m.chat.id, target, replyToCmd);
    return send(env, m.chat.id, T.swearText(target), replyToCmd);
  }

  // t1..t4
  return tagTerm(env, m, cmd.slice(1), replied?.message_id);
}

async function tagTerm(env, m, term, replyId) {
  let users = (await listUsers(env)).filter((u) => u.term === term);

  if (CHECK_MEMBERSHIP) {
    const checks = await Promise.all(
      users.map((u) => tg(env, 'getChatMember', { chat_id: m.chat.id, user_id: u.id }))
    );
    users = users.filter((_, i) => {
      const s = checks[i]?.result?.status;
      return s && !['left', 'kicked'].includes(s);
    });
  }

  const replyOpt = replyId
    ? { reply_parameters: { message_id: replyId, allow_sending_without_reply: true } }
    : {};
  if (!users.length) return send(env, m.chat.id, T.noOneInTerm(term), replyOpt);

  for (let i = 0; i < users.length; i += TAG_BATCH_SIZE) {
    const batch = users.slice(i, i + TAG_BATCH_SIZE);
    const header = T.tagHeaders[Math.floor(Math.random() * T.tagHeaders.length)](term);
    const tags = batch.map((u) => mention(u.id, u.name)).join('  ');
    await send(env, m.chat.id, `${header}\n\n${tags}`, replyOpt);
    if (i + TAG_BATCH_SIZE < users.length) await sleep(400);
  }
}

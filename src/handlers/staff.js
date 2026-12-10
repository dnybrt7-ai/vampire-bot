// 🛡 دستورهای کارمندان در پیوی: list و دستورهای شماره‌دار
import { TERM_CODES } from '../config.js';
import { T } from '../texts.js';
import { send, btn, kb } from '../telegram.js';
import { listUsers, getUser, setState } from '../db.js';
import { sendProfile, intro } from '../profile.js';

const MAP = { 'پروفایل': 'profile', 'ترم': 'term', 'لقب': 'nick', 'فعالیت': 'activity', 'حذف': 'delete', 'پیام': 'dm' };

export const normalizeDigits = (s) =>
  s.replace(/[۰-۹]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));

// متن → دستور کارمند (یا null)
export function parseStaffCommand(text) {
  const t = normalizeDigits(text.trim()).replace(/^\//, '');
  if (/^(list|لیست)$/i.test(t)) return { cmd: 'list' };
  if (/^message$/i.test(t)) return { cmd: 'message' };
  const m = t.match(/^(پروفایل|ترم|لقب|فعالیت|حذف|پیام)\s+(\d+)$/);
  if (m) return { cmd: MAP[m[1]], n: Number(m[2]) };
  return null;
}

async function cmdList(env, chat) {
  const users = await listUsers(env);
  if (!users.length) return send(env, chat, T.listEmpty);
  const lines = users.map((u, i) => `${i + 1}. ${u.name} ${u.term || ''}`.trim());
  // تلگرام حداکثر ۴۰۹۶ کاراکتر — اگر زیاد شد تکه‌تکه می‌فرستیم
  let buf = '';
  for (const line of lines) {
    if (buf.length + line.length > 3500) {
      await send(env, chat, buf);
      buf = '';
    }
    buf += line + '\n';
  }
  if (buf) await send(env, chat, buf);
}

export async function runStaffCommand(env, m, c) {
  const chat = m.chat.id;
  const staffId = m.from.id;

  if (c.cmd === 'list') return cmdList(env, chat);
  if (c.cmd === 'message') {
    await setState(env, staffId, { step: 'broadcast' });
    return send(env, chat, T.broadcastPrompt);
  }

  const all = await listUsers(env);
  const meta = all[c.n - 1];
  if (!meta) return send(env, chat, T.badNumber);
  const u = await getUser(env, meta.id);
  if (!u) return send(env, chat, T.gone);

  switch (c.cmd) {
    case 'profile':
      return sendProfile(env, chat, u);

    case 'term':
      return send(env, chat, T.termPrompt(intro(u), u.term), {
        reply_markup: kb([
          [btn('1', `term:${u.id}:1`), btn('2', `term:${u.id}:2`), btn('3', `term:${u.id}:3`), btn('4', `term:${u.id}:4`)],
          [btn('فارغ', `term:${u.id}:f`), btn('Clear', `term:${u.id}:c`)],
        ]),
      });

    case 'nick':
      await setState(env, staffId, { step: 'nick', target: u.id });
      return send(env, chat, T.nickPrompt(intro(u), u.nick));

    case 'activity':
      await setState(env, staffId, { step: 'activity', target: u.id });
      return send(env, chat, T.activityPrompt(intro(u), u.activity));

    case 'delete':
      return send(env, chat, T.deleteConfirm(intro(u)), {
        reply_markup: kb([[btn('✅ بله', `del:${u.id}:y`), btn('❌ خیر', `del:${u.id}:n`)]]),
      });

    case 'dm':
      await setState(env, staffId, { step: 'dm', target: u.id });
      return send(env, chat, T.dmPrompt(intro(u)));
  }
}

export { TERM_CODES };

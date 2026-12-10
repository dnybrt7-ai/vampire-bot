// 📨 پیام کاربران عادی در پیوی → کارمندان (با دکمه ریپلای)
import { STAFF_IDS } from '../config.js';
import { T } from '../texts.js';
import { send, copy, esc, btn, kb } from '../telegram.js';

export async function relayToStaff(env, m, user) {
  const uname = m.from.username ? `\n🔗 @${esc(m.from.username)}` : '';
  const header =
    `📨 <b>پیام از طرف ${esc(user.name)}</b> (${esc(user.family || '-')})${uname}\n🆔 <code>${user.id}</code>`;

  for (const staffId of STAFF_IDS) {
    await send(env, staffId, header);
    await copy(env, staffId, m.chat.id, m.message_id, {
      reply_markup: kb([[btn('↩️ ریپلای', `rp:${user.id}`)]]),
    });
  }
  return send(env, m.chat.id, T.relayAck);
}

// 🛡 مراحل چندمرحله‌ای کارمندان: لقب، فعالیت، پیام، ریپلای، پیام همگانی
import { FIELD_MAX_LENGTH } from '../config.js';
import { T } from '../texts.js';
import { send, copy } from '../telegram.js';
import { getUser, saveUser, clearState, listActiveGroups, deleteGroup } from '../db.js';

const FIELDS = {
  nick: { key: 'nick', label: 'لقبِ' },
  activity: { key: 'activity', label: 'فعالیتِ' },
};

export async function onStaffState(env, m, st) {
  const staffId = m.from.id;
  const chat = m.chat.id;
  const isDot = (m.text || '').trim() === '.';

  switch (st.step) {
    // ---- لقب / فعالیت ----
    case 'nick':
    case 'activity': {
      if (!m.text) return send(env, chat, 'لطفاً متن بفرستید.');
      const u = await getUser(env, st.target);
      if (!u) {
        await clearState(env, staffId);
        return send(env, chat, T.gone);
      }
      const f = FIELDS[st.step];
      u[f.key] = isDot ? '' : m.text.trim().slice(0, FIELD_MAX_LENGTH);
      await saveUser(env, u);
      await clearState(env, staffId);
      return send(env, chat, T.fieldSet(f.label, u.name, u[f.key]));
    }

    // ---- پیام به یک نفر / ریپلای: فقط «یک» پیام ارسال می‌شود ----
    case 'dm':
    case 'reply': {
      await clearState(env, staffId); // اول پاک می‌کنیم تا هرگز دو بار ارسال نشود
      if (isDot) return send(env, chat, T.cancelled);
      const r = await copy(env, st.target, chat, m.message_id);
      return send(env, chat, r.ok ? T.sent : T.sentFail);
    }

    // ---- پیام همگانی به همهٔ گروه‌ها ----
    case 'broadcast': {
      await clearState(env, staffId);
      if (isDot) return send(env, chat, T.cancelled);
      const groups = await listActiveGroups(env);
      let ok = 0;
      for (const g of groups) {
        const r = await copy(env, g.id, chat, m.message_id);
        if (r.ok) ok++;
        else if (r.error_code === 403 || /chat not found|kicked/i.test(r.description || '')) {
          await deleteGroup(env, g.id);
        }
      }
      return send(env, chat, `${T.sent}\n(${ok} گروه)`);
    }
  }
}

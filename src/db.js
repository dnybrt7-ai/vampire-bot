// 🗄 دیتابیس (Cloudflare KV — بایندینگ DB)
const J = JSON.stringify;

// ---- کاربران ----
export const getUser = (env, id) => env.DB.get(`user:${id}`, 'json');

export async function saveUser(env, u) {
  u.updatedAt = Date.now();
  await env.DB.put(`user:${u.id}`, J(u), {
    metadata: { name: u.name, family: u.family, term: u.term || '', at: u.createdAt },
  });
}

// لیست کاربران (مرتب بر اساس زمان ثبت‌نام) فقط با metadata سبک
export async function listUsers(env) {
  const out = [];
  let cursor;
  do {
    const r = await env.DB.list({ prefix: 'user:', cursor });
    for (const k of r.keys) {
      out.push({ id: Number(k.name.slice(5)), ...(k.metadata || {}) });
    }
    cursor = r.list_complete ? undefined : r.cursor;
  } while (cursor);
  return out.sort((a, b) => (a.at || 0) - (b.at || 0) || a.id - b.id);
}

export async function deleteUser(env, u) {
  await env.DB.delete(`user:${u.id}`);
  await env.DB.delete(`name:${u.name.toLowerCase()}`);
  await env.DB.delete(`state:${u.id}`);
}

// ---- ایندکس اسم‌ها (برای جلوگیری از تکراری) ----
export async function getByName(env, name) {
  const id = await env.DB.get(`name:${name.toLowerCase()}`);
  return id ? Number(id) : null;
}
export const setName = (env, name, id) => env.DB.put(`name:${name.toLowerCase()}`, String(id));
export const freeName = (env, name) => env.DB.delete(`name:${name.toLowerCase()}`);

// ---- وضعیت گفتگو (مراحل ثبت‌نام و ...) ----
export const getState = (env, id) => env.DB.get(`state:${id}`, 'json');
export const setState = (env, id, st) =>
  env.DB.put(`state:${id}`, J(st), { expirationTtl: 86400 });
export const clearState = (env, id) => env.DB.delete(`state:${id}`);

// ---- گروه‌ها ----
export const getGroup = (env, id) => env.DB.get(`group:${id}`, 'json');
export const saveGroup = (env, g) =>
  env.DB.put(`group:${g.id}`, J(g), { metadata: { active: !!g.active } });
export const deleteGroup = (env, id) => env.DB.delete(`group:${id}`);

export async function listActiveGroups(env) {
  const out = [];
  let cursor;
  do {
    const r = await env.DB.list({ prefix: 'group:', cursor });
    for (const k of r.keys) {
      if (k.metadata?.active) out.push({ id: Number(k.name.slice(6)) });
    }
    cursor = r.list_complete ? undefined : r.cursor;
  } while (cursor);
  return out;
}

// Genesis volleyball: tells Dad's phone when a workout is finished.
// Also reminds Genesis when she hasn't started one in a while (needs an hourly cron trigger).
// Needs one KV binding named DB. Push keys are made on first use and stay in KV.
const ORIGIN = 'https://erndae.github.io';
const DAYS = { A: 'Upper body & core', B: 'Legs & jumping', C: 'Serve skills + mix' };
const PUSH_HOSTS = [/^fcm\.googleapis\.com$/, /(^|\.)push\.apple\.com$/, /(^|\.)push\.services\.mozilla\.com$/, /(^|\.)notify\.windows\.com$/];
const TTL = 400 * 86400, MAX_PHONES = 4, MAX_DAY = 20;
const enc = new TextEncoder();
const b64 = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const join = (...a) => { const o = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of a) { o.set(x, i); i += x.length } return o };

async function vapid(env) {
  let k = await env.DB.get('vapid', 'json');
  if (!k) {
    const p = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
    k = { pub: b64(await crypto.subtle.exportKey('raw', p.publicKey)), jwk: await crypto.subtle.exportKey('jwk', p.privateKey) };
    await env.DB.put('vapid', JSON.stringify(k));
  }
  return k;
}
async function hkdf(salt, ikm, info, len) {
  const key = await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, key, len * 8));
}
// Standard encrypted web push (RFC 8291 and RFC 8292).
async function push(env, sub, data) {
  const v = await vapid(env), ua = unb64(sub.keys.p256dh), auth = unb64(sub.keys.auth);
  const me = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  const mine = new Uint8Array(await crypto.subtle.exportKey('raw', me.publicKey));
  const theirs = await crypto.subtle.importKey('raw', ua, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const secret = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: theirs }, me.privateKey, 256));
  const ikm = await hkdf(auth, secret, join(enc.encode('WebPush: info\0'), ua, mine), 32), salt = crypto.getRandomValues(new Uint8Array(16));
  const cek = await crypto.subtle.importKey('raw', await hkdf(salt, ikm, enc.encode('Content-Encoding: aes128gcm\0'), 16), 'AES-GCM', false, ['encrypt']);
  const iv = await hkdf(salt, ikm, enc.encode('Content-Encoding: nonce\0'), 12);
  const sealed = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, cek, join(enc.encode(JSON.stringify(data)), new Uint8Array([2]))));
  const body = join(salt, new Uint8Array([0, 0, 16, 0, mine.length]), mine, sealed);
  const part = o => b64(enc.encode(JSON.stringify(o)));
  const head = part({ typ: 'JWT', alg: 'ES256' }) + '.' + part({ aud: new URL(sub.endpoint).origin, exp: Math.floor(Date.now() / 1000) + 43200, sub: ORIGIN + '/GenesisVolleyball/' });
  const sk = await crypto.subtle.importKey('jwk', v.jwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const jwt = head + '.' + b64(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, sk, enc.encode(head)));
  return fetch(sub.endpoint, { method: 'POST', body, headers: { Authorization: `vapid t=${jwt}, k=${v.pub}`, 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', TTL: '86400', Urgency: 'high' } });
}
function cleanSub(s) {
  try {
    const u = new URL(s.endpoint);
    if (u.protocol !== 'https:' || u.port || s.endpoint.length > 1000 || !PUSH_HOSTS.some(r => r.test(u.hostname))) return null;
    if (unb64(s.keys.p256dh).length !== 65 || unb64(s.keys.auth).length !== 16) return null;
    return { endpoint: s.endpoint, keys: { p256dh: s.keys.p256dh, auth: s.keys.auth } };
  } catch { return null }
}
const codeOf = c => { const t = String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); return t.length === 12 ? t : null };
function newCode() {
  const L = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', out = [];
  while (out.length < 12) for (const n of crypto.getRandomValues(new Uint8Array(24))) if (n < 248 && out.length < 12) out.push(L[n % 31]);
  return out.join('');
}
const num = (v, max) => Number.isInteger(v) && v >= 0 && v <= max ? v : 0;
// The wording is made here from a few numbers, so a leaked code can't be used to send other text.
function wording(b) {
  if (b.test) return { title: 'Alerts are working', body: "You'll get one of these when a workout is finished." };
  const d = DAYS[b.day] ? b.day : null; if (!d) return null;
  const bits = [`${DAYS[d]}${b.quick ? ' (Quick 20)' : ''}.`], n = num(b.total, 30), full = num(b.full, 30), p = num(b.passes, 999), w = num(b.week, 3);
  if (n) bits.push(`${Math.min(full, n)} of ${n} exercises complete.`);
  if (p) bits.push(`${p} passes in one video.`);
  if (w) bits.push(`${w} of 3 this week.`);
  return { title: `Volleyball: Day ${d} done`, body: bits.join(' ') };
}
// Reminders. Her phone stores the plan; the hourly run decides if today needs a nudge.
const isDay = d => /^\d{4}-\d{2}-\d{2}$/.test(d || '') && !isNaN(Date.parse(d));
const between = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
function localNow(tz, at) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit' }).formatToParts(at).map(x => [x.type, x.value]));
  const day = `${p.year}-${p.month}-${p.day}`; return { day, hour: +p.hour, wd: new Date(day + 'T12:00:00Z').getUTCDay() };
}
function cleanPlan(b) {
  const sub = cleanSub(b.sub); if (!sub || !isDay(b.last)) return null;
  try { localNow(b.tz, new Date()) } catch { return null }
  return { sub, tz: b.tz, hour: Math.min(20, Math.max(8, num(b.hour, 23) || 16)), gap: b.gap === 1 ? 1 : 2, last: b.last, rest: isDay(b.rest) ? b.rest : '',
    left: ['A', 'B', 'C'].filter(d => Array.isArray(b.left) && b.left.includes(d)), prac: [0, 1, 2, 3, 4, 5, 6].filter(d => Array.isArray(b.prac) && b.prac.includes(d)) };
}
// Returns the message for today, or null for no nudge.
function nudge(r, now) {
  const n = localNow(r.tz, now), away = between(r.last, n.day), hit = d => r.prac.includes((d + 7) % 7);
  if (n.hour !== r.hour || away < r.gap || (r.sent && between(r.sent, n.day) < r.gap) || (r.count || 0) >= 4) return null;
  if (hit(n.wd) || (r.rest && n.day <= r.rest)) return null;
  const near = hit(n.wd + 1) || hit(n.wd - 1), pick = r.left.find(d => !(d === 'B' && near));
  if (r.left.length && !pick) return null;
  return { day: n.day, msg: { title: 'Ready for volleyball?', body: (pick ? `Day ${pick} is next: ${DAYS[pick]}.` : 'Your next workout is ready.') + ' Short on time? Do Quick 20.', id: 'remind' } };
}
async function remindAll(env, now) {
  let cursor;
  do {
    const page = await env.DB.list({ prefix: 'rem:', cursor });
    for (const k of page.keys) try {
      const r = await env.DB.get(k.name, 'json'), t = r && nudge(r, now); if (!t) continue;
      const s = (await push(env, r.sub, t.msg)).status;
      if (s === 404 || s === 410) await env.DB.delete(k.name);
      else if (s >= 200 && s < 300) await env.DB.put(k.name, JSON.stringify({ ...r, sent: t.day, count: (r.count || 0) + 1 }), { expirationTtl: TTL });
    } catch (e) { console.log('reminder failed', String(e)) }
    cursor = page.list_complete ? null : page.cursor;
  } while (cursor);
}
export default {
  async scheduled(event, env) { await remindAll(env, new Date(event.scheduledTime)) },
  async fetch(req, env) {
    const cors = { 'Access-Control-Allow-Origin': ORIGIN, 'Access-Control-Allow-Methods': 'GET,POST', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Max-Age': '86400', Vary: 'Origin' };
    const send = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { ...cors, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    const path = new URL(req.url).pathname;
    try {
      if (req.method === 'GET' && path === '/key') return send({ key: (await vapid(env)).pub });
      if (req.method !== 'POST' || req.headers.get('Origin') !== ORIGIN) return send({ error: 'not allowed' }, 403);
      const raw = await req.text(); if (raw.length > 4000) return send({ error: 'too big' }, 413);
      const b = JSON.parse(raw);
      if (path === '/phone') {
        const sub = cleanSub(b.sub); if (!sub) return send({ error: 'bad phone' }, 400);
        const code = b.code ? codeOf(b.code) : newCode(); if (!code) return send({ error: 'bad code' }, 400);
        const fam = b.code ? await env.DB.get('fam:' + code, 'json') : { subs: [] };
        if (!fam) return send({ error: 'unknown code' }, 404);
        if (b.code && fam.seen > Date.now() - 7 * 864e5 && fam.subs.some(s => s.endpoint === sub.endpoint && s.keys.auth === sub.keys.auth)) return send({ code });
        fam.subs = fam.subs.filter(s => s.endpoint !== sub.endpoint && s.endpoint !== b.old).concat(sub).slice(-MAX_PHONES); fam.seen = Date.now();
        await env.DB.put('fam:' + code, JSON.stringify(fam), { expirationTtl: TTL });
        return send({ code });
      }
      const code = codeOf(b.code), fam = code && await env.DB.get('fam:' + code, 'json');
      if (!fam) return send({ error: 'unknown code' }, 404);
      if (path === '/check') return send({ ok: true, phones: fam.subs.length });
      if (path === '/remove') {
        fam.subs = fam.subs.filter(s => s.endpoint !== b.endpoint); await env.DB.put('fam:' + code, JSON.stringify(fam), { expirationTtl: TTL }); return send({ ok: true });
      }
      if (path === '/remind') {
        if (b.off) { await env.DB.delete('rem:' + code); return send({ ok: true }) }
        const plan = cleanPlan(b); if (!plan) return send({ error: 'bad plan' }, 400);
        const old = await env.DB.get('rem:' + code, 'json') || {};
        // A new workout clears the count, so she only gets 4 nudges in a row at most.
        const same = old.last === plan.last, next = { ...plan, sent: same ? old.sent || '' : '', count: same ? old.count || 0 : 0 };
        if (JSON.stringify(next) !== JSON.stringify(old)) await env.DB.put('rem:' + code, JSON.stringify(next), { expirationTtl: TTL });
        if (!b.test) return send({ ok: true });
        const dk = 'rtest:' + code + ':' + new Date().toISOString().slice(0, 10), used = await env.DB.get(dk, 'json') || 0; if (used >= 5) return send({ error: 'daily limit' }, 429);
        await env.DB.put(dk, String(used + 1), { expirationTtl: 172800 });
        const s = (await push(env, plan.sub, { title: 'Reminders are on', body: "You'll get a nudge if you go a while without a workout.", id: 'remind' })).status;
        return send({ ok: true, sent: s >= 200 && s < 300 ? 1 : 0 });
      }
      if (path === '/done') {
        const msg = wording(b), id = String(b.id || '').replace(/[^\w-]/g, '').slice(0, 40); if (!msg || !id) return send({ error: 'bad update' }, 400);
        const dk = 'day:' + code + ':' + new Date().toISOString().slice(0, 10), day = await env.DB.get(dk, 'json') || { ids: [] };
        if (day.ids.includes(id)) return send({ ok: true, sent: 0, repeat: true });
        if (day.ids.length >= MAX_DAY) return send({ error: 'daily limit' }, 429);
        const res = await Promise.all(fam.subs.map(s => push(env, s, { ...msg, id }).then(r => r.status, () => 0)));
        const gone = fam.subs.filter((s, i) => res[i] === 404 || res[i] === 410), sent = res.filter(s => s >= 200 && s < 300).length;
        if (gone.length) { fam.subs = fam.subs.filter(s => !gone.includes(s)); await env.DB.put('fam:' + code, JSON.stringify(fam), { expirationTtl: TTL }) }
        if (!sent && fam.subs.length) return send({ error: 'push failed', status: res }, 502);
        day.ids.push(id); await env.DB.put(dk, JSON.stringify(day), { expirationTtl: 172800 });
        return send({ ok: true, sent });
      }
      return send({ error: 'not found' }, 404);
    } catch (e) { return send({ error: 'bad request' }, 400) }
  }
};

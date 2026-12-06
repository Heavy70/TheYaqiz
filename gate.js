'use strict';
/* Free-check gate for the public web checker.
   - issue(ip): spends one of the IP's free checks for the UTC day and returns a signed, short-lived pass.
   - check(pass, ip): true while the pass is genuine, unexpired, bound to the same IP and under its call cap.
   In-memory only (the service runs with max-instances=1): a restart resets the counters and invalidates open passes. */
const crypto = require('crypto');

function createGate(opts) {
  const o = Object.assign({ free: 3, secret: '', passTtlMs: 10 * 60 * 1000, passCalls: 12, now: () => Date.now() }, opts || {});
  const secret = o.secret || crypto.randomBytes(32).toString('hex');
  const dayOf = t => new Date(t).toISOString().slice(0, 10);
  let day = dayOf(o.now()), perIp = new Map();
  const used = new Map();

  function roll() {
    const t = o.now(), d = dayOf(t);
    if (d !== day) { day = d; perIp = new Map(); }
    for (const [k, v] of used) if (v.exp < t) used.delete(k);
  }
  const sign = p => crypto.createHmac('sha256', secret).update(p).digest('base64url');

  function left(ip) { roll(); return Math.max(0, o.free - (perIp.get(ip) || 0)); }

  function issue(ip) {
    roll();
    const n = perIp.get(ip) || 0;
    if (n >= o.free) return null;
    perIp.set(ip, n + 1);
    const id = crypto.randomBytes(9).toString('base64url'), exp = o.now() + o.passTtlMs;
    const p = Buffer.from(JSON.stringify({ i: id, ip: String(ip), exp })).toString('base64url');
    used.set(id, { n: 0, exp });
    return { pass: p + '.' + sign(p), left: o.free - n - 1 };
  }

  function check(pass, ip) {
    roll();
    const s = String(pass || '');
    if (s.length < 20 || s.length > 400) return false;
    const dot = s.indexOf('.');
    if (dot < 1) return false;
    const p = s.slice(0, dot), mac = s.slice(dot + 1);
    const want = Buffer.from(sign(p)), got = Buffer.from(mac);
    if (want.length !== got.length || !crypto.timingSafeEqual(want, got)) return false;
    let d;
    try { d = JSON.parse(Buffer.from(p, 'base64url').toString('utf8')); } catch (e) { return false; }
    if (!d || d.ip !== String(ip) || !(d.exp > o.now())) return false;
    const u = used.get(d.i);
    if (!u || u.n >= o.passCalls) return false;
    u.n++;
    return true;
  }
  return { issue, check, left, free: o.free };
}

/* Cloudflare Turnstile server-side verification. No secret configured = captcha off (returns true). A configured secret fails closed. */
async function verifyTurnstile(secret, token, ip, fetchFn) {
  if (!secret) return true;
  if (typeof token !== 'string' || !token || token.length > 2048) return false;
  const ac = new AbortController(), tm = setTimeout(() => ac.abort(), 4000);
  try {
    const r = await (fetchFn || fetch)('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST', signal: ac.signal, headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ secret, response: token, remoteip: String(ip || '') }).toString()
    });
    const j = await r.json();
    return !!(j && j.success === true);
  } catch (e) { return false; } finally { clearTimeout(tm); }
}

module.exports = { createGate, verifyTurnstile };

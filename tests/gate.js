/* Web free-check gate: unit tests for gate.js and an HTTP run against a real server process. */
const assert = require('assert');
const http = require('http');
const { spawn } = require('child_process');
const path = require('path');
const { createGate, verifyTurnstile } = require('../gate.js');

(async () => {
  /* ---- unit: quota, binding, expiry, call cap ---- */
  let t = Date.parse('2026-12-06T10:00:00Z');
  const g = createGate({ free: 3, secret: 's', passCalls: 2, now: () => t });
  const a = g.issue('9.9.9.9'); assert(a && a.left === 2);
  assert(g.issue('9.9.9.9') && g.issue('9.9.9.9'));
  assert.strictEqual(g.issue('9.9.9.9'), null, 'fourth free check refused');
  assert.strictEqual(g.left('9.9.9.9'), 0);
  assert(g.issue('8.8.8.8'), 'another IP has its own quota');
  assert(g.check(a.pass, '9.9.9.9') && g.check(a.pass, '9.9.9.9'));
  assert(!g.check(a.pass, '9.9.9.9'), 'call cap per pass');
  const b = g.issue('7.7.7.7');
  assert(!g.check(b.pass, '6.6.6.6'), 'pass is bound to its IP');
  assert(!g.check(b.pass.slice(0, -2) + 'xx', '7.7.7.7'), 'tampered signature');
  assert(!g.check('', '7.7.7.7') && !g.check('a.b', '7.7.7.7') && !g.check(undefined, '7.7.7.7'));
  t += 11 * 60 * 1000; assert(!g.check(b.pass, '7.7.7.7'), 'expired pass');
  t = Date.parse('2026-12-07T00:00:01Z'); assert.strictEqual(g.left('9.9.9.9'), 3, 'quota resets on a new UTC day');

  /* ---- unit: Turnstile ---- */
  assert.strictEqual(await verifyTurnstile('', '', '1.1.1.1'), true, 'no secret = captcha off');
  assert.strictEqual(await verifyTurnstile('sec', '', '1.1.1.1', async () => ({ json: async () => ({ success: true }) })), false, 'empty token');
  assert.strictEqual(await verifyTurnstile('sec', 'tok', '1.1.1.1', async () => ({ json: async () => ({ success: true }) })), true);
  assert.strictEqual(await verifyTurnstile('sec', 'tok', '1.1.1.1', async () => ({ json: async () => ({ success: false }) })), false);
  assert.strictEqual(await verifyTurnstile('sec', 'tok', '1.1.1.1', async () => { throw new Error('net'); }), false, 'fails closed');

  /* ---- client wiring: the gate is loaded, the app-like features are gone, store links are Coming soon ---- */
  const fs = require('fs'), pub = f => fs.readFileSync(path.join(__dirname, '..', 'public', f), 'utf8');
  const idx = pub('index.html'), abt = pub('about.html'), wg = pub('webgate.js');
  assert(/<script src="\/webgate\.js"><\/script>[\s\S]*WebGate\.init\(\);[^\n]*\napplyLang\(\);/.test(idx), 'index loads webgate.js and initialises it before the first paint');
  assert(/<script src="\/webgate\.js"><\/script>/.test(abt) && /WebGate\.landing\(/.test(abt) && /id="compare"/.test(abt) && /id="wgHero"/.test(abt), 'landing page: hero badges, comparison table');
  assert(!/rel="manifest"/.test(idx) && !/rel="manifest"/.test(abt) && !fs.existsSync(path.join(__dirname, '..', 'public', 'manifest.webmanifest')), 'no web app manifest (not installable)');
  assert(!/serviceWorker\.register/.test(idx) && !/serviceWorker\.register/.test(abt), 'no service worker registration');
  assert(!/apps\.apple\.com|play\.google\.com|itunes\.apple\.com/.test(idx + abt + wg), 'no store links');
  assert(/aria-label="' \+ esc\(s\('badgeAria'/.test(wg) && /قريبًا/.test(wg) && /Coming soon/.test(wg), 'Coming soon badges in Arabic and English');
  assert(/saveHist = function/.test(wg) && /loadWatch = function/.test(wg) && /m === 'img' \? 'msg'/.test(wg), 'history, live feed and screenshot mode are removed');

  /* ---- HTTP ---- */
  const port = 20000 + Math.floor(Math.random() * 20000);
  const env = Object.assign({}, process.env, { PORT: String(port), WEB_FREE_PER_DAY: '3', TURNSTILE_SECRET: '', TURNSTILE_SITEKEY: '', ANTHROPIC_API_KEY: 'test-key-not-used' });
  const srv = spawn(process.execPath, [path.join(__dirname, '..', 'server.js')], { env, stdio: ['ignore', 'pipe', 'pipe'] });
  await new Promise((res, rej) => { srv.stdout.on('data', d => /Yaqiz on/.test(String(d)) && res()); srv.on('error', rej); setTimeout(() => rej(new Error('server did not start')), 8000); });
  const UA = 'Mozilla/5.0 (X11; Linux x86_64) Chrome/120 Safari/537.36';
  const call = (method, p, headers, body) => new Promise((res, rej) => {
    const r = http.request({ host: '127.0.0.1', port, path: p, method, headers: Object.assign({ 'user-agent': UA, 'sec-fetch-site': 'same-origin' }, headers || {}) }, m => {
      let d = ''; m.on('data', c => d += c); m.on('end', () => res({ code: m.statusCode, h: m.headers, body: d }));
    }); r.on('error', rej); if (body) r.write(body); r.end();
  });
  const J = x => { try { return JSON.parse(x.body); } catch (e) { return {}; } };
  try {
    const cfg = J(await call('GET', '/api/config'));
    assert.deepStrictEqual(cfg, { free: 3, turnstile: '' });
    assert.strictEqual((await call('GET', '/api/domain?d=example.com')).code, 403, 'domain needs a pass');
    assert.strictEqual(J(await call('GET', '/api/domain?d=example.com')).error, 'gate');
    assert.strictEqual((await call('POST', '/api/analyze', { 'content-type': 'application/json' }, '{}')).code, 403, 'analyze needs a pass');
    assert.strictEqual((await call('GET', '/api/shot?u=https://example.com')).code, 403);
    assert.strictEqual(J(await call('GET', '/api/watch')).error, 'app_only');
    const passes = [];
    for (let i = 0; i < 3; i++) { const r = await call('POST', '/api/gate', { 'content-type': 'application/json' }, '{}'); assert.strictEqual(r.code, 200); passes.push(J(r).pass); assert.strictEqual(J(r).left, 2 - i); }
    const r4 = await call('POST', '/api/gate', { 'content-type': 'application/json' }, '{}');
    assert.strictEqual(r4.code, 429); assert.strictEqual(J(r4).error, 'free_limit');
    const ok = await call('GET', '/api/domain', { 'x-web-pass': passes[0] });
    assert.strictEqual(ok.code, 400, 'with a pass the request reaches the handler (no host given)');
    assert.strictEqual((await call('GET', '/api/domain?d=a.com', { 'x-web-pass': 'bogus.pass.value.here.1234' })).code, 403);
    /* screenshots / OCR are app-only: an image in the body is refused before any model call */
    const img = await call('POST', '/api/analyze', { 'content-type': 'application/json', 'x-web-pass': passes[1] }, JSON.stringify({ text: 'hi', image: 'AAAA', mediaType: 'image/png' }));
    assert.strictEqual(img.code, 403); assert.strictEqual(J(img).error, 'app_only');
    const bot = await call('POST', '/api/gate', { 'user-agent': 'curl/8.0', 'content-type': 'application/json' }, '{}');
    assert.strictEqual(bot.code, 403, 'scripts are refused by the existing anti-scraping rules');
    const csp = (await call('GET', '/api/config')).h['content-security-policy'];
    assert(/challenges\.cloudflare\.com/.test(csp) && /frame-src 'self'/.test(csp));
  } finally { srv.kill(); }
  console.log('GATE PASS');
})().catch(e => { console.error('GATE FAIL', e && e.stack || e); process.exit(1); });

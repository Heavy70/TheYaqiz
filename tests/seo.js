// SEO: every language URL renders real text, canonical + hreflang + JSON-LD; unknown paths are 404; apex redirects to www.
const { spawn } = require('child_process'), http = require('http'), SEO = require('../seo.js');
const PORT = 8791;
let fails = 0; const ok = (c, n) => { if (!c){ fails++; console.log('FAIL', n); } };
const get = (p, host) => new Promise((res, rej) => http.get({ port:PORT, path:p, headers:host ? { host } : {} }, r => { let b = ''; r.on('data', c => b += c); r.on('end', () => res({ s:r.statusCode, h:r.headers, b })); }).on('error', rej));
const srv = spawn(process.execPath, [__dirname + '/../server.js'], { env:{ ...process.env, PORT } });
srv.stdout.once('data', async () => {
  try {
    for (const l of ['', ...SEO.LANGS]) for (const pg of SEO.PAGES){
      const path = (l ? '/' + l : '') + (pg === 'home' ? '' : '/' + pg) || '/', r = await get(path), n = path + ' ';
      ok(r.s === 200, n + '200');
      ok(r.b.includes(`<link rel="canonical" href="https://www.theyaqiz.com${path}">`), n + 'canonical');
      ok((r.b.match(/<h1\b[^>]*>[^<]+<\/h1>/g) || []).length === 1, n + 'one h1 with text');
      ok((r.b.match(/hreflang="x-default"/g) || []).length === 1, n + 'hreflang');
      ok(!/noindex|<!--/.test(r.b), n + 'indexable, no template marks');
      ok(r.b.includes('/yaqiz-shield.webp') && r.b.includes('/company-logo.webp') && (r.b.match(/data-nav=/g) || []).length >= 13, n + 'shield, wordmark, sidebar');
      ok(/<main[\s\S]*<\/main>/.test(r.b) && !/>undefined</.test(r.b), n + 'content');
      JSON.parse(r.b.match(/application\/ld\+json">(.*?)<\/script>/)[1]);
    }
    { const h = (await get('/ar')).b; ok(h.includes('id="ofh"') && h.includes('class="stats') && h.includes('coverage-map-light') && !/id="feat"|id="wgHero"|webgate/.test(h), 'home holds only the offer, the figures and the map'); }
    { const m = await get('/coverage-map-light.svg'); ok(m.s === 200 && /svg/.test(m.h['content-type']) && m.b.includes('#0d2348') && !m.b.includes('#2b4a68'), 'light map'); }
    { const x = (await get('/sitemap.xml')).b; const u = [...x.matchAll(/<loc>https:\/\/www\.theyaqiz\.com([^<]*)<\/loc>/g)].map(m => m[1]); ok(u.length === 14 * SEO.PAGES.length + SEO.DOCS.length + SEO.ARTICLES.length, 'sitemap size'); for (const q of u.slice(-14)) ok((await get(q)).s === 200, 'sitemap ' + q); }
    ok(/text\/css/.test((await get('/site.css')).h['content-type']) && !(await get('/shell.js')).b.includes('__NAV__'), 'css type, labels filled');
    ok((await get('/en/updates')).h.location === '/updates?lang=en', 'language + document');
    for (const p of ['/privacy', '/updates', '/business', '/shield', '/traffic-fine-scam', '/salik-scam-message', '/fake-job-offer-scam', '/scam-quiz', '/emirates-post-fee-scam', '/emirates-post-address-scam', '/emirates-post-email-whatsapp-scam', '/articles', '/whatsapp-scam-messages', '/romance-scam-messages']) { const b = (await get(p)).b; ok(b.includes('og:title'), p + ' social'); ok(b.includes('id="yq-nav"'), p + ' back/home'); }
    ok((await get('/share.js')).s === 200, 'share js');
    ok((await get('/business-demo')).s === 200, 'business demo');
    ok((await get('/nope')).s === 404, '404');
    ok((await get('/about.html')).s === 301, 'about 301');
    const a = await get('/en?x=1', 'theyaqiz.com'); ok(a.s === 301 && a.h.location === 'https://www.theyaqiz.com/en?x=1', 'apex 301');
    ok((await get('/og.png')).s === 200, 'og image');
  } catch (e){ fails++; console.log('FAIL', e.message); }
  srv.kill(); console.log(fails ? 'SEO FAIL' : 'SEO PASS'); process.exit(fails ? 1 : 0);
});

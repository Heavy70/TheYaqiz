// SEO: every language URL renders real text, canonical + hreflang + JSON-LD; unknown paths are 404; apex redirects to www.
const { spawn } = require('child_process'), http = require('http'), SEO = require('../seo.js');
const PORT = 8791;
let fails = 0; const ok = (c, n) => { if (!c){ fails++; console.log('FAIL', n); } };
const get = (p, host) => new Promise((res, rej) => http.get({ port:PORT, path:p, headers:host ? { host } : {} }, r => { let b = ''; r.on('data', c => b += c); r.on('end', () => res({ s:r.statusCode, h:r.headers, b })); }).on('error', rej));
const srv = spawn(process.execPath, [__dirname + '/../server.js'], { env:{ ...process.env, PORT } });
srv.stdout.once('data', async () => {
  try {
    for (const l of ['', ...SEO.LANGS]){
      const r = await get('/' + l), url = 'https://www.theyaqiz.com/' + l;
      ok(r.s === 200, l + ' 200');
      ok(r.b.includes(`<link rel="canonical" href="${url}">`), l + ' canonical');
      ok(/<h1 id="h1">[^<]+<\/h1>/.test(r.b), l + ' h1 text');
      ok(/id="feat"><div>/.test(r.b) && /id="plf"><div>/.test(r.b), l + ' cards');
      ok((r.b.match(/hreflang="x-default"/g) || []).length === 1, l + ' hreflang');
      ok(!/noindex/.test(r.b), l + ' indexable');
      JSON.parse(r.b.match(/application\/ld\+json">(.*?)<\/script>/)[1]);
    }
    for (const p of ['/privacy', '/updates', '/business', '/traffic-fine-scam', '/salik-scam-message', '/fake-job-offer-scam', '/scam-quiz', '/emirates-post-fee-scam', '/emirates-post-address-scam', '/emirates-post-email-whatsapp-scam', '/articles', '/whatsapp-scam-messages', '/romance-scam-messages']) { const b = (await get(p)).b; ok(b.includes('og:title'), p + ' social'); ok(b.includes('id="yq-nav"'), p + ' back/home'); }
    ok((await get('/share.js')).s === 200, 'share js');
    ok((await get('/business-demo')).s === 200, 'business demo');
    ok((await get('/nope')).s === 404, '404');
    ok((await get('/about.html')).s === 301, 'about 301');
    const a = await get('/en?x=1', 'theyaqiz.com'); ok(a.s === 301 && a.h.location === 'https://www.theyaqiz.com/en?x=1', 'apex 301');
    ok((await get('/og.png')).s === 200, 'og image');
  } catch (e){ fails++; console.log('FAIL', e.message); }
  srv.kill(); console.log(fails ? 'SEO FAIL' : 'SEO PASS'); process.exit(fails ? 1 : 0);
});

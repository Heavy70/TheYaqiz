const assert = require('assert');
const { createCounter } = require('../dlcount.js');
(async () => {
  let n = 0, fail = false;
  const res = (status, body) => ({ status, ok: status < 300, json: async () => body });
  const fetchFn = async (url) => {
    if (fail) return res(403, {});
    if (url.endsWith(':commit')){ n++; return res(200, { writeResults:[{ transformResults:[{ integerValue:String(n) }] }] }); }
    return n ? res(200, { fields:{ n:{ integerValue:String(n) } } }) : res(404, {});
  };
  const c = createCounter({ project:'p', database:'d', token: async () => 't', fetchFn });
  const UA = 'Mozilla/5.0 (Linux; Android 14) Chrome/130';
  assert.strictEqual(await c.count(), 0);
  assert.strictEqual(await c.hit('1.1.1.1', UA), true);
  assert.strictEqual(await c.hit('1.1.1.1', UA), false, 'same visitor, same day');
  assert.strictEqual(await c.hit('2.2.2.2', 'Googlebot/2.1 (+http://www.google.com/bot.html)'), false);
  assert.strictEqual(await c.count(), 1);
  fail = true; await assert.rejects(c.hit('3.3.3.3', UA));
  fail = false; assert.strictEqual(await c.hit('3.3.3.3', UA), true, 'a failed write can be retried');
  assert.strictEqual(await c.count(), 2);
  console.log('DOWNLOADS PASS');
})().catch(e => { console.error(e); process.exit(1); });

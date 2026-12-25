const assert = require('assert');
const { createStat } = require('../dlcount.js');
(async () => {
  const mk = (status, body) => createStat({ project:'p', database:'d', token: async () => 't', fetchFn: async () => ({ status, ok: status < 300, json: async () => body }) });
  assert.deepStrictEqual(await mk(200, { fields:{ n:{ integerValue:'8' }, asof:{ stringValue:'2026-12-21' } } }).read(), { n:8, asof:'2026-12-21' });
  assert.deepStrictEqual(await mk(404, {}).read(), { n:null, asof:'' });
  await assert.rejects(mk(403, {}).read());
  console.log('DOWNLOADS PASS');
})().catch(e => { console.error(e); process.exit(1); });

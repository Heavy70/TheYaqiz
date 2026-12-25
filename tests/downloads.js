const assert = require('assert');
const { createStat } = require('../dlcount.js');
(async () => {
  const csv = rows => Buffer.from('\uFEFFDate,Package Name,Daily Device Installs,Daily User Installs\n' + rows, 'utf16le');
  const files = { 'stats/installs/installs_ae.yaqiz.app_202611_overview.csv': csv('2026-11-30,ae.yaqiz.app,3,2\n'),
    'stats/installs/installs_ae.yaqiz.app_202612_overview.csv': csv('2026-12-01,ae.yaqiz.app,1,1\n2026-12-22,ae.yaqiz.app,4,4\n'),
    'stats/installs/installs_ae.yaqiz.app_202612_country.csv': csv('2026-12-01,ae.yaqiz.app,99,99\n') };
  let fail = false, t = 1e12;
  const fetchFn = async url => {
    if (fail) return { ok:false, status:403 };
    if (url.includes('?prefix=')) return { ok:true, json: async () => ({ items: Object.keys(files).map(name => ({ name })) }) };
    const b = files[decodeURIComponent(url.split('/o/')[1].split('?')[0])];
    return { ok:true, arrayBuffer: async () => b };
  };
  const s = createStat({ bucket:'b', token: async () => 't', fetchFn, now: () => t });
  fail = true; assert.deepStrictEqual(await s.read(), { n:null, asof:'' });
  fail = false; t += 301e3; assert.deepStrictEqual(await s.read(), { n:7, asof:'2026-12-22' });
  fail = true; t += 3601e3; assert.deepStrictEqual(await s.read(), { n:7, asof:'2026-12-22' }, 'keeps the last good figure');
  console.log('DOWNLOADS PASS');
})().catch(e => { console.error(e); process.exit(1); });

/* Daily limits persisted in Firestore: survive a restart, keep raw IPs out, fall back to memory on errors. */
const { createQuota } = require('../quota.js');
const store = new Map(), fails = [];
const ok = (c, m) => { if (!c) fails.push(m); };
const fetchImpl = async (url, o) => {
  const w = JSON.parse(o.body).writes[0], id = w.update.name;
  const n = (store.get(id) || 0) + +w.updateTransforms[0].increment.integerValue; store.set(id, n);
  return { ok:true, json: async () => ({ writeResults:[{ transformResults:[{ integerValue:String(n) }] }] }) };
};
const make = extra => createQuota(Object.assign({ project:'p', token: async () => 't', secret:'s', fetchImpl }, extra));
(async () => {
  ok(await make().take('chat', '1.2.3.4', 1, 2), 'first use allowed');
  ok(!await make().take('chat', '1.2.3.4', 1, 2), 'same visitor blocked after a restart');
  ok(await make().take('chat', '5.6.7.8', 1, 2), 'second visitor allowed (blocked one did not use the total)');
  ok(!await make().take('chat', '9.9.9.9', 1, 2), 'shared daily total enforced');
  ok(await make().spend('ttschars', 90, 100) && !await make().spend('ttschars', 20, 100), 'character budget enforced');
  ok(![...store.keys()].some(k => k.includes('1.2.3.4')), 'raw IP never stored');
  const err = console.error; console.error = () => {};
  ok(await make({ fetchImpl: async () => ({ ok:false, status:403 }) }).take('chat', '1.2.3.4', 1, 2), 'database error falls back to memory limits');
  console.error = err;
  ok(await make({ project:'' }).take('chat', '1.2.3.4', 0, 0), 'off outside Cloud Run');
  if (fails.length){ console.error('QUOTA FAIL\n' + fails.join('\n')); process.exit(1); }
  console.log('QUOTA PASS');
})();

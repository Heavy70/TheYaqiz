/* Daily limits persisted in Firestore: survive a restart, keep raw IPs out, fall back to memory on errors. */
const { createQuota } = require('../quota.js');
const store = new Map(), fails = [];
const ok = (c, m) => { if (!c) fails.push(m); };
let calls = 0;
const fetchImpl = async (url, o) => {
  calls++;
  const writeResults = JSON.parse(o.body).writes.map(w => {
    const id = w.update.name, n = (store.get(id) || 0) + +w.updateTransforms[0].increment.integerValue; store.set(id, n);
    return { transformResults:[{ integerValue:String(n) }] };
  });
  return { ok:true, json: async () => ({ writeResults }) };
};
const make = extra => createQuota(Object.assign({ project:'p', token: async () => 't', secret:'s', fetchImpl }, extra));
(async () => {
  const log = console.log; console.log = () => {};
  ok(await make().take('chat', '1.2.3.4', 1, 2) && calls === 1, 'first use allowed with a single round trip');
  ok(!await make().take('chat', '1.2.3.4', 1, 2), 'same visitor blocked after a restart');
  ok(await make().take('chat', '5.6.7.8', 1, 2), 'second visitor allowed (blocked one did not use the total)');
  ok(!await make().take('chat', '9.9.9.9', 1, 2), 'shared daily total enforced');
  calls = 0; let q = await make().tts('1.2.3.4', 2, 90, 100);
  ok(q.visitor && q.budget && calls === 1, 'voice uses a single round trip');
  q = await make().tts('1.2.3.4', 2, 20, 100); ok(q.visitor && !q.budget, 'character budget enforced');
  q = await make().tts('1.2.3.4', 2, 5, 100); ok(!q.visitor, 'voice visitor limit enforced');
  ok([...store].find(([k]) => k.endsWith('ttschars_all'))[1] === 110, 'blocked visitor does not use the character budget');
  ok(![...store.keys()].some(k => k.includes('1.2.3.4')), 'raw IP never stored');
  const err = console.error; console.error = () => {};
  ok(await make({ fetchImpl: async () => ({ ok:false, status:403 }) }).take('chat', '1.2.3.4', 1, 2), 'database error falls back to memory limits');
  console.error = err;
  ok(await make({ project:'' }).take('chat', '1.2.3.4', 0, 0), 'off outside Cloud Run');
  console.log = log;
  if (fails.length){ console.error('QUOTA FAIL\n' + fails.join('\n')); process.exit(1); }
  console.log('QUOTA PASS');
})();

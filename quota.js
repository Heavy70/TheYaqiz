'use strict';
/* Daily limits kept in Firestore so a redeploy does not reset them. IPs are stored only as a keyed hash.
   If Firestore cannot be reached, the in-memory limits in server.js still apply. */
const crypto = require('crypto');

function createQuota({ project, database = '(default)', collection = 'yaqiz_site_quota', token, secret, fetchImpl = fetch, now = () => new Date() }){
  const docs = `projects/${project}/databases/${database}/documents`;
  /* all counters of one request go in one commit: a single round trip */
  async function add(items){
    const expireAt = new Date(now().getTime() + 2 * 86400e3).toISOString(), t0 = Date.now();
    const r = await fetchImpl(`https://firestore.googleapis.com/v1/${docs}:commit`, { method:'POST',
      headers:{ Authorization:'Bearer ' + await token(), 'Content-Type':'application/json' }, signal:AbortSignal.timeout(1500),
      body:JSON.stringify({ writes: items.map(([id, by]) => ({ update:{ name:`${docs}/${collection}/${id}`, fields:{ expireAt:{ timestampValue:expireAt } } },
        updateMask:{ fieldPaths:['expireAt'] }, updateTransforms:[{ fieldPath:'n', increment:{ integerValue:String(by) } }] })) }) });
    if (!r.ok) throw new Error('firestore ' + r.status);
    const out = (await r.json()).writeResults.map(w => Number(w.transformResults[0].integerValue));
    if (out.length !== items.length || !out.every(Number.isFinite)) throw new Error('firestore bad reply');
    console.log('quota ms', Date.now() - t0);
    return out;
  }
  const day = () => now().toISOString().slice(0, 10);
  const who = (kind, ip) => `${day()}_${kind}_${crypto.createHmac('sha256', secret || 'yaqiz').update(day() + '|' + ip).digest('hex').slice(0, 32)}`;
  const all = kind => `${day()}_${kind}_all`;
  const safe = async (fallback, fn) => {
    if (!project) return fallback;
    try { return await fn(); } catch(e){ console.error('quota', e.message); return fallback; }
  };
  return {
    /* per visitor and shared daily total; a blocked visitor is refunded from the total */
    take: (kind, ip, perIp, total) => safe(true, async () => {
      const [mine, sum] = await add([[who(kind, ip), 1], [all(kind), 1]]);
      if (mine > perIp){ await add([[all(kind), -1]]); return false; }
      return sum <= total;
    }),
    /* voice: visitor count and character budget together */
    tts: (ip, perIp, chars, total) => safe({ visitor:true, budget:true }, async () => {
      const [mine, sum] = await add([[who('tts', ip), 1], [all('ttschars'), chars]]);
      if (mine > perIp){ if (chars) await add([[all('ttschars'), -chars]]); return { visitor:false, budget:false }; }
      return { visitor:true, budget: sum <= total };
    }),
  };
}
module.exports = { createQuota };

'use strict';
/* Daily limits kept in Firestore so a redeploy does not reset them. IPs are stored only as a keyed hash.
   If Firestore cannot be reached, the in-memory limits in server.js still apply. */
const crypto = require('crypto');

function createQuota({ project, database = '(default)', collection = 'yaqiz_site_quota', token, secret, fetchImpl = fetch, now = () => new Date() }){
  const docs = `projects/${project}/databases/${database}/documents`;
  async function add(id, by){
    const expireAt = new Date(now().getTime() + 2 * 86400e3).toISOString();
    const r = await fetchImpl(`https://firestore.googleapis.com/v1/${docs}:commit`, { method:'POST',
      headers:{ Authorization:'Bearer ' + await token(), 'Content-Type':'application/json' }, signal:AbortSignal.timeout(2500),
      body:JSON.stringify({ writes:[{ update:{ name:`${docs}/${collection}/${id}`, fields:{ expireAt:{ timestampValue:expireAt } } },
        updateMask:{ fieldPaths:['expireAt'] }, updateTransforms:[{ fieldPath:'n', increment:{ integerValue:String(by) } }] }] }) });
    if (!r.ok) throw new Error('firestore ' + r.status);
    const n = Number((await r.json()).writeResults[0].transformResults[0].integerValue);
    if (!Number.isFinite(n)) throw new Error('firestore bad reply');
    return n;
  }
  const day = () => now().toISOString().slice(0, 10);
  const safe = async fn => {
    if (!project) return true;
    try { return await fn(); } catch(e){ console.error('quota', e.message); return true; }
  };
  return {
    /* per visitor first: a blocked visitor never uses up the shared daily total */
    take: (kind, ip, perIp, total) => safe(async () => {
      const who = crypto.createHmac('sha256', secret || 'yaqiz').update(day() + '|' + ip).digest('hex').slice(0, 32);
      if (await add(`${day()}_${kind}_${who}`, 1) > perIp) return false;
      return total ? await add(`${day()}_${kind}_all`, 1) <= total : true;
    }),
    spend: (kind, amount, total) => safe(async () => await add(`${day()}_${kind}_all`, amount) <= total),
  };
}
module.exports = { createQuota };

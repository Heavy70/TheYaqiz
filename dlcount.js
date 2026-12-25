// Download-button counter: one number, kept in Firestore (its own database, apart from all other data). Nothing about the visitor is stored.
const BOT = /bot|crawl|spider|slurp|preview|facebookexternalhit|whatsapp\/|curl|wget|headless|monitor/i;

function createCounter({ project, database, token, fetchFn = fetch, now = () => Date.now() }){
  const root = `projects/${project}/databases/${database}/documents`;
  const name = root + '/counters/downloads';
  const api = 'https://firestore.googleapis.com/v1/';
  let cache = null, cacheAt = 0, day = '', seen = new Set();

  async function call(url, opts = {}){
    return fetchFn(url, { ...opts, headers:{ Authorization:'Bearer ' + await token(), 'Content-Type':'application/json' }, signal:AbortSignal.timeout(4000) });
  }
  async function count(){
    if (cache !== null && now() - cacheAt < 60000) return cache;
    const r = await call(api + name);
    if (r.status !== 404 && !r.ok) throw new Error('firestore ' + r.status);
    const j = r.status === 404 ? {} : await r.json();
    cache = +((j.fields && j.fields.n && j.fields.n.integerValue) || 0); cacheAt = now();
    return cache;
  }
  /* one count per visitor address per day; bots are not counted */
  async function hit(ip, ua){
    if (String(ua || '').length < 12 || BOT.test(ua)) return false;
    const d = new Date(now()).toISOString().slice(0, 10);
    if (d !== day || seen.size > 20000){ day = d; seen = new Set(); }
    if (seen.has(ip)) return false;
    seen.add(ip);
    try {
      const r = await call(api + root + ':commit', { method:'POST', body:JSON.stringify({ writes:[{ transform:{ document:name, fieldTransforms:[{ fieldPath:'n', increment:{ integerValue:'1' } }] } }] }) });
      if (!r.ok) throw new Error('firestore ' + r.status);
      const j = await r.json();
      const v = j.writeResults && j.writeResults[0] && j.writeResults[0].transformResults;
      if (v && v[0]){ cache = +v[0].integerValue; cacheAt = now(); }
      return true;
    } catch(e){ seen.delete(ip); throw e; }
  }
  return { count, hit };
}
module.exports = { createCounter };

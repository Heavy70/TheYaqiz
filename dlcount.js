// "Pressed Install on Google Play": the figure from Play Console, stored in Firestore (database yaqiz-site) and set with tools/set-play-count.sh.
function createStat({ project, database, token, fetchFn = fetch, now = () => Date.now() }){
  const url = `https://firestore.googleapis.com/v1/projects/${project}/databases/${database}/documents/counters/play`;
  let cache = null, cacheAt = 0;
  async function read(){
    if (cache && now() - cacheAt < 60000) return cache;
    const r = await fetchFn(url, { headers:{ Authorization:'Bearer ' + await token() }, signal:AbortSignal.timeout(4000) });
    if (r.status !== 404 && !r.ok) throw new Error('firestore ' + r.status);
    const f = r.status === 404 ? {} : (await r.json()).fields || {};
    cache = { n: f.n ? +f.n.integerValue : null, asof: (f.asof && f.asof.stringValue) || '' }; cacheAt = now();
    return cache;
  }
  return { read };
}
module.exports = { createStat };

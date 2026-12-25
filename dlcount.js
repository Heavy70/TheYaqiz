// Google Play installs, read from Play Console's own monthly CSV reports (private bucket, read-only). Nothing is typed in by hand.
const PKG = 'ae.yaqiz.app';

/* Play writes UTF-16LE with a byte-order mark */
function decode(buf){ return (buf[0] === 0xFF && buf[1] === 0xFE ? buf.toString('utf16le') : buf.toString('utf8')).replace(/^\uFEFF/, ''); }
function parseInstalls(text){
  const rows = text.split(/\r?\n/).filter(Boolean).map(l => l.split(',').map(x => x.replace(/^"|"$/g, '')));
  const h = rows.shift() || [], d = h.indexOf('Date'), n = h.indexOf('Daily User Installs');
  if (d < 0 || n < 0) throw new Error('unexpected report columns: ' + h.join('|'));
  return rows.reduce((a, r) => ({ n: a.n + (+r[n] || 0), asof: r[d] > a.asof ? r[d] : a.asof }), { n:0, asof:'' });
}

function createStat({ bucket, token, fetchFn = fetch, now = () => Date.now() }){
  const base = `https://storage.googleapis.com/storage/v1/b/${bucket}/o`;
  let value = { n:null, asof:'' }, next = 0, pending = null;
  async function get(url){
    const r = await fetchFn(url, { headers:{ Authorization:'Bearer ' + await token() }, signal:AbortSignal.timeout(8000) });
    if (!r.ok) throw new Error('reports ' + r.status);
    return r;
  }
  async function refresh(){
    const list = await (await get(base + '?prefix=' + encodeURIComponent(`stats/installs/installs_${PKG}_`))).json();
    const files = (list.items || []).map(o => o.name).filter(x => x.endsWith('_overview.csv'));
    if (!files.length) return { n:null, asof:'' };
    let n = 0, asof = '';
    for (const f of files){
      const p = parseInstalls(decode(Buffer.from(await (await get(base + '/' + encodeURIComponent(f) + '?alt=media')).arrayBuffer())));
      n += p.n; if (p.asof > asof) asof = p.asof;
    }
    return { n, asof };
  }
  /* Play updates the files about once a day: re-read hourly, retry a failure after 5 minutes and keep the last good figure */
  async function read(){
    if (now() < next) return value;
    if (!pending) pending = refresh().then(v => { value = v; next = now() + 3600e3; return value; },
      e => { next = now() + 300e3; console.error('dl', e.message); return value; }).finally(() => { pending = null; });
    return pending;
  }
  return { read };
}
module.exports = { createStat, parseInstalls, decode };

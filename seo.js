// SEO: server-side rendering of the landing page per language (one crawlable URL each), social tags and structured data.
const vm = require('vm');
const ORIGIN = 'https://www.theyaqiz.com';
const RTL = { ar:1, fa:1, ur:1 };
const NAMES = { ar:'العربية', en:'English', fr:'Français', es:'Español', pt:'Português', ru:'Русский', tr:'Türkçe', fa:'فارسی', ur:'اردو', hi:'हिन्दी', id:'Indonesia', zh:'中文', de:'Deutsch' };
const LANGS = Object.keys(NAMES);
const META = {
  ar:['يقِظ | كاشف الاحتيال: افحص الروابط والرسائل المشبوهة','تطبيق يقظ لكشف الاحتيال: افحص الرابط والرقم واسم المرسل ونص الرسالة قبل أن تضغط أو تدفع، واعرف هل هي رسمية أو مشبوهة. لأندرويد وآيفون.'],
  en:['Yaqiz: Scam Detector | Check Suspicious Links & Messages','Check a suspicious link, phone number, sender or message before you tap or pay. Yaqiz matches it with verified official records. For Android and iPhone.'],
  fr:['Yaqiz : détecteur d’arnaques | Vérifiez liens et SMS suspects','Vérifiez un lien, un numéro ou un message suspect avant de cliquer ou de payer. Yaqiz le compare à des registres officiels vérifiés. Android et iPhone.'],
  es:['Yaqiz: detector de estafas | Verifica enlaces y mensajes','Comprueba un enlace, número o mensaje sospechoso antes de tocar o pagar. Yaqiz lo compara con registros oficiales verificados. Android y iPhone.'],
  pt:['Yaqiz: detector de golpes | Verifique links e mensagens','Verifique um link, número ou mensagem suspeita antes de clicar ou pagar. O Yaqiz compara com registros oficiais verificados. Android e iPhone.'],
  ru:['Yaqiz: проверка на мошенничество | Ссылки и сообщения','Проверьте подозрительную ссылку, номер или сообщение, прежде чем нажать или заплатить. Yaqiz сверяет их с проверенными официальными реестрами.'],
  tr:['Yaqiz: dolandırıcılık dedektörü | Şüpheli link kontrolü','Tıklamadan veya ödemeden önce şüpheli bağlantıyı, numarayı veya mesajı kontrol edin. Yaqiz doğrulanmış resmi kayıtlarla karşılaştırır.'],
  fa:['یقظ | تشخیص کلاهبرداری: بررسی لینک و پیام مشکوک','پیش از کلیک یا پرداخت، لینک، شماره یا پیام مشکوک را بررسی کنید. یقظ آن را با سوابق رسمی تأییدشده تطبیق می‌دهد. اندروید و آیفون.'],
  ur:['یقظ | فراڈ ڈیٹیکٹر: مشکوک لنک اور پیغام جانچیں','کلک یا ادائیگی سے پہلے مشکوک لنک، نمبر یا پیغام جانچیں۔ یقظ اسے تصدیق شدہ سرکاری ریکارڈ سے ملاتا ہے۔ اینڈرائیڈ اور آئی فون۔'],
  hi:['Yaqiz: स्कैम डिटेक्टर | संदिग्ध लिंक और संदेश जांचें','क्लिक या भुगतान से पहले संदिग्ध लिंक, नंबर या संदेश जांचें। Yaqiz इसे सत्यापित आधिकारिक रिकॉर्ड से मिलाता है। Android और iPhone के लिए।'],
  id:['Yaqiz: pendeteksi penipuan | Cek tautan dan pesan','Cek tautan, nomor, atau pesan mencurigakan sebelum mengetuk atau membayar. Yaqiz mencocokkannya dengan data resmi terverifikasi.'],
  zh:['Yaqiz 防诈骗检测｜核查可疑链接和短信','点击或付款前，先核查可疑链接、电话号码或短信。Yaqiz 将其与经过核实的官方记录比对。支持安卓和 iPhone。'],
  de:['Yaqiz: Betrugserkennung | Verdächtige Links & SMS prüfen','Prüfen Sie verdächtige Links, Nummern oder Nachrichten, bevor Sie tippen oder zahlen. Yaqiz gleicht sie mit geprüften offiziellen Registern ab.']
};
const esc = x => String(x).replace(/[&<>"]/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;' }[c]));
const urlOf = l => ORIGIN + (l ? '/' + l : '/');

function social(title, desc, url, lang){
  return `<meta property="og:type" content="website"><meta property="og:site_name" content="Yaqiz يقِظ"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${url}"><meta property="og:locale" content="${lang}"><meta property="og:image" content="${ORIGIN}/og.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(title)}"><meta name="twitter:description" content="${esc(desc)}"><meta name="twitter:image" content="${ORIGIN}/og.png">`;
}

/* lang = '' is the root (x-default): Arabic markup, the visitor's own language is applied by the page script */
function renderHome(src, lang){
  const L = lang || 'ar';
  const D = JSON.parse(src.match(/^const D=(.*?);?\s*$/m)[1]);
  const PL = vm.runInNewContext('(' + src.match(/^const PL=(.*?);?\s*$/m)[1] + ')');
  const t = D.T[L], p = PL[L] || PL.en, [title, desc] = META[L], url = urlOf(lang);
  let h = src;
  const fill = (id, inner) => { h = h.replace(new RegExp(`(<(\\w+)\\b[^>]*\\bid="${id}"[^>]*>)(</\\2>)`), (m, a, tag, b) => a + inner + b); };
  ['n1','n2','n3','n4','bd','h1','ld','cta','s1','s2','s3','dh','dp','hh','a1','a2','b1','b2','c1','c2','fh','ah','ap','lh','lp','rh','r1','r2','dv','gen','xh','talk'].forEach(k => fill(k, esc(t[k] || '')));
  const cards = a => a.map(f => `<div><u></u><h3>${esc(f[0])}</h3><p>${esc(f[1])}</p></div>`).join('');
  fill('brand', L === 'ar' ? 'يقِظ' : 'YAQIZ');
  fill('feat', cards(t.f)); fill('xf', cards(t.x)); fill('plf', cards(p.f));
  fill('plh', esc(p.h)); fill('plp', esc(p.p)); fill('pln', esc(p.n));
  fill('reqH', esc(t.reqH || D.T.en.reqH)); fill('reqP', esc(t.req || D.T.en.req));

  const alternates = LANGS.map(l => `<link rel="alternate" hreflang="${l}" href="${urlOf(l)}">`).join('') + `<link rel="alternate" hreflang="x-default" href="${urlOf('')}">`;
  const ld = { '@context':'https://schema.org', '@graph':[
    { '@type':'Organization', '@id':ORIGIN + '/#org', name:'YAQIZ', alternateName:['Yaqiz','TheYaqiz','يقظ','يقِظ'], url:ORIGIN + '/', logo:ORIGIN + '/icon-512.png', email:'support@theyaqiz.com' },
    { '@type':'WebSite', '@id':ORIGIN + '/#site', name:'Yaqiz', alternateName:['TheYaqiz','يقظ'], url:ORIGIN + '/', publisher:{ '@id':ORIGIN + '/#org' }, inLanguage:LANGS },
    { '@type':'MobileApplication', name:'Yaqiz: Scam Detector', operatingSystem:'Android, iOS', applicationCategory:'SecurityApplication', description:desc, url, inLanguage:L, image:ORIGIN + '/og.png', publisher:{ '@id':ORIGIN + '/#org' } }
  ] };
  const titles = Object.fromEntries(LANGS.map(l => [l, META[l][0]]));
  const head = `<title>${esc(title)}</title>\n<link rel="canonical" href="${url}">\n<meta name="description" content="${esc(desc)}">\n<meta name="robots" content="index, follow, max-image-preview:large, max-video-preview:-1">\n${alternates}\n${social(title, desc, url, L)}\n<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>\n<script>window.YQT=${JSON.stringify(titles)}</script>`;
  h = h.replace(/<title>[\s\S]*?<\/title>\s*<link rel="canonical"[^>]*>\s*<meta name="description"[^>]*>/, () => head);
  h = h.replace(/<html lang="ar" dir="rtl">/, `<html lang="${L}" dir="${RTL[L] ? 'rtl' : 'ltr'}">`);
  const langNav = `<nav class="flang" aria-label="Languages">${LANGS.map(l => `<a href="/${l}" hreflang="${l}" lang="${l}"${l === L ? ' aria-current="page"' : ''}>${NAMES[l]}</a>`).join('')}</nav>`;
  return h.replace('</div></footer>', () => langNav + '</div></footer>');
}

/* every sub-page gets the same Back and Home buttons, added here once */
const NAV = '<nav id="yq-nav" dir="rtl" style="position:sticky;top:0;z-index:99;display:flex;gap:10px;justify-content:center;padding:8px;background:#0F1D2B">'
  + ['<a href="/" id="yq-back"', '>رجوع · Back</a>', '<a href="/"', '>الرئيسية · Home</a>']
    .map((x, i) => i % 2 ? ' style="color:#f7e08a;border:2px solid #c79a3d;border-radius:12px;padding:6px 18px;text-decoration:none;font-weight:700;background:#1b3146"' + x : x).join('')
  + '</nav><script>document.getElementById("yq-back").addEventListener("click",function(e){if(history.length>1){e.preventDefault();history.back()}})</script>';
function addNav(src){ return src.includes('id="yq-nav"') ? src : src.replace(/<body[^>]*>/, m => m + '\n' + NAV); }

/* sub-pages (privacy, updates, business): add social tags built from their own title/description/canonical */
function addSocial(page){
  const src = addNav(page);
  const g = re => (src.match(re) || [])[1];
  const title = g(/<title>([^<]*)<\/title>/), desc = g(/<meta name="description" content="([^"]*)"/), url = g(/<link rel="canonical" href="([^"]*)"/);
  if (!title || !desc || !url || src.includes('property="og:')) return src;
  return src.replace('</title>', () => '</title>\n' + social(title, desc, url, 'ar'));
}
module.exports = { ORIGIN, LANGS, META, renderHome, addSocial };

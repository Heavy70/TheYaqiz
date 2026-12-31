// SEO: server-side rendering of the landing page per language (one crawlable URL each), social tags and structured data.
const vm = require('vm'), fs = require('fs'), path = require('path');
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

function social(title, desc, url, lang){
  return `<meta property="og:type" content="website"><meta property="og:site_name" content="Yaqiz يقِظ"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${url}"><meta property="og:locale" content="${lang}"><meta property="og:image" content="${ORIGIN}/og.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(title)}"><meta name="twitter:description" content="${esc(desc)}"><meta name="twitter:image" content="${ORIGIN}/og.png">`;
}

/* ---- pages: one address per section, in every language (/en/plans), plus the Arabic/English documents ---- */
const PAGES = ['home','app','how-it-works','features','ask','plans','limits','contact'];
const DOCS = ['shield','updates','articles','business','privacy'];
const SIDE = ['home','app','how-it-works','features','shield','ask','plans','business','articles','updates','limits','contact'];
const D = JSON.parse(fs.readFileSync(path.join(__dirname, 'public/landing.js'), 'utf8').match(/^const D=(.*?);?\s*$/m)[1]);
const PL = (() => { const js = fs.readFileSync(path.join(__dirname, 'public/landing.js'), 'utf8'); const c = {}; vm.runInNewContext(js.match(/^const PL=.*$/m)[0].replace('const PL', 'PL') + '\n' + (js.match(/^Object\.assign\(PL,.*$/m) || [''])[0], c); return c.PL; })();
/* home, app, shield, business, articles, updates, contact, privacy, email us, copy */
const W = {
  ar:['الرئيسية','التطبيق','درع يقِظ','الشركات والبنوك','مقالات التوعية','التحديثات','تواصل معنا','الخصوصية','راسلنا','نسخ'],
  en:['Home','The app','Yaqiz Shield','Business & Banks','Scam articles','What’s new','Contact','Privacy','Email us','Copy'],
  fr:['Accueil','L’application','Yaqiz Shield','Entreprises et banques','Articles anti-arnaque','Nouveautés','Contact','Confidentialité','Écrivez-nous','Copier'],
  es:['Inicio','La aplicación','Yaqiz Shield','Empresas y bancos','Artículos sobre estafas','Novedades','Contacto','Privacidad','Escríbenos','Copiar'],
  pt:['Início','O aplicativo','Yaqiz Shield','Empresas e bancos','Artigos sobre golpes','Novidades','Contato','Privacidade','Escreva-nos','Copiar'],
  ru:['Главная','Приложение','Yaqiz Shield','Бизнесу и банкам','Статьи о мошенниках','Что нового','Контакты','Конфиденциальность','Напишите нам','Копировать'],
  tr:['Ana sayfa','Uygulama','Yaqiz Shield','Şirketler ve bankalar','Dolandırıcılık yazıları','Yenilikler','İletişim','Gizlilik','Bize yazın','Kopyala'],
  fa:['خانه','برنامه','سپر یقظ','شرکت‌ها و بانک‌ها','مقاله‌های آگاهی','تازه‌ها','تماس با ما','حریم خصوصی','به ما بنویسید','کپی'],
  ur:['ہوم','ایپ','یقظ شیلڈ','کاروبار اور بینک','آگاہی مضامین','نیا کیا ہے','رابطہ','رازداری','ہمیں لکھیں','کاپی'],
  hi:['होम','ऐप','Yaqiz Shield','व्यवसाय और बैंक','स्कैम लेख','नया क्या है','संपर्क','गोपनीयता','हमें लिखें','कॉपी'],
  id:['Beranda','Aplikasi','Yaqiz Shield','Bisnis & bank','Artikel penipuan','Yang baru','Kontak','Privasi','Email kami','Salin'],
  zh:['首页','应用','Yaqiz Shield','企业与银行','防诈骗文章','最新动态','联系我们','隐私','发邮件给我们','复制'],
  de:['Startseite','Die App','Yaqiz Shield','Unternehmen & Banken','Artikel zu Betrug','Neuigkeiten','Kontakt','Datenschutz','Schreiben Sie uns','Kopieren'],
};
const NAVL = Object.fromEntries(LANGS.map(l => { const w = W[l], t = D.T[l], p = PL[l] || PL.en;
  return [l, { home:w[0], app:w[1], 'how-it-works':t.n2, features:t.n3, shield:w[2], ask:t.ah, plans:p.h, business:w[3], articles:w[4], updates:w[5], limits:t.n4, contact:w[6], privacy:w[7], mail:w[8], copy:w[9] }]; }));
const shellJs = src => src.replace('__NAV__', () => JSON.stringify(NAVL));

const STYLES = '<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700&display=swap">\n<link rel="stylesheet" href="/site.css?v=1">';
const BACK = '<a class="y-back" id="yq-back" href="/" aria-label="رجوع · Back"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></a>';
const link = (k, l, pre, cur) => { const doc = DOCS.includes(k);
  return `<a data-nav="${k}"${doc ? ' data-s="1"' : ''} href="${doc ? '/' + k : (pre + (k === 'home' ? '' : '/' + k)) || '/'}"${k === cur ? ' aria-current="page"' : ''}>${esc(NAVL[l][k])}</a>`; };
/* header (company wordmark, shield in the middle), sidebar, footer: the same on every page */
function shell(page, l, pre, end, flang){
  const top = `<header class="y-head"><div class="y-flag"></div><div class="y-in"><a class="y-logo" href="${pre || '/'}"><img src="/company-logo.webp" alt="Yaqiz AI Services" width="124" height="70"></a><a class="y-shield" href="${pre || '/'}" tabindex="-1"><img src="/yaqiz-shield.webp" alt="YAQIZ يقِظ" width="70" height="74"></a><div class="y-end">${page === 'home' ? '' : BACK}${end}</div></div></header>
<div class="y-body"><nav class="y-side" id="yq-nav" aria-label="الصفحات · Pages">${SIDE.map(k => link(k, l, pre, page)).join('')}</nav><main class="y-main">`;
  const foot = `</main></div>
<footer class="y-foot"><div class="r"><span id="dv">${esc(D.T[l].dv)}</span><span id="lgi">${esc(D.T[l].lg)}</span></div><div class="r">${link('privacy', l, pre, page)}<a href="https://www.youtube.com/@khaldoonAbdalhadi" target="_blank" rel="noopener">YouTube</a></div>${flang}</footer>`;
  return [top, foot];
}

/* lang = '' is the root (x-default): Arabic markup, the visitor's own language is applied by the page script */
function renderPage(src, lang, page){
  const L = lang || 'ar', t = D.T[L], p = PL[L] || PL.en, pre = lang ? '/' + lang : '', sub = page === 'home' ? '' : '/' + page;
  const urlFor = l => ORIGIN + ((l ? '/' + l : '') + sub || '/');
  const cut = x => { x = String(x).replace(/\s+/g, ' '); return x.length <= 165 ? x : x.slice(0, 162).replace(/\s+\S*$/, '') + '…'; };
  const about = l => { const T = D.T[l], P = PL[l] || PL.en; return { home:META[l][1], app:T.ld, 'how-it-works':T.a2 + ' ' + T.b2, features:T.f.slice(0, 3).map(f => f[0]).join('، ') + '. ' + T.x[0][1], ask:T.ap, plans:P.p, limits:T.lp, contact:NAVL[l].mail + ': Yaqiz. ' + T.gen }[page]; };
  const titleOf = l => page === 'home' ? META[l][0] : page === 'app' ? `Yaqiz: ${D.T[l].gen}` : `${NAVL[l][page]} | ${l === 'ar' ? 'يقِظ' : 'Yaqiz'}`;
  const title = titleOf(L), desc = cut(about(L)), url = urlFor(lang);
  let h = src.replace(/<!--P:([a-z-]+)-->([\s\S]*?)<!--\/P-->/g, (m, k, body) => k === page ? body : '');
  const fill = (id, inner) => { h = h.replace(new RegExp(`(<(\\w+)\\b[^>]*\\bid="${id}"[^>]*>)(</\\2>)`), (m, a, tag, b) => a + inner + b); };
  ['bd','h1','ld','cta','s1','s2','s3','s4','s5','dh','dp','hh','a1','a2','b1','b2','c1','c2','fh','ah','ap','lh','lp','rh','r1','r2','gen','xh','talk'].forEach(k => fill(k, esc(t[k] || '')));
  const cards = a => a.map(f => `<div><u></u><h3>${esc(f[0])}</h3><p>${esc(f[1])}</p></div>`).join('');
  fill('feat', cards(t.f)); fill('xf', cards(t.x)); fill('plf', cards(p.f));
  fill('plh', esc(p.h)); fill('plp', esc(p.p)); fill('pln', esc(p.n));
  fill('reqH', esc(t.reqH || D.T.en.reqH)); fill('reqP', esc(t.req || D.T.en.req));
  h = h.replace(/(<\w+\b[^>]*\bdata-nav="(\w+)"[^>]*>)(<\/)/g, (m, a, k, z) => a + esc(NAVL[L][k]) + z);
  if (lang) h = h.replace('href="/how-it-works"', `href="${pre}/how-it-works"`);

  const alternates = LANGS.map(l => `<link rel="alternate" hreflang="${l}" href="${urlFor(l)}">`).join('') + `<link rel="alternate" hreflang="x-default" href="${urlFor('')}">`;
  const ld = { '@context':'https://schema.org', '@graph':[
    { '@type':'Organization', '@id':ORIGIN + '/#org', name:'YAQIZ', alternateName:['Yaqiz','TheYaqiz','يقظ','يقِظ'], url:ORIGIN + '/', logo:ORIGIN + '/icon-512.png', email:'support@theyaqiz.com' },
    { '@type':'WebSite', '@id':ORIGIN + '/#site', name:'Yaqiz', alternateName:['TheYaqiz','يقظ'], url:ORIGIN + '/', publisher:{ '@id':ORIGIN + '/#org' }, inLanguage:LANGS },
    { '@type':'MobileApplication', name:'Yaqiz: Scam Detector', operatingSystem:'Android, iOS', applicationCategory:'SecurityApplication', description:META[L][1], url:urlFor(lang), inLanguage:L, image:ORIGIN + '/og.png', publisher:{ '@id':ORIGIN + '/#org' } }
  ] };
  const head = `<title>${esc(title)}</title>\n<link rel="canonical" href="${url}">\n<meta name="description" content="${esc(desc)}">\n<meta name="robots" content="index, follow, max-image-preview:large, max-video-preview:-1">\n${alternates}\n${social(title, desc, url, L)}\n<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>` + (lang ? '' : `\n<script>window.YQT=${JSON.stringify(Object.fromEntries(LANGS.map(l => [l, titleOf(l)])))}</script>`);
  h = h.replace(/<title>[\s\S]*?<\/title>\s*<link rel="canonical"[^>]*>\s*<meta name="description"[^>]*>/, () => head);
  h = h.replace('<html lang="ar" dir="rtl">', `<html lang="${L}" dir="${RTL[L] ? 'rtl' : 'ltr'}">`).replace('<!--STYLES-->', () => STYLES);
  h = h.replace('<!--WAIT-->', lang ? '' : `<script>document.documentElement.classList.add('lg-wait');setTimeout(function(){document.documentElement.classList.remove('lg-wait')},3000)</script>`);
  h = h.replace('<body>', `<body data-page="${page}">`);
  if (page === 'home') h = h.replace(/<!--GATE-->[\s\S]*?<!--\/GATE-->/, '');   /* store badges and the phone banner are not on the home page */
  const flang = `<nav class="r fl flang" aria-label="Languages">${LANGS.map(l => `<a href="/${l}${sub}" hreflang="${l}" lang="${l}"${l === L ? ' aria-current="page"' : ''}>${NAMES[l]}</a>`).join('')}</nav>`;
  const [top, foot] = shell(page, L, pre, '<label for="cc" class="sr">Country</label><select id="cc"></select><label for="lg" class="sr">Language</label><select id="lg"></select>', flang);
  return h.replace('<!--SHELL-->', () => top).replace('<!--/SHELL-->', () => foot).replace(/<!--\/?GATE-->/g, '');
}

/* every awareness article ends with the app link, the latest video and three related articles, so readers and search engines find the rest */
const SHORT = { 'traffic-fine-scam':['مخالفة مرورية مزيفة','Fake traffic fine'], 'salik-scam-message':['رسالة سالك مزيفة','Fake Salik message'], 'fake-job-offer-scam':['عرض عمل وهمي','Fake job offer'], 'emirates-post-fee-scam':['رسوم توصيل طرد','Parcel fee scam'], 'emirates-post-address-scam':['رسالة «عنوانك ناقص»','Incomplete address scam'], 'emirates-post-email-whatsapp-scam':['بريد أو واتساب باسم البريد','Email or WhatsApp in the post’s name'], 'whatsapp-scam-messages':['رسائل الاحتيال على واتساب','WhatsApp scam messages'], 'romance-scam-messages':['الاحتيال العاطفي','Romance scams'], 'scam-quiz':['اختبار: هل تكتشف الاحتيال؟','Quiz: can you spot the scam?'] };
const VIDEO = 'https://www.youtube.com/shorts/ogAIoWG9Vjo';
function articleExtras(h, page, title, desc, url){
  const keys = Object.keys(SHORT), i = keys.indexOf(page), rel = [1, 2, 3].map(n => keys[(i + n) % keys.length]);
  const block = l => { const ar = l === 'ar', k = ar ? 0 : 1;
    return `<h2>${ar ? 'افحص قبل أن تضغط' : 'Check before you tap'}</h2>\n<p><a class="btn" href="/get/android" target="_blank" rel="noopener">${ar ? 'نزّل يقِظ لأندرويد' : 'Get Yaqiz for Android'}</a> <a href="${VIDEO}" target="_blank" rel="noopener">${ar ? 'شاهد كيف يعمل في 26 ثانية' : 'See how it works in 26 seconds (Arabic video)'}</a></p>\n<p>${ar ? 'اقرأ أيضًا' : 'Read also'}: ${rel.map(r => `<a href="/${r}">${esc(SHORT[r][k])}</a>`).join(' · ')}</p>\n`; };
  h = h.replace(/(<article data-l="(ar|en)"[\s\S]*?)(<\/article>)/g, (m, x, l, z) => x + block(l) + z);
  const ld = { '@context':'https://schema.org', '@type':'Article', headline:title.split(' — ')[0], description:desc, inLanguage:['ar', 'en'], mainEntityOfPage:url, image:ORIGIN + '/og.png', author:{ '@id':ORIGIN + '/#org' }, publisher:{ '@type':'Organization', '@id':ORIGIN + '/#org', name:'YAQIZ', logo:ORIGIN + '/icon-512.png' } };
  return page === 'scam-quiz' ? h : h.replace('</head>', () => `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>\n</head>`);
}

/* the Arabic/English pages (privacy, updates, business, articles ...): same shell, social tags built from their own title/description/canonical */
function renderDoc(src){
  const g = re => (src.match(re) || [])[1];
  const title = g(/<title>([^<]*)<\/title>/), desc = g(/<meta name="description" content="([^"]*)"/), url = g(/<link rel="canonical" href="([^"]*)"/);
  const page = (url || '').split('/').pop();
  let sw = '';
  let h = src.replace(/<header>(<div class="sw">[\s\S]*?<\/div>)\s*<\/header>/, (m, x) => { sw = x; return ''; });
  if (title && desc && url && !h.includes('property="og:')) h = h.replace('</title>', () => '</title>\n' + social(title, desc, url, 'ar'));
  if (ARTICLES.includes(page)) h = articleExtras(h, page, title, desc, url);
  const [top, foot] = shell(DOCS.includes(page) ? page : 'articles', 'ar', '', sw, '');
  return h.replace('<!--STYLES-->', () => STYLES).replace('<body>', () => '<body class="y-doc">\n' + top).replace('</body>', () => foot + '\n<script src="/shell.js"></script>\n</body>');
}

/* the coverage map in the site's light colours, derived from the one map file so data updates need no second copy */
const lightMap = svg => svg.replace(/(<linearGradient id="bg"[^>]*>)[\s\S]*?(<\/linearGradient>)/, '$1<stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#d5e3f8"/>$2')
  .replace(/(<linearGradient id="w"[^>]*>)[\s\S]*?(<\/linearGradient>)/, '$1<stop offset="0" stop-color="#2b5596"/><stop offset="1" stop-color="#0d2348"/>$2')
  .replace('fill="#050c13"', 'fill="#16315e"').replace('fill="#7f8fa3"', 'fill="#6f8fc4"').replace('fill="#a9b6c6"', 'fill="#8fabd8"').replace('fill="#000" opacity=".45"', 'fill="#0d2348" opacity=".18"');

/* sitemap built from the page list, so a new page can never be forgotten */
const ARTICLES = ['traffic-fine-scam','salik-scam-message','fake-job-offer-scam','scam-quiz','emirates-post-fee-scam','emirates-post-address-scam','emirates-post-email-whatsapp-scam','whatsapp-scam-messages','romance-scam-messages'];
function sitemap(){
  const u = (l, s) => ORIGIN + ((l ? '/' + l : '') + s || '/');
  const many = PAGES.flatMap(p => { const s = p === 'home' ? '' : '/' + p, alt = LANGS.map(l => `<xhtml:link rel="alternate" hreflang="${l}" href="${u(l, s)}"/>`).join('') + `<xhtml:link rel="alternate" hreflang="x-default" href="${u('', s)}"/>`;
    return ['', ...LANGS].map(l => `<url><loc>${u(l, s)}</loc>${alt}</url>`); });
  return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n' + many.concat([...DOCS, ...ARTICLES].map(d => `<url><loc>${ORIGIN}/${d}</loc></url>`)).join('\n') + '\n</urlset>\n';
}
module.exports = { ORIGIN, LANGS, PAGES, DOCS, ARTICLES, META, NAVL, renderPage, renderDoc, shellJs, lightMap, sitemap };

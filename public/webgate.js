/* Yaqiz web gate: the website is a free taste of the app, not a replacement for it.
   - a few free checks a day per visitor (browser LocalStorage + cookie here, IP on the server: the server is the authority)
   - basic verdict only; the detailed analysis sits behind a locked "available in the app only" card
   - no history, no screenshot/OCR, no live campaign feed, no installable web app
   - Cloudflare Turnstile before a free check is granted, when the server has a site key
   The Android app is published: Google Play is a real link. The iOS app is still shown as "Coming soon".
   Loaded before the page script; the page calls WebGate.init() once, just before its first paint. */
(function () {
  'use strict';

  /* ---------- strings (all site languages; missing keys fall back to English) ---------- */
  var S = {
    ar: {
      soon: 'قريبًا', badgeAria: '{s} — قريبًا',
      macNote: 'ملاحظة: على أجهزة Mac بمعالج Apple silicon يتطلب تطبيق يقِظ نظام macOS 27 أو أحدث.',
      left: 'متبقٍ لك {n} من {m} فحوصات مجانية اليوم', leftNone: 'انتهت فحوصاتك المجانية اليوم ({m} من {m})',
      limT: 'انتهى الحد المجاني اليوم',
      limP: 'استهلكت الحد المجاني اليومي على الويب. حمّل تطبيق يقِظ للحصول على فحص أساسي غير محدود على هاتفك.',
      limS: 'التطبيق قريبًا على المتجرين. وتتجدد فحوصاتك المجانية على الويب غدًا.',
      ok: 'حسنًا', capErr: 'تعذّر التحقق الأمني. أعد المحاولة بعد لحظات.', busy: 'جارٍ استكمال الفحص…',
      lockT: 'متاح في التطبيق فقط', lockD: 'الويب يعرض النتيجة الأساسية فقط. القيمة الكاملة داخل تطبيق يقِظ:',
      lock1: 'سجل البلاغات السابقة وتفاصيل الجهة المرسلة', lock2: 'تحليل الروابط المخفية والتصيّد (Deep Link & Phishing)', lock3: 'ملف أدلة جاهز وقنوات إبلاغ موثّقة',
      bnT: 'تطبيق يقِظ: افحص قبل أن تضغط', bnS: 'قريبًا على App Store وGoogle Play', close: 'إغلاق',
      promoT: 'شارك وافحص من هاتفك', promoD: 'شارك الرسالة أو الرابط من أي تطبيق إلى يقِظ فيفحصه فورًا. الويب للتجربة فقط.',
      heroD: 'على هاتفك: شارك الرسالة من أي تطبيق إلى يقِظ فيفحصها فورًا. ولا يقرأ رسائلك تلقائيًا.'
    },
    en: {
      soon: 'Coming soon', badgeAria: '{s} — Coming soon',
      macNote: 'Note: on Apple silicon Macs, the Yaqiz app requires macOS 27 or later.',
      left: '{n} of {m} free checks left today', leftNone: 'No free checks left today ({m} of {m} used)',
      limT: 'Daily free limit reached',
      limP: 'You have used today’s free checks on the web. Get the Yaqiz app for unlimited basic checks on your phone.',
      limS: 'The app is coming soon to both stores. Your free web checks renew tomorrow.',
      ok: 'OK', capErr: 'The security check failed. Please try again in a moment.', busy: 'Finishing the check…',
      lockT: 'Available in the app only', lockD: 'The web shows the basic verdict only. The full value is inside the Yaqiz app:',
      lock1: 'Past scam reports and sender details', lock2: 'Hidden-link and phishing deep analysis', lock3: 'Ready evidence file and verified reporting channels',
      bnT: 'Yaqiz app: check before you tap', bnS: 'Coming soon to the App Store and Google Play', close: 'Close',
      promoT: 'Share and check on your phone', promoD: 'Share a message or link from any app to Yaqiz and it checks it at once. The web is for trials only.',
      heroD: 'On your phone: share a message from any app to Yaqiz and it checks it at once. It does not read your messages automatically.'
    }
  };
  Object.assign(S, {"fr": {"soon": "Bientôt", "badgeAria": "{s} — Bientôt", "macNote": "Remarque : sur les Mac avec puce Apple, l'application Yaqiz nécessite macOS 27 ou ultérieur.", "bnT": "Application Yaqiz : vérifiez avant de toucher", "bnS": "Bientôt sur l'App Store et Google Play", "close": "Fermer", "heroD": "Sur votre téléphone : partagez un message depuis n'importe quelle application vers Yaqiz, qui le vérifie aussitôt. Il ne lit pas vos messages automatiquement."}, "es": {"soon": "Próximamente", "badgeAria": "{s} — Próximamente", "macNote": "Nota: en los Mac con chip de Apple, la app Yaqiz requiere macOS 27 o posterior.", "bnT": "App Yaqiz: compruebe antes de tocar", "bnS": "Próximamente en App Store y Google Play", "close": "Cerrar", "heroD": "En su teléfono: comparta un mensaje desde cualquier app con Yaqiz y lo comprobará al instante. No lee sus mensajes automáticamente."}, "pt": {"soon": "Em breve", "badgeAria": "{s} — Em breve", "macNote": "Nota: em Macs com chip da Apple, o app Yaqiz requer macOS 27 ou posterior.", "bnT": "App Yaqiz: verifique antes de tocar", "bnS": "Em breve na App Store e no Google Play", "close": "Fechar", "heroD": "No seu celular: compartilhe uma mensagem de qualquer app com o Yaqiz e ele verifica na hora. Ele não lê suas mensagens automaticamente."}, "ru": {"soon": "Скоро", "badgeAria": "{s} — Скоро", "macNote": "Примечание: на Mac с процессорами Apple приложению Yaqiz нужна macOS 27 или новее.", "bnT": "Приложение Yaqiz: проверьте, прежде чем нажать", "bnS": "Скоро в App Store и Google Play", "close": "Закрыть", "heroD": "На телефоне: поделитесь сообщением из любого приложения с Yaqiz, и он сразу его проверит. Ваши сообщения он сам не читает."}, "tr": {"soon": "Yakında", "badgeAria": "{s} — Yakında", "macNote": "Not: Apple işlemcili Mac'lerde Yaqiz uygulaması macOS 27 veya sonrasını gerektirir.", "bnT": "Yaqiz uygulaması: dokunmadan önce kontrol edin", "bnS": "Yakında App Store ve Google Play'de", "close": "Kapat", "heroD": "Telefonunuzda: herhangi bir uygulamadan mesajı Yaqiz ile paylaşın, hemen kontrol etsin. Mesajlarınızı otomatik olarak okumaz."}, "fa": {"soon": "به‌زودی", "badgeAria": "{s} — به‌زودی", "macNote": "توجه: روی مک‌های دارای تراشه Apple، برنامه یقِظ به macOS 27 یا بالاتر نیاز دارد.", "bnT": "برنامه یقِظ: پیش از لمس بررسی کنید", "bnS": "به‌زودی در App Store و Google Play", "close": "بستن", "heroD": "روی گوشی: پیام را از هر برنامه‌ای با یقِظ به اشتراک بگذارید تا فوراً بررسی شود. پیام‌هایتان را خودکار نمی‌خواند."}, "ur": {"soon": "جلد آ رہا ہے", "badgeAria": "{s} — جلد آ رہا ہے", "macNote": "نوٹ: Apple چِپ والے میک پر یقِظ ایپ کو macOS 27 یا بعد کا ورژن درکار ہے۔", "bnT": "یقِظ ایپ: دبانے سے پہلے جانچیں", "bnS": "جلد App Store اور Google Play پر", "close": "بند کریں", "heroD": "آپ کے فون پر: کسی بھی ایپ سے پیغام یقِظ کو شیئر کریں، وہ فوراً جانچے گا۔ یہ آپ کے پیغامات خود بخود نہیں پڑھتا۔"}, "hi": {"soon": "जल्द आ रहा है", "badgeAria": "{s} — जल्द आ रहा है", "macNote": "ध्यान दें: Apple चिप वाले Mac पर Yaqiz ऐप के लिए macOS 27 या नया संस्करण चाहिए।", "bnT": "Yaqiz ऐप: टैप करने से पहले जाँचें", "bnS": "जल्द App Store और Google Play पर", "close": "बंद करें", "heroD": "आपके फ़ोन पर: किसी भी ऐप से संदेश Yaqiz को साझा करें, वह तुरंत जाँच करेगा। यह आपके संदेश अपने-आप नहीं पढ़ता।"}, "id": {"soon": "Segera hadir", "badgeAria": "{s} — Segera hadir", "macNote": "Catatan: pada Mac dengan chip Apple, aplikasi Yaqiz memerlukan macOS 27 atau lebih baru.", "bnT": "Aplikasi Yaqiz: periksa sebelum mengetuk", "bnS": "Segera hadir di App Store dan Google Play", "close": "Tutup", "heroD": "Di ponsel Anda: bagikan pesan dari aplikasi apa pun ke Yaqiz dan langsung diperiksa. Yaqiz tidak membaca pesan Anda secara otomatis."}, "zh": {"soon": "即将上线", "badgeAria": "{s} — 即将上线", "macNote": "注意:在搭载 Apple 芯片的 Mac 上,Yaqiz 应用需要 macOS 27 或更高版本。", "bnT": "Yaqiz 应用:点击前先检查", "bnS": "即将登陆 App Store 和 Google Play", "close": "关闭", "heroD": "在手机上:从任何应用将消息分享给 Yaqiz,即可立即检查。它不会自动读取您的消息。"}, "de": {"soon": "Demnächst", "badgeAria": "{s} — Demnächst", "macNote": "Hinweis: Auf Macs mit Apple-Chip erfordert die Yaqiz-App macOS 27 oder neuer.", "bnT": "Yaqiz-App: erst prüfen, dann tippen", "bnS": "Demnächst im App Store und bei Google Play", "close": "Schließen", "heroD": "Auf dem Handy: Teilen Sie eine Nachricht aus jeder App mit Yaqiz, und sie wird sofort geprüft. Ihre Nachrichten liest die App nicht automatisch."}});
  var LIVE = {'ar': ["متوفر الآن", "متوفر الآن على Google Play، وقريبًا على App Store", "التطبيق متوفر الآن على Google Play. وتتجدد فحوصاتك المجانية على الويب غدًا."], 'en': ["Available now", "Available now on Google Play; coming soon to the App Store", "The app is available now on Google Play. Your free web checks renew tomorrow."], 'fr': ["Disponible", "Disponible sur Google Play ; bientôt sur l'App Store", null], 'es': ["Disponible", "Ya en Google Play; próximamente en App Store", null], 'pt': ["Disponível", "Já no Google Play; em breve na App Store", null], 'ru': ["Уже доступно", "Уже в Google Play; скоро в App Store", null], 'tr': ["Yayında", "Google Play'de yayında; yakında App Store'da", null], 'fa': ["اکنون موجود", "اکنون در Google Play؛ به‌زودی در App Store", null], 'ur': ["اب دستیاب", "اب Google Play پر دستیاب؛ جلد App Store پر", null], 'hi': ["अब उपलब्ध", "अब Google Play पर उपलब्ध; जल्द App Store पर", null], 'id': ["Sudah tersedia", "Sudah ada di Google Play; segera di App Store", null], 'zh': ["现已上线", "现已登陆 Google Play;即将登陆 App Store", null], 'de': ["Jetzt verfügbar", "Jetzt bei Google Play; demnächst im App Store", null]};
  Object.keys(LIVE).forEach(function (l) { if (S[l]) { S[l].now = LIVE[l][0]; S[l].bnS = LIVE[l][1]; if (LIVE[l][2]) S[l].limS = LIVE[l][2]; } });
  var DL = { ar: ['ضغطوا «تثبيت» على Google Play', 'حتى'], en: ['Pressed “Install” on Google Play', 'as of'], fr: ['Ont appuyé sur « Installer » sur Google Play', 'au'], es: ['Pulsaron «Instalar» en Google Play', 'al'], pt: ['Tocaram em “Instalar” no Google Play', 'até'], ru: ['Нажали «Установить» в Google Play', 'на'], tr: ['Google Play’de “Yükle”ye basanlar', 'tarih:'], fa: ['«نصب» را در Google Play زدند', 'تا'], ur: ['Google Play پر «انسٹال» دبانے والے', 'بتاریخ'], hi: ['Google Play पर “इंस्टॉल” दबाने वाले', 'तारीख'], id: ['Menekan “Instal” di Google Play', 'per'], zh: ['在 Google Play 点击“安装”的人数', '截至'], de: ['Auf Google Play auf „Installieren“ getippt', 'Stand'] };
  var dlN = null, dlAt = '';
  var getLang = function () { return document.documentElement.lang || 'en'; };
  function s(k, v) {
    var l = getLang(), d = S[l] || S.en, x = d[k] != null ? d[k] : S.en[k];
    return String(x == null ? '' : x).replace(/\{(\w+)\}/g, function (_, n) { return v && v[n] != null ? v[n] : ''; });
  }
  function esc(x) { return String(x).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  /* ---------- style (logical properties only, so Arabic RTL and every LTR language render the same) ---------- */
  var CSS = [
    ':root{--wg-ink:#0F1D2B;--wg-mut:#4A5666;--wg-line:#D5D9E1;--wg-soft:#FAF8F3;--wg-brand:#17694D;--wg-gold:#C79A3D;--wg-night:#0F1D2B}',
    '.wg #m-img,.wg #seg [data-m="img"],.wg .qa[data-mode="img"],.wg #installBar,.wg #moreInstall,.wg #clearHist,.wg #msgAi,.wg #iosSheet{display:none!important}',
    '.wg-badge{display:inline-flex;align-items:center;gap:9px;padding:8px 14px;border-radius:12px;background:var(--wg-night);color:#fff;border:1px solid #4A5666;cursor:default;user-select:none;line-height:1.2;text-align:start}',
    '.wg-badge svg{width:20px;height:20px;flex:0 0 auto;stroke:currentColor;fill:none;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}',
    '.wg-badge small{display:block;font-size:11px;color:var(--wg-gold);font-weight:700}.wg-badge b{display:block;font-size:15px;font-weight:700}',
    'a.wg-live{cursor:pointer;text-decoration:none;color:#fff!important;border-color:#C79A3D}a.wg-live:focus-visible{outline:3px solid #C79A3D;outline-offset:2px}',
    '.wg-badges{display:flex;flex-wrap:wrap;gap:10px;align-items:center}',
    '.wg-mac{margin:10px 0 0;font-size:13px;line-height:1.6;color:var(--wg-mut);text-align:start}.wg-hero .wg-mac{color:#D5D9E1}',
    '.wg-left{margin:0 0 12px;font-size:13px;font-weight:600;color:var(--wg-mut)}.wg-left.none{color:#A8232B}',
    '.wg-off{opacity:.55}',
    '.wg-busy{margin:8px 0 0;font-size:13px;color:var(--wg-mut)}',
    '.wg-lock{margin-top:14px;border:1px dashed var(--wg-gold);border-radius:14px;background:var(--wg-soft);padding:14px 16px;color:var(--wg-ink)}',
    '.wg-lock-h{display:flex;align-items:center;gap:8px;font-size:16px}.wg-lock-h svg,.wg-ic svg{width:18px;height:18px;flex:0 0 auto;stroke:currentColor;fill:none;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}',
    '.wg-lock p{margin:6px 0 10px;font-size:13.5px;color:var(--wg-mut)}',
    '.wg-lock ul{list-style:none;margin:0 0 12px;padding:0;display:grid;gap:8px}',
    '.wg-lock li{display:grid;grid-template-columns:30px 1fr;align-items:center;gap:4px 10px;font-size:14px;font-weight:600}',
    '.wg-ic{display:inline-grid;place-items:center;width:30px;height:30px;border-radius:9px;background:#fff;border:1px solid var(--wg-line);color:var(--wg-mut);flex:0 0 auto}',
    '.wg-blur{display:block;grid-column:2;width:min(120px,60%);height:10px;border-radius:6px;background:linear-gradient(90deg,#c9ced8,#e6e8ee);filter:blur(3px)}',
    '.wg-promo{margin:14px 0;border-radius:var(--r,18px);background:var(--wg-night);color:#fff;padding:16px 18px}',
    '.wg-promo h3{margin:0 0 4px;font-size:17px;color:#fff}.wg-promo p{margin:0 0 12px;font-size:14px;color:#D5D9E1}',
    '.wg-cmp-wrap{overflow-x:auto;margin-top:18px;border:1px solid var(--wg-line);border-radius:16px;background:#fff}',
    '.wg-cmp{width:100%;border-collapse:collapse;font-size:15px;table-layout:fixed}',
    '@media (max-width:600px){.wg-cmp{font-size:13px}.wg-cmp th,.wg-cmp td{padding:9px 8px}.wg-cmp thead th:first-child,.wg-cmp tbody th{width:27%}.wg-cmp td{overflow-wrap:anywhere}}',
    '.wg-cmp th,.wg-cmp td{padding:12px 14px;text-align:start;vertical-align:top;border-bottom:1px solid var(--wg-line)}',
    '.wg-cmp thead th{background:var(--wg-night);color:#fff;font-weight:700}.wg-cmp tbody th{font-weight:700;color:var(--wg-ink);background:var(--wg-soft)}',
    '.wg-cmp tbody tr:last-child th,.wg-cmp tbody tr:last-child td{border-bottom:0}',
    '.wg-cmp td.app{font-weight:600;color:var(--wg-brand)}.wg-cmp td.web{color:var(--wg-mut)}',
    '.wg-hero{margin:14px 0 0;max-width:540px}.wg-hero p{margin:0 0 14px!important;font-size:15.5px!important;color:#D5D9E1}',
    '#wg-modal{position:fixed;inset:0;z-index:200;display:grid;place-items:center;padding:16px;background:rgba(15,29,43,.62)}',
    '#wg-modal .pn{width:100%;max-width:440px;max-height:calc(100dvh - 32px);overflow:auto;background:#fff;color:var(--wg-ink);border-radius:18px;padding:22px;box-shadow:0 18px 50px rgba(0,0,0,.35);text-align:start}',
    '#wg-modal h2{margin:0 0 8px;font-size:20px;line-height:1.35}#wg-modal p{margin:0 0 12px;font-size:15px;line-height:1.7}#wg-modal .sub{color:var(--wg-mut);font-size:13.5px}',
    '#wg-modal .row{display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between;margin-top:6px}',
    '#wg-modal button{font:inherit;font-weight:700;border:0;border-radius:12px;background:var(--wg-night);color:#fff;padding:11px 22px;cursor:pointer}#wg-modal button:focus-visible{outline:3px solid var(--wg-gold);outline-offset:2px}',
    '#wg-ts{position:fixed;inset-inline:0;bottom:calc(92px + env(safe-area-inset-bottom,0px));z-index:150;display:flex;justify-content:center;pointer-events:none}#wg-ts>*{pointer-events:auto}',
    '#wg-banner{position:sticky;top:0;z-index:100;display:flex;align-items:center;gap:10px;padding:8px 12px;background:var(--wg-gold);color:#0F1D2B;font-size:13px;line-height:1.35}',
    '#wg-banner .tx{flex:1;min-width:0}#wg-banner b{display:block;font-size:13.5px}#wg-banner span{display:block;font-weight:600}',
    '#wg-banner button{flex:0 0 auto;width:32px;height:32px;border:0;border-radius:50%;background:rgba(15,29,43,.14);color:#0F1D2B;font-size:20px;line-height:1;cursor:pointer}',
    '.wg-bn .top,.wg-bn .nav{top:var(--wg-bn,0px)!important}',
    '@media (prefers-color-scheme:dark){#wg-modal .pn{background:#16283a;color:#f3f1ea}#wg-modal .sub{color:#b9c3d0}}'
  ].join('\n');
  function injectCss() {
    if (document.getElementById('wg-css')) return;
    var st = document.createElement('style'); st.id = 'wg-css'; st.textContent = CSS; document.head.appendChild(st);
  }

  /* ---------- shared pieces ---------- */
  var ICON_DL = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v10m0 0-4-4m4 4 4-4M5 19h14"/></svg>';
  var ICON_LOCK = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
  function badge(name) {
    return '<span class="wg-badge" role="img" aria-label="' + esc(s('badgeAria', { s: name })) + '">' + ICON_DL +
      '<span><small>' + esc(s('soon')) + '</small><b dir="ltr">' + esc(name) + '</b></span></span>';
  }
  function playBadge() {
    return '<a class="wg-badge wg-live" href="/get/android" target="_blank" rel="noopener" aria-label="' + esc(s('now')) + ' — Google Play">' + ICON_DL +
      '<span><small>' + esc(s('now')) + '</small><b dir="ltr">Google Play</b></span></a>';
  }
  function badges() { return '<div class="wg-badges">' + playBadge() + badge('App Store') + '</div>'; }
  function macNote() { return '<div class="wg-mac" dir="auto">' + esc(s('macNote')) + '</div>'; }
  function lockHtml() {
    return '<div class="wg-lock" role="group" aria-label="' + esc(s('lockT')) + '"><div class="wg-lock-h">' + ICON_LOCK + '<b dir="auto">' + esc(s('lockT')) + '</b></div>' +
      '<p dir="auto">' + esc(s('lockD')) + '</p><ul>' +
      ['lock1', 'lock2', 'lock3'].map(function (k) { return '<li><span class="wg-ic">' + ICON_LOCK + '</span><span dir="auto">' + esc(s(k)) + '</span><i class="wg-blur" aria-hidden="true"></i></li>'; }).join('') +
      '</ul>' + badges() + '</div>';
  }
  /* smart banner: phone browsers only, top level only (not inside the landing page's checker frame); links to Google Play on Android */
  function banner() {
    var old = document.getElementById('wg-banner');
    if (old) old.remove();
    document.documentElement.classList.remove('wg-bn');
    if (self !== top || !/android|iphone|ipad|ipod|mobile/i.test(navigator.userAgent)) return;
    try { if (sessionStorage.getItem('wgBn') === '1') return; } catch (e) {}
    var b = document.createElement('div'); b.id = 'wg-banner'; b.setAttribute('role', 'region'); b.setAttribute('aria-label', s('bnT'));
    b.innerHTML = '<div class="tx"><b dir="auto">' + esc(s('bnT')) + '</b><span dir="auto">' + esc(s('bnS')) + '</span></div>' + (/android/i.test(navigator.userAgent) ? '<a href="/get/android" target="_blank" rel="noopener" style="color:#0F1D2B;font-weight:700;white-space:nowrap">Google Play</a>' : '') + '<button type="button" aria-label="' + esc(s('close')) + '">&times;</button>';
    b.querySelector('button').onclick = function () {
      try { sessionStorage.setItem('wgBn', '1'); } catch (e) {}
      b.remove(); document.documentElement.classList.remove('wg-bn');
    };
    document.body.insertBefore(b, document.body.firstChild);
    document.documentElement.style.setProperty('--wg-bn', b.offsetHeight + 'px');
    document.documentElement.classList.add('wg-bn');
  }

  /* ---------- free-check counter: LocalStorage + cookie here, IP on the server ---------- */
  var cfg = { free: 3, turnstile: '' }, cfgP = null;
  function loadCfg() {
    if (cfgP) return cfgP;
    cfgP = fetch('/api/config', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
      if (j && typeof j.free === 'number') { cfg.free = j.free; cfg.turnstile = String(j.turnstile || ''); }
    }).catch(function () {});
    return cfgP;
  }
  var today = function () { return new Date().toISOString().slice(0, 10); };   /* UTC day, the same boundary the server uses */
  function lsGet() { try { return JSON.parse(localStorage.getItem('yaqiz.free') || 'null'); } catch (e) { return null; } }
  function lsSet(v) { try { localStorage.setItem('yaqiz.free', JSON.stringify(v)); } catch (e) {} }
  function ckGet() { var m = document.cookie.match(/(?:^|; )yq_free=([^;]*)/); if (!m) return null; var p = decodeURIComponent(m[1]).split(':'); return { d: p[0], n: +p[1] || 0 }; }
  function ckSet(d, n) { try { document.cookie = 'yq_free=' + encodeURIComponent(d + ':' + n) + '; Max-Age=172800; Path=/; SameSite=Lax' + (location.protocol === 'https:' ? '; Secure' : ''); } catch (e) {} }
  function used() {
    var d = today(), a = lsGet(), b = ckGet(), n = 0;
    if (a && a.d === d) n = Math.max(n, +a.n || 0);
    if (b && b.d === d) n = Math.max(n, b.n);
    return n;
  }
  function setUsed(n) { var d = today(); lsSet({ d: d, n: n }); ckSet(d, n); }
  function left() { return Math.max(0, cfg.free - used()); }

  /* ---------- Cloudflare Turnstile (only when the server publishes a site key) ---------- */
  var tsApi = null, tsWid = null, tsOk = null, tsNo = null;
  function loadTs() {
    if (tsApi) return tsApi;
    tsApi = new Promise(function (ok, no) {
      if (window.turnstile) return ok(window.turnstile);
      var el = document.createElement('script');
      el.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'; el.async = true;
      el.onload = function () { window.turnstile ? ok(window.turnstile) : no(new Error('ts')); };
      el.onerror = function () { tsApi = null; no(new Error('ts')); };
      document.head.appendChild(el);
    });
    return tsApi;
  }
  function tsToken() {
    return loadTs().then(function (ts) {
      return new Promise(function (ok, no) {
        var box = document.getElementById('wg-ts');
        if (!box) { box = document.createElement('div'); box.id = 'wg-ts'; document.body.appendChild(box); }
        var done = false, tm = setTimeout(function () { fail(); }, 60000);
        function fail() { if (done) return; done = true; clearTimeout(tm); no(new Error('ts')); }
        tsOk = function (t) { if (done) return; done = true; clearTimeout(tm); ok(t); };
        tsNo = fail;
        try {
          if (tsWid === null) {
            tsWid = ts.render(box, { sitekey: cfg.turnstile, execution: 'execute', appearance: 'interaction-only',
              callback: function (t) { tsOk && tsOk(t); }, 'error-callback': function () { tsNo && tsNo(); }, 'timeout-callback': function () { tsNo && tsNo(); } });
          } else ts.reset(tsWid);
          ts.execute(tsWid);
        } catch (e) { fail(); }
      });
    });
  }

  /* ---------- pass: one free check = one short-lived signed pass from the server ---------- */
  var pass = '', busy = false;
  function getPass() {
    return loadCfg().then(function () {
      return cfg.turnstile ? tsToken().then(function (t) { return { turnstile: t }; }, function () { return null; }) : {};
    }).then(function (body) {
      if (!body) return { ok: false, reason: 'captcha' };
      return fetch('/api/gate', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (j) {
          if (r.status === 429) return { ok: false, reason: 'limit' };
          if (r.status === 403) return { ok: false, reason: 'captcha' };
          if (!r.ok || !j.pass) return { ok: false, reason: 'error' };
          return { ok: true, pass: j.pass, left: j.left };
        });
      }, function () { return { ok: false, reason: 'error' }; });
    });
  }
  /* the page's own fetches to the check endpoints carry the pass */
  function patchFetch() {
    var raw = window.fetch.bind(window);
    window.fetch = function (u, o) {
      if (pass && typeof u === 'string' && /^\/api\/(domain|open|analyze)(\?|$)/.test(u)) {
        o = Object.assign({}, o || {}); o.headers = Object.assign({}, o.headers || {}, { 'x-web-pass': pass });
      }
      return raw(u, o);
    };
  }

  /* ---------- limit modal ---------- */
  var lastFocus = null;
  function showLimit() {
    if (document.getElementById('wg-modal')) return;
    lastFocus = document.activeElement;
    var m = document.createElement('div'); m.id = 'wg-modal';
    m.innerHTML = '<div class="pn" role="dialog" aria-modal="true" aria-labelledby="wg-mt" aria-describedby="wg-mp"><h2 id="wg-mt" dir="auto">' + esc(s('limT')) + '</h2>' +
      '<p id="wg-mp" dir="auto">' + esc(s('limP')) + '</p>' + badges() + '<p class="sub" style="margin-top:12px" dir="auto">' + esc(s('limS')) + '</p>' +
      '<div class="row"><button type="button" id="wg-mx">' + esc(s('ok')) + '</button></div></div>';
    function close() { document.removeEventListener('keydown', key, true); m.remove(); try { lastFocus && lastFocus.focus(); } catch (e) {} }
    function key(e) { if (e.key === 'Escape') { e.preventDefault(); close(); } else if (e.key === 'Tab') { e.preventDefault(); document.getElementById('wg-mx').focus(); } }
    m.addEventListener('click', function (e) { if (e.target === m) close(); });
    document.addEventListener('keydown', key, true);
    document.body.appendChild(m);
    document.getElementById('wg-mx').onclick = close;
    document.getElementById('wg-mx').focus();
  }

  function paintLeft() {
    var p = document.getElementById('wgLeft'), n = left(), none = n <= 0;
    if (p) { p.textContent = none ? s('leftNone', { m: cfg.free }) : s('left', { n: n, m: cfg.free }); p.classList.toggle('none', none); p.setAttribute('dir', 'auto'); }
    ['msgGo', 'urlGo', 'payGo', 'numGo'].forEach(function (id) { var b = document.getElementById(id); if (b) { b.classList.toggle('wg-off', none); b.setAttribute('aria-disabled', none ? 'true' : 'false'); } });
  }

  /* wraps a check so it needs a free check first. Re-renders of an existing result (language change) and empty input pass straight through. */
  function gated(hasInput, run) {
    return function () {
      var a = arguments, self = this;
      if (a[0] === true || !hasInput()) return run.apply(self, a);
      if (busy) return;
      if (left() <= 0) { showLimit(); return; }
      busy = true;
      return getPass().then(function (g) {
        busy = false;
        if (!g.ok) {
          if (g.reason === 'limit') { setUsed(Math.max(used(), cfg.free)); paintLeft(); showLimit(); return; }
          if (g.reason === 'captcha') { if (window.toast) window.toast(s('capErr')); return; }
          pass = ''; setUsed(used() + 1);   /* server unreachable: the on-device engine still answers, the server steps are skipped */
        } else { pass = g.pass; setUsed(Math.max(used() + 1, cfg.free - g.left)); }
        paintLeft();
        return run.apply(self, a);
      }, function () { busy = false; });
    };
  }
  var val = function (id) { var e = document.getElementById(id); return !!(e && e.value.trim()); };

  /* ---------- teaser: basic verdict only ---------- */
  function teaser() {
    var rb = document.querySelector('#res .rb');
    if (!rb || rb.querySelector('.wg-lock')) return;
    var loading = !!rb.querySelector('.r.load');
    var slot = rb.querySelector('.aiSlot');
    Array.prototype.forEach.call(rb.querySelectorAll('.sec-t,.hl,details.fold,.act > .row'), function (n) { n.remove(); });
    var card = document.createElement('div'); card.innerHTML = lockHtml();
    var lock = card.firstChild;
    if (slot) slot.replaceWith(lock); else rb.appendChild(lock);
    if (loading) { var b = document.createElement('p'); b.className = 'wg-busy'; b.setAttribute('role', 'status'); b.setAttribute('dir', 'auto'); b.textContent = s('busy'); rb.insertBefore(b, lock); }
  }

  function promo() {
    var q = document.querySelector('#v-home .quick'), old = document.getElementById('wgPromo');
    if (!q) return;
    if (!old) { old = document.createElement('div'); old.id = 'wgPromo'; old.className = 'wg-promo'; q.parentNode.insertBefore(old, q.nextSibling); }
    old.innerHTML = '<h3 dir="auto">' + esc(s('promoT')) + '</h3><p dir="auto">' + esc(s('promoD')) + '</p>' + badges();
  }

  function refresh() { try { paintLeft(); promo(); banner(); } catch (e) {} }

  /* ---------- page entry points ---------- */
  function init() {
    getLang = function () { return window.lang || document.documentElement.lang || 'en'; };
    injectCss();
    document.documentElement.classList.add('wg');
    patchFetch();
    loadCfg().then(paintLeft);

    /* no history, no live feed, no screenshot/OCR, no installable web app: those belong to the iOS and Android apps */
    try { window.store.set('hist', []); } catch (e) {}
    window.saveHist = function () {};
    window.loadWatch = function () { return Promise.resolve(); };
    ['histList', 'ewList'].forEach(function (id) { var e = document.getElementById(id), c = e && e.closest('.card'); if (c) c.hidden = true; });
    var ev = document.getElementById('evPdf'); if (ev) { var row = ev.parentNode, p1 = row.previousElementSibling, h3 = p1 && p1.previousElementSibling; [row, p1, h3].forEach(function (n) { if (n) n.hidden = true; }); }
    var setMode = window.setMode; window.setMode = function (m) { return setMode.call(this, m === 'img' ? 'msg' : m); };

    /* the AI's wording is app-only; its score still feeds the verdict */
    window.aiHtml = function () { return ''; };
    var payVerdict = window.payVerdict; window.payVerdict = function () { return String(payVerdict.apply(this, arguments)).replace(/<ul>[\s\S]*?<\/ul>/, ''); };
    /* the report text keeps the verdict, the content and the contact channels; the analysis details stay in the app */
    var fillReport = window.fillReport;
    window.fillReport = function () {
      var l = (typeof last !== 'undefined') ? last : null;
      if (!l) return fillReport.apply(this, arguments);
      var f = l.flags, r = l.res;
      l.flags = f && f.length ? [s('lockT')] : []; l.res = null;
      try { return fillReport.apply(this, arguments); } finally { l.flags = f; l.res = r; }
    };
    var render = window.render; window.render = function () { var r = render.apply(this, arguments); try { teaser(); } catch (e) {} return r; };

    /* the free-check gate */
    window.runMsg = gated(function () { return val('msgIn'); }, window.runMsg);
    window.runUrl = gated(function () { return val('urlIn'); }, window.runUrl);
    window.runPay = gated(function () { return val('payIn'); }, window.runPay);
    var numCheck = gated(function () { return val('callNum'); }, window.numCheck);
    window.numCheck = function () {
      var r = numCheck.apply(this, arguments);
      return Promise.resolve(r).then(function () {
        var box = document.getElementById('numRes');
        if (box) Array.prototype.slice.call(box.children).forEach(function (c, i, a) { if (c.tagName === 'DIV' && i < a.length - 1) c.remove(); });
      });
    };
    document.getElementById('payGo').onclick = function () { window.runPay(); };
    document.getElementById('numGo').onclick = function () { window.numCheck(); };

    /* the left-over counter sits at the top of the check card */
    var card = document.querySelector('#v-scan .card');
    if (card && !document.getElementById('wgLeft')) { var p = document.createElement('p'); p.id = 'wgLeft'; p.className = 'wg-left'; p.setAttribute('role', 'status'); p.setAttribute('aria-live', 'polite'); card.insertBefore(p, card.firstChild); }

    var applyLang = window.applyLang; window.applyLang = function () { var r = applyLang.apply(this, arguments); refresh(); return r; };
    refresh();
  }

  /* landing page: hero badges, phone banner */
  function landing(opts) {
    getLang = opts.lang; injectCss();
    function count() {
      var c = document.getElementById('wgDl');
      if (!c || typeof dlN !== 'number') return;
      var l = getLang();
      var t = DL[l] || DL.en;
      c.textContent = t[0] + ': ' + dlN.toLocaleString('en-US') + (dlAt ? ' (' + t[1] + ' ' + dlAt + ')' : '');
    }
    function load() {
      fetch('/api/downloads', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
        if (j && typeof j.n === 'number') { dlN = j.n; dlAt = String(j.asof || ''); count(); }
      }).catch(function () {});
    }
    function paint() {
      var h = document.getElementById('wgHero');
      if (h) h.innerHTML = '<p dir="auto">' + esc(s('heroD')) + '</p>' + badges() + '<div class="wg-mac" id="wgDl" dir="auto" aria-live="polite"></div>' + macNote();
      count();
      banner();
    }
    paint();
    load();
    document.addEventListener('visibilitychange', function () { if (!document.hidden) load(); });
    return paint;
  }

  window.WebGate = { init: init, landing: landing, refresh: refresh };
})();

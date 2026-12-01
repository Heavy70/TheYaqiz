// Merge: home page = YAQIZ2 landing; web checker + Ask Yaqiz at /?app=1. Idempotent; backs up outside public.
const fs=require('fs'),path=require('path');
const R=p=>fs.readFileSync(p,'utf8'),W=(p,s)=>fs.writeFileSync(p,s);
for(const f of ['server.js','public/index.html']){ if(!fs.existsSync(f)){console.error('MISSING '+f+' - run this inside the TheYaqiz folder');process.exit(1);} }
for(const f of ['server.js','public/index.html']){ const b=f.replace(/[\\/]/g,'_')+'.bak-merge'; if(!fs.existsSync(b)) fs.copyFileSync(f,b); }
// 1) full files from the package
for(const f of ['public/about.html','public/manifest.webmanifest','public/sw.js']){
  const s=path.join(__dirname,'merge-files',f); if(!fs.existsSync(s)){console.error('MISSING package file '+s);process.exit(1);} W(f,R(s)); }
// 2) server.js
let s=R('server.js'); const a="  if (p === '/') p = '/index.html';";
const b="  /* Home page = the YAQIZ2 landing page; the web checker + Ask Yaqiz stay at /?app=1 (any query string, e.g. ?demo=ask or a share link, still opens the checker) */\n  if (p === '/') p = new URL(req.url, 'http://x').search ? '/index.html' : '/about.html';";
if(s.includes(b)){} else if(s.includes(a)) s=s.replace(a,b); else {console.error('ABORT: server.js pattern not found');process.exit(1);} s=s.split("'X-Frame-Options':'DENY'").join("'X-Frame-Options':'SAMEORIGIN'").split("frame-ancestors 'none'").join("frame-ancestors 'self'").split('TheYaqiz').join('YAQIZ'); W('server.js',s);
// 3) index.html
let i=R('public/index.html');
const reps=[["||location.search||/bot|","||(location.search&&location.search!=='?app=1')||/bot|"],
["<title>يقِظ TheYaqiz –","<title>يقِظ YAQIZ –"],['<meta name="description" content="TheYaqiz checks','<meta name="description" content="YAQIZ checks'],
['apple-mobile-web-app-title" content="TheYaqiz"','apple-mobile-web-app-title" content="YAQIZ"'],
["appName:['يقِظ','TheYaqiz']","appName:['يقِظ','YAQIZ']"],["'Install TheYaqiz on your phone'","'Install YAQIZ on your phone'"],["'Install TheYaqiz on iPhone'","'Install YAQIZ on iPhone'"],["'TheYaqiz | Your AI shield against online scams'","'YAQIZ | Your AI shield against online scams'"]];
let n=0; for(const [x,y] of reps){ if(i.includes(x)){i=i.split(x).join(y);n++;} }
if(!i.includes('yq-emb')){i=i.replace('<meta charset="UTF-8">','<meta charset="UTF-8">\n<script>/*yq-emb*/if(self!==top)document.addEventListener("DOMContentLoaded",function(){var a=document.querySelector(\'a[href="/about.html"]\');if(a)a.style.display="none"})</script>');}
i=i.split('TheYaqiz').join('YAQIZ'); W('public/index.html',i);
// 3b) display name in the translation table must follow index.html (its keys are the English texts)
for(const f of ['public/i18n-x.js','public/engine.js','public/registry.js']){ if(fs.existsSync(f)){ const x=R(f); if(x.includes('TheYaqiz')) W(f,x.split('TheYaqiz').join('YAQIZ')); } }
// 4) remove the UAE PASS demo login: the gate script in index.html, the login page, its tests and README lines
let h=R('public/index.html'); const g=/<script>\/\* demo entry:[\s\S]*?<\/script>\n?/; if(g.test(h)){h=h.replace(g,'');W('public/index.html',h);}
if(R('public/index.html').includes('/gov/login.html')){console.error('ABORT: login gate still present');process.exit(1);}
fs.rmSync('public/gov',{recursive:true,force:true});
if(fs.existsSync('tests/gov.js')){ const keep=R('tests/gov.js').split('\n').filter(l=>!/^const L=|^ck\('login|^ck\('button is green|^ck\('main page opens the login|^ck\('login sets the entry/.test(l)); W('tests/gov.js',keep.join('\n')); }
if(fs.existsSync('README.md')){ const r=R('README.md').split('\n').filter(l=>!/^- \*\*Demo entry page:\*\*|^public\/gov\/login\.html/.test(l)); W('README.md',r.join('\n')); }
console.log('OK: home page = YAQIZ2 landing; checker at /?app=1; UAE PASS demo login removed ('+n+' text patches)');

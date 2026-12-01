// Redesign of the theyaqiz.com home page (about.html): layout and spacing only; colours, logo, Ask Yaqiz and the web checker are unchanged.
// Also: stats updated to today's database (193 / 1952 / 1487) and the early-warning item moved from "In development" to the look-alike feature (13 languages).
// Idempotent. Backs up the current files outside public.
const fs=require('fs'),path=require('path');
for(const f of ['public/about.html','public/sw.js','public/index.html','public/i18n-x.js']){ if(!fs.existsSync(f)){console.error('MISSING '+f+' - run this inside the TheYaqiz folder');process.exit(1);} }
for(const f of ['public/about.html','public/sw.js','public/index.html','public/i18n-x.js']){ const b=f.replace(/[\\/]/g,'_')+'.bak-redesign'; if(!fs.existsSync(b)) fs.copyFileSync(f,b); }
for(const f of ['public/about.html','public/sw.js','public/sitemap.xml','public/robots.txt']){
  const s=path.join(__dirname,'redesign-files',f); if(!fs.existsSync(s)){console.error('MISSING package file '+s);process.exit(1);}
  fs.writeFileSync(f,fs.readFileSync(s,'utf8')); }
// the credits move to the page footer: remove the hackathon/disclaimer line from the web checker footer and hide that footer when the checker is embedded in the home page
let i=fs.readFileSync('public/index.html','utf8'),n=0;
const a='<div data-i18n="footer"></div>'; if(i.includes(a)){i=i.split(a).join('');n++;}
const b='if(a)a.style.display="none"})'; if(i.includes(b)&&!i.includes('querySelector("footer")')){i=i.replace(b,'if(a)a.style.display="none";var f=document.querySelector("footer");if(f)f.style.display="none"})');n++;}
fs.writeFileSync('public/index.html',i);
// logo-idea credit: the team instead of one person (standalone checker footer, all languages)
for(const f of ['public/index.html','public/i18n-x.js']){ let x=fs.readFileSync(f,'utf8'),o=x;
  x=x.split('<b>سارة المازمي</b>').join('<b>فريق Yaqiz</b>').split('<b>Sara Almaazmi</b>').join('<b>Yaqiz team</b>');
  if(x!==o){fs.writeFileSync(f,x);n++;} }
// sitemap for Google Search Console: serve .xml with the right type
let sv=fs.readFileSync('server.js','utf8'); if(!sv.includes("'.xml'")){ const k="'.txt':'text/plain; charset=utf-8' };"; if(!sv.includes(k)){console.error('ABORT: server.js TYPES line not found');process.exit(1);} fs.copyFileSync('server.js','server.js.bak-redesign'); sv=sv.replace(k,"'.txt':'text/plain; charset=utf-8', '.xml':'application/xml; charset=utf-8' };"); fs.writeFileSync('server.js',sv); }
console.log('OK: home page redesigned (about.html + sw.js v77)');

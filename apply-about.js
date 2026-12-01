// Adds /about.html, the header link and the app colours to TheYaqiz. Safe to run twice. Backs up first.
const fs=require('fs'),path=require('path');
const pub=path.join(__dirname,'public');
const idx=path.join(pub,'index.html'),sw=path.join(pub,'sw.js');
let s=fs.readFileSync(idx,'utf8');
if(!fs.existsSync(path.join(__dirname,'index.bak-about.html')))fs.writeFileSync(path.join(__dirname,'index.bak-about.html'),s);
if(!fs.existsSync(path.join(__dirname,'sw.bak-about.js')))fs.copyFileSync(sw,path.join(__dirname,'sw.bak-about.js'));
const rep=[
['--bg:#f2f5fa;--card:#fff;--ink:#0e1c33;--muted:#5d6b82;--line:#e3e8f0;--soft:#f7f9fc;','--bg:#F4F2EC;--card:#fff;--ink:#0F1D2B;--muted:#4A5666;--line:#D5D9E1;--soft:#FAF8F3;'],
['--brand:#0a2147;--brand2:#1f4e8c;--accent:#b02a37;','--brand:#0F1D2B;--brand2:#17694D;--accent:#A8232B;'],
['--ok:#0f8a5f;--warn:#b97500;--bad:#c62f3a;--okbg:#e8f6ef;--warnbg:#fff5df;--badbg:#fdecee;','--ok:#17694D;--warn:#7A4B00;--bad:#A8232B;--okbg:#E1F2EA;--warnbg:#FFF0C9;--badbg:#FCE7E7;']];
let did=0;
for(const [a,b] of rep){ if(s.includes(a)){s=s.replace(a,b);did++} else if(!s.includes(b)){console.error('NOT FOUND (index.html differs from the expected version):',a.slice(0,40));process.exit(1)} }
s=s.split('#0a2147').join('#0F1D2B').split('#1f4e8c').join('#17694D').split('rgba(10,33,71').join('rgba(15,29,43');
if(!s.includes('href="/about.html"')){
  const k='<span class="pill" id="statusPill">';
  if(!s.includes(k)){console.error('NOT FOUND: statusPill');process.exit(1)}
  s=s.replace(k,'<a class="pill" href="/about.html" style="text-decoration:none;color:#fff">عن يقِظ · About</a>\n    '+k);
}
fs.writeFileSync(idx,s);
let w=fs.readFileSync(sw,'utf8');
w=w.replace(/yaqiz-v(\d+)/,(m,n)=>'yaqiz-v'+(+n+1));
fs.writeFileSync(sw,w);
console.log('OK: about page, header link and colours applied');

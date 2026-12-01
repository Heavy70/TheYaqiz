// Fix: installing the app on the phone from theyaqiz.com. The new home page (about.html) had no manifest link, no service-worker registration and no install button.
// Adds all three (Android prompt / iPhone Safari steps, 13 languages) and aligns the manifest colours with the site. Idempotent; backs up outside public.
const fs=require('fs'),path=require('path');
const files=['public/about.html','public/sw.js','public/manifest.webmanifest'];
for(const f of files){ if(!fs.existsSync(f)){console.error('MISSING '+f+' - run this inside the TheYaqiz folder');process.exit(1);} }
for(const f of files){ const b=f.replace(/[\\/]/g,'_')+'.bak-install'; if(!fs.existsSync(b)) fs.copyFileSync(f,b); }
for(const f of files){ const s=path.join(__dirname,'install-files',f); if(!fs.existsSync(s)){console.error('MISSING package file '+s);process.exit(1);} fs.writeFileSync(f,fs.readFileSync(s,'utf8')); }
console.log('OK: install button + manifest + service worker on the home page (sw v78)');

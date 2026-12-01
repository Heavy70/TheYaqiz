const fs=require('fs');
const f='public/sw.js';
if(!fs.existsSync(f)){console.error('ERROR: public/sw.js not found - run from the site folder');process.exit(1);}
let s=fs.readFileSync(f,'utf8');
const m=s.match(/yaqiz-v(\d+)/);
if(!m){console.error('ERROR: cache name not found');process.exit(1);}
s=s.replace(/yaqiz-v\d+/g,'yaqiz-v'+(parseInt(m[1],10)+1));
fs.writeFileSync(f,s);
console.log('OK: logo updated, cache yaqiz-v'+(parseInt(m[1],10)+1));

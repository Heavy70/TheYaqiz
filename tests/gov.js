const fs=require('fs');let bad=0;const ck=(n,c)=>{if(!c){bad++;console.log('FAIL',n)}};
ck('portal placeholder removed',!fs.existsSync(__dirname+'/../public/gov/portal.html'));
ck('sw removes itself and caches nothing (no installable web app)',(w=>/unregister\(\)/.test(w)&&/caches\.delete/.test(w)&&!/cache\.put|addAll|respondWith/.test(w))(fs.readFileSync(__dirname+'/../public/sw.js','utf8')));
const I=fs.readFileSync(__dirname+'/../public/index.html','utf8');
ck('top-bar button removed',!/class="uaep"/.test(I));
ck('75%+ report panel with Aman channels',/POL_MIN=75/.test(I)&&/mailto:aman@adpolice\.gov\.ae/.test(I)&&/sms:2828/.test(I)&&/tel:8002626/.test(I)&&/res\.score>=POL_MIN\?polReport/.test(I));
console.log(bad?'GOV FAIL':'GOV PASS');process.exit(bad?1:0);

/* sidebar + footer labels and the visitor's language, shared by every page. The label table is filled in by the server (seo.js). */
window.YQ=(function(){
var N=__NAV__,d=document;
function saved(){try{return localStorage.getItem('yq_site')||''}catch(e){return ''}}
function save(l){try{localStorage.setItem('yq_site',l)}catch(e){}}
function two(l){return l==='ar'?'ar':'en'}
function fill(l){var t=N[l]||N.en;d.querySelectorAll('[data-nav]').forEach(function(e){if(!e.closest('.y-side,.y-foot'))e.textContent=t[e.dataset.nav]||N.en[e.dataset.nav]})}
/* pages in 13 languages live under /xx/page; the Arabic/English ones take ?lang= */
function nav(l){var t=N[l]||N.en,rtl=/^(ar|fa|ur)$/.test(l);
 d.querySelectorAll('.y-side [data-nav],.y-foot [data-nav]').forEach(function(a){var k=a.dataset.nav,s=a.dataset.s;a.textContent=t[k];a.lang=l;a.dir=rtl?'rtl':'ltr';
  a.href=s==='1'?'/'+k+'?lang='+two(l):'/'+l+(k==='home'?'':'/'+k)});
 d.querySelectorAll('.y-logo,.y-shield').forEach(function(a){a.href='/'+l})}
var em=d.getElementById('em');
if(em){em.textContent=['support','theyaqiz.com'].join('@');d.getElementById('emc').onclick=function(){var b=this;try{navigator.clipboard.writeText(em.textContent).then(function(){b.textContent='✓';setTimeout(function(){fill(d.documentElement.lang)},1500)})}catch(e){}}}
var bk=d.getElementById('yq-back');if(bk)bk.addEventListener('click',function(e){if(history.length>1&&d.referrer.indexOf(location.origin)===0){e.preventDefault();history.back()}});
/* Arabic/English pages: follow the site language, keep the sidebar in it */
if(d.body.classList.contains('y-doc'))d.addEventListener('DOMContentLoaded',function(){
 var q=/[?&]lang=(ar|en)/.exec(location.search),s=saved(),l=q?q[1]:s?two(s):(location.hash==='#en'?'en':''),ar=d.getElementById('bar')||d.querySelector('[data-lang=ar]'),en=d.getElementById('ben')||d.querySelector('[data-lang=en]');
 function side(){var h=two(d.documentElement.lang),v=saved();nav(v&&two(v)===h?v:h)}
 if(l&&ar&&en)(l==='ar'?ar:en).click();side();
 [ar,en].forEach(function(b,i){if(b)b.addEventListener('click',function(e){if(e.isTrusted)save(i?'en':'ar');setTimeout(side,0)})})});
return {nav:nav,fill:fill,saved:saved,save:save};
})();

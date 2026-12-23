/* WhatsApp share button under each article */
(function(){
var c=document.querySelector('link[rel=canonical]'),url=c?c.href:location.origin+location.pathname;
document.querySelectorAll('article[data-l]').forEach(function(art){
var ar=art.getAttribute('data-l')==='ar',h=art.querySelector('h1'),p=document.createElement('p'),a=document.createElement('a');
a.href='https://wa.me/?text='+encodeURIComponent((h?h.textContent+'\n':'')+url+(ar?'':'#en'));
a.target='_blank';a.rel='noopener';
a.textContent=ar?'أرسل على واتساب':'Share on WhatsApp';
a.style.cssText='display:inline-block;background:#0b6b4f;color:#fff;text-decoration:none;border-radius:10px;padding:8px 18px;font-weight:700';
p.appendChild(a);art.appendChild(p);
});
})();

(function(){var b=document.body,q=new URLSearchParams(location.search);
function setV(v){if(!document.querySelector('[data-v]'))return;b.dataset.variante=v;document.querySelectorAll('[data-set-v]').forEach(function(x){x.setAttribute('aria-pressed',x.dataset.setV===v)})}
function setT(t){document.documentElement.dataset.theme=t;document.querySelectorAll('[data-set-t]').forEach(function(x){x.setAttribute('aria-pressed',x.dataset.setT===t)})}
document.addEventListener('click',function(e){var v=e.target.closest('[data-set-v]'),t=e.target.closest('[data-set-t]');if(v)setV(v.dataset.setV);if(t)setT(t.dataset.setT)});
setV(q.get('v')||'A');setT(q.get('t')||'papel');})();

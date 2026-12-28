const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const safe=u=>/^(https?:\/\/|media\/|data:(image|video|model)\/)/i.test(u||'')?esc(u):'';
function media(w){const u=safe(w.media);if(!u)return '';
 if(/^data:video|\.(mp4|webm)(\?|$)/i.test(u))return `<video src="${u}" controls playsinline preload="metadata"></video>`;
 if(/^data:model|\.glb(\?|$)/i.test(u))return `<model-viewer src="${u}" camera-controls auto-rotate autoplay alt="${esc(w.title)}"></model-viewer>`;
 if(/^data:image|\.(jpe?g|png|webp|gif)(\?|$)/i.test(u))return `<img src="${u}" alt="${esc(w.title)}">`;
 return `<a href="${u}" target="_blank" rel="noopener">Open this work</a>`}
const id=new URLSearchParams(location.search).get('id'), w=window.CONTENT.work[id];
const box=document.getElementById('work');
if(!w)box.innerHTML='<p>This work was not found.</p><p><a href="index.html">Back to portfolio</a></p>';
else{document.title=w.title;box.innerHTML=`<p><a href="index.html#${esc(w.section)}">Back to portfolio</a></p><div class="full">${media(w)}<div><h1>${esc(w.title)}</h1><p>${esc(w.text)}</p></div></div>`}

const app=document.getElementById('app'), names={animation:'Animation',models:'3D models',rigging:'Rigging', others:'Others'};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const safe=u=>/^(https?:\/\/|media\/|data:(image|video|model)\/)/i.test(u||'')?esc(u):'';
const sha=async t=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(t)))].map(b=>b.toString(16).padStart(2,'0')).join('');
const pending=new Map(); // media path -> {file,url}: chosen but not yet written to the media folder
const canStore=!!window.showDirectoryPicker;
function media(w){let u=safe(w.media);if(!u)return '';
 const kind=u, p=pending.get(w.media);if(p)u=p.url;
 if(/^data:video|\.(mp4|webm)(\?|$)/i.test(kind))return `<video src="${u}" controls playsinline preload="metadata"></video>`;
 if(/^data:model|\.glb(\?|$)/i.test(kind))return `<model-viewer src="${u}" camera-controls auto-rotate autoplay alt="${esc(w.title)}"></model-viewer>`;
 if(/^data:image|\.(jpe?g|png|webp|gif)(\?|$)/i.test(kind))return `<img src="${u}" alt="${esc(w.title)}">`;
 return `<a href="${u}" target="_blank" rel="noopener">Open this work</a>`}
async function save(){const text='window.CONTENT = '+JSON.stringify(data,null,2)+';\n';
 if(window.showSaveFilePicker){try{const h=await showSaveFilePicker({suggestedName:'content.js',types:[{description:'JavaScript',accept:{'text/javascript':['.js']}}]});
   const f=await h.createWritable();await f.write(text);await f.close();return true}catch(e){if(e.name!=='AbortError')alert('Could not save: '+e.message);return false}}
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:'text/javascript'}));a.download='content.js';a.click();alert('Replace content.js in your project folder with the downloaded file.');return true}
async function write(dir,name,body){const f=await(await dir.getFileHandle(name,{create:true})).createWritable();await f.write(body);await f.close()}
// Writes new uploads into media/, then content.js (last, so a page reload cannot interrupt the uploads)
async function saveWithFiles(){
 const used=[...pending].filter(([path])=>data.work.some(w=>w.media===path));
 if(!used.length)return save();
 try{const root=await showDirectoryPicker({id:'portfolio',mode:'readwrite'});
  try{await root.getFileHandle('index.html')}catch{alert('Choose the website folder (the one that contains index.html).');return false}
  const dir=await root.getDirectoryHandle('media',{create:true});
  for(const [path,p] of used)await write(dir,path.slice(6),p.file);
  await write(root,'content.js','window.CONTENT = '+JSON.stringify(data,null,2)+';\n');
  pending.clear();return true}
 catch(e){if(e.name!=='AbortError')alert('Could not save: '+e.message);return false}}
function loginView(msg=''){const fresh=!data.account, label=fresh?'Create account':'Log in';
 app.innerHTML=`<form class="box"><h2>${fresh?'Create admin account':'Admin login'}</h2><input name="email" type="email" placeholder="Email" aria-label="Email" required><input name="password" type="password" minlength="8" placeholder="Password (8+ characters)" aria-label="Password" required><button>${label}</button> <button type="button" class="alt" id="back">Back to portfolio</button><p role="alert">${esc(msg)}</p></form>`;
 document.getElementById('back').onclick=view;
 app.firstChild.onsubmit=async e=>{e.preventDefault();const h=await sha(e.target.email.value.trim().toLowerCase()+'\n'+e.target.password.value);
  if(fresh){data.account=true;data.passHash=h;if(!await save()){delete data.account;return loginView('Account not saved. Try again and select content.js.')}}
  else if(h!==data.passHash)return loginView('Wrong email or password.');
  role='admin';view()}}
function view(){const d=data;app.innerHTML=`<nav><a href="#about">About</a>${Object.keys(names).map(k=>`<a href="#${k}">${names[k]}</a>`).join('')}<a href="#contact">Contact</a>${role==='admin'?'<a href="#admin">Edit site</a>':''}<button id="out" class="alt">${role==='admin'?'Log out':'Admin login'}</button></nav>
 <header id="about"><div><h1>${esc(d.name)}</h1><h3>${esc(d.role)}</h3><p>${esc(d.about)}</p></div><div class="rig" aria-hidden="true"><div class="bone"><div class="bone"><div class="bone"></div></div></div></div></header>
 ${Object.keys(names).map(k=>`<section id="${k}"><h2>${names[k]}</h2><div class="grid">${d.work.filter(w=>w.section===k).map(w=>`<a class="tile" href="work.html?id=${d.work.indexOf(w)}" ${role==='admin'?'target="_blank"':''}>${media(w).replace(/ (controls|camera-controls|auto-rotate|autoplay)(?=[ >])/g,'')}<h3>${esc(w.title)}</h3></a>`).join('')||'<p>New work is coming soon.</p>'}</div></section>`).join('')}
 <section id="contact"><h2>Contact</h2><p><a href="mailto:${esc(d.email)}">${esc(d.email)}</a></p><p>${esc(d.phone)}</p><p>${esc(d.location)}</p>${String(d.links||'').split('\n').map(l=>safe(l.trim())).filter(Boolean).map(l=>`<p><a href="${l}" target="_blank" rel="noopener">${l}</a></p>`).join('')}</section>
 ${role==='admin'?'<section id="admin"></section>':''}`;
 document.getElementById('out').onclick=()=>{if(role!=='admin')return loginView();role='user';view()};if(role==='admin')editor()}
function editor(){const el=document.getElementById('admin');
 const field=(k,v,label,i='')=>`<label>${label}${['about','links','text'].includes(k)?`<textarea data-k="${k}" data-i="${i}" rows="3">${esc(v)}</textarea>`:`<input data-k="${k}" data-i="${i}" value="${esc(v)}">`}</label>`;
 el.innerHTML=`<h2>Edit site</h2>${[['name','Name'],['role','Profession'],['about','About'],['email','Email'],['phone','Phone'],['location','Location'],['links','Links (one per line)']].map(([k,l])=>field(k,data[k],l)).join('')}
 <h3>Work</h3><div class="grid">${data.work.map((w,i)=>`<article><label>Section<select data-k="section" data-i="${i}">${Object.keys(names).map(k=>`<option value="${k}" ${k===w.section?'selected':''}>${names[k]}</option>`).join('')}</select></label>${field('title',w.title,'Title',i)}${field('text',w.text,'Description',i)}${media(w)}<label>Add an image, video or .glb (up to ${canStore?100:10} MB)<input type="file" data-up="${i}" accept=".jpg,.jpeg,.png,.webp,.gif,.mp4,.webm,.glb"></label>${field('media',String(w.media).startsWith('data:')?'':w.media,'Or a file path or link, for example media/shot.mp4',i)}<button class="alt" data-del="${i}">Remove work</button></article>`).join('')}</div>
 <p><button id="add" class="alt">Add work</button> <button id="save">Save</button> <span id="msg" role="status"></span></p>`;
 const msg=t=>el.querySelector('#msg').textContent=t;
 el.oninput=e=>{const {k,i}=e.target.dataset;if(k)(i===''?data:data.work[i])[k]=e.target.value};
 el.onchange=e=>{const i=e.target.dataset.up, f=e.target.files?.[0];if(i===undefined||!f)return;
  const ext=f.name.split('.').pop().toLowerCase(), type={jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',webp:'image/webp',gif:'image/gif',mp4:'video/mp4',webm:'video/webm',glb:'model/gltf-binary'}[ext];
  if(!type)return msg('Use jpg, png, webp, gif, mp4, webm or glb.');
  const item=data.work[i], max=canStore?100:10;
  if(f.size>max*1e6)return msg('That file is over '+max+' MB. Make it smaller, or host it online and paste the link.');
  if(canStore){const base=f.name.slice(0,-ext.length-1).toLowerCase().replace(/[^a-z0-9]+/g,'-').slice(0,40)||'file';
   const path='media/'+base+'-'+Date.now().toString(36)+'.'+ext;
   pending.set(path,{file:f,url:URL.createObjectURL(f)});item.media=path;editor();
   document.getElementById('msg').textContent='File added. Select Save and choose your website folder.';return}
  const r=new FileReader();
  r.onload=()=>{item.media='data:'+type+';base64,'+r.result.split(',')[1];editor();document.getElementById('msg').textContent='File added. Select Save when you finish.'};
  r.readAsDataURL(f)};
 el.querySelectorAll('[data-del]').forEach(b=>b.onclick=()=>{data.work.splice(b.dataset.del,1);editor()});
 el.querySelector('#add').onclick=()=>{data.work.push({section:'animation',title:'New work',text:'',media:''});editor()};
 el.querySelector('#save').onclick=async()=>{if(await saveWithFiles()){role='user';view();scrollTo(0,0)}else msg('Not saved.')}}
let data=window.CONTENT, role='user';
view();
document.getElementById(location.hash.slice(1))?.scrollIntoView();

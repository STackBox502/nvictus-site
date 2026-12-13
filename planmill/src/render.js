/* ---------- Plan on lot + 3D render: one page for the house on the lot, one place for renders ---------- */
function showSitePlan(){document.querySelector('nav.tabs [data-page=drawing]').click();try{drawSite()}catch{}$('site').scrollIntoView({block:'start'})}
// The site plan fits a long lot onto the sheet, which shrinks the house. Close-up frames the house and its setbacks.
let siteZoom=null;
const _drawSite=drawSite;
drawSite=function(){
 _drawSite();
 const l=s.lot,btn=$('siteZoom');if(!btn)return;
 btn.hidden=!l||!readyPlan();if(!l||site3||!readyPlan())return;
 const auto=l.w*l.d>8*Math.max(1,s.w*s.d),on=siteZoom??auto;btn.setAttribute('aria-pressed',on);btn.textContent=on?'Whole lot':'House close-up';
 if(!on)return;
 const k=yardScale(),m=Math.max(14,Math.max(l.left,l.right,l.front)+6);
 let x0=75+(Math.max(-2,l.x-m))*k,x1=75+Math.min(l.w+2,l.x+s.w+m)*k,y0=327-Math.min(l.d+2,l.y+s.d+m)*k,y1=327-Math.max(-8,l.y-m)*k;
 let w=x1-x0,h=y1-y0;const r=680/380;if(w/h<r){const nw=h*r;x0-=(nw-w)/2;w=nw}else{const nh=w/r;y0-=(nh-h)/2;h=nh}
 const svg=$('siteSvg');svg.setAttribute('viewBox',[x0,y0+(h*0.04),w,h].map(v=>+v.toFixed(2)).join(' '));
 // Keep labels and line weights readable: scale them with the zoom instead of letting them balloon.
 const f=Math.max(.28,w/680);
 svg.querySelectorAll('text').forEach(el=>{const fs=parseFloat(el.getAttribute('font-size')||getComputedStyle(el).fontSize)||12;el.setAttribute('font-size',+(fs*f).toFixed(2))});
 svg.querySelectorAll('[stroke-width]').forEach(el=>{el.setAttribute('stroke-width',+(parseFloat(el.getAttribute('stroke-width'))*Math.max(.45,f)).toFixed(2))});
};
$('siteZoom').onclick=()=>{const l=s.lot;if(!l)return;const auto=l.w*l.d>8*Math.max(1,s.w*s.d);siteZoom=!(siteZoom??auto);drawSite()};
// Lock: the lot and its setbacks stop changing while you render.
const lotFields=()=>[...document.querySelectorAll('#parcel input,#parcel button,#centerHome,#gradeApply,#rise,#site details input,#site details button,#site details textarea')];
function applyLock(){
 const locked=!!s.project?.locked;
 for(const el of lotFields())el.disabled=locked;
 for(const el of document.querySelectorAll('#pjW,#pjD,#pjZoning,#pjForm,#pjLojic,#lsPull,#lsPresetApply,#lsApplyParcel,#lsZoning,#lsForm,#lsRotate,#lsShrink,#lsGrow,#lsSetSq'))el.disabled=locked;
 for(const b of [$('lotLock'),$('rdLock')])if(b){b.textContent=locked?'Unlock lot':'Lock lot';b.setAttribute('aria-pressed',locked)}
 const note=$('lotError');if(note&&locked)note.textContent='Lot locked for rendering. Unlock it to change dimensions or setbacks.';else if(note&&/Lot locked/.test(note.textContent))note.textContent='';
}
function toggleLock(){
 if(!s.project)return;
 if(!s.project.locked&&!s.lot){$('notice').textContent='Enter or pull the lot first, then lock it.';return}
 s.project.locked=s.project.locked?false:{at:new Date().toISOString(),w:s.lot.w,d:s.lot.d};
 applyLock();persist();try{pjFlush()}catch{}renderRenderTab()
}
$('lotLock').onclick=toggleLock;$('rdLock').onclick=toggleLock;
$('rdToPlan').onclick=showSitePlan;
$('rdOpen').onclick=()=>{openDesign()};
// Saved renders: IndexedDB in this browser, per project. Falls back to memory when the viewer blocks storage.
const RD={db:null,mem:[],ok:null};
function rdOpenDb(){
 if(RD.ok!==null)return Promise.resolve(RD.ok);
 return new Promise(res=>{try{const r=indexedDB.open('planmill-renders',1);r.onupgradeneeded=()=>{const st=r.result.createObjectStore('renders',{keyPath:'id'});st.createIndex('pid','pid')};
  r.onsuccess=()=>{RD.db=r.result;RD.ok=true;res(true)};r.onerror=()=>{RD.ok=false;res(false)}}catch{RD.ok=false;res(false)}})
}
async function rdAll(pid){
 if(!await rdOpenDb())return RD.mem.filter(x=>x.pid===pid);
 return new Promise(res=>{const q=RD.db.transaction('renders').objectStore('renders').index('pid').getAll(pid);q.onsuccess=()=>res(q.result||[]);q.onerror=()=>res([])})
}
async function rdPut(item){
 if(!await rdOpenDb()){RD.mem.push(item);return false}
 return new Promise((res,rej)=>{const tx=RD.db.transaction('renders','readwrite');tx.objectStore('renders').put(item);tx.oncomplete=()=>res(true);tx.onerror=()=>rej(tx.error)})
}
async function rdDel(id){
 if(!await rdOpenDb()){RD.mem=RD.mem.filter(x=>x.id!==id);return}
 return new Promise(res=>{const tx=RD.db.transaction('renders','readwrite');tx.objectStore('renders').delete(id);tx.oncomplete=()=>res()})
}
// Backup & restore: saved renders leave and return with the workspace ZIP. Existing ids are never duplicated.
async function rdEveryRender(){
 if(!await rdOpenDb())return RD.mem.slice();
 return new Promise(res=>{const q=RD.db.transaction('renders').objectStore('renders').getAll();q.onsuccess=()=>res(q.result||[]);q.onerror=()=>res([])})
}
const rdB64=blob=>new Promise((res,rej)=>{const f=new FileReader();f.onload=()=>res(String(f.result).split(',')[1]);f.onerror=()=>rej(f.error);f.readAsDataURL(blob)});
async function rdExport(){
 const out=[];for(const r of await rdEveryRender())if(r.blob)out.push({id:r.id,pid:r.pid,created:r.created,plan:r.plan,view:r.view,style:r.style,addr:r.addr,type:r.blob.type||'image/jpeg',b64:await rdB64(r.blob)});
 return out
}
async function rdImport(rows){
 const have=new Set((await rdEveryRender()).map(r=>r.id));let added=0;
 for(const r of rows||[]){
  if(!r||have.has(r.id)||!r.b64)continue;
  const bin=atob(r.b64),u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);
  await rdPut({id:r.id,pid:r.pid,created:r.created||Date.now(),plan:r.plan||'',view:r.view||'',style:r.style||'',addr:r.addr||'',blob:new Blob([u],{type:r.type||'image/jpeg'})});have.add(r.id);added++
 }
 return added
}
async function toJpeg(src){
 if(!/^data:image\/png/.test(src))return new Blob([src],{type:'image/svg+xml'});
 const im=new Image();im.src=src;await im.decode();
 const sc=Math.min(1,1800/im.naturalWidth),c=document.createElement('canvas');c.width=Math.round(im.naturalWidth*sc);c.height=Math.round(im.naturalHeight*sc);
 const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.drawImage(im,0,0,c.width,c.height);
 return new Promise(res=>c.toBlob(b=>res(b),'image/jpeg',.86))
}
async function saveRender(src,meta){
 const blob=await toJpeg(src),item={id:uid(),pid:meta.pid,created:Date.now(),plan:meta.plan||'',view:meta.view||'',style:meta.style||'',addr:s.lotMeta?.address||s.title||'',blob};
 const kept=await rdPut(item);renderRenderTab();return kept
}
const rdUrls=[];
async function renderRenderTab(){
 if(!$('render'))return;
 const P=s.project||{},plan=P.plan||s.layout?.id||'',checks=[
  [!!s.lot,s.lot?'Lot '+ft2(s.lot.w)+' × '+ft2(s.lot.d)+' ft'+(s.lotMeta?.parcel?' · parcel '+s.lotMeta.parcel:''):'No lot yet. Pull it from LOJIC or pick a saved lot.'],
  [readyPlan(),readyPlan()?(plan?'Plan '+plan:'Custom design')+' · '+ft2(s.w)+' × '+ft2(s.d)+' ft':plan?'Load selected plan '+plan+' before review.':'No plan on the lot yet.'],
  [!!P.locked,P.locked?'Lot locked '+new Date(P.locked.at).toLocaleDateString():'Lot not locked. Lock it before final renders.']];
 $('rdChecks').innerHTML=checks.map(([ok,t])=>'<li class="'+(ok?'ok':'todo')+'">'+escapeHTML(t)+'</li>').join('');
 let fitText='';try{fitText=$('fit').textContent}catch{}
 if(s.lot&&readyPlan()&&fitText)$('rdChecks').insertAdjacentHTML('beforeend','<li class="'+(/crosses|outside|conflict/i.test(fitText)?'todo':'ok')+'">'+escapeHTML(fitText.split('. ')[0])+'.</li>');
 $('rdOpen').textContent='Open 3D studio';
 applyLock();
 const pid=activeId,list=(await rdAll(pid)).sort((a,b)=>b.created-a.created);if(pid!==activeId)return;
 rdUrls.splice(0).forEach(u=>URL.revokeObjectURL(u));
 const g=$('rdGallery');g.replaceChildren();
 if(!list.length){g.innerHTML='<p class="minor">No saved renders for this project. Open the 3D studio and press Save render.</p>'}
 for(const it of list){
  const u=URL.createObjectURL(it.blob);rdUrls.push(u);
  const fig=document.createElement('figure'),img=new Image();img.src=u;img.alt=(it.plan||'Lot')+' '+it.view+' render';img.loading='lazy';
  const cap=document.createElement('figcaption');cap.textContent=[it.plan||'Lot only',it.view,it.style,new Date(it.created).toLocaleString()].filter(Boolean).join(' · ');
  const bar=document.createElement('div');bar.className='inline';
  const open=document.createElement('button');open.textContent='View';open.onclick=()=>{const d=studioDialog('rdView',cap.textContent);const im=new Image();im.src=u;im.alt=img.alt;d.append(im)};
  const dl=document.createElement('button');dl.textContent='Download';dl.onclick=()=>{const name='Planmill-'+(it.addr||'project').replace(/[^\w-]+/g,'-')+'-'+(it.plan||'lot')+'-'+it.view+(it.blob.type==='image/svg+xml'?'.svg':'.jpg');
   if(typeof downloadsNs!=='undefined'&&downloadsNs){downloadsNs.save({filename:name,data:it.blob}).catch(()=>{})}else{const a=document.createElement('a');a.href=u;a.download=name;a.click()}};
  const del=document.createElement('button');del.textContent='Delete';del.onclick=async()=>{if(!await pmConfirm('Delete render','Delete this render from the project?'))return;await rdDel(it.id);renderRenderTab()};
  bar.append(open,dl,del);fig.append(img,cap,bar);g.append(fig)
 }
 $('rdNote').textContent=RD.ok===false?'This viewer does not allow saving files in the browser, so renders last until you close it. Download the ones you want.':''
}
document.querySelector('nav.tabs [data-page=render]').addEventListener('click',renderRenderTab);
document.querySelector('nav.tabs [data-page=drawing]').addEventListener('click',()=>{try{drawSite()}catch{}applyLock()});
setTimeout(()=>{try{applyLock()}catch{}},0);

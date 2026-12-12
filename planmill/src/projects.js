// Projects space, saved-reference picker, in-app plan gallery and in-page dialogs.
// Loaded last. Projects hold everything in `s` except the shared library (saved lots, my homes).

/* ---------- in-page dialogs (the Claude viewer refuses alert/confirm/prompt/print) ---------- */
let pmResolve=null;
function pmOpen(title,body,foot,wide){
 $('pmTitle').textContent=title;const b=$('pmBody');b.replaceChildren();if(typeof body==='string')b.innerHTML=body;else if(body)b.append(body);
 const f=$('pmFoot');f.replaceChildren();(foot||[]).forEach(x=>f.append(x));f.hidden=!(foot&&foot.length);
 $('pmModal').classList.toggle('wide',!!wide);$('pmModal').hidden=false;document.body.classList.add('pmlock');
 setTimeout(()=>{const t=$('pmModal').querySelector('[autofocus],input,button.primary');if(t)t.focus()},0);
}
function pmClose(v){$('pmModal').hidden=true;document.body.classList.remove('pmlock');galleryKeys=null;const r=pmResolve;pmResolve=null;if(r)r(v)}
function pmBtn(text,primary,fn){const b=document.createElement('button');b.type='button';b.textContent=text;if(primary)b.className='primary';b.onclick=fn;return b}
function pmConfirm(title,text,ok='OK'){return new Promise(res=>{if(pmResolve)pmResolve(null);pmResolve=res;const p=document.createElement('p');p.textContent=text;pmOpen(title,p,[pmBtn('Cancel',false,()=>pmClose(false)),pmBtn(ok,true,()=>pmClose(true))])})}
function pmPrompt(title,label,value=''){return new Promise(res=>{if(pmResolve)pmResolve(null);pmResolve=res;const w=document.createElement('div'),l=document.createElement('label'),i=document.createElement('input');l.textContent=label;l.htmlFor='pmInput';i.id='pmInput';i.value=value;i.autofocus=true;i.onkeydown=e=>{if(e.key==='Enter')pmClose(i.value.trim()||null)};w.append(l,i);pmOpen(title,w,[pmBtn('Cancel',false,()=>pmClose(null)),pmBtn('Save',true,()=>pmClose(i.value.trim()||null))])})}
$('pmClose').onclick=()=>pmClose(null);
$('pmModal').onclick=e=>{if(e.target===$('pmModal'))pmClose(null)};
document.addEventListener('keydown',e=>{if($('pmModal').hidden)return;if(e.key==='Escape'){pmClose(null);return}if(galleryKeys)galleryKeys(e)});

/* ---------- plan gallery: the publisher's renders, photos, elevations and floor plans, stored with the app ---------- */
// GALLERY_INDEX comes from gallerydata.js (built from gallery/index.json).
const KIND_NAMES={all:'All',ext:'Exterior',photo:'Build photos',int:'Interior',elev:'Elevations',plan:'Floor plans'};
let galleryKeys=null;
function galleryFor(id){return GALLERY_INDEX[String(id||'').toUpperCase()]||[]}
function galleryThumb(id){return galleryFor(id).length?'plans/'+encodeURIComponent(String(id).toUpperCase())+'/thumb.jpg':''}
function imgFallback(img,msg){img.onerror=()=>{const p=document.createElement('p');p.className='minor imgmiss';p.textContent=msg;img.replaceWith(p)}}
function openGallery(id,startKind){
 const h=allHomes().find(x=>x.id===id)||{id,name:id},items=galleryFor(id);
 const wrap=document.createElement('div');wrap.className='gallery';
 if(!items.length){
  wrap.innerHTML='<p>No publisher images are stored for '+escapeHTML(h.name||id)+'. Plans you add yourself show the Planmill drawing below.</p>'+((typeof layoutThumb==='function'&&layoutThumb(id))||'');
  pmOpen(h.id+' · '+(h.name||''),wrap,[pmBtn('Close',true,()=>pmClose(null))],true);return}
 const kinds=['all',...['ext','photo','int','elev','plan'].filter(k=>items.some(x=>x.kind===k))];
 let kind=startKind&&kinds.includes(startKind)?startKind:'all',list=items,idx=0;
 const chips=document.createElement('div');chips.className='chips';
 const stage=document.createElement('div');stage.className='stage';
 const cap=document.createElement('div');cap.className='cap';
 const strip=document.createElement('div');strip.className='strip';
 const prev=pmBtn('‹',false,()=>show(idx-1)),next=pmBtn('›',false,()=>show(idx+1));prev.className=next.className='navbtn';prev.setAttribute('aria-label','Previous image');next.setAttribute('aria-label','Next image');
 const credit=document.createElement('p');credit.className='minor';credit.textContent='Publisher images for plan '+h.id+' (Architectural Designs), saved inside Planmill on 12/10/2026 for your private reference. They stay in the app; nothing opens the website.';
 function setKind(k){kind=k;list=k==='all'?items:items.filter(x=>x.kind===k);chips.querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.dataset.k===k));strip.replaceChildren(...list.map((it,i)=>{const b=document.createElement('button');b.type='button';b.className='th';b.title=it.label;const im=document.createElement('img');im.loading='lazy';im.alt=it.label;im.src=it.f;imgFallback(im,it.label);b.append(im);b.onclick=()=>show(i);return b}));show(0)}
 function show(i){if(!list.length)return;idx=(i+list.length)%list.length;const it=list[idx];const im=document.createElement('img');im.src=it.f;im.alt=h.id+' '+it.label;im.className=it.kind==='plan'?'planimg':'';imgFallback(im,'This image is stored with the Claude-hosted Planmill. Open Planmill from claude.ai to see the publisher gallery.');stage.replaceChildren(prev,im,next);cap.textContent=it.label+' · '+(idx+1)+' of '+list.length;strip.querySelectorAll('.th').forEach((b,j)=>b.classList.toggle('on',j===idx));const on=strip.children[idx];if(on&&on.scrollIntoView)on.scrollIntoView({block:'nearest',inline:'nearest'})}
 kinds.forEach(k=>{const b=document.createElement('button');b.type='button';b.dataset.k=k;b.textContent=KIND_NAMES[k]+' ('+(k==='all'?items.length:items.filter(x=>x.kind===k).length)+')';b.onclick=()=>setKind(k);chips.append(b)});
 wrap.append(chips,stage,cap,strip,credit);
 const info=(h.w?dim(h.w)+' × '+dim(h.d)+' · ':'')+(h.sq?h.sq+' sq ft · ':'')+(h.beds?h.beds+' bd · ':'')+(h.stories?h.stories+' story':'');
 pmOpen(h.id+' · '+(h.name||'')+(info?' — '+info:''),wrap,[
  pmBtn('Use in project',false,()=>{pmClose(null);pjChoosePlan(h.id)}),
  pmBtn('Render plan',false,()=>{pmClose(null);renderHome(h,false)}),
  pmBtn('Add to lot',true,()=>{pmClose(null);renderHome(h,true)})],true);
 galleryKeys=e=>{if(e.key==='ArrowLeft'){e.preventDefault();show(idx-1)}if(e.key==='ArrowRight'){e.preventDefault();show(idx+1)}};
 setKind(kind);
}

/* ---------- saved-reference picker (homes and lots) ---------- */
function openRefPicker(tab='homes'){
 const wrap=document.createElement('div');wrap.className='refpick';
 const top=document.createElement('div');top.className='inline';
 const tabs=document.createElement('div');tabs.className='chips';
 const q=document.createElement('input');q.placeholder='Search by plan number, name, beds, address or zoning';q.setAttribute('aria-label','Search saved references');q.style.flex='1 1 260px';
 const grid=document.createElement('div');grid.className='cards homes';
 top.append(tabs,q);wrap.append(top,grid);
 const draw=()=>{
  tabs.querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.dataset.t===tab));
  const t=q.value.trim().toLowerCase();
  if(tab==='homes'){
   const homes=allHomes().filter(h=>!t||[h.id,h.name,h.note,h.beds+' bd',h.sq].join(' ').toLowerCase().includes(t));
   grid.innerHTML=homes.map(h=>{const f=fitOf(h.w,h.d),th=galleryThumb(h.id);return '<div class="homecard'+(s.project?.plan===h.id?' on':'')+'" data-id="'+escapeHTML(h.id)+'"><div class="bar"><span class="mono">'+escapeHTML(h.id)+'</span>'+tagHTML(f)+'</div>'+(th?'<img class="refthumb" loading="lazy" alt="" src="'+th+'">':'')+((typeof layoutThumb==='function'&&layoutThumb(h.id))||'')+'<b>'+escapeHTML(h.name)+'</b><span>'+dim(h.w)+' × '+dim(h.d)+' · '+escapeHTML(h.sq||'?')+' sq ft · '+escapeHTML(h.beds||'?')+' bd · '+(h.units>1?h.units+' units':'single family')+'</span><div class="inline"><button class="primary" data-act="choose">Use in project</button><button data-act="render">Render plan</button><button data-act="place">Add to lot</button>'+(galleryFor(h.id).length?'<button data-act="gallery">Drawings ('+galleryFor(h.id).length+')</button>':'')+'</div></div>'}).join('')||'<p class="minor">No saved homes match.</p>';
   grid.querySelectorAll('img.refthumb').forEach(im=>imgFallback(im,''));
  }else{
   const lots=s.lots.filter(l=>!t||[l.addr,l.zip,l.tag,l.z,l.note].join(' ').toLowerCase().includes(t));
   grid.innerHTML=lots.map(l=>'<div class="lotcard'+(s.lotMeta.lotId===l.id?' on':'')+'" data-id="'+escapeHTML(l.id)+'"><b>'+escapeHTML(l.addr)+'</b><span>'+escapeHTML([l.zip,l.size,l.z].filter(Boolean).join(' · '))+'</span><span class="minor">'+escapeHTML(l.note||'')+'</span><div class="inline"><button class="primary" data-act="lot">Use for project</button></div></div>').join('')||'<p class="minor">No saved lots match.</p>';
  }
 };
 [['homes','Saved homes ('+allHomes().length+')'],['lots','Saved lots ('+s.lots.length+')']].forEach(([k,n])=>{const b=document.createElement('button');b.type='button';b.dataset.t=k;b.textContent=n;b.onclick=()=>{tab=k;draw()};tabs.append(b)});
 q.oninput=draw;
 grid.onclick=e=>{const b=e.target.closest('button');if(!b)return;const card=b.closest('[data-id]');if(!card)return;const id=card.dataset.id;
  if(b.dataset.act==='lot'){const l=s.lots.find(x=>x.id===id);pmClose(null);if(l)pjUseLot(l);return}
  const h=allHomes().find(x=>x.id===id);if(!h)return;
  if(b.dataset.act==='gallery'){openGallery(h.id);return}
  pmClose(null);
  if(b.dataset.act==='choose')pjChoosePlan(h.id);else renderHome(h,b.dataset.act==='place')};
 pmOpen('Saved references',wrap,null,true);draw();
}

/* ---------- printing: the viewer refuses window.print, so hand over a printable file there ---------- */
function printDrawingSet(){
 const inClaude=typeof window.claude!=='undefined';
 if(!inClaude){try{window.print();return}catch{}}
 if(typeof buildBook==='function')try{buildBook()}catch{}
 const css=[...document.querySelectorAll('style')].map(x=>x.textContent).join('\n');
 const html='<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>'+escapeHTML(s.title)+' · drawing set</title><style>'+css+'\n#sheets,#book{display:block!important}</style></head><body><main><section id="sheets" class="card"><h1>'+escapeHTML(s.title)+'</h1><div id="book">'+$('book').innerHTML+'</div></section></main><script>window.onload=()=>setTimeout(()=>print(),300)<\/script></body></html>';
 download(s.title.replace(/[^\w .-]+/g,'')+' drawing set.html',html,'text/html');
 $('notice').textContent='Drawing set saved as an HTML file. Open it in your browser; it opens the print dialog so you can print or save a PDF.';
}
$('printTop').onclick=printDrawingSet;$('printSet').onclick=printDrawingSet;
$('pjRefs').onclick=()=>openRefPicker('homes');
document.addEventListener('click',e=>{const b=e.target.closest('[data-gallery]');if(b){e.preventDefault();openGallery(b.dataset.gallery)}});

/* ---------- projects ---------- */
const PJ_KEY='planmill-projects-v1',PJ_ACTIVE='planmill-active-project';
let projects=[],activeId=null,pjTimer=null,pjDb=null,pjDbNote='';
const LIB_KEYS=['lots','homes'];
function pjState(){const v={};for(const k in s)if(!LIB_KEYS.includes(k))v[k]=s[k];return v}
function pjProject(){if(!s.project||typeof s.project!=='object'||Array.isArray(s.project))s.project={plan:'',lotW:'',lotD:'',notes:'',details:''};if(!s.project.name&&s.title!==initial.title)s.project.name=s.title;return s.project}
// The project name is the workspace title: rendering a saved plan must not rename the project.
const _renderPJ=render;render=function(){if(s.project?.name&&s.title!==s.project.name)s.title=s.project.name;_renderPJ()};
$('titleField').addEventListener('input',e=>{if(e.target.value.trim())pjProject().name=e.target.value.trim()},true);
function pjLoadLocal(){try{const v=JSON.parse(localStorage.getItem(PJ_KEY)||'[]');projects=Array.isArray(v)?v.filter(p=>p&&p.id&&typeof p.state==='string'):[]}catch{projects=[]}try{activeId=localStorage.getItem(PJ_ACTIVE)}catch{}}
function pjSaveLocal(){try{localStorage.setItem(PJ_KEY,JSON.stringify(projects));if(activeId)localStorage.setItem(PJ_ACTIVE,activeId);return true}catch{$('pjStore').textContent='This browser is out of storage for projects. Use Save project to keep a file copy.';return false}}
function pjMeta(p){const v=JSON.parse(p.state);return v}
function pjFlush(){if(!activeId)return;const p=projects.find(x=>x.id===activeId);if(!p)return;const P=pjProject();p.state=JSON.stringify(pjState());p.name=P.name||s.title;p.addr=s.lotMeta?.address||'';p.plan=P.plan||'';p.updated=Date.now();pjSaveLocal();pjCloud(p)}
addEventListener('pagehide',()=>{clearTimeout(pjTimer);pjFlush()});document.addEventListener('visibilitychange',()=>{if(document.hidden){clearTimeout(pjTimer);pjFlush()}});
function pjAutosave(){clearTimeout(pjTimer);pjTimer=setTimeout(()=>{pjFlush();if(!$('projects').hidden)renderProjectList()},600)}
const _persistPJ=persist;persist=function(){_persistPJ();pjAutosave()};

const pjWriting={};
function pjCloud(p){if(!pjDb)return;if(p.state.length>900000){pjDbNote='Project “'+p.name+'” is too large for cloud sync (reference uploads). It is saved in this browser.';pjStoreNote();return}
 if(pjWriting[p.id]){pjWriting[p.id]='again';return}pjWriting[p.id]=true;
 pjDb.doc(p.id).set({kind:'project',id:p.id,name:p.name,addr:p.addr||'',plan:p.plan||'',created:p.created||p.updated,updated:p.updated,state:p.state}).then(()=>{pjDbNote='Saved to your Claude account.'}).catch(()=>{pjDbNote='Cloud save failed; saved in this browser.'}).finally(()=>{const again=pjWriting[p.id]==='again';pjWriting[p.id]=false;pjStoreNote();if(again){const q=projects.find(x=>x.id===p.id);if(q)pjCloud(q)}})}
function pjStoreNote(){const el=$('pjStore');if(el)el.textContent=(pjDb?'Projects save to your Claude account and this browser. ':'Projects save in this browser. ')+pjDbNote}

function blankState(title){const v={...structuredClone(initial),title:title||'New project',brief:'',lots:s.lots,homes:s.homes};v.project={plan:'',lotW:'',lotD:'',notes:'',details:'',name:v.title};return v}
function pjApply(v){s=v;lsState();pjProject();controls();render();_persistPJ();renderProjects()}
function pjOpen(id){
 if(id!==activeId)pjFlush();const p=projects.find(x=>x.id===id);if(!p)return;
 let v;try{v={...structuredClone(initial),...JSON.parse(p.state),lots:s.lots,homes:s.homes};check(v)}catch{v=blankState(p.name);$('notice').textContent='That project’s saved data could not be read, so it opened blank.'}
 activeId=id;pjSaveLocal();pjApply(v);
}
function pjCreate(name,state){const now=Date.now(),p={id:'p'+uid(),name,addr:'',plan:'',created:now,updated:now,state:JSON.stringify(state)};projects.unshift(p);return p}
async function pjNew(){const name=await pmPrompt('New project','Project name (address or nickname)','');if(!name)return;pjFlush();const v=blankState(name);v.lotMeta={address:'',zip:'',zoning:'',form:'N',source:''};v.chat=undefined;const p=pjCreate(name,{});activeId=p.id;s=v;lsState();pjProject();p.state=JSON.stringify(pjState());pjSaveLocal();pjCloud(p);pjApply(s);$('pjDetails').focus()}
async function pjRestartPlan(){if(!await pmConfirm('Restart plan','Remove the house plan from “'+s.title+'” and start the plan over? The lot, Louisville record, notes and chat stay.','Restart plan'))return;
 const keep={lot:s.lot,lotMeta:s.lotMeta,project:{...pjProject(),plan:''},chat:s.chat,yard:s.yard,refs:s.refs,title:s.title,bids:s.bids};
 const v={...structuredClone(initial),...Object.fromEntries(Object.entries(keep).filter(([,x])=>x!==undefined)),lots:s.lots,homes:s.homes};v.brief='';
 if(v.lot){v.lot={...v.lot};v.lot.x=Math.max(0,ft2(v.lot.left+(v.lot.w-v.lot.left-v.lot.right-v.w)/2));v.lot.y=v.lot.front}
 pjApply(v);say('bot','Plan restarted. The lot and your notes are still here. Choose a saved reference or describe the house you want.')}
async function pjClear(){if(!await pmConfirm('Clear project','Clear everything in “'+s.title+'”: lot, Louisville record, plan, notes and chat? Saved lots and saved homes are not touched.','Clear project'))return;
 const v=blankState(s.title);v.lotMeta={address:'',zip:'',zoning:'',form:'N',source:''};pjApply(v)}
async function pjDelete(id=activeId){const p=projects.find(x=>x.id===id);if(!p)return;if(!await pmConfirm('Delete project','Delete “'+p.name+'”? This cannot be undone.','Delete'))return;
 projects=projects.filter(x=>x!==p);if(pjDb)pjDb.doc(p.id).delete().catch(()=>{});
 if(id===activeId){activeId=null;if(projects.length)pjOpen(projects[0].id);else{const q=pjCreate('Untitled project',{});activeId=q.id;s=blankState(q.name);q.state=JSON.stringify(pjState());pjSaveLocal();pjApply(s)}}else{pjSaveLocal();renderProjects()}}
function pjDuplicate(){pjFlush();const p=projects.find(x=>x.id===activeId);if(!p)return;const v=JSON.parse(p.state);v.title='Copy of '+p.name;v.project={...(v.project||{}),name:v.title};const q=pjCreate(v.title,v);q.addr=p.addr;q.plan=p.plan;activeId=q.id;pjSaveLocal();pjCloud(q);pjOpen(q.id)}

/* lot and plan choices from the project form */
function pjChoosePlan(id){const h=allHomes().find(x=>x.id===id);if(!h)return;pjProject().plan=h.id;persist();renderProjects();$('notice').textContent='Plan '+h.id+' set for this project. Press Build it to draw it on the lot.';if($('projects').hidden)document.querySelector('[data-page=projects]').click()}
function pjUseLot(l){const P=pjProject();P.lotId=l.id;if(l.w&&l.d){P.lotW=l.w;P.lotD=l.d}s.lotMeta={...s.lotMeta,address:l.addr,zip:l.zip||'',zoning:l.z||'',form:l.f||'N',source:l.source||'',lotId:l.id,ask:l.ask||s.lotMeta.ask,sale:l.sale||s.lotMeta.sale,area:l.area};if(!s.title||/^(New project|Untitled project|Studio house)$/.test(s.title)){s.title=l.addr;pjProject().name=l.addr}persist();renderProjects();$('notice').textContent='Saved lot '+l.addr+' set for this project.';if($('projects').hidden)document.querySelector('[data-page=projects]').click()}

/* "Tell me about the project" → fields */
function parseDetails(text){
 const t=' '+text.replace(/\s+/g,' ')+' ',out={},found=[];
 const sfx='rd|road|st|street|ave|avenue|ln|lane|dr|drive|ct|court|blvd|boulevard|way|pl|place|pike|hwy|highway|cir|circle|ter|terrace|pkwy|parkway|trl|trail|run|loop|row|walk|sq|square';
 let m=t.match(new RegExp('\\b(\\d{2,6}\\s+(?:[NSEW]\\.?\\s+)?(?:[A-Za-z0-9.\'-]+\\s+){0,4}?(?:'+sfx+')\\b\\.?)','i'));
 if(m){out.address=m[1].replace(/\.$/,'').replace(/\b\w/g,c=>c.toUpperCase());found.push('address')}
 m=t.match(/\b(40[0-2]\d{2})\b/);if(m){out.zip=m[1];found.push('ZIP')}
 m=t.match(/(\d{2,4}(?:\.\d+)?)\s*(?:ft|feet|')?\s*(?:x|×|by)\s*(\d{2,4}(?:\.\d+)?)\s*(?:ft|feet|')?/i);
 if(m){out.lotW=+m[1];out.lotD=+m[2];found.push('lot size')}
 m=t.match(/([\d,]{3,7})\s*(?:sq\.?\s*ft|sf|square\s*feet)\s*(?:lot|parcel)/i)||t.match(/(?:lot|parcel)[^.]{0,20}?([\d,]{3,7})\s*(?:sq\.?\s*ft|sf|square\s*feet)/i);
 if(m){out.area=+m[1].replace(/,/g,'');found.push('lot area')}
 m=t.match(/(\d*\.\d+|\d+)\s*(?:ac|acre|acres)\b/i);if(m&&!out.area){out.area=Math.round(+m[1]*43560);found.push('lot area')}
 const zre=new RegExp('\\b('+ZONES.map(z=>z.replace(/[-]/g,'-?')).sort((a,b)=>b.length-a.length).join('|')+')\\b','i');m=t.match(zre);
 if(m){const raw=m[1].toUpperCase().replace(/^([A-Z]+)(\d)/,'$1-$2');out.zoning=ZONES.find(z=>z.toUpperCase()===raw)||ZONES.find(z=>z.replace(/-/g,'').toUpperCase()===raw.replace(/-/g,''))||raw;found.push('zoning')}
 if(/\b(traditional neighborhood|TN)\b/i.test(t)){out.form='TN';found.push('form district')}else if(/\bneighborhood form\b|\bform district N\b/i.test(t)){out.form='N';found.push('form district')}
 m=t.match(/(?:ask(?:ing)?|price|list(?:ed)?|buy(?:ing)? (?:it )?for|offer)\D{0,12}\$\s?([\d,.]+)\s*(k|m)?/i)||t.match(/\$\s?([\d,.]+)\s*(k|m)?\b/i);
 if(m){let v=+m[1].replace(/,/g,'');if(/k/i.test(m[2]||''))v*=1000;if(/m/i.test(m[2]||''))v*=1e6;out.ask='$'+Math.round(v).toLocaleString('en-US');found.push('asking price')}
 m=t.match(/(?:sell|sale|arv|resale)\D{0,12}\$\s?([\d,.]+)\s*(k|m)?/i);if(m){let v=+m[1].replace(/,/g,'');if(/k/i.test(m[2]||''))v*=1000;out.sale='$'+Math.round(v).toLocaleString('en-US');found.push('target sale')}
 const ids=allHomes().map(h=>h.id);let pid=ids.find(id=>new RegExp('\\b'+id+'\\b','i').test(t));
 if(!pid){m=t.match(/\bplan\s*#?\s*(\d{4,6})/i);if(m)pid=ids.find(id=>id.startsWith(m[1]))}
 if(pid){out.plan=pid;found.push('plan')}
 if(out.address){const key=out.address.toLowerCase().replace(/\b(no|number)\b/g,'').replace(/\s+/g,' ').split(' ').slice(0,2).join(' ');const lot=s.lots.find(l=>l.addr.toLowerCase().replace(/\b(no|number)\b/g,'').replace(/\s+/g,' ').startsWith(key));if(lot){out.lot=lot;found.push('matching saved lot')}}
 return {out,found};
}
function pjFill(){
 const text=$('pjDetails').value.trim(),P=pjProject();if(!text){$('pjFillMsg').textContent='Type or paste the lot and plan details first.';return}
 P.details=text;const {out,found}=parseDetails(text),m=s.lotMeta;
 if(out.lot){const l=out.lot;P.lotId=l.id;if(l.w&&l.d){P.lotW=l.w;P.lotD=l.d}m.zip=m.zip||l.zip||'';m.zoning=l.z||m.zoning;m.form=l.f||m.form;m.source=l.source||m.source;m.lotId=l.id;if(l.ask&&!out.ask)m.ask=l.ask}
 if(out.address){m.address=out.address;if(/^(New project|Untitled project|Studio house)$/.test(s.title)){s.title=out.address;P.name=out.address}}
 if(out.zip)m.zip=out.zip;if(out.zoning)m.zoning=out.zoning;if(out.form)m.form=out.form;if(out.ask)m.ask=out.ask;if(out.sale)m.sale=out.sale;
 if(out.lotW){P.lotW=out.lotW;P.lotD=out.lotD}else if(out.area&&!P.lotW){const g=guessDims(out.area);P.lotW=g[0];P.lotD=g[1];m.area=out.area}
 if(out.plan)P.plan=out.plan;
 const used=new Set();const rest=text.split(/[,;\n]+/).map(x=>x.trim()).filter(x=>x&&!(out.address&&x.toLowerCase().includes(out.address.toLowerCase().split(' ').slice(0,2).join(' ')))&&!/\b(\d{2,4}\s*(x|×|by)\s*\d{2,4}|\$|R-?\d|zon|ask|plan\s|\b40[0-2]\d{2}\b)/i.test(x)&&!(out.plan&&x.toUpperCase().includes(out.plan))&&!used.has(x));
 if(rest.length&&!P.notes)P.notes=rest.join('. ');
 persist();renderProjects();
 $('pjFillMsg').textContent=found.length?'Filled: '+found.join(', ')+'. Check the fields, then press Build it.':'I could not find an address, lot size, zoning or plan number in that text. Fill the fields by hand.';
}

/* Build it: lot → Louisville lookup (if needed) → plan → placement */
async function pjBuild(){
 const P=pjProject(),m=s.lotMeta,steps=[],log=t=>{steps.push(t);$('pjSteps').innerHTML=steps.map(x=>'<li>'+escapeHTML(x)+'</li>').join('')};
 $('pjSteps').innerHTML='';$('pjBuild').disabled=true;
 try{
  const p=presetFor(m.zoning,m.form)||LDC.N['R-4'];
  if(!(P.lotW>0&&P.lotD>0)&&m.address&&!m.parcel){log('Looking up '+m.address+' on LOJIC…');await lookup(m.address);if(s.lotMeta.estW){applyParcel();log('Parcel '+(s.lotMeta.parcel||'')+' loaded: zoning '+(s.lotMeta.zoning||'?')+', about '+s.lotMeta.estW+' × '+s.lotMeta.estD+' ft.')}else log('LOJIC did not return a parcel. Enter the lot width and depth by hand.')}
  else if(P.lotW>0&&P.lotD>0){
   if(m.parcel&&s.lot?.poly&&Math.abs(s.lot.w-P.lotW)<1&&Math.abs(s.lot.d-P.lotD)<1)log('Using the LOJIC parcel outline already loaded.');
   else if(applyLot(+P.lotW,+P.lotD,p[0],sidePair(p),p[2])){if(typeof setLotShape==='function'&&s.lot?.poly)delete s.lot.poly;log('Lot drawn '+P.lotW+' × '+P.lotD+' ft with '+(presetFor(m.zoning,m.form)?m.zoning:'R-4 placeholder')+' setbacks (front '+p[0]+', sides '+sidePair(p).join(' and ')+', rear '+p[2]+').')}
   else log('The setbacks leave no room on a '+P.lotW+' × '+P.lotD+' ft lot. Check the lot size or zoning.')}
  else log('No lot yet: add a lot size, pick a saved lot, or give an address and press Pull lot from LOJIC.');
  if(P.plan){const h=allHomes().find(x=>x.id===P.plan);if(h){renderHome(h,!!s.lot);if(s.lot&&typeof placeBest==='function'){const r=placeBest();if(r)log(r)}log('Plan '+h.id+' drawn from its real layout'+(s.lot?' and placed on the lot':'')+'. '+($('fit')?.textContent||''))}else log('Plan '+P.plan+' is not in your saved references.')}
  else log('No plan chosen. Press Choose from saved references.');
  changed();
  if(s.lot&&P.plan){document.querySelector('[data-page=site]').click();$('notice').textContent='Built: '+steps.join(' ')}
 }catch(e){log('Stopped: '+(e?.message||e))}
 $('pjBuild').disabled=false;
}

/* render */
function renderProjectList(){
 const t=($('pjSearch').value||'').trim().toLowerCase();
 const list=projects.filter(p=>!t||[p.name,p.addr,p.plan].join(' ').toLowerCase().includes(t));
 $('pjList').innerHTML=list.map(p=>'<div class="pjrow"><button type="button" class="pjitem'+(p.id===activeId?' on':'')+'" data-id="'+escapeHTML(p.id)+'"><b>'+escapeHTML(p.name)+'</b><span>'+escapeHTML([p.addr&&p.addr!==p.name?p.addr:'',p.plan].filter(Boolean).join(' · ')||'No lot or plan yet')+'</span><span class="minor">Saved '+new Date(p.updated).toLocaleString('en-US',{month:'numeric',day:'numeric',hour:'numeric',minute:'2-digit'})+'</span></button><button type="button" class="pjdel" data-del="'+escapeHTML(p.id)+'" aria-label="Delete '+escapeHTML(p.name)+'" title="Delete project"><svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14M10 11v6M14 11v6"/></svg></button></div>').join('')||'<p class="minor">No projects match.</p>';
}
function renderProjects(){
 const P=pjProject(),m=s.lotMeta||{};renderProjectList();pjStoreNote();
 $('pjTitle').textContent=s.title;
 const set=(id,v)=>{const el=$(id);if(el&&document.activeElement!==el)el.value=v??''};
 set('pjName',s.title);set('pjAddress',m.address);set('pjZip',m.zip);set('pjZoning',ZONES.includes(m.zoning)?m.zoning:'');set('pjForm',['N','TN'].includes(m.form)?m.form:'N');set('pjW',P.lotW);set('pjD',P.lotD);set('pjAsk',m.ask);set('pjSale',m.sale);set('pjNotes',P.notes);set('pjDetails',P.details);
 $('pjLot').innerHTML='<option value="">— none —</option>'+s.lots.map(l=>'<option value="'+escapeHTML(l.id)+'">'+escapeHTML(l.addr+(l.size?' · '+l.size:''))+'</option>').join('');$('pjLot').value=s.lots.some(l=>l.id===(P.lotId||m.lotId))?(P.lotId||m.lotId):'';
 const h=allHomes().find(x=>x.id===P.plan),th=h&&galleryThumb(h.id);
 $('pjPlan').innerHTML=h?(th?'<img alt="" src="'+th+'">':'')+'<div><b>'+escapeHTML(h.id)+' · '+escapeHTML(h.name)+'</b><span class="minor">'+dim(h.w)+' × '+dim(h.d)+' · '+escapeHTML(h.sq||'?')+' sq ft · '+escapeHTML(h.beds||'?')+' bd · '+tagHTML(fitOf(h.w,h.d))+'</span></div>':'<span class="minor">No plan chosen yet.</span>';
 $('pjPlan').querySelectorAll('img').forEach(im=>imgFallback(im,''));
 $('pjGallery').hidden=!(h&&galleryFor(h.id).length);$('pjGallery').textContent=h?'Drawings ('+galleryFor(h.id).length+')':'Drawings';
 const rec=m.parcel?'Parcel '+m.parcel+' · '+(m.zoning||'?')+' · '+formName(m.form)+(m.area?' · '+fmt(m.area)+' sq ft':''):(m.lotId?'Saved lot · '+(m.source||''):'No Louisville record loaded.');
 $('pjRecord').textContent=rec;
}
const pjFields={pjName:v=>{s.title=v||'Untitled project';pjProject().name=s.title;$('titleField').value=s.title;$('heading').textContent=s.title;document.title=s.title+' · Planmill';$('pjTitle').textContent=s.title},pjAddress:v=>{s.lotMeta.address=v},pjZip:v=>{s.lotMeta.zip=v},pjZoning:v=>{s.lotMeta.zoning=v},pjForm:v=>{s.lotMeta.form=v},pjW:v=>{pjProject().lotW=v===''?'':+v},pjD:v=>{pjProject().lotD=v===''?'':+v},pjAsk:v=>{s.lotMeta.ask=v},pjSale:v=>{s.lotMeta.sale=v},pjNotes:v=>{pjProject().notes=v},pjDetails:v=>{pjProject().details=v}};
for(const [id,fn] of Object.entries(pjFields))$(id).addEventListener('input',e=>{fn(e.target.value.trim?e.target.value:e.target.value);persist()});
$('pjZoning').innerHTML='<option value="">— unknown —</option>'+ZONES.map(z=>'<option>'+escapeHTML(z)+'</option>').join('');
$('pjLot').onchange=e=>{const l=s.lots.find(x=>x.id===e.target.value);if(l)pjUseLot(l);else{pjProject().lotId='';persist()}};
$('pjList').onclick=e=>{const d=e.target.closest('.pjdel');if(d){pjDelete(d.dataset.del);return}const b=e.target.closest('.pjitem');if(b)pjOpen(b.dataset.id)};
$('pjSearch').oninput=renderProjectList;
$('pjNew').onclick=pjNew;$('pjDup').onclick=pjDuplicate;$('pjRestart').onclick=pjRestartPlan;$('pjClear').onclick=pjClear;$('pjDelete').onclick=()=>pjDelete();
$('pjFill').onclick=pjFill;$('pjBuild').onclick=pjBuild;
$('pjChoose').onclick=()=>openRefPicker('homes');$('pjChooseLot').onclick=()=>openRefPicker('lots');
$('pjGallery').onclick=()=>{const p=pjProject().plan;if(p)openGallery(p)};
$('pjLojic').onclick=async()=>{const a=s.lotMeta.address;if(!a){$('pjFillMsg').textContent='Add the address first.';return}$('pjLojic').disabled=true;try{await lookup(a);if(s.lotMeta.estW){applyParcel();pjProject().lotW=s.lotMeta.estW;pjProject().lotD=s.lotMeta.estD;persist()}}finally{$('pjLojic').disabled=false;renderProjects()}};
$('pjToPlan').onclick=()=>document.querySelector('[data-page=drawing]').click();
$('pjToSite').onclick=()=>document.querySelector('[data-page=site]').click();
$('pjToChat').onclick=()=>document.querySelector('[data-page=lot]').click();
document.querySelector('[data-page=projects]').addEventListener('click',renderProjects);

/* replace blocked dialogs elsewhere in the app */
$('lsLots').onclick=async e=>{const b=e.target.closest('button');if(!b)return;const card=b.closest('.lotcard'),l=s.lots.find(x=>x.id===card.dataset.id);if(!l)return;if(b.dataset.act==='del'){if(!await pmConfirm('Remove saved lot','Remove '+l.addr+' from Saved lots?','Remove'))return;s.lots=s.lots.filter(x=>x!==l);changed();return}if(b.dataset.act==='project'){pjUseLot(l);return}loadSavedLot(l)};
$('lsHomes').onclick=async e=>{const b=e.target.closest('button');if(!b)return;const card=b.closest('.homecard'),h=allHomes().find(x=>x.id===card.dataset.id);if(!h)return;
 if(b.dataset.act==='delhome'){if(!await pmConfirm('Remove saved home','Remove '+h.name+' from your saved homes?','Remove'))return;s.homes=s.homes.filter(x=>x.id!==h.id);changed();return}
 if(b.dataset.act==='gallery'){openGallery(h.id);return}
 if(b.dataset.act==='project'){pjChoosePlan(h.id);return}
 if(b.dataset.act==='use')useHome(h,false);else renderHome(h,b.dataset.act==='place')};

/* start-up: load projects, adopt the current work as the first project, then sync with the Claude account */
pjLoadLocal();pjProject();
if(!projects.length){const p=pjCreate(s.title||'My first project',{});activeId=p.id;p.state=JSON.stringify(pjState());p.addr=s.lotMeta?.address||'';pjSaveLocal()}
else if(!projects.some(p=>p.id===activeId)){activeId=projects[0].id;pjSaveLocal()}
else pjFlush(); // the autosaved workspace is the newest copy of the active project
renderProjects();
// reopen the tab you were last on (Projects the first time)
document.querySelectorAll('nav.tabs [data-page]').forEach(b=>b.addEventListener('click',()=>{try{localStorage.setItem('planmill-tab',b.dataset.page)}catch{}}));
try{const last=localStorage.getItem('planmill-tab');const b=last&&document.querySelector('nav.tabs [data-page="'+last+'"]');if(b&&last!=='projects')b.click()}catch{}
if(typeof window.claude!=='undefined'&&window.claude.use)(async()=>{
 try{
  const [db,user]=await Promise.all([claude.use('db'),claude.use('user')]);if(!db||!user)return;
  const id=await user.id();if(!id)return;const col=db.collection('data/users/'+id);
  let timer;const snap=await Promise.race([col.get(),new Promise((_,r)=>{timer=setTimeout(()=>r(Error('timeout')),10000)})]);clearTimeout(timer);
  pjDb=col;let changedActive=false;
  for(const d of snap.docs){const v=d.data();if(!v||v.kind!=='project'||typeof v.state!=='string')continue;const local=projects.find(x=>x.id===v.id);
   if(!local)projects.push({id:v.id,name:v.name,addr:v.addr,plan:v.plan,created:v.created,updated:v.updated,state:v.state});
   else if(v.updated>local.updated){Object.assign(local,{name:v.name,addr:v.addr,plan:v.plan,updated:v.updated,state:v.state});if(v.id===activeId)changedActive=true}}
  if(!snap.metadata?.fromCache){const remote=new Set(snap.docs.map(d=>d.id));projects.filter(p=>!remote.has(p.id)).forEach(pjCloud)}
  projects.sort((a,b)=>b.updated-a.updated);pjSaveLocal();
  if(changedActive)pjOpen(activeId);else renderProjects();
 }catch{pjDbNote='Cloud sync unavailable right now; projects are saved in this browser.';pjStoreNote()}
})();

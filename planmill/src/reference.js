// Reference views do not mount WebGL, generate images or read measurements from pixels.
const pageButton=name=>document.querySelector('nav.tabs [data-page="'+name+'"]');
const activePlan=()=>s.project?.plan||s.layout?.id||'';
function readyPlan(v=s){
 const id=v.project?.plan;
 return currentFootprintFor(v)&&(!id||v.layout?.id===id||!v.layout&&v.lotMeta?.home?.startsWith(id+' · '))
}
function unchangedReference(v){
 const L=v.layout,raw=L&&getLayoutRaw(L.id);
 if(!raw||!galleryFor(L.id).length||!readyPlan(v))return false;
 const source=expandLayout(raw),odd=L.rot%2;
 return v.w===(odd?source.D:source.W)&&v.d===(odd?source.W:source.D)&&
  JSON.stringify(L.floors)===JSON.stringify(source.floors)&&!edits({...v,layout:{...L,floor:0}}).length
}
function referencePhoto(id,kind,label,preview=false){
 const it=galleryFor(id).find(x=>x.kind===kind);
 if(!it)return;
 const button=pmBtn('',false,()=>openGallery(id,kind,preview));button.className='refPhoto';
 const im=new Image();im.alt=id+' · '+it.label;im.src=it.f;im.loading='lazy';
 im.onerror=()=>{button.classList.add('refMissing');im.replaceWith(studioEl('small','','Image unavailable. Restore your local gallery.'))};
 button.append(im,studioEl('span','',label));return button
}
function originalPanel(){
 const id=activePlan(),home=allHomes().find(x=>x.id===id),root=$('refOriginal');
 const m=s.lotMeta,l=s.lot;
 $('refAddress').textContent=[m.address||s.title,l&&l.w+' × '+l.d+' ft lot',m.mapped&&'Map estimate',m.zoning].filter(Boolean).join('  ·  ');
 $('refTitle').textContent=home?'Plan '+id+(home.units===2?' · Duplex':home.units>2?' · '+home.units+' units':''):readyPlan()?'Custom plan':l?'Choose a home for this lot':'Start with a saved lot or home';
 $('matchHere').textContent=l?'Find plans that fit':'Match saved lots';
 const key=JSON.stringify([activeId,id,readyPlan(),s.lot?.w,s.lot?.d,s.project?.locked,home?.w,home?.d,s.w,s.d,unchangedReference(s)]);
 if(root.dataset.key===key)return;
 root.replaceChildren();root.dataset.key=key;
 if(!home)return;
 const images=studioEl('div','refImages');
 for(const [kind,label] of [['ext','Exterior'],['plan','Original floor plan'],['elev','Elevations'],['int','Interiors']]){
  const b=referencePhoto(id,kind,label,true);if(b)images.append(b)
 }
 if(images.childElementCount)root.append(images);
 const meta=studioEl('div','refMeta');
 const info=studioEl('div');
 info.append(studioEl('strong','',home.name),studioEl('div','minor','Published footprint '+dim(home.w)+' × '+dim(home.d)+(home.sq?' · '+home.sq+' ft²':'')+(home.beds?' · '+home.beds+' bedrooms':'')));
 const selected=readyPlan();
 if(!selected)info.append(studioEl('p','refWarn','Selection pending. Load this home to replace the drawing.'));
 else if(!unchangedReference(s))info.append(studioEl('p','refWarn',images.childElementCount?'Edited design. The publisher images show the original.':'Custom design. Check dimensions against your drawings.'));
 if(selected&&s.layout&&s.lot&&!s.project?.locked)meta.append(pmBtn('Fit including porches',false,()=>{const ok=fitReference(s);if(ok){saveLotInputs();changed()}else $('fit').textContent='No placement clears all mapped setbacks in this orientation. Try another plan or Special render.'}));
 if(!selected)meta.append(pmBtn('Load selected home',true,()=>placeReference(id)));
 meta.prepend(info);root.append(meta)
}
// Place the original sheet in the trace envelope as a visual guide only.
// The independent wall and porch geometry remains the basis of all site checks.
let refLayer=true;
function paintReference(){
 const svg=$('siteSvg'),l=s.lot,button=$('siteLayer'),note=$('layerNote');
 $('siteEmpty').hidden=!!l;svg.style.display=l?'':'none';
 $('lotLock').hidden=!l;$('siteMode').hidden=!l&&!readyPlan();
 $('siteZoom').hidden=!l||!readyPlan();$('sampleLot').hidden=!!l;
 button.hidden=true;note.hidden=true;
 if(!l){$('rise').value='';return}if(site3)return;
 if(!readyPlan()){$('fit').textContent='Lot only. Choose a saved home to check the footprint.';return}
 const L=s.layout,im=L&&galleryFor(L.id).find(i=>i.kind==='plan');
 if(!im||!unchangedReference(s))return;
 button.hidden=false;button.textContent=refLayer?'Show trace':'Show original';button.setAttribute('aria-pressed',refLayer);
 if(!refLayer)return;
 const source=expandLayout(getLayoutRaw(L.id)),rects=source.floors[0].rooms.flatMap(r=>r.rects);
 const x=Math.min(...rects.map(r=>r[0])),y=Math.min(...rects.map(r=>r[1]));
 const w=Math.max(...rects.map(r=>r[0]+r[2]))-x,h=Math.max(...rects.map(r=>r[1]+r[3]))-y;
 const {pt}=layoutXf(s),k=yardScale(),[u,v]=pt(0,0),[a,b]=pt(1,0),[c,d]=pt(0,1);
 const pic=document.createElementNS('http://www.w3.org/2000/svg','image');
 const sideways=L.id==='67838MG';
 const transform='matrix('+[k*(a-u),k*(b-v),k*(c-u),k*(d-v),75+(l.x+u)*k,327-(l.y+s.d-v)*k].join(' ')+')'+(sideways?' translate('+x+' '+(y+h)+') rotate(-90)':'');
 for(const [name,val] of Object.entries({x:sideways?0:x,y:sideways?0:y,width:sideways?h:w,height:sideways?w:h,transform,href:im.f,preserveAspectRatio:'xMidYMid meet','pointer-events':'none','aria-label':L.id+' original floor plan guide'}))pic.setAttribute(name,val);
 const trace=svg.querySelector('.refTrace');
 // Keep the measured geometry visible until the publisher sheet is available.
 pic.addEventListener('load',()=>{if(pic.isConnected&&trace)trace.style.display='none'});
 pic.addEventListener('error',()=>{if(!pic.isConnected)return;if(trace)trace.style.display='';pic.remove();button.hidden=true;note.textContent='Source image unavailable. Showing the saved trace.'});
 svg.append(pic);note.hidden=false;
 note.textContent='Original sheet aligned with the home. Image margins are approximate. Use Show trace to check walls and setbacks.'
}
$('siteLayer').onclick=()=>{refLayer=!refLayer;drawSite()};
const drawReferenceBase=drawSite;
drawSite=function(){drawReferenceBase();paintReference()};

// Prefer a position that clears all traced walls and projections. Never resize a plan.
function fitReference(v){
 if(!v.lot||v.project.locked)return false;
 const l=v.lot,M=lotMask(l),parts=piecesFor(v);
 const all=parts.cond.concat(clearancePorches(v,parts.porch));
 const left=Math.min(...all.map(r=>r[0])),front=Math.min(...all.map(r=>r[1]));
 const right=Math.max(...all.map(r=>r[0]+r[2])),rear=Math.max(...all.map(r=>r[1]+r[3]));
 const x0=Math.max(0,-left),x1=l.w-right;
 for(let y=Math.max(0,-front);y<=l.d-rear+1e-6;y+=M.r){
  const xs=[];
  for(let x=x0;x<=x1+1e-6;x+=M.r){
   if(all.every(([a,b,w,d])=>rectFree(M,x+a,y+b,w,d)))xs.push(x)
  }
  if(xs.length){l.x=ft2(xs[Math.floor(xs.length/2)]);l.y=ft2(y);return true}
 }
 return false
}
async function placeReference(id,turn=false){
 const h=allHomes().find(x=>x.id===id),owner=activeId;
 if(!h)return false;
 if(!getLayoutRaw(id)){
  $('notice').textContent='No saved room layout for '+id+'. Use Special render for a custom study.';pageButton('render').click();
  $('customSpace').textContent='No traced floor plan for '+id+'. Use the custom studio to study its footprint.';return false
 }
 const reuse=s.layout?.id===id;
 if(!reuse&&(s.layout||s.project.drawn)&&!await pmConfirm('Switch design','Replace your current drawing with '+id+'? The lot and budget stay with this project.','Use '+id))return false;
 if(owner!==activeId)return false;
 const v=reuse?s:alternative(s,id);
 v.project.plan=id;v.project.custom=false;
 if(turn&&!reuse){v.layout.rot=1;[v.w,v.d]=[v.d,v.w]}
 if(v.lot&&!v.project.locked)fitReference(v);
 check(v);s=v;refLayer=true;siteZoom=null;firstPoint=null;floorUndo=null;
 controls();changed();pjFlush();renderProjects();showSitePlan();
 const msg='Plan '+id+' · '+(s.lot?(houseFits()&&!porchNote()?'Walls and traced porches clear the mapped setbacks. Verify access and roof projections.':'Placement conflict. Choose another saved plan or review a custom study.'):'Choose a lot to check placement.');
 $('notice').textContent=msg;say('bot',msg);return true
}
function specialInfo(){
 const id=activePlan(),root=$('rdSource'),l=s.lot;root.replaceChildren();
 const photo=id&&referencePhoto(id,'ext','Original · '+id,true);
 if(photo)root.append(photo);
 const links=studioEl('div','publisherLinks');
 publisherLinks(links,id);publisherLinks($('estimateLinks'),id);
 if(links.childElementCount)root.append(links);
 if(visualNotes[id])root.append(studioEl('p','minor','Check the original · '+visualNotes[id]));
 const rect=l&&lotMask(l).rects[0];
 $('customSpace').textContent=l?('Lot '+l.w+' × '+l.d+' ft. '+(rect?'Largest clear rectangle on the setback grid is about '+rect.map(ft2).join(' × ')+' ft. Choose dimensions for your design.':'No clear rectangle. Verify setbacks.')):'Choose a lot to check clearances, or study a design on its own.';
 $('rdLock').hidden=!l;
}
function emptyState(){
 const ready=readyPlan(),custom=s.project.custom&&!s.layout;
 const empty=!ready&&!activePlan();
 $('drawing').querySelector('.planrow').hidden=empty&&!custom;
 $('noDrawing').hidden=!empty||custom;
 $('drawing').querySelector('.sheet').classList.toggle('emptySheet',empty);
 $('drawing').querySelector('.planrow').classList.toggle('customBlank',empty&&custom);
 if(empty){
  $('plan').replaceChildren();$('model').replaceChildren();$('metrics').replaceChildren();
  if(!custom){$('width').value='';$('depth').value='';$('brief').value='';$('rooms').replaceChildren()}
  if(s.title==='Untitled project'||s.title===initial.title){$('pjName').value='';$('titleField').value=''}
 }
 for(const id of ['cad','printTop','printSet','siteCad'])$(id).disabled=!ready;
 for(const id of ['estimate','quotes','sheets']){
  const pane=$(id);pane.classList.toggle('awaitPlan',!ready&&!usingTrace());
  if(!pane.querySelector('.refAwait')){
   const n=studioEl('div','refAwait');n.append(studioEl('h3','','Choose a design first'),pmBtn('Plan on lot',false,showSitePlan));pane.append(n)
  }
 }
 if(!ready&&!usingTrace())for(const id of ['bom','bids','book','basis','scope'])$(id).replaceChildren();
 if(ready&&holdTakeoff(s)&&!usingTrace()){
  $('bom').replaceChildren();
  $('basis').textContent='Supplier counts pending. The selected reference is an approximate trace. Attach dimensioned, revision-matched sheets for an independent takeoff.';
  $('bids').querySelectorAll('td').forEach(td=>{if(!td.querySelector('input')&&/pieces|stud|plate/i.test(td.textContent))td.title='Independent counts required.'})
 }
 originalPanel();applyLock();specialInfo()
}
const originalRender=render;
render=function(){originalRender();emptyState()};
const referenceApply=pjApply;
pjApply=function(v){
 siteZoom=null;site3=false;refLayer=true;floorUndo=null;
 $('pen').value='Select';$('yardTool').value='Place house';$('polyInput').value='';$('lotError').textContent='';
 $('lsSq').value='';$('drawAsk').value='';$('pjDetails').style.height='';
 referenceApply(v);renderDeal();emptyState();
 if(!$('render').hidden)renderRenderTab()
};
function resetWorkspace(){
 chatCtl?.abort();chatCtl=null;window.resetProjectChat?.();
 clearTimeout(pjTimer);lookupGeneration++;
 for(const id of ['pjSearch','lsSearch','pjName','pjNotes','pjDetails','pjAddress','pjZip','pjW','pjD','pjAsk','pjSale','titleField','brief','lsAddress','drawAsk','lsSq','polyInput','dlNewScope','dlNewEst','look','yardW','yardD','rise','flOwner']){
  if($(id))$(id).value=''
 }
 for(const id of ['pjSteps','notice','err','lsStatus','pjFillMsg','polyMsg','lotError','lsHomeErr','drawReply','rdGallery','pcResults','editHint','feedback'])if($(id))$(id).replaceChildren();
 homeFilter='';fitOnly=false;$('lsFitOnly').setAttribute('aria-pressed','false');$('lsAddHome').reset();
 $('pjFill').disabled=false;$('pjBuild').disabled=false;$('pjLojic').disabled=false;
 const v=blankState('Untitled project');v.lotMeta={address:'',zip:'',zoning:'',form:'',source:''};v.chat=[];
 pjApply(v);pjFlush();renderProjects();emptyState();$('pjDetails').focus()
}
function customStart(){
 if(readyPlan()||activePlan()){
  pjRestartPlan().then(()=>{if(!activePlan()&&!readyPlan())customStart()});return
 }
 s.project.custom=true;pageButton('drawing').click();emptyState();
 for(const id of ['width','depth','brief'])$(id).value='';
 $('rooms').replaceChildren();$('brief').focus();$('generatorBrief').scrollIntoView({block:'center'})
}
$('customBrief').onclick=customStart;
$('specialHere').onclick=()=>pageButton('render').click();
$('rdCottage').onclick=()=>{
 const d=studioDialog('stMedia','Original Cottage Duplex · 2303 W Chestnut'),frame=studioEl('iframe');
 frame.title='Cottage Duplex';frame.src='cottage/index.html';d.append(frame)
};
$('chooseFloor').onclick=$('browseHere').onclick=()=>openRefPicker('homes');
$('resetHere').onclick=pjClear;
$('searchSite').onclick=()=>pageButton('findlots').click();
$('savedSite').onclick=()=>openRefPicker('lots');
pageButton('drawing').addEventListener('click',emptyState);
pageButton('render').addEventListener('click',specialInfo);
const originalProjects=renderProjects;
renderProjects=function(){originalProjects();if(s.title==='Untitled project'||s.title===initial.title)$('pjName').value=''};
const chatPanel=document.querySelector('.projectChat'),chatAnchor=document.createComment('Project assistant');
chatPanel.before(chatAnchor);
function dockChat(open){
 const away=$('projects').hidden;
 $('chatDock').hidden=!away;$('chatDock').setAttribute('aria-expanded',String(open&&away));
 $('chatDock').textContent=open&&away?'Close chat':'Project chat';
 chatPanel.classList.toggle('chatFloating',open&&away);
 if(open&&away)document.body.append(chatPanel);else chatAnchor.after(chatPanel);
 if(open){renderChat();$('pjDetails').focus()}
}
$('chatDock').onclick=()=>dockChat(!chatPanel.classList.contains('chatFloating'));
document.querySelectorAll('nav.tabs [data-page]').forEach(btn=>btn.addEventListener('click',()=>dockChat(false)));
$('matchHere').onclick=()=>{dockChat(true);document.querySelectorAll('.pcQuick button')[s.lot?1:0].click()};
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&chatPanel.classList.contains('chatFloating'))dockChat(false)});
dockChat(false);drawSite();emptyState()

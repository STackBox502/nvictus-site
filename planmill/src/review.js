// Image registration is in display pixels only, with no path to quantities.
function compareElevations(engine,v,cfg,pid,changed){
 const key=planKey(v),dlg=studioDialog('stProof','Elevation review · '+(key||v.title));
 const body=studioEl('div','proofBody');dlg.append(body);
 body.innerHTML='<div class="proofNav"></div><div class="proofPair"><figure><figcaption>Current model</figcaption><div><img alt="Model elevation"></div></figure><figure><figcaption>Source drawing or photograph</figcaption><div><img alt="Selected reference"></div></figure></div><div class="proofControls"><select aria-label="Reference drawing"></select><button class="proofOverlay">Overlay</button><input type="range" min="0" max="100" value="50" aria-label="Drawing opacity" hidden></div><div class="stFine proofInfo"></div><label>Differences or drawing revision<input maxlength="350" placeholder="Check ridges, roof steps, porch, windows and doors"></label><div class="proofActions"></div><div class="proofStatus" role="status"></div>';
 const q=x=>body.querySelector(x),pair=q('.proofPair'),model=q('img'),ref=q('figure:last-child img'),picker=q('select'),opacity=q('[type=range]'),note=q('label input');
 const items=galleryFor(key).map(r=>({src:r.f,label:r.label}));
 for(const r of v.refs||[])if(r.img)items.push({src:r.img,label:r.name||'Project reference'});
 const anchor={Front:[2,598,535,28/484],Rear:[3,598,536,28/488],Left:[4,544,536,47/800],Right:[5,657,536,43/739]};
 let side='Front',over=false,shot,seq=0,loaded=false;
 const buttons={},rev=studyRevision(v,cfg);
 const refresh=()=>{for(const [name,b] of Object.entries(buttons)){
   const c=cfg.checks?.[name];
   b.setAttribute('aria-pressed',side===name);
   b.textContent=name+(c?.rev===rev?(c.status==='Mismatch'?' !':' ✓'):c?' •':'')
 }};
 const fill=()=>{
   picker.replaceChildren(...items.map((r,i)=>new Option(r.label,String(i))));
   if(!items.length)picker.add(new Option('Add a photo in My files',''))
 };
 function mix(){
   const src=items[+picker.value], [n,x,y,ratio]=anchor[side];
   const align=ranchPlan(v)&&src?.src==='plans/680677VR/0'+n+'.jpg';
   q('.proofOverlay').hidden=!align;
   over=over&&align;pair.classList.toggle('over',over);
   opacity.hidden=!over;q('.proofOverlay').textContent=over?'Side by side':'Overlay';
   const scale=shot.unit*ratio;
   ref.style.cssText=align?'width:'+100*scale+'%;height:auto;left:'+((600-x*scale)/12)+'%;top:'+((300+8.64*shot.unit-y*scale)/6)+'%;':'';
   ref.style.opacity=over?+opacity.value/100:1;
   q('.proofInfo').textContent=(align?'Aligned by wall edges and baseline. ':'Compare proportions by eye. ')+'Visual review only. Confirm roof pitch, height and projections on dimensioned sheets.'
 }
 async function select(){
   const n=++seq,item=items[+picker.value],c=cfg.checks?.[side];
   loaded=false;ref.hidden=!item;note.value=c?.note||'';mix();
   const status=q('.proofStatus');status.textContent='';if(!item){status.textContent='Use My files to add a photo or elevation.';return}
   ref.src=item.src;
   try{
     await Promise.all([ref.decode(),model.decode()]);
     if(n!==seq)return;
     loaded=true;
     status.textContent=c?(c.rev!==rev||c.id!==studyHash(item.src)?'Design or reference changed. Recheck this side.':c.status+' · '+c.label):'Unchecked'
   }catch{if(n===seq)status.textContent='Reference or model unavailable. Review blocked.'}
 }
 function view(name){
   side=name;refresh();shot=engine.elevation(name);model.src=shot.src;
   const id=cfg.checks?.[side]?.id;
   let i=id?items.findIndex(r=>studyHash(r.src)===id):-1;
   if(i<0)i=items.findIndex(r=>r.label?.toLowerCase().includes(name.toLowerCase())&&/elev/i.test(r.label));
   picker.selectedIndex=Math.max(i,0);select()
 }
 for(const name of Object.keys(anchor)){
   const b=pmBtn(name,false,()=>view(name));buttons[name]=b;q('.proofNav').append(b)
 }
 function mark(status){
   const item=items[+picker.value];if(!loaded||!item)return;
   if(status==='Mismatch'&&!note.value.trim()){q('.proofStatus').textContent='Describe the difference first.';note.focus();return}
   cfg.checks??={};cfg.checks[side]={rev,status,id:studyHash(item.src),note:note.value.trim(),label:item.label};
   refresh();q('.proofStatus').textContent=status+' · Use Save design to project to keep this review.'
 }
 picker.onchange=select;opacity.oninput=mix;q('.proofOverlay').onclick=()=>{over=!over;mix()};
 q('.proofActions').append(pmBtn('Flag mismatch',false,()=>mark('Mismatch')),pmBtn('Visually reviewed',true,()=>mark('Visually reviewed')));
 dlg.addEventListener('close',changed,{once:true});
 fill();view('Front');
 libraryAPI('list',{folders:folderKeys(pid,key)}).then(files=>{
   if(!dlg.open)return;
   const prev=items.length;
   for(const f of files)if(/\.(jpeg|jpg|png|webp|gif)$/i.test(f)){
     items.push({src:filePath(f),label:f.split('/').pop()});picker.add(new Option(items.at(-1).label,String(items.length-1)))
   }
   if(!prev&&items.length){fill();view(side)}
 }).catch(()=>{})
}

function exportConcept(engine,v,cfg,a){
 const title=(planKey(v)||'Study')+' · '+(v.lotMeta.address||v.title);
 const warning='CONCEPT ONLY · Do not scale or use for takeoff · '+bidRevision({...v,presentation:cfg});
 const data=engine.capture();
 if(engine.soft){
   const doc=new DOMParser().parseFromString(data,'image/svg+xml'),svg=doc.documentElement,t=document.createElementNS(svg.namespaceURI,'text');
   t.setAttribute('x',svg.viewBox.baseVal.x+8);t.setAttribute('y',svg.viewBox.baseVal.y+19);t.setAttribute('font-size',11);t.textContent=warning;svg.append(t);
   download(a.download,new XMLSerializer().serializeToString(doc),'image/svg+xml');return
 }
 const img=new Image();img.onload=()=>{
   const canvas=document.createElement('canvas'),w=canvas.width=Math.max(620,img.width),h=canvas.height=Math.round(w*img.height/img.width)+82,c=canvas.getContext('2d');
   c.fillStyle='#f4f5ef';c.fillRect(0,0,w,h);c.drawImage(img,0,0,w,h-82);c.fillStyle='#14382f';c.fillRect(0,h-82,w,82);
   c.fillStyle='white';c.font='bold 21px Arial';c.fillText(title,20,h-49,w-40);c.font='16px Arial';c.fillText(warning,20,h-19,w-40);a.href=canvas.toDataURL();a.click()
 };img.src=data
}

function contractorSheet(engine,v){
 const name=planKey(v)||'Custom',rev=bidRevision(v);
 const rows=bidRows(v).map(([label,...values])=>'<tr><th>'+escapeHTML(label)+'</th><td>'+values.map(escapeHTML).join(' · ')+'</td></tr>').join('');
 const views=['Front','Rear','Left','Right'].map(side=>{
   const {src}=engine.elevation(side);
   return '<figure><figcaption>'+side+' · visual study only</figcaption><img src="'+escapeHTML(src)+'" alt="'+side+' elevation"></figure>'
 }).join('');
 const content='<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Design review '+escapeHTML(name)+'</title><style>body{max-width:980px;margin:3% auto;font:14px/1.45 Arial;color:#19372e;padding:0 3%}h1{font:36px Georgia;margin:0}strong{display:block;color:#874a20;padding:12px;background:#fff1dc}table{width:100%;border-collapse:collapse;margin:18px 0}th,td{text-align:left;vertical-align:top;padding:6px;border-bottom:1px solid #ddd;overflow-wrap:anywhere}th{width:22%}section{display:grid;grid-template-columns:1fr 1fr;gap:10px}figure{margin:0;border:1px solid #ddd;break-inside:avoid}figcaption{padding:9px;background:#f1f3ee}img{width:100%}@media print{body{font-size:10pt}section{break-before:page}tr{break-inside:avoid}}@media screen and (max-width:640px){section{display:block}}</style><h1>'+escapeHTML(v.lotMeta?.address||v.title)+'</h1><p>Design review · '+escapeHTML(name)+' · '+rev+'</p><strong>Preliminary discussion only. Do not scale these views or order materials from them.</strong><p>Use the dimensioned plans and current revision for your takeoff. Request missing sheets and resolve discrepancies in writing before quoting. This sheet includes illustrative views only.</p><table>'+rows+'</table><section>'+views+'</section><p>'+escapeHTML(name)+' · '+rev+' · Concept elevations · Dimensions unverified</p></html>';
 download('Design review - '+name+' - '+rev+'.html',content,'text/html;charset=utf-8')
}

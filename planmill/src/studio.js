function designData(v,p=v.presentation){
 const l=v.lot,m=l&&lotMask(l),parts=l&&piecesFor(v),has=currentFootprintFor(v);
 const conflicts=[],check=rows=>rows.filter(([x,y,w,d])=>!rectFree(m,l.x+x,l.y+y,w,d)).map(([x,y,w,d])=>[l.x+x,l.y+y,w,d]);
 let fit='No parcel dimensions',pass=null,porches=0;
 if(l&&has){
   const walls=check(parts.cond),porch=check(clearancePorches(v,parts.porch));
   conflicts.push(...walls,...porch);pass=!walls.length;porches=porch.length;
   fit=(pass?'Main footprint fits':'Footprint crosses a setback')+(porches?' · '+porches+' porch/deck conflict'+(porches===1?'':'s'):'')
 }else if(l)fit='Lot only · choose a home';
 const floors=!has?[]:(v.layout?.floors||[null]).map((_,i)=>{
   const g=geometry(v.layout?{...v,layout:{...v.layout,floor:i}}:v);
   g.furn=(g.solids||[]).map(item=>{let [w,d,h,c]=furniture[item.kind];if(item.turn)[w,d]=[d,w];return [...item.coords,w,d,h,c]});return g
 });
 const details=has&&ranchPlan(v,true)?ranchOpenings(v,floors[0]):null;
 const frame=(!p?.roof||p.roof==='Elevation')?details:null;
 return {frame,turn:v.layout?layoutXf(v).k:0,...(has?projectionStudy(v,p):{}),w:v.w,d:v.d,lot:l,outline:l&&lotPoly(l),edges:m?.edges,runs:m?maskRuns(m):[],conflicts,pass,porches,fit,floors,yard:v.yard||{},colors:yardColors,heights:yardHeight}
}
function currentFootprintFor(v){return !!(v.layout||v.project?.plan||v.project?.drawn||v.brief&&v.brief!==initial.brief||v.w!==initial.w||v.d!==initial.d||JSON.stringify(v.rooms)!==JSON.stringify(initial.rooms))}
function alternative(base,id){
 const v=structuredClone(base);v.project.plan=id;delete v.layout;
 const h=allHomes().find(x=>x.id===id);
 if(!id){delete v.lotMeta.home;v.w=initial.w;v.d=initial.d;v.rooms=structuredClone(initial.rooms);v.brief='';v.project.drawn=false;return v}
 if(!h)throw Error('This plan is unavailable.');
 const raw=getLayoutRaw(id);
 if(raw){
  const l=expandLayout(raw);l.id=id;v.layout=l;v.w=l.W;v.d=l.D;v.rooms=summaryRooms(l);v.scheme='across';v.brief=h.name
 }else{
  const next=autoFit({...v,w:+h.w,d:+h.d,rooms:programFor(h),brief:h.name});
  if(!next)throw Error('This footprint needs a simpler room layout.');
  Object.assign(v,next)
 }
 v.lotMeta.home=id+' · '+h.name;
 if(v.lot&&!v.project.locked){const b=bestPlacement(v);v.lot.x=b?.[0]??Math.max(0,(v.lot.w-v.w)/2);v.lot.y=b?.[1]??v.lot.front}
 return v
}
function studioMedia(url,label){
 const d=studioDialog('stMedia',label),im=new Image();im.src=url;im.alt=label;d.append(im)
}
async function openDesign(floorView=false){
 const pid=activeId,scrollPos=scrollY,page=document.querySelector('nav.tabs .active')?.textContent||'project';
 const dlg=studioDialog('stFull','Design studio'),panel=studioEl('div','stPanel');
 const top=dlg.firstChild,back=top.querySelector('button');back.textContent='‹  Back to '+page;top.prepend(back);
 const id=studioEl('div','stId'),title=studioEl('strong','',s.lotMeta.address||s.title);
 id.append(title,studioEl('small','',s.lotMeta.parcel?'Parcel '+s.lotMeta.parcel:s.title));top.append(id);
 panel.innerHTML='<div class="stWorld"><div class="stCanvas"></div><div class="stBadges"><span class="stTag">Concept</span><span class="stFit"></span></div><div class="stTools"></div><div class="stViews"></div><div class="stHelp">Drag to orbit · Pinch or scroll to zoom</div></div><aside class="stSide"><div class="stGroup"><div class="stOver">Design on this lot</div><select aria-label="Compare home designs" id="stDesign"></select><div class="stFacts"></div><div class="stScenario"></div></div><div class="stGroup stLooks"><button class="stCompare">Compare elevations</button><div class="stFine stReview"></div><div class="stOver">Exterior finish</div><div class="stFinishes"></div><div class="stPair"><label>Roof<select id="stRoof"><option>Gable</option><option>Steep</option><option>Flat</option></select></label><label>Show<select id="stLevel"><option value="-1">Exterior</option></select></label></div></div><div class="stGroup stLot"><div class="stOver">Site placement · ft</div><div class="stPair"><label>From left<input id="stX" type="number" min="0" step="0.5"></label><label>From front<input id="stY" type="number" min="0" step="0.5"></label></div><div class="stPlace"></div><div class="stProjection"><strong></strong><details><summary>Check roof clearance</summary><label>Maximum projection on all sides (in)<input id="stDepth" type="number" step="any" min="0" max="240" placeholder="Unknown"></label><label>Dimensioned sheet and revision<input id="stSheet" maxlength="130" placeholder="Required for this check"></label><div class="stFine">Dashed box around walls and porches using your maximum eave or rake. Screening only. This does not resize the model or change quantities.</div></details></div><label class="stCheck"><input type="checkbox" id="stMask"> Setback overlay</label><label class="stCheck"><input type="checkbox" id="stContext"> Illustrative street & trees</label></div><div class="stGroup"><div class="stOver">References</div><div class="stRefs"></div><div class="stLinks"></div></div><div class="stGroup stReadout"></div><div class="stFine stNote"></div><div class="stMessage" role="status"></div><div class="stEnd"></div></aside>';
 dlg.append(panel);
 const q=x=>panel.querySelector(x),host=q('.stCanvas'),design=q('#stDesign'),level=q('#stLevel'),note=q('.stMessage');
 let engine,closed=false,mediaSeq=0,v=structuredClone(s),data,modelMode=false;
 const cfg={style:'Linen',roof:'Gable',mask:false,context:true,cut:-1,view:'Perspective',...v.presentation};
 if(!['Graphite','Linen','Sage','Slate','Clay','Cedar'].includes(cfg.style))cfg.style='Linen';
 const action=(dest,label,fn,cls)=>{const b=pmBtn(label,false,fn);if(cls)b.classList.add(cls);q(dest).append(b);return b};
 dlg.addEventListener('close',()=>{closed=true;engine?.destroy();scrollTo(0,scrollPos)},{once:true});
 function fail(err){
   console.error(err);note.textContent=err.message;host.replaceChildren(studioEl('p','stFail','3D is unavailable. Your project and budget are safe. Close this view to continue, or retry.'));
   host.append(pmBtn('Retry viewer',true,()=>{window.studioRetry=Date.now();dlg.close();openDesign()}))
 }
 const original=s.project.plan||s.layout?.id||'';
 const options=allHomes().slice().sort((a,b)=>a.id.localeCompare(b.id));
 design.add(new Option('Lot only',''));
 if(!original&&currentFootprintFor(s))design.add(new Option('Current floor plan','__current'));
 for(const h of options)design.add(new Option(h.id+' · '+h.name,h.id));
 if(original&&!options.some(x=>x.id===original))design.add(new Option(original,original));
 design.value=original||((currentFootprintFor(s)&&!s.project.plan)?'__current':'');
 // Picking a design before the engine is ready would show one home in the list and render another.
 design.disabled=true;design.title='Loading the 3D view…';
 function applyProfile(){
   const saved=planKey(v)===planKey(s)?s.presentation:null;
   const guided=ranchPlan(v,true);
   const defaults=guided&&(!saved||(!saved.version&&saved.style==='Sage'&&saved.roof==='Gable'));
   cfg.roof=defaults?'Elevation':saved?.roof||'Gable';
   if(!guided&&cfg.roof==='Elevation')cfg.roof='Gable';
   cfg.style=defaults?'Graphite':saved?.style||'Linen';
   if(!['Graphite','Linen','Sage','Slate','Clay','Cedar'].includes(cfg.style))cfg.style='Linen';
   cfg.plan=planKey(v);cfg.version=2;
   for(const k of ['projection','sheet','shape','checks'])cfg[k]=structuredClone(saved?.[k]);
   q('#stDepth').value=cfg.projection??'';q('#stSheet').value=cfg.sheet||'';
   const roof=q('#stRoof');roof.querySelector('[value=Elevation]')?.remove();
   if(guided)roof.add(new Option('Plan gables','Elevation'),0);
 }
 function showCamera(name){
  if(modelMode){engine.back();modelMode=false;update(false)}
  cfg.view=name;engine.pose(name);
  q('.stViews').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.cam===name))
 }
 function refreshRefs(){
  const key=v.project.plan,list=q('.stRefs'),links=q('.stLinks'),seq=++mediaSeq;
  list.replaceChildren();links.replaceChildren();
  const add=(src,label)=>{
   const b=pmBtn('',false,()=>studioMedia(src,label)),im=new Image();im.alt=label;im.src=src;im.loading='lazy';b.title=label;b.append(im);im.onerror=()=>b.remove();list.append(b)
  };
  for(const item of galleryFor(key))add(item.f,key+' · '+item.label);
  for(const ref of s.refs||[])if(ref.img)add(ref.img,ref.name);
  links.append(pmBtn('My files',false,()=>openFiles(pid,key,refreshRefs)));
  if(studyFor()||key==='52401WM')links.append(pmBtn('Cottage reference',false,()=>{
    const d=studioDialog('stMedia','Original Cottage · 2303 W Chestnut'),frame=studioEl('iframe');frame.title='Cottage Duplex';frame.src='cottage/index.html';d.append(frame)
  }));
  libraryAPI('list',{folders:folderKeys(pid,key)}).then(files=>{
   if(closed||seq!==mediaSeq)return;
   for(const f of files){
    const src=filePath(f),label=f.split('/').pop();
    if(/\.glb$/i.test(f)){
     links.append(pmBtn('Inspect '+label,false,async()=>{
      try{if(modelMode)engine.back();await engine.model(src);modelMode=true;q('.stTag').textContent='Reference · '+label;q('.stFit').textContent='Standalone · scale and placement unverified';note.textContent='Choose a camera to return to your lot.'}
      catch{note.textContent='Could not display that file. Choose a self-contained GLB.'}
     }))
    }else if(/\.pdf$/i.test(f)){const a=studioEl('a','',label);a.href=src;a.target='_blank';a.rel='noopener';links.append(a)}
    else add(src,label)
   }
  }).catch(()=>{note.textContent='Local file storage unavailable. Use Start-Planmill.cmd.'})
 }
 function update(keep=true){
  if(!engine)return;
  if(modelMode){engine.back();modelMode=false}
  note.textContent='';data=designData(v,cfg);const l=v.lot,has=data.floors.length>0;
  q('.stEnd').hidden=!has&&!l;if(!has&&!l){host.hidden=true;q('.stWorld').classList.add('empty');note.textContent='Choose a home to study on its own, or return to Projects and enter width and depth or pull the parcel.'}
  else{host.hidden=false;q('.stWorld').classList.remove('empty')}
  const rev=studyRevision(v,cfg),checks=Object.values(cfg.checks||{}),flags=checks.filter(x=>x.rev===rev&&x.status==='Mismatch').length;
  q('.stReview').textContent=(data.frame?(ranchPlan(v)?'Plan gables · visual approximation. ':'Scaled gables · verify against revised plans. '):'Generic roof · no elevation match. ')+(flags?flags+' flagged. ':'')+(checks.some(x=>x.rev!==rev)?'Design changed. Recheck. ':'')+'Pitch and heights unverified.';
  if(visualNotes[v.project.plan])q('.stReview').textContent+=' Original reference · '+visualNotes[v.project.plan];
  q('.stCompare').disabled=cfg.cut>=0;
  if(q('.stSheet'))q('.stSheet').hidden=cfg.cut>=0||!has;
  q('.stProjection').hidden=!has;q('.stProjection strong').textContent=(data.label||'')+(ranchPlan(v)?' Porch offset differs by 6 in. Both positions screened.':ranchPlan(v,true)?' Scaled porch. Both positions screened.':'');
  q('.stTag').textContent=data.frame?'680677VR · concept':has?(v.layout?'Layout concept':'Illustrative layout'):'Parcel only';
  q('.stFit').textContent=data.fit;q('.stFit').classList.toggle('warn',data.conflicts.length>0||data.eavePass===false);
  q('.stFacts').textContent=(has?v.w+' × '+v.d+' ft  /  '+data.floors.length+' floor'+(data.floors.length>1?'s':''):'No building')+(l?'  ·  Lot '+l.w+' × '+l.d+' ft':'  ·  No scaled site');
  q('.stLooks').hidden=!has;q('.stLot').hidden=!l;
  q('.stPair:has(#stX)').hidden=!has;q('.stPlace').hidden=!has;
  if(q('.stPlace').lastChild)q('.stPlace').lastChild.hidden=!v.layout;
  if(l){q('#stX').value=l.x;q('#stY').value=l.y}
  q('#stMask').checked=cfg.mask;q('#stContext').checked=cfg.context;q('#stRoof').value=cfg.roof;
  level.replaceChildren(new Option('Exterior','-1'));
  data.floors.forEach((g,i)=>level.add(new Option('Cutaway '+(i+1),String(i))));
  if(cfg.cut>=data.floors.length)cfg.cut=-1;
  level.value=String(cfg.cut);
  q('.stFinishes').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.title===cfg.style));
  q('.stViews').querySelectorAll('button').forEach(b=>{b.hidden=b.dataset.cam==='Lot'?!l:!has;b.setAttribute('aria-pressed',b.dataset.cam===cfg.view)});
  q('.stNote').textContent=(l?(l.poly?'Parcel outline · '+l.poly.length+' corners. ':'Approximate rectangle. '):'')+(l?'Setbacks '+[l.front,l.left,l.right,l.rear].join(' / ')+' ft (front, left, right, rear). Verify frontage and zoning. ':'')+(has?'10 ft floor spacing, openings, roof and finishes are illustrative. No changes to costs.':'');

  engine.set(data,cfg,keep)
  // Roof status per plan: matched to elevations, ridge read from traced attic walls, or a generic concept.
  if(has){const pr=data.frame?0:engine.planRidges?.()||0;
   q('.stTag').textContent=data.frame?'680677VR · roof matched to elevations':(v.layout?'Layout':'Illustrative layout')+' · '+(pr?'roof ridge from plan':'concept roof');
   if(pr)q('.stReview').textContent=q('.stReview').textContent.replace('Generic roof · no elevation match. ','Concept roof · ridge direction from traced attic walls. No elevation match. ')}
 }
 try{
  const module=await import('./engine.js'+(window.studioRetry?'?retry='+window.studioRetry:''));if(closed)return;engine=module.mount(host);
  if(s.project.plan&&s.layout?.id!==s.project.plan&&getLayoutRaw(s.project.plan)){v=alternative(s,s.project.plan);design.value=s.project.plan}
  else if(s.project.plan&&!s.layout&&!s.lotMeta.home)v=alternative(s,s.project.plan);
  if(!v.project.locked&&projectPreset(v.lotMeta)&&!v.lot?.poly&&v.project.lotW&&v.project.lotD&&(!v.lot||v.lot.w!==+v.project.lotW||v.lot.d!==+v.project.lotD)){
   const pre=projectPreset(v.lotMeta),[left,right]=sidePair(pre),w=+v.project.lotW,d=+v.project.lotD;
   if(w<=left+right||d<=pre[0]+pre[2])throw Error('Setbacks exceed the entered dimensions. Check Lot & site.');v.lot={w,d,left,right,front:pre[0],rear:pre[2],x:Math.max(0,(w-v.w)/2),y:pre[0]}
  }
  applyProfile();
  if(floorView===true&&v.layout){cfg.cut=v.layout.floor||0;cfg.view='Overhead';cfg.context=false}
  q('.stCompare').onclick=()=>{
    if(modelMode){note.textContent='Choose a camera to return to the house first.';return}
    compareElevations(engine,v,cfg,pid,()=>update())
  };
  for(const input of [q('#stDepth'),q('#stSheet')])input.onchange=()=>{
    cfg.projection=q('#stDepth').value;cfg.sheet=q('#stSheet').value.trim();
    cfg.shape=studyHash(projectionShape(v,cfg));update()
  };
  if(!currentFootprintFor(v))cfg.view='Lot';if(cfg.view==='Lot'&&!v.lot)cfg.view='Perspective';
  if(v.lot&&v.lot.w*v.lot.d>5000000)throw Error('This parcel is too large for the interactive study.');
  design.disabled=false;design.title='';
  design.onchange=()=>{
   try{
    const old=v,choice=design.value;
    v=choice==='__current'||choice&&s.layout?.id===choice?{...structuredClone(s),lot:old.lot}:alternative({...s,lot:old.lot},choice);
    applyProfile();cfg.cut=-1;if(cfg.view==='Lot'&&choice&&!currentFootprintFor(old))cfg.view='Perspective';
    if(!choice)cfg.view='Lot';update(!!choice&&currentFootprintFor(old)&&cfg.view!=='Overhead');refreshRefs()
   }catch(e){note.textContent=e.message;design.value=v.project.plan}
  };
  for(const name of ['Perspective','Street','Rear','Lot','Overhead'])action('.stViews',name,()=>showCamera(name)).dataset.cam=name;
  for(const [label,info,fn] of [['+', 'Zoom in',()=>engine.zoom(.78)],['−','Zoom out',()=>engine.zoom(1.28)],['↶','Orbit left',()=>engine.orbit(-.35)],['↷','Orbit right',()=>engine.orbit(.35)],['⤢','Reset view',()=>showCamera(currentFootprintFor(v)?'Perspective':'Lot')]]){
    const b=action('.stTools',label,fn);b.title=info;b.setAttribute('aria-label',info)
  }
  for(const [name,c] of Object.entries({Graphite:'#51565a',Linen:'#e4d8b9',Sage:'#859b84',Slate:'#455966',Clay:'#b8664b',Cedar:'#bd8656'})){
   const b=action('.stFinishes',name,()=>{cfg.style=name;update()});b.title=name;b.style.setProperty('--swatch',c)
  }
  const styles={stMask:'mask',stContext:'context',stRoof:'roof',stLevel:'cut'};
  for(const [key,field] of Object.entries(styles))q('#'+key).onchange=e=>{
    cfg[field]=e.target.type==='checkbox'?e.target.checked:key==='stLevel'?+e.target.value:e.target.value;
    update();if(key==='stLevel')showCamera(cfg.cut>=0?'Overhead':'Perspective')
  };
  for(const key of ['X','Y'])q('#st'+key).onchange=e=>{
   if(e.target.value===''||+e.target.value<0||+e.target.value>100000){note.textContent='Enter a distance in feet.';return}
   v.lot[key.toLowerCase()]=+e.target.value;update(false)
  };
  action('.stPlace','Fit walls',()=>{const b=bestPlacement(v);if(b){[v.lot.x,v.lot.y]=b;update(false)}else note.textContent='No position clears the entered setbacks. Try a narrower design.'});
  action('.stPlace','Turn 90°',()=>{
   if(!v.layout){note.textContent='Choose a saved floor layout to rotate the building.';return}
   v.layout.rot=((v.layout.rot||0)+1)%4;[v.w,v.d]=[v.d,v.w];update(false)
  });
  if(v.project.locked){
   for(const el of panel.querySelectorAll('#stX,#stY,.stPlace button'))el.disabled=true;
   const locked=studioEl('div','stLockNote','Lot locked');
   locked.append(pmBtn('Plan on lot',false,()=>{dlg.close();showSitePlan()}));q('.stLot').prepend(locked)
  }
  if(!v.project.locked&&v.lotMeta.parcel==='114100520271'&&v.lot?.poly&&v.lot.left===15){
   const scenario=studioEl('select');scenario.setAttribute('aria-label','Setback scenario');
   scenario.add(new Option('R-1 study · right 30 ft','30'));scenario.add(new Option('What-if · right 15 ft','15'));
   if(![15,30].includes(v.lot.right))scenario.add(new Option('Current · '+v.lot.right+' ft',String(v.lot.right)));
   scenario.value=String(v.lot.right);q('.stScenario').append(scenario);
   scenario.onchange=()=>{v.lot.right=+scenario.value;const b=bestPlacement(v);if(b)[v.lot.x,v.lot.y]=b;update(false);note.textContent='What-if comparison only. No approval implied.'}
  }
  const numbers=dealCalc(structuredClone(s));
  q('.stReadout').append(studioEl('div','stOver','Current project budget'),studioEl('b','',musd(numbers.total)+' total  /  '+mpct(numbers.roi)+' ROI'),studioEl('div','stFine',numbers.total==null?'Incomplete · review Deal & budget':'Same budget across previews.'));
  action('.stEnd','Save design to project',()=>{
   if(pid!==activeId||modelMode){note.textContent='Return to the property model before saving.';return}
   if(!v.lot&&!currentFootprintFor(v)){note.textContent='Select a design or enter the parcel dimensions.';return}
   if(s.project.locked&&JSON.stringify(v.lot)!==JSON.stringify(s.lot)){note.textContent='Lot locked. Reopen the saved placement.';return}
   const out={...s};for(const k of ['w','d','rooms','scheme','layout','brief','lot'])out[k]=structuredClone(v[k]);
   out.project={...s.project,plan:v.project.plan,drawn:!!data.floors.length};out.lotMeta={...s.lotMeta,home:v.lotMeta.home};
   out.presentation={...cfg};
   try{check(out);normalizeProject(out);s=out;controls();changed();pjFlush();renderProjects();note.textContent='Saved to '+s.title+'.';if(!$('deal').hidden)renderDeal()}
   catch{note.textContent='Could not save. Check the layout and placement.'}
  },'primary');
  action('.stEnd','Export view',()=>{
   const a=studioEl('a');a.download='Planmill-'+(v.project.plan||'site')+(engine.soft?'.svg':'.png');
   if(modelMode){note.textContent='Return to a project camera to export.';return}
   exportConcept(engine,v,cfg,a)
  });
  action('.stEnd','Save render',()=>{
   if(modelMode){note.textContent='Return to a project camera to save a render.';return}
   saveRender(engine.capture(),{pid,plan:v.project.plan||'',view:cfg.view,style:cfg.style}).then(kept=>{note.textContent=kept?'Render saved to this project. See the 3D render tab.':'Render kept until you close this viewer. Download it from the 3D render tab.'}).catch(e=>{note.textContent='Could not save the render: '+(e?.message||e)})
  },'stSave');
  action('.stEnd','Contractor sheet',()=>{
    if(modelMode||cfg.cut>=0||!data.floors.length){note.textContent='Open a house exterior first.';return}
    if(bidRevision({...v,presentation:cfg})!==bidRevision(s)||JSON.stringify(cfg.checks)!==JSON.stringify(s.presentation?.checks)){
      note.textContent='Save design to project first so the sheet matches the RFQ.';return
    }
    contractorSheet(engine,s)
  },'stSheet');
  if(!engine.soft)action('.stEnd','AI concept',()=>realism(engine,pid,renderInstructions(v,cfg,data),refreshRefs));
  update(false);refreshRefs()
 }catch(e){fail(e)}
}
$('global3').onclick=openDesign;
$('siteMode').onclick=openDesign;
$('modelTab').onclick=openDesign;
$('demoStudy').onclick=async()=>{
 const pid=activeId;
 try{
  const item=projects.find(p=>pjMeta(p).lotMeta?.parcel==='114100520271'&&pjMeta(p).layout?.id==='680677VR');
  if(item)pjOpen(item.id);
  else{
   const result=await fetch('lot-studies/6807-sylvania-no-4/6807-Sylvania-680677VR-R1.json');
   const study=await result.json();if(activeId!==pid)return;
   study.title='6807 Sylvania · Ranch study';study.presentation={version:2,plan:'680677VR',style:'Graphite',roof:'Elevation',view:'Perspective'};attachImported(study)
  }
  openDesign()
 }catch{$('notice').textContent='The sample study could not load. Your project is still available.'}
};

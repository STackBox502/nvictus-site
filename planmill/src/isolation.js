// Keep each property in its own workspace. Never borrow geometry or underwriting from another address.
let lookupGeneration=0;
const propertyKey=a=>String(a||'').trim().split(',')[0].toLowerCase().replace(/[.]/g,'').replace(/\b(west|east|north|south|avenue|street|road|lane|drive|court|boulevard|place|parkway|number|no)\b/g,x=>({west:'w',east:'e',north:'n',south:'s',avenue:'ave',street:'st',road:'rd',lane:'ln',drive:'dr',court:'ct',boulevard:'blvd',place:'pl',parkway:'pkwy',number:'',no:''})[x]).replace(/\s+/g,' ').trim();
function normalizeProject(v){
 const p=v.project&&typeof v.project==='object'&&!Array.isArray(v.project)?v.project:(v.project={});
 p.name ||= v.title;
 p.plan ||= v.layout?.id||'';
 if(v.lot){
  p.lotW=v.lot.w;p.lotD=v.lot.d;
 }
 p.lotW??='';p.lotD??='';p.lotId??=v.lotMeta?.lotId||'';
 p.notes??='';p.details??='';
 if(!v.lotMeta)v.lotMeta={address:'',form:''};
 if(propertyKey(v.lotMeta.address)==='2303 w chestnut st'||propertyKey(v.lotMeta.address)==='2303 w chestnut'){
  if(!v.lotMeta.parcel)v.lotMeta.parcel='001C01000000';
 }
 return v
}
function sameProperty(meta,addr,parcel){
 if(meta?.parcel&&parcel)return String(meta.parcel).toUpperCase()===String(parcel).toUpperCase();
 return !!propertyKey(addr)&&propertyKey(meta?.address)===propertyKey(addr)
}
function referenceLot(m){
 const hits=s.lots.filter(l=>sameProperty(m,l.addr,l.parcel));
 return hits.length===1?hits[0]:null
}
function projectPreset(m=s.lotMeta){
 const ref=referenceLot(m);
 return presetFor(m.zoning,m.form||((!ref?.z||ref.z===m.zoning)&&ref?.f))
}
function routeProperty(addr,parcel=''){
 const old=s.lotMeta||{};
 if(sameProperty(old,addr,parcel))return 'current';
 lookupGeneration++;
 $('pjSteps').replaceChildren();$('pjFillMsg').textContent='';$('lsStatus').textContent='';
 const empty=!old.address&&!old.parcel&&!s.lot&&!old.lotId;
 const candidates=projects.filter(p=>p.id!==activeId&&sameProperty(pjMeta(p).lotMeta,addr,parcel));
 if(candidates.length===1){
  pjOpen(candidates[0].id);return 'existing'
 }
 if(empty)return 'empty';
 clearTimeout(pjTimer);pjFlush();
 const fresh=blankState(addr||'New project');
 fresh.lotMeta={address:addr,parcel,form:''};
 const entry=pjCreate(fresh.title,{});activeId=entry.id;
 pjApply(fresh);pjFlush();return 'new'
}
function editAddress(addr){
 if(String(s.lotMeta.address||'').trim()===addr.trim())return;
 const route=routeProperty(addr);
 if(route!=='existing')s.lotMeta.address=addr.trim();if(route==='empty'&&addr&&s.title===initial.title){s.title=addr;pjProject().name=addr}
 normalizeProject(s);changed();renderProjects()
}
function selectLot(l){
 const route=routeProperty(l.addr,l.parcel);
 if(route==='existing'||route==='current'&&(s.lot||s.lotMeta.lotId===l.id||s.lotMeta.parcel||s.lotMeta.ask)){
  $('notice').textContent='Kept the saved project for '+l.addr+'.';return
 }
 const P=pjProject();
 P.lotId=l.id;P.lotW=l.w||'';P.lotD=l.d||'';
 s.lotMeta={address:l.addr,zip:l.zip||'',zoning:l.z||'',form:l.f||'',source:l.source||'',area:l.area,lotId:l.id,parcel:l.parcel||'',ask:mny(l.ask)==null?'':l.ask,sale:mny(l.sale)==null?'':l.sale,flood:l.flood,overlay:l.overlay,
  mapped:l.mapped,poly:l.poly,sizeSource:l.sizeSource,conflict:l.conflict};
 if(/^(New project|Untitled project|Studio house)$/.test(s.title)){s.title=l.addr;P.name=l.addr}
 delete s.lot;
 if(l.conflict)$('pjFillMsg').textContent='Check zoning against the mapped parcel before placing a plan.';
 else if(l.shape){s.lot=structuredClone(l.shape);saveLotInputs()}
 else if(l.w&&l.d){const p=projectPreset();if(p&&applyLot(l.w,l.d,p[0],sidePair(p),p[2]))s.lot.chatPreset=true}
 controls();changed();pjFlush();renderProjects();
 $('notice').textContent=l.addr+(s.lot?' · Check the entered setbacks.':' · Pull the parcel or enter measured dimensions. Area alone cannot locate boundaries.')
}
function attachImported(v){
 check(v);normalizeProject(v);
 // File imports are always additive. An older project export must never replace the current one.
 const merge=(current,added,key)=>{const ids=new Set(current.map(key));return current.concat((added||[]).filter(x=>!ids.has(key(x))))};
 v.lots=merge(s.lots,v.lots,l=>propertyKey(l.addr));
 v.homes=merge(s.homes,v.homes,h=>h.id);const match=v.lots.find(l=>sameProperty(v.lotMeta,l.addr,l.parcel));if(match)v.project.lotId=v.lotMeta.lotId=match.id;
 v.customLayouts={...v.customLayouts,...s.customLayouts};
 clearTimeout(pjTimer);pjFlush();
 const p=pjCreate(v.title,{});activeId=p.id;pjApply(v);pjFlush();renderProjects();
 $('notice').textContent='Opened a separate copy of '+v.title+'.'
}
function enteredDimensions(){
 const p=pjProject();
 if(!(p.lotW>0&&p.lotD>0))return false;
 if(s.lot&&s.lot.w===+p.lotW&&s.lot.d===+p.lotD)return true;
 if(s.lot?.poly){p.lotW=s.lot.w;p.lotD=s.lot.d;renderProjects();throw Error('Clear the parcel outline in Lot & site before replacing it with a rectangle.')}
 const pre=projectPreset();
 if(!pre)throw Error('Supply zoning and form district or enter the setbacks in Lot & site.');
 if(!applyLot(+p.lotW,+p.lotD,pre[0],sidePair(pre),pre[2]))throw Error('The entered setbacks leave no room. Check dimensions and zoning.');
 s.lot.chatPreset=true;return true
}
function maskRuns(mask){
 const spans=[],live=new Map(),{nx,ny,m,r}=mask;
 for(let y=0;y<ny;y++){
  for(let x=0;x<nx;){
   if(!m[y*nx+x]){x++;continue}
   let end=x+1;while(end<nx&&m[y*nx+end])end++;
   const key=x+'-'+end,a=live.get(key);
   if(a&&Math.abs(a[1]+a[3]-y*r)<1e-6)a[3]+=r;
   else{const b=[x*r,y*r,(end-x)*r,r];spans.push(b);live.set(key,b)}
   x=end
  }
 }
 return spans
}


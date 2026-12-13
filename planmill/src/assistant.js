// Project chat runs locally. Only explicit field values enter the project.
// Saved-lot comparisons never route a property or call the drawing commands.
(()=>{
const input=$('pjDetails'),results=$('pcResults'),status=$('pjFillMsg');
const sides=['front','left','right','rear'];
const prices=[
 ['salec','sale costs?|selling costs?|seller closing(?: costs?)?'],
 ['ask','asking(?: price)?|ask|list(?:ing)? price|listed|lot price|purchase price|land price|price'],
 ['sale','target sale|resale(?: value| price)?|arv|finished value|after repair value|sale price|sell for|sale'],
 ['offer','(?:proposed |suggested )?offer'],['closing','(?:buyer )?closing(?: costs?)?'],
 ['conting','contingency'],['monthly','monthly holding(?: costs?)?|holding(?: costs?)?(?: per month| / month)?'],
 ['debt','loan(?: proceeds| amount)?|debt'],['finance','financing(?: costs?)?|finance|interest(?: & fees)?'],
 ['months','months(?: to sale)?|holding period']
];
const currency=n=>'$'+Number(n).toLocaleString('en-US',{maximumFractionDigits:2});
const labels={address:'address',zip:'ZIP',parcel:'parcel',area:'lot area',zoning:'zoning',form:'form district',ask:'asking price',sale:'resale',lotW:'lot width',lotD:'lot depth',plan:'plan',notes:'notes',...DEAL_FIELDS};
const distinct=xs=>[...new Set(xs)];
const wordIds=t=>{
 const words=new Set(t.toLowerCase().split(/[^a-z0-9_-]+/));
 return allHomes().filter(h=>words.has(String(h.id).toLowerCase())&&(/\d/.test(h.id)||/\b(?:plan|home|design|build|use)\b/i.test(t)))
};
const propName=v=>v.lotMeta?.address||v.title;
function parse(text){
 const values={},work=[],notes=[],warnings=[],conflicts=new Set();
 function put(key,v){
  if(v==null||v===''||conflicts.has(key))return;
  if(key in values&&values[key]!==v){
   delete values[key];conflicts.add(key);warnings.push('Multiple values for '+(labels[key]||key)+'. Send one value.')
  }else values[key]=v
 }
 const clean=text.replace(/[*\x60•]/g,'').replace(/[’′]/g,"'").replace(/\r/g,'')
  .replace(/\b2303 W(?:est)? Chestnut\b(?!\s+St(?:reet)?\b)/gi,'2303 W Chestnut St');
 const fields=clean.split(/[\n;|]+|,(?!\d{3}\b)/).map(t=>t.trim()).filter(Boolean);
 const addresses=[];
 for(let row of fields){
  if(/^(?:note|notes|comp|recommendation)\s*[:=]/i.test(row)){notes.push(row.replace(/^notes?\s*[:=]\s*/i,''));continue}
  if(/\?|^(?:if|what if|maybe|don’t|don't|do not|ignore|suppose|could|should|can we|would|example)\b/i.test(row)){
   warnings.push('Skipped a question or conditional value.');continue
  }
  row=row.replace(/^new\s+(?=.+\bquote\b)/i,'');
  const bid=row.match(/^(?:add\s+)?(quote|estimate|actual)\s*[:=]?\s+(.+?)\s*[:=]?\s*\$\s*([\d,.]+[km]?)\.?$/i)
   ||row.replace(/^(.+?)\s+(quote|estimate|actual)\b/i,'$2 $1').match(/^(quote|estimate|actual)\s+(.+?)\s*[:=]?\s*\$\s*([\d,.]+[km]?)$/i);
  if(bid){
   const [scope,co]=bid[2].trim().split(/\s*(?:\/|:|—| - | from | by )\s*/i).map(x=>x.trim()),amount=mny(bid[3].replace(/\.$/,''));
   if(scope&&amount!=null&&(co||bid[1].toLowerCase()!=='quote'))work.push({kind:bid[1].toLowerCase(),scope,co,amount});
   else warnings.push('Include a scope and contractor, e.g. Quote framing / Oak Builders $12,000.');
   continue
  }
  // Strip money before reading ZIP codes, street numbers and plan IDs.
  const num='(\\d+(?:,\\d{3})*(?:\\.\\d+)?(?:[km])?)';
  const money=new RegExp('\\b('+prices.map(x=>x[1]).join('|')+')\\b\\s*(?:(?:is|now|at|of|to|reduced to|changed to|down to|for)\\s*){0,2}[:=]?\\s*\\$?\\s*'+num+'\\b(?![.,]\\d|\\s*%|\\s*(?:per unit|each|to \\$|[-–]\\s*\\$?\\d|/sf|/sq|per sq|per foot))','gi');
  row=row.replace(money,(match,label,raw,offset)=>{
   const key=prices.find(([,r])=>new RegExp('^(?:'+r+')$','i').test(label))[0];
   if(key==='ask'&&label.toLowerCase()==='price'&&/\b(?:rent|sale|resale|unit|build|construction|quote|average|comp)\s*$/i.test(row.slice(0,offset)))return match;
   const n=mny(raw);
   if(n!=null&&Number.isFinite(n)&&n<=1e9&&(key!=='months'||Number.isInteger(n)&&n<=999))put(key,['ask','sale'].includes(key)?currency(n):String(n));
   return ' '
  });
  if(/\$/.test(row))warnings.push('Unassigned amount. Label it asking price, resale, offer, or a budget field.');
  row=row.replace(/\$\s*[\d,.]+[km]?/gi,' ');
  for(const a of row.matchAll(new RegExp(ADDR_RE.source,'gi')))addresses.push(a[0]);
  const parcel=row.match(/\b(?:parcel(?: id| number)?|apn)\s*[:=#]?\s*([a-z0-9-]*\d[a-z0-9-]{3,})\b(?!\s*(?:sf|sq|acres?|ft)\b)/i);
  if(parcel)put('parcel',parcel[1].toUpperCase());
  const zip=row.match(/\bzip(?: code)?\s*[:=]?\s*(\d{5})\b/i)||row.match(/(?:^|\s)(40[0-2]\d{2})\b(?!\s*(?:sq|sf|ft))/i);
  if(zip)put('zip',zip[1]);
  for(const code of row.matchAll(/\b(r-?\d[ab]?|u-n)\b/gi)){
   const z=normZone(code[1]);if(ZONES.includes(z))put('zoning',z)
  }
  if(/\b(?:traditional neighborhood|TN)\b/i.test(row))put('form','TN');
  else if(/\b(?:neighborhood form|form(?: district)?\s*[:=]?\s*N)\b/i.test(row))put('form','N');
  const area=row.match(/(?:lot|parcel|land)(?: area| size)?\s*[:=]?\s*([\d,.]+)\s*(?:sq\.?\s*ft|sf|square feet)/i)||row.match(/([\d,.]+)\s*(?:sq\.?\s*ft|sf|square feet)\s*(?:lot|parcel)/i);
  const acres=row.match(/(\d*\.?\d+)\s*(?:ac|acres?)\b/i);
  if(area||acres){const n=area?+area[1].replace(/,/g,''):Math.round(+acres[1]*43560);if(n>0)put('area',n)}
  const dimPair=/(?:\b(?:lot|parcel|site)(?: size| dimensions)?(?: is)?\s*[:=]?\s*|^)(\d+(?:\.\d+)?)\s*(?:ft|feet|')?\s*(?:x|×|by)\s*(\d+(?:\.\d+)?)\s*(?:ft|feet|')?(?![\d.]|\s*(?:house|home|plan|building|footprint|garage|room|meters?|m\b|inches|"))/i;
  const pair=row.match(dimPair);
  const dimension=(k,v)=>{if(+v>=10&&+v<=100000)put(k,+v);else warnings.push('Check lot dimensions in feet.')};
  if(pair&&!/\b(?:metres?|meters?|inches|cm|mm|m)\b/i.test(row)&&!/\d\s*(?:ft|feet|')?\s*(?:house|footprint|home|room|garage)\b/i.test(row)){dimension('lotW',pair[1]);dimension('lotD',pair[2])}
  for(const m of row.matchAll(/\b(?:lot|parcel|site)\s+(width|depth|frontage)\s*(?:is|of|to|:|=)?\s*(\d+(?:\.\d+)?)\b(?!\s*(?:m|meters?|inches)\b)/gi))dimension(m[1].toLowerCase()==='depth'?'lotD':'lotW',m[2]);
  for(const m of row.matchAll(/\b(front|rear|left|right|side)s?\s+setbacks?\s*(?:is|of|to|:|=)?\s*(\d+(?:\.\d+)?)\b(?!\s*(?:m|meters?|inches)\b)/gi)){
   const k=m[1].toLowerCase();if(k==='side'){put('left',+m[2]);put('right',+m[2])}else put(k,+m[2])
  }
  const mo=row.match(/\b(\d{1,3})\s+months?\b/i);if(mo)put('months',mo[1]);
  for(const h of wordIds(row))put('plan',h.id);
  if(/^(?:rental|sewer|septic|flood|overlay|utilities|rehab|new build)\b/i.test(row))notes.push(row)
 }
 if(addresses.length)put('address',addresses[0]);
 else if(/\b(?:update|change|set|revise|for|on)\b/i.test(text)){
  const names=namedLots(text,inventory());
  if(names.length>1)throw Error('Several lots match. Send the full address with the update.');
  if(names.length===1)put('address',names[0].addr)
 }
 if(distinct(addresses.map(propertyKey)).length>1||conflicts.has('parcel'))throw Error('I found multiple properties. Send one at a time or use Import daily update in Deal & budget.');
 if(notes.length)put('notes',notes.join('\n'));
 return {values,work,warnings:distinct(warnings)}
}

let undo,previousMatches=[];
const fingerprint=()=>JSON.stringify({...pjState(),chat:null,project:{...s.project,draft:''}});
function sync(){
 controls();changed();pjFlush();renderProjects();renderDeal();
 $('pjDetails').value=pjProject().draft||''
}
function updateWork({kind,scope,co,amount},changes){
 const d=deal();let id=Object.keys(d.scopes).find(k=>d.scopes[k].toLowerCase()===scope.toLowerCase());
 if(!id){id=uid();d.scopes[id]=scope;d.complete=false}
 if(kind==='quote'){
  if(Object.values(d.quotes).some(q=>q[0]===id&&q[1]===co&&q[2]===amount))return;
  d.quotes[uid()]=[id,co,amount,bidRevision(s)];
  changes.push(scope+' quote · '+co+' '+currency(amount)+' (select it in Deal & budget)')
 }else{
  const map=kind==='estimate'?d.est:d.act;
  if(map[id]===amount)return;
  changes.push(scope+' '+kind+' · '+(map[id]!=null?currency(map[id])+' → ':'')+currency(amount));map[id]=amount
 }
}
function applyData(text,{values,work,warnings}){
 const {address,parcel,plan}=values;
 const matches=projects.filter(p=>{
  const m=(p.id===activeId?s:pjMeta(p)).lotMeta;
  return address&&propertyKey(m?.address)===propertyKey(address)||parcel&&m?.parcel===parcel
 });
 if(matches.length>1)throw Error('Multiple projects match. Open the intended one and send only its new fields.');
 const match=matches[0],meta=match&&(match.id===activeId?s:pjMeta(match)).lotMeta;
 if(meta&&(parcel&&meta.parcel&&parcel!==meta.parcel||address&&meta.address&&propertyKey(meta.address)!==propertyKey(address)))throw Error('Parcel and address disagree. Check the property before updating.');
 if(parcel&&!address&&!match&&s.lotMeta.parcel&&s.lotMeta.parcel!==parcel)throw Error('Send the street address with the new parcel number.');
 if(match&&activeId!==match.id){pjOpen(match.id);if(activeId!==match.id)throw Error('Could not open that project.')}
 else if(address&&!match&&s.lotMeta.address)routeProperty(address,parcel);
 // Keep the original thread on its property, even if this message opened another one.
 if(s.project.locked&&['lotW','lotD','zoning','form',...sides].some(k=>k in values))throw Error('Lot locked. Unlock in Plan on lot before changing setbacks or dimensions.');
 const before=structuredClone(pjState()),changes=[];
 const P=pjProject(),m=s.lotMeta;
 function assign(obj,k,value,label=labels[k]||k){
  const old=obj[k];if(String(old??'')===String(value))return;
  obj[k]=value;changes.push(label+' · '+(old!==''&&old!=null?old+' → ':'')+value)
 }
 try{
  for(const k of ['address','parcel','zip','zoning','area','form','ask','sale'])if(k in values)assign(m,k,values[k]);
  if('zoning' in values||'form' in values)delete m.conflict;
  if(address&&/^(New project|Untitled project|Studio house)$/.test(s.title))s.title=P.name=address;
  if(values.notes)assign(P,'notes',distinct([...(P.notes||'').split('\n'),...values.notes.split('\n')]).filter(Boolean).join('\n'));
  for(const k in DEAL_FIELDS)if(k in values)assign(deal(),k,values[k]);
  const size='lotW' in values||'lotD' in values;
  if(s.lot?.poly&&size)warnings.push('Kept the mapped outline. Check dimensions in Lot & site.');
  else for(const key of ['lotW','lotD'])if(key in values)assign(P,key,values[key]);
  const explicit=sides.some(k=>k in values);
  if(explicit){
   P.setbacks??={};
   for(const key of sides)if(key in values)assign(P.setbacks,key,values[key],key+' setback')
  }
  if(size||explicit||'zoning' in values||'form' in values||address){
   const preset=projectPreset(m),old=s.lot;
   const yards=old&&!old.chatPreset?Object.fromEntries(sides.map(k=>[k,old[k]])):preset?{front:preset[0],left:preset[1],right:sidePair(preset)[1],rear:preset[2]}:{};
   Object.assign(yards,P.setbacks);
   if(P.lotW&&P.lotD&&sides.every(k=>Number.isFinite(yards[k]))){
    if(yards.left+yards.right>=P.lotW||yards.front+yards.rear>=P.lotD)throw Error('Setbacks leave no space. Check the lot dimensions before applying this message.');
    if(old){Object.assign(old,yards,{w:+P.lotW,d:+P.lotD});if(sides.every(k=>k in (P.setbacks||{})))delete old.chatPreset}
    else {
     if(!applyLot(+P.lotW,+P.lotD,yards.front,[yards.left,yards.right],yards.rear))throw Error('Check lot dimensions and setbacks.');
     s.lot.chatPreset=!sides.every(k=>k in (P.setbacks||{}))
    }
    if(s.lot.chatPreset)warnings.push('Lot preview uses '+m.zoning+' presets'+(!m.form?' with '+formName(referenceLot(m)?.f)+' from Saved lots':'')+'. Confirm your setbacks.')
    if(m.poly&&!s.lot.poly&&mappedSize(m)?.w===s.lot.w&&mappedSize(m)?.d===s.lot.d)s.lot.poly=structuredClone(m.poly)
   }else if(P.lotW||P.lotD)warnings.push('To draw the site, supply both dimensions plus setbacks or zoning and form district.')
  }
  if(plan&&!(s.layout?.id===plan||P.plan===plan&&m.home?.startsWith(plan+' · '))){
   if(P.drawn||s.layout||edits(s).length){
    assign(P,'plan',plan);
    warnings.push('Kept your edited drawing. Open Floor plan to switch to the selected design.')
   }else{
    const next=alternative(s,plan);check(next);
    changes.push('plan · '+(P.plan?P.plan+' → ':'')+plan);
    s=next;
    if(s.lot&&!s.project.locked)fitReference(s);
    if(!s.layout)warnings.push('Only a concept footprint is available for this plan.');
    if(s.lot)warnings.push(designData(s).fit+'.')
   }
  }
  for(const line of work)updateWork(line,changes);
  if(changes.length){
   lookupGeneration++;$('lsPull').disabled=false;
   pjProject().details=text;
   sync();undo={id:activeId,before,after:fingerprint()};$('pcUndo').hidden=false
  }
 }catch(err){

  s={...before,lots:s.lots,homes:s.homes,customLayouts:s.customLayouts};sync();throw err
 }
 say('me',text);
 const summary=changes.length?'Updated '+s.title+'\n'+changes.join('\n'):'No fields changed.';
 say('bot',[summary,...warnings].join('\n').slice(0,12000));
 status.textContent=changes.length?'Updated '+distinct(changes.map(c=>c.split(' · ')[0].replace(/lot (width|depth)/,'lot size'))).join(', ')+'.':'';
 if(!changes.length)renderProjects()
}
$('pcUndo').onclick=()=>{
 if(!undo||activeId!==undo.id||fingerprint()!==undo.after){status.textContent='The project has changed. Undo skipped to protect newer edits.';$('pcUndo').hidden=true;return}
 const v={...undo.before,chat:s.chat,lots:s.lots,homes:s.homes,customLayouts:s.customLayouts};
 v.project.draft=input.value;undo=null;pjApply(v);sync();say('bot','Undid the last chat update.');results.replaceChildren()
};

// Prefer current project measurements and prices to older library entries.
// Keep saved references separate when the property identity is ambiguous.
function projectLot(v,id){
 const m=v.lotMeta||{},p=v.project||{},l=v.lot;
 return {addr:propName(v),id:m.lotId,pid:id,w:l?.w||p.lotW,d:l?.d||p.lotD,
  shape:l,area:m.area,z:m.zoning,f:m.form,ask:m.ask,sale:m.sale,source:m.source,parcel:m.parcel,
  zip:m.zip,poly:m.poly,mapped:m.mapped,sizeSource:m.sizeSource,conflict:m.conflict,note:referenceLot(m)?.note}
}
function namedLots(text,lots){
 const words=text.toLowerCase().split(/\W+/);
 return lots.filter(l=>propertyKey(l.addr).split(' ').some(w=>w.length>3&&words.includes(w)&&!['house','property','project','street','studios','studio','test','plan','main','new','home','lot','land'].includes(w)))
}
function inventory(){
 const records=projects.map(p=>projectLot(p.id===activeId?s:pjMeta(p),p.id)).filter(x=>x.parcel||x.id||x.w||x.d||x.area||projects.find(p=>p.id===x.pid)?.addr);
 const lots=s.lots.map(l=>{
  const same=records.filter(x=>sameProperty({address:x.addr,parcel:x.parcel},l.addr,l.parcel));
  if(same.length!==1)return {...l,ambiguous:same.length>1};
  const v=same[0];records.splice(records.indexOf(v),1);
  const measured=v.w||v.d||v.shape;
  return {...l,...v,id:l.id,addr:l.addr,w:measured?v.w:l.w,d:measured?v.d:l.d,shape:measured?v.shape:l.shape,z:v.z||l.z,f:v.f||l.f,
    poly:v.poly||l.poly,mapped:v.mapped||l.mapped,source:v.source||l.source,ask:v.ask||l.ask,sale:v.sale||l.sale,parcel:v.parcel||l.parcel,zip:v.zip||l.zip}
 });
 return lots.concat(records)
}
function envelope(h){
 // A conservative outer box includes traced porches and the published footprint.
 const raw=getLayoutRaw(h.id);let w=+h.w,d=+h.d;
 if(raw){
  const layout=expandLayout(raw),v={...initial,layout,w:layout.W,d:layout.D,rooms:summaryRooms(layout)};
  const p=piecesFor(v),rects=p.cond.concat(clearancePorches(v,p.porch));
  const span=i=>Math.max(...rects.map(r=>r[i]+r[i+2]))-Math.min(...rects.map(r=>r[i]));
  w=Math.max(w,span(0));d=Math.max(d,span(1))
 }
 return {...h,w:ft2(w),d:ft2(d),traced:!!raw}
}
function assess(l,homes){
 const out={l,options:[],reason:'',flags:[]},preset=presetFor(l.z,l.f);
 if(l.ambiguous){out.reason='Multiple project records. Check the specific project.';return out}
 if(l.conflict){out.reason='Map and saved zoning disagree. Confirm zoning and district.';return out}
 if(l.bundle||/listed together|two parcels|multiple parcels/i.test([l.note,l.size].join(' ')))out.flags.push('Bundled listing · one parcel checked');
 if(/corner/i.test([l.note,l.size].join(' ')))out.flags.push('Corner lot · verify both street setbacks');
 if(!(l.w>0&&l.d>0)){out.reason=(l.lookupError?l.lookupError+'. ':'')+'Need '+[!+l.w?'width':'',!+l.d?'depth':''].filter(Boolean).join(' and ')+(l.area?' · '+fmt(l.area)+' ft² alone is insufficient.':'.');return out}
 if(!l.shape&&!preset){out.reason='Need setbacks or confirmed zoning and form district.';return out}
 const yard=l.shape||{w:l.w,d:l.d,poly:l.poly,left:preset[1],right:sidePair(preset)[1],front:preset[0],rear:preset[2]};
 if(!sides.every(k=>Number.isFinite(yard[k])&&yard[k]>=0)){out.reason='Check setbacks.';return out}
 const poly=!!yard.poly;
 const rects=poly?lotMask(yard).rects:[[l.w-yard.left-yard.right,l.d-yard.front-yard.rear]];
 out.basis=poly?'mapped outline':l.shape&&!yard.chatPreset?'saved setbacks':'preset setbacks';
 out.yards='Setbacks in ft · front '+yard.front+' · left '+yard.left+' · right '+yard.right+' · rear '+yard.rear;
 if(preset&&(l.w<preset[4]||(l.area||l.w*l.d)<preset[3]))out.flags.push('Below preset minimum lot size or width');
 if(/assum|reported by listing/i.test(l.source||''))out.flags.push('Confirm zoning');
 for(const h of homes){
  if(!(h.w>0&&h.d>0))continue;
  for(const turn of [false,true]){
   const [w,d]=turn?[h.d,h.w]:[h.w,h.d];
   let best;
   for(const [W,D] of rects){
    if(w>W+1e-6||d>D+1e-6)continue;
    const slack=Math.min(W-w,D-d);
    if(!best||slack>best.slack)best={h,turn,slack,w,d,W,D}
   }
   if(best){out.options.push(best);break}
  }
 }
 out.options.sort((a,b)=>Number(a.turn)-Number(b.turn)||b.slack-a.slack||Number(b.h.traced)-Number(a.h.traced)||String(a.h.id).localeCompare(String(b.h.id)));
 if(!out.options.length)out.reason='No matching footprint clears '+(poly?'the mapped setbacks':rects[0].map(ft2).join(' × ')+' ft')+'.';
 return out
}
const el=(type,txt,cls)=>{const e=document.createElement(type);if(cls)e.className=cls;e.textContent=txt;return e};
function openLot(l){
 if(l.pid&&l.pid!==activeId)pjOpen(l.pid);
 else if(l.pid===activeId)return;
 else {
  const ref=s.lots.find(x=>x.id===l.id);
  if(!ref||l.ambiguous){status.textContent='Select a specific property in Projects.';return}
  selectLot(ref)
 }
 resetResults();renderProjects();renderChat();status.textContent='Opened '+propName(s)+'.'
}
// Fetch only public parcel identifiers. No project notes, offers or budget leave the app.
async function parcelQuery(service,where,outFields,signal){
 const params=new URLSearchParams({f:'json',where,outFields,returnGeometry:'true',outSR:'2246',resultRecordCount:'20'});
 const url=LOJIC+service+'/query?'+params;
 const response=await fetch(url,{signal,credentials:'omit',referrerPolicy:'no-referrer'});
 if(!response.ok)throw Error('LOJIC unavailable');
 const data=await response.json();
 if(data.error||data.exceededTransferLimit||!Array.isArray(data.features))throw Error('LOJIC returned an incomplete record');
 return data.features
}
function mappedSize(l){
 const poly=l.poly;
 if(!poly||poly.length<3)return null;
 const w=ft2(Math.max(...poly.map(p=>p[0]))),d=ft2(Math.max(...poly.map(p=>p[1])));
 if(!(w>=10&&d>=10&&w<=5000&&d<=5000&&Math.abs(polyArea(poly))>=200))return null;
 return {...l,w,d,poly,mapped:true}
}
async function readParcel(l,signal){
 const address=normAddress(l.addr||''),parcel=String(l.parcel||'').toUpperCase();
 if(parcel&&!/^[A-Z0-9-]{4,30}$/.test(parcel))throw Error('Check parcel ID');
 const useAddress=/^\d+[A-Z]?\s+[A-Z0-9 .'-]+$/.test(address);
 if(!useAddress&&!parcel)throw Error('Need a street address or parcel ID');
 const variants=distinct([address,address.replace(/^(\d+[A-Z]?\s+.+?)\s+(\d+)\s+(RD|ST|LN|AVE|DR|PIKE|CT|WAY)\b/,'$1 NO $2 $3')]);
 const where=useAddress?variants.map(a=>"FULL_ADDRESS = '"+a+"'").join(' OR '):"PARCELID = '"+parcel+"'";
 const hits=await parcelQuery('OpenDataAddresses/MapServer/0',where,'FULL_ADDRESS,PARCELID,ZIPCODE,ZONING_CODE,DISTRICT_ABBR',signal);
 const exact=hits.filter(f=>!useAddress||propertyKey(f.attributes.FULL_ADDRESS)===propertyKey(l.addr));
 if(useAddress&&!exact.length&&!parcel)throw Error('No exact address match. Supply a parcel ID');
 const ids=distinct(exact.map(f=>String(f.attributes.PARCELID||'').trim().toUpperCase()));
 if(ids.length>1||parcel&&ids.length&&ids[0]!==parcel)throw Error('Conflicting parcels');
 const id=ids[0]||parcel;
 if(!/^[A-Z0-9-]{4,30}$/.test(id))throw Error('Parcel ID missing');
 const a=exact[0]?.attributes||{},point=exact[0]?.geometry;
 if(l.zip&&a.ZIPCODE&&String(a.ZIPCODE)!==String(l.zip))throw Error('ZIP differs from saved lot');
 const rows=await parcelQuery('OpenDataPVA/MapServer/1',"PARCELID = '"+id+"'",'PARCELID,SHAPE.AREA',signal);
 if(rows.length!==1||String(rows[0].attributes.PARCELID).toUpperCase()!==id)throw Error('Parcel outline not uniquely matched');
 const rings=rows[0].geometry?.rings;
 if(rings?.length!==1)throw Error('Check missing or multipart boundary');
 const fp=Number.isFinite(point?.x)&&Number.isFinite(point?.y)?[point.x,point.y]:null;
 const poly=parcelPoly(rings,fp),area=+rows[0].attributes['SHAPE.AREA'];
 const record=mappedSize({poly,parcel:id,z:normZone(a.ZONING_CODE),f:a.DISTRICT_ABBR?.trim()||'',zip:a.ZIPCODE||'',
  area:area>0?ft2(area):undefined,source:'LOJIC parcel map · '+new Date().toISOString().slice(0,10)});
 if(!record)throw Error('Boundary needs review');
 return record
}
function fillLot(l,record){
 const out={...l};
 for(const key of ['parcel','zip','area','z','f'])if(!out[key]&&record[key])out[key]=record[key];
 if(l.z&&record.z&&l.z!==record.z||l.f&&record.f&&l.f!==record.f)out.conflict=true;
 if(l.w&&Math.abs(l.w-record.w)>.05||l.d&&Math.abs(l.d-record.d)>.05)
  throw Error('Saved dimension disagrees with the map');
 if(!l.w)out.w=record.w;
 if(!l.d)out.d=record.d;
 out.mapped=!!record.mapped;
 out.sizeSource=record.sizeSource||record.source;
 out.size=out.w+' × '+out.d+' ft'+(out.mapped?' · map estimate':'')+(l.size?' · '+l.size:'');
 const preset=presetFor(out.z,out.f);
 if(record.shape&&!record.shape.chatPreset)out.shape=structuredClone(record.shape);
 if(record.poly)out.poly=record.poly;
 if(!out.shape&&preset&&out.w>0&&out.d>0){
  const [left,right]=sidePair(preset),front=preset[0],rear=preset[2];
  if(out.w>left+right&&out.d>front+rear)out.shape={w:out.w,d:out.d,front,rear,left,right,x:left,y:front,poly:out.poly,chatPreset:true}
 }
 return out
}
function storeSize(l){
 const ref=s.lots.find(x=>x.id===l.id&&propertyKey(x.addr)===propertyKey(l.addr));
 if(ref&&(!ref.w||!ref.d)&&(!ref.parcel||ref.parcel===l.parcel)){
  const fresh=fillLot(ref,l);
  for(const k of ['w','d','size','mapped','sizeSource','shape','poly','parcel','zip','area','z','f','conflict'])if(fresh[k]!=null)ref[k]=fresh[k]
 }
 if(l.pid){
  const p=projects.find(p=>p.id===l.pid);
  if(!p)return;
  const v=l.pid===activeId?s:pjMeta(p),m=v.lotMeta,P=v.project;
  if(!P||!m||v.lot||P.lotW&&P.lotD||m.parcel&&l.parcel&&m.parcel!==l.parcel)return;
  P.lotW||=l.w;P.lotD||=l.d;
  for(const [key,val] of Object.entries({parcel:l.parcel,area:l.area,zip:l.zip,form:l.f,zoning:l.z,poly:l.poly,sizeSource:l.sizeSource}))if(!m[key]&&val)m[key]=val;
  if(l.mapped)m.mapped=true;
  if(l.conflict)m.conflict=true;
  if(l.shape&&!l.conflict){
   v.lot=structuredClone(l.shape);
   Object.assign(v.lot,P.setbacks||{});
   if(v.lot.left+v.lot.right>=v.lot.w||v.lot.front+v.lot.rear>=v.lot.d)delete v.lot;
   else if(currentFootprintFor(v)){
    const at=bestPlacement(v);if(at)[v.lot.x,v.lot.y]=at
   }
  }
  if(l.pid===activeId)controls();
  else{p.state=JSON.stringify(v);p.updated=Date.now();pjSaveLocal();pjCloud(p)}
 }
}
let pendingLookup;
function stopLookup(){
 pendingLookup?.abort();pendingLookup=null;
 $('lsStop').hidden=true;
}
function lotSignature(){
 const m=s.lotMeta,p=s.project;
 return JSON.stringify([activeId,m.address,m.parcel,m.zoning,m.form,p.lotW,p.lotD,p.setbacks,s.lot,lookupGeneration])
}
async function completeSizes(text,all,targets){
 const group=new AbortController(),stamp=lotSignature(),owner=s,library=s.lots;
 const live=()=>pendingLookup===group&&owner===s&&library===s.lots&&stamp===lotSignature();
 const queue=targets.filter(l=>!l.ambiguous&&(!l.w||!l.d)&&(l.parcel||/^\d+[a-z]?\s/i.test(l.addr)));
 if(!queue.length)return;
 pendingLookup=group;$('lsStop').hidden=false;
 const total=queue.length,done=[],failed=[];
 async function search(){
  while(queue.length&&live()){
   const l=queue.shift();
   status.textContent='Checking '+total+' missing lot sizes · '+(done.length+failed.length)+' checked';
   try{
    const ref=referenceLot({address:l.addr,parcel:l.parcel});
    const local=ref?.w&&ref.d?ref:mappedSize(l);
    const record=local||await readParcel(l,AbortSignal.any([group.signal,AbortSignal.timeout(8500)]));
    done.push([l,fillLot(l,record)])
   }catch(err){failed.push([l,err.name==='TypeError'||err.name==='TimeoutError'?'LOJIC unavailable':err.message])}
  }
 }
 try{
  await Promise.all([search(),search(),search()]);
  if(!live())return;
  const canUndo=undo?.id===activeId&&undo.after===fingerprint()&&!$('pcUndo').hidden;
  for(const [l,updated] of done){
   try{storeSize(updated);Object.assign(l,updated)}
   catch{failed.push([l,'Check conflicting saved dimensions'])}
  }
  for(const [l,error] of failed)l.lookupError=error;
  if(done.length){changed();pjFlush();renderProjects();if(!$('deal').hidden)renderDeal()}
  results.replaceChildren();
  showMatches(text,all,targets,true);
  const msg=[done.length?'Found '+done.length+' lot size'+(done.length===1?'':'s')+' from saved records or LOJIC.':'',failed.length?'Unresolved · '+failed.slice(0,4).map(([l])=>l.addr).join(', ')+'. Check the address or enter a parcel ID.':''].filter(Boolean).join(' ');
  status.textContent=msg;
  if(canUndo)undo.after=fingerprint()
 }finally{if(pendingLookup===group)stopLookup()}
}
$('lsStop').onclick=()=>{if(chatCtl){chatCtl.abort();return}stopLookup();status.textContent='Stopped. Saved dimensions are unchanged.'};
function showMatches(text,all,completed=null,refresh=false){
 const lower=text.toLowerCase(),ids=wordIds(text),lots=inventory();
 const byAddress=lots.filter(l=>lower.includes(l.addr.toLowerCase())||text.match(ADDR_RE)&&propertyKey(text.match(ADDR_RE)[0])===propertyKey(l.addr));
 const named=namedLots(text,lots);
 const given=text.match(ADDR_RE)?.[0];
 const target=completed|| (byAddress.length?byAddress:given?[{addr:given}]:named.length?named:all?lots:[projectLot(s,activeId)]);
 const bed=lower.match(/\b(\d+)[ -]?(?:bed(?:room)?s?|bd|br)\b/);
 const cap=lower.match(/(?:under|below|up to|max(?:imum)?|less than)\s*\$?([\d,.]+[km]?)/);
 const limit=cap?mny(cap[1]):null;
 const units=/duplex|two[- ]unit|2[- ]unit/.test(lower)?2:/single[- ]family/.test(lower)?1:0;
 const specific=/this (?:plan|home|design)|my current (?:plan|home)/.test(lower)?s.project.plan:'';
 if(!specific&&/this (?:plan|home|design)|my current (?:plan|home)/.test(lower)&&!ids.length){say('bot','Select a plan or send its plan ID first.');return}
 const homes=(ids.length?ids:allHomes()).filter(h=>(!specific||h.id===specific)&&(!bed||+h.beds===+bed[1])&&(!units||+h.units===units)).map(envelope);
 if(!homes.length){say('bot','No saved plan matches those filters. Beds are counted across the whole home.');return}
 const rows=target.filter(l=>limit==null||mny(l.ask)!=null&&mny(l.ask)<=limit).map(l=>assess(l,homes));
 if(!rows.length){say('bot',limit==null?'There are no saved lots yet. Send the address and lot dimensions.':'No lot has a known asking price within that limit.');return}
 const cheap=/cheapest|lowest price|least expensive/.test(lower);
 const cost=r=>mny(r.l.ask)??Infinity;
 const priceOrder=(a,b)=>cost(a)-cost(b);
 rows.sort((a,b)=>cheap?priceOrder(a,b):Number(!a.options.length)-Number(!b.options.length)||
  a.flags.length-b.flags.length||Number(!!a.options[0]?.turn)-Number(!!b.options[0]?.turn)||
  b.options.length-a.options.length||(b.options[0]?.slack||0)-(a.options[0]?.slack||0)||priceOrder(a,b));
 const pairs=rows.flatMap(r=>r.options.length?r.options.slice(0,rows.length===1?homes.length:1).map(o=>({...r,o})):[r]);
 previousMatches=pairs;
 const good=rows.filter(r=>r.options.length),first=pairs.find(r=>r.o);
 const title=cheap?'Sorted by asking price.':first?'Start with '+first.l.addr+' · '+first.o.h.id+'.':'No confirmed footprint match.';
 const reason=rows.length===1?rows[0].options.length+' of '+homes.length+' footprints fit.':good.length+' of '+rows.length+' lots have a candidate across '+homes.length+' plans.';
 const message=title+' '+reason+(first?.yards?'\n'+first.yards+'. '+first.o.w+' × '+first.o.d+' ft within '+ft2(first.o.W)+' × '+ft2(first.o.D)+' ft.'+(first.o.turn?' Requires a quarter turn.':''):'')+'\n'+(cheap?'': 'Ranked by lot issues, orientation, number of fits and extra space. ')+
  'Includes known porches. Verify frontage, zoning and access before pricing.';
 if(refresh&&s.chat.at(-1)?.who==='bot'&&s.chat.at(-1).comparison){
  s.chat.at(-1).text=message;persist();renderChat()
 }else{say('bot',message);s.chat.at(-1).comparison=true}
 let shown=0;
 const more=pmBtn('Show more',false,draw);
 function draw(){
  more.remove();
  for(const r of pairs.slice(shown,shown+4)){
   const {l,o}=r,card=el('article','','pcRow'),line=el('div','','pcActions');
   const money=mny(l.ask);
   card.append(el('strong',l.addr+' · '+(money==null?'Ask unknown':currency(money))));
   if(l.w&&l.d)card.append(el('small',l.w+' × '+l.d+' ft lot'+(l.mapped?' · LOJIC map estimate · verify frontage':'')+(l.z?' · '+l.z:'')));
   if(o){
    const thumbnail=galleryThumb(o.h.id);
    if(thumbnail){const im=new Image();im.alt='';im.src=thumbnail;im.loading='lazy';im.onerror=()=>im.remove();card.prepend(im)}
    card.append(el('div',o.h.id+' · '+(o.h.units>1?o.h.units+' units':'Single family')+' · '+o.w+' × '+o.d+' ft'+(o.turn?' · requires 90° turn':' · original orientation')));
    card.append(el('small',ft2(o.W)+' × '+ft2(o.D)+' ft available · '+r.basis+' · '+ft2(o.slack)+' ft spare on tighter axis'+(rows.length>1?' · '+r.options.length+' choices':'')));
    if(!o.h.traced)card.append(el('small','Footprint only. No traced floor plan.'));
    if(galleryFor(o.h.id).length)line.append(pmBtn('View drawings',false,()=>openGallery(o.h.id,'plan',l.pid!==activeId)));
   }else card.append(el('div',r.reason));
   if(r.yards)card.append(el('small',r.yards,'refMatch'));
   if(r.flags.length)card.append(el('small',r.flags.join(' · '),'pcFlag'));
   if(o&&!l.ambiguous&&(l.pid||l.id))line.prepend(pmBtn('Place '+o.h.id,true,()=>{if(l.pid!==activeId)openLot(l);if(l.pid===activeId||sameProperty(s.lotMeta,l.addr,l.parcel))placeReference(o.h.id,o.turn)}));
   if(l.pid!==activeId&&!l.ambiguous&&(l.pid||l.id))line.append(pmBtn('Open lot',false,()=>{openLot(l);submit('Which plans fit this lot?')}));
   else if(l.pid===activeId&&!o&&s.lot)line.append(pmBtn('Special render',false,()=>pageButton('render').click()));
   if(line.childElementCount)card.append(line);
   results.append(card);shown++
  }
   if(shown<pairs.length){more.textContent='Show more ('+(pairs.length-shown)+')';results.append(more)}
 }
 draw()
 $('lsChat').scrollTop=$('lsChat').scrollHeight;
 if(!completed)completeSizes(text,all,rows.map(r=>r.l)).catch(()=>{status.textContent='Could not finish the map check. Review lot details.'})
}

function resetResults(){
 stopLookup();
 results.replaceChildren();previousMatches=[];status.textContent='';$('pcUndo').hidden=true
}
function summarize(){
 const m=s.lotMeta,p=s.project,r=dealCalc(structuredClone(s));
 const need=[!m.address&&'address',!p.lotW&&'lot width',!p.lotD&&'lot depth',!m.zoning&&'zoning',!m.form&&'form district',!p.plan&&'plan'].filter(Boolean);
 return [propName(s)+' · '+(p.plan||'No plan selected'),
  'Asking '+musd(mny(m.ask))+' · resale '+musd(mny(m.sale))+' · priced work '+musd(r.priced),
  r.profit!=null?'Profit '+musd(r.profit)+' · ROI '+mpct(r.roi):'Profit and ROI are incomplete.',
  need.length?'Project needs '+need.join(', ')+'.':'',
  r.missing.length?'Budget needs '+r.missing.join(', ')+'.':'',
  s.lot&&currentFootprintFor(s)?designData(s).fit+'.':'',
  Object.keys(s.deal?.quotes||{}).length?'Compare contractor bids in Deal & budget.':''
 ].filter(Boolean).join('\n')
}
function submit(raw,fromBox=false){
 const text=raw.trim();if(!text)return;
 const lower=text.toLowerCase(),prior=previousMatches;
 resetResults();
 if(fromBox){input.value='';pjProject().draft=''}
 const ask=/^(?:please\s+)?(?:who|how|what|where|why|when|which|can|could|should|would|is|do|does|will|tell|show|compare|pull|rank|find|recommend|suggest|give|list|check|review|are|if|suppose|don['’]t|do not)\b/i.test(text)||text.endsWith('?');
 const compare=/\b(?:best|fit|fits|match|matches|recommend\w*|suggest\w*|cheapest|compare|rank|saved lots?|my lots?|which plans?|which homes?|which lots?|lot list|pull up my|show my plans|duplex\w*)\b/i.test(text);
 const portfolio=/\b(?:my lots?|all lots?|saved (?:lots?|properties|parcels?)|vacant (?:land|lots?)|lots|properties|portfolio|cheapest|which lot|best lot|my land|all parcels)\b/i.test(text);
 const otherLot=/^(?:open|load|use|switch to|pull up)\s+(?:the )?(?:saved )?(?:lot )?(.+?)\.?$/i.exec(text);
 const numbered=lower.match(/^(?:open|use|load|show) (?:the )?(?:lot |option |#)?(first|second|third|\d{1,2})(?: one)?$/);
 try{
  if(/^(?:please )?(?:reset|clear)(?: this| my| the)? project[.!]?$/i.test(text)){pjClear();return}
  if(/^(?:please )?(?:reset|clear|restart)(?: this| my| the)? (?:floor )?plan[.!]?$/i.test(text)){pjRestartPlan();return}
  if(/^(?:open |show |start )?(?:the )?(?:special render|3d studio|custom render)(?:ing)?[.!]?$/i.test(text)){pageButton('render').click();return}
  if(/^(?:open |show )?(?:the )?(?:original )?cottage duplex(?: model)?[.!]?$/i.test(text)){$('rdCottage').click();return}
  const request=lower.replace(/^please /,'');
  const place=/^(?:put|place|use|add|apply|load|show)\b/.test(request)&&!/[;$\n?]/.test(request);
  const ids=wordIds(text);
  const best=place&&/\b(best|first|top|recommended)\b/.test(request)&&/\b(plan|home|fit|house|match)\b/.test(request);
  const explicit=place&&ids.length===1&&/\b(?:place|put|on|onto|lot|parcel)\b/.test(request);
  if(explicit||best){
   const address=text.match(ADDR_RE)?.[0];
   const lots=inventory(),matches=address?lots.filter(l=>propertyKey(l.addr)===propertyKey(address)):namedLots(text,lots);
   if(matches.length>1||matches[0]?.ambiguous)throw Error('Choose one lot by full address first.');
   if(address&&!matches.length)throw Error('Send the new address first so I can look up that lot.');
   if(matches[0]&&matches[0].pid!==activeId)openLot(matches[0]);
   if(!matches.length&&/\b(?:on|onto)\s+(?!this |my |the (?:current )?lot|lot\b|current lot)/i.test(request))throw Error('I could not match the lot. Use its full address.');
   if(explicit){say('me',text);placeReference(ids[0].id);return}
   // Recheck the current yards before applying a previous suggestion.
   const candidates=allHomes().filter(h=>!request.includes('duplex')||h.units===2);
   const choices=assess(projectLot(s,activeId),candidates.map(envelope)).options;
   const suggested=prior.find(r=>r.o&&r.l.pid===activeId)?.o;
   const rec=choices.find(o=>o.h.id===suggested?.h.id)||choices[0];
   say('me',text);
   if(!rec){showMatches('Which plans fit this lot?',false);return}
   placeReference(rec.h.id,rec.turn);return
  }
  const intro=/^(?:here(?: is|'s)|this is|check out|look at|i have|i found|consider)\b/i.test(text);
  if(intro&&!/[$=;]|\b(?:asking|arv|sale|offer|closing|quote|\d+ *[x×] *\d+)\b/i.test(text)){
   const addr=text.match(ADDR_RE)?.[0],lots=inventory();
   const hits=addr?lots.filter(l=>propertyKey(l.addr)===propertyKey(addr)):namedLots(text,lots);
   if(hits.length>1||hits[0]?.ambiguous)throw Error('More than one property matches. Enter a full address and parcel ID.');
   if(hits.length===1){openLot(hits[0]);say('me',text);showMatches(text,false);return}
  }
  if(numbered&&prior.length){
   const n=({first:1,second:2,third:3})[numbered[1]]||+numbered[1],pick=prior[n-1];
   if(!pick)throw Error('Choose one of the listed options.');
   if(pick.l.pid!==activeId)openLot(pick.l);
   if(pick.o&&lower.startsWith('use'))placeReference(pick.o.h.id,pick.o.turn);
   else showMatches('Which plans fit this lot?',false);
   return
  }
  if(otherLot&&!wordIds(text).length&&!/[,;:=$\n]/.test(text)&&!ask){
   const name=propertyKey(otherLot[1]),hits=inventory().filter(l=>propertyKey(l.addr).includes(name));
   if(hits.length===1){openLot(hits[0]);say('me',text);showMatches('Which plans fit this lot?',false);return}
   if(hits.length>1)throw Error('Several lots match. Send the full saved address.')
  }
  const readOnly=ask||/^(?:summary|status|missing|help|saved lots|best fit|roi|profit|budget|recommendations?)\b/i.test(text)||compare&&!/[$:=\n,]|\b(?:update|set|use|build|asking|lot is|lot \d+|price|sale|arv)\b/i.test(text);
  if(!readOnly){
   const parsed=parse(text);
   if(Object.keys(parsed.values).length||parsed.work.length||parsed.warnings.length){
    applyData(text,parsed);
    if(compare||parsed.values.address||parsed.values.lotW||parsed.values.lotD||parsed.values.parcel||s.lotMeta.address&&(parsed.values.ask||!pjProject().lotW||!pjProject().lotD))showMatches(compare?text:'Which plans fit this lot?',compare&&portfolio);
    return
   }
  }
  say('me',text);
  if(prior.length&&/^(?:why|explain|how did you)/i.test(text)){
   const top=prior.find(x=>x.o);
   if(top){
    const {l,o}=top;
    say('bot',l.addr+' · '+o.h.id+' uses '+o.w+' × '+o.d+' ft inside '+ft2(o.W)+' × '+ft2(o.D)+' ft. That leaves '+ft2(o.W-o.w)+' ft across and '+ft2(o.D-o.d)+' ft in depth. '+(o.turn?'A quarter turn is required. ':'The original orientation works. ')+top.flags.join('. ')+ ' This is a geometry check only.');
    previousMatches=prior;return
   }
  }
  if(prior.length&&/^(?:only |just |what about |show me |how about )?(?:duplex|single.family|\d+[- ]?bed|under \$|cheapest)/i.test(text)){
   const targets=[...new Map(prior.map(x=>[x.l.pid||x.l.id||x.l.addr,x.l])).values()];
   showMatches(text,false,targets);return
  }
  if(/\b(?:missing|gaps?|need(?:ed)?|summary|status|budget|profit|roi|costs?|returns?|numbers|asking price|resale|worth|next steps?|what next)\b/i.test(text)&&!compare){say('bot',summarize());return}
  if(compare||portfolio||/\b(?:lot size|lot dimensions|how big|tell me about|show me|what about|this lot|my lot|vacant lot)\b/i.test(text)&&!/(?:room|floor)/i.test(text)){
   showMatches(text,portfolio||(!s.lot&&!s.project.lotW&&!s.project.lotD&&!s.lotMeta.address&&!/this lot|current lot/.test(lower)));return
  }
  if(/\bsetbacks?\b/.test(lower)){say('bot',s.lot?'Current setbacks in feet · '+sides.map(k=>k+' '+s.lot[k]).join(', '):setbackSummary());return}
  if(/\b(?:room sizes|room dimensions)\b/.test(lower)){say('bot',roomReport());return}
  if(/(?:review the plan|what would you change)/.test(lower)){say('bot',suggestions());return}
  if(!readOnly&&/^(?:rotate|mirror|rename|flip|center|make|add|remove|bigger|smaller|save this lot|save the lot|save this plan|look it up|place it best)\b/i.test(text)&&!/[\n;$]/.test(text)){
   const answer=reply(text);if(answer)say('bot',answer);renderProjects();return
  }
  // Inside Claude, anything the local rules do not settle goes to the model the user picked, with the project record and drawing tools.
  if(typeof sampleFn!=='undefined'&&sampleFn&&claudeChat){askClaude(text);return}
  say('bot','I can compare saved lots, filter for a duplex or bedroom count, check your budget and apply labeled details. Try “Which of my lots fit 52401WM?” or “Lot 60 × 140 ft, R-5, form N, asking $38k, ARV $245k”. For a bid, send “Quote framing / Oak Builders $12,500”.')
 }catch(err){
  say('bot',err.message||'Check the details and try again.');
  if(fromBox){input.value=text;pjProject().draft=text;persist()}
 }finally{
  if(!input.value)input.style.height='';
  pjFlush();renderChat()
 }
}
$('pjFill').onclick=()=>submit(input.value,true);
input.onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();$('pjFill').click()}};
input.addEventListener('input',()=>{input.style.height='auto';input.style.height=Math.min(220,Math.max(input.scrollHeight,68))+'px'});
document.querySelectorAll('[data-ask]').forEach(b=>b.onclick=()=>submit(b.dataset.ask));
$('lsClear').onclick=()=>{s.chat=[];resetResults();persist();renderChat()};
// The picker and chat use the same setback screen with the same porch allowance.
const envelopes=new Map();
window.referenceFit=h=>{
 if(!s.lot)return 'unknown';
 const key=JSON.stringify([h.id,h.w,h.d]);
 if(!envelopes.has(key))envelopes.set(key,envelope(h));
 const screen=assess(projectLot(s,activeId),[envelopes.get(key)]);
 const pick=screen.options[0];
 return pick?(pick.turn?'turn':'fits'):screen.yards?'no':'unknown'
};
window.resetProjectChat=()=>{undo=null;resetResults()};
const previousRender=renderProjects;
let resultOwner=activeId;
renderProjects=function(){
 if(activeId!==resultOwner){resetResults();resultOwner=activeId}
 previousRender();
 if(undo?.id!==activeId)$('pcUndo').hidden=true;
 if(!$('projects').hidden)renderChat()
};
renderProjects()
})();

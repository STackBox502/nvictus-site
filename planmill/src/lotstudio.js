/* Lot studio · Louisville lot intake, saved lots, saved homes and a lot assistant.
   Loads after planmill.js and shares its state object `s`, persist(), render(), catalog and helpers. */
'use strict';
const LS_VERSION=1;
// Louisville Metro Land Development Code, read 2026-12-10. N = Table 5.3.1 Neighborhood form district, TN = Table 5.2.2 Traditional Neighborhood.
// [front, side, rear, minimum lot sq ft, minimum lot width, note]
const LDC={
 N:{'R-1':[15,15,25,40000,150,'Side yards total 45 ft.'],'R-2':[15,10,25,20000,100,'Side yards total 30 ft.'],'R-3':[15,7.5,25,12000,75,'Side yards total 22.5 ft.'],'R-4':[15,5,25,9000,60,'Lots created before Aug 22, 2000: 6 ft sides, 18 ft total.'],'R-5':[15,5,25,6000,50,''],'R-5A':[15,5,25,6000,50,''],'R-5B':[15,3,25,6000,30,''],'R-6':[15,3,25,6000,25,''],'R-7':[15,3,15,6000,25,'Height 45 ft.'],'R-8A':[15,3,15,6000,25,'Height 45 ft.'],'U-N':[15,3,6,2500,18,'1,500 sq ft if attached.']},
 TN:{'R-1':[15,15,5,40000,100,''],'R-2':[15,10,5,20000,75,''],'R-3':[15,6,5,12000,60,''],'R-4':[15,5,5,9000,60,'Maximum front setback 25 ft.'],'R-5':[15,3,5,6000,35,'Maximum front 25 ft; street side 3 ft.'],'R-5A':[15,3,5,4500,35,'Maximum front 25 ft; 0 ft side if attached.'],'R-5B':[15,3,5,4500,35,'Maximum front 25 ft; 0 ft side if attached.'],'R-6':[15,3,5,4500,35,'Maximum front 25 ft; 0 ft side if attached.'],'R-7':[15,0,5,4500,25,'Side 5 ft only beside single-family; height 45 ft.'],'R-8A':[15,0,5,4500,25,'Side 5 ft only beside single-family; height 45 ft.'],'U-N':[15,3,5,2500,25,'18 ft width if attached.']}
};
const ZONES=Object.keys(LDC.N);
const FORMS={N:'Neighborhood',TN:'Traditional Neighborhood',TNZD:'Traditional Neighborhood Zoning District',VC:'Village Center',TMC:'Traditional Marketplace Corridor',TW:'Traditional Workplace',SMC:'Suburban Marketplace Corridor',SW:'Suburban Workplace',RC:'Regional Center',TC:'Town Center',C:'Campus',D:'Downtown',CFD:'Campus'};
const formName=f=>FORMS[f]||f||'unknown';
const presetFor=(z,f)=>LDC[f]?.[z]||null;
// Table 5.3.1 sets a minimum each side and a total for R-E to R-3; the larger yard goes on the right until a survey says which side.
const sidePair=p=>{const tot=+((String(p[5]||'').match(/total ([\d.]+)/)||[])[1]||0);return [p[1],Math.max(p[1],ft2(tot-p[1]))]};
const normZone=z=>{if(!z)return '';z=String(z).toUpperCase().replace(/\s+/g,'');if(/^[RU][A-Z0-9]/.test(z)&&!z.includes('-'))z=z[0]+'-'+z.slice(1);return z};
// Lot references Chris recorded on 2026-12-02 and 2026-12-03 (Clayton vs Stick sheet, Lot Deal Packages doc). Prices are listing claims; sale prices are his estimates.
const SEED_LOTS=[
 {addr:'6807 Sylvania 4 Rd',zip:'40258',size:'61.1 × 284.3 ft',w:61.1,d:284.3,ask:'$35,000',sale:'$235,000',tag:'28-ft house needs a side-yard variance',note:'LOJIC: 6807 SYLVANIA NO 4 RD, parcel 114100520271, R-1, Neighborhood form district. Parcel outline about 61.1 × 284.3 ft (16,907 sq ft), slightly out of square. Lot is well under the R-1 minimum (40,000 sq ft, 150 ft wide), so it builds only as a nonconforming lot of record: confirm with Planning & Design. R-1 side yards (15 ft minimum, 45 ft total) leave about 16 ft of buildable width, so as zoned only the 15-ft-wide plans fit; a 28-ft house needs a side-yard variance (15 ft each side leaves about 31 ft). Confirm sewer at the street.',z:'R-1',f:'N',source:'LOJIC parcel outline 12/10/2026'},
 {addr:'7611 Virginia Ave',zip:'40258',size:'32 × 171 ft',w:32,d:171,ask:'$38,000',sale:'$255,000',tag:'Narrow · stick plan',note:'32 ft wide. A 28-ft double-section fails side yards. A narrow stick plan is the clean path.',z:'R-5',f:'N',source:'Lot comparison sheet · zoning assumed'},
 {addr:'8209 Roseborough Rd',zip:'40228',size:'10,018 sq ft corner',w:0,d:0,area:10018,ask:'$89,000',sale:'$360,000',tag:'Check',note:'Corner lot: both street faces count as front. Highest sale price; plan 1,550 to 1,700 sq ft.',z:'R-4',f:'N',source:'Lot comparison sheet · zoning assumed'},
 {addr:'1917 Riva Ridge Rd',zip:'40214',size:'1.38 ac',w:0,d:0,area:60113,ask:'$39,000',sale:'$260,000',tag:'Room for any set',note:'Confirm sewer vs septic and driveway length. A possible lot split is not modeled.',z:'R-4',f:'N',source:'Lot comparison sheet · zoning assumed'},
 {addr:'525 Candlelight Ln',zip:'40214',size:'1.6 ac',w:0,d:0,area:69696,ask:'$39,900',sale:'$260,000',tag:'Room for any set',note:'Confirm sewer vs septic and driveway length.',z:'R-4',f:'N',source:'Lot comparison sheet · zoning assumed'},
 {addr:'13512 N Blakely Ln',zip:'40272',size:'60 × 336 ft',w:60,d:336,ask:'$39,900',sale:'$260,000',tag:'Fits a double-section',note:'336 ft deep: confirm sewer and utility run length.',z:'R-4',f:'N',source:'Lot comparison sheet · zoning assumed'},
 {addr:'0 Sanders Ln',zip:'40216',size:'8,276 sq ft',w:0,d:0,area:8276,ask:'$30,000',sale:'$245,000',tag:'Check',note:'Unaddressed lot. Confirm frontage width, street access and utilities before anything else.',z:'R-5',f:'N',source:'Lot comparison sheet · zoning assumed'},
 {addr:'5312 Euclid Ave',zip:'40272',size:'0.46 ac',w:0,d:0,area:20038,ask:'$45,000',sale:'$260,000',tag:'Fits either',note:'0.46 ac fits either build. Confirm sewer.',z:'R-4',f:'N',source:'Lot comparison sheet · zoning assumed'},
 {addr:'8410 Arnoldtown Rd',zip:'40214',size:'2.04 ac',w:0,d:0,area:88862,ask:'$39,000',sale:'$260,000',tag:'Room for any set',note:'Confirm sewer vs septic and driveway length.',z:'R-4',f:'N',source:'Lot comparison sheet · zoning assumed'},
 {addr:'6313 Utica Rd',zip:'40214',size:'9,583 sq ft irregular',w:0,d:0,area:9583,ask:'$59,900',sale:'$275,000',tag:'R-4 · no mapped flood',note:'Woods of Iroquois Heights, no HOA. Seller paid $52,500 (2/2025). Check a 28 × 48 footprint against setbacks; sewer not stated.',z:'R-4',f:'N',source:'Lot Deal Packages doc · zoning and flood from LOJIC/FEMA'},
 {addr:'4128 Wilshire Ave',zip:'40216',size:'75 × 115 ft',w:75,d:115,ask:'no price yet',sale:'not scored',tag:'Fits either',note:'75 ft wide fits either. No asking or sale price yet.',z:'R-5',f:'N',source:'Lot comparison sheet · zoning assumed'},
 {addr:'6943 Bardstown Rd',zip:'40291',size:'0.51 ac, two parcels with 6924 Holly Lake Ln',w:0,d:0,area:22216,ask:'$125,000',sale:'$245,000 per unit',tag:'6 townhomes · 3 approved',note:'Listed together, MLS #1732585. Zoning R-6 is the listing claim; LOJIC not yet checked. Front 3 units approved by Metro.',z:'R-6',f:'N',source:'Lot Deal Packages doc · zoning reported by listing'}
];
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const fmt=n=>Math.round(n).toLocaleString('en-US');
const ft2=n=>Number(n.toFixed(2));
// ---------- state ----------
function lsState(){
 if(!Array.isArray(s.lots))s.lots=SEED_LOTS.map(l=>({id:uid(),...l,created:'2026-12-03'}));
 // Sylvania was first saved at the comparison sheet's nominal 60 × 270 ft; move an untouched copy to the LOJIC parcel outline.
 {const fix=SEED_LOTS.find(l=>/^6807 Sylvania/.test(l.addr));for(const l of s.lots)if(/^6807 Sylvania/i.test(l.addr||'')&&l.w===60&&l.d===270&&/comparison sheet/.test(l.source||''))Object.assign(l,{size:fix.size,w:fix.w,d:fix.d,tag:fix.tag,note:fix.note,source:fix.source})}
 if(!Array.isArray(s.homes))s.homes=[];
 if(!Array.isArray(s.chat))s.chat=[];
  if(!s.lotMeta||typeof s.lotMeta!=='object')s.lotMeta={address:'',zip:'',zoning:'',form:'',source:''};
}
function lsValidate(v){
 const str=x=>typeof x==='string'&&x.length<=4000,numOk=x=>Number.isFinite(x)&&x>=0&&x<=1e9;
 if(v.lots!==undefined&&!(Array.isArray(v.lots)&&v.lots.length<=500&&v.lots.every(l=>l&&str(l.addr)&&numOk(l.w||0)&&numOk(l.d||0))))delete v.lots;
 if(v.homes!==undefined&&!(Array.isArray(v.homes)&&v.homes.length<=500&&v.homes.every(h=>h&&str(h.name)&&numOk(h.w)&&numOk(h.d))))delete v.homes;
 if(v.chat!==undefined&&!(Array.isArray(v.chat)&&v.chat.length<=200&&v.chat.every(m=>m&&['me','bot'].includes(m.who)&&typeof m.text==='string'&&m.text.length<=12000)))delete v.chat;
 if(v.lotMeta!==undefined&&(typeof v.lotMeta!=='object'||v.lotMeta===null))delete v.lotMeta;
}
// All homes: catalog studies plus the ones Chris adds.
function allHomes(){return [...catalog.map(c=>({id:c.id,name:c.name,w:c.Width,d:c.Depth,sq:c.sq,beds:c.beds,stories:c.stories,units:c.units,note:c.note,u:c.u,mine:false})),...s.homes]}
function fitOf(w,d){const l=s.lot;if(!l)return 'unknown';const bw=l.w-l.left-l.right,bd=l.d-l.front-l.rear;if(w<=bw&&d<=bd)return 'fits';if(d<=bw&&w<=bd)return 'turn';return 'no'}
function homeFit(h){return window.referenceFit?.(h)??fitOf(h.w,h.d)}
const FIT_TEXT={fits:'Fits',turn:'Fits turned',no:'Too big',unknown:'Enter lot'};
function buildable(){const l=s.lot;return l?[ft2(l.w-l.left-l.right),ft2(l.d-l.front-l.rear)]:null}
// ---------- lot actions ----------
function applyLot(w,d,front,side,rear,hx,hy){
 if(!(w>0&&d>0&&w<=100000&&d<=100000))return false;
 const [sl,sr]=Array.isArray(side)?side:[side,side],l={w:ft2(w),d:ft2(d),front:ft2(front),rear:ft2(rear),left:ft2(sl),right:ft2(sr),x:0,y:0};
 if(l.left+l.right>=l.w||l.front+l.rear>=l.d)return false;
 l.x=hx!==undefined?hx:Math.max(0,ft2(l.left+(l.w-l.left-l.right-s.w)/2));l.y=hy!==undefined?hy:l.front;
 s.lot=l;saveLotInputs();return true;
}
function presetSetbacks(){const p=presetFor(s.lotMeta.zoning,s.lotMeta.form)||LDC.N['R-4'];return p}
function applyPresetToLot(){const p=presetSetbacks();if(!s.lot){say('bot','Enter lot width and depth first, or pick a saved lot.');return}const l=s.lot;l.front=p[0];l.left=p[1];l.right=sidePair(p)[1];l.rear=p[2];if(l.left+l.right>=l.w||l.front+l.rear>=l.d){say('bot','Those setbacks leave no buildable area on a '+l.w+' × '+l.d+' lot.');return}saveLotInputs();changed();say('bot','Setbacks set from the LDC table for '+(s.lotMeta.zoning||'R-4')+' in the '+formName(s.lotMeta.form)+' form district: front '+p[0]+', sides '+(sidePair(p)[1]>p[1]?p[1]+' and '+sidePair(p)[1]+' (total '+(p[1]+sidePair(p)[1])+')':p[1])+', rear '+p[2]+' ft.')}
function loadSavedLot(l){selectLot(l);say('bot',$('notice').textContent)}
function saveCurrentLot(){
 if(!s.lot){say('bot','There is no lot to save yet.');return}
 const m=s.lotMeta,l=s.lot,addr=m.address||('Lot '+l.w+' × '+l.d);
 const entry={id:uid(),addr,zip:m.zip||'',size:l.w+' × '+l.d+' ft',w:l.w,d:l.d,shape:structuredClone(l),area:ft2(Math.abs(polyArea(lotPoly(l)))),ask:m.ask||'',sale:m.sale||'',tag:m.zoning?m.zoning+' · '+formName(m.form):'',note:m.notes||'',z:m.zoning||'',f:m.form||'',source:m.source||'entered by hand',created:new Date().toISOString().slice(0,10),parcel:m.parcel,flood:m.flood,overlay:m.overlay};
 const i=s.lots.findIndex(x=>x.addr.toLowerCase()===addr.toLowerCase());if(i>=0){entry.id=s.lots[i].id;s.lots[i]={...s.lots[i],...entry};say('bot','Updated '+addr+' in Saved lots.')}else{s.lots.unshift(entry);say('bot','Saved '+addr+' to Saved lots.')}
 m.lotId=entry.id;pjProject().lotId=entry.id;changed();
}
// ---------- home actions ----------
function useHome(h,place){
 const w=ft2(h.w),d=ft2(h.d);if(!(w>=8&&w<=200&&d>=8&&d<=200)){say('bot',h.name+' is '+w+' × '+d+' ft, outside the 8–200 ft drawing range.');return}
 const next={...s,w,d,layout:undefined,title:s.title};pjProject().plan=h.id;
 try{geometry(next)}catch{say('bot','That footprint cannot hold the current room list; reduce rooms first.');return}
 s=next;$('width').value=w;$('depth').value=d;s.lotMeta.home=h.id+' · '+h.name;
 let msg='Footprint set to '+h.id+': '+w+' × '+d+' ft. The floor plan now draws at this size.';
 if(place){
  if(!s.lot){msg+=' Enter a lot or pick a saved lot and I will place it.'}
  else{const l=s.lot,f=fitOf(w,d);l.x=Math.max(0,ft2(l.left+(l.w-l.left-l.right-w)/2));l.y=l.front;saveLotInputs();msg+=' Placed at the front setback, centered between side yards. '+(f==='fits'?'It fits as published.':f==='turn'?'It fits only after a quarter turn; use Rotate house.':'It exceeds the buildable rectangle; try a narrower plan.');showSitePlan()}
 }
 changed();say('bot',msg);
}
const r25=n=>Math.round(n*4)/4;
function parseBeds(b){const m=String(b??'').match(/\d+/g);return m?Math.max(...m.map(Number)):3}
function programFor(h){
 const text=(h.name+' '+(h.note||'')).toLowerCase(),units=h.units||1,beds=parseBeds(h.beds),sq=parseFloat(String(h.sq||'').replace(/,/g,''))||h.w*h.d,stories=parseInt(h.stories)||1,rooms=[];
 if(units>1){const per=Math.max(1,Math.round(beds/units));for(let u=1;u<=units;u++){const t='Unit '+String.fromCharCode(64+u)+' ';rooms.push([t+'living / kitchen',2]);const ground=stories>1?Math.min(per,1):per;for(let i=1;i<=ground;i++)rooms.push([t+'bedroom '+i,1]);rooms.push([t+'bath',.6])}}
 else{const pub=[['Living room',2],['Kitchen',1]],priv=[];if(sq>=1150)pub.push(['Dining',.8]);if(/office|flex|study/.test(text))pub.push(['Office / flex',.8]);if(/garage/.test(text))pub.push(['Garage',2]);if(/laundry|utility/.test(text)||sq>=1000)pub.push(['Laundry',.5]);if(/pantry/.test(text))pub.push(['Pantry',.4]);if(/mudroom/.test(text))pub.push(['Mudroom',.5]);
  const ground=stories>1?1:beds;priv.push(['Primary bedroom',1.4],['Primary closet',.5],['Bath',.6]);for(let i=2;i<=ground;i++)priv.push(['Bedroom '+i,1]);if(sq>=1050&&ground>=2)priv.push(['Bath 2',.5]);rooms.push(...pub,...priv)}
 return rooms.slice(0,20);
}
// The engine needs every room at least 5 ft wide. Try both hall orientations, then lift the smallest weights until the layout works.
function autoFit(next){
 for(const scheme of [next.scheme,next.scheme==='across'?'down':'across']){
  const v={...next,scheme,rooms:next.rooms.map(r=>[...r])};
  for(let k=0;k<5;k++){try{geometry(v);return v}catch{}
   const W=scheme==='down'?v.d:v.w,n=v.rooms.length,rows=n>2?2:1,cut=Math.ceil(n/rows);
   for(let i=0;i<rows;i++){const g=v.rooms.slice(i*cut,(i+1)*cut),total=g.reduce((a,r)=>a+r[1],0),floor=5.25*total/W;g.forEach(r=>{if(r[1]<floor)r[1]=Math.min(10,Math.round(floor*1.05*100)/100)})}
  }
 }
 return null;
}
function applyPlan(next,why){
 if(!valid(next)){say('bot','Could not draw that: '+why+' (needs 8–200 ft sides and 1–20 rooms).');return false}
 const fitted=autoFit(next);if(!fitted){say('bot','Could not lay out '+why+' with those rooms: the engine needs every room at least 5 ft wide and deep. Remove a room or enlarge the footprint.');return false}
 firstPoint=null;s=fitted;controls();changed();return true;
}
function roomReport(){try{const g=geometry(s);return g.cells.map(c=>c.name+' '+r25(c.w)+'x'+r25(c.h)+' ('+Math.round(c.w*c.h)+' sf)').join('; ')}catch{return 'no layout'}}
function renderHome(h,place){
 if(typeof getLayoutRaw==='function'&&getLayoutRaw(h.id)){renderLayoutHome(h,place);return}
 const w=ft2(h.w),d=ft2(h.d),rooms=programFor(h),name=h.id+' · '+h.name;
 const next={...s,w,d,layout:undefined,rooms,title:s.title,brief:h.name+' — '+rooms.length+' ground-floor rooms derived from '+(h.beds||'?')+' beds, '+(h.sq||'?')+' sq ft, '+(h.units>1?h.units+' units':'single family')+'.'};
 if(!applyPlan(next,name))return;
 s.lotMeta.home=name;if(typeof pjProject==='function')pjProject().plan=h.id;let msg='Rendered '+h.id+' as a '+w+' × '+d+' ft ground floor with '+rooms.length+' rooms: '+rooms.map(r=>r[0]).join(', ')+'. '+(parseInt(h.stories)>1?'Upper-floor bedrooms are not drawn (single-story engine); only one bedroom is placed downstairs. ':'')+'Room sizes: '+roomReport()+'. Say "bigger by 150 sq ft", "add a closet" or "remove the dining" to change it.';
 if(place&&s.lot){const l=s.lot,f=fitOf(w,d);l.x=Math.max(0,ft2(l.left+(l.w-l.left-l.right-w)/2));l.y=l.front;saveLotInputs();changed();msg+=' Placed at the front setback, centered between side yards: '+(f==='fits'?'it fits as published.':f==='turn'?'it fits only after a quarter turn; use Rotate house.':'it exceeds the buildable rectangle; try a narrower plan.');showSitePlan()}
 else{if(place)msg+=' Enter a lot or pick a saved lot and I will place it.';document.querySelector('[data-page=drawing]').click()}say('bot',msg);
}
function resizeFootprint(o){
 const A=s.w*s.d;let T=o.target?Number(o.target):o.delta?A+Number(o.delta):null;let w=s.w,d=s.d;
 if(o.width||o.depth){w=o.width?Number(o.width):w;d=o.depth?Number(o.depth):d}else if(T){if(T<64)T=64;const f=Math.sqrt(T/A);w=r25(s.w*f);d=r25(s.d*f)}else return 'Say how much: "bigger by 200 sq ft", "make it 1,400 sq ft" or "width 30".';
 w=Math.min(200,Math.max(8,w));d=Math.min(200,Math.max(8,d));
 if(!applyPlan({...s,w,d},'resize to '+w+' × '+d))return null;
 return 'Footprint now '+w+' × '+d+' ft = '+Math.round(w*d).toLocaleString()+' sq ft (was '+Math.round(A).toLocaleString()+'). Rooms: '+roomReport()+'.'+(s.lot?' Lot fit: '+FIT_TEXT[fitOf(w,d)]+'.':'');
}
const roomWeight=n=>/living|great|family|garage|workshop/i.test(n)?2:/bath|pantry|closet|powder|mud/i.test(n)?.6:/laundry|utility|hall|entry|foyer/i.test(n)?.5:1;
function editRooms(add=[],remove=[]){
 let rooms=s.rooms.map(r=>[...r]);const gone=[],missing=[];
 for(const name of remove){const q=String(name).toLowerCase().trim();const i=rooms.findIndex(r=>r[0].toLowerCase().includes(q));if(i>=0)gone.push(rooms.splice(i,1)[0][0]);else missing.push(name)}
 for(const a of add){const name=(typeof a==='string'?a:a.name||'').trim();if(!name)continue;const n=name[0].toUpperCase()+name.slice(1);rooms.push([n.slice(0,32),Math.min(10,Math.max(.25,Number(a.weight)||roomWeight(n)))])}
 if(!rooms.length)return 'A plan needs at least one room.';if(rooms.length>20)return 'The engine draws at most 20 rooms per floor.';
 if(!applyPlan({...s,rooms},'room change'))return null;
 return (add.length?'Added '+add.map(a=>typeof a==='string'?a:a.name).join(', ')+'. ':'')+(gone.length?'Removed '+gone.join(', ')+'. ':'')+(missing.length?'No room called '+missing.join(', ')+'. ':'')+'Now '+rooms.length+' rooms: '+roomReport()+'.';
}
function suggestions(){
 const out=[];let g;try{g=geometry(s)}catch{return 'No layout to review.'}const names=s.rooms.map(r=>r[0].toLowerCase()).join(' | ');
 const small=g.cells.filter(c=>c.name!=='Hall'&&c.w*c.h<45);if(small.length)out.push(small.map(c=>c.name+' is only '+Math.round(c.w*c.h)+' sf').join('; ')+': enlarge the footprint or drop a room.');
 const narrow=g.cells.filter(c=>c.name!=='Hall'&&Math.min(c.w,c.h)<7);if(narrow.length)out.push(narrow.map(c=>c.name+' is '+r25(Math.min(c.w,c.h))+' ft wide').join('; ')+': under 7 ft a bedroom will not take a queen bed and clearances.');
 if(!/closet/.test(names))out.push('No closet: add a primary closet (about 6 × 5 ft) or the appraiser counts the bedroom as a den.');
 if(!/bath/.test(names))out.push('No bath room listed.');else if((s.rooms.filter(r=>/bed/i.test(r[0])).length>=3)&&!/bath 2|second bath|powder|half bath/.test(names))out.push('Three bedrooms with one bath: a second bath or powder room lifts resale in Louisville 40214/40258 spec builds.');
 if(!/laundry|utility/.test(names))out.push('No laundry: a 6 × 5 ft laundry closet off the hall is the cheap fix.');
 if(!/pantry/.test(names)&&s.w*s.d>=1100)out.push('Consider a 4 × 4 ft pantry beside the kitchen.');
 const cov=s.lot?100*s.w*s.d/(s.lot.w*s.lot.d):0;if(cov>35)out.push('Footprint covers '+Math.round(cov)+'% of the lot; check lot coverage limits for '+(s.lotMeta.zoning||'the zone')+'.');
 return out.length?'Suggestions: '+out.join(' '):'Nothing obvious to fix: every room clears 45 sf and 7 ft, and the list has a bath, closet and laundry.';
}
function rotateHouse(){const w=s.d,d=s.w;s.w=w;s.d=d;$('width').value=w;$('depth').value=d;changed();say('bot','House rotated to '+w+' × '+d+' ft.')}
// ---------- Louisville lookup ----------
const LOJIC='https://gis.lojic.org/maps/rest/services/LojicSolutions/';
const SUFFIX={ROAD:'RD',AVENUE:'AVE',LANE:'LN',DRIVE:'DR',STREET:'ST',COURT:'CT',BOULEVARD:'BLVD',PLACE:'PL',CIRCLE:'CIR',PARKWAY:'PKWY',TERRACE:'TER',HIGHWAY:'HWY',TRAIL:'TRL',WAY:'WAY',PIKE:'PIKE',NORTH:'N',SOUTH:'S',EAST:'E',WEST:'W'};
function normAddress(a){return a.toUpperCase().split(',')[0].replace(/[.#]/g,'').replace(/\s+/g,' ').trim().split(' ').map(w=>SUFFIX[w]||w).join(' ').replace(/'/g,"''")}
let mcpNs=null,sampleFn=null,desktopNs=null,claudeChat=true;
function strings(x,out=[]){if(typeof x==='string')out.push(x);else if(Array.isArray(x))x.forEach(v=>strings(v,out));else if(x&&typeof x==='object')Object.values(x).forEach(v=>strings(v,out));return out}
function extractJSON(payload){for(const str of strings(payload)){const body=str.replace(/```(?:json)?/g,'').trim();try{return JSON.parse(body)}catch{}const a=body.indexOf('{'),b=body.lastIndexOf('}');if(a>=0&&b>a){try{return JSON.parse(body.slice(a,b+1))}catch{}}}throw Error('no JSON in connector reply')}
async function fetchJSON(u){
 try{const r=await fetch(u,{mode:'cors'});if(!r.ok)throw Error('HTTP '+r.status);return await r.json()}
 catch(e){if(!mcpNs)throw e;try{const fc=await mcpNs.server('Firecrawl');const res=await fc.firecrawl_scrape({url:u,formats:['markdown'],maxAge:0,onlyMainContent:false});return extractJSON(res)}catch(e2){throw Error('direct: '+e.message+'; Firecrawl connector: '+(e2.message||e2.code||e2))}}
}
async function arc(service,layer,params){const u=LOJIC+service+'/MapServer/'+layer+'/query?'+new URLSearchParams({f:'json',...params});const j=await fetchJSON(u);if(j.error)throw Error(j.error.message||'query error');return j}
function boundingDims(rings){
 // Oriented minimum bounding rectangle of the parcel outline (feet, SR 2246). Returns [short side, long side].
 const pts=rings.flat();let best=null;
 for(const ring of rings)for(let i=0;i<ring.length-1;i++){const dx=ring[i+1][0]-ring[i][0],dy=ring[i+1][1]-ring[i][1],len=Math.hypot(dx,dy);if(!len)continue;const c=dx/len,sn=dy/len;let minU=1/0,maxU=-1/0,minV=1/0,maxV=-1/0;for(const [x,y] of pts){const u=x*c+y*sn,v=-x*sn+y*c;if(u<minU)minU=u;if(u>maxU)maxU=u;if(v<minV)minV=v;if(v>maxV)maxV=v}const a=(maxU-minU)*(maxV-minV);if(!best||a<best[0])best=[a,maxU-minU,maxV-minV]}
 if(!best)return null;return [ft2(Math.min(best[1],best[2])),ft2(Math.max(best[1],best[2]))]
}
async function lookup(addressText){
 const q=normAddress(addressText);if(!q){setLookup('Type an address first.');return}
 routeProperty(addressText);const token=++lookupGeneration,owner=activeId,meta=s.lotMeta,prior=meta.address;const validLookup=()=>owner===activeId&&token===lookupGeneration&&meta===s.lotMeta&&prior===meta.address;let loaded=false;
 setLookup('Searching LOJIC for '+q+'…');$('lsPull').disabled=true;
 const rec={address:addressText.trim(),fetched:new Date().toISOString().slice(0,10),source:'LOJIC Open Data (address point)',flags:[]};
 try{
  const fields='FULL_ADDRESS,PARCELID,ZIPCODE,ZONING_CODE,ZONE_NAME,DISTRICT_ABBR,OVERLAYS_NAME,HISTDIST_NAME,PRESDIST_NAME,URBRENEW_NAME,NH_NAME,MUNI_NAME,LATITUDE,LONGITUDE,COUNDIST,FIREDIST',find=w=>arc('OpenDataAddresses',0,{where:w,outFields:fields,returnGeometry:'true',outSR:'2246',resultRecordCount:'20'});
  let a=await find("FULL_ADDRESS LIKE '"+q+"%'");
  // LOJIC writes numbered roads as "SYLVANIA NO 4 RD"; people write "Sylvania 4 Rd". Retry with NO, then on house number + first street word.
  if(!a.features?.length){const q2=q.replace(/^(\d+[A-Z]?\s+.+?)\s+(\d+)\s+(RD|ST|LN|AVE|DR|PIKE|CT|WAY)\b/,'$1 NO $2 $3');if(q2!==q)a=await find("FULL_ADDRESS LIKE '"+q2+"%'")}
  if(!a.features?.length){const m=q.match(/^(\d+[A-Z]?)\s+([A-Z]+)/);if(m){const b=await find("FULL_ADDRESS LIKE '"+m[1]+' '+m[2]+"%'");const want=q.replace(/^\S+\s+/,'').split(/\s+/);const hits=(b.features||[]).filter(f=>want.every(w=>f.attributes.FULL_ADDRESS.split(/\s+/).includes(w)));if(hits.length===1)a={features:hits};else if(b.features?.length)throw Object.assign(Error('No exact match for "'+q+'". LOJIC has: '+b.features.slice(0,6).map(f=>f.attributes.FULL_ADDRESS).join('; ')+'. Type one of those.'),{soft:true})}}
  const exact=a.features?.filter(it=>propertyKey(it.attributes.FULL_ADDRESS)===propertyKey(addressText));if(exact?.length)a.features=exact;const f=a.features?.[0];if(!f)throw Object.assign(Error('No LOJIC address point matched "'+q+'". Try the house number and street name only, e.g. 6313 Utica Rd.'),{soft:true});
  const t=f.attributes;Object.assign(rec,{address:t.FULL_ADDRESS,zip:t.ZIPCODE,parcel:t.PARCELID,zoning:normZone(t.ZONING_CODE),zoneName:t.ZONE_NAME,form:(t.DISTRICT_ABBR||'').trim()||'N',overlay:(t.OVERLAYS_NAME||'').trim(),historic:((t.HISTDIST_NAME||'').trim()+' '+(t.PRESDIST_NAME||'').trim()).trim(),urbanRenewal:(t.URBRENEW_NAME||'').trim(),neighborhood:(t.NH_NAME||'').trim(),municipality:t.MUNI_NAME,council:t.COUNDIST,fire:t.FIREDIST,lat:t.LATITUDE,lon:t.LONGITUDE});if(Number.isFinite(f.geometry?.x))rec.addrPt=[f.geometry.x,f.geometry.y];
  if(a.features.length>1&&!a.features.every(o=>o.attributes.PARCELID===t.PARCELID))throw Object.assign(Error('Multiple parcels matched. Enter the full address.'),{soft:true});if(a.features.length>1)rec.flags.push(a.features.length+' address points matched; showing '+t.FULL_ADDRESS+'.');
  try{const p=await arc('OpenDataPVA',1,{where:"PARCELID='"+t.PARCELID+"'",outFields:'PARCELID,PIN,SHAPE.AREA,SHAPE.LEN',returnGeometry:'true',outSR:'2246'});const pf=p.features?.[0];if(pf){rec.area=ft2(pf.attributes['SHAPE.AREA']||pf.attributes.SHAPE_AREA||0);rec.perimeter=ft2(pf.attributes['SHAPE.LEN']||pf.attributes.SHAPE_LEN||0);rec.pin=pf.attributes.PIN;const dims=pf.geometry?.rings?boundingDims(pf.geometry.rings):null;if(dims){rec.estW=dims[0];rec.estD=dims[1];rec.rings=pf.geometry.rings.length;try{rec.poly=parcelPoly(pf.geometry.rings,rec.addrPt)}catch{}}}else rec.flags.push('Parcel polygon not found for parcel '+t.PARCELID+'.')}catch(e){rec.flags.push('Parcel layer unavailable ('+e.message+').')}
  try{const fl=await Promise.race([fetchJSON('https://hazards.fema.gov/arcgis/rest/services/public/NFHL/MapServer/28/query?'+new URLSearchParams({f:'json',geometry:t.LONGITUDE+','+t.LATITUDE,geometryType:'esriGeometryPoint',inSR:'4326',spatialRel:'esriSpatialRelIntersects',outFields:'FLD_ZONE,ZONE_SUBTY,SFHA_TF',returnGeometry:'false'})),new Promise((_,rej)=>setTimeout(()=>rej(Error('timeout')),20000))]);const z=fl.features?.[0]?.attributes;rec.flood=z?(z.FLD_ZONE+(z.ZONE_SUBTY?' · '+z.ZONE_SUBTY:'')+(z.SFHA_TF==='T'?' · special flood hazard area':'')):'No NFHL flood zone polygon at this point'}catch(e){rec.flood='Not checked (FEMA did not answer'+(e.message==='timeout'?' within 20 seconds':'')+'). Press Pull from LOJIC again or open the FEMA map link.'}
  if(!validLookup())return false;if(meta.parcel&&rec.parcel!==meta.parcel)throw Object.assign(Error('Parcel differs from saved project. Check the address.'),{soft:true});loaded=true;
  s.lotMeta={...s.lotMeta,...rec,ask:s.lotMeta.ask,sale:s.lotMeta.sale,notes:s.lotMeta.notes};changed();
  setLookup('LOJIC record loaded for '+rec.address+'.');
  say('bot',lotRecordText(rec)+(rec.estW?' Press Apply parcel to lot to draw it as '+rec.estW+' × '+rec.estD+' ft with '+(rec.zoning||'R-4')+' setbacks.':' No parcel dimensions came back, so enter width and depth by hand.'));
 }catch(e){
  if(!validLookup())return false;const soft=e.soft;s.lotMeta={...s.lotMeta,address:addressText.trim()};persist();
  setLookup(soft?e.message:'Could not reach LOJIC from this page ('+e.message+'). Open LOJIC Online or the PVA search below, then type the zoning, form district, width and depth here.');
  if(!soft)say('bot','LOJIC did not answer from this page. That usually means the browser blocked the cross-site request. Use the LOJIC Online link, read zoning, form district and parcel size there, and tell me: "lot is 70 x 137, R-4, neighborhood form".');
 }
 $('lsPull').disabled=false;renderLotStudio();return loaded;
}
function lotRecordText(m){
 const parts=[m.address+(m.zip?', '+m.zip:'')+'.'];
 if(m.parcel)parts.push('Parcel '+m.parcel+'.');
 if(m.zoning)parts.push('Zoning '+m.zoning+(m.zoneName?' ('+m.zoneName+' zone)':'')+', '+formName(m.form)+' form district.');
 if(m.area)parts.push('Parcel area '+fmt(m.area)+' sq ft ('+ft2(m.area/43560)+' ac)'+(m.estW?', about '+m.estW+' × '+m.estD+' ft as a bounding rectangle (estimate; irregular lots are smaller inside)':'')+'.');
 parts.push('Overlay: '+(m.overlay||'none')+'. Historic/preservation: '+(m.historic||'none')+'. Urban renewal: '+(m.urbanRenewal||'none')+'.');
 if(m.flood)parts.push('Flood: '+m.flood+'.');
 if(m.council)parts.push('Metro Council district '+m.council+(m.fire?', '+m.fire+' fire district':'')+'.');
 if(m.flags?.length)parts.push(m.flags.join(' '));
 return parts.join(' ');
}
function applyParcel(){const m=s.lotMeta;if(!m.estW){say('bot','No parcel dimensions loaded. Pull from LOJIC first or enter width and depth.');return}const p=presetFor(m.zoning,m.form)||LDC.N['R-4'];if(!presetFor(m.zoning,m.form))say('bot','No LDC preset for '+(m.zoning||'this zoning')+' in the '+formName(m.form)+' form district; using R-4 Neighborhood values as a placeholder.');if(applyLot(m.estW,m.estD,p[0],sidePair(p),p[2])){changed();say('bot','Lot drawn as '+m.estW+' × '+m.estD+' ft (bounding rectangle of parcel '+m.parcel+') with front '+p[0]+', sides '+(sidePair(p)[1]>p[1]?p[1]+' and '+sidePair(p)[1]+' (total '+(p[1]+sidePair(p)[1])+')':p[1])+', rear '+p[2]+' ft. Buildable rectangle '+buildable().join(' × ')+' ft.');if(m.poly){say('bot',setLotShape(m.poly,true)+' Drawn from the real parcel outline'+(m.addrPt?', front at the end nearest the LOJIC address point':' with the front on a narrow end')+'; use Flip front in Lot & site if the street is at the other end.')}}}
function setLookup(t){$('lsStatus').textContent=t}
// ---------- chat ----------
function say(who,text){s.chat.push({who,text});if(s.chat.length>120)s.chat=s.chat.slice(-120);persist();renderChat()}
function fitSummary(){const b=buildable();if(!b)return 'I need lot width and depth first. Pull them from LOJIC, pick a saved lot, or type "lot is 60 x 150".';const homes=allHomes(),ok=homes.filter(h=>homeFit(h)==='fits'),turn=homes.filter(h=>homeFit(h)==='turn');return 'Buildable rectangle '+b[0]+' × '+b[1]+' ft. '+ok.length+' of '+homes.length+' saved homes fit as published'+(ok.length?': '+ok.slice(0,6).map(h=>h.id+' ('+ft2(h.w)+' × '+ft2(h.d)+')').join(', ')+(ok.length>6?' and '+(ok.length-6)+' more':''):'')+'. '+turn.length+' more fit after a quarter turn. Open Saved homes with "Only plans that fit" on.'}
function setbackSummary(){const m=s.lotMeta,p=presetFor(m.zoning,m.form);if(!p)return 'No LDC preset for '+(m.zoning||'that zoning')+' in the '+formName(m.form)+' form district. Set zoning to one of '+ZONES.join(', ')+' or enter setbacks by hand.';return m.zoning+' in the '+formName(m.form)+' form district: front '+p[0]+' ft, sides '+(sidePair(p)[1]>p[1]?p[1]+' and '+sidePair(p)[1]+' (total '+(p[1]+sidePair(p)[1])+')':p[1])+' ft each, rear '+p[2]+' ft, minimum lot '+fmt(p[3])+' sq ft and '+p[4]+' ft wide. '+(p[5]||'')+' Street-facing garage doors need 25 ft. Overlays, infill context (LDC 5.1.12) and corner lots change this.'}
function nextSteps(){const m=s.lotMeta;return 'For '+(m.address||'this lot')+': 1) confirm zoning and form district on LOJIC'+(m.parcel?' (done: '+m.zoning+', '+formName(m.form)+')':'')+', 2) FEMA flood zone'+(m.flood?' ('+m.flood+')':'')+', 3) sewer at the street and MSD tap fee, 4) lot of record and minimum width ('+(presetFor(m.zoning,m.form)||LDC.N['R-4'])[4]+' ft here), 5) any overlay or historic district'+(m.overlay||m.historic?' (flagged: '+[m.overlay,m.historic].filter(Boolean).join(', ')+')':''),+', 6) written builder bid per sq ft before the lender call.'}
function lotHouseStatus(){
 if(typeof readyPlan==='function'&&!readyPlan())return 'Choose a plan to check placement';
 return 'House '+s.w+' × '+s.d+' ft · '+(houseFits()?(porchNote()?'porch conflict':'clears entered setbacks'):'placement conflict')
}
function lotSummary(){const l=s.lot,m=s.lotMeta;if(!l)return 'No lot loaded.';const b=buildable();return (m.address||'Current lot')+': '+l.w+' × '+l.d+' ft ('+fmt(l.w*l.d)+' sq ft), setbacks front '+l.front+' / sides '+l.left+' & '+l.right+' / rear '+l.rear+', buildable '+b[0]+' × '+b[1]+' ft. '+lotHouseStatus()+'.'+(m.ask?' Ask '+m.ask+'.':'')+(m.sale?' Your est. sale '+m.sale+'.':'')}
function findLots(t){return s.lots.filter(l=>{const k=l.addr.toLowerCase();return k.split(' ').some(w=>w.length>3&&t.includes(w))})}
function reply(text){
 const t=text.toLowerCase(),out=[];let m=s.lotMeta;
 const dims=t.match(/(\d+(?:\.\d+)?)\s*(?:ft|feet|')?\s*(?:x|×|by)\s*(\d+(?:\.\d+)?)/);const z=t.match(/\b(r-?\s?[1-8][ab]?|u-?n)\b/i);const tn=/traditional/.test(t);const nb=/suburban|neighborhood form|\bnf\b|neighbourhood form/.test(t)&&!tn;
 const addrM=text.match(/\b(\d{1,6}\s+[A-Za-z0-9 .'-]+?(?:\s(?:Rd|Road|Ave|Avenue|Ln|Lane|Dr|Drive|St|Street|Ct|Court|Blvd|Pl|Cir|Pkwy|Way|Ter|Hwy|Trl|Pike)\b\.?))/i);
 const lotsHit=findLots(t);if(lotsHit.length&&/load|open|use|switch|show|pull up|go to/.test(t)){const matches=addrM?lotsHit.filter(l=>propertyKey(l.addr)===propertyKey(addrM[1])):lotsHit;if(matches.length!==1)return 'Use the full saved address to select one lot.';loadSavedLot(matches[0]);return null}if(addrM&&!lotsHit.length){routeProperty(addrM[1].trim());m=s.lotMeta}
 let patch=false;
 if(z){const code=normZone(z[1]);if(LDC.N[code]){m.zoning=code;patch=true;out.push('Zoning set to '+code+'.')}}
 if(tn){m.form='TN';patch=true;out.push('Form district set to Traditional Neighborhood.')}else if(nb){m.form='N';patch=true;out.push('Form district set to Neighborhood.')}
 const price=t.match(/(?:ask|asking|listed|list price|price)[^$\d]{0,12}\$?\s?(\d[\d,]{2,})/);if(price){m.ask='$'+Number(price[1].replace(/,/g,'')).toLocaleString();patch=true;out.push('Asking price noted: '+m.ask+'.')}
 if(dims){const p=presetFor(m.zoning,m.form)||LDC.N['R-4'];if(applyLot(+dims[1],+dims[2],p[0],sidePair(p),p[2])){out.push('Lot set to '+dims[1]+' × '+dims[2]+' ft with setbacks front '+p[0]+', sides '+(sidePair(p)[1]>p[1]?p[1]+' and '+sidePair(p)[1]+' (total '+(p[1]+sidePair(p)[1])+')':p[1])+', rear '+p[2]+' ft ('+(m.zoning||'R-4 assumed')+', '+formName(m.form)+'). Buildable '+buildable().join(' × ')+' ft.');patch=true}else out.push('Those dimensions do not leave buildable area with the current setbacks.')}
 else if(patch&&s.lot){const p=presetFor(m.zoning,m.form);if(p){const l=s.lot;l.front=p[0];l.left=p[1];l.right=sidePair(p)[1];l.rear=p[2];saveLotInputs();out.push('Setbacks refreshed from the LDC table: front '+p[0]+', sides '+(sidePair(p)[1]>p[1]?p[1]+' and '+sidePair(p)[1]+' (total '+(p[1]+sidePair(p)[1])+')':p[1])+', rear '+p[2]+' ft.')}}
 if(/sewer|septic/.test(t)){m.notes=((m.notes||'')+' '+text).trim();patch=true;out.push(/no sewer|septic/.test(t)?'Noted: septic. Budget $7,000 to $15,000 of extra site cost (estimate) and confirm the health department perc requirement.':'Noted: sewer at the street. Confirm the MSD tap fee and any capacity charge before closing.')}
 if(addrM&&!lotsHit.length){m.address=addrM[1].trim();$('lsAddress').value=m.address;patch=true;out.push('Address set to '+m.address+'. Press Pull from LOJIC, or say "look it up".')}
 if(/look it up|pull|lojic|fetch/.test(t)&&(m.address||$('lsAddress').value)){out.push('Pulling '+(m.address||$('lsAddress').value)+' from LOJIC…');setTimeout(()=>{if(m===s.lotMeta)lookup(m.address||$('lsAddress').value)},50)}
 if(lotsHit.length){const l=lotsHit[0];out.push(l.addr+' ('+l.zip+'): '+l.size+', ask '+l.ask+', est. sale '+l.sale+'. '+l.note+' Say "load '+l.addr+'" to work on it.')}
 const grow=t.match(/(bigger|larger|grow|increase|expand|add)\D{0,20}?(\d[\d,]*)\s*(?:sq\.?\s?ft|sf|square)/),shrink=t.match(/(smaller|shrink|reduce|decrease|cut|take off|remove)\D{0,20}?(\d[\d,]*)\s*(?:sq\.?\s?ft|sf|square)/),target=t.match(/(?:make it|to|footprint of|total)\s*(\d[\d,]*)\s*(?:sq\.?\s?ft|sf|square)/),wd=t.match(/\b(width|depth)\s*(?:to|of|=)?\s*(\d+(?:\.\d+)?)/);
 if(!dims&&(grow||shrink||target||wd)){const o=wd?{[wd[1]]:+wd[2]}:target&&!grow&&!shrink?{target:+target[1].replace(/,/g,'')}:{delta:(grow?1:-1)*+(grow||shrink)[2].replace(/,/g,'')};const r=resizeFootprint(o);if(r)out.push(r);return out.join(' ')||null}
 const renderM=t.match(/\b(render|draw|build|generate)\b/);const homeHit=allHomes().find(h=>t.includes(h.id.toLowerCase()))||(renderM?allHomes().find(h=>h.mine&&t.includes(h.name.toLowerCase().slice(0,12))):null);
 if(homeHit&&(renderM||/use|load|open/.test(t))){renderHome(homeHit,/lot|place|site/.test(t));return out.join(' ')||null}
 if(homeHit){out.push(homeHit.id+' · '+homeHit.name+': '+ft2(homeHit.w)+' × '+ft2(homeHit.d)+' ft, '+(homeHit.sq||'?')+' sf, '+(homeHit.beds||'?')+' beds, '+(homeHit.units>1?homeHit.units+' units':'single family')+'. '+FIT_TEXT[homeFit(homeHit)]+' on the current lot. Say "render '+homeHit.id+'" to draw it.')}
 const addM=t.match(/\badd (?:a |an |another |one more |two |2 )?([a-z0-9 \/]+?)(?:\s+(?:to|in|into|off|next|near|beside|on)\b.*)?$/),remM=t.match(/\b(?:remove|drop|delete|take out|get rid of) (?:the |a |an )?([a-z0-9 \/]+?)(?:\s+(?:room|from).*)?$/);
 if(!addM&&!remM&&/\b(add|remove|drop|delete)\b/.test(t)&&!dims){}
 if((addM&&!/sq|sf|square|light|bush|tree|driveway|fence|garage|shed|patio|deck|pool|hedge|lot/.test(t))||remM){const clean=x=>x.replace(/\broom\b/,'').replace(/^(?:a|an|the|another|one more|two|2)\s+/,'').trim();const adds=addM?addM[1].split(/\s*(?:,|and|&)\s*/).map(clean).filter(Boolean):[];const rems=remM?remM[1].split(/\s*(?:,|and|&)\s*/).map(clean).filter(Boolean):[];if(adds.length||rems.length){const r=editRooms(adds,rems);if(r)out.push(r);return out.join(' ')||null}}
 if(/suggest|improve|what would you change|review the plan|critique|what's missing|whats missing|should i add/.test(t))out.push(suggestions());
 if(/room sizes|how big|rooms?\b.*\b(size|sf|sq)/.test(t))out.push('Rooms: '+roomReport()+'.');
 if(/which plan|what fits|plans? fit|fit\b/.test(t)&&!dims)out.push(fitSummary());
 if(/setback|yard/.test(t)&&!dims&&!patch)out.push(setbackSummary());
 if(/verify|next step|what next|check list|checklist|confirm what/.test(t))out.push(nextSteps());
 if(/summary|status|where are we|current lot/.test(t))out.push(lotSummary());
 if(/compare|rank|best lot|cheapest/.test(t)&&!lotsHit.length){const priced=s.lots.filter(l=>/\$\d/.test(l.ask)).map(l=>({l,n:+l.ask.replace(/[^\d]/g,'')})).sort((a,b)=>a.n-b.n);out.push('Cheapest saved lots by asking price: '+priced.slice(0,5).map(x=>x.l.addr+' '+x.l.ask).join('; ')+'. Price and spread math lives in your Clayton vs Stick sheet and the Deal Analyzer.')}
 if(/\bsave\b/.test(t)&&/lot/.test(t)){saveCurrentLot();return out.length?out.join(' '):null}
 if(/rotate|turn the house/.test(t)){rotateHouse();return out.length?out.join(' '):null}
 if(/center/.test(t)&&s.lot){$('centerHome').click();out.push('House centered inside the setbacks.')}
 if(patch)changed();
 if(!out.length)out.push('I can: set the lot ("60 x 150"), zoning ("R-5"), form district ("traditional"), note sewer, look up an address ("6313 Utica Rd, look it up"), load a saved lot ("load Sylvania"), list plans that fit, give setbacks, a checklist, a summary, save the lot, rotate the house, render a saved home ("render 680677VR on the lot"), resize it ("bigger by 200 sq ft", "make it 1,400 sq ft", "width 30"), change rooms ("add a closet and a pantry", "remove the dining"), or review it ("what would you change").');
 return out.join(' ');
}
function send(text){text=text.trim();if(!text)return;say('me',text);if(sampleFn&&claudeChat){askClaude(text);return}const r=reply(text);if(r)say('bot',r)}
// ---------- Claude inside the app (artifact runtime `sample`) ----------
const MODEL_KEY='planmill-model';
function modelOpts(){const v=localStorage.getItem(MODEL_KEY)||'tier:default',eff=localStorage.getItem(MODEL_KEY+'-effort')||'';const o={};if(v==='inherit')o.modelTier='inherit';else if(v.startsWith('model:')){o.model=v.slice(6);o.modelTier='default'}else o.modelTier=v.slice(5);if(eff)o.effort=eff;return o}
function context(){
 const l=s.lot,m=s.lotMeta,b=buildable(),p=presetFor(m.zoning,m.form);
 const homes=allHomes().map(h=>h.id+' '+ft2(h.w)+'x'+ft2(h.d)+' '+(h.sq||'?')+'sf '+(h.beds||'?')+'bd '+(h.units>1?h.units+'u':'sf')+' '+FIT_TEXT[homeFit(h)]).join('\n');
 const lots=s.lots.map(x=>x.addr+' ('+x.zip+'): '+x.size+'; ask '+x.ask+'; est sale '+x.sale+'; zoning '+x.z+' '+formName(x.f)+' ['+(x.source||'')+']; '+x.note).join('\n');
 return ['You are the Lot assistant inside Planmill Lot Studio, a lot-and-plan tool used by Chris Conley, an infill builder in Louisville, Kentucky. Today is '+new Date().toISOString().slice(0,10)+'.',
 'Style: direct expert peer, short answers, dollars and feet, no filler. Label facts as verified (from LOJIC/FEMA/LDC data below), reported (listing claims) or estimate. Never invent setbacks, zoning, prices or comps that are not below; say what must be checked instead. Reference saved lots by address when relevant. When Chris gives lot facts, apply them with the tools, then answer.',
 'CURRENT LOT: '+(l?JSON.stringify({width:l.w,depth:l.d,front:l.front,left:l.left,right:l.right,rear:l.rear,house_x:l.x,house_y:l.y,buildable:b,lot_sqft:ft2(l.w*l.d)}):'none drawn yet'),
 'LOT RECORD: '+JSON.stringify({address:m.address,zip:m.zip,parcel:m.parcel,zoning:m.zoning,form_district:formName(m.form),zone_name:m.zoneName,area_sqft:m.area,bounding_rect:m.estW?m.estW+'x'+m.estD:undefined,overlay:m.overlay,historic:m.historic,urban_renewal:m.urbanRenewal,flood:m.flood,council:m.council,source:m.source,fetched:m.fetched,ask:m.ask,est_sale:m.sale,notes:m.notes,home:m.home}),
 'SITE OBJECTS: '+(yardItems().map(i=>i.kind+' '+i.w+'x'+i.d+' at '+i.x+','+i.y).join('; ')||'none')+'.',
 'HOUSE IN DRAWING: '+s.w+' x '+s.d+' ft ('+Math.round(s.w*s.d)+' sf footprint), title '+s.title+'. Rooms with drawn sizes: '+roomReport()+'. Fit on lot: '+FIT_TEXT[fitOf(s.w,s.d)]+'. '+engineNote()+' Uploaded reference sheets: '+((s.refs||[]).map(r=>r.name+(r.ft&&r.lines.length?' (traced '+r.lines.length+' walls)':' (not traced)')).join(', ')||'none')+'.',
 'LDC PRESET for this lot: '+(p?'front '+p[0]+', side '+p[1]+' each, rear '+p[2]+', min lot '+p[3]+' sf, min width '+p[4]+' ft. '+(p[5]||''):'none for this zoning/form')+' LDC tables (zoning: front/side/rear/minArea/minWidth) Neighborhood: '+JSON.stringify(LDC.N)+' Traditional Neighborhood: '+JSON.stringify(LDC.TN)+'. Street-facing garage doors 25 ft. Infill context (5.1.12), overlays and corner lots can override.',
 'PROJECT RECORD (deal, budget, quotes; blank means not entered, so ask instead of assuming): '+(typeof summarize==='function'?(()=>{try{return summarize()}catch{return 'unavailable'}})():'unavailable'),
 'SAVED LOTS ('+s.lots.length+'):\n'+lots,
 'SAVED HOMES ('+allHomes().length+', id width x depth sqft beds units fit):\n'+homes,
 'When Chris asks to render, resize, add or remove rooms, use the tools and then report the new room sizes briefly. When asked for suggestions, review the drawn room sizes against practical minimums (bedroom 10x10, bath 5x8, closet 6x5, kitchen 10x10, hall 3.5 ft) and resale in Louisville spec builds, then offer concrete edits and apply them only if asked. Reply in plain text, no markdown headings. Keep it under 180 words unless asked for a checklist.'].join('\n\n');
}
const TOOLS=[
 {name:'set_lot',description:'Draw the lot: width and depth in feet, optional setbacks. Returns the buildable rectangle. Use when Chris states lot dimensions.',inputSchema:{type:'object',properties:{width:{type:'number'},depth:{type:'number'},front:{type:'number'},side:{type:'number'},rear:{type:'number'}},required:['width','depth']},execute(i){const p=presetFor(s.lotMeta.zoning,s.lotMeta.form)||LDC.N['R-4'];if(!applyLot(Number(i.width),Number(i.depth),i.front!==undefined?Number(i.front):p[0],i.side!==undefined?Number(i.side):sidePair(p),i.rear!==undefined?Number(i.rear):p[2]))throw Error('dimensions or setbacks leave no buildable area');changed();return 'Lot '+s.lot.w+'x'+s.lot.d+', setbacks f'+s.lot.front+' s'+s.lot.left+' r'+s.lot.rear+', buildable '+buildable().join('x')+' ft'}},
 {name:'set_zoning',description:'Set zoning district (R-1, R-2, R-3, R-4, R-5, R-5A, R-5B, R-6, R-7, R-8A, U-N) and/or form district (N = Neighborhood, TN = Traditional Neighborhood) and apply the LDC preset setbacks to the drawn lot. Returns the preset.',inputSchema:{type:'object',properties:{zoning:{type:'string'},form:{type:'string',enum:['N','TN']}}},execute(i){if(i.zoning){const z=normZone(String(i.zoning));if(!LDC.N[z])throw Error('unknown zoning '+z);s.lotMeta.zoning=z}if(i.form)s.lotMeta.form=String(i.form);const p=presetFor(s.lotMeta.zoning,s.lotMeta.form);if(p&&s.lot){const l=s.lot;l.front=p[0];l.left=p[1];l.right=sidePair(p)[1];l.rear=p[2];saveLotInputs()}changed();return p?'Preset front '+p[0]+' side '+p[1]+' rear '+p[2]+(s.lot?'; applied; buildable '+buildable().join('x'):'; no lot drawn yet'):'no preset'}},
 {name:'load_saved_lot',description:'Load one of the saved lots by (part of) its address into the lot intake and site plan. Returns what was loaded.',inputSchema:{type:'object',properties:{address:{type:'string'}},required:['address']},execute(i){const q=String(i.address).toLowerCase();const l=s.lots.find(x=>x.addr.toLowerCase().includes(q))||findLots(q)[0];if(!l)throw Error('no saved lot matches '+i.address);loadSavedLot(l);return 'Loaded '+l.addr+'; lot '+(s.lot?s.lot.w+'x'+s.lot.d:'none')}},
 {name:'render_home',description:'Render a saved home (plan id such as 680677VR, or an id of a home Chris added) as the current floor plan. All 39 saved references and imported or saved-edited plans draw their real digitized room layout (every floor, both duplex units); homes without a layout get a ground-floor room list derived from beds, sq ft, units and notes. place=true also positions it on the lot. Returns the rooms and sizes.',inputSchema:{type:'object',properties:{id:{type:'string'},place:{type:'boolean'}},required:['id']},execute(i){const h=allHomes().find(x=>x.id.toLowerCase()===String(i.id).toLowerCase());if(!h)throw Error('no saved home '+i.id);renderHome(h,!!i.place);return s.title+': '+s.w+'x'+s.d+' ft; '+roomReport()}},
 {name:'resize_footprint',description:'Change the footprint. Give delta_sqft (+/- square feet, keeps proportions), or target_sqft, or explicit width/depth in feet. Rooms are kept and re-laid out. Returns new size and room sizes.',inputSchema:{type:'object',properties:{delta_sqft:{type:'number'},target_sqft:{type:'number'},width:{type:'number'},depth:{type:'number'}}},execute(i){const r=resizeFootprint({delta:i.delta_sqft,target:i.target_sqft,width:i.width,depth:i.depth});if(!r)throw Error('could not resize');return r}},
 {name:'edit_rooms',description:'Add and/or remove rooms in the current plan and redraw. add: list of {name, weight?} (weight 0.25-10 is the share of frontage; default by room type). remove: list of room names (partial match). Returns the new room list with sizes.',inputSchema:{type:'object',properties:{add:{type:'array',items:{type:'object',properties:{name:{type:'string'},weight:{type:'number'}},required:['name']}},remove:{type:'array',items:{type:'string'}}}},execute(i){const r=editRooms(Array.isArray(i.add)?i.add:[],Array.isArray(i.remove)?i.remove.map(String):[]);if(!r)throw Error('could not lay out');return r}},
 {name:'review_plan',description:'Rule-based review of the drawn rooms: too-small or too-narrow rooms, missing closet, bath, laundry, pantry, lot coverage. Returns text suggestions.',execute(){return suggestions()}},
 {name:'use_home',description:'Set only the house footprint (no rooms) to a saved home by plan id. place=true also positions it on the lot. Prefer render_home when Chris wants the plan drawn.',inputSchema:{type:'object',properties:{id:{type:'string'},place:{type:'boolean'}},required:['id']},execute(i){const h=allHomes().find(x=>x.id.toLowerCase()===String(i.id).toLowerCase());if(!h)throw Error('no saved home '+i.id);useHome(h,!!i.place);return h.id+' '+h.w+'x'+h.d+' set; fit '+FIT_TEXT[homeFit(h)]}},
 {name:'lookup_address',description:'Query LOJIC (Louisville GIS) for an address: parcel id, zoning, form district, overlays, parcel area and estimated dimensions, FEMA flood zone. Takes 5-20 seconds. Returns the record text or the failure reason.',inputSchema:{type:'object',properties:{address:{type:'string'}},required:['address']},async execute(i){$('lsAddress').value=String(i.address);await lookup(String(i.address));const m=s.lotMeta;return m.parcel&&m.address.toUpperCase().startsWith(String(i.address).split(' ')[0])?lotRecordText(m):'Lookup failed: '+$('lsStatus').textContent}},
 {name:'save_lot',description:'Save the current lot and record into Saved lots. Optional note.',inputSchema:{type:'object',properties:{note:{type:'string'}}},execute(i){if(i.note)s.lotMeta.notes=((s.lotMeta.notes||'')+' '+String(i.note)).trim();saveCurrentLot();return 'saved'}},
 {name:'rotate_house',description:'Swap house width and depth (quarter turn).',execute(){rotateHouse();return s.w+'x'+s.d}},
 {name:'add_site_object',description:'Place an exterior object on the lot. kind is one of the site tools (Driveway, Parking pad, Walkway, Patio, Deck, Pool, Lawn, Garden, Flower bed, Tree, Bush, Hedge, Shed, Garage, Carport, Fence, AC unit, Mailbox, Post light, Path light, Trash pad). x is feet from the left lot line, y is feet from the front lot line; omit size for the default. Returns what was placed.',inputSchema:{type:'object',properties:{kind:{type:'string'},x:{type:'number'},y:{type:'number'},w:{type:'number'},d:{type:'number'}},required:['kind','x','y']},execute(i){const kind=Object.keys(sizeDefaults).find(k=>k.toLowerCase()===String(i.kind).toLowerCase());if(!kind)throw Error('unknown kind '+i.kind);if(!s.lot)throw Error('no lot drawn');const w=Number(i.w)||sizeDefaults[kind][0],d=Number(i.d)||sizeDefaults[kind][1],x=Math.round(Number(i.x)),yy=Math.round(Number(i.y));if(x<0||yy<0||x+w>s.lot.w||yy+d>s.lot.d)throw Error('object would leave the lot');s.yard??={items:[]};s.yard.items.push({kind,w,d,x,y:yy});changed();return kind+' '+w+'x'+d+' at '+x+','+yy}}
];
let chatCtl=null;
async function askClaude(text){
 const turns=[{role:'user',content:context()}];
 for(const m of s.chat.slice(-14))if(!m.live)turns.push({role:m.who==='me'?'user':'assistant',content:m.text});
 if(turns[turns.length-1].role!=='user')turns.push({role:'user',content:text});
 const owner=s.chat;const live={who:'bot',text:'Thinking…',live:true};s.chat.push(live);renderChat();
 chatCtl=new AbortController();$('lsStop').hidden=false;$('pjFill').disabled=true;
 const opts={...modelOpts(),signal:chatCtl.signal,tools:TOOLS,onText:({text})=>{live.text=text;renderChat()}};
 try{let r;try{r=await sampleFn(turns,opts)}catch(e1){if(e1?.code!=='tools_unavailable')throw e1;delete opts.tools;opts.cache=false;r=await sampleFn(turns,opts)}live.text=r.text+(r.truncated?' [cut short]':'');delete live.live;$('lsModelNote').textContent='Answered by '+(r.modelApplied||r.modelTierApplied+' tier');persist();renderChat()}
 catch(e){if(owner!==s.chat)return;const code=e?.code||'upstream_error';if(e?.text){live.text=e.text;delete live.live}else if(s.chat.includes(live))s.chat.splice(s.chat.indexOf(live),1);
  if(['not_granted','sampling_disabled','not_declared','capability_disabled','capability_removed'].includes(code)){claudeChat=false;$('lsMode').textContent='Rule-based assistant (Claude not allowed for this page)';$('lsModelBar').hidden=true;const r=reply(text);if(r)say('bot',r)}
  else if(code==='cancelled'){persist();renderChat()}
  else if(code==='rate_limited'){say('bot','Claude is rate-limited right now'+(e.reason==='usage_limit'?' (your usage limit)':'')+'. Try again in a bit, or keep going with the built-in rules: '+reply(text))}
  else{say('bot','Claude call failed ('+code+'). Built-in answer: '+reply(text))}
 }
 finally{chatCtl=null;$('lsStop').hidden=true;$('pjFill').disabled=false}
}
$('lsStop').onclick=()=>chatCtl?.abort();
$('lsModel').onchange=e=>{localStorage.setItem(MODEL_KEY,e.target.value);$('lsModelNote').textContent=''};
$('lsEffort').onchange=e=>{localStorage.setItem(MODEL_KEY+'-effort',e.target.value)};
let downloadsNs=null;
const _download=download;download=function(name,content,type){if(!downloadsNs)return _download(name,content,type);downloadsNs.save({filename:name,data:new Blob([content],{type})}).catch(e=>{if(e?.code==='cancelled'||e?.code==='declined')return;try{downloadsNs.save({filename:name,data:content}).catch(()=>{$('notice').textContent='Download not allowed in this viewer: '+(e.message||e.code||'')})}catch{}})};
if(window.claude?.use){
 claude.use('downloads').then(d=>{if(!d)return;downloadsNs=d;const a=$('offline');a.onclick=async e=>{e.preventDefault();try{const html=await (await fetch(location.href)).text();download('Planmill.html',html,'text/html')}catch{$('notice').textContent='Could not read the page to save it offline here. Use Save project for the JSON instead.'}}}).catch(()=>{});
 claude.use('sample').then(async f=>{if(!f)return;sampleFn=f;$('lsModelBar').hidden=false;$('lsMode').textContent='Claude answers from your lot, plans and saved lots, with tools that edit the drawing';$('lsModel').value=localStorage.getItem(MODEL_KEY)||'tier:default';$('lsEffort').value=localStorage.getItem(MODEL_KEY+'-effort')||'';try{const lim=await f.limits();if(lim.modelTiers&&!lim.modelTiers.includes('inherit'))$('lsModel').querySelector('[value=inherit]').remove();if(!lim.tools)$('lsModelNote').textContent='This viewer cannot run page tools; Claude will advise but not edit the drawing.'}catch{}}).catch(()=>{});
 claude.use('mcp').then(m=>{mcpNs=m}).catch(()=>{});
 claude.use('desktop').then(async d=>{if(!d?.install)return;desktopNs=d;try{const st=await d.install.state();if(st==='available'){$('lsInstall').hidden=false;$('lsInstall').onclick=()=>d.install.request()}else if(st==='installed'&&d.install.open){$('lsInstall').hidden=false;$('lsInstall').textContent='Open desktop app';$('lsInstall').onclick=()=>d.install.open()}}catch{}}).catch(()=>{});
}
// ---------- rendering ----------
let homeFilter='',fitOnly=false;
function tagHTML(f){return '<span class="fit '+f+'">'+FIT_TEXT[f]+'</span>'}
function renderLots(){
 $('lsLotCount').textContent=s.lots.length+' saved lots';
 $('lsLots').innerHTML=s.lots.map(l=>'<div class="lotcard'+(s.lotMeta.lotId===l.id?' on':'')+'" data-id="'+l.id+'"><button class="pick" data-act="load"><b>'+escapeHTML(l.addr)+'</b><span>'+escapeHTML((l.zip||'')+' · '+l.size)+'</span><span>Ask '+escapeHTML(l.ask||'—')+' · est. sale '+escapeHTML(l.sale||'—')+'</span><span class="minor">'+escapeHTML(l.note||'')+'</span></button><div class="lotfoot"><span class="chip">'+escapeHTML(l.tag||(l.z?l.z+' · '+formName(l.f):''))+'</span><span class="minor">'+escapeHTML(l.source||'')+'</span><button data-act="project">Use for project</button><button data-act="del" aria-label="Remove '+escapeHTML(l.addr)+'">Remove</button></div></div>').join('')||'<p class="minor">No saved lots yet.</p>';
}
function renderHomes(){
 const q=homeFilter.trim().toLowerCase(),homes=allHomes().filter(h=>(!q||(h.id+' '+h.name+' '+(h.note||'')).toLowerCase().includes(q))&&(!fitOnly||homeFit(h)==='fits'));
 $('lsHomeCount').textContent=homes.length+' of '+allHomes().length+' saved homes'+(fitOnly?' · only plans that fit the current buildable rectangle':'');
 $('lsHomes').innerHTML=homes.map(h=>{const f=homeFit(h),k=Math.min(100/Math.max(h.w,h.d),60/Math.min(h.w,h.d)),pw=h.w*k,ph=h.d*k;return '<div class="homecard'+(s.lotMeta.home===h.id+' · '+h.name?' on':'')+'" data-id="'+escapeHTML(h.id)+'"><div class="bar"><span class="mono">'+escapeHTML(h.id)+'</span>'+tagHTML(f)+'</div>'+((typeof layoutThumb==='function'&&layoutThumb(h.id))||'<svg viewBox="0 0 120 80" width="120" height="80" aria-hidden="true"><rect x="'+(60-pw/2)+'" y="'+(40-ph/2)+'" width="'+pw+'" height="'+ph+'" fill="#e1ead6" stroke="#294e3a" stroke-width="1.5"/></svg>')+'<b>'+escapeHTML(h.name)+'</b><span>'+dim(h.w)+' × '+dim(h.d)+' · '+escapeHTML(h.sq||'?')+' sq ft · '+escapeHTML(h.beds||'?')+' bd · '+escapeHTML(h.stories||'?')+' story · '+(h.units>1?h.units+' units':'single family')+'</span><span class="minor">'+escapeHTML(h.note||'')+'</span><div class="inline"><button class="primary" data-act="place">Place on lot</button>'+((typeof galleryFor==='function'&&galleryFor(h.id).length)?'<button data-act="gallery">Drawings ('+galleryFor(h.id).length+')</button>':'')+'<button data-act="project">Use in project</button>'+(h.mine?'<button data-act="delhome">Remove</button>':'')+'</div></div>'}).join('')||'<p class="minor">No homes match.</p>';
}
function renderIntake(){
 const m=s.lotMeta;$('lsAddress').value=m.address||'';$('lsZoning').value=ZONES.includes(m.zoning)?m.zoning:'';$('lsForm').value=['N','TN'].includes(m.form)?m.form:m.form?'other':'';
 const p=presetFor(m.zoning,m.form);$('lsPreset').innerHTML=p?'<b>LDC preset · '+escapeHTML(m.zoning)+' · '+escapeHTML(formName(m.form))+':</b> front '+p[0]+' ft · sides '+(sidePair(p)[1]>p[1]?p[1]+' and '+sidePair(p)[1]+' (total '+(p[1]+sidePair(p)[1])+')':p[1])+' ft each · rear '+p[2]+' ft · min lot '+fmt(p[3])+' sq ft · min width '+p[4]+' ft. '+escapeHTML(p[5]||''):'<b>No LDC preset</b> for '+escapeHTML(m.zoning||'this zoning')+' in the '+escapeHTML(formName(m.form))+' form district. Enter setbacks by hand in Lot &amp; site.';
 const rows=[];if(m.parcel){rows.push(['Parcel',m.parcel+(m.pin?' · PIN '+m.pin:'')]);rows.push(['Zoning',(m.zoning||'?')+(m.zoneName?' · '+m.zoneName:'')]);rows.push(['Form district',formName(m.form)]);rows.push(['Parcel area',m.area?fmt(m.area)+' sq ft · '+ft2(m.area/43560)+' ac':'—']);rows.push(['Bounding rectangle',m.estW?m.estW+' × '+m.estD+' ft (estimate)':'—']);rows.push(['Overlay',m.overlay||'none']);rows.push(['Historic / preservation',m.historic||'none']);rows.push(['Urban renewal',m.urbanRenewal||'none']);rows.push(['Flood',m.flood||'not checked']);rows.push(['Council · fire',(m.council||'?')+' · '+(m.fire||'?')]);rows.push(['Fetched',m.fetched+' · '+m.source])}
 else if(m.lotId){rows.push(['Source',m.source||'saved lot']);if(m.area)rows.push(['Recorded area',fmt(m.area)+' sq ft'])}
 $('lsRecord').innerHTML=rows.length?'<table>'+rows.map(r=>'<tr><th>'+escapeHTML(r[0])+'</th><td>'+escapeHTML(r[1])+'</td></tr>').join('')+'</table>':'<p class="minor">No Louisville record loaded. Type an address and press Pull from LOJIC. Nothing leaves your browser except the address query to LOJIC and the flood check to FEMA.</p>';
 $('lsApplyParcel').hidden=!m.estW;
 const links=[];const a=encodeURIComponent(m.address||'');links.push('<a target="_blank" rel="noopener" href="https://www.lojic.org/lojic-online">LOJIC Online map ↗</a>');links.push('<a target="_blank" rel="noopener" href="https://jeffersonpva.ky.gov/property-search/">Jefferson PVA search ↗</a>');links.push('<a target="_blank" rel="noopener" href="https://msc.fema.gov/portal/search?AddressQuery='+a+'">FEMA flood map ↗</a>');links.push('<a target="_blank" rel="noopener" href="https://codelibrary.amlegal.com/codes/louisvillemetro/latest/loukyldc/0-0-0-5529">LDC setback tables ↗</a>');if(m.lat)links.push('<a target="_blank" rel="noopener" href="https://www.google.com/maps/@?api=1&map_action=map&basemap=satellite&center='+m.lat+','+m.lon+'&zoom=19">Satellite view ↗</a>');$('lsLinks').innerHTML=links.join(' · ');
 const l=s.lot;$('lsLotLine').textContent=l?'Lot in Lot & site: '+l.w+' × '+l.d+' ft · setbacks '+l.front+'/'+l.left+'/'+l.right+'/'+l.rear+' · buildable '+buildable().join(' × ')+' ft · '+lotHouseStatus():'No lot drawn yet. Pick a saved lot, apply a parcel, or type "lot is 60 x 150" in Projects.';
}
function renderChat(){const box=$('lsChat');box.innerHTML=s.chat.filter(m=>!m.text.startsWith('Lot assistant ready.')).map(m=>'<div class="msg '+m.who+'">'+escapeHTML(m.text)+'</div>').join('');$('lsClear').hidden=!box.childElementCount;box.scrollTop=box.scrollHeight;const last=[...s.chat].reverse().find(m=>m.who==='bot');$('drawReply').textContent=last?last.text:'';$('drawReply').hidden=!last}
function renderLotStudio(){lsState();renderIntake();renderLots();renderHomes();renderChat()}
// ---------- wiring ----------
$('lsZoning').innerHTML='<option value="">Zoning…</option>'+ZONES.map(z=>'<option>'+z+'</option>').join('');
$('lsZoning').onchange=e=>{s.lotMeta.zoning=e.target.value;changed()};
$('lsForm').onchange=e=>{s.lotMeta.form=e.target.value==='other'?(s.lotMeta.form&&!['N','TN'].includes(s.lotMeta.form)?s.lotMeta.form:'SMC'):e.target.value;changed()};
$('lsAddress').onchange=e=>{editAddress(e.target.value)};
$('lsAddress').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();lookup($('lsAddress').value)}};
$('lsPull').onclick=()=>lookup($('lsAddress').value);
$('lsApplyParcel').onclick=applyParcel;
$('lsPresetApply').onclick=applyPresetToLot;
$('lsSaveLot').onclick=saveCurrentLot;
$('lsRotate').onclick=rotateHouse;
$('lsLots').onclick=async e=>{const b=e.target.closest('button');if(!b)return;const card=b.closest('.lotcard'),l=s.lots.find(x=>x.id===card.dataset.id);if(!l)return;if(b.dataset.act==='del'){if(!await pmConfirm('Remove saved lot','Remove '+l.addr+' from Saved lots?','Remove'))return;s.lots=s.lots.filter(x=>x!==l);changed();return}loadSavedLot(l)};
$('lsHomes').onclick=e=>{const b=e.target.closest('button');if(!b)return;const card=b.closest('.homecard'),h=allHomes().find(x=>x.id===card.dataset.id);if(!h)return;if(b.dataset.act==='delhome'){s.homes=s.homes.filter(x=>x.id!==h.id);changed();return}if(b.dataset.act==='use')useHome(h,false);else renderHome(h,b.dataset.act==='place')};
$('lsSearch').oninput=e=>{homeFilter=e.target.value;renderHomes()};
$('lsFitOnly').onclick=()=>{fitOnly=!fitOnly;$('lsFitOnly').setAttribute('aria-pressed',fitOnly);renderHomes()};
$('lsAddHome').onsubmit=e=>{e.preventDefault();const f=e.target,h={id:f.hid.value.trim().replace(/[^a-zA-Z0-9_-]/g,'-')||'MINE-'+(s.homes.length+1),name:f.hname.value.trim(),w:+f.hw.value,d:+f.hd.value,sq:f.hsq.value.trim(),beds:f.hbeds.value.trim(),stories:f.hstories.value.trim()||'1',units:+f.hunits.value||1,note:f.hnote.value.trim(),u:f.hurl.value.trim(),mine:true};if(!h.name||!(h.w>=8&&h.w<=200&&h.d>=8&&h.d<=200)){$('lsHomeErr').textContent='Give the home a name and 8–200 ft width and depth.';return}$('lsHomeErr').textContent='';if(allHomes().some(x=>x.id===h.id))h.id+='-'+uid().slice(-3);s.homes.unshift(h);f.reset();homeFilter='';$('lsSearch').value='';changed();say('bot','Saved '+h.name+' ('+h.w+' × '+h.d+' ft) to Saved homes. '+FIT_TEXT[homeFit(h)]+' on the current lot.')};
$('lsShrink').onclick=()=>{const r=resizeFootprint({delta:-100});if(r)say('bot',r)};$('lsGrow').onclick=()=>{const r=resizeFootprint({delta:100});if(r)say('bot',r)};$('lsSetSq').onclick=()=>{const v=+$('lsSq').value;if(v>=64){const r=resizeFootprint({target:v});if(r)say('bot',r)}};$('lsReview').onclick=()=>say('bot',suggestions());
$('drawAskBtn').onclick=()=>{const v=$('drawAsk').value.trim();if(!v)return;$('drawAsk').value='';send(v)};$('drawAsk').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();$('drawAskBtn').click()}};
// Hook into the engine: extend validation and redraw with every render.
const _validateExtras=validateExtras;validateExtras=function(v){_validateExtras(v);lsValidate(v)};
const _refresh=refreshExtensions;refreshExtensions=function(){_refresh();renderLotStudio()};
// Autosave indicator.
const _persist=persist;persist=function(){_persist();const el=$('lsSaved');if(el){el.textContent='Saved '+new Date().toLocaleTimeString([], {hour:'numeric',minute:'2-digit'});}};
lsState();renderLotStudio();


'use strict';
const $=id=>document.getElementById(id);
const initial={title:'Studio house',brief:'36 × 24 ft with a living room, kitchen, bedroom and office.',w:36,d:24,rooms:[['Living room',2],['Kitchen',1],['Bedroom',1.5],['Office',1]],scheme:'across',spacing:16,waste:10,spec:'2×4',bids:{}};

let s=structuredClone(initial);
const escapeHTML=t=>String(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const scope='Budget allowance for full-height field studs and three plate runs only. Assumes 8 ft stud stock, untreated lumber and pooled 16 ft plate stock. No opening deductions or allowances for headers, jacks, extra corner/backing studs, blocking, treated sill, floors, roof, sheathing, hardware or labor. Confirm lengths, grade, species, treatment and additional framing with the supplier and designer.';
const money=n=>n.toLocaleString('en-US',{style:'currency',currency:'USD'});
function valid(v){return v&&typeof v.title==='string'&&v.title.trim()&&typeof v.brief==='string'&&[v.w,v.d].every(x=>Number.isFinite(x)&&x>=8&&x<=200)&&Array.isArray(v.rooms)&&v.rooms.length>=1&&v.rooms.length<=20&&v.rooms.every(r=>Array.isArray(r)&&typeof r[0]==='string'&&r[0].trim()&&Number.isFinite(r[1])&&r[1]>=0.25&&r[1]<=10)&&['across','down'].includes(v.scheme)&&[16,24].includes(v.spacing)&&['2×4','2×6'].includes(v.spec)&&Number.isInteger(v.waste)&&v.waste>=0&&v.waste<=50}
function geometry(v){
 const flip=v.scheme==='down',W=flip?v.d:v.w,D=flip?v.w:v.d,n=v.rooms.length,hall=n>2?4:0,rows=n>2?2:1,H=(D-hall)/rows,segments=[],cells=[],doors=[];
 const line=(x,y,X,Y)=>segments.push([x,y,X,Y]);
 line(0,0,W,0);line(W,0,W,D);line(0,D,W,D);line(0,0,0,D);
 const cut=Math.ceil(n/rows);
 for(let i=0;i<rows;i++){
  const group=v.rooms.slice(i*cut,(i+1)*cut),total=group.reduce((sum,r)=>sum+r[1],0),y=i*(H+hall);
  let x=0;
  group.forEach(([name,weight],j)=>{const width=W*weight/total;if(width<5||H<5)throw Error('A room would be under 5 ft wide or deep. Enlarge the footprint, rebalance weights or change orientation.');
   cells.push({x,y,w:width,h:H,name});if(j)line(x,y,x,y+H);
   if(hall)doors.push([x+Math.min(1,(width-3)/2),i?y:y+H,1,0,i?1:-1]);
   x+=width;});
 }
 if(hall){line(0,H,W,H);line(0,H+hall,W,H+hall);doors.push([0,H+.5,0,1,-1]);cells.push({x:0,y:H,w:W,h:hall,name:'Hall',hall:true})}
 else{doors.push([0,1,0,1,-1]);if(n===2)doors.push([cells[1].x,1,0,1,-1])}
 const windows=cells.filter(c=>!c.hall).map(c=>{const y=c.y===0?0:D;return [c.x+c.w/2-1.5,y,c.x+c.w/2+1.5,y]});
 return updateGeometry(v,{flip,W,D,segments,cells,doors,windows});
}
function dim(ft){const inches=Math.round(ft*12);return Math.floor(inches/12)+'′'+(inches%12?' '+inches%12+'″':'')}
function renderPlan(){
 const g=geometry(s),scale=Math.min(620/s.w,385/s.d),ox=(800-s.w*scale)/2,oy=(540-s.d*scale)/2;
 const pos=(x,y)=>g.flip?[ox+y*scale,oy+x*scale]:[ox+x*scale,oy+y*scale];
 const ln=(a,b,style)=>'<line x1="'+a[0]+'" y1="'+a[1]+'" x2="'+b[0]+'" y2="'+b[1]+'" '+style+'/>';
 const tx=(x,y,t,size,fill='#254436')=>'<text x="'+x+'" y="'+y+'" text-anchor="middle" font-family="Arial,sans-serif" font-size="'+size+'" fill="'+fill+'">'+escapeHTML(t)+'</text>';
 let svg='<title>'+escapeHTML(s.title)+' floor plan</title>';
 for(const [i,c] of g.cells.entries()){const [x,y]=pos(c.x,c.y),[X,Y]=pos(c.x+c.w,c.y+c.h);
 svg+='<rect x="'+x+'" y="'+y+'" width="'+(X-x)+'" height="'+(Y-y)+'" fill="'+(g.palette[i]||(c.hall?'#f8f5e9':['#e1ead6','#f0efdc','#e4ece4','#e9e3d6'][i%4]))+'"/>';
 const sz=Math.min(17,(X-x-8)/Math.max(3,c.name.length*.58),(Y-y)/3);svg+=tx((x+X)/2,(y+Y)/2,c.name,Math.max(4,sz));if(!c.hall)svg+=tx((x+X)/2,(y+Y)/2+Math.min(16,(Y-y)/4),dim((X-x)/scale)+' × '+dim((Y-y)/scale),Math.min(12,(X-x)/10));}
 for(const [i,[x,y,X,Y]] of g.segments.entries())svg+=ln(pos(x,y),pos(X,Y),'stroke="#233e34" stroke-linecap="square" stroke-width="'+(i<4?6:4)+'"');
 for(const [x,y,dx,dy,side] of g.doors){const a=pos(x,y),b=pos(x+3*dx,y+3*dy),c=pos(x-3*dy*side,y+3*dx*side);svg+=ln(a,b,'stroke="#f7f6e8" stroke-width="7"')+ln(a,c,'stroke="#50735e" stroke-width="1.8"')+'<path d="M '+b.join(' ')+' A '+3*scale+' '+3*scale+' 0 0 '+((side>0)!==g.flip?1:0)+' '+c.join(' ')+'" fill="none" stroke="#829681" stroke-width="1"/>';}
 for(const [x,y,X,Y] of g.windows){svg+=ln(pos(x,y),pos(X,Y),'stroke="#d5ebed" stroke-width="5"')+ln(pos(x,y),pos(X,Y),'stroke="#45767b" stroke-width="1.2"')}
 const right=800-ox,bot=540-oy,st='stroke="#81907c" stroke-width="1"';
 svg+=ln([ox,oy-22],[right,oy-22],st)+ln([ox-20,oy],[ox-20,bot],st);
 for(const x of [ox,right])svg+=ln([x,oy-29],[x,oy-10],st);
 for(const y of [oy,bot])svg+=ln([ox-27,y],[ox-10,y],st);
 svg+=tx(400,oy-30,dim(s.w),14)+'<g transform="translate('+(ox-29)+' 270) rotate(-90)">'+tx(0,0,dim(s.d),14)+'</g>';
 $('plan').setAttribute('viewBox','0 0 800 540');$('plan').innerHTML=svg+overlay2(g,pos);
 $('metrics').innerHTML=[[s.w*s.d+' ft²','Gross footprint'],[s.rooms.length,'Rooms'],[dim(lengths().reduce((a,b)=>a+b,0)),'Wall centerlines']].map(([v,l])=>'<div><b>'+v+'</b><small>'+l+'</small></div>').join('');
}
function lengths(){return geometry(s).segments.map(([x,y,X,Y])=>Math.hypot(X-x,Y-y))}
function materials(){const l=usingTrace()?traceLen(s.refs[s.take]):lengths(),total=l.reduce((a,b)=>a+b,0),baseStud=l.reduce((sum,n)=>sum+Math.ceil(n*12/s.spacing)+1,0),plate=3*total/16;
 return [[s.spec+' × 8 ft field stud',baseStud,Math.ceil(baseStud*(100+s.waste)/100)],[s.spec+' × 16 ft plate',Math.ceil(plate),Math.ceil(plate*(100+s.waste)/100)]];}
function key(){if(usingTrace())return JSON.stringify([s.title,s.take,s.refs[s.take].name,traceLen(s.refs[s.take]),s.spec,s.spacing,s.waste]);return JSON.stringify([s.title,s.w,s.d,s.rooms,s.scheme,s.spec,s.spacing,s.waste,...edits(s).filter(e=>e.kind==="Wall").map(e=>e.coords)])}
function currentBids(){const k=key();return s.bids[k]??=[['Supplier A','','',''],['Supplier B','','',''],['Supplier C','','','']]}
function renderBids(){document.querySelectorAll('.bidGuard').forEach(n=>n.textContent=bidNotice(s)+(s.bidRevisions?.[key()]&&s.bidRevisions[key()]!==bidRevision(s)?' Drawing changed. Reconfirm unit prices.':''));const bids=currentBids(),m=materials();$('bids').innerHTML='<thead><tr><th>Quote line</th>'+bids.map((b,i)=>'<th><input aria-label="Supplier '+(i+1)+' name" data-i="'+i+'" data-j="0" value="'+escapeHTML(b[0])+'"></th>').join('')+'</tr></thead><tbody>'+[m[0][0]+' · per piece',m[1][0]+' · per piece','Delivery + quoted tax ($)'].map((name,j)=>'<tr><td>'+name+'</td>'+bids.map((b,i)=>'<td><input aria-label="'+escapeHTML(b[0]+' '+name)+'" type="number" min="0" step=".01" data-i="'+i+'" data-j="'+(j+1)+'" value="'+escapeHTML(b[j+1])+'"></td>').join('')+'</tr>').join('')+'<tr><th>Delivered total</th>'+bids.map((b,i)=>'<td id="total'+i+'"></td>').join('')+'</tr></tbody>';totals()}
function totals(){if(holdTakeoff(s)&&!usingTrace()){for(let i=0;i<3;i++)$('total'+i).textContent='Independent counts needed';return}const m=materials();currentBids().forEach((b,i)=>{$('total'+i).textContent=b.slice(1).every(n=>n!==''&&Number.isFinite(+n)&&+n>=0)?money(b[1]*m[0][2]+b[2]*m[1][2]+Number(b[3])):'Incomplete'})}
$('bids').oninput=e=>{const el=e.target;if(!el.dataset.i)return;currentBids()[+el.dataset.i][+el.dataset.j]=el.value; (s.bidRevisions??={})[key()]=bidRevision(s);totals();persist()};
function persist(){try{localStorage.setItem('planmill-v1',JSON.stringify(s))}catch{$('notice').textContent='Browser storage unavailable. Use Save project to keep changes.'}}
function render(){document.title=s.title+' · Planmill';$('heading').textContent=s.title;renderPlan();$('bom').innerHTML=materials().map(([n,b,q])=>'<tr><td>'+n+'</td><td>'+b+'</td><td><b>'+q+'</b></td><td>pieces</td></tr>').join('');$('basis').textContent='Studs per wall run = round up (length in inches ÷ spacing) + 1. Plates = three times total wall length ÷ 16 ft. Quote quantities include '+s.waste+'% waste before final rounding.';$('scope').textContent=scope;renderBids();refreshExtensions()}
function row(name='',weight=1){const r=document.createElement('div');r.className='roomrow';r.innerHTML='<input aria-label="Room name" maxlength="32"><input aria-label="Relative room size" type="number" min=".25" max="10" step=".25"><button title="Move room up" aria-label="Move room up">↑</button><button title="Remove room" aria-label="Remove room">×</button>';r.children[0].value=name;r.children[1].value=weight;r.children[2].onclick=()=>{if(r.previousElementSibling)r.parentElement.insertBefore(r,r.previousElementSibling)};r.lastChild.onclick=()=>r.remove();$('rooms').append(r)}
function controls(){restoreExtras();for(const [id,k] of [['width','w'],['depth','d'],['titleField','title'],['scheme','scheme'],['brief','brief']])$(id).value=s[k];$('rooms').replaceChildren();s.rooms.forEach(r=>row(...r));$('settings').innerHTML='';for(const [k,label,choices] of [['spec','Nominal lumber',['2×4','2×6']],['spacing','Stud spacing (in)',[16,24]],['waste','Waste (%)',[...new Set([0,5,10,15,20,s.waste])].sort((a,b)=>a-b)]]){const lab=document.createElement('label');lab.textContent=label;const sel=document.createElement('select');sel.innerHTML=choices.map(x=>'<option>'+x+'</option>').join('');sel.value=s[k];sel.onchange=()=>{s[k]=k==='spec'?sel.value:+sel.value;render();persist()};lab.append(sel);$('settings').append(lab)}}
$('add').onclick=()=>{if($('rooms').children.length<20)row()};
$('generate').onclick=()=>{try{const next={...s,title:$('titleField').value.trim()||s.title,w:+$('width').value,d:+$('depth').value,rooms:[...$('rooms').children].map(r=>[r.children[0].value.trim(),+r.children[1].value]),brief:$('brief').value,scheme:$('scheme').value};if(!valid(next))throw Error('Use a project name, 8–200 ft dimensions and 1–20 named rooms with weights from 0.25 to 10.');geometry(next);firstPoint=null;s=next;if(s.project)s.project.drawn=true;render();persist();$('err').textContent='';$('notice').textContent='Drawing and quantities updated.'}catch(e){$('err').textContent=e.message}};
$('read').onclick=()=>{const t=$('brief').value.toLowerCase(),foot=t.match(/(\d+(?:\.\d+)?)\s*(?:feet|ft|′|')?\s*(?:x|×|by)\s*(\d+(?:\.\d+)?)/),names=[],words={a:1,an:1,one:1,two:2,three:3,four:4,five:5,six:6};const re=/\b(?:(\d+|a|an|one|two|three|four|five|six)[ -]+)?(living room|great room|family room|dining room|primary bedroom|bedroom|bathroom|bath|kitchen|office|garage|workshop|studio|laundry room|mudroom|pantry|closet|guest room|storage room|playroom)s?\b/g;
 for(const m of t.matchAll(re)){const count=words[m[1]]??Number(m[1]??1);if(count<1||names.length+count>20){$('err').textContent='Use 1–20 rooms per floor.';return}let n=m[2][0].toUpperCase()+m[2].slice(1);for(let i=0;i<count;i++)names.push([n+(count>1?' '+(i+1):''),/living|great|family|garage|workshop/.test(m[2])?2:/bath|pantry|closet/.test(m[2])?.6:1]);}
 if(!foot&&!names.length){$('err').textContent='Enter a footprint such as 36 × 24 ft or list room names. You can also enter custom rooms below.';return}
 if(foot){$('width').value=foot[1];$('depth').value=foot[2]}if(names.length){$('rooms').replaceChildren();names.forEach(r=>row(...r))}
 $('err').textContent='Captured '+(foot?foot[1]+' × '+foot[2]+' ft':'existing footprint')+' and '+(names.length?names.length+' rooms':'existing room list')+'. Review these fields, then choose Draw this plan. Other brief details require manual review.'};
document.querySelectorAll('[data-page]').forEach(b=>b.onclick=()=>{document.querySelectorAll('[data-page]').forEach(t=>{const on=t===b;t.classList.toggle('active',on);$(t.dataset.page).hidden=!on});$('notice').textContent=''});
function download(name,content,type){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([content],{type}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)}
$('save').onclick=()=>download(s.title+'.json',JSON.stringify(s,null,2),'application/json');
$('cad').onclick=()=>{
 const g=geometry(s),pairs=[];if(ranchPlan(s,true))ranchOpenings(s,g);
 const pair=(code,value)=>pairs.push(code,String(value));
 const point=(x,y)=>g.flip?[y*12,(s.d-x)*12]:[x*12,(s.d-y)*12];
 function line(layer,a,b){pair(0,'LINE');pair(8,layer);pair(10,a[0]);pair(20,a[1]);pair(30,0);pair(11,b[0]);pair(21,b[1]);pair(31,0)}
 pair(0,'SECTION');pair(2,'HEADER');pair(9,'$INSUNITS');pair(70,1);pair(0,'ENDSEC');pair(0,'SECTION');pair(2,'ENTITIES');
 for(const [x,y,X,Y] of g.segments)line('WALL_CENTERLINES',point(x,y),point(X,Y));
 for(const [x,y,X,Y] of g.windows)line('WINDOW_LOCATIONS',point(x,y),point(X,Y));
 for(const [x,y,dx,dy,side] of g.doors){line('DOOR_OPENINGS',point(x,y),point(x+3*dx,y+3*dy));line('DOOR_LEAVES',point(x,y),point(x-3*dy*side,y+3*dx*side))}
 for(const c of g.cells){const [x,y]=point(c.x+c.w/2,c.y+c.h/2);pair(0,'TEXT');pair(8,'ROOM_NAMES');pair(10,x);pair(20,y);pair(40,4);pair(1,c.name.replace(/[\r\n]/g,' '))}
 pair(0,'ENDSEC');pair(0,'EOF');download(s.title+' - centerlines inches.dxf',pairs.join('\r\n')+'\r\n','application/dxf')
};
function check(v){if(!valid(v)||!v.bids||Array.isArray(v.bids)||typeof v.bids!=='object'||!Object.values(v.bids).every(bs=>Array.isArray(bs)&&bs.length===3&&bs.every(b=>Array.isArray(b)&&b.length===4&&b.every(x=>typeof x==='string'))))throw Error();validateExtras(v);geometry(v);return v}
$('open').onchange=async e=>{try{const v=check(JSON.parse(await e.target.files[0].text()));attachImported(v)}catch{$('notice').textContent='Could not open that project. Choose a valid Planmill JSON file.'}e.target.value=''};
document.querySelectorAll('.rfq').forEach(b=>b.onclick=()=>{const hold=holdTakeoff(s),rows=[['Project',s.title],['Scope','Preliminary wall framing only'],...bidRows(s),(usingTrace()?['Traced sheet',s.refs[s.take].name]:['Generated footprint (ft)',s.w,s.d]),...(hold?[]:[['Stud spacing (in)',s.spacing,'Waste (%)',s.waste]]),['Material','Pieces requested','Unit price USD','Species / grade / treatment','Available quantity','Substitution / notes'],...(hold?[[planKey(s)==='680677VR'?'Exterior framing 2×6':'Exterior framing','Independent takeoff required'],['Interior framing','Confirm stock and quantities by sheet']]:materials().map(([n,,q])=>[n,q,'','','',''])),['Delivery charge USD'],['Tax USD'],['Lead time'],['Quote valid through'],['Supplier / contact'],['Estimator assumptions',hold?'No app quantities supplied. Confirm all sizes, lengths and counts from current drawings.':scope]];const csv=rows.map(r=>r.map(v=>'"'+String(v).replace(/^\s*[=+@-]/,"'$&").replaceAll('"','""')+'"').join(',')).join('\r\n');download(s.title+' - lumber RFQ.csv','\uFEFF'+csv,'text/csv;charset=utf-8')});
const lotNames={w:'Lot width',d:'Lot depth',front:'Front setback',rear:'Rear setback',left:'Left setback',right:'Right setback',x:'House from left',y:'House from front'};
for(const [k,n] of Object.entries(lotNames))$('lotFields').insertAdjacentHTML('beforeend','<label>'+n+' (ft)<input required type="number" min="'+('wd'.includes(k)?'.01':'0')+'" max="100000" step="any" id="lot_'+k+'"></label>');
const num=n=>Number(n.toFixed(2));
const rect=(x,y,w,h,attr)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" '+attr+'/>';
const label=(x,y,t)=>'<text x="'+x+'" y="'+y+'" text-anchor="middle" font-family="Arial" font-size="13" fill="#243e34">'+escapeHTML(t)+'</text>';
function siteSheet(){
 const l=s.lot;if(!l)return {svg:label(340,190,'Enter the lot dimensions to place your floor plan.'),msg:'Lot dimensions pending.'};
 const scale=Math.min(510/Math.max(l.w,l.x+s.w),285/Math.max(l.d,l.y+s.d)),a=75,b=327;
 const box=(x,y,w,h,attrs)=>rect(a+x*scale,b-(y+h)*scale,w*scale,h*scale,attrs);
 const ok=l.x>=l.left&&l.y>=l.front&&l.x+s.w<=l.w-l.right&&l.y+s.d<=l.d-l.rear;
 let svg=box(0,0,l.w,l.d,'fill="#eff2e6" stroke="#254735" stroke-width="2"')+box(l.left,l.front,l.w-l.left-l.right,l.d-l.front-l.rear,'fill="none" stroke="#718164" stroke-dasharray="6 4"')+box(l.x,l.y,s.w,s.d,'fill="'+(ok?'#bfd0b0':'#f0bfb0')+'" stroke="#294e3a"')+label(a+l.w*scale/2,b+22,'Front · '+dim(l.w))+label(a+l.w*scale/2,b-l.d*scale-10,'Lot depth '+dim(l.d));
 svg+=yard2D(scale);const outside=yardItems().filter(i=>i.x+i.w>l.w||i.y+i.d>l.d).length;return {svg,msg:(ok?'Footprint fits the entered setbacks.':'Footprint crosses an entered setback or lot boundary.')+' Lot '+num(l.w*l.d).toLocaleString()+' ft² · '+num(l.w*l.d/43560)+' acres · footprint coverage '+num(100*s.w*s.d/(l.w*l.d))+'%. Rear grade '+num(s.yard?.rise||0)+' ft relative to front.'+(outside?' '+outside+' exterior object(s) extend beyond the revised lot.':'')}
}
function drawSite(){const a=siteSheet();$('siteSvg').setAttribute('viewBox','0 0 680 380');$('siteSvg').innerHTML=a.svg;$('fit').textContent=a.msg;refreshYard()}
$('parcel').onsubmit=e=>{e.preventDefault();const l=Object.fromEntries(Object.keys(lotNames).map(k=>[k,+$('lot_'+k).value]));if(l.left+l.right>=l.w||l.front+l.rear>=l.d){$('lotError').textContent='Setbacks must leave some buildable area.';return}if(s.lot?.poly){if(l.w!==s.lot.w||l.d!==s.lot.d){$('lotError').textContent='Clear the irregular outline before changing its dimensions.';return}l.poly=s.lot.poly}$('lotError').textContent='';s.lot=l;saveLotInputs();render();persist()};
let selected=0,activeWall=0,mode='',start=null,which=0,queue=[],doc=null,docName='',busy=false;
const ref=()=>s.refs?.[selected];
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const traceLen=r=>r.lines.map(([a,b])=>dist(a,b)*r.ft);
function traceSVG(r,show,edit){let out=show?'<image href="'+r.img+'" width="'+r.w+'" height="'+r.h+'"/>':'';
 r.lines.forEach(([a,b],i)=>{const col=i===activeWall&&edit?'#c14922':'#106a66';out+='<line x1="'+a[0]+'" y1="'+a[1]+'" x2="'+b[0]+'" y2="'+b[1]+'" stroke="'+col+'" stroke-width="3" vector-effect="non-scaling-stroke"/>';if(edit&&i===activeWall)for(const p of [a,b])out+='<circle cx="'+p[0]+'" cy="'+p[1]+'" r="'+r.w/160+'" fill="'+col+'"/>'});if(edit&&start)out+='<circle cx="'+start[0]+'" cy="'+start[1]+'" r="'+r.w/130+'" fill="#f46822"/>';return out}
function showRef(){const refs=s.refs||[];if(selected>=refs.length)selected=0;$('library').innerHTML=refs.map((r,i)=>'<option value="'+i+'">'+escapeHTML(r.name)+'</option>').join('');$('studio').hidden=!refs.length;if(!ref())return;const r=ref();$('library').value=selected;$('rev').value=r.notes;$('trace').setAttribute('viewBox','0 0 '+r.w+' '+r.h);$('trace').innerHTML=traceSVG(r,$('underlay').checked,true);$('walls').innerHTML=r.lines.map((l,i)=>'<option value="'+i+'">Wall '+(i+1)+' · '+dim(traceLen(r)[i])+'</option>').join('');activeWall=Math.min(activeWall,Math.max(0,r.lines.length-1));$('walls').value=activeWall;$('wall').disabled=!r.ft;$('removeWall').disabled=$('endpoint').disabled=!r.lines.length}
function changed(){render();persist()}
function tool(m,msg){mode=m;start=null;$('feedback').textContent=msg;showRef()}
$('library').onchange=e=>{selected=+e.target.value;activeWall=0;tool('','')};$('walls').onchange=e=>{activeWall=+e.target.value;tool('','')};$('underlay').onchange=showRef;
$('calibrate').onclick=()=>tool('scale','Click the endpoints of a known dimension on this sheet.');
$('wall').onclick=()=>tool('wall','Click the start and end of a wall centerline.');
$('endpoint').onclick=()=>tool('pick','Click near the endpoint to move.');
$('removeWall').onclick=()=>{ref().lines.splice(activeWall,1);tool('','Wall deleted.');changed()};
$('rev').oninput=()=>{ref().notes=$('rev').value;persist();buildBook()};
$('trace').onclick=e=>{
 const r=ref();if(!r||!mode)return;
 const p=new DOMPoint(e.clientX,e.clientY).matrixTransform($('trace').getScreenCTM().inverse()),pt=[num(p.x),num(p.y)];if(pt[0]<0||pt[0]>r.w||pt[1]<0||pt[1]>r.h)return;
 if(mode==='pick'){const l=r.lines[activeWall];which=dist(pt,l[0])<dist(pt,l[1])?0:1;mode='move';$('feedback').textContent='Click the new endpoint location.';return}
 if(mode==='move'){if(dist(pt,r.lines[activeWall][1-which])<1)return;r.lines[activeWall][which]=pt;tool('','Wall updated.');changed();return}
 if(!start){start=pt;showRef();return}const d=dist(start,pt);if(d<1)return;
 if(mode==='scale'){const ft=+$('known').value;if(!(ft>0&&ft<=100000)){tool('','Enter a positive known distance first.');return}r.ft=ft/d;tool('','Sheet calibrated. You can now trace walls.')}
 else{r.lines.push([start,pt]);activeWall=r.lines.length-1;tool('wall','Wall added. Click two points for another wall.')}
 changed()
};

const catalog=[{"u": "https://www.architecturaldesigns.com/house-plans/contemporary-duplex-house-plan-with-3-bed-units-1266-sq-ft-each-100322ghr", "id": "100322GHR", "name": "Contemporary Duplex House Plan with 3 Bed Units - 1266 Sq Ft Each", "sq": "2,532", "beds": "6", "stories": "2", "Width": 30, "Depth": 53, "note": "Each front door opens into a great room, with stairs on the shared wall and a primary suite beyond the kitchen. This is a useful narrow-duplex reference when one bedroom must work on the entry level.", "units": 2}, {"u": "https://www.architecturaldesigns.com/house-plans/duplex-house-plan-with-matching-1106-square-foot-3-bed-units-100303ghr", "id": "100303GHR", "name": "Duplex House Plan with Matching 1106 Square Foot 3-Bed Units", "sq": "2,212", "beds": "6", "stories": "1", "Width": 40, "Depth": 62, "note": "Three bedrooms fit on one level in each half. The inner band carries baths and utility spaces while bedrooms get outside walls. Test this arrangement before allocating frontage to a stair.", "units": 2}, {"u": "https://www.architecturaldesigns.com/house-plans/stunning-modern-farmhouse-house-plan-with-three-bedrooms-and-three-baths-100381ghr", "id": "100381GHR", "name": "Stunning Modern Farmhouse House Plan with Three Bedrooms and Three Baths", "sq": "2,654", "beds": "6", "stories": "1", "Width": 40, "Depth": 67.5, "note": "Each mirrored unit gives three bedrooms access to three baths. Compare that extra plumbing and lost closet area against the simpler two-bath alternatives before requesting a framing price.", "units": 2}, {"u": "https://www.architecturaldesigns.com/house-plans/narrow-modern-urban-duplex-with-spacious-layout-and-stylish-design-100354ghr", "id": "100354GHR", "name": "Narrow Modern Urban Duplex with Spacious Layout and Stylish Design", "sq": "2,594", "beds": "6", "stories": "2", "Width": 19, "Depth": 74, "note": "The two homes stack vertically. A ground-level porch and upper balcony serve similar rear bedrooms. Reserve space for upstairs access before fitting the same room program into a narrow parcel.", "units": 2}, {"u": "https://www.architecturaldesigns.com/house-plans/chic-modern-farmhouse-quad-plex-plan-with-4-beds-and-first-floor-master-suite-100365ghr", "id": "100365GHR", "name": "Chic Modern Farmhouse Quad Plex Plan with 4 Beds and First-Floor Master Suite", "sq": "2,416", "beds": "4", "stories": "2", "Width": 28.5, "Depth": 48.5, "note": "Four compact homes use a stair and upper breezeway for access. Study how much exterior circulation the four doors require when comparing usable area per unit.", "units": 4}, {"u": "https://www.architecturaldesigns.com/house-plans/narrow-modern-fourplex-house-plan-with-two-971-sq-ft-units-and-two-674-sq-ft-units-100329ghr", "id": "100329GHR", "name": "Narrow Modern Fourplex House Plan with Two 971 Sq Ft Units and Two 674 Sq Ft Units", "sq": "3,290", "beds": "6", "stories": "2", "Width": 28.5, "Depth": 70.16666666666667, "note": "The fourplex mixes outer two-bedroom layouts with inner loft layouts. The open-to-below areas make the unit mix possible but reduce usable upper-floor area.", "units": 4}, {"u": "https://www.architecturaldesigns.com/house-plans/duplex-house-plan-for-your-narrow-lot-919-sq-ft-2-bed-units-38006lb", "id": "38006LB", "name": "Duplex House Plan for Your Narrow Lot - 919 Sq Ft 2 Bed Units", "sq": "1,838", "beds": "4", "stories": "2", "Width": 30, "Depth": 32, "note": "Each townhouse has its own rear patio directly off the kitchen/dining space. Two bedrooms share the upstairs bath. This is a good benchmark for two outdoor spaces on a 30-foot-wide building.", "units": 2}, {"u": "https://www.architecturaldesigns.com/house-plans/transitional-duplex-house-plan-with-1329-square-foot-3-bed-units-100307ghr", "id": "100307GHR", "name": "Transitional Duplex House Plan with 1329 Square Foot 3 Bed Units", "sq": "2,658", "beds": "6", "stories": "2", "Width": 32.166666666666664, "Depth": 52, "note": "Each half combines a deep primary bedroom downstairs with two bedrooms and laundry upstairs. Compare the benefit of upstairs laundry against the distance from the primary suite.", "units": 2}, {"u": "https://www.architecturaldesigns.com/house-plans/scandinavian-inspired-duplex-house-plan-with-full-floor-units-800-sq-ft-100318ghr", "id": "100318GHR", "name": "Scandinavian-Inspired Duplex House Plan with Full-Floor Units - 800 Sq Ft", "sq": "1,600", "beds": "4", "stories": "2", "Width": 20, "Depth": 48.5, "note": "One home occupies each floor, with the upper stair at the front porch. Check how that front stair affects independent entries and daylight at the living-room end.", "units": 2}, {"u": "https://www.architecturaldesigns.com/house-plans/modern-style-duplex-house-plan-with-full-floor-2-bed-2-bath-800-sq-ft-units-100317ghr", "id": "100317GHR", "name": "Modern Style Duplex House Plan with Full-Floor 2-Bed 2-Bath 800 Sq Ft Units", "sq": "1,588", "beds": "4", "stories": "2", "Width": 20.916666666666668, "Depth": 40, "note": "The stacked units put the stair down the side, freeing front balcony space. Compare the side-access clearance with the front-stair arrangement in 100318GHR.", "units": 2}, {"u": "https://www.architecturaldesigns.com/house-plans/new-american-duplex-house-plan-with-3-bed-units-1154-sq-ft-each-100320ghr", "id": "100320GHR", "name": "New American Duplex House Plan with 3 Bed Units - 1154 Sq Ft Each", "sq": "2,308", "beds": "6", "stories": "1", "Width": 40, "Depth": 69.33333333333333, "note": "The mirrored three-bedroom homes put their baths toward the common wall and provide separate front entries. Study the rear outdoor access when placing this footprint on a lot.", "units": 2}, {"u": "https://www.architecturaldesigns.com/house-plans/exclusive-new-american-duplex-with-open-layouts-for-the-narrow-lot-85338ms", "id": "85338MS", "name": "Exclusive New American Duplex with Open Layouts for the Narrow Lot", "sq": "2,694", "beds": "6", "stories": "2", "Width": 20, "Depth": 73, "note": "The published footprint is only 20 feet wide, with one long home per level. All three bedrooms line up behind the great room. Check daylight, stairs and furniture circulation along the depth.", "units": 2}, {"u": "https://www.architecturaldesigns.com/house-plans/2-bed-ranch-duplex-with-l-shape-kitchen-752-per-unit-420163wnt", "id": "420163WNT", "name": "2-Bed Ranch Duplex with L-Shape Kitchen - 752 Per Unit", "sq": "1,504", "beds": "4", "stories": "1", "Width": 43, "Depth": 41.5, "note": "Both two-bedroom units open from one broad covered porch. Each places laundry beside dining and the bath toward the front. Decide how to give each entry privacy under a shared roof.", "units": 2}, {"u": "https://www.architecturaldesigns.com/house-plans/one-story-transitional-style-duplex-with-2-bed-units-under-900-square-feet-100310ghr", "id": "100310GHR", "name": "One Story Transitional-Style Duplex with 2 Bed Units Under 900 Square Feet", "sq": "1,777", "beds": "4", "stories": "1", "Width": 42, "Depth": 44.5, "note": "Separate side-facing entry zones lead to front dining areas, while the two baths collect near each unit\u2019s center. Compare the front dining projection against a simpler rectangle.", "units": 2}, {"u": "https://www.architecturaldesigns.com/house-plans/traditional-duplex-house-plan-for-narrow-lot-1000-sq-ft-per-unit-67838mg", "id": "67838MG", "name": "Traditional Duplex House Plan for Narrow Lot 1000 Sq Ft Per Unit", "sq": "2,000", "beds": "6", "stories": "2", "Width": 20, "Depth": 50, "note": "The mirrored units concentrate kitchens and powder rooms at the common wall downstairs, then place the bedrooms upstairs. Compare that service layout with a main-floor-bedroom option.", "units": 2}, {"u": "https://www.architecturaldesigns.com/house-plans/new-american-duplex-house-plan-with-3-bed-2-bath-1143-sq-ft-units-100324ghr", "id": "100324GHR", "name": "New American Duplex House Plan with 3-Bed, 2-Bath, 1143 Sq Ft Units", "sq": "2,286", "beds": "6", "stories": "1", "Width": 39.5, "Depth": 60.416666666666664, "note": "Each unit has a small exterior recess beside its bedroom corridor. Those recesses bring an outside edge deeper into the plan but add corners to the wall takeoff.", "units": 2}, {"u": "https://www.architecturaldesigns.com/house-plans/traditional-3-bedroom-ranch-house-plan-with-inviting-front-porch-680677vr", "id": "680677VR", "name": "Traditional 3 Bedroom Ranch House Plan with Inviting Front Porch", "sq": "1,273", "beds": "3", "stories": "1", "Width": 28, "Depth": 47, "note": "The long ranch groups kitchen and family room at the front and three bedrooms behind them. Side-by-side baths are unnecessary here, so trace the actual wet-wall locations before pricing.", "units": 1}, {"u": "https://www.architecturaldesigns.com/house-plans/budget-conscious-house-plan-with-lengthy-front-porch-1120-sq-ft-420007wnt", "id": "420007WNT", "name": "Budget-Conscious House Plan with Lengthy Front Porch - 1120 Sq Ft", "sq": "1,120", "beds": "3", "stories": "1", "Width": 40, "Depth": 42, "note": "The sleeping rooms occupy one side while kitchen, dining and living occupy the other. The front porch spans the facade and the rear porch connects to dining. Compare both porches separately in quotes.", "units": 1}, {"u": "https://www.architecturaldesigns.com/house-plans/charming-cottage-style-house-plan-with-3-bedrooms-and-main-level-living-267104spk", "id": "267104SPK", "name": "Charming Cottage Style House Plan with 3 Bedrooms and Main Level Living", "sq": "1,008", "beds": "3", "stories": "1", "Width": 28, "Depth": 36, "note": "A short central passage serves the bedrooms and bathrooms. A side kitchen door gives direct access outdoors without crossing the great room. Test that door against the driveway location.", "units": 1}, {"u": "https://www.architecturaldesigns.com/house-plans/exclusive-2-bed-small-house-plan-with-optional-3rd-bed-upstairs-46434la", "id": "46434LA", "name": "Exclusive 2-Bed Small House Plan with Optional 3rd Bed Upstairs", "sq": "1,265", "beds": "2 - 3", "stories": "2", "Width": 36.583333333333336, "Depth": 56.333333333333336, "note": "Two bedrooms fit downstairs, with a loft or optional third bedroom upstairs. Compare finished area and stair cost with a single-story three-bedroom scheme.", "units": 1}, {"u": "https://www.architecturaldesigns.com/house-plans/1121-square-foot-farmhouse-cottage-with-3-bedrooms-430823sng", "id": "430823SNG", "name": "1121 Square Foot Farmhouse Cottage with 3 Bedrooms", "sq": "1,121", "beds": "3", "stories": "2", "Width": 32, "Depth": 24.166666666666668, "note": "One bedroom sits on the entry level and two upstairs. A rear deck opens off the kitchen, so the usable back yard and deck depth matter as much as the house footprint.", "units": 1}, {"u": "https://www.architecturaldesigns.com/house-plans/economical-3-bed-new-american-cottage-with-large-deck-677000nwl", "id": "677000NWL", "name": "Economical 3-Bed New American Cottage with Large Deck", "sq": "967", "beds": "3", "stories": "1", "Width": 25.5, "Depth": 38, "note": "The living room and kitchen share the deck end of a rectangular footprint. The bedroom hall starts beside the kitchen. Study whether the deck entry suits the street orientation.", "units": 1}, {"u": "https://www.architecturaldesigns.com/house-plans/1200-square-foot-hipped-roof-cottage-house-plan-architectural-designs-865001shw", "id": "865001SHW", "name": "1200 Square Foot Hipped Roof Cottage House Plan - Architectural Designs", "sq": "1,200", "beds": "3", "stories": "1", "Width": 40, "Depth": 30, "note": "The drawing dimensions the main rectangle at 40 by 30 feet. Adjacent baths and a laundry near the back porch make this useful for testing a compact service core.", "units": 1}, {"u": "https://www.architecturaldesigns.com/house-plans/stylish-3-bedroom-modern-farmhouse-house-plan-with-split-bedrooms-405072fdc", "id": "405072FDC", "name": "Stylish 3-Bedroom Modern Farmhouse House Plan with Split Bedrooms", "sq": "1,312", "beds": "3", "stories": "1", "Width": 41, "Depth": 32, "note": "The primary suite lies across the vaulted living and dining space from the secondary bedrooms. The laundry sits at the rear service entry. Use this as a split-bedroom reference.", "units": 1}, {"u": "https://www.architecturaldesigns.com/house-plans/narrow-lot-3-bed-house-plan-with-5-foot-deep-front-porch-1100-sq-ft-420116wnt", "id": "420116WNT", "name": "Narrow Lot 3-Bed House Plan with 5-Foot Deep Front Porch - 1100 Sq Ft", "sq": "1,100", "beds": "3", "stories": "1", "Width": 20, "Depth": 60, "note": "A 20-foot-wide plan fits three bedrooms behind an open front living space. Check the long hall against furniture delivery and daylight before committing to that width.", "units": 1}, {"u": "https://www.architecturaldesigns.com/house-plans/sleek-contemporary-2-3-bed-house-plan-with-flex-room-and-covered-porch-421038hfc", "id": "421038HFC", "name": "Sleek Contemporary 2-3 Bed House Plan with Flex Room and Covered Porch", "sq": "1,338", "beds": "2 - 3", "stories": "1", "Width": 28, "Depth": 50.5, "note": "The flex room can serve as bedroom or office. The laundry and second bath occupy the center. Compare this 28-foot-wide version with the narrower 421010HFC.", "units": 1}, {"u": "https://www.architecturaldesigns.com/house-plans/3-bedroom-country-style-house-plan-with-large-open-floor-plan-1334-sq-ft-25039dh", "id": "25039DH", "name": "3-Bedroom Country Style House Plan with Large Open Floor Plan - 1334 Sq Ft", "sq": "1,334", "beds": "3", "stories": "1", "Width": 46, "Depth": 43, "note": "The great room runs between a front porch and rear kitchen/dining area. Secondary bedrooms sit opposite the primary suite. Test the straight route to the rear deck.", "units": 1}, {"u": "https://www.architecturaldesigns.com/house-plans/cozy-3-bedroom-modern-farmhouse-with-flexible-layout-and-spacious-front-porch-421024hfc", "id": "421024HFC", "name": "Cozy 3-Bedroom Modern Farmhouse with Flexible Layout and Spacious Front Porch ", "sq": "1,458", "beds": "2 - 3", "stories": "1", "Width": 37.166666666666664, "Depth": 42.166666666666664, "note": "A rear flex room sits beside the secondary entrance and laundry. The stepped front porch offers two outdoor zones. Price the additional porch corners explicitly.", "units": 1}, {"u": "https://www.architecturaldesigns.com/house-plans/craftsman-starter-home-12727ma", "id": "12727MA", "name": "Craftsman Starter Home", "sq": "1,064", "beds": "3", "stories": "1", "Width": 28, "Depth": 38, "note": "The alternate drawing shows what happens when basement stairs occupy part of the living-room edge. Compare the two versions before setting a foundation or ordering floor framing.", "units": 1}, {"u": "https://www.architecturaldesigns.com/house-plans/3-bed-country-house-plan-with-open-concept-living-under-1200-sq-ft-380025ash", "id": "380025ASH", "name": "3-Bed Country House Plan with Open Concept Living Under 1200 Sq Ft", "sq": "1,200", "beds": "3", "stories": "1", "Width": 31, "Depth": 48, "note": "The front and rear bedrooms occupy opposite ends of the same wing, with the living spaces alongside. A pantry and utility room sit near the kitchen. Check how the stepped perimeter fits the yard.", "units": 1}, {"u": "https://www.architecturaldesigns.com/house-plans/simple-3-bedroom-modern-cottage-house-plan-1200-sq-ft-421010hfc", "id": "421010HFC", "name": "Simple 3-Bedroom Modern Cottage House Plan - 1200 Sq Ft", "sq": "1,200", "beds": "2 - 3", "stories": "1", "Width": 25, "Depth": 50.5, "note": "This 25-foot-wide relative of 421038HFC retains the flex room and laundry. Compare living-room furniture clearances to see what the three-foot width reduction costs.", "units": 1}, {"u": "https://www.architecturaldesigns.com/house-plans/15-foot-wide-3-bed-house-plan-under-1200-square-feet-85384ms", "id": "85384MS", "name": "15-Foot Wide 3-Bed House Plan Under 1200 Square Feet", "sq": "1,163", "beds": "3", "stories": "2", "Width": 15, "Depth": 57.333333333333336, "note": "A rear garage connects to the kitchen while all bedrooms sit upstairs. This is a useful reference for a narrow site with confirmed rear vehicle access.", "units": 1}, {"u": "https://www.architecturaldesigns.com/house-plans/modern-3-story-townhouse-duplex-with-asymmetrical-2-bed-units-85375ms", "id": "85375MS", "name": "Modern 3-Story Townhouse Duplex with Asymmetrical 2-Bed Units", "sq": "1,550", "beds": "4", "stories": "3", "Width": 32, "Depth": 48.416666666666664, "note": "Ground-floor offices sit behind the garages, living spaces occupy the middle level, and bedrooms sit above. Check stair travel and independent office access before adopting a live/work program.", "units": 2}, {"u": "https://www.architecturaldesigns.com/house-plans/15-foot-wide-skinny-3-story-modern-house-plan-85379ms", "id": "85379MS", "name": "15-Foot-Wide Skinny 3-Story Modern House Plan", "sq": "1,562", "beds": "3", "stories": "3", "Width": 15, "Depth": 50.5, "note": "A ground-floor suite behind the garage gives the three-story home a private entry-level room. The full middle floor is living space. Compare that separation against daily stair travel.", "units": 1}, {"u": "https://www.architecturaldesigns.com/house-plans/cottage-ranch-duplex-house-plan-with-two-1-bed-units-52535wm", "id": "52535WM", "name": "Cottage Ranch Duplex House Plan with Two 1 Bed Units", "sq": "1,920", "beds": "2", "stories": "1", "Width": 24, "Depth": 40, "note": "A compact linear sequence runs from living room through kitchen to bedroom in each half. Compare the small work surfaces and storage against the larger one-bedroom duplexes.", "units": 2}, {"u": "https://www.architecturaldesigns.com/house-plans/duplex-ranch-house-plan-with-two-private-one-bedroom-units-680684vr", "id": "680684VR", "name": "Duplex Ranch House Plan with Two Private One-Bedroom Units", "sq": "1,248", "beds": "2", "stories": "1", "Width": 48.416666666666664, "Depth": 29, "note": "This broad, shallow duplex puts the two open living/kitchen areas side by side and provides separate utility rooms. A useful alternative where buildable depth is scarce.", "units": 2}, {"u": "https://www.architecturaldesigns.com/house-plans/country-ranch-duplex-home-plan-with-1-bed-units-612-sq-ft-each-420145wnt", "id": "420145WNT", "name": "Country Ranch Duplex Home Plan with 1-Bed Units - 612 Sq Ft Each", "sq": "1,224", "beds": "2", "stories": "1", "Width": 49, "Depth": 37, "note": "The paired one-bedroom homes share a front porch and have rear covered porches outside the bedrooms. Test bedroom-to-yard privacy and the lot width required.", "units": 2}, {"u": "https://www.architecturaldesigns.com/house-plans/1-bed-cottage-duplex-with-matching-units-992-sq-ft-52401wm", "id": "52401WM", "name": "1-Bed Cottage Duplex with Matching Units - 992 Sq Ft", "sq": "992", "beds": "2", "stories": "1", "Width": 32, "Depth": 33, "units": 2, "note": "Each one-bedroom unit includes a small office or optional bunk space near its bath. Compare the value of that extra room with the 395-square-foot unit in 52375WM."}, {"u": "https://www.architecturaldesigns.com/house-plans/one-story-duplex-house-plan-with-1-bed-units-395-sq-ft-per-unit-52375wm", "id": "52375WM", "name": "One-Story Duplex House Plan with 1-Bed Units - 395 Sq Ft Per Unit", "sq": "790", "beds": "2", "stories": "1", "Width": 32, "Depth": 26.666666666666668, "units": 2, "note": "Each 395-square-foot unit combines kitchen and living along the common wall, with the bedroom behind. Use this as the compact baseline when deciding what storage or workspace to add."}];
function showStudy(){
 const query=$('look').value.trim().toLowerCase(),matches=catalog.filter(r=>[r.id,r.name,r.note].join(' ').toLowerCase().includes(query)),prev=$('study').value;
 $('study').innerHTML=matches.map(r=>'<option value="'+r.id+'">'+escapeHTML(r.id+' · '+r.name)+'</option>').join('');
 if(matches.some(r=>r.id===prev))$('study').value=prev;
 const r=matches.find(r=>r.id===$('study').value);if(!r){$('studyNote').textContent='No matching plans.';return}
 let fit='Enter your lot to check this footprint.';
 if(s.lot){const l=s.lot,w=l.w-l.left-l.right,d=l.d-l.front-l.rear;fit='Buildable rectangle '+dim(w)+' × '+dim(d)+'. '+(r.Width<=w&&r.Depth<=d?'Fits in the listed orientation.':r.Depth<=w&&r.Width<=d?'Fits only after a quarter turn.':'Exceeds the buildable rectangle in both orientations.')+' Check parking, access and local requirements separately.'}
 $('studyNote').innerHTML='<b>'+escapeHTML(r.name)+'</b><p>'+dim(r.Width)+' wide × '+dim(r.Depth)+' deep · '+escapeHTML(r.sq)+' heated ft² · '+r.stories+' stories</p><p class="note">'+escapeHTML(r.note)+'</p><p class="note">'+escapeHTML(fit)+'</p><p class="note"><button type="button" class="linkbtn" data-gallery="'+escapeHTML(r.id)+'">View the publisher’s drawings and renders</button></p>'
}
$('look').oninput=showStudy;$('study').onchange=showStudy;

let pdfLib;
async function pdfModule(){if(!pdfLib){const blob=id=>URL.createObjectURL(new Blob([Uint8Array.from(atob($(id).textContent),c=>c.charCodeAt(0))],{type:'text/javascript'}));pdfLib=await import(blob('pdfCode'));pdfLib.GlobalWorkerOptions.workerSrc=blob('workerCode')}return pdfLib}
function appendRef(name,canvas){(s.refs??=[]).push({name,img:canvas.toDataURL('image/jpeg',.86),w:canvas.width,h:canvas.height,ft:0,lines:[],notes:''});selected=s.refs.length-1;activeWall=0;mode='';start=null}
async function advance(){if(busy)return;busy=true;$('upload').disabled=true;let info='';try{while(queue.length){const f=queue.shift();try{if(f.size>60*1024*1024)throw Error('Use a file under 60 MB.');if(f.type==='application/pdf'||/\.pdf$/i.test(f.name)){const lib=await pdfModule();doc=await lib.getDocument({data:new Uint8Array(await f.arrayBuffer()),isEvalSupported:false,useSystemFonts:true}).promise;docName=f.name;$('importer').hidden=false;$('pages').value='1';$('feedback').textContent=info+f.name+' · '+doc.numPages+' pages. Choose pages to add.';return}
 const img=await createImageBitmap(f),k=Math.min(1,2200/Math.max(img.width,img.height)),canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(img.width*k));canvas.height=Math.max(1,Math.round(img.height*k));const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height);img.close();appendRef(f.name,canvas);changed()
 }catch(e){info+=f.name+' could not be imported. '+e.message+' '}}$('feedback').textContent=info||'Reference library updated.'}finally{busy=false;$('upload').disabled=!!doc}}
$('upload').onchange=e=>{queue.push(...e.target.files);e.target.value='';advance()};
async function finishDoc(){await doc.destroy();doc=null;$('importer').hidden=true;busy=false;$('keep').disabled=$('skip').disabled=false;await advance()}
$('skip').onclick=finishDoc;
$('keep').onclick=async()=>{if(!doc||busy)return;let pages=new Set();for(const t of $('pages').value.replace(/[–—]/g,'-').split(',')){const m=t.trim().match(/^(\d+)(?:\s*-\s*(\d+))?$/),a=Number(m?.[1]),b=Number(m?.[2]||a);if(!m||a<1||b<a||b>doc.numPages||b-a>99){$('feedback').textContent='Choose valid page numbers from 1 to '+doc.numPages+'.';return}for(let i=a;i<=b;i++)pages.add(i)}
 busy=true;$('keep').disabled=$('skip').disabled=true;try{for(const n of pages){$('feedback').textContent='Reading page '+n+'…';const p=await doc.getPage(n),v=p.getViewport({scale:1}),view=p.getViewport({scale:2200/Math.max(v.width,v.height)}),c=document.createElement('canvas');c.width=Math.ceil(view.width);c.height=Math.ceil(view.height);await p.render({canvasContext:c.getContext('2d'),viewport:view}).promise;appendRef(docName+' · p. '+n,c);p.cleanup()}changed();await finishDoc()}catch(e){changed();$('feedback').textContent='Page import stopped. '+e.message;busy=false;$('keep').disabled=$('skip').disabled=false}};
function sheet(title,id,content,caption){return '<article class="plate"><div class="plateHead"><strong>'+escapeHTML(s.title)+'</strong><span>RESIDENTIAL CONCEPT STUDY</span></div>'+content+'<footer><div><b>'+escapeHTML(title)+'</b><p>'+escapeHTML(caption)+'</p></div><strong>'+escapeHTML(id)+'</strong></footer></article>'}
const diagram=(v,body)=>'<svg viewBox="'+v+'" role="img">'+body+'</svg>';
function buildBook(){const sheets=[];
 if(s.lot)sheets.push(sheet('Site plan','C–101',diagram('0 0 680 380',siteSheet().svg),siteSheet().msg+' Dashed outline shows entered setbacks.'));
 sheets.push(sheet('Ground floor','A–101',diagram('0 0 800 540',$('plan').innerHTML),'Centerline dimensions · '+s.rooms.length+' rooms · '+num(s.w*s.d)+' ft² gross footprint.'));
 referenceSheets(sheets);
 (s.refs||[]).forEach((r,i)=>{if(!r.lines.length&&!r.notes)return;sheets.push(sheet('Reference revision · '+r.name,'R–'+String(i+1).padStart(3,'0'),diagram('0 0 '+r.w+' '+r.h,traceSVG(r,true,false)),(r.notes||'Traced wall study.')+' · '+r.lines.length+' traced wall runs · '+dim(traceLen(r).reduce((a,b)=>a+b,0))+' total.'))});
 $('book').innerHTML=sheets.join('')
}
$('printSet').onclick=()=>window.print();
function refreshExtensions(){drawStudio();showStudy();drawSite();showRef();buildBook();const list=s.refs||[],sel=$('quantitySource');sel.innerHTML='<option value="-1">Generated ground floor</option>'+list.map((r,i)=>r.ft&&r.lines.length?'<option value="'+i+'">'+escapeHTML(r.name)+' · traced walls</option>':'').join('');sel.value=usingTrace()?s.take:-1;$('bidSource').textContent='Quantity source · '+sel.selectedOptions[0].textContent}
function usingTrace(){const r=s.refs?.[s.take];return !!(r?.ft&&r.lines?.length)}
$('quantitySource').onchange=e=>{s.take=+e.target.value;changed()};
function restoreExtras(){firstPoint=null;selected=0;activeWall=0;start=null;mode='';for(const k in lotNames)$('lot_'+k).value=s.lot?.[k]??(k==='w'?s.project?.lotW:k==='d'?s.project?.lotD:s.project?.setbacks?.[k])??''}
function validateExtras(v){validateStudio(v);validateYard(v);
 const okPt=(p,r)=>Array.isArray(p)&&p.length===2&&p.every((x,i)=>Number.isFinite(x)&&x>=0&&x<=(i?r.h:r.w));
 if(v.lot&&(!Object.keys(lotNames).every(k=>Number.isFinite(v.lot[k])&&v.lot[k]>=0&&v.lot[k]<=100000)||v.lot.left+v.lot.right>=v.lot.w||v.lot.front+v.lot.rear>=v.lot.d))throw Error();
 if(v.refs!==undefined&&(!Array.isArray(v.refs)||!v.refs.every(r=>r&&typeof r.name==='string'&&typeof r.notes==='string'&&typeof r.img==='string'&&/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(r.img)&&[r.w,r.h].every(n=>Number.isInteger(n)&&n>0&&n<=3000)&&Number.isFinite(r.ft)&&r.ft>=0&&Array.isArray(r.lines)&&(!r.lines.length||r.ft>0)&&r.lines.every(l=>Array.isArray(l)&&l.length===2&&l.every(p=>okPt(p,r))))))throw Error();
 if(v.take!==undefined&&(!Number.isInteger(v.take)||v.take< -1||v.take>=(v.refs||[]).length))throw Error()
}

const furniture={Sofa:[7,3,2,'#98ad95'],Armchair:[3,3,2.5,'#a3b39c'],'Coffee table':[4,2,1.3,'#b48e68'],Bed:[5,6.5,1.6,'#c3b29f'],Nightstand:[1.7,1.7,2,'#c9b28f'],Dresser:[5,1.7,2.8,'#bfa37e'],'Dining table':[5,3,2.5,'#b48e68'],'Round table':[4,4,2.5,'#b48e68',0,'round'],Desk:[5,2.5,2.5,'#b9a98a'],Bookshelf:[3,1,6,'#9c8466'],'Kitchen cabinets':[8,2,3,'#b9a98a',0,'rect','#e8e2d6'],'Upper cabinets':[6,1,2.5,'#c7b99b',5,'rect','#c7b99b'],Island:[5,3,3,'#a89880',0,'rect','#e8e2d6'],Refrigerator:[3,2.5,6,'#c9ccc6'],Range:[2.5,2.5,3,'#9ea19c',0,'rect','#5d615e'],Sink:[3,2,3,'#b9a98a',0,'rect','#d9dedb'],Bathtub:[5,2.5,1.5,'#dfe5e4'],Shower:[3,3,7,'#d6dfdf'],Toilet:[1.5,2.5,1.3,'#eef1ee'],Vanity:[3,1.8,2.8,'#c3b29f',0,'rect','#e8e2d6'],'Washer / dryer':[4.5,2.5,3,'#d2d5d1'],'Ceiling light':[1.2,1.2,.4,'#f3e6a8',7.5,'round'],'Floor lamp':[1.5,1.5,5.5,'#e9dca6',0,'round'],'Wall sconce':[.8,.4,.8,'#f3e6a8',5.5,'rect']};
const furnitureSize=k=>{const [w,d,h,,z=0,shape='rect',top]=furniture[k];return {w,d,h,z,shape,top}};
const finishes={Oak:'#dbc29e',Slate:'#aebabe',Limestone:'#e4dfcf'};
let firstPoint=null,angle=.72,roof=false,view3=false;
const legacyLayoutId=v=>JSON.stringify([v.w,v.d,v.scheme,v.rooms]);
// Store placed objects in the source floor frame. Derive their on-screen pose on every view.
const layoutId=v=>v.layout?JSON.stringify(['floor',v.layout.id,v.layout.floor||0,...(v.layout.rot%2?[v.d,v.w]:[v.w,v.d])]):legacyLayoutId(v);
function editFrame(v,e,invert=false){
 if(!v.layout||!e.coords)return e;
 const {k,pt}=layoutXf(v),m=!!v.layout.flipX;
 if(!k&&!m)return e;
 const [ox,oy]=pt(0,0),a=[1,0,-1,0][k],b=[0,1,0,-1][k],sign=m?-1:1;
 const vec=(x,y)=>invert?[sign*(a*x+b*y),-b*x+a*y]:[sign*a*x-b*y,sign*b*x+a*y];
 const point=(x,y)=>invert?vec(x-ox,y-oy):vec(x,y).map((n,i)=>n+(i?oy:ox));
 const [x,y,u,w,side]=e.coords,coords=point(x,y);
 if(e.kind==='Door'){
   const [dx,dy]=vec(u,w);
   if(dx<0||dy<0)return {...e,coords:[coords[0]+dx*3,coords[1]+dy*3,-dx,-dy,side*sign]};
   coords.push(dx,dy,side*sign)
 }else if(e.kind==='Window'||e.kind==='Wall'){
   const [X,Y]=point(u,w);return {...e,coords:[Math.min(coords[0],X),Math.min(coords[1],Y),Math.max(coords[0],X),Math.max(coords[1],Y)]}
 }else return {...e,coords,turn:k%2?!e.turn:e.turn};
 return {...e,coords}
}
function storedEdits(v){
 const found=v.studio?.[layoutId(v)];if(found)return found;
 if(!v.layout||v.layout.floor)return [];
 const legacy=v.layout.rot%2?{...v,w:v.d,d:v.w}:v;
 const current=v.studio?.[legacyLayoutId(v)];
 return current?.map(e=>editFrame(v,e,true))||v.studio?.[legacyLayoutId(legacy)]||[]
}
const edits=v=>storedEdits(v).map(e=>editFrame(v,e));
function mutableEdits(v){v.studio??={};return v.studio[layoutId(v)]??=structuredClone(storedEdits(v))}
function updateGeometry(v,g){
 g.solids=[];g.palette={};
 for(const e of edits(v)){
  if(e.kind==='Wall')g.segments.push(e.coords);
  if(e.kind==='Door')g.doors.push(e.coords);
  if(e.kind==='Window')g.windows.push(e.coords);
  if(e.kind==='Finish')g.palette[e.room]=finishes[e.value];
  if(Object.hasOwn(furniture,e.kind))g.solids.push(e);
 }
 return g;
}
function commit(item){mutableEdits(s).push(editFrame(s,item,true));render();persist()}
function resetTool(){firstPoint=null;$('editHint').textContent=({'Wall':'Click two points for a horizontal or vertical partition.','Door':'Click a wall at the center of a new 3 ft doorway.','Window':'Click an exterior wall at the center of a new 3 ft window.','Finish':'Choose a finish, then click a room.','Sofa':'Click a room to place a 7 × 3 ft sofa.','Bed':'Click a room to place a queen bed.','Dining table':'Click a room to place a 5 × 3 ft table.'})[$('pen').value]||(Object.hasOwn(furniture,$('pen').value)?'Click a room to place a '+furniture[$('pen').value][0]+' × '+furniture[$('pen').value][1]+' ft '+$('pen').value.toLowerCase()+'.':'Select a drawing tool to edit the plan.');$('finishPick').hidden=$('pen').value!=='Finish';$('turnItem').hidden=!Object.hasOwn(furniture,$('pen').value)}
function overlay2(g,pos){
 let svg='';
 for(const item of g.solids){const [w,h,,color]=furniture[item.kind],dx=item.turn?h:w,dy=item.turn?w:h,[x,y]=item.coords,a=pos(x-dx/2,y-dy/2),b=pos(x+dx/2,y+dy/2);
 const f=furnitureSize(item.kind),cx=(a[0]+b[0])/2,cy=(a[1]+b[1])/2;
 svg+=f.shape==='round'?'<ellipse cx="'+cx+'" cy="'+cy+'" rx="'+((b[0]-a[0])/2)+'" ry="'+((b[1]-a[1])/2)+'" fill="'+color+'" stroke="#5e6454"/>'+(/light|lamp|sconce/i.test(item.kind)?'<path d="M '+(cx-6)+' '+cy+' h 12 M '+cx+' '+(cy-6)+' v 12" stroke="#8a7a3a" stroke-width="1"/>':''):rect(a[0],a[1],b[0]-a[0],b[1]-a[1],'fill="'+color+'" stroke="#5e6454" rx="2"');
 if(b[0]-a[0]>26&&b[1]-a[1]>10)svg+='<text x="'+cx+'" y="'+(cy+3)+'" text-anchor="middle" font-size="7">'+item.kind+'</text>'}
 if(firstPoint){const p=pos(...firstPoint);svg+='<circle cx="'+p[0]+'" cy="'+p[1]+'" r="4" fill="#c64c24"/>'}return svg
}
function place(e){
 const kind=$('pen').value;if(kind==='Select'||kind==='Move wall')return;
 const g=geometry(s);if(ranchPlan(s,true))ranchOpenings(s,g);const p=new DOMPoint(e.clientX,e.clientY).matrixTransform($('plan').getScreenCTM().inverse()),scale=Math.min(620/s.w,385/s.d);
 let x=(p.x-(800-s.w*scale)/2)/scale,y=(p.y-(540-s.d*scale)/2)/scale;if(g.flip)[x,y]=[y,x];if(x<-.25||x>g.W+.25||y<-.25||y>g.D+.25)return;x=Math.max(0,Math.min(g.W,x));y=Math.max(0,Math.min(g.D,y));
 const hint=t=>$('editHint').textContent=t;
 const room=g.cells.findIndex(c=>x>=c.x&&x<=c.x+c.w&&y>=c.y&&y<=c.y+c.h);
 const c=g.cells[room];if(kind==='Finish'){if(c)commit({kind,room,value:$('finishPick').value});return}
 if(Object.hasOwn(furniture,kind)){let [w,h]=furniture[kind];const turn=$('turnItem').value==='90';if(turn)[w,h]=[h,w];if(!c||x-w/2<c.x||x+w/2>c.x+c.w||y-h/2<c.y||y+h/2>c.y+c.h)return hint('Place the entire item inside one room.');commit({kind,coords:[x,y],turn});return}
 if(kind==='Wall'){
 const snap=(v,vals)=>{const close=vals.reduce((a,b)=>Math.abs(b-v)<Math.abs(a-v)?b:a);return Math.abs(close-v)<.5?close:Math.round(v*2)/2};
 x=snap(x,g.segments.flatMap(l=>[l[0],l[2]]));y=snap(y,g.segments.flatMap(l=>[l[1],l[3]]));
 if(!firstPoint){firstPoint=[x,y];renderPlan();return hint('Click the partition endpoint. The line snaps to the nearest axis.')}
 const [a,b]=firstPoint;if(Math.abs(a-x)>Math.abs(b-y))y=b;else x=a;
 if(Math.hypot(a-x,b-y)<1)return hint('Choose an endpoint at least 1 ft away.');
 const horizontal=y===b;
 if(g.segments.some(([u,v,U,V])=>horizontal?v===b&&V===b&&Math.min(Math.max(a,x),Math.max(u,U))>Math.max(Math.min(a,x),Math.min(u,U)):u===a&&U===a&&Math.min(Math.max(b,y),Math.max(v,V))>Math.max(Math.min(b,y),Math.min(v,V))))return hint('That partition overlaps an existing wall. Choose another endpoint.');
 firstPoint=null;commit({kind,coords:[a,b,x,y]});resetTool();return}
 const hits=g.segments.map(([a,b,A,B],i)=>{const hor=b===B,lo=Math.min(hor?a:b,hor?A:B),hi=Math.max(hor?a:b,hor?A:B),t=hor?x:y;return {hor,a,b,lo,hi,t,i,gap:Math.abs(hor?y-b:x-a)}}).filter(l=>l.gap<1.4&&l.t>=l.lo&&l.t<=l.hi&&(kind!=='Window'||(g.types?g.types[l.i]==='ext':l.i<4))).sort((a,b)=>a.gap-b.gap);
 const wall=hits[0];if(!wall||wall.hi-wall.lo<3.5)return hint('Choose a wall with room for a 3 ft opening.');
 const {hor,a,b,t,lo,hi}=wall,at=Math.min(hi-3.25,Math.max(lo+.25,t-1.5)),X=hor?at:a,Y=hor?b:at;
 const openings=[...g.windows,...g.doors.map(([x,y,dx,dy])=>[x,y,x+dx*3,y+dy*3])];
 if(openings.some(([u,v,U,V])=>hor?v===Y&&V===Y&&u<X+3.25&&U>X-.25:u===X&&U===X&&v<Y+3.25&&V>Y-.25))return hint('That location already has an opening.');
 commit({kind,coords:kind==='Door'?[X,Y,+hor,+!hor,hor?(Y===g.D?-1:1):(X===g.W?1:-1)]:[X,Y,X+(hor?3:0),Y+(hor?0:3)]});hint(kind+' added.')
}
function modelSVG(siteView=false){
 const shell=siteView||roof;
 const g=geometry(s),cs=Math.cos(angle),sn=Math.sin(angle),faces=[],floors=[];
 const xyz=(x,y,z)=>g.flip?[y,x,z]:[x,y,z];
 const proj=([x,y,z])=>[(x*cs-y*sn),(x*sn+y*cs)*Math.sin(tilt)-z*Math.cos(tilt)];
 function face(target,points,color,stroke='#596658'){const pts=points.map(p=>xyz(...p));target.push({depth:pts.reduce((sum,[x,y,z])=>sum+x*sn+y*cs+z*.55,0)/pts.length,points:pts.map(proj),color,stroke})}
 function box(x,y,w,d,z,h,color){const a=[x,y,z],b=[x+w,y,z],c=[x+w,y+d,z],e=[x,y+d,z],top=p=>[p[0],p[1],z+h];
 for(const [u,v] of [[a,b],[b,c],[c,e],[e,a]])face(faces,[u,v,top(v),top(u)],color);
 face(faces,[a,b,c,e].map(top),color)}
 g.cells.forEach((c,i)=>face(floors,[[c.x,c.y,0],[c.x+c.w,c.y,0],[c.x+c.w,c.y+c.h,0],[c.x,c.y+c.h,0]],g.palette[i]||['#d6dfca','#e7ddc9','#d3e1de','#dfd6ca'][i%4]));
 for(const i of g.solids){let [w,d,h,col,z=0,,topCol]=furniture[i.kind];if(i.turn)[w,d]=[d,w];let [x,y]=i.coords;if(!shell||z+h<=8){if(/Floor lamp/.test(i.kind)){box(x-.2,y-.2,.4,.4,0,h-1,'#6d6a5f');box(x-w/2,y-d/2,w,d,h-1,1,col)}else box(x-w/2,y-d/2,w,d,z,h,col);if(topCol)box(x-w/2-.05,y-d/2-.05,w+.1,d+.1,z+h,.15,topCol)}if(i.kind==='Sofa')box(x-w/2,y-d/2,i.turn?.6:w,i.turn?d:.6,h,1,col);if(i.kind==='Bed')box(x-w/2+.2,y-d/2+.2,i.turn?1.2:w-.4,i.turn?d-.4:1.2,h,.35,'#fff9eb')}
 const openings=[...g.doors.map(([x,y,dx,dy])=>[x,y,x+dx*3,y+dy*3,0,6.67]),...g.windows.map(l=>[...l,3,7])];
 for(const [a,b,A,B] of g.segments){const hor=b===B,lo=Math.min(hor?a:b,hor?A:B),hi=Math.max(hor?a:b,hor?A:B),height=shell?8:3.8;
 const gaps=openings.filter(([x,y,X,Y])=>hor?b===y&&b===Y&&x>=lo&&X<=hi:a===x&&a===X&&y>=lo&&Y<=hi).map(o=>[o[hor?0:1],o[hor?2:3],o[4],o[5]]).sort((a,b)=>a[0]-b[0]);
 function panel(u,v,z,h,color){if(v<=u||h<=z)return;face(faces,[[hor?u:a,hor?b:u,z],[hor?v:a,hor?b:v,z],[hor?v:a,hor?b:v,h],[hor?u:a,hor?b:u,h]],color)}
 let start=lo;for(const [u,v,sill,head] of gaps){panel(start,u,0,height,'#ede8da');panel(u,v,0,Math.min(sill,height),'#ede8da');if(sill)panel(u,v,sill,Math.min(head,height),'#add4d8');panel(u,v,head,height,'#ede8da');start=v}panel(start,hi,0,height,hor?'#ddd8c9':'#efecdf')}
 const polygons=[...floors,...faces.sort((a,b)=>a.depth-b.depth)];
 if(shell){const parts=[];const gp=(x,y,z)=>g.flip?[y,x,z]:[x,y,z],ridge=8+s.d/4;
 for(const x of [0,s.w])face(parts,[[x,0,8],[x,s.d,8],[x,s.d/2,ridge]].map(p=>gp(...p)),'#d4d2bc');
 for(const y of [0,s.d])face(parts,[[0,y,8],[s.w,y,8],[s.w,s.d/2,ridge],[0,s.d/2,ridge]].map(p=>gp(...p)),y?'#536b63':'#71857a');polygons.push(...parts.sort((a,b)=>a.depth-b.depth))}
 if(siteView){const land=[];landscape(land,proj);polygons.unshift(...land)}
 const pts=polygons.flatMap(f=>f.points),xx=pts.map(p=>p[0]),yy=pts.map(p=>p[1]),x=Math.min(...xx),y=Math.min(...yy),w=Math.max(...xx)-x,h=Math.max(...yy)-y,k=zoom*Math.min(695/w,410/h);
 return '<g transform="translate('+((800-w*k)/2-x*k)+' '+((540-h*k)/2-y*k)+') scale('+k+')">'+polygons.map(f=>'<polygon points="'+f.points.map(p=>p.join(',')).join(' ')+'" fill="'+f.color+'" stroke="'+f.stroke+'" stroke-width=".8" vector-effect="non-scaling-stroke" stroke-linejoin="round"/>').join('')+'</g>'
}
function drawStudio(){if(view3)$('model').innerHTML=modelSVG();$('undoEdit').disabled=!edits(s).length}
function setView(v){view3=v;firstPoint=null;renderPlan();$('model').style.display=v?'block':'none';$('plan').style.display=v?'none':'block';$('editBar').hidden=v;$('cameraBar').hidden=!v;$('modelTab').setAttribute('aria-pressed',v);$('planTab').setAttribute('aria-pressed',!v);drawStudio()}
$('modelTab').onclick=()=>setView(true);$('planTab').onclick=()=>setView(false);
$('orbit').oninput=e=>{angle=+e.target.value*Math.PI/180;drawStudio()};
$('shellView').onchange=e=>{roof=e.target.value==='Exterior';drawStudio()};
$('pen').onchange=()=>{resetTool();renderPlan()};$('plan').addEventListener('click',place);
$('undoEdit').onclick=()=>{mutableEdits(s).pop();resetTool();render();persist()};
$('modelSave').onclick=()=>download(s.title+' - model.svg','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 540">'+modelSVG()+'</svg>','image/svg+xml');
function validateStudio(v){if(v.studio===undefined)return;if(!v.studio||Array.isArray(v.studio)||typeof v.studio!=='object')throw Error();
 for(const list of Object.values(v.studio)){if(!Array.isArray(list)||!list.every(e=>{if(!e)return false;if(e.kind==='Finish')return Number.isInteger(e.room)&&Object.hasOwn(finishes,e.value);let n=Object.hasOwn(furniture,e.kind)?2:{Door:5,Window:4,Wall:4}[e.kind];return n&&Array.isArray(e.coords)&&e.coords.length===n&&e.coords.every(Number.isFinite)}))throw Error()}}

let site3=false,tilt=.54,zoom=1;
const yardColors={Driveway:'#afb5b3','Parking pad':'#b7bbb8',Walkway:'#d1cbbf',Patio:'#c9aa90',Deck:'#b9926a',Pool:'#9cc7d6',Lawn:'#b9d19a',Garden:'#a98c6a','Flower bed':'#c6a0a8',Tree:'#77936b',Bush:'#86a271',Hedge:'#6f8c5f',Shed:'#aa927c',Garage:'#b4a08c',Carport:'#c3b8a6',Fence:'#b39b7a','AC unit':'#b8bcb6','Post light':'#f3e6a8','Path light':'#f3e6a8',Mailbox:'#7d7a72','Trash pad':'#bdbdb5'};
const yardShape={Tree:'round',Bush:'round','Post light':'pole','Path light':'pole',Mailbox:'pole'};
const yardHeight={Shed:7,Garage:10,Carport:9,Hedge:4,Fence:6,'AC unit':3,Deck:1.5,'Post light':6,'Path light':1.5,Mailbox:4};
const yardItems=()=>s.yard?.items||[];
function yardScale(){const l=s.lot;return Math.min(510/Math.max(l.w,l.x+s.w),285/Math.max(l.d,l.y+s.d))}
function yard2D(k){
 const l=s.lot;let shapes='';
 for(const item of yardItems()){
 const [x,y]=[75+item.x*k,327-item.y*k],w=item.w*k,d=item.d*k,col=yardColors[item.kind];
 const sh=yardShape[item.kind];
 shapes+=sh==='round'?'<ellipse cx="'+(x+w/2)+'" cy="'+(y-d/2)+'" rx="'+w/2+'" ry="'+d/2+'" fill="'+col+'" stroke="#476543"/>':sh==='pole'?(/light/.test(item.kind)?'<circle cx="'+(x+w/2)+'" cy="'+(y-d/2)+'" r="'+Math.max(4,w)+'" fill="#f7efc0" opacity=".6"/>':'')+'<circle cx="'+(x+w/2)+'" cy="'+(y-d/2)+'" r="'+Math.max(2.5,w/2)+'" fill="'+col+'" stroke="#5e5a4a"/>':rect(x,y-d,w,d,'fill="'+col+'" stroke="#68675d"'+(item.kind==='Fence'?' stroke-dasharray="3 2"':''));
 if(w>45&&d>14)shapes+=label(x+w/2,y-d/2+4,item.kind)
 }
 if(s.layout||!s.project?.drawn)return shapes;
 const roofX=75+l.x*k,roofY=327-(l.y+s.d)*k;
 return shapes+'<path d="M '+roofX+' '+(roofY+s.d*k/2)+' h '+s.w*k+'" stroke="#536756" stroke-dasharray="5 3"/>'+label(roofX+s.w*k/2,roofY+s.d*k/2-4,'House')
}
function landscape(polys,project){
 const l=s.lot,grade=(s.yard?.rise||0)/l.d,pad=Math.max(l.y*grade,(l.y+s.d)*grade);
 const pt=(x,y,z=0)=>[x-l.x,s.d+l.y-y,y*grade-pad+z];
 function add(coords,color,stroke='#6b7868'){polys.push({points:coords.map(project),color,stroke})}
 const plot=(x,y,w,d,z=0)=>[[x,y],[x+w,y],[x+w,y+d],[x,y+d]].map(([a,b])=>pt(a,b,z));
 add(lotPoly(l).map(([x,y])=>pt(x,y)),'#cedac2');for(const q of maskRuns(lotMask(l)))add(plot(...q,.025),'#dfe7d2','#dfe7d2');
 for(const i of yardItems()){
 const p=plot(i.x,i.y,i.w,i.d,.06);
 const H=yardHeight[i.kind],sh=yardShape[i.kind];
 if(sh==='round'){const bush=i.kind==='Bush',cx=i.x+i.w/2,cy=i.y+i.d/2,h=Math.max(i.w,i.d)*(bush?.7:1),ring=Array.from({length:8},(_,j)=>pt(cx+i.w*.5*Math.cos(j*Math.PI/4),cy+i.d*.5*Math.sin(j*Math.PI/4),bush?.05:h*.28));if(bush)add(ring,'#8fa97a');for(let j=0;j<8;j++)add([ring[j],ring[(j+1)%8],pt(cx,cy,h*(bush?.9:1.15))],j%2?'#7e9d72':'#91ac7f')}
 else if(sh==='pole'){const cx=i.x+i.w/2,cy=i.y+i.d/2,r=.2,base=[[cx-r,cy-r],[cx+r,cy-r],[cx+r,cy+r],[cx-r,cy+r]].map(([a,b])=>pt(a,b,0)),top=base.map(([x,y,z])=>[x,y,z+H]);for(let j=0;j<4;j++)add([base[j],base[(j+1)%4],top[(j+1)%4],top[j]],'#6d6a5f');const c=i.kind==='Mailbox'?.8:.6,cap=[[cx-c,cy-c],[cx+c,cy-c],[cx+c,cy+c],[cx-c,cy+c]],capB=cap.map(([a,b])=>pt(a,b,H)),capT=cap.map(([a,b])=>pt(a,b,H+(i.kind==='Mailbox'?.8:.6)));for(let j=0;j<4;j++)add([capB[j],capB[(j+1)%4],capT[(j+1)%4],capT[j]],yardColors[i.kind]);add(capT,i.kind==='Mailbox'?'#5f5c55':'#fbf3c8')}
 else if(H){const top=p.map(([x,y,z])=>[x,y,z+H]),side=i.kind==='Fence'?'#c2aa86':i.kind==='Hedge'?'#6f8c5f':i.kind==='Deck'?'#a8835e':'#b8a089';for(let j=0;j<4;j++)add([p[j],p[(j+1)%4],top[(j+1)%4],top[j]],side);add(top,i.kind==='Hedge'?'#7e9d72':i.kind==='Deck'?yardColors.Deck:i.kind==='Fence'?'#b39b7a':'#716e61')}
 else add(p,yardColors[i.kind])
 }
 const ground=plot(l.x,l.y,s.w,s.d);for(let j=0;j<4;j++){const a=ground[j],b=ground[(j+1)%4];add([a,b,[b[0],b[1],0],[a[0],a[1],0]],'#a79d8c')}
}
function refreshYard(){
 $('siteMode').textContent=site3?'2D site plan':'Special 3D view';$('yardTools').hidden=!s.lot;$('sampleLot').hidden=!!s.lot;$('siteCamera').hidden=!site3||!s.lot;$('siteToolBar').hidden=site3||!s.lot;
 $('rise').value=s.yard?.rise||0;$('dropYard').disabled=!yardItems().length;
 if(!s.lot)return;
 if(site3){$('siteSvg').setAttribute('viewBox','0 0 800 540');$('siteSvg').innerHTML=modelSVG(true)}
 $('siteSvg').style.cursor=site3?'grab':'crosshair';
}
function saveLotInputs(){if(s.project){s.project.lotW=s.lot.w;s.project.lotD=s.lot.d}for(const k of Object.keys(lotNames))$('lot_'+k).value=s.lot[k]}
$('sampleLot').onclick=()=>{s.lot={w:Math.max(60,s.w+20),d:Math.max(100,s.d+40),left:5,right:5,front:20,rear:10,x:10,y:20};saveLotInputs();changed()};
$('siteMode').onclick=()=>{if(!s.lot){$('fit').textContent='Enter your lot or choose the example parcel first.';return}site3=!site3;drawSite()};
$('global3').onclick=()=>{if(s.lot){showSitePlan();site3=true;drawSite()}else{document.querySelector('[data-page=drawing]').click();setView(true)}};
$('centerHome').onclick=()=>{const l=s.lot;l.x=Math.max(0,num(l.left+(l.w-l.left-l.right-s.w)/2));l.y=Math.max(0,num(l.front+(l.d-l.front-l.rear-s.d)/2));saveLotInputs();changed()};
$('gradeApply').onclick=()=>{if(!$('rise').reportValidity())return;s.yard??={items:[]};s.yard.rise=+$('rise').value;changed()};
$('dropYard').onclick=()=>{yardItems().pop();changed()};
const sizeDefaults={Driveway:[10,20],'Parking pad':[10,20],Walkway:[4,12],Patio:[12,10],Deck:[12,10],Pool:[15,30],Lawn:[20,20],Garden:[10,10],'Flower bed':[8,3],Tree:[8,8],Bush:[3,3],Hedge:[12,2],Shed:[10,8],Garage:[22,22],Carport:[12,20],Fence:[20,.5],'AC unit':[3,3],'Post light':[1,1],'Path light':[.5,.5],Mailbox:[1,1],'Trash pad':[4,6]};
$('yardTool').onchange=()=>{const dims=sizeDefaults[$('yardTool').value];$('yardSize').hidden=!dims;if(dims){$('yardW').value=dims[0];$('yardD').value=dims[1]}};
function sitePoint(e){const p=new DOMPoint(e.clientX,e.clientY).matrixTransform($('siteSvg').getScreenCTM().inverse()),k=yardScale();return [(p.x-75)/k,(327-p.y)/k]}
$('siteSvg').onclick=e=>{if(site3||!s.lot||s.project?.locked)return;const [x,y]=sitePoint(e),l=s.lot,kind=$('yardTool').value;
 if(kind==='Place house'){if(!currentFootprintFor(s))return;l.x=Math.max(0,Math.round(x-s.w/2));l.y=Math.max(0,Math.round(y-s.d/2));saveLotInputs();changed();return}
 if(!sizeDefaults[kind]||!$('yardW').reportValidity()||!$('yardD').reportValidity())return;
 const w=+$('yardW').value,d=+$('yardD').value,a=Math.round(x-w/2),b=Math.round(y-d/2);
 if(a<0||b<0||a+w>l.w||b+d>l.d){$('fit').textContent='Place the whole '+kind.toLowerCase()+' inside the lot, or reduce its size.';return}
 s.yard??={items:[]};s.yard.items.push({kind,w,d,x:a,y:b});changed()
};
function refreshCamera(){if(view3)drawStudio();if(site3&&s.lot)drawSite();$('orbit').value=Math.round(Math.atan2(Math.sin(angle),Math.cos(angle))*180/Math.PI)}
function cameraAction(el,isActive){let drag;
 el.addEventListener('pointerdown',e=>{if(!isActive())return;drag=[e.clientX,e.clientY];el.setPointerCapture(e.pointerId)});
 el.addEventListener('pointermove',e=>{if(!drag)return;angle+=(e.clientX-drag[0])*.012;tilt=Math.min(1.36,Math.max(.12,tilt+(e.clientY-drag[1])*.008));drag=[e.clientX,e.clientY];refreshCamera()});
 for(const name of ['pointerup','pointercancel','lostpointercapture'])el.addEventListener(name,()=>drag=null);
 el.addEventListener('wheel',e=>{if(!isActive())return;e.preventDefault();zoom=Math.max(.55,Math.min(3,zoom*(e.deltaY>0?.9:1.1)));refreshCamera()},{passive:false})
}
cameraAction($('model'),()=>view3);cameraAction($('siteSvg'),()=>site3&&s.lot);
document.querySelectorAll('[data-cam]').forEach(b=>b.onclick=()=>{switch(b.dataset.cam){case 'left':angle-=Math.PI/8;break;case 'right':angle+=Math.PI/8;break;case 'in':zoom=Math.min(3,zoom*1.2);break;case 'out':zoom=Math.max(.55,zoom/1.2);break;default:zoom=1;angle=.72;tilt=.54}refreshCamera()});
function validateYard(v){const y=v.yard;if(y===undefined)return;if(!y||!Array.isArray(y.items)||!Number.isFinite(y.rise??0)||Math.abs(y.rise??0)>1000||!y.items.every(i=>i&&Object.hasOwn(yardColors,i.kind)&&[i.w,i.d,i.x,i.y].every(Number.isFinite)&&i.w>0&&i.d>0))throw Error()}

function siteCAD(){
 const l=s.lot;if(!l)return;const data=[];
 const group=(...v)=>data.push(...v),line=(layer,a,b)=>group(0,'LINE',8,layer,10,a[0]*12,20,a[1]*12,30,0,11,b[0]*12,21,b[1]*12,31,0);
 function outline(layer,x,y,w,d){const pts=[[x,y],[x+w,y],[x+w,y+d],[x,y+d]];pts.forEach((a,i)=>line(layer,a,pts[(i+1)%4]))}
 group(0,'SECTION',2,'HEADER',9,'$INSUNITS',70,1,0,'ENDSEC',0,'SECTION',2,'ENTITIES');outline('PARCEL',0,0,l.w,l.d);outline('SETBACKS',l.left,l.front,l.w-l.left-l.right,l.d-l.front-l.rear);outline('BUILDING',l.x,l.y,s.w,s.d);
 for(const item of yardItems()){const layer=item.kind.toUpperCase().replace(/[^A-Z0-9]+/g,'_');if(yardShape[item.kind]){const pt=a=>[item.x+item.w*(1+Math.cos(a))/2,item.y+item.d*(1+Math.sin(a))/2];for(let i=0;i<24;i++)line(layer,pt(i*Math.PI/12),pt((i+1)*Math.PI/12))}else outline(layer,item.x,item.y,item.w,item.d)}
 group(0,'ENDSEC',0,'EOF');download(s.title+' - site inches.dxf',data.join('\r\n')+'\r\n','application/dxf')
}
$('siteCad').onclick=siteCAD;
$('siteImage').onclick=()=>download(s.title+' - site 3D.svg','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 540">'+modelSVG(true)+'</svg>','image/svg+xml');

if(location.protocol==='file:')$('notice').textContent='Start Planmill locally for the 3D studio and reference library.';
// The first draw runs after the layout engine and project hooks are installed.

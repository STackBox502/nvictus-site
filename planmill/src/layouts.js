// Plan layouts: the real room layouts of Chris's saved plan references, digitized from their published floor
// plans (skills/plan-layouts/layouts/*.json, inlined at build as LAYOUTS). When s.layout is set, the floor plan,
// 3D model, takeoff, drawing set and site plan draw these rooms instead of the two-row generator.
// Layout coordinates are feet, x to the right, y down the page, front of the house at the bottom (y = D).
const r2=v=>Math.round(v*100)/100;
const OPEN_RX=/\b(living|great|family|kitchen|dining|entry|foyer|loft|open to below)\b/i;
function kindOf(n,k){if(k)return k;n=n.toLowerCase();if(/stair/.test(n))return 'stairs';if(/^hall/.test(n))return 'hall';if(/porch|stoop|deck|patio|balcony|breezeway/.test(n))return 'porch';if(/garage/.test(n))return 'garage';return 'room'}
function roleOf(r){const n=r.n.toLowerCase(),k=r.kind;
 if(k==='porch'||k==='hall'||k==='stairs'||k==='garage')return k;if(k==='open')return 'open';
 if(/bath|powder|ensuite|\bpdr\b/.test(n))return 'bath';if(/pantry/.test(n))return 'pantry';
 if(/closet|walk-in|\bwic\b|linen|coat|storage|water heater|mechanical|furnace|\bmech\b/.test(n))return 'closet';
 if(/laundry|utility|\butl?\b|mudroom/.test(n))return 'laundry';
 if(/bed|master|primary|suite|office|flex|\bden\b|study|bunk|guest/.test(n))return 'bed';
 if(OPEN_RX.test(n))return 'open';return 'room'}
function subtractRect(a,b){const [ax,ay,aw,ad]=a,[bx,by,bw,bd]=b,x1=Math.max(ax,bx),y1=Math.max(ay,by),x2=Math.min(ax+aw,bx+bw),y2=Math.min(ay+ad,by+bd);
 if(x2-x1<=.01||y2-y1<=.01)return [a];const out=[];
 if(y1>ay)out.push([ax,ay,aw,y1-ay]);if(y2<ay+ad)out.push([ax,y2,aw,ay+ad-y2]);if(x1>ax)out.push([ax,y1,x1-ax,y2-y1]);if(x2<ax+aw)out.push([x2,y1,ax+aw-x2,y2-y1]);
 return out.filter(q=>q[2]>.01&&q[3]>.01).map(q=>q.map(r2))}
function rectsOf(r){const q=[r.x,r.y,r.w,r.d].map(r2);return r.cut?subtractRect(q,[r.cut.x,r.cut.y,r.cut.w,r.cut.d]):[q]}
function getLayoutRaw(id){return (typeof LAYOUTS!=='undefined'&&LAYOUTS[id])||s.customLayouts?.[id]||null}
// Expand a stored plan into floors of rooms; duplex units digitized once are mirrored here.
// Digitizing leaves slivers between rooms; an enclosed gap would read as an outside wall, so give it to a neighbour.
function fillHoles(rooms){const cond=rooms.filter(r=>r.kind!=='porch'),rs=cond.flatMap(r=>r.rects);if(!rs.length)return;
 const xs=[...new Set(rs.flatMap(q=>[q[0],r2(q[0]+q[2])]))].sort((a,b)=>a-b),ys=[...new Set(rs.flatMap(q=>[q[1],r2(q[1]+q[3])]))].sort((a,b)=>a-b),nx=xs.length-1,ny=ys.length-1;
 const cov=(i,j)=>{const cx=(xs[i]+xs[i+1])/2,cy=(ys[j]+ys[j+1])/2;return rs.some(q=>cx>q[0]&&cx<q[0]+q[2]&&cy>q[1]&&cy<q[1]+q[3])};
 const out=new Set(),st=[];for(let i=0;i<nx;i++)for(let j=0;j<ny;j++)if((!i||!j||i===nx-1||j===ny-1)&&!cov(i,j)){out.add(i+','+j);st.push([i,j])}
 while(st.length){const [i,j]=st.pop();for(const [a,b] of [[i+1,j],[i-1,j],[i,j+1],[i,j-1]])if(a>=0&&b>=0&&a<nx&&b<ny&&!out.has(a+','+b)&&!cov(a,b)){out.add(a+','+b);st.push([a,b])}}
 for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){if(cov(i,j)||out.has(i+','+j))continue;const h=[xs[i],ys[j],r2(xs[i+1]-xs[i]),r2(ys[j+1]-ys[j])],o={rects:[h]};
  const nb=cond.map(r=>({r,len:touches(o,r)})).filter(x=>x.len>0).sort((a,b)=>(b.r.kind==='hall')-(a.r.kind==='hall')||b.len-a.len)[0];if(nb){nb.r.rects.push(h);rs.push(h)}}}
function expandLayout(raw){
 if(raw.expanded)return JSON.parse(JSON.stringify(raw.expanded));
 const W=raw.w,D=raw.d,mx=raw.mirror==='x',my=raw.mirror==='y';
 const mk=(r,unit)=>({n:String(r.n).slice(0,40),kind:kindOf(r.n,r.kind),unit,rects:rectsOf(r)});
 const mir=r=>({...r,unit:'B',rects:r.rects.map(([x,y,w,d])=>mx?[r2(W-x-w),y,w,d]:[x,r2(D-y-d),w,d])});
 const build=(rooms,shared)=>{let list=(rooms||[]).map(r=>mk(r,raw.mirror?'A':''));if(raw.mirror)list=list.concat(list.map(mir));return list.concat((shared||[]).map(r=>mk(r,'')))};
 const floors=[{name:raw.stacked?'Lower unit':'Main floor',rooms:build(raw.rooms,raw.shared)}];
 for(const f of raw.floors||[])floors.push({name:f.name,rooms:build(f.rooms,f.shared)});
 floors.forEach(f=>fillHoles(f.rooms));
 return {id:raw.id,W,D,floor:0,rot:0,flipX:false,floors,units:raw.units||1,stories:raw.stories||floors.length,src:raw.src||'',notes:raw.notes||''}
}
// Display transform: proportional scale to the drawn width/depth, optional mirror, quarter turns.
function layoutXf(v){const L=v.layout,k=((L.rot||0)%4+4)%4,odd=k%2,sx=(odd?v.d:v.w)/L.W,sy=(odd?v.w:v.d)/L.D,Ws=L.W*sx,Ds=L.D*sy;
 const pt=(x,y)=>{x*=sx;y*=sy;if(L.flipX)x=Ws-x;return k===0?[x,y]:k===1?[Ds-y,x]:k===2?[Ws-x,Ds-y]:[y,Ws-x]};
 const rect=([x,y,w,d])=>{const a=pt(x,y),b=pt(x+w,y+d);return [r2(Math.min(a[0],b[0])),r2(Math.min(a[1],b[1])),r2(Math.abs(b[0]-a[0])),r2(Math.abs(b[1]-a[1]))]};
 return {pt,rect,k}}
const frontSide=k=>['bottom','left','top','right'][k];
function layoutGeometry(v){
 const L=v.layout,fi=Math.max(0,Math.min(L.floor||0,L.floors.length-1)),fl=L.floors[fi],X=layoutXf(v);
 const rooms=fl.rooms.map((r,i)=>{const o={...r,i,rs:r.rects.map(X.rect)};o.role=roleOf(o);return o});
 const cells=[];
 for(const r of rooms){const big=r.rs.reduce((a,b)=>b[2]*b[3]>a[2]*a[3]?b:a);for(const q of r.rs)cells.push({x:q[0],y:q[1],w:q[2],h:q[3],name:r.n,hall:r.kind==='hall'||r.kind==='stairs',porch:r.kind==='porch',kind:r.kind,role:r.role,room:r.i,unit:r.unit,label:q===big})}
 // Rasterize conditioned rooms on the grid of their own edges, then read walls off label changes.
 const cond=rooms.filter(r=>r.kind!=='porch'),porches=rooms.filter(r=>r.kind==='porch');
 const xs=[...new Set(cond.flatMap(r=>r.rs.flatMap(q=>[q[0],r2(q[0]+q[2])])))].sort((a,b)=>a-b),ys=[...new Set(cond.flatMap(r=>r.rs.flatMap(q=>[q[1],r2(q[1]+q[3])])))].sort((a,b)=>a-b);
 const nx=Math.max(0,xs.length-1),ny=Math.max(0,ys.length-1),lab=new Int16Array(nx*ny).fill(-1);
 for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){const cx=(xs[i]+xs[i+1])/2,cy=(ys[j]+ys[j+1])/2;for(const r of cond)if(r.rs.some(q=>cx>q[0]&&cx<q[0]+q[2]&&cy>q[1]&&cy<q[1]+q[3])){lab[i*ny+j]=r.i;break}}
 const at=(i,j)=>i<0||j<0||i>=nx||j>=ny?-1:lab[i*ny+j];
 const typeOf=(a,b)=>{if(a<0||b<0)return 'ext';const A=rooms[a],B=rooms[b];if(A.unit&&B.unit&&A.unit!==B.unit)return 'party';return A.role==='open'&&B.role==='open'?'open':'int'};
 const pieces=[];
 for(let i=0;i<=nx;i++)for(let j=0;j<ny;j++){const a=at(i-1,j),b=at(i,j);if(a!==b)pieces.push({o:'v',c:xs[i],lo:ys[j],hi:ys[j+1],a,b,t:typeOf(a,b)})}
 for(let j=0;j<=ny;j++)for(let i=0;i<nx;i++){const a=at(i,j-1),b=at(i,j);if(a!==b)pieces.push({o:'h',c:ys[j],lo:xs[i],hi:xs[i+1],a,b,t:typeOf(a,b)})}
 const merge=(list,keyFn)=>{const groups=new Map();for(const p of list){const k=keyFn(p);(groups.get(k)||groups.set(k,[]).get(k)).push(p)}const out=[];for(const g of groups.values()){g.sort((p,q)=>p.lo-q.lo);let cur=null;for(const p of g){if(cur&&Math.abs(cur.hi-p.lo)<.011)cur.hi=p.hi;else{cur={...p};out.push(cur)}}}return out};
 const seg=p=>p.o==='v'?[p.c,p.lo,p.c,p.hi]:[p.lo,p.c,p.hi,p.c];
 const walls=merge(pieces.filter(p=>p.t!=='open'),p=>p.o+p.c+(p.t==='ext'?'e':'i'));
 const ext=walls.filter(p=>p.t==='ext'),inner=walls.filter(p=>p.t!=='ext');
 const segments=[...ext.map(seg),...inner.map(seg)],types=[...ext.map(()=>'ext'),...inner.map(p=>p.t)];
 const openLines=merge(pieces.filter(p=>p.t==='open'),p=>p.o+p.c).map(seg);
 // Shared wall runs per room pair, kept with their sides so door swings go into the right room.
 const pair=merge(pieces.filter(p=>p.t==='int'),p=>p.o+p.c+'|'+p.a+'|'+p.b);
 const conn=new Map();for(const p of pieces.filter(p=>p.t==='open'))for(const [x,y] of [[p.a,p.b],[p.b,p.a]])(conn.get(x)||conn.set(x,new Set()).get(x)).add(y);
 const doors=[],windows=[],garageDoors=[],doorOn=[];
 const addDoor=(p,room,width,center)=>{const L=p.hi-p.lo;const w=Math.max(2,Math.min(width,L-.4));const start=center?p.lo+(L-w)/2:p.lo+Math.min(.5,(L-w)/2);const inside=(p.o==='h'?(p.b===room):(p.b===room));const d=w/3;
  if(p.o==='h')doors.push([r2(start),p.c,d,0,inside?1:-1]);else doors.push([p.c,r2(start),0,d,inside?-1:1]);doorOn.push({o:p.o,c:p.c,lo:start,hi:start+w})};
 const tag=(t,nb,r)=>{switch(t){case 'bedmaster':return nb.role==='bed'&&/master|primary|suite 1|bedroom 1\b|^bed 1\b/i.test(nb.n);case 'bed':return nb.role==='bed';case 'hall':return nb.kind==='hall';case 'open':return nb.role==='open';case 'kitchen':return /kitchen/i.test(nb.n);case 'laundry':return nb.role==='laundry';case 'garage':return nb.kind==='garage';case 'walkin':return nb.role==='closet'&&/walk-in|wic/i.test(nb.n);default:return !['closet','pantry','bath','stairs','porch'].includes(nb.role)}};
 const prefs=r=>{const n=r.n.toLowerCase();switch(r.role){
  case 'closet':return /walk-in|wic/.test(n)?['bedmaster','bed','hall','any']:/linen|coat|storage|water|mech|furnace/.test(n)?['hall','open','laundry','any']:['bed','hall','open','any'];
  case 'pantry':return ['kitchen','open','hall','any'];
  case 'bath':return /master|primary|m\.? ?bath|ensuite/.test(n)?['bedmaster','walkin','bed','hall','any']:['hall','open','bed','laundry','any'];
  case 'laundry':return ['hall','kitchen','open','garage','any'];case 'garage':return ['laundry','hall','kitchen','open','any'];
  case 'bed':case 'room':return ['hall','open','bed','any'];default:return []}};
 for(const r of rooms){const pr=prefs(r);if(!pr.length)continue;
  const mine=pair.filter(p=>(p.a===r.i||p.b===r.i)&&p.hi-p.lo>=2.2);if(!mine.length)continue;
  let pick=null;for(const t of pr){const c=mine.filter(p=>{const nb=rooms[p.a===r.i?p.b:p.a];return (!r.unit||!nb.unit||r.unit===nb.unit)&&tag(t,nb,r)});if(c.length){pick=c.sort((p,q)=>(q.hi-q.lo)-(p.hi-p.lo))[0];break}}
  if(!pick&&r.role!=='closet'&&!(conn.get(r.i)?.size))pick=mine.sort((p,q)=>(q.hi-q.lo)-(p.hi-p.lo))[0];
  if(pick)addDoor(pick,r.i,r.role==='closet'?2.5:3,false)}
 // Exterior doors: one per porch, onto the best room behind it; a front door when no porch exists on the main floor.
 const outside=(p,d)=>p.o==='v'?[p.c+(p.a<0?-d:d),(p.lo+p.hi)/2]:[(p.lo+p.hi)/2,p.c+(p.a<0?-d:d)];
 const inRoom=(pt,r)=>r.rs.some(q=>pt[0]>q[0]&&pt[0]<q[0]+q[2]&&pt[1]>q[1]&&pt[1]<q[1]+q[3]);
 const extRoom=p=>p.a<0?p.b:p.a;
 const extPieces=merge(pieces.filter(p=>p.t==='ext'),p=>p.o+p.c+'|'+extRoom(p)+'|'+(p.a<0?'a':'b'));
 const front=['entry','foyer','living','great','family','kitchen','dining','hall','mud','laundry','utility'];
 const rank=r=>{const n=r.n.toLowerCase();const i=front.findIndex(w=>n.includes(w));return i<0?(r.role==='bed'?20:30):i};
 let porchDoors=0;
 for(const P of porches){const c=extPieces.filter(p=>p.hi-p.lo>=3&&inRoom(outside(p,.3),P)&&rooms[extRoom(p)].kind!=='garage'&&rooms[extRoom(p)].role!=='closet');if(!c.length)continue;
  c.sort((p,q)=>rank(rooms[extRoom(p)])-rank(rooms[extRoom(q)])||(q.hi-q.lo)-(p.hi-p.lo));const units=[...new Set(c.map(p=>rooms[extRoom(p)].unit||''))];
  for(const u of units){const p=c.find(p=>(rooms[extRoom(p)].unit||'')===u);addDoor(p,extRoom(p),3,true);porchDoors++}}
 if(fi===0&&!porchDoors&&ext.length){const fr=extPieces.filter(p=>p.o==='h'&&Math.abs(p.c-Math.max(...ys))<.02&&p.hi-p.lo>=3).sort((p,q)=>rank(rooms[extRoom(p)])-rank(rooms[extRoom(q)]));if(fr[0])addDoor(fr[0],extRoom(fr[0]),3,true)}
 for(const r of rooms.filter(r=>r.kind==='garage')){const c=extPieces.filter(p=>extRoom(p)===r.i&&p.hi-p.lo>=8).sort((p,q)=>(q.hi-q.lo)-(p.hi-p.lo));const p=c.find(p=>p.o==='h')||c[0];if(p){const w=Math.min(p.hi-p.lo>=20?16:9,p.hi-p.lo-2),st=p.lo+(p.hi-p.lo-w)/2;garageDoors.push(p.o==='h'?[r2(st),p.c,r2(st+w),p.c]:[p.c,r2(st),p.c,r2(st+w)])}}
 // Windows: habitable rooms get one or two 3 ft windows on their longest outside walls, clear of doors.
 const clear=(o,c,a,b)=>!doorOn.some(d=>d.o===o&&Math.abs(d.c-c)<.02&&d.lo<b+.3&&d.hi>a-.3);
 for(const r of rooms){if(!['bed','open','room','bath'].includes(r.role))continue;const mine=extPieces.filter(p=>extRoom(p)===r.i&&p.hi-p.lo>=4).sort((p,q)=>(q.hi-q.lo)-(p.hi-p.lo));let n=0;
  for(const p of mine){const L=p.hi-p.lo,spots=r.role!=='bath'&&L>=13?[p.lo+L/3,p.lo+2*L/3]:[p.lo+L/2];for(const m of spots){const a=m-1.5,b=m+1.5;if(n<(r.role==='bath'?1:r.role==='open'?3:2)&&clear(p.o,p.c,a,b)){windows.push(p.o==='h'?[r2(a),p.c,r2(b),p.c]:[p.c,r2(a),p.c,r2(b)]);n++}}if(n>=(r.role==='bed'?2:3))break}}
 const g={flip:false,W:v.w,D:v.d,segments,types,cells,doors,windows,openLines,garageDoors,rooms,floorName:fl.name,front:frontSide(X.k),layoutMode:true};
 return updateGeometry(v,g)
}
const _geometry=geometry;geometry=function(v){return v.layout?layoutGeometry(v):_geometry(v)};
// ---------- drawing ----------
const ROLE_FILL={open:'#f6efd8',bed:'#eef2e2',bath:'#e2eef0',closet:'#ece6d8',pantry:'#ece6d8',laundry:'#e7ebe0',hall:'#faf7ec',stairs:'#f1ebdc',garage:'#e3e3de',porch:'#d3e7ed',room:'#f2eedf'};
const ABBR=[[/walk-in|wic/i,'WIC'],[/linen/i,'LIN'],[/closet/i,'CLO'],[/pantry/i,'PAN'],[/laundry/i,'LAU'],[/powder/i,'PDR'],[/water heater/i,'WH'],[/mechanical|furnace/i,'MECH'],[/coat/i,'CT'],[/storage/i,'STOR'],[/utility/i,'UTL'],[/bath/i,'BA']];
function planSVG(v,overlay){
 const g=geometry(v),scale=Math.min(620/v.w,385/v.d),ox=(800-v.w*scale)/2,oy=(540-v.d*scale)/2;
 const P=(x,y)=>[ox+x*scale,oy+y*scale],ln=(a,b,st)=>'<line x1="'+r2(a[0])+'" y1="'+r2(a[1])+'" x2="'+r2(b[0])+'" y2="'+r2(b[1])+'" '+st+'/>';
 const tx=(x,y,t,size,fill='#2b3a31',w='normal')=>'<text x="'+r2(x)+'" y="'+r2(y)+'" text-anchor="middle" font-family="Arial,sans-serif" font-weight="'+w+'" font-size="'+r2(size)+'" fill="'+fill+'">'+escapeHTML(t)+'</text>';
 let svg='<title>'+escapeHTML(v.title)+' · '+escapeHTML(g.floorName)+'</title>',labels='';
 let minX=1/0,minY=1/0,maxX=-1/0,maxY=-1/0;
 g.cells.forEach((c,i)=>{const [x,y]=P(c.x,c.y),w=c.w*scale,h=c.h*scale;minX=Math.min(minX,x);minY=Math.min(minY,y);maxX=Math.max(maxX,x+w);maxY=Math.max(maxY,y+h);
  svg+='<rect x="'+r2(x)+'" y="'+r2(y)+'" width="'+r2(w)+'" height="'+r2(h)+'" fill="'+(g.palette[i]||ROLE_FILL[c.role]||'#f2eedf')+'"'+(c.porch?' stroke="#6f9aa6" stroke-width="1"':'')+'/>';
  if(c.kind==='stairs'){const across=c.w>c.h;const n=Math.floor((across?c.w:c.h)/.9);for(let k=1;k<n;k++){const t=k*.9;svg+=across?ln(P(c.x+t,c.y),P(c.x+t,c.y+c.h),'stroke="#b9ae92" stroke-width="1"'):ln(P(c.x,c.y+t),P(c.x+c.w,c.y+t),'stroke="#b9ae92" stroke-width="1"')}}
  if(!c.label)return;const room=g.rooms[c.room],full=c.name.toUpperCase(),cx=x+w/2,cy=y+h/2;
  let size=Math.min(13,(w-6)/Math.max(3,full.length*.64),h/3.3),name=full;
  if(size<6.5){const ab=ABBR.find(([rx])=>rx.test(c.name));if(ab){name=ab[1];size=Math.min(11,(w-3)/Math.max(2,name.length*.68),h/2.2)}}
  if(size<4.5||c.kind==='stairs'&&size<7)return;
  const sizeLine=!c.hall&&size>=6.5&&h>=26&&w>=40,dimText=dim(c.w)+' × '+dim(c.h);
  labels+=tx(cx,cy+(sizeLine?-2:size/3),name,size,'#2b3a31','bold');
  if(sizeLine)labels+=tx(cx,cy+Math.min(13,size)+1,c.porch?dimText:dimText,Math.min(10.5,(w-6)/Math.max(6,dimText.length*.55)),'#556358')});
 for(const l of g.openLines)svg+=ln(P(l[0],l[1]),P(l[2],l[3]),'stroke="#c3b997" stroke-width="1" stroke-dasharray="4 3"');
 g.segments.forEach(([x,y,X,Y],i)=>{const t=g.types?.[i]||'int';svg+=ln(P(x,y),P(X,Y),'stroke="#26352d" stroke-linecap="square" stroke-width="'+(t==='ext'?7:t==='party'?6:3.6)+'"')});
 for(const [x,y,dx,dy,side] of g.doors){const a=P(x,y),b=P(x+3*dx,y+3*dy),c=P(x-3*dy*side,y+3*dx*side),rad=Math.hypot(3*dx,3*dy)*scale;svg+=ln(a,b,'stroke="#fbf8ee" stroke-width="8"')+ln(a,c,'stroke="#50735e" stroke-width="1.8"')+'<path d="M '+r2(b[0])+' '+r2(b[1])+' A '+r2(rad)+' '+r2(rad)+' 0 0 '+(side>0?1:0)+' '+r2(c[0])+' '+r2(c[1])+'" fill="none" stroke="#8d9d88" stroke-width="1"/>'}
 for(const [x,y,X,Y] of g.windows)svg+=ln(P(x,y),P(X,Y),'stroke="#e3f1f3" stroke-width="5"')+ln(P(x,y),P(X,Y),'stroke="#45767b" stroke-width="1.2"');
 for(const [x,y,X,Y] of g.garageDoors)svg+=ln(P(x,y),P(X,Y),'stroke="#fbf8ee" stroke-width="8"')+ln(P(x,y),P(X,Y),'stroke="#6a6a60" stroke-width="2" stroke-dasharray="6 3"');
 const st='stroke="#81907c" stroke-width="1"',top=minY-26,left=minX-26,[x0]=P(0,0),[x1]=P(v.w,0),[,y0]=P(0,0),[,y1]=P(0,v.d);
 let dims=ln([x0,top],[x1,top],st)+ln([x0,top-7],[x0,top+7],st)+ln([x1,top-7],[x1,top+7],st)+tx((x0+x1)/2,top-6,dim(v.w),13);
 dims+=ln([left,y0],[left,y1],st)+ln([left-7,y0],[left+7,y0],st)+ln([left-7,y1],[left+7,y1],st)+'<g transform="translate('+r2(left-7)+' '+r2((y0+y1)/2)+') rotate(-90)">'+tx(0,0,dim(v.d),13)+'</g>';
 const fpos={bottom:[(x0+x1)/2,maxY+22],top:[(x0+x1)/2,top-24],left:[left-30,(y0+y1)/2],right:[maxX+30,(y0+y1)/2]}[g.front];
 dims+=g.front==='left'||g.front==='right'?'<g transform="translate('+r2(fpos[0])+' '+r2(fpos[1])+') rotate(-90)">'+tx(0,0,'FRONT',11,'#6c7a68','bold')+'</g>':tx(fpos[0],fpos[1],'FRONT',11,'#6c7a68','bold');
 const vb=[Math.floor(Math.min(minX,left)-48),Math.floor(Math.min(minY,top)-40),0,0];vb[2]=Math.ceil(Math.max(maxX,x1)+48-vb[0]);vb[3]=Math.ceil(Math.max(maxY,y1)+40-vb[1]);
 return {svg:svg+labels+dims+(overlay?overlay2(g,P):''),vb:vb.join(' '),g,P,scale}
}
function layoutAreas(L,v=s){const out=L.floors.map((f,i)=>{let cond=0,porch=0,garage=0;const g=geometry({...v,layout:{...L,floor:i}});for(const c of g.cells){const a=c.w*c.h;if(c.porch)porch+=a;else if(c.kind==='garage')garage+=a;else if(c.kind!=='open')cond+=a}return {name:f.name,cond,porch,garage}});return out}
const _renderPlan=renderPlan;
renderPlan=function(){
 if(!s.layout){_renderPlan();return}
 const r=planSVG(s,true),L=s.layout;$('plan').setAttribute('viewBox',r.vb);$('plan').innerHTML=r.svg;
 const A=layoutAreas(L),tot=A.reduce((a,f)=>a+f.cond,0),cur=A[L.floor||0];
 $('metrics').innerHTML=[[fmt(cur.cond)+' ft²',L.floors.length>1?cur.name+' conditioned':'Conditioned'],[fmt(tot)+' ft²','All floors'],[fmt(cur.porch)+' ft²','Porch / deck'],[dim(lengths().reduce((a,b)=>a+b,0)),'Wall centerlines, all floors']].map(([v,l])=>'<div><b>'+v+'</b><small>'+l+'</small></div>').join('');
}
const _lengths=lengths;lengths=function(){if(!s.layout)return _lengths();const L=s.layout;return L.floors.flatMap((f,i)=>geometry({...s,layout:{...L,floor:i},rooms:summaryRooms(L,i)}).segments.map(([x,y,X,Y])=>Math.hypot(X-x,Y-y)))};
// ---------- room bookkeeping ----------
function summaryRooms(L,fi=L.floor||0){const seen=new Set(),out=[];for(const r of L.floors[fi].rooms){if(r.kind==='porch'||r.kind==='hall'||r.kind==='stairs'||r.unit==='B')continue;const n=r.n.slice(0,32);if(seen.has(n))continue;seen.add(n);out.push([n,1]);if(out.length>=20)break}return out.length?out:[['Open plan',1]]}
function roomInfo(fi){const L=s.layout,g=geometry({...s,layout:{...L,floor:fi??(L.floor||0)}});return g.rooms.map(r=>{const parts=g.cells.filter(c=>c.room===r.i),main=parts.find(c=>c.label)||parts[0];return {r,main,area:parts.reduce((a,c)=>a+c.w*c.h,0),parts}})}
const _roomReport=roomReport;
roomReport=function(){if(!s.layout)return _roomReport();const L=s.layout;return roomInfo().filter(o=>!['porch','hall','stairs'].includes(o.r.kind)&&o.r.unit!=='B').map(o=>o.r.n+' '+r25(o.main.w)+'x'+r25(o.main.h)+' ('+Math.round(o.area)+' sf)').join('; ')+(L.units>1&&L.floors[L.floor||0].rooms.some(r=>r.unit==='B')?' (unit B mirrors unit A)':'')};
function bakeLayout(){const L=s.layout,X=layoutXf(s);for(const f of L.floors)for(const r of f.rooms)r.rects=r.rects.map(X.rect);L.W=r2(s.w);L.D=r2(s.d);L.rot=0;L.flipX=false}
function normalizeLayout(){const L=s.layout,all=L.floors.flatMap(f=>f.rooms.filter(r=>r.kind!=='porch').flatMap(r=>r.rects));if(!all.length)return;
 const mx=Math.min(...all.map(q=>q[0])),my=Math.min(...all.map(q=>q[1]));
 for(const f of L.floors)for(const r of f.rooms)r.rects=r.rects.map(([x,y,w,d])=>[r2(x-mx),r2(y-my),w,d]);
 L.W=r2(Math.max(...all.map(q=>q[0]+q[2]))-mx);L.D=r2(Math.max(...all.map(q=>q[1]+q[3]))-my);
 if(s.lot){s.lot.x=ft2(s.lot.x+mx);s.lot.y=ft2(s.lot.y+(L.D-(s.d))+0)}
 s.w=L.W;s.d=L.D}
function commitLayout(msg){const L=s.layout;s.rooms=summaryRooms(L);if(!valid(s)){return 'That change left the plan outside the 8–200 ft drawing range.'}firstPoint=null;controls();changed();return msg}
// Move every wall edge on one line (and its continuation) by delta feet. Returns the delta actually applied.
function moveWall(L,fi,o,c,lo,hi,delta,minSize=1.5){
 const P=o==='v'?0:1,S=o==='v'?2:3,Q=o==='v'?1:0,T=o==='v'?3:2,eq=(a,b)=>Math.abs(a-b)<.02;
 const fl=L.floors[fi],inside=(x,y)=>fl.rooms.some(r=>r.kind!=='porch'&&r.rects.some(q=>x>q[0]&&x<q[0]+q[2]&&y>q[1]&&y<q[1]+q[3]));
 const mid=(lo+hi)/2,sideA=o==='v'?inside(c-.3,mid):inside(mid,c-.3),sideB=o==='v'?inside(c+.3,mid):inside(mid,c+.3),isExt=!(sideA&&sideB);
 const floors=isExt?L.floors.map((_,i)=>i):[fi],edits=[],moves=[];
 for(const f of floors){let A=lo,B=hi,grew=true,hits=[];while(grew){grew=false;hits=[];for(const r of L.floors[f].rooms){if(r.kind==='porch')continue;for(const q of r.rects){if(!(eq(q[P],c)||eq(q[P]+q[S],c)))continue;const s0=q[Q],s1=q[Q]+q[T];if(Math.min(B,s1)-Math.max(A,s0)>.01||(f!==fi&&isExt&&Math.min(B,s1)-Math.max(A,s0)>-.01)){hits.push(q);if(s0<A-.01){A=s0;grew=true}if(s1>B+.01){B=s1;grew=true}}}}}
  edits.push(...hits);if(isExt)for(const r of L.floors[f].rooms)if(r.kind==='porch')for(const q of r.rects)if((eq(q[P],c)||eq(q[P]+q[S],c))&&Math.min(B,q[Q]+q[T])-Math.max(A,q[Q])>.01)moves.push(q)}
 if(!edits.length)return 0;let lo2=-1e9,hi2=1e9;for(const q of edits){if(eq(q[P]+q[S],c))lo2=Math.max(lo2,-(q[S]-minSize));else hi2=Math.min(hi2,q[S]-minSize)}
 const d=r2(Math.max(lo2,Math.min(hi2,delta)));if(Math.abs(d)<.01)return 0;
 for(const q of edits){if(eq(q[P]+q[S],c))q[S]=r2(q[S]+d);else{q[P]=r2(q[P]+d);q[S]=r2(q[S]-d)}}
 for(const q of new Set(moves))q[P]=r2(q[P]+d);return d}
function findRoom(name,fi){const L=s.layout,f=L.floors[fi??(L.floor||0)];let q=String(name||'').toLowerCase().replace(/^(the|a|an)\s+/,'').trim();const unit=/\bunit b\b/.test(q)?'B':null;q=q.replace(/\bunit [ab]\b/,'').trim();
 const norm=n=>n.toLowerCase().replace(/bedroom|bedrm|\bbdrm\b/g,'bed').replace(/[#.]/g,'').replace(/\bm bath\b/,'master bath').replace(/\s+/g,' ').trim();const nq=norm(q);
 if(nq.length<3||/^(it|this|that|house|home|plan|layout|footprint|building|whole thing|everything|lot)$/.test(nq))return null;
 const pool=f.rooms.filter(r=>r.kind!=='porch'&&(unit?r.unit===unit:r.unit!=='B')),esc=x=>x.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),word=(hay,needle)=>new RegExp('\\b'+esc(needle)+'\\b').test(hay);
 return pool.find(r=>norm(r.n)===nq)||pool.find(r=>norm(r.n).startsWith(nq+' ')||norm(r.n).startsWith(nq))||pool.find(r=>word(norm(r.n),nq))||pool.find(r=>word(nq,norm(r.n)))||null}
const big=r=>r.rects.reduce((a,b)=>b[2]*b[3]>a[2]*a[3]?b:a);
const touches=(a,b)=>{let len=0;for(const p of a.rects)for(const q of b.rects){if(Math.abs(p[0]+p[2]-q[0])<.02||Math.abs(q[0]+q[2]-p[0])<.02)len+=Math.max(0,Math.min(p[1]+p[3],q[1]+q[3])-Math.max(p[1],q[1]));if(Math.abs(p[1]+p[3]-q[1])<.02||Math.abs(q[1]+q[3]-p[1])<.02)len+=Math.max(0,Math.min(p[0]+p[2],q[0]+q[2])-Math.max(p[0],q[0]))}return len};
const SMALL=[[/walk-in|wic/i,6,6],[/linen/i,2,3],[/coat/i,2.5,4],[/closet/i,2.5,6],[/pantry/i,4,4],[/laundry closet/i,3,6],[/laundry|utility/i,6,5.5],[/powder|half bath/i,5,5.5],[/bath/i,5,8.5],[/mud/i,6,7],[/storage/i,4,4],[/water heater|mechanical/i,3,4]];
const LARGE=[[/2.?car garage|double garage/i,22,22],[/garage/i,22,12],[/bed|guest|suite/i,11,11],[/office|study|den|flex/i,10,10],[/sun ?room|bonus|family|game/i,12,12],[/dining/i,10,10]];
function hostFor(name){const L=s.layout,f=L.floors[L.floor||0].rooms.filter(r=>r.unit!=='B'&&r.kind!=='porch'),n=name.toLowerCase(),beds=f.filter(r=>roleOf(r)==='bed').sort((a,b)=>area(b)-area(a));
 if(/walk-in|wic/.test(n))return f.find(r=>/master|primary/i.test(r.n))||beds[0];
 if(/closet/.test(n))return beds.find(b=>!f.some(o=>roleOf(o)==='closet'&&touches(o,b)>1))||beds[0];
 if(/pantry/.test(n))return f.find(r=>/kitchen/i.test(r.n));
 if(/laundry|utility|mud/.test(n))return f.find(r=>r.kind==='garage')||f.find(r=>/kitchen/i.test(r.n))||beds[0];
 if(/powder|half bath|coat/.test(n))return f.filter(r=>roleOf(r)==='open').sort((a,b)=>area(b)-area(a))[0];
 if(/bath/.test(n))return f.find(r=>/master|primary/i.test(r.n))||beds[0];
 return f.filter(r=>roleOf(r)!=='bath'&&roleOf(r)!=='closet').sort((a,b)=>area(b)-area(a))[0]}
const area=r=>r.rects.reduce((a,q)=>a+q[2]*q[3],0);
function addLayoutRoom(name,hostName,where){
 bakeLayout();const L=s.layout,fi=L.floor||0,f=L.floors[fi],nm=name.trim().replace(/^\w/,c=>c.toUpperCase()).slice(0,32);
 const sm=SMALL.find(([rx])=>rx.test(nm)),lg=LARGE.find(([rx])=>rx.test(nm));
 if(sm&&!(hostName===''&&lg)){const host=hostName?findRoom(hostName):hostFor(nm);if(!host)return 'No room to take the '+nm.toLowerCase()+' from. Say which room, e.g. "add a closet to bedroom 2".';
  const q=big(host),[,dp0,len0]=sm,inside=(x,y)=>f.rooms.some(r=>r!==host&&r.kind!=='porch'&&r.rects.some(t=>x>t[0]&&x<t[0]+t[2]&&y>t[1]&&y<t[1]+t[3]));
  const sides=[['top',q[0],q[1],q[2],0,-1],['bottom',q[0],q[1]+q[3],q[2],0,1],['left',q[0],q[1],q[3],-1,0],['right',q[0]+q[2],q[1],q[3],1,0]];
  let best=null;for(const [nmS,x,y,len,dx,dy] of sides){const horiz=dy!==0,perp=horiz?q[3]:q[2];const dp=Math.min(dp0,perp-6);if(dp<Math.min(2,dp0))continue;const L2=len>=len0?len0:len>=len0*.6?len:0;if(!L2)continue;
   const mid=horiz?[x+len/2,y+dy*.3]:[x+dx*.3,y+len/2],interior=inside(...mid),nb=f.rooms.find(r=>r!==host&&r.rects.some(t=>mid[0]>t[0]&&mid[0]<t[0]+t[2]&&mid[1]>t[1]&&mid[1]<t[1]+t[3]));
   const score=(interior?10:0)+(nb?.kind==='hall'?4:0)+(roleOf(nb||{n:'',kind:''})==='closet'?3:0)+L2/len0;if(!best||score>best.score)best={score,nmS,x,y,len,L2,dp,horiz,dx,dy}}
  if(!best)return host.n+' is too small to give up a '+nm.toLowerCase()+' and keep at least 6 ft.';
  const len=best.len-best.L2<3?best.len:best.L2;let strip;
  if(best.horiz)strip=[q[0],best.dy<0?q[1]:q[1]+q[3]-best.dp,len,best.dp];else strip=[best.dx<0?q[0]:q[0]+q[2]-best.dp,q[1],best.dp,len];
  strip=strip.map(r2);host.rects=host.rects.flatMap(t=>t===q?subtractRect(t,strip):[t]);f.rooms.push({n:nm,kind:kindOf(nm),unit:host.unit,rects:[strip]});
  return commitLayout('Added '+nm+' ('+dim(strip[2])+' × '+dim(strip[3])+') carved from '+host.n+' along its '+best.nmS+' wall. '+host.n+' is now '+Math.round(area(host))+' sf.')}
 const [,dp,wd]=lg||[0,10,10],W=L.W,D=L.D,side=where||(/garage/i.test(nm)?'left':'rear');let rect;
 if(side==='rear'){const hall=f.rooms.find(r=>r.kind==='hall'&&r.rects.some(q=>q[1]<.02));const cx=hall?big(hall)[0]+big(hall)[2]/2:wd/2;rect=[r2(Math.max(0,Math.min(W-wd,cx-wd/2))),-dp,wd,dp]}
 else if(side==='front')rect=[r2(Math.max(0,W/2-wd/2)),D,wd,dp];else if(side==='left')rect=[-wd,r2(Math.max(0,D-dp)),wd,dp];else rect=[W,r2(Math.max(0,D-dp)),wd,dp];
 if(side==='front')for(const r of f.rooms)if(r.kind==='porch')r.rects=r.rects.map(q=>q[1]>=D-.02?[q[0],r2(q[1]+dp),q[2],q[3]]:q);
 f.rooms.push({n:nm,kind:kindOf(nm),unit:'',rects:[rect.map(r2)]});normalizeLayout();
 return commitLayout('Added '+nm+' as a '+dim(rect[2])+' × '+dim(rect[3])+' bump-out on the '+side+'. Footprint is now '+dim(s.w)+' × '+dim(s.d)+'. Check how it connects: drag its walls or ask me to add a door-side hall.'+(s.lot?' Lot fit: '+(houseFits()?'still fits':'now crosses a setback')+'.':''))}
function removeLayoutRoom(name){bakeLayout();const L=s.layout,f=L.floors[L.floor||0],r=findRoom(name);if(!r)return null;
 const role=roleOf(r),cands=f.rooms.filter(o=>o!==r&&o.kind!=='porch'&&o.kind!=='stairs'&&o.kind!=='hall'&&(!r.unit||!o.unit||o.unit===r.unit)).map(o=>({o,len:touches(r,o)})).filter(x=>x.len>1);
 const pref=x=>{const ro=roleOf(x.o);return role==='closet'||role==='pantry'?(ro==='bed'?3:ro==='open'?2:1):role==='open'?(ro==='open'?3:1):(ro==='open'?3:ro==='bed'?2:1)};
 cands.sort((a,b)=>pref(b)-pref(a)||b.len-a.len);f.rooms.splice(f.rooms.indexOf(r),1);
 if(cands[0]){cands[0].o.rects.push(...r.rects);return commitLayout('Removed '+r.n+'; its '+Math.round(area(r))+' sf merged into '+cands[0].o.n+'.')}
 normalizeLayout();return commitLayout('Removed '+r.n+'. Nothing was beside it to absorb the space, so the footprint changed.')}
function renameLayoutRoom(from,to){const r=findRoom(from);if(!r)return null;const old=r.n;r.n=to.trim().replace(/^\w/,c=>c.toUpperCase()).slice(0,32);r.kind=kindOf(r.n,r.kind==='hall'||r.kind==='porch'?r.kind:'');return commitLayout('Renamed '+old+' to '+r.n+'.')}
function resizeLayoutRoom(name,axis,feet,sqft){bakeLayout();const L=s.layout,fi=L.floor||0,f=L.floors[fi],r=findRoom(name);if(!r)return null;const q=big(r);
 if(sqft)feet=r2(sqft/(axis==='w'?q[3]:q[2]));if(!feet)return 'Say how much, e.g. "make the kitchen 2 ft wider".';
 const ext=(o,c)=>{const mid=o==='v'?[c,q[1]+q[3]/2]:[q[0]+q[2]/2,c];const isIn=(x,y)=>f.rooms.some(t=>t.kind!=='porch'&&t.rects.some(u=>x>u[0]&&x<u[0]+u[2]&&y>u[1]&&y<u[1]+u[3]));return o==='v'?!(isIn(mid[0]-.3,mid[1])&&isIn(mid[0]+.3,mid[1])):!(isIn(mid[0],mid[1]-.3)&&isIn(mid[0],mid[1]+.3))};
 const o=axis==='w'?'v':'h',hiC=axis==='w'?q[0]+q[2]:q[1]+q[3],loC=axis==='w'?q[0]:q[1],lo=axis==='w'?q[1]:q[0],hi=lo+(axis==='w'?q[3]:q[2]);
 const tries=[[hiC,feet],[loC,-feet]].sort((a,b)=>ext(o,a[0])-ext(o,b[0]));let applied=0;
 for(const [c,d] of tries){const before=JSON.stringify(L.floors);applied=moveWall(L,fi,o,c,lo,hi,d,/bed|office|kitchen|living|dining|great|family/i.test(r.n)?5:1.5);if(Math.abs(applied)>.01)break;L.floors=JSON.parse(before)}
 if(!applied)return 'Could not move a wall of '+r.n+' that far without squeezing the next room below its minimum.';normalizeLayout();
 const q2=big(r);return commitLayout(r.n+' is now '+dim(q2[2])+' × '+dim(q2[3])+' ('+Math.round(area(r))+' sf). The neighbouring room gave up the space'+(Math.abs(applied)<Math.abs(feet)-.01?'; moved '+Math.abs(applied)+' ft, the most it allows':'')+'.'+(s.lot&&!houseFits()?' The house now crosses a setback.':''))}
function setFloor(i){const L=s.layout;if(!L)return 'No layout loaded.';if(i<0||i>=L.floors.length)return 'This plan has '+L.floors.length+' floor'+(L.floors.length>1?'s':'')+': '+L.floors.map(f=>f.name).join(', ')+'.';L.floor=i;return commitLayout('Showing '+L.floors[i].name+'.')}
function mirrorLayout(){const L=s.layout;if(!L)return 'No layout loaded.';L.flipX=!L.flipX;return commitLayout('Plan mirrored left to right.')}
function exitLayout(){if(!s.layout)return 'The simple generator is already active.';const rooms=summaryRooms(s.layout).slice(0,12);delete s.layout;const next={...s,rooms};const f=autoFit(next);if(f)s=f;else s.rooms=[['Living room',2],['Kitchen',1],['Bedroom',1],['Bath',.6]];firstPoint=null;controls();changed();return 'Back to the simple two-row generator with '+s.rooms.length+' rooms.'}
// ---------- loading a saved home ----------
function renderLayoutHome(h,place){
 const raw=getLayoutRaw(h.id);const L=expandLayout(raw),name=h.id+' · '+h.name;
 const next={...s,w:L.W,d:L.D,layout:L,rooms:summaryRooms(L),title:s.title,scheme:'across',brief:h.name+' — layout '+(raw.expanded?'saved from an edited plan':'digitized from the published floor plan (±1 ft)')+'.'};
 if(!valid(next)){say('bot','Could not load the layout for '+h.id+'.');return}
 s=next;firstPoint=null;s.lotMeta.home=name;if(typeof pjProject==='function')pjProject().plan=h.id;controls();
 const A=layoutAreas(L),tot=A.reduce((a,f)=>a+f.cond,0);
 let msg='Rendered '+h.id+' from its '+(raw.expanded?'saved':'published')+' floor plan: '+dim(L.W)+' × '+dim(L.D)+' conditioned footprint, '+fmt(tot)+' sf heated across '+L.floors.length+' floor'+(L.floors.length>1?'s ('+L.floors.map(f=>f.name).join(', ')+')':'')+'. '+(raw.notes||'')+' Rooms: '+roomReport()+'. Drag a wall with the Select tool, or say "add a closet to bedroom 2", "make the kitchen 2 ft wider", "mirror it".';
 if(place&&s.lot){msg+=' '+placeBest();document.querySelector('[data-page=site]').click()}else{if(place)msg+=' Enter a lot or pick a saved lot and I will place it.';changed();document.querySelector('[data-page=drawing]').click()}
 say('bot',msg)}
function saveLayoutAsHome(name){if(!s.layout)return 'Render a saved home first, then save your edited version.';bakeLayout();const L=JSON.parse(JSON.stringify(s.layout));L.floor=0;
 const id=('MY-'+(name||s.layout.id).replace(/[^A-Za-z0-9]+/g,'-').toUpperCase()).slice(0,24),A=layoutAreas(L).reduce((a,f)=>a+f.cond,0),beds=L.floors.flatMap(f=>f.rooms).filter(r=>roleOf(r)==='bed'&&r.unit!=='B').length;
 s.customLayouts??={};s.customLayouts[id]={id,expanded:L,notes:'Edited from '+L.id+'.'};
 s.homes=s.homes.filter(h=>h.id!==id);s.homes.push({id,name:(name||'Edited '+L.id).slice(0,60),w:L.W,d:L.D,sq:fmt(A),beds:String(beds),stories:String(L.floors.length),units:L.units,note:'Edited from '+L.id+' in Planmill',mine:true});
 changed();return 'Saved as '+id+' in Saved homes ('+dim(L.W)+' × '+dim(L.D)+', '+fmt(A)+' sf). Render it any time from the Lot studio.'}
function importLayoutJSON(text){let raw;try{raw=JSON.parse(text)}catch{return 'That is not valid JSON.'}const list=Array.isArray(raw)?raw:[raw];let n=0;
 for(const r of list){if(!r||typeof r.id!=='string'||!(r.w>=8&&r.w<=200&&r.d>=8&&r.d<=200)||!Array.isArray(r.rooms)||!r.rooms.length||!r.rooms.every(q=>q&&typeof q.n==='string'&&[q.x,q.y,q.w,q.d].every(Number.isFinite)&&q.w>0&&q.d>0))return 'Layout '+(r?.id||'?')+' is missing id, w, d or rooms with n, x, y, w, d.';
  try{const L=expandLayout(r);geometry({...s,w:L.W,d:L.D,layout:L})}catch(e){return 'Layout '+r.id+' could not be drawn: '+e.message}
  const id=r.id.slice(0,24);s.customLayouts??={};s.customLayouts[id]=r;s.homes=s.homes.filter(h=>h.id!==id);s.homes.push({id,name:(r.name||id).slice(0,60),w:r.w,d:r.d,sq:r.sq||'',beds:r.beds||'',stories:String(r.stories||1+(r.floors?.length||0)),units:r.units||1,note:(r.notes||'Imported layout').slice(0,200),mine:true});n++}
 changed();return 'Imported '+n+' layout'+(n>1?'s':'')+' into Saved homes.'}
function layoutThumb(id){const raw=getLayoutRaw(id);if(!raw)return '';let L;try{L=expandLayout(raw)}catch{return ''}const f=L.floors[0].rooms,all=f.flatMap(r=>r.rects),x0=Math.min(...all.map(q=>q[0])),y0=Math.min(...all.map(q=>q[1])),x1=Math.max(...all.map(q=>q[0]+q[2])),y1=Math.max(...all.map(q=>q[1]+q[3])),k=Math.min(112/(x1-x0),72/(y1-y0)),ox=60-(x1-x0)*k/2,oy=40-(y1-y0)*k/2;
 return '<svg viewBox="0 0 120 80" width="120" height="80" aria-hidden="true">'+f.flatMap(r=>r.rects.map(q=>'<rect x="'+r2(ox+(q[0]-x0)*k)+'" y="'+r2(oy+(q[1]-y0)*k)+'" width="'+r2(q[2]*k)+'" height="'+r2(q[3]*k)+'" fill="'+(ROLE_FILL[roleOf({n:r.n,kind:r.kind})]||'#eee')+'" stroke="#294e3a" stroke-width=".7"/>')).join('')+'</svg>'}
// ---------- review ----------
const _suggestions=suggestions;
suggestions=function(){if(!s.layout)return _suggestions();const out=[],info=roomInfo(),g=geometry(s),units=info.filter(o=>o.r.unit!=='B');
 const extOf=o=>g.segments.some(([x,y,X,Y],i)=>g.types[i]==='ext'&&o.parts.some(c=>(x===X&&(Math.abs(x-c.x)<.02||Math.abs(x-c.x-c.w)<.02)&&Math.min(Y,c.y+c.h)-Math.max(y,c.y)>2)||(y===Y&&(Math.abs(y-c.y)<.02||Math.abs(y-c.y-c.h)<.02)&&Math.min(X,c.x+c.w)-Math.max(x,c.x)>2)));
 for(const o of units){const n=o.r.n,role=roleOf(o.r),mn=Math.min(o.main.w,o.main.h);
  if(role==='bed'&&/bed|master|primary|suite|guest/i.test(n)){if(o.area<70||mn<7)out.push(n+' is '+Math.round(o.area)+' sf and '+dim(mn)+' at its narrowest; habitable rooms need 70 sf and 7 ft (IRC R304, verify against the current Kentucky Residential Code).');else if(o.area<100||mn<9.5)out.push(n+' is '+dim(o.main.w)+' × '+dim(o.main.h)+'; buyers read under 10 × 10 as small.');
   if(!extOf(o))out.push(n+' has no outside wall, so it cannot get the egress window every sleeping room needs (IRC R310).');
   if(!units.some(c=>roleOf(c.r)==='closet'&&touches(c.r,o.r)>1))out.push(n+' has no closet beside it: say "add a closet to '+n.toLowerCase()+'".')}
  if(role==='bath'&&!/powder|half/i.test(n)&&(o.area<35||mn<5))out.push(n+' is '+dim(o.main.w)+' × '+dim(o.main.h)+'; a full bath needs about 5 × 7 ft.');
  if(o.r.kind==='hall'&&mn<3)out.push(n+' is '+dim(mn)+' wide; hallways need 3 ft (IRC R311.6).');
  if(/kitchen/i.test(n)&&o.area<70)out.push('Kitchen is '+Math.round(o.area)+' sf; tight for a 3-bed spec house.')}
 const beds=units.filter(o=>roleOf(o.r)==='bed'&&/bed|master|primary|suite/i.test(o.r.n)).length,baths=units.filter(o=>roleOf(o.r)==='bath'&&!/powder|half/i.test(o.r.n)).length;
 if(beds>=3&&baths<2)out.push('Three bedrooms with one full bath: a second bath lifts resale in Louisville spec builds.');
 if(!units.some(o=>roleOf(o.r)==='laundry')&&!s.layout.floors.some(f=>f.rooms.some(r=>/laundry|utility|w\/d|washer/i.test(r.n))))out.push('No laundry: say "add a laundry".');
 if(s.lot){const ok=houseFits();if(ok===false)out.push('The footprint crosses a setback where it sits now. Say "find the best spot" or rotate it.');const pn=porchNote();if(pn)out.push(pn.trim())}
 return out.length?'Review of '+(s.layout.floors[s.layout.floor||0].name)+': '+out.join(' '):'Nothing obvious to fix on '+s.layout.floors[s.layout.floor||0].name+': rooms clear the IRC minimums, every bedroom has an outside wall and a closet, and there is a bath and laundry.'};
// ---------- site plan with real footprint and irregular lots ----------
const _siteSheet=siteSheet;
siteSheet=function(){const l=s.lot;if(!l||(!l.poly&&!s.layout))return _siteSheet();
 const k=yardScale(),a=75,b=327,P=(x,y)=>[a+x*k,b-y*k],M=lotMask(l),poly=lotPoly(l);
 const path=pts=>'M '+pts.map(p=>P(...p).map(r2).join(' ')).join(' L ')+' Z';
 let svg='<path d="'+path(poly)+'" fill="#eff2e6" stroke="#254735" stroke-width="2"/>';
 let runs='';for(let j=0;j<M.ny;j++){let i=0;while(i<M.nx){if(!M.m[j*M.nx+i]){i++;continue}let e=i;while(e<M.nx&&M.m[j*M.nx+e])e++;const [x,y]=P(i*M.r,(j+1)*M.r);runs+='M '+r2(x)+' '+r2(y)+' h '+r2((e-i)*M.r*k)+' v '+r2(M.r*k)+' h '+r2(-(e-i)*M.r*k)+' Z ';i=e}}
 svg+='<path d="'+runs+'" fill="#dfe8cf" stroke="none"/>';
 for(const e of M.edges){const [x,y]=P(...e.a),[X,Y]=P(...e.b);svg+='<text x="'+r2((x+X)/2)+'" y="'+r2((y+Y)/2-4)+'" font-size="9" text-anchor="middle" fill="#5e6e58">'+dim(e.len)+(e.sb?' · '+e.side+' '+e.sb+'′':'')+'</text>'}
 const H=housePieces(),fits=placementOK(M,l.x,l.y,H);
 for(const [x,y,w,h] of H.porch){const [px,py]=P(l.x+x,l.y+y+h);svg+='<rect x="'+r2(px)+'" y="'+r2(py)+'" width="'+r2(w*k)+'" height="'+r2(h*k)+'" fill="#d3e7ed" stroke="#6f9aa6"/>'}
 for(const [x,y,w,h] of H.cond){const [px,py]=P(l.x+x,l.y+y+h);svg+='<rect x="'+r2(px)+'" y="'+r2(py)+'" width="'+r2(w*k)+'" height="'+r2(h*k)+'" fill="'+(fits?'#bfd0b0':'#f0bfb0')+'" stroke="#294e3a" stroke-width=".8"/>'}
 svg+=label(a+l.w*k/2,b+22,'Front · '+(l.poly?'street side':dim(l.w)))+(l.poly?'':label(a+l.w*k/2,b-l.d*k-10,'Lot depth '+dim(l.d)));
 svg+=yard2D(k);const area=Math.abs(polyArea(poly));
 return {svg,msg:(fits?'Footprint fits the entered setbacks.':'Footprint crosses an entered setback or lot line.')+' Lot '+fmt(area)+' ft² · '+ft2(area/43560)+' acres'+(l.poly?' · irregular, '+poly.length+' corners':'')+' · buildable '+fmt(M.free)+' ft² · largest clear rectangle '+M.rects[0]?.map(ft2).join(' × ')+' ft · footprint coverage '+ft2(100*H.cond.reduce((t,q)=>t+q[2]*q[3],0)/area)+'%.'+porchNote()+' Shaded green is buildable.'}};
const _fitOf=fitOf;fitOf=function(w,d){const l=s.lot;if(!l||!l.poly)return _fitOf(w,d);const M=lotMask(l);return maskFits(M,w,d)?'fits':maskFits(M,d,w)?'turn':'no'};
const _buildable=buildable;buildable=function(){const l=s.lot;if(!l||!l.poly)return _buildable();return lotMask(l).rects[0]?.map(ft2)||[0,0]};
const _siteCAD=siteCAD;siteCAD=function(){if(!s.lot||(!s.lot.poly&&!s.layout))return _siteCAD();const l=s.lot,data=[],group=(...v)=>data.push(...v),line=(layer,p,q)=>group(0,'LINE',8,layer,10,p[0]*12,20,p[1]*12,30,0,11,q[0]*12,21,q[1]*12,31,0),loop=(layer,pts)=>pts.forEach((p,i)=>line(layer,p,pts[(i+1)%pts.length]));
 group(0,'SECTION',2,'HEADER',9,'$INSUNITS',70,1,0,'ENDSEC',0,'SECTION',2,'ENTITIES');loop('PARCEL',lotPoly(l));const H=housePieces();
 for(const [x,y,w,h] of H.cond)loop('BUILDING',[[l.x+x,l.y+y],[l.x+x+w,l.y+y],[l.x+x+w,l.y+y+h],[l.x+x,l.y+y+h]]);for(const [x,y,w,h] of H.porch)loop('PORCH',[[l.x+x,l.y+y],[l.x+x+w,l.y+y],[l.x+x+w,l.y+y+h],[l.x+x,l.y+y+h]]);
 for(const item of yardItems())loop(item.kind.toUpperCase().replace(/[^A-Z0-9]+/g,'_'),[[item.x,item.y],[item.x+item.w,item.y],[item.x+item.w,item.y+item.d],[item.x,item.y+item.d]]);
 group(0,'ENDSEC',0,'EOF');download(s.title+' - site inches.dxf',data.join('\r\n')+'\r\n','application/dxf')};
$('siteCad').onclick=()=>siteCAD();
$('centerHome').onclick=()=>{const m=placeBest();$('fit').textContent=m};
// ---------- drawing set: one sheet per floor ----------
const _buildBook=buildBook;
buildBook=function(){if(!s.layout)return _buildBook();const L=s.layout,sheets=[];
 if(s.lot)sheets.push(sheet('Site plan','C–101',diagram('0 0 680 380',siteSheet().svg),siteSheet().msg));
 const A=layoutAreas(L);L.floors.forEach((f,i)=>{const r=planSVG({...s,layout:{...L,floor:i},rooms:summaryRooms(L,i)},false);sheets.push(sheet(f.name,'A–10'+(i+1),diagram(r.vb,r.svg),'Plan '+L.id+' · '+fmt(A[i].cond)+' ft² conditioned'+(A[i].porch?' · '+fmt(A[i].porch)+' ft² porch/deck':'')+(A[i].garage?' · '+fmt(A[i].garage)+' ft² garage':'')+' · '+(getLayoutRaw(L.id)?.src||'layout edited in Planmill')+'.'))});
 sheets.push(sheet('Exterior elevations','A–201',envelope(),'Concept massing from the overall footprint: 8 ft walls, 6:12 gable, front at bottom of plan. Window and door heights are illustrative.'));
 sheets.push(sheet('Roof plan and building section','A–301',roofSheet(),'Schematic envelope over the overall footprint. Structural members, overhangs and foundations require project-specific design.'));
 (s.refs||[]).forEach((r,i)=>{if(!r.lines.length&&!r.notes)return;sheets.push(sheet('Reference revision · '+r.name,'R–'+String(i+1).padStart(3,'0'),diagram('0 0 '+r.w+' '+r.h,traceSVG(r,true,false)),(r.notes||'Traced wall study.')+' · '+r.lines.length+' traced wall runs.'))});
 $('book').innerHTML=sheets.join('')};
// ---------- wall dragging (Select tool) ----------
let wallDrag=null;
function planFeet(e){const p=new DOMPoint(e.clientX,e.clientY).matrixTransform($('plan').getScreenCTM().inverse()),scale=Math.min(620/s.w,385/s.d);return [(p.x-(800-s.w*scale)/2)/scale,(p.y-(540-s.d*scale)/2)/scale,scale]}
$('plan').addEventListener('pointerdown',e=>{if(!s.layout||$('pen').value!=='Select')return;const [x,y,scale]=planFeet(e),g=geometry(s),tol=9/scale;let best=null;
 g.segments.forEach(([a,b,A,B],i)=>{if(i>=g.types.length)return;const v=a===A,d=v?Math.abs(x-a):Math.abs(y-b),inRange=v?y>=Math.min(b,B)-.2&&y<=Math.max(b,B)+.2:x>=Math.min(a,A)-.2&&x<=Math.max(a,A)+.2;if(inRange&&d<tol&&(!best||d<best.d))best={d,o:v?'v':'h',c:v?a:b,lo:v?Math.min(b,B):Math.min(a,A),hi:v?Math.max(b,B):Math.max(a,A),t:g.types[i]}});
 if(!best)return;e.preventDefault();$('plan').setPointerCapture(e.pointerId);bakeLayout();const m=$('plan').getScreenCTM();wallDrag={...best,x,y,cx:e.clientX,cy:e.clientY,fpp:1/(scale*m.a),base:JSON.stringify(s.layout.floors),W:s.w,D:s.d,lot:s.lot?{x:s.lot.x,y:s.lot.y}:null,applied:0};$('editHint').textContent='Dragging '+(best.t==='ext'?'outside':'interior')+' wall. Release to keep it.'});
$('plan').addEventListener('pointermove',e=>{if(!wallDrag)return;const raw=(wallDrag.o==='v'?e.clientX-wallDrag.cx:e.clientY-wallDrag.cy)*wallDrag.fpp,delta=Math.round(raw*4)/4;if(delta===wallDrag.want)return;wallDrag.want=delta;
 const L=s.layout;L.floors=JSON.parse(wallDrag.base);L.W=wallDrag.W;L.D=wallDrag.D;s.w=wallDrag.W;s.d=wallDrag.D;if(wallDrag.lot){s.lot.x=wallDrag.lot.x;s.lot.y=wallDrag.lot.y}
 wallDrag.applied=moveWall(L,L.floor||0,wallDrag.o,wallDrag.c,wallDrag.lo,wallDrag.hi,delta);normalizeLayout();renderPlan();$('editHint').textContent='Wall moved '+(wallDrag.applied>0?'+':'')+wallDrag.applied+' ft'+(Math.abs(wallDrag.applied)<Math.abs(delta)-.01?' (limit: next room at its minimum)':'')+'. Footprint '+dim(s.w)+' × '+dim(s.d)+'.'});
function endDrag(){if(!wallDrag)return;const d=wallDrag.applied;wallDrag=null;if(Math.abs(d)>.01){s.rooms=summaryRooms(s.layout);controls();changed();$('editHint').textContent='Wall moved '+Math.abs(d)+' ft. Undo by dragging it back. Room sizes: '+roomReport()+'.'}else{renderPlan()}}
$('plan').addEventListener('pointerup',endDrag);$('plan').addEventListener('pointercancel',endDrag);
// ---------- panel ----------
function renderLayoutPanel(){const on=!!s.layout,L=s.layout;$('genPanel').hidden=on;$('layoutPanel').hidden=!on;$('floorBar').hidden=!on;
 const head=document.querySelector('#drawing .bar b');if(head)head.textContent=on?L.floors[L.floor||0].name:'Ground floor';
 if(!on){$('layoutPanel').innerHTML='';$('floorBar').innerHTML='';return}
 $('floorBar').innerHTML=(L.floors.length>1?L.floors.map((f,i)=>'<button data-floor="'+i+'" aria-pressed="'+(i===(L.floor||0))+'">'+escapeHTML(f.name)+'</button>').join(''):'')+'<button data-lay="mirror">Mirror</button><button data-lay="rotate">Rotate 90°</button><button data-lay="best"'+(s.lot?'':' disabled')+'>Best spot on lot</button><button data-lay="save">Save as my plan</button><small>Select tool: drag any wall to move it.</small>';
 const info=roomInfo().filter(o=>o.r.kind!=='porch'&&o.r.kind!=='stairs'),A=layoutAreas(L);
 $('layoutPanel').innerHTML='<p class="minor"><b>'+escapeHTML(L.id)+'</b> · '+escapeHTML(getLayoutRaw(L.id)?.src||'edited layout')+'. '+escapeHTML(L.notes||'')+'</p><div class="tablewrap"><table class="areas"><tr><th>Room</th><th>Size</th><th>ft²</th></tr>'+info.map(o=>'<tr><td>'+escapeHTML(o.r.n)+(L.units>1&&o.r.unit?' <small>'+o.r.unit+'</small>':'')+'</td><td>'+dim(o.main.w)+' × '+dim(o.main.h)+'</td><td>'+Math.round(o.area)+'</td></tr>').join('')+A.map(f=>'<tr class="tot"><td>'+escapeHTML(f.name)+'</td><td>conditioned'+(f.porch?' · porch '+fmt(f.porch):'')+(f.garage?' · garage '+fmt(f.garage):'')+'</td><td>'+fmt(f.cond)+'</td></tr>').join('')+'</table></div><p class="minor note">Ask: “add a closet to bedroom 2”, “remove the dining”, “make the kitchen 2 ft wider”, “rename bedroom 3 to office”, “add an office on the rear”, “second floor”. Sizes are scaled from the published drawing (±1 ft); confirm with the plan seller’s construction set.</p><button id="toGenerator">Use the simple generator instead</button>';
 $('toGenerator').onclick=()=>say('bot',exitLayout())}
$('floorBar').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.floor!==undefined){setFloor(+b.dataset.floor);return}const a=b.dataset.lay;let m='';
 if(a==='mirror')m=mirrorLayout();if(a==='rotate'){rotateHouse();return}if(a==='best')m=placeBest();if(a==='save'){pmPrompt('Save as my plan','Name for this plan','Edited '+s.layout.id).then(n=>{if(n)say('bot',saveLayoutAsHome(n))});return}if(m)say('bot',m)});
const _rotateHouse=rotateHouse;rotateHouse=function(){if(!s.layout)return _rotateHouse();const L=s.layout;L.rot=((L.rot||0)+1)%4;const w=s.d,d=s.w;s.w=w;s.d=d;$('width').value=w;$('depth').value=d;s.rooms=summaryRooms(L);changed();say('bot','House turned a quarter: '+dim(w)+' × '+dim(d)+'. The front now faces the '+frontSide(L.rot)+' of the drawing.'+(s.lot?' Lot fit: '+(houseFits()?'fits':'crosses a setback; try "find the best spot"')+'.':''))};
const _refreshL=refreshExtensions;refreshExtensions=function(){_refreshL();renderLayoutPanel();renderShapeBox()};
// ---------- lot shape panel ----------
function renderShapeBox(){const l=s.lot,m=s.lotMeta||{};if(!$('polyInput'))return;if(document.activeElement!==$('polyInput'))$('polyInput').value=l?.poly?l.poly.map(p=>p.join(',')).join(' '):'';$('polyParcel').hidden=!m.poly;$('polyClear').disabled=!l?.poly}
$('polyApply').onclick=()=>{const pts=$('polyInput').value.trim().split(/\s+/).map(t=>t.split(',').map(Number)).filter(p=>p.length===2&&p.every(Number.isFinite));$('polyMsg').textContent=pts.length>=3?setLotShape(pts):'Enter at least three x,y corners separated by spaces.'};
$('polyParcel').onclick=()=>{const m=s.lotMeta;if(m.poly)$('polyMsg').textContent=setLotShape(m.poly,false)+' Front is set to one narrow end of the parcel; use Flip front if the street is at the other end.'};
$('polyFlip').onclick=()=>{$('polyMsg').textContent=turnLot(false)};$('polyTurn').onclick=()=>{$('polyMsg').textContent=turnLot(true)};
$('polyClear').onclick=()=>{if(s.lot){delete s.lot.poly;changed();$('polyMsg').textContent='Back to a rectangular lot.'}};
$('lsImport').onclick=()=>{const t=$('lsImportText').value.trim();if(t)say('bot',importLayoutJSON(t))};
// ---------- validation of saved state ----------
const _vx=validateExtras;validateExtras=function(v){_vx(v);
 if(v.layout!==undefined){const L=v.layout,okR=q=>Array.isArray(q)&&q.length===4&&q.every(n=>Number.isFinite(n)&&Math.abs(n)<=1000);if(!L||typeof L!=='object'||!(L.W>0&&L.D>0)||!Array.isArray(L.floors)||!L.floors.length||L.floors.length>6||!L.floors.every(f=>f&&typeof f.name==='string'&&Array.isArray(f.rooms)&&f.rooms.length<=120&&f.rooms.every(r=>r&&typeof r.n==='string'&&Array.isArray(r.rects)&&r.rects.length<=40&&r.rects.every(okR))))delete v.layout}
 if(v.lot?.poly!==undefined&&!(Array.isArray(v.lot.poly)&&v.lot.poly.length>=3&&v.lot.poly.length<=200&&v.lot.poly.every(p=>Array.isArray(p)&&p.length===2&&p.every(n=>Number.isFinite(n)&&n>=-1&&n<=100000))))delete v.lot.poly;
 if(v.customLayouts!==undefined&&(typeof v.customLayouts!=='object'||v.customLayouts===null||Object.keys(v.customLayouts).length>200))delete v.customLayouts};
// ---------- assistant: rules and Claude tools ----------
function layoutReply(text){const t=text.toLowerCase().trim();
 const shape=t.match(/front\D{0,12}(\d+(?:\.\d+)?)\D{1,20}(?:rear|back)\D{0,12}(\d+(?:\.\d+)?)\D{1,20}(?:depth|deep)\D{0,12}(\d+(?:\.\d+)?)/);if(shape)return setLotShape(trapezoid(+shape[1],+shape[2],+shape[3]),true);
 if(/best spot|best fit|find (?:a|the) spot|where (?:does|will) it fit|fit it on the lot|place it best/.test(t))return placeBest();
 if(/flip (?:the )?front|street is (?:at|on) the (?:back|rear|other)/.test(t)&&s.lot)return turnLot(false);
 if(!s.layout)return null;
 if(/\bmirror|flip the plan|reverse the plan/.test(t))return mirrorLayout();
 const fl=t.match(/\b(main|first|1st|ground|lower|second|2nd|upper|upstairs|third|3rd|top|downstairs)\b(?: floor| level| unit)?\b/);if(fl&&/floor|level|upstairs|downstairs|unit|show|go to|switch/.test(t)&&!/add|remove|wider|bigger/.test(t)){const w=fl[1];return setFloor(/second|2nd|upper|upstairs/.test(w)?1:/third|3rd/.test(w)?2:/top/.test(w)?s.layout.floors.length-1:0)}
 if(/simple generator|back to (?:the )?generator/.test(t))return exitLayout();
 const save=text.match(/save (?:this|the|my) (?:plan|layout|version)(?: as)?\s*(.*)$/i);if(save)return saveLayoutAsHome(save[1].trim()||'');
 const ren=text.match(/(?:rename|call) (?:the )?(.+?) (?:to|as) (.+)$/i)||text.match(/(?:make|turn) (?:the )?([a-z0-9 #]+?) (?:into )?(?:an? )?(office|den|study|flex room|flex|bedroom(?: \d)?|bonus room|gym|nursery|playroom|guest room)$/i);if(ren&&findRoom(ren[1]))return renameLayoutRoom(ren[1],ren[2]);
 const rs=t.match(/(?:make )?(?:the )?([a-z0-9 #]+?)\s+(\d+(?:\.\d+)?)\s*(?:ft|feet|foot|')\s*(wider|narrower|longer|deeper|shorter|bigger|larger|smaller)/);if(rs&&findRoom(rs[1])){const neg=/narrower|shorter|smaller/.test(rs[3]);return resizeLayoutRoom(rs[1],/longer|deeper|shorter/.test(rs[3])?'d':'w',neg?-rs[2]:+rs[2])}
 const rsq=t.match(/(?:make )?(?:the )?([a-z0-9 #]+?)\s+(bigger|larger|smaller)\s+by\s+(\d+)\s*(?:sq\.?\s?ft|sf|square)/);if(rsq&&findRoom(rsq[1]))return resizeLayoutRoom(rsq[1],'w',0,(/smaller/.test(rsq[2])?-1:1)*rsq[3]);
 const addTo=t.match(/\badd (?:a |an |another |one more )?([a-z0-9 \-\/]+?)\s+(?:to|in|into|off|from|for|inside)\s+(?:the )?([a-z0-9 #\-]+?)\s*$/);if(addTo&&findRoom(addTo[2]))return addLayoutRoom(addTo[1],addTo[2]);
 const addAt=t.match(/\badd (?:a |an |another )?([a-z0-9 \-\/]+?)\s+(?:on|at|to) the (rear|back|front|left|right)(?: side)?\b/);if(addAt)return addLayoutRoom(addAt[1],'',addAt[2]==='back'?'rear':addAt[2]);
 return null}
const _replyL=reply;reply=function(text){const r=layoutReply(text);return r!=null?r:_replyL(text)};
const _editRooms=editRooms;editRooms=function(add=[],remove=[]){if(!s.layout)return _editRooms(add,remove);const out=[];
 for(const n of remove){const r=removeLayoutRoom(String(n));out.push(r||'No room called '+n+'.')}
 for(const a of add){const n=typeof a==='string'?a:a.name;if(n)out.push(addLayoutRoom(String(n),typeof a==='object'&&a.host?String(a.host):undefined,typeof a==='object'&&a.side?String(a.side):undefined))}
 return out.join(' ')+' Rooms: '+roomReport()+'.'};
TOOLS.push(
 {name:'edit_layout',description:'Edit the digitized layout currently drawn (only when a saved home with a layout is rendered). action: add_room (name, optional host room to carve small rooms from, optional side rear|front|left|right for a bump-out), remove_room (name; its space merges into a neighbour), rename_room (name, to), resize_room (name, axis w|d, feet or sqft; moves the shared wall), mirror, set_floor (floor index 0..n-1), save_as_home (to = new name), exit (back to the simple generator). Returns the new room sizes.',inputSchema:{type:'object',properties:{action:{type:'string',enum:['add_room','remove_room','rename_room','resize_room','mirror','set_floor','save_as_home','exit']},name:{type:'string'},host:{type:'string'},side:{type:'string',enum:['rear','front','left','right']},to:{type:'string'},axis:{type:'string',enum:['w','d']},feet:{type:'number'},sqft:{type:'number'},floor:{type:'integer'}},required:['action']},execute(i){if(!s.layout&&i.action!=='exit')throw Error('no layout is drawn; render a saved home first');let r;switch(i.action){case 'add_room':r=addLayoutRoom(String(i.name||''),i.host,i.side);break;case 'remove_room':r=removeLayoutRoom(String(i.name||''));break;case 'rename_room':r=renameLayoutRoom(String(i.name||''),String(i.to||''));break;case 'resize_room':r=resizeLayoutRoom(String(i.name||''),i.axis==='d'?'d':'w',Number(i.feet)||0,Number(i.sqft)||0);break;case 'mirror':r=mirrorLayout();break;case 'set_floor':r=setFloor(Number(i.floor)||0);break;case 'save_as_home':r=saveLayoutAsHome(String(i.to||i.name||''));break;default:r=exitLayout()}if(!r)throw Error('no room matches '+i.name);return r+' Rooms now: '+roomReport()}},
 {name:'set_lot_shape',description:'Give the lot an irregular outline. Either points (corners in feet, x from the left lot line, y back from the front line, in order around the lot) or a trapezoid from front_width, rear_width and depth. Keeps the current setbacks, applies them per lot line, then places the house where it fits. Use use_parcel=true to take the LOJIC parcel outline already pulled.',inputSchema:{type:'object',properties:{points:{type:'array',items:{type:'array',items:{type:'number'}}},front_width:{type:'number'},rear_width:{type:'number'},depth:{type:'number'},use_parcel:{type:'boolean'}}},execute(i){if(i.use_parcel){if(!s.lotMeta.poly)throw Error('no parcel outline loaded; run lookup_address first');return setLotShape(s.lotMeta.poly,false)}if(Array.isArray(i.points))return setLotShape(i.points.map(p=>[Number(p[0]),Number(p[1])]));if(i.front_width&&i.rear_width&&i.depth)return setLotShape(trapezoid(+i.front_width,+i.rear_width,+i.depth));throw Error('give points or front_width, rear_width and depth')}},
 {name:'find_best_spot',description:'Move the house to the position closest to the front setback where the whole footprint (including L-shapes) sits inside the buildable area of the lot, centred side to side. Returns the position or why it does not fit.',execute(){return placeBest()}});
function engineNote(){if(!s.layout)return 'Drawing engine: simple generator (one story, rectangular footprint 8-200 ft, 1-20 rooms in one or two rows with a 4 ft hall). Saved homes with digitized layouts render their real room layout instead.';const L=s.layout;return 'Drawing engine: digitized layout of '+L.id+' ('+(getLayoutRaw(L.id)?.src||'edited')+'), '+L.floors.length+' floor(s): '+L.floors.map((f,i)=>f.name+(i===(L.floor||0)?' [shown]':'')).join(', ')+'; '+(L.units>1?L.units+' units':'single family')+'. Use edit_layout to add, remove, rename or resize rooms; resize_footprint scales the whole layout proportionally.'+(s.lot?.poly?' Lot is irregular ('+s.lot.poly.length+' corners); fit checks use per-line setbacks.':'')}

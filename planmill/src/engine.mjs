import {ranch} from './ranch.mjs';
import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {SVGRenderer} from 'three/addons/renderers/SVGRenderer.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

const V=(...v)=>new T.Vector3(...v);
const trim='#fff5df',roofTrim='#343a39',wood='#ad6840',glass='#52707a';
const schemes={
  Graphite:['#737577','#45474b','#ffbe16'],
  Linen:['#ede4cc','#414e51','#905132'],
  Sage:['#879e8a','#404a49','#a45e34'],
  Slate:['#425967','#282f36','#b77843'],
  Clay:['#b76749','#484442','#18463f'],
  Cedar:['#bd8559','#384443','#2e494b']
};
// Partition the union of room rectangles into roof sections without bridging open courtyards.
function roofPartsRows(cells){
 const x=[...new Set(cells.flatMap(c=>[c.x,c.x+c.w].map(a=>+a.toFixed(3))))].sort((a,b)=>a-b);
 const y=[...new Set(cells.flatMap(c=>[c.y,c.y+c.h].map(a=>+a.toFixed(3))))].sort((a,b)=>a-b);
 const filled=y.slice(1).map((Y,j)=>x.slice(1).map((X,i)=>cells.some(c=>c.x<(x[i]+X)/2&&(x[i]+X)/2<c.x+c.w&&c.y<(Y+y[j])/2&&(Y+y[j])/2<c.y+c.h)));
 const list=[];
 for(let j=0;j<filled.length;j++)for(let i=0;i<x.length-1;i++){
   if(!filled[j][i])continue;
   let hi=x.length-1,area=0,a=i+1,b=j+1;
   for(let k=j;k<filled.length&&filled[k][i];k++){
     let m=i;while(m<hi&&filled[k][m])m++;hi=m;
     const size=(x[m]-x[i])*(y[k+1]-y[j]);if(size>area){area=size;a=m;b=k+1}
   }
   for(let k=j;k<b;k++)filled[k].fill(false,i,a);
   list.push([x[i],y[j],x[a]-x[i],y[b]-y[j]])
 }
 return list
}
// Rows-first and columns-first partitions; keep the one whose smallest section is largest (no thin slivers).
// Strips: neighbouring columns with the same covered spans merge into one section (a wing becomes its own gable).
function stripParts(cells){
 const xs=[...new Set(cells.flatMap(c=>[c.x,c.x+c.w]).map(a=>+a.toFixed(3)))].sort((a,b)=>a-b);
 const ys=[...new Set(cells.flatMap(c=>[c.y,c.y+c.h]).map(a=>+a.toFixed(3)))].sort((a,b)=>a-b);
 const spans=i=>{const m=(xs[i]+xs[i+1])/2,out=[];let s=null;
   for(let j=0;j<ys.length-1;j++){const on=cells.some(c=>m>c.x&&m<c.x+c.w&&(ys[j]+ys[j+1])/2>c.y&&(ys[j]+ys[j+1])/2<c.y+c.h);
     if(on&&s===null)s=ys[j];if(!on&&s!==null){out.push([s,ys[j]]);s=null}}
   if(s!==null)out.push([s,ys[ys.length-1]]);return out};
 const list=[];let start=0,prev=null;
 for(let i=0;i<=xs.length-1;i++){
   const cur=i<xs.length-1?JSON.stringify(spans(i)):null;
   if(i&&cur!==prev){for(const [a,b] of JSON.parse(prev))list.push([xs[start],a,xs[i]-xs[start],b-a]);start=i}
   prev=cur;if(i===0)start=0
 }
 return list
}
function roofParts(cells){
 const T2=l=>l.map(([x,y,w,h])=>[y,x,h,w]),flip=cells.map(c=>({x:c.y,y:c.x,w:c.h,h:c.w}));
 const options=[roofPartsRows(cells),T2(roofPartsRows(flip)),stripParts(cells),T2(stripParts(flip))].filter(l=>l.length);
 const score=l=>Math.min(...l.map(([,,w,h])=>Math.min(w,h)*w*h))/Math.sqrt(l.length);
 if(!options.length)return [];
 return options.reduce((a,b)=>score(b)>score(a)*1.05?b:a)
}
const inside=(cells,x,y)=>cells.some(c=>x>c.x&&x<c.x+c.w&&y>c.y&&y<c.y+c.h);
// Parts of rectangles not covered by another set of rectangles (grid split on all edges).
function exposed(cells,cover){
 const xs=[...new Set(cells.flatMap(c=>[c.x,c.x+c.w]).concat(cover.flatMap(c=>[c.x,c.x+c.w])).map(a=>+a.toFixed(3)))].sort((a,b)=>a-b);
 const ys=[...new Set(cells.flatMap(c=>[c.y,c.y+c.h]).concat(cover.flatMap(c=>[c.y,c.y+c.h])).map(a=>+a.toFixed(3)))].sort((a,b)=>a-b);
 const out=[];
 for(let j=0;j<ys.length-1;j++)for(let i=0;i<xs.length-1;i++){
   const mx=(xs[i]+xs[i+1])/2,my=(ys[j]+ys[j+1])/2;
   if(inside(cells,mx,my)&&!inside(cover,mx,my))out.push({x:xs[i],y:ys[j],w:xs[i+1]-xs[i],h:ys[j+1]-ys[j]})
 }
 return out
}
const isOpenDeck=c=>c.porch&&/deck|patio|terrace/i.test(c.name||'');
export function mount(host){
 let renderer,soft=false;
 try{renderer=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true,powerPreference:'high-performance'});
   renderer.setPixelRatio(Math.min(2,devicePixelRatio));renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
 }catch{soft=true;renderer=new SVGRenderer();renderer.setPrecision(2)}
 const el=renderer.domElement;el.setAttribute('aria-label','Interactive architectural study');host.replaceChildren(el);
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(39,1,.15,8000);
 const orbit=new OrbitControls(cam,el);orbit.maxPolarAngle=Math.PI*.494;orbit.minDistance=3;orbit.maxDistance=6000;orbit.zoomSpeed=.82;
 const sun=new T.DirectionalLight(0xffecd1,2.15),sky=new T.HemisphereLight(0xfffaff,0xe3d6bd,1.72);
 sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.00035;sun.shadow.normalBias=.034;scene.fog=new T.FogExp2(0xf3f2e8,.0035);
 Object.assign(sun.shadow.camera,{left:-70,right:70,top:70,bottom:-70,near:1,far:400});
 scene.add(sun,sun.target,sky);
 const root=new T.Group();scene.add(root);
 let input,opts,building,custom,boxGroups,materials,last,closed=false,raf=0,revision=0;let planRidges=0;
 function draw(){if(closed||raf)return;raf=requestAnimationFrame(()=>{raf=0;if(!closed)renderer.render(scene,cam)})}
 function resize(){
   const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;
   cam.aspect=w/h;cam.updateProjectionMatrix();renderer.setSize(w,h);if(input&&last&&!custom)pose(last);draw()
 }
 const ro=new ResizeObserver(resize);ro.observe(host);resize();orbit.addEventListener('change',draw);
 function dispose(group){
   group.traverse(m=>{m.geometry?.dispose();if(m.material)for(const mat of [m.material].flat()){for(const v of Object.values(mat))if(v?.isTexture)v.dispose();mat.dispose()}});
   group.clear()
 }
 function mat(c){if(!materials.has(c))materials.set(c,new T.MeshLambertMaterial({color:c,side:T.DoubleSide}));return materials.get(c)}
 function mesh(g,c,parent=root){
   const o=new T.Mesh(g,mat(c));o.receiveShadow=true;o.castShadow=true;parent.add(o);return o
 }
 function box(x,y,z,w,h,d,c,angle=0,parent=building){
   if(Math.min(w,h,d)<.001)return;
   const geo=new T.BoxGeometry(w,h,d);if(angle)geo.rotateZ(angle);geo.translate(x,y,z);
   if(!boxGroups.has(parent))boxGroups.set(parent,new Map());
   const group=boxGroups.get(parent);if(!group.has(c))group.set(c,[]);group.get(c).push(geo)
 }
 function finish(){
   for(const [parent,groups] of boxGroups)for(const [c,parts] of groups){
     mesh(mergeGeometries(parts),c,parent);parts.forEach(g=>g.dispose())
   }
   boxGroups.clear()
 }
 function face(points,c,parent=root){
   const shape=new T.Shape(points.map(([x,y])=>new T.Vector2(x,y)));
   const g=new T.ShapeGeometry(shape);g.rotateX(-Math.PI/2);
   const m=mesh(g,c,parent);m.castShadow=false;return m
 }
 function terrain(){
   const {lot:l,outline,runs,yard,colors,heights}=input;
   if(!l){box(input.w/2,-.21,-input.d/2,input.w+18,.35,input.d+18,'#dcdcc9',0,root);return}
   const ground=new T.Group();root.add(ground);
   const grade=(yard.rise||0)/l.d;
   ground.rotation.x=Math.atan(grade);ground.scale.z=Math.hypot(1,grade);
   const base=face(outline,opts.mask?'#c7c8a4':'#aaba8b',ground);
   const line=new T.LineLoop(new T.BufferGeometry().setFromPoints(outline.map(([x,y])=>V(x,.08,-y))),new T.LineBasicMaterial({color:0x374e44}));
   ground.add(line);
   if(opts.mask)for(const [x,y,w,h] of runs)box(x+w/2,.022,-y-h/2,w,.025,h,'#8dad83',0,ground);
   for(const item of yard.items||[]){
     const {x,y,w,d,kind}=item,c=colors[kind]||'#c2b799',h=heights[kind]||.13;
     if(kind==='Tree'||kind==='Bush')tree(x+w/2,-y-d/2,kind==='Tree'?Math.max(3,w*.55):w*.44,(y+d/2)*grade);
     else box(x+w/2,h/2+.06,-y-d/2,w,h,d,c,0,ground)
   }
   if(!opts.context)return;
   // Illustrative surroundings are outside the measured site.
   box(l.w/2,-.35,-l.d/2,l.w+400,.22,l.d+340,'#cdd4b4',0,ground);
   if(frontEdge()){
    const e=frontEdge(),[x,y]=e.a,[X,Y]=e.b,street=new T.Group();
    ground.add(street);street.position.set((x+X)/2,0,-(y+Y)/2);street.rotation.y=Math.atan2(Y-y,X-x)+(X<x?Math.PI:0);
    box(0,-.12,18,l.w+340,.11,24,'#8b8f8c',0,street);
    box(0,-.04,3.4,l.w+340,.06,4.5,'#d7d3c4',0,street);
    for(let i=-10;i<=10;i++)box(i*6,-.005,3.4,.045,.025,4.5,'#9c9b8d',0,street)
   }
   for(let i=0;i<(soft?3:9);i++)for(const sign of [-1,1]){
     const dep=12+i*(l.d+60)/9;
     tree((sign<0?-16:l.w+16)+Math.sin(i*4+sign)*5,-dep,5+(i*7%4),dep*grade)
   }
 }
 function frontEdge(){return input.edges?.filter(e=>e.side==='front').sort((a,b)=>b.len-a.len)[0]}
 function tree(x,z,r,h){
   box(x,h+r*.7,z,r*.16,r*1.6,r*.16,'#72563c',0,root);
   for(let j=0;j<(soft?1:4);j++){
     const g=new T.DodecahedronGeometry(r*(j?.64:.92),0),c=['#618456','#8caa68','#73945a','#90a967'][j];
     const o=mesh(g,c);o.position.set(x+(j?Math.sin(j*2)*r*.5:0),h+r*(1.7+j*.19),z+(j?Math.cos(j*2)*r*.5:0));o.rotation.y=j*1.21
   }
 }
 // Local frame whose x axis is the slope direction. Turned a quarter for slopes that run front to back.
 function frame(q,slopeAlongX){
   if(slopeAlongX)return {p:building,X:q[0],Z:q[1],W:q[2],D:q[3]};
   const g=new T.Group();g.rotation.y=Math.PI/2;g.position.set(q[0],0,q[1]+q[3]);building.add(g);
   return {p:g,X:0,Z:0,W:q[3],D:q[2]}
 }
 // Single-slope roof for porches and one-story parts, high edge against the taller wall (side x0, x1, z0 or z1).
 function shed(q,height,hi,maxRise=3.2){
   const [,roof]=schemes[opts.style],f=frame(q,hi==='x0'||hi==='x1'),highAt0=hi==='x0'||hi==='z1';
   const {p,X,Z,W,D}=f,rise=Math.max(.6,Math.min(W*.3,maxRise)),angle=Math.atan2(rise,W),len=Math.hypot(W,rise)+.9;
   box(X+W/2+(highAt0?.45:-.45),height+rise/2+.12,Z+D/2,len,.3,D+.9,roof,highAt0?-angle:angle,p);
   box(highAt0?X+W+.42:X-.42,height-.06,Z+D/2,.22,.42,D+.9,trim,0,p)
 }
 // Ridge direction read from the traced plan: attic/knee-wall strips under the eaves along both front and back
 // mean the ridge runs side to side ('x'); along both sides it runs front to back ('z'). Otherwise null.
 function ridgeFromPlan(q,cells){
   const [qx,qz,qw,qd]=q,e=.6,A=cells.filter(c=>(c.kind==='storage'||/attic|knee/i.test(c.name||''))&&c.x>=qx-e&&c.x+c.w<=qx+qw+e&&c.y>=qz-e&&c.y+c.h<=qz+qd+e);
   const fb=A.some(c=>Math.abs(c.y-qz)<e&&c.w>=qw*.6)&&A.some(c=>Math.abs(c.y+c.h-qz-qd)<e&&c.w>=qw*.6);
   const lr=A.some(c=>Math.abs(c.x-qx)<e&&c.h>=qd*.6)&&A.some(c=>Math.abs(c.x+c.w-qx-qw)<e&&c.h>=qd*.6);
   return fb&&!lr?'x':lr&&!fb?'z':null
 }
 function roofSection(q,height,porch=false,ridge=null){
   const side=ridge==='x'?true:ridge==='z'?false:!porch&&q[2]>q[3]*1.2,f=frame(q,!side),P=f.p,x=f.X,z=f.Z,w=f.W,d=f.D;
   const [wall,roof]=schemes[opts.style],a=x+w/2,b=z+d/2;
   const flat=opts.roof==='Flat'||w<3||d<3;
   if(flat){box(a,height+.15,b,w+.65,.38,d+.65,roof,0,P);return}
   const rise=Math.min(w*(porch?.17:opts.roof==='Steep'?.39:.265),12),theta=Math.atan2(rise,w*.5);
   for(const k of [-1,1]){
     const faceZ=b+k*d/2;
     const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([x,height,faceZ,x+w,height,faceZ,a,height+rise,faceZ],3));g.computeVertexNormals();mesh(g,porch?trim:wall,P);
     box(a,height,faceZ,w,.28,.27,trim,0,P);
     if(!soft&&rise>3)for(let i=0;i<5;i++)box(a,height+rise*.39+i*.2,faceZ,1.9-i*.22,.105,.19,roofTrim,0,P)
   }
   for(const sign of [-1,1]){
     const mid=a+sign*w*.25,len=Math.hypot(w*.5,rise)+1.42;
     box(mid,height+rise*.5,b,len,.34,d+1.85,roof,-sign*theta,P);
     for(const k of [-1,1])box(mid,height+rise*.5-.14,b+k*(d/2+.95),len,.35,.16,trim,-sign*theta,P);
     if(!soft)for(let i=0;i<d+1;i+=2.1)box(mid,height+rise*.5+.19,z-.54+i,len,.06,.055,roofTrim,-sign*theta,P)
   }
   box(a,height+rise+.19,b,.42,.21,d+1.95,roofTrim,0,P)
 }
 function floor(g,index,showRoof){
   const guided=!!input.frame,base=index*10,high=guided?8.82:9.65,cut=opts.cut>=0,wallH=cut&&opts.cut===index?3.6:high,[paint,,accent]=schemes[opts.style];
   const cells=g.cells.map(c=>g.flip?{...c,x:c.y,y:c.x,w:c.h,h:c.w}:c);
   for(const [i,c] of cells.entries()){
     const x=c.x+c.w/2,z=c.y+c.h/2;
     if(guided&&c.porch&&c.room===15){
       const [X,Z]=input.frame.porch;
       box(X,-.82,Z,c.w,1.65,c.h,'#c8c1b4');continue
     }
     box(x,base-.18,z,c.w,.38,c.h,c.porch?'#af8867':g.palette?.[i]||(['bath','garage'].includes(c.role)?'#b4c2be':c.hall?'#c6ae93':'#e5cda7'));
     if(!index)box(x,base-.93,z,c.w-.04,(guided?1.5:1.1)+Math.abs(input.yard.rise||0),c.h-.04,guided?'#c4beb2':'#978b79');
     if(!guided&&c.porch&&!isOpenDeck(c)&&!index&&z>input.d*.75){
       for(let n=0;n<2;n++)box(x,-.24-n*.43,z+c.h/2+.5+n,Math.min(c.w,5.5),.46,1.12,'#bca489')
     }
     if(!guided&&c.porch&&!cut&&!isOpenDeck(c)){
       for(const sign of [-1,1]){
         const px=x+sign*Math.max(0,c.w/2-.39),pz=z+(z>=input.d/2?1:-1)*(c.h/2-.37);
         box(px,4+base,pz,.41,8,.41,trim);box(px,1+base,pz,.84,2,.84,'#b2a695')
       }
       const house=cells.filter(o=>!o.porch),q=[c.x,c.y,c.w,c.h],m=.4;
       const hi=inside(house,c.x+c.w/2,c.y-m)?'z0':inside(house,c.x+c.w/2,c.y+c.h+m)?'z1':inside(house,c.x-m,c.y+c.h/2)?'x0':inside(house,c.x+c.w+m,c.y+c.h/2)?'x1':null;
       box(x,base+7.95,z,c.w+.5,.5,c.h+.4,trim);
       if(hi)shed(q,base+8.2,hi,input.floors.length>index+1?2.8:Math.max(.6,high-8.45));else roofSection(q,base+8.6,true)
     }
   }
   const openings=[...g.windows.map((v,i)=>[...v,g.short?.includes(i)?'short':'window']),...g.doors.map(([x,z,u,v])=>[x,z,x+u*3,z+v*3,'door']),...(g.garageDoors||[]).map(v=>[...v,'garage'])];
   g.segments.forEach(([x,z,X,Z],i)=>{
     const horizontal=Math.abs(z-Z)<.01,lo=Math.min(horizontal?x:z,horizontal?X:Z),hi=Math.max(horizontal?x:z,horizontal?X:Z),axis=horizontal?z:x;
     const ext=g.types?g.types[i]==='ext':i<4;
     const span=(u,len,y,h,depth,c)=>{
       if(h<=0||y>=wallH)return;
       h=Math.min(h,wallH-y);
       const along=horizontal!==!!g.flip;
       box(along?u:axis,base+y+h/2,along?axis:u,along?len:depth,h,along?depth:len,c)
     };
     function panel(start,end,y=0,h=wallH){
       const center=(start+end)/2,width=end-start;
       if(width<.001)return;
       span(center,width,y,h,ext?.36:.23,ext?paint:'#f5efdb');
       if(ext&&!soft&&!cut)for(let level=Math.ceil((y+.08)/.5)*.5;level<y+h;level+=.5)span(center,width,level,.044,.398,new T.Color(paint).multiplyScalar(.59).getStyle())
     }
     const holes=openings.filter(([a,b,A,B])=>horizontal?Math.abs(z-b)<.04&&Math.abs(b-B)<.01:Math.abs(x-a)<.04&&Math.abs(a-A)<.01)
       .map(([a,b,A,B,type])=>[horizontal?a:b,horizontal?A:B,type]).filter(([a,b])=>a>=lo-.05&&b<=hi+.05).sort((a,b)=>a[0]-b[0]);
     let cur=lo;
     for(const [a,b,type] of holes){
       if(a<cur-.05)continue;
       const mid=(a+b)/2,w=b-a,sill=type==='short'?3.56:type==='window'?(guided?1.48:2.7):0,top=type==='garage'?8:guided?6.94:7.25;
       panel(cur,a);panel(a,b,0,sill);panel(a,b,top,wallH-top);cur=b;
       if(!ext)continue;
       span(mid,w,sill,top-sill,.21,sill?glass:type==='garage'?wood:accent);
       for(const q of [a,b])span(q,guided?.29:.21,sill-.1,top-sill+.2,.6,trim);
       for(const q of [sill,top])span(mid,w+.46,q-.09,.22,.63,trim);
       if(guided){
         span(mid,w+.74,top+.15,.2,.69,trim);
         if(sill){
           span(mid,w+.64,sill-.22,.15,.69,trim);
           for(const i of [1,2])span(a+i*w/3,.06,sill,top-sill,.34,trim);
           for(const i of [1,2,3])span(mid,w,sill+i*(top-sill)/4,i===2?.14:.064,.35,trim)
         }else{
           for(const i of [-1,1])for(const [y,h] of [[1.75,1.96],[4.18,2.13],[5.96,.91]]){
             span(mid+i*.65,.99,y-h/2,h,.26,'#a57732');span(mid+i*.65,.85,y-h/2+.08,h-.16,.29,accent)
           }
           span(a+.23,.18,3,.2,.44,'#302e27')
         }
       }else if(sill){
         span(mid,.095,sill,top-sill,.34,trim);
         for(const q of [4.2,5.6])span(mid,w,q,.08,.35,trim)
       }else if(type==='garage'){for(let q=1;q<8;q++)span(mid,w,q,.06,.26,roofTrim)}
       else{span(mid,w*.67,4,2.55,.28,glass);span(mid, .09,4,2.55,.36,trim);span(mid,w*.67,5.25,.09,.38,trim);span(b-.42,.17,3,.17,.45,'#e3b965')}
     }
     panel(cur,hi);
     if(ext){for(const q of [lo,hi])span(q,.38,0,wallH,.47,trim);span((lo+hi)/2,hi-lo,wallH-.37,.37,.5,trim)}
   });
   if(showRoof&&guided)ranch({building,frame:input.frame,mesh,box,scheme:schemes[opts.style],soft});
   else if(showRoof)for(const q of roofParts(cells.filter(c=>!c.porch))){const r=ridgeFromPlan(q,cells);if(r)planRidges++;roofSection(q,base+high,false,r)}
   if(!showRoof&&!cut){
     const upper=input.floors[index+1],above=(upper?upper.cells.map(c=>upper.flip?{...c,x:c.y,y:c.x,w:c.h,h:c.w}:c):[]).filter(c=>!c.porch);
     const own=cells.filter(c=>!c.porch),low=exposed(own,above);
     for(const c of exposed(own,low))box(c.x+c.w/2,base+high+.06,c.y+c.h/2,c.w,.3,c.h,paint);
     for(const q of roofParts(low)){
       const [qx,qz,qw,qd]=q,m=.4,short=Math.min(qw,qd)<9;
       const hi=inside(above,qx+qw/2,qz-m)?'z0':inside(above,qx+qw/2,qz+qd+m)?'z1':inside(above,qx-m,qz+qd/2)?'x0':inside(above,qx+qw+m,qz+qd/2)?'x1':null;
       if(short&&hi)shed(q,base+high,hi,3.6);else roofSection(q,base+high)
     }
   }
   for(const item of g.furn||[]){const [x,z,w,d,h,color]=item;box(x,base+h/2,z,w,h,d,color)}
 }
 function pose(kind){
   last=kind;scene.fog.density=kind==='Lot'||!input.floors.length?0:.0027;const {w,d,lot:l,floors}=input,site=!!l&&(kind==='Lot'||!floors.length);
   const size=site?Math.max(l.w,l.d):Math.max(w,d),height=floors.length*10;
   const target=site?V(l.w/2,(input.yard.rise||0)/2,-l.d/2):V((l?.x||0)+w/2,building.position.y+height*.43,-(l?.y||0)-d/2);
   let vec=site?V(.44,1.4,.55):kind==='Street'?V(.04,.05,1):kind==='Rear'?V(-.37,.26,-1):kind==='Overhead'?V(0,1,.0001):V(.56,.37,1);
   if(input.frame&&!site&&kind!=='Overhead'){
     target.y=building.position.y+6.65;
     if(kind==='Perspective')vec=V(.53,.057,1);
     vec.applyAxisAngle(V(0,1,0),-input.frame.turn*Math.PI/2);
   }
   const aspect=Math.max(.33,cam.aspect),dist=site?Math.max(l.w/aspect*1.65,l.d*.7/aspect,l.d*1.55):kind==='Overhead'?Math.max(w/aspect,d)*1.58:Math.max((w+(kind==='Street'?0:d*.48))/aspect*1.46+d*.44, height*2.7+d*.56,size*1.12);
   const margin=site?1.17:kind==='Overhead'?1.32:kind==='Street'?1.25:1.17;cam.position.copy(target).addScaledVector(vec.normalize(),dist*margin*(input.frame&&kind==='Perspective'&&aspect>1.1?.87:1));orbit.target.copy(target);orbit.update();draw()
 }
 function set(data,settings,keep=false){
   const prior=input;revision++;input=data;opts=settings;planRidges=0;dispose(root);custom=null;boxGroups=new Map();materials=new Map();
   terrain();building=new T.Group();root.add(building);
   const {lot:l,w,d,floors}=data;
   const rise=l?(data.yard.rise||0)/l.d:0;
   building.position.set(l?.x||0,(data.frame?1.64:1.15)+(l?Math.max(l.y*rise,(l.y+d)*rise):0),-(l?.y||0)-d);
   floors.forEach((g,i)=>{if(opts.cut<0||i<=opts.cut)floor(g,i,opts.cut<0&&i===floors.length-1)});
   if(opts.mask&&l)for(const [x,y,W,D] of data.conflicts){
     const pts=[[x,y],[x+W,y],[x+W,y+D],[x,y+D]].map(([a,b])=>V(a,1.42,-b));
     const lines=new T.LineLoop(new T.BufferGeometry().setFromPoints(pts),new T.LineBasicMaterial({color:0xb83418,depthTest:false}));
     lines.renderOrder=20;root.add(lines)
   }
   if(l&&data.envelope){
     const [x,y,W,D]=data.envelope;
     const pts=[[x,y],[x+W,y],[x+W,y+D],[x,y+D]].map(([a,b])=>V(a,building.position.y+.05,-b));
     const loop=new T.LineLoop(new T.BufferGeometry().setFromPoints(pts),new T.LineDashedMaterial({color:data.eavePass?0x104950:0xce4b14,dashSize:.8,gapSize:.5,depthTest:false}));
     loop.computeLineDistances();loop.renderOrder=21;root.add(loop)
   }
   finish();sun.target.position.set((l?.x||0)+w/2,0,-(l?.y||0)-d/2);
   sun.position.copy(sun.target.position).add(V(-65,99,58));if(!keep)pose(settings.view);
   else if(prior&&settings.view!=='Lot'&&(prior.w!==w||prior.d!==d||prior.floors.length!==floors.length)){
     const relative=cam.position.clone().sub(orbit.target).normalize();
     pose(settings.view);const dist=cam.position.distanceTo(orbit.target);cam.position.copy(orbit.target).addScaledVector(relative,dist);orbit.update()
   }
   draw()
 }
 async function model(url){
   const id=++revision,manager=new T.LoadingManager();
   manager.setURLModifier(path=>{if(path.startsWith('blob:')||path.startsWith('data:'))return path;throw Error('Use a self-contained GLB.')});
   const bytes=await (await fetch(url)).arrayBuffer();
   const {scene:obj}=await new GLTFLoader(manager).parseAsync(bytes,'');
   if(id!==revision||closed){dispose(obj);return}
   const bounds=new T.Box3().setFromObject(obj),size=bounds.getSize(V()),center=bounds.getCenter(V());
   if(!size.length())throw Error('No mesh in file.');
   // Standalone reference, in native proportions. It does not participate in fit or takeoffs.
   root.visible=false;custom=obj;scene.add(obj);cam.far=Math.max(8000,size.length()*20);cam.updateProjectionMatrix();
   orbit.target.copy(center);cam.position.copy(center).addScaledVector(V(.7,.5,1.35),size.length()/Math.min(1,cam.aspect));orbit.update();draw()
 }
 function destroy(){closed=true;revision++;cancelAnimationFrame(raf);ro.disconnect();orbit.dispose();dispose(scene);sun.shadow.dispose();renderer.dispose?.();renderer.forceContextLoss?.();el.remove()}
 // Render flat elevations with the lot and trees hidden. Restore the same orbit.
 function elevation(side){
   const {w,d,turn,frame}=input;
   const dir=V(...({Front:[0,0,1],Rear:[0,0,-1],Left:[-1,0,0],Right:[1,0,0]})[side])
     .applyAxisAngle(V(0,1,0),-turn*Math.PI/2);
   const center=building.position.clone().add(V(w/2,frame?7:input.floors.length*5+2,d/2));
   const bounds=new T.Box3().setFromObject(building),sz=bounds.getSize(V());
   const height=Math.max(frame?22:sz.y*1.28,(Math.abs(dir.x)>.5?sz.z:sz.x)*.61);
   if(!frame)bounds.getCenter(center);
   const camera=new T.OrthographicCamera(-height,height,height/2,-height/2,.1,8000);
   camera.position.copy(center).addScaledVector(dir,3500);camera.lookAt(center);
   const fog=scene.fog,bg=scene.background,size=renderer.getSize(new T.Vector2());
   const hidden=root.children.filter(x=>x!==building&&x.visible);
   try{
     hidden.forEach(x=>x.visible=false);scene.fog=null;scene.background=new T.Color(0xffffff);
     renderer.setSize(1200,600);renderer.render(scene,camera);
     const src=soft?'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(el)):el.toDataURL();
     return {src,unit:600/height}
   }finally{
     scene.fog=fog;scene.background=bg;hidden.forEach(x=>x.visible=true);
     renderer.setSize(size.width,size.height);renderer.render(scene,cam)
   }
 }
 return {set,pose,model,soft,destroy,elevation,planRidges:()=>planRidges,zoom(k){cam.position.sub(orbit.target).multiplyScalar(k).add(orbit.target);orbit.update();draw()},
   orbit(k){const off=cam.position.clone().sub(orbit.target).applyAxisAngle(V(0,1,0),k);cam.position.copy(orbit.target).add(off);orbit.update();draw()},
   capture(){renderer.render(scene,cam);return soft?new XMLSerializer().serializeToString(el):el.toDataURL('image/png')},
   back(){if(custom){scene.remove(custom);dispose(custom);custom=null}root.visible=true;pose(last)}}
}

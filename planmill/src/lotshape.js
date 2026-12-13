// Irregular lots: a lot can carry a polygon (s.lot.poly, feet, x from the left line, y back from the front line).
// Setbacks apply per edge: edges facing the street use the front setback, edges facing back use the rear,
// the rest use the left or right side setback. The buildable area is a 0.5 ft grid of points that sit inside the
// lot and at least the setback away from every lot line. Fit checks and auto-placement run on that grid.
const MASK_RES=.5;let maskCache=null;
function lotPoly(l){return l.poly&&l.poly.length>=3?l.poly:[[0,0],[l.w,0],[l.w,l.d],[0,l.d]]}
function polyArea(p){let a=0;for(let i=0;i<p.length;i++){const [x,y]=p[i],[X,Y]=p[(i+1)%p.length];a+=x*Y-X*y}return a/2}
function inPoly(x,y,p){let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const [xi,yi]=p[i],[xj,yj]=p[j];if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)c=!c}return c}
function segDist(x,y,a,b){const dx=b[0]-a[0],dy=b[1]-a[1],L=dx*dx+dy*dy;let t=L?((x-a[0])*dx+(y-a[1])*dy)/L:0;t=Math.max(0,Math.min(1,t));return Math.hypot(x-a[0]-t*dx,y-a[1]-t*dy)}
// Classify each lot line by where its outward normal points: street (front), back (rear) or a side.
function lotEdges(l){const p=lotPoly(l),ccw=polyArea(p)>0;return p.map((a,i)=>{const b=p[(i+1)%p.length],dx=b[0]-a[0],dy=b[1]-a[1],n=Math.hypot(dx,dy)||1;let nx=(ccw?dy:-dy)/n,ny=(ccw?-dx:dx)/n;const side=ny< -.6?'front':ny>.6?'rear':nx<0?'left':'right';return {a,b,side,sb:l[side]||0,len:n}})}
function lotMask(l){
 const key=JSON.stringify([l.w,l.d,l.front,l.rear,l.left,l.right,l.poly||0]);if(maskCache?.key===key)return maskCache;
 const p=lotPoly(l),E=lotEdges(l),r=Math.max(MASK_RES,Math.sqrt(l.w*l.d/2000000)),nx=Math.max(1,Math.ceil(l.w/r)),ny=Math.max(1,Math.ceil(l.d/r)),m=new Uint8Array(nx*ny);
 for(let j=0;j<ny;j++){const y=(j+.5)*r;for(let i=0;i<nx;i++){const x=(i+.5)*r;if(!inPoly(x,y,p))continue;let ok=1;for(const e of E)if(segDist(x,y,e.a,e.b)<e.sb-1e-6){ok=0;break}m[j*nx+i]=ok}}
 // Summed-area table of blocked cells for O(1) rectangle checks.
 const S=new Int32Array((nx+1)*(ny+1));for(let j=0;j<ny;j++){let row=0;for(let i=0;i<nx;i++){row+=m[j*nx+i]?0:1;S[(j+1)*(nx+1)+i+1]=S[j*(nx+1)+i+1]+row}}
 // Largest free rectangles (Pareto front of width × depth) for quick "does a w × d box fit" answers.
 const h=new Int32Array(nx),front=new Map();
 for(let j=0;j<ny;j++){for(let i=0;i<nx;i++)h[i]=m[j*nx+i]?h[i]+1:0;const st=[];for(let i=0;i<=nx;i++){const hi=i<nx?h[i]:0;let start=i;while(st.length&&st[st.length-1][1]>=hi){const [si,sh]=st.pop();if(sh>0){const w=i-si;if((front.get(sh)||0)<w)front.set(sh,w)}start=si}if(hi>0)st.push([start,hi])}}
 const rects=[...front].map(([hh,ww])=>[ww*r,hh*r]).sort((a,b)=>b[0]*b[1]-a[0]*a[1]);
 let free=0;for(const v of m)free+=v;
 maskCache={key,r,nx,ny,m,S,rects,edges:E,free:free*r*r};return maskCache
}
// True when every grid point inside the rectangle is buildable (x, y, w, h in lot feet).
function rectFree(M,x,y,w,h){const r=M.r,i0=Math.ceil(x/r-.5-1e-6),i1=Math.floor((x+w)/r-.5+1e-6),j0=Math.ceil(y/r-.5-1e-6),j1=Math.floor((y+h)/r-.5+1e-6);
 if(i0<0||j0<0||i1>=M.nx||j1>=M.ny)return false;if(i1<i0||j1<j0)return true;const W=M.nx+1;return M.S[(j1+1)*W+i1+1]-M.S[j0*W+i1+1]-M.S[(j1+1)*W+i0]+M.S[j0*W+i0]===0}
function maskFits(M,w,d){return M.rects.some(([W,D])=>W>=w-1e-6&&D>=d-1e-6)}
// House pieces in lot coordinates relative to the house origin (l.x, l.y). The plan's front is its bottom edge.
function housePieces(){return piecesFor(s)}
function piecesFor(v){
 if(!v.layout)return {cond:[[0,0,v.w,v.d]],porch:[]};
 const cells=geometry({...v,layout:{...v.layout,floor:0}}).cells,cond=[],porch=[];
 for(const c of cells)(c.porch?porch:cond).push([c.x,v.d-c.y-c.h,c.w,c.h]);
 return {cond:cond.length?cond:[[0,0,v.w,v.d]],porch}
}
// Test the union of both possible porch locations without editing the measured
// floor layout, exported CAD coordinates, or takeoff runs.
function clearancePorches(v,porch){
 if(!ranchPlan(v,true))return porch;
 const [x,z,w,h]=layoutXf(v).rect([6,47,15.5,6]);
 const [px,pz]=layoutXf(v).rect([6,47,15,6]);
 return porch.map(p=>Math.abs(p[0]-px)<.01&&Math.abs(v.d-p[1]-p[3]-pz)<.01?[x,v.d-z-h,w,h]:p)
}
function placementOK(M,x0,y0,P){return P.cond.every(([x,y,w,h])=>rectFree(M,x0+x,y0+y,w,h))}
function bestPlacement(v=s){const l=v.lot;if(!l)return null;const M=lotMask(l),P=piecesFor(v),r=M.r;
 let minX=0,minY=0;for(const [x,y] of P.cond){minX=Math.min(minX,x);minY=Math.min(minY,y)}
 for(let y0=-minY;y0<=l.d;y0+=r){const ok=[];for(let x0=-minX;x0<=l.w;x0+=r)if(placementOK(M,x0,y0,P))ok.push(x0);if(ok.length)return [ok[Math.floor(ok.length/2)],y0]}
 return null}
function placeBest(){if(s.project?.locked)return 'Lot locked. Unlock in Plan on lot first.';const l=s.lot;if(!l)return 'No lot drawn yet.';const b=bestPlacement();if(!b)return 'This footprint does not fit anywhere inside the setbacks'+(l.poly?' of this lot shape':'')+'. Try Rotate house, a narrower plan, or a smaller footprint.';
 l.x=ft2(b[0]);l.y=ft2(b[1]);saveLotInputs();changed();return 'Placed the house as close to the front setback as it fits: '+ft2(l.x)+' ft from the left line, '+ft2(l.y)+' ft back from the front line.'+porchNote()}
function porchNote(){const l=s.lot;if(!l)return '';const P=housePieces();if(!P.porch.length)return '';const M=lotMask(l),out=clearancePorches(s,P.porch).filter(([x,y,w,h])=>!rectFree(M,l.x+x,l.y+y,w,h));return out.length?' '+out.length+' porch/deck area(s) sit inside a setback. Unenclosed porches may be allowed to encroach; confirm the LDC encroachment rule before relying on it.':''}
function houseFits(){const l=s.lot;if(!l)return null;return placementOK(lotMask(l),l.x,l.y,housePieces())}
// Parcel polygon from LOJIC rings (state plane feet): turned so the narrow side is the frontage, front at y = 0.
// fp: the address point in the same coordinates. LOJIC address points sit near the street, so the end nearer to it is the front.
function parcelPoly(rings,fp){
 const ring=rings.map(r=>r.slice(0,r.length>1&&r[0][0]===r[r.length-1][0]&&r[0][1]===r[r.length-1][1]?-1:undefined)).sort((a,b)=>Math.abs(polyArea(b))-Math.abs(polyArea(a)))[0];if(!ring||ring.length<3)return null;
 let best=null;for(let i=0;i<ring.length;i++){const a=ring[i],b=ring[(i+1)%ring.length],t=Math.atan2(b[1]-a[1],b[0]-a[0]),c=Math.cos(t),sn=Math.sin(t);let u0=1/0,u1=-1/0,v0=1/0,v1=-1/0;for(const [x,y] of ring){const u=x*c+y*sn,v=-x*sn+y*c;u0=Math.min(u0,u);u1=Math.max(u1,u);v0=Math.min(v0,v);v1=Math.max(v1,v)}const A=(u1-u0)*(v1-v0);if(!best||A<best.A)best={A,t,u0,u1,v0,v1}}
 const c=Math.cos(best.t),sn=Math.sin(best.t);let pts=ring.map(([x,y])=>[x*c+y*sn-best.u0,-x*sn+y*c-best.v0]);
 let f=fp?[fp[0]*c+fp[1]*sn-best.u0,-fp[0]*sn+fp[1]*c-best.v0]:null;
 if(best.u1-best.u0>best.v1-best.v0){const W=best.u1-best.u0;pts=pts.map(([u,v])=>[v,W-u]);if(f)f=[f[1],W-f[0]]}
 if(f){const W=Math.max(...pts.map(q=>q[0])),D=Math.max(...pts.map(q=>q[1]));if(f[1]>D/2)pts=pts.map(([x,y])=>[W-x,D-y])}
 return simplifyPoly(pts)}
function simplifyPoly(pts){let p=pts.map(([x,y])=>[Math.round(x*10)/10,Math.round(y*10)/10]);
 const mx=Math.min(...p.map(q=>q[0])),my=Math.min(...p.map(q=>q[1]));p=p.map(([x,y])=>[ft2(x-mx),ft2(y-my)]);
 for(let k=0;k<3;k++)p=p.filter((q,i)=>{const a=p[(i-1+p.length)%p.length],b=p[(i+1)%p.length];return Math.hypot(q[0]-a[0],q[1]-a[1])>.3&&Math.abs((q[0]-a[0])*(b[1]-a[1])-(q[1]-a[1])*(b[0]-a[0]))/(Math.hypot(b[0]-a[0],b[1]-a[1])||1)>.15});
 return p.length>=3&&p.length<=200?p:null}
function setLotShape(pts,keepSetbacks=true){const p=simplifyPoly(pts);if(!p)return 'That shape needs 3 to 200 corners that enclose an area.';if(Math.abs(polyArea(p))<200)return 'That shape encloses under 200 sq ft; check the numbers.';
 const w=ft2(Math.max(...p.map(q=>q[0]))),d=ft2(Math.max(...p.map(q=>q[1]))),pre=presetFor(s.lotMeta?.zoning,s.lotMeta?.form)||LDC.N['R-4'],o=s.lot&&keepSetbacks?s.lot:{front:pre[0],rear:pre[2],left:sidePair(pre)[0],right:sidePair(pre)[1]};
 s.lot={w,d,front:o.front,rear:o.rear,left:Math.min(o.left,w*.45),right:Math.min(o.right,Math.max(0,w-Math.min(o.left,w*.45)-2)),x:0,y:o.front,poly:p};
 const M=lotMask(s.lot);if(!M.free){changed();return 'The setbacks leave no buildable area on that shape.'}
 const b=bestPlacement();if(b){s.lot.x=ft2(b[0]);s.lot.y=ft2(b[1])}saveLotInputs();changed();
 return 'Lot shape set: '+p.length+' corners, '+fmt(Math.abs(polyArea(p)))+' sq ft, '+w+' ft wide × '+d+' ft deep overall. Buildable area '+fmt(M.free)+' sq ft; largest clear rectangle '+M.rects[0].map(ft2).join(' × ')+' ft. '+(b?'House placed '+ft2(s.lot.y)+' ft back from the front line.'+porchNote():'The current house does not fit inside the setbacks.')}
function trapezoid(front,rear,depth,shift=0){const off=shift||(front-rear)/2;return [[0,0],[front,0],[off+rear,depth],[off,depth]]}
function turnLot(quarter){const l=s.lot;if(!l)return 'No lot drawn yet.';const p=lotPoly(l);const t=quarter?p.map(([x,y])=>[y,l.w-x]):p.map(([x,y])=>[l.w-x,l.d-y]);return setLotShape(t)}

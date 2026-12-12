// Visual study only. Proportions registered to gallery elevations 02–05.
// This module is intentionally downstream of all project quantities and fit tests.
import * as T from 'three';
export function ranch({building,frame,mesh,box,scheme,soft}){
 const group=new T.Group();
 building.add(group);
 group.position.set(frame.origin[0],0,frame.origin[1]);
 group.rotation.y=-frame.turn*Math.PI/2;
 group.scale.set(frame.sx*(frame.mirror?-1:1),1,frame.sz);
 const [paint,roof]=scheme,white='#fff8eb',edge='#303439';
 const block=(x,y,z,w,h,d,c,angle=0)=>box(x,y,z,w,h,d,c,angle,group);
 function gable(cx,half,z0,z1,rise,porch=false){
   const base=9.18,mid=(z0+z1)/2,depth=z1-z0,slope=Math.atan2(rise,half),length=Math.hypot(half,rise);
   for(const sign of [-1,1]){
     const angle=-sign*slope,x=cx+sign*half/2;
     block(x,base+rise/2,mid,length+.04,.19,depth,roof,angle);
     block(cx+sign*(half-.08),base-.33,mid,.24,.52,depth,white);
     if(!soft)for(let i=.48;i<half;i+=.49)
       block(cx+sign*i,base+rise*(1-i/half)+.1,mid,.047,.022,depth,edge,angle);
   }
   block(cx,base+rise+.065,mid,.31,.14,depth,roof);
   for(const end of [-1,1]){
     if(porch&&end<0)continue;
     const f=mid+end*depth/2,z=f-end*.64;
     const g=new T.BufferGeometry();
     g.setAttribute('position',new T.Float32BufferAttribute([cx-half,base,z,cx+half,base,z,cx,base+rise,z],3));g.computeVertexNormals();
     mesh(g,paint,group);
     block(cx,base-.28,f,half*2,.52,.18,white);
     block(cx,base-.29,z,half*2,.61,.14,paint);
     if(!soft)for(let h=.15;h<rise-.1;h+=porch?.5:.81){
       const w=half*(1-h/rise);
       block(cx,base+h,z,2*w,.041,.075,edge);
       if(!porch)for(let u=-w+.47;u<w;u+=.64)
         block(cx+u,base+h+.36,z,.024,Math.min(.73,(w-Math.abs(u))*rise/half),.065,edge)
     }
     for(const sign of [-1,1]){
       const x=cx+sign*half/2,angle=-sign*slope;
       block(x,base+rise/2-.27,f,length,.53,.16,white,angle);
       block(x,base+rise/2-.66,f-end*.12,length-1.73,.19,.22,'#f4f1e9',angle);
       block(x,base+rise/2+.055,f+end*.04,length+.08,.1,.2,edge,angle)
     }
   }
 }
 gable(14,15,3.15,47.93,6.22);
 gable(10.5,11.5,-1,4.2,4.78);
 gable(14,8.5,47.23,54,3.53,true);
 block(14,8.52,52.8,15.1,.82,.58,white);
 for(const x of [6.83,21.17])block(x,8.48,50,.56,.7,6,white);
 block(14,8.85,50.45,15,.41,6.5,white);
 for(const x of [6.83,21.17]){
   block(x,4.05,52.78,.49,8.2,.49,white);
   for(const y of [.12,8.02])block(x,y,52.78,.68,.21,.68,white)
 }
 block(20.74,4.38,.31,.48,8.76,.48,white);
 block(19,8.6,2,4.2,.52,4.3,white);
 for(let i=0;i<3;i++)block(14,-.24-i*.54,53.45+i*.9,4.4,.54,1.02,'#ccc6b9');
}

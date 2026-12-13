// A saved layout has its own geometry. Never feed its room summary to the row generator.
const floorPage=$('drawing'),rowGenerate=$('generate').onclick;
let floorUndo=null;
const floorStamp=()=>studyHash([activeId,s.w,s.d,s.layout,edits(s)]);
function rememberFloor(prev){floorUndo={stamp:floorStamp(),prev}}
function floorSnapshot(){return {layout:structuredClone(s.layout),w:s.w,d:s.d}}
function applyFloor(next,msg){
 const prev=floorSnapshot();
 if(!valid(next))throw Error('Enter a width and depth of 8 to 200 feet.');
 geometry(next);s=next;rememberFloor(prev);controls();changed();$('editHint').textContent=msg
}
function floorFacing(k){return ['bottom','left','top','right'][k]}
function floorSource(L){
 const imgs=galleryFor(L.id).filter(i=>i.kind==='plan');
 return imgs[L.floor||0]
}
function compareFloor(){
 const L=s.layout,ref=floorSource(L);if(!ref)return;
 const dialog=studioDialog('floorProof','Floor plan · '+L.id);
 const body=studioEl('div','fpCompare'),paper=studioEl('div'),source=studioEl('div');
 const plan=$('plan').cloneNode(true);plan.removeAttribute('id');
 paper.append(studioEl('b','','Current drawing · front at '+floorFacing(layoutXf(s).k)),plan);
 const im=new Image();im.alt=ref.label;im.src=ref.f;
 const wrap=studioEl('div','fpImage');wrap.append(im);
 const k=layoutXf(s).k;
 if(k||L.flipX){
   const face=pmBtn('Align with model',false,()=>{
     const aligned=face.textContent==='Align with model';
     const scale=k%2?Math.min(wrap.clientWidth/wrap.clientHeight,wrap.clientHeight/wrap.clientWidth):1;
     im.style.transform=aligned?'rotate('+k*90+'deg) scale('+(L.flipX?-scale:scale)+','+scale+')':'';
     face.textContent=aligned?'Original orientation':'Align with model';
     source.firstChild.textContent=ref.label+(aligned?' · aligned ':' · original orientation ')
   });source.append(studioEl('b','',ref.label+' · original orientation '),face)
 }
 if(!source.children.length)source.append(studioEl('b','',ref.label+' · original orientation'));source.append(wrap);
 im.onerror=()=>wrap.replaceChildren(studioEl('p','','Drawing unavailable. Restore the reference library from your backup.'));
 body.append(paper,source);dialog.append(body,studioEl('p','fpCaution','Printed room sizes and traced wall centerlines can differ. Confirm dimensions on a current construction sheet before pricing.'))
}
function renderLayoutPanel(){
 const L=s.layout,on=!!L,id=s.project?.plan,raw=id&&getLayoutRaw(id);
 const pending=!!raw&&L?.id!==id;
 floorPage.classList.toggle('hasPlan',on);
 floorPage.querySelector('.sheet').hidden=pending;floorPage.querySelector('.planrow aside').hidden=pending;
 $('pendingPlan').hidden=!pending;
 if(pending){
   const box=$('pendingPlan');box.replaceChildren(studioEl('h2','','Plan '+id+' selected'),
    studioEl('p','',L?'The current drawing belongs to '+L.id+'. Loading the selected plan will replace that drawing.':'Load this plan to see its saved room layout.'));
   box.append(pmBtn('Load floor plan '+id,true,()=>renderLayoutHome(allHomes().find(h=>h.id===id)||{id,name:id},false)));return
 }
 for(const k of ['generatorBrief','generatorSize','genPanel'])$(k).hidden=on;
 for(const k of ['layoutPanel','floorBar','planIdentity','moveTool'])$(k).hidden=!on;
 if(!on&&$('pen').value==='Move wall')$('pen').value='Select';
 $('plan').dataset.tool=$('pen').value;
 $('plan').classList.toggle('landscapePlan',on&&s.w>s.d);
 $('generate').textContent=on?'Apply footprint':'Draw this plan →';
 $('footprintPanel').querySelector('summary').textContent=on?'Footprint · decimal feet':'Footprint & rooms';
 const head=floorPage.querySelector('.sheet .bar b');
 head.textContent=on?L.floors[L.floor||0].name:'Generated sketch';
 floorPage.querySelector('.sheet .bar .pill').textContent='A–10'+((L?.floor||0)+1);
 $('err').textContent='';$('floorBar').replaceChildren();$('layoutPanel').replaceChildren();
 if(!on){$('editHint').textContent='Choose a drawing tool to edit the sketch.';return}
 const k=layoutXf(s).k,ref=floorSource(L),info=roomInfo(),bar=$('floorBar');
 const add=(text,attr,val)=>{const b=studioEl('button','',text);b.dataset[attr]=val;bar.append(b);return b};
 if(L.floors.length>1)L.floors.forEach((f,i)=>add(f.name,'floor',i).setAttribute('aria-pressed',i===(L.floor||0)));
 const zoom=pmBtn('Enlarge plan',false,()=>{
   const paper=$('plan').parentElement,large=paper.classList.toggle('fpZoom');
   zoom.textContent=large?'Fit plan':'Enlarge plan';
   if(large){paper.scrollLeft=(paper.scrollWidth-paper.clientWidth)/2;paper.scrollTop=(paper.scrollHeight-paper.clientHeight)/2}
 });
 $('plan').parentElement.classList.remove('fpZoom');
 add('Rotate 90°','lay','rotate');add('Mirror','lay','mirror').setAttribute('aria-pressed',!!L.flipX);
 if(k||L.flipX)bar.append(pmBtn('Original orientation',false,()=>{
   if(k%2)[s.w,s.d]=[s.d,s.w];L.rot=0;L.flipX=false;controls();changed()
 }));
 if(ref)bar.append(pmBtn('Compare drawing',false,compareFloor));
 bar.append(zoom);add('Save as my plan','lay','save');
 if(floorUndo?.stamp===floorStamp())bar.append(pmBtn('Undo dimensions',false,()=>{
   const {prev}=floorUndo;floorUndo=null;s.layout=prev.layout;s.w=prev.w;s.d=prev.d;
   s.rooms=summaryRooms(s.layout);controls();changed()
 }));
 const exact=raw&&JSON.stringify(expandLayout(raw).floors)===JSON.stringify(L.floors)&&
   (k%2?s.d:s.w)===L.W&&(k%2?s.w:s.d)===L.D;
 const identity=$('planIdentity');
 identity.replaceChildren(studioEl('div','stOver',exact?'Saved layout':'Edited layout'),
   studioEl('h2','',L.id+' · '+head.textContent),
   studioEl('p','fpDirection','Front at '+floorFacing(k)+'  ·  '+k*90+'°'+(L.flipX?'  ·  Mirrored':'')));
 if($('pen').value==='Select')$('editHint').textContent='Select a room on the plan or in the list to inspect its measurements.';
 $('width').step='any';$('depth').step='any';
 const detail=$('footprintPanel').querySelector('details');
 if(!$('scaleHelp')){const hint=studioEl('p','minor');hint.id='scaleHelp';detail.append(hint)}
 $('scaleHelp').textContent='Width runs across the screen. Depth runs down. Changes scale all floors and projections. Use Rotate to turn the house.';
 const list=$('layoutPanel');
 list.append(studioEl('h2','','Room dimensions'),studioEl('p','minor','Traced centerlines in feet. Select a room to edit a shared wall.'))
 const table=studioEl('div','fpRows');
 for(const {r,main,parts,area} of info){
   const b=pmBtn('',false,()=>editRoom(r.i));b.dataset.roomId=r.i;
   b.append(studioEl('span','',r.n+(r.unit?' · '+r.unit:'')),studioEl('b','',parts.length>1?fmt(area)+' ft² · '+parts.length+' parts':dim(main.w)+' × '+dim(main.h)));
   table.append(b)
 }
 list.append(table,studioEl('p','fpCaution',L.id==='680677VR'?'The original labels are room dimensions. The saved trace is approximate (±1 ft). Two small linen closets are missing from the trace.':'Verify traced dimensions and openings against the source drawings.'));
}
const renderBaseFloor=render;
render=function(){renderBaseFloor();renderLayoutPanel();if(!s.layout&&$('scaleHelp'))$('scaleHelp').remove()};
document.querySelector('[data-page=drawing]').addEventListener('click',()=>{renderPlan();renderLayoutPanel()});
$('generate').onclick=()=>{
 if(!s.layout)return rowGenerate();
 const w=+$('width').value,d=+$('depth').value,title=$('titleField').value.trim();
 if(!title){$('err').textContent='Enter a project name.';return}
 if(w===s.w&&d===s.d){s.title=title;changed();$('editHint').textContent='Footprint unchanged.';return}
 try{
   if(s.layout.floors.some((_,floor)=>edits({...s,layout:{...s.layout,floor}}).length))throw Error('This plan has placed items. Remove or undo them before scaling the footprint.');
   applyFloor({...s,w,d,title},'Scaled all floors to '+dim(w)+' × '+dim(d)+'. Recheck placement, openings and quotes.')
 }catch(e){$('err').textContent=e.message}
};
$('pen').addEventListener('change',()=>{
 $('plan').dataset.tool=$('pen').value;
 if(!s.layout)return;
 if($('pen').value==='Move wall')$('editHint').textContent='Drag a shared interior wall. Outside dimensions stay fixed.';
 if($('pen').value==='Select')$('editHint').textContent='Select a room for measurements.'
});
$('plan').addEventListener('click',e=>{
 if(!s.layout||$('pen').value!=='Select')return;
 const [x,y]=planFeet(e),c=geometry(s).cells.find(c=>x>c.x&&x<c.x+c.w&&y>c.y&&y<c.y+c.h);
 if(c)editRoom(c.room)
});
$('modelTab').onclick=()=>openDesign(true);
renderLayoutPanel();

// Edit shared boundaries in plan coordinates, even on a mirrored or turned lot.
function sharedLine(v,line){
 const cells=geometry(v).cells.filter(c=>!c.porch);
 const vertical=line.o==='v';
 const inside=(a,b)=>cells.some(c=>a>c.x&&a<c.x+c.w&&b>c.y&&b<c.y+c.h);
 const ends=[line.lo,line.hi,...cells.flatMap(c=>vertical?[c.y,c.y+c.h]:[c.x,c.x+c.w])].filter(n=>n>=line.lo&&n<=line.hi).sort((a,b)=>a-b);
 return ends.slice(1).every((b,i)=>{
   if(b-ends[i]<.001)return true;const mid=(ends[i]+b)/2;
   return [-.02,.02].every(dx=>vertical?inside(line.c+dx,mid):inside(mid,line.c+dx))
 })
}
function tryWall(v,line,delta){
 if(!delta||!sharedLine(v,line))return null;
 const L=structuredClone(v.layout),fi=L.floor||0;
 const {pt}=layoutXf(v),[x0,y0]=pt(0,0),[x1,y1]=pt(1,0),[x2,y2]=pt(0,1);
 const inverse=(x,y)=>[[(x1-x0),(y1-y0)],[(x2-x0),(y2-y0)]].map(([a,b])=>r2(((x-x0)*a+(y-y0)*b)/(a*a+b*b)));
 const vLine=line.o==='v',point=(p,d)=>vLine?inverse(line.c+d,p):inverse(p,line.c+d);
 const [a,b]=point(line.lo,0),[A,B]=point(line.hi,0),[u,w]=point(line.lo,delta);
 const vertical=a===A,move=vertical?u-a:w-b;
 const applied=moveWall(L,fi,vertical?'v':'h',vertical?a:b,vertical?Math.min(b,B):Math.min(a,A),vertical?Math.max(b,B):Math.max(a,A),move);
 if(!applied||Math.abs(applied-move)>.001)return null;
 const parts=l=>l.floors[fi].rooms.filter(r=>r.kind!=='porch').flatMap(r=>r.rects);
 const sum=l=>parts(l).reduce((n,p)=>n+p[2]*p[3],0);
 if(Math.abs(sum(v.layout)-sum(L))>.001)return null;
 const boxes=parts(L);
 if(boxes.some(([x,y,w,h],i)=>w<=0||h<=0||boxes.slice(i+1).some(([a,b,c,d])=>Math.min(x+w,a+c)-Math.max(x,a)>.005&&Math.min(y+h,b+d)-Math.max(y,b)>.005)))return null;
 if(ranchPlan(v,true))L.interiorStudy=studyHash(L.floors);
 return L
}
// Labels transcribed from 680677VR/06, kept independent of the approximate centerline trace.
const ranchLabels={'Bath 2':[10,5],'Bath 1':[11,5],'Bedroom 1':[11,14],'Bedroom 2':[13,11],'Bedroom 3':[13,11],'Family room':[18,12],Kitchen:[11,16],Laundry:[6,7],'Rear porch':[4,4],'Front porch':[15,6]};
function editRoom(index){
 const L=s.layout,fi=L.floor||0,info=roomInfo(),{r,main,area,parts}=info[index],stamp=floorStamp();
 const dlg=studioDialog('fpEditor',r.n+(r.unit?' · '+r.unit:'')),body=studioEl('div','fpEditBody');
 dlg.append(body);
 const labels=L.id==='680677VR'?ranchLabels[r.n]:null;
 body.append(studioEl('div','stOver',L.id+' · '+L.floors[fi].name+' · '+fmt(area)+' ft²'),
  studioEl('p','','Current '+(parts.length>1?'parts':'centerlines')+' · '+parts.map(q=>dim(q.w)+' × '+dim(q.h)).join(' + ')));
 if(labels)body.append(studioEl('p','fpCaution','Original drawing · '+labels.map(dim).join(' × ')+' in source orientation. Check where the dimensions start and end before moving a wall.'));
 const select=studioEl('select');select.setAttribute('aria-label','Shared wall to move');
 const choices=[];
 parts.forEach((q,i)=>{
   const {x,y,w,h}=q;
   for(const [edge,o,c,lo,hi,sign] of [['Right','v',x+w,y,y+h,1],['Left','v',x,y,y+h,-1],['Bottom','h',y+h,x,x+w,1],['Top','h',y,x,x+w,-1]]){
     const line={edge,o,c,lo,hi,sign,i,q};
     if(q.porch||!sharedLine(s,line))continue;
     select.add(new Option((parts.length>1?'Part '+(i+1)+' · ':'')+edge+' wall · '+(o==='v'?'width':'depth'),String(choices.length)));choices.push(line)
   }
 });
 if(!choices.length){body.append(studioEl('p','minor','No movable shared wall here. Confirm exterior and porch dimensions against a revised plan.'));return}
 const label=studioEl('label','','Move a shared wall');label.append(select);body.append(label);
 const box=studioEl('div','two');body.append(box);
 function field(name,max){
   const lab=studioEl('label','',name),el=studioEl('input');el.type='number';el.min=0;el.max=max;el.step='any';lab.append(el);box.append(lab);return el
 }
 const feet=field('New size · feet',200),inches=field('Inches',11.999);
 const note=studioEl('p','fpCaution'),save=pmBtn('Apply room dimension',true,apply);
 note.setAttribute('role','status');body.append(note,save);
 let candidate;
 function preview(){
   save.disabled=true;candidate=null;
   const line=choices[+select.value],vertical=line.o==='v',size=vertical?line.q.w:line.q.h;
   if(!feet.value||!inches.value||!Number.isInteger(+feet.value)||!feet.checkValidity()||!inches.checkValidity()){
     note.textContent='Use whole feet and inches from 0 up to 12, excluding 12.';return
   }
   const target=+feet.value+inches.value/12,delta=r2((target-size)*line.sign);
   if(!delta){note.textContent='Enter the new '+(vertical?'width':'depth')+'. The outside footprint will stay fixed.';return}
   if(edits(s).some(item=>item.kind!=='Finish')){note.textContent='Review or remove placed items before moving this wall.';return}
   candidate=tryWall(s,line,delta);
   if(!candidate){note.textContent='That size conflicts with adjacent rooms. Try another wall or a smaller change.';return}
   const g=geometry({...s,layout:candidate}),q=g.rooms[index].rs[line.i];
   if(Math.abs(q[vertical?2:3]-target)>.015){note.textContent='That size cannot be represented at the current scale.';return}
   const changes=g.rooms.filter((room,i)=>JSON.stringify(room.rs)!==JSON.stringify(info[i].r.rs)).map(room=>room.n+' '+room.rs.map(b=>dim(b[2])+' × '+dim(b[3])).join(' + '));
   note.textContent='Updated centerlines · '+changes.join(' · ')+'. Check doors and the roof after editing.';save.disabled=false
 }
 function load(){
   const l=choices[+select.value],n=Math.round((l.o==='v'?l.q.w:l.q.h)*1200)/100;
   feet.value=Math.floor(n/12);inches.value=r2(n%12);preview()
 }
 function apply(){
   if(!candidate||save.disabled||floorStamp()!==stamp)return;
   applyFloor({...s,layout:candidate,rooms:summaryRooms(candidate)},'Saved shared wall change. Check the plan against the source.');dlg.close()
 }
 select.onchange=load;feet.oninput=inches.oninput=preview;load()
}

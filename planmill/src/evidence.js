// Revisions are change indicators, never a drawing approval or digital signature.
function studyHash(v){
 const str=JSON.stringify(v);let n=2166136261;
 for(let i=0;i<str.length;i++)n=Math.imul(n^str.charCodeAt(i),16777619);
 return (n>>>0).toString(16).padStart(8,'0')
}
function planKey(v){return v.project?.plan||v.layout?.id||''}
function ranchPlan(v,allowScale=false){
 const L=v.layout;
 if(L?.id!=='680677VR'||planKey(v)!==L.id||L.W!==28||L.D!==47||L.floors.length!==1)return false;
 const odd=layoutXf(v).k%2;
 const shape=l=>l.floors[0].rooms.map(r=>[r.kind,r.rects]);
 return (allowScale||v.w===(odd?47:28)&&v.d===(odd?28:47))&&(L.interiorStudy===studyHash(L.floors)||JSON.stringify(shape(L))===JSON.stringify(shape(expandLayout(LAYOUTS[L.id]))))
}
function studyRevision(v,p=v.presentation){
 const l=v.layout;
 return studyHash(['elevation-2',planKey(v),v.w,v.d,l?[l.id,l.floors,l.rot||0,!!l.flipX]:[v.scheme,v.rooms],
   edits(v).filter(e=>['Wall','Window','Door'].includes(e.kind)),p?.style,p?.roof,p?.projection,p?.sheet])
}
function bidRevision(v){
 return studyHash([studyRevision(v),v.spec,v.spacing,v.waste,v.layout?.floor||0,v.lotMeta?.parcel,v.lot,v.take,v.refs?.[v.take]?.lines,v.refs?.[v.take]?.ft])
}
function holdTakeoff(v){
 return !!(v.layout&&galleryFor(v.layout.id).length)||planKey(v)==='680677VR'||!!(planKey(v)&&v.layout?.id!==planKey(v))||Object.values(v.presentation?.checks||{}).some(c=>c.status==='Mismatch'||c.rev!==studyRevision(v))
}
function bidNotice(v){
 const id=planKey(v),ranch=id==='680677VR',mixed=ranch&&v.spec!=='2×6';
 return (id?'Plan '+id+' · ':'')+(holdTakeoff(v)?'RFQ requests independent counts. ':'')+(mixed?'Hold counts. The publisher specifies 2×6 exterior walls. This estimate applies '+v.spec+' to all walls. ':ranch?'Publisher specifies 2×6 exterior walls. Check interior stock separately. ':'')+
 'Budget only. Verify wall lengths, openings, stud heights and framing schedule on dimensioned sheets. Roof and trusses excluded. Never scale a render.'
}
function bidRows(v){
 const p=v.presentation||{},id=planKey(v),ranch=id==='680677VR',l=v.lot;
 const rev=studyRevision(v),review=p.checks||{};
 const rows=[
 ['Property',v.lotMeta?.address||v.title,'Parcel',v.lotMeta?.parcel||'Unconfirmed'],
 ['Plan',id||'Custom','Study revision',bidRevision(v)],['Source',catalog.find(h=>h.id===id)?.u||v.layout?.src||'Request dimensioned plans'],
 ['Pricing hold',bidNotice(v)],
 ['Drawing request','Return independent takeoff by level and wall type. List exclusions, substitutions, delivery, tax and validity. No purchase authorization.'],
 ['Source checks','Use the selected plan ID and revision only. Separate base from optional work and list drawing references for each quantity.'],
 ['Floor system','Confirm slab, crawl or basement. List joists, rim, beams, headers and subfloor by level from framing schedules.'],
 ['Connections','Identify specified anchors, hold-downs, hangers, straps and shear hardware from applicable details.'],
 ['Porch and deck','Quote exterior framing, steps, posts and rail separately. Identify treated material and roofed areas.'],
 ['Roof',ranch&&ranchPlan(v)&&(!p.roof||p.roof==='Elevation')?'Main gable, centered porch gable, offset lower rear gable':'Unverified concept'],
 ['Required before roof pricing','Attach dimensioned roof plan, sections, pitch, overhangs, bearing details and structural or truss schedule.'],
 ['Site',l?designData(v).fit+' · '+projectionStudy(v).label:'No lot check'],
 ['Maximum roof projection',projectionStudy(v).source||'Unknown'],
 ['Layout in app',v.layout?.id||'No source layout attached','Level',(v.layout?.floor||0)+1],
 ['Drawing basis',v.layout?.src||'Confirm drawing and revision'],
 ['Reference checks','Visual only. Confirm current files against the drawing set.']];
 if(ranch&&ranchPlan(v,true)&&!ranchPlan(v))rows.push(['Modified footprint','Scaled study. Verify porch locations and opening sizes on revised drawings.']);
 if(ranch&&ranchPlan(v))rows.push(['Porch offset','Saved trace is 6 in off center. Elevation shows centered porch. Verify location before siting or pricing. Both positions included in setback screening.']);
 if(ranch)rows.push(['Floor review','Confirm wall locations, hall passages and both linen closets from construction sheets. Centerline estimates omit small linen closets.']);
 if(ranch)rows.push(['Publisher references','01 exterior, 02 front, 03 rear, 04 left, 05 right, 06 plan. Confirm the 6 ft porch projection separately.']);
 for(const side of ['Front','Rear','Left','Right']){
   const c=review[side];rows.push([side,c?(c.rev===rev?c.status:'Changed since review · '+c.status):'Unchecked',c?.label||'',c?.note||''])
 }
 return rows
}
// An entered maximum from a drawing bounds a screening rectangle, never inferred from pixels.
function projectionShape(v,p){
 const odd=(v.layout?.rot||0)%2;
 return [odd?v.d:v.w,odd?v.w:v.d,v.layout?.floors,v.rooms,p.roof]
}
function projectionStudy(v,p=v.presentation){
 const unknown={label:'Roof clearance unknown. Steps excluded.'};
 if(p?.projection==null||p.projection===''||!Number.isFinite(+p.projection)||+p.projection<0||+p.projection>240||!p.sheet?.trim()||p.plan!==planKey(v)||p.shape!==studyHash(projectionShape(v,p)))return unknown;
 const source=p.projection+' in · '+p.sheet;
 if(!v.lot)return {...unknown,source};
 const l=v.lot,a=+p.projection/12,parts=piecesFor(v),cells=[...parts.cond,...parts.porch];
 const x=l.x+Math.min(...cells.map(c=>c[0]))-a,y=l.y+Math.min(...cells.map(c=>c[1]))-a;
 const w=l.x+Math.max(...cells.map(c=>c[0]+c[2]))+a-x,d=l.y+Math.max(...cells.map(c=>c[1]+c[3]))+a-y;
 const ok=rectFree(lotMask(l),x,y,w,d);
 return {source,envelope:[x,y,w,d],eavePass:ok,label:(ok?'Roof box within setback grid':'Roof box crosses setback grid')+' · '+r2(w)+' × '+r2(d)+' ft. Steps excluded.'}
}
// Display only in the model and concept drawing. Never feed the takeoff.
function ranchOpenings(v,g){
 const X=layoutXf(v),pt=(x,y)=>X.pt(x,y).map(r2);
 const line=(x,y,X,Y)=>{
   const [a,b]=pt(x,y),[c,d]=pt(X,Y);
   return [Math.min(a,c),Math.min(b,d),Math.max(a,c),Math.max(b,d)]
 };
 const h=(x,z)=>line(x-1.5,z,x+1.5,z),side=(x,z)=>line(x,z-1.5,x,z+1.5);
 g.windows=[h(4.5,47),h(9.25,47),h(18.75,47),h(23.5,47),h(6,0),h(15,0),h(25.5,4),side(0,7.8),side(0,21.7),side(28,37),side(28,16)];
 g.short=[4,9];
 const door=([a,b,c,d],[x,y])=>[a,b,(c-a)/3,(d-b)/3,c>a?Math.sign(y-b):Math.sign(a-x)];
 const rooms=v.layout.floors[0].rooms;
 function shared(i,j,aim,width=3){
   for(const [x,y,w,d] of rooms[i].rects)for(const [a,b,W,D] of rooms[j].rects){
     const left=Math.max(x,a),right=Math.min(x+w,a+W),top=Math.max(y,b),bottom=Math.min(y+d,b+D);
     const vertical=Math.abs(right-left)<.01,from=vertical?top:left,to=vertical?bottom:right;
     if(!vertical&&Math.abs(bottom-top)>.01||to-from<1.55)continue;
     const half=Math.min(width/2,(to-from-.3)/2),m=Math.max(from+half+.15,Math.min(to-half-.15,aim));
     return door(vertical?line(left,m-half,left,m+half):line(m-half,top,m+half,top),pt(x+w/2,y+d/2))
   }
 }
 // Sheet 06. Approximate swings and two continuous hall openings.
 g.doors=[
   door(h(14,47),pt(14,46)),door(side(17,2),pt(16,2)),
   shared(0,1,2),shared(4,5,15),shared(3,5,16),shared(9,5,21.5),
   shared(4,6,3.4,2.5),shared(9,7,9.2,2.5),shared(8,3,25.6,2.6),shared(11,8,25,2.6),
   shared(10,5,25.4,2.6),shared(13,14,45.4,2.3)
 ].filter(Boolean);
 const [hx,hy,hw,hd]=rooms[5].rects[0];
 for(const y of [hy,hy+hd]){
   const [x,z,X,Z]=line(hx,y,hx+hw,y);
   const i=g.segments.findIndex(([a,b,c,d])=>x===X?a===x&&c===x&&b<=z&&d>=Z:b===z&&d===z&&a<=x&&c>=X);
   if(i<0)continue;
   const [a,b,c,d]=g.segments[i],pieces=[[a,b,x,z],[X,Z,c,d]].filter(([u,v,U,V])=>u!==U||v!==V);
   g.segments.splice(i,1,...pieces);g.types.splice(i,1,...pieces.map(()=>'int'))
 }
 for(const e of edits(v)){
   if(e.kind==='Door')g.doors.push(e.coords);
   if(e.kind==='Window')g.windows.push(e.coords)
 }
 return {sx:(X.k%2?v.d:v.w)/28,sz:(X.k%2?v.w:v.d)/47,origin:pt(0,0),porch:pt(14,50),turn:X.k,mirror:v.layout.flipX}
}

// Never issue a rectangular 6:12 diagram as a plan-specific roof sheet.
function referenceSheets(sheets){
 const id=planKey(s),p=s.presentation||{},rev=bidRevision(s),source=id==='680677VR';
 if(source){
   for(const [i,name] of ['Front','Rear','Left','Right'].entries()){
     const c=p.checks?.[name],status=!c?'Unchecked':c.rev!==studyRevision(s)?'Recheck after changes':c.status;
     const body='<img class="savedElevation" src="plans/680677VR/0'+(i+2)+'.jpg" alt="'+name+' elevation · plan 680677VR">';
     sheets.push(sheet(name+' · publisher reference','REF–20'+(i+1),body,
       '680677VR · '+rev+' · '+status+'. Original orientation. Confirm revisions and mirrored or modified layouts separately. Do not scale.'))
   }
 }
 const body='<div class="roofHold"><h2>Roof information required</h2><p>'+escapeHTML(id||s.title)+' · '+rev+'</p><p>'+
  (source?'Source elevations show a main gable, a centered porch gable and a lower rear gable. ':'No verified roof plan supplied. ')+
  'Obtain dimensioned roof plans, sections, pitch, ridge and bearing heights, overhangs, and the framing or truss schedule.</p><p>'+
  escapeHTML(projectionStudy(s).label)+'</p></div>';
 sheets.push(sheet('Roof review · pricing hold','A–301',body,bidNotice(s)))
}

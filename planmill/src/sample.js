// Display a known teaching set. No measurement, quote, project binding, printing or file changes.
const sampleTopics=[
 ['General notes & front elevation','Check drawing identification, wall details and the notes that govern lumber. The plan number is obscured here.'],
 ['Other elevations','Compare ridge directions, porch returns and openings on all sides. Request actual dimensions for pricing.'],
 ['First floor','Separate living area, garage, covered porches and openings. Request wall types, headers and bearing information.'],
 ['Second floor','Separate the optional bonus room. Confirm floor openings, stair and bearing lines.'],
 ['Typical section','Confirm assembly layers, plate heights and member schedules on the project section.'],
 ['Foundation choices','Identify the selected option before pricing sill plates, rim and floor framing. Do not combine alternatives.'],
 ['Roof plan','Request the exact revision of the framing plan, including ridges, valleys, slope, overhangs and truss package.'],
 ['Slab foundation','Cross-check garage, porch and slab steps with the floor plan. Confirm which detail applies.'],
 ['Building section','Verify the floor levels, garage ceiling and optional room against the selected design.'],
 ['Straps & hold-downs','Request the actual hardware schedule, location tags and counts. A detail does not establish quantity.'],
 ['Foundation details','Identify the applicable detail callouts and anchorage schedule for this site.'],
 ['Stairs, rails & exterior decks','Keep covered porches and exposed decks separate. Request stair, railing and exterior lumber specifications.'],
 ['Shear walls','Check the project-specific wall schedule and marked locations before pricing panels or fasteners.'],
 ['Walls & beams','Request the span, bearing and connection schedule for beams, openings and headers.'],
 ['Roof details','Resolve roof intersections, eave assemblies and bearing with the project roof and framing sheets.']
];
async function sampleReader(host,bytes){
 const bar=studioEl('div','wmBar'),picker=studioEl('select'),zoom=studioEl('select'),area=studioEl('div','wmSheet'),note=studioEl('p','wmNote'),status=studioEl('span','minor');
 picker.setAttribute('aria-label','Sample sheet');zoom.setAttribute('aria-label','Reading zoom');
 sampleTopics.forEach(([name],i)=>picker.add(new Option((i+1)+' · '+name,String(i+1))));
 for(const n of [1,1.5,2,3,4])zoom.add(new Option(n===1?'Fit width':n*100+'%',n));
 const previous=pmBtn('‹',false,()=>{picker.selectedIndex--;draw()}),next=pmBtn('›',false,()=>{picker.selectedIndex++;draw()});
 previous.setAttribute('aria-label','Previous sheet');next.setAttribute('aria-label','Next sheet');
 const original=pmBtn('Show original',false,()=>{reading=!reading;draw()});
 bar.append(previous,picker,next,zoom,original,status);
 const warning=studioEl('div','wmBanner','SAMPLE  /  NOT FOR CONSTRUCTION    ·    Plan ID unavailable    ·    Study only');
 host.append(warning,bar,note,area);
 let pdf,reading=true,seq=0,task;
 async function draw(){
  const token=++seq,n=+picker.value;
  note.textContent=sampleTopics[n-1][1];previous.disabled=n===1;next.disabled=n===sampleTopics.length;
  original.textContent=reading?'Show original':'Reading view';
  if(!pdf)return;
  task?.cancel();status.textContent='Opening sheet…';
  try{
   const sheet=await pdf.getPage(n),layers=await pdf.getOptionalContentConfig({intent:'display'});
   const ids=Array.from(layers).filter(([,g])=>g.name==='Watermark').map(([id])=>id);
   original.hidden=!ids.length;
   if(reading)for(const id of ids)layers.setVisibility(id,false);
   if(token!==seq)return;
   const canvas=document.createElement('canvas'),base=sheet.getViewport({scale:1});
   const width=Math.min(4200,Math.max(1600,(area.clientWidth||1050)*devicePixelRatio*(+zoom.value)));
   const view=sheet.getViewport({scale:width/base.width});
   canvas.width=view.width;canvas.height=view.height;canvas.style.width=100*(+zoom.value)+'%';
   task=sheet.render({canvasContext:canvas.getContext('2d'),viewport:view,optionalContentConfigPromise:Promise.resolve(layers)});
   await task.promise;if(token!==seq)return;
   area.replaceChildren(canvas);area.scrollTo(0,0);status.textContent=n+' / '+pdf.numPages
  }catch(e){if(token===seq)console.error('Reader',e.message);if(token===seq)status.textContent='Sheet unavailable. Try another page.'}
 }
 zoom.onchange=picker.onchange=draw;
 host.closest('dialog')?.addEventListener('close',()=>{seq++;task?.cancel();pdf?.destroy()},{once:true});
 draw();
 try{
  const data=await bytes();
  const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data)),b=>b.toString(16).padStart(2,'0')).join('');
  if(hash!=='1ff335fbdbeee45ef32a307660a3a9cf98be56a6fc784afea00d973a0d99a8a5')throw Error();
  const lib=await pdfModule();pdf=await lib.getDocument({data,isEvalSupported:false}).promise;await draw()
 }catch(e){console.warn('Sample unavailable',e.message);
  original.hidden=zoom.hidden=true;
  area.textContent='This copy has no local WM sample. The sheet guide above is still available.'
 }
}
$('sampleGuide').onclick=()=>{
 const dialog=studioDialog('sampleDialog','Sample plan set · Lumber review');
 sampleReader(dialog,async()=>{
  const file=await fetch(filePath('plan/WM-SAMPLE/Plan/WM-Sample.pdf'));
  if(!file.ok)throw Error();
  return new Uint8Array(await file.arrayBuffer())
 })
};

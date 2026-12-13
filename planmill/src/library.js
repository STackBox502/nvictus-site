const studioEl=(tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!=null)n.textContent=txt;return n};
async function libraryAPI(path,payload,headers={},binary=false){
 const result=await fetch('/api/'+path,{method:'POST',headers:{'X-Planmill':'studio',...headers},body:payload instanceof Blob?payload:JSON.stringify(payload)}).catch(()=>({ok:false}));
 if(!result.ok)throw Error(typeof window.claude!=='undefined'?'Backup, restore and My files keep files on your computer, so they work in the local app (Start-Planmill.cmd). Here in Claude your projects save to your Claude account; use Save project and Open project for a copy.':'Use Start-Planmill.cmd for local file storage.');
 if(binary&&result.headers.get('content-type')==='application/zip')return result.blob();
 const obj=await result.json();if(obj.error)throw Error(obj.error);return obj
}
function studioDialog(cls,title){
 const dialog=studioEl('dialog','pmStudio '+cls);
 const top=studioEl('div','stTop'),h=studioEl('h2','',title),close=pmBtn('Close',false,()=>dialog.close());
 top.append(h,close);dialog.append(top);dialog.setAttribute('aria-label',title);
 document.body.append(dialog);dialog.onclose=()=>dialog.remove();dialog.showModal();return dialog
}
const filePath=key=>'private/library/'+key.split('/').map(encodeURIComponent).join('/');
const folderKeys=(pid,plan)=>['project/'+pid,...(plan&&/^[\w-]{1,100}$/.test(plan)?['plan/'+plan]:[])];
async function openFiles(pid=activeId,plan=pjProject().plan,refresh=()=>{}){
 const dialog=studioDialog('stFiles','Reference library');
 const wrap=studioEl('div','stPad'),keys=folderKeys(pid,plan);
 dialog.append(wrap);
 wrap.innerHTML='<label>Save with<select id="fileScope"></select></label><label>Category<select id="fileCategory"><option>Exterior</option><option>Interior</option><option>Plan</option><option>Elevation</option><option>Site</option><option>Model</option><option>Render</option></select></label><label class="stUpload">Add local files<input id="addLocal" type="file" accept=".jpg,.jpeg,.png,.webp,.pdf,.glb" multiple></label><p class="stFine">JPG, PNG, WebP, PDF or self-contained GLB · 40 MB per file. Project files stay with this property. Plan files follow the design.</p><div role="status" class="stMessage"></div><div class="stList"></div>';
 const scope=wrap.querySelector('select'),category=wrap.querySelector('#fileCategory'),list=wrap.querySelector('.stList'),note=wrap.querySelector('.stMessage');
 keys.forEach((key,i)=>scope.add(new Option(i?'Shared plan · '+plan:'Project · '+s.title,key)));
 async function reload(){
  list.replaceChildren();
  const entries=await libraryAPI('list',{folders:keys});
  if(!entries.length)list.append(studioEl('p','stFine','No private files yet.'));
  for(const key of entries){
   const row=studioEl('a','stRow');row.href=filePath(key);row.target='_blank';row.rel='noopener';
   if(key.endsWith('.glb')){row.download=key.split('/').pop();row.title='Download · Open this model from the 3D viewer'}
   else if(!/\.pdf$/i.test(key)){const im=new Image();im.src=row.href;im.loading='lazy';row.append(im)}
   const label=studioEl('div','',key.split('/').pop());
   label.prepend(studioEl('small','',key.split('/')[0]+' · '+key.split('/')[2]+(key.endsWith('.glb')?' · View in 3D studio':'')));
   row.append(label);list.append(row)
  }
 }
 wrap.querySelector('input').onchange=async e=>{
  const input=e.target,folder=scope.value,type=category.value;input.disabled=true;
  let count=0;
  try{
   for(const file of input.files){
    if(file.size>40000000)throw Error('File exceeds 40 MB.');
    const name=file.name.replace(/[^a-zA-Z0-9._ -]/g,'_').slice(-144).toLowerCase();
    await libraryAPI('add',file,{'X-Path':encodeURIComponent(folder+'/'+(name.endsWith('.glb')?'Model':type)+'/'+name)});count++
   }
   note.textContent=count+' saved locally.'
  }catch(err){note.textContent=count+' saved. '+err.message}
  finally{input.disabled=false;input.value='';await reload();refresh()}
 };
 try{await reload()}catch(e){note.textContent=e.message}
}
$('privateFiles').onclick=()=>openFiles();
$('backupLibrary').onclick=()=>{
 const d=studioDialog('stFiles','Backup & restore'),w=studioEl('div','stPad');d.append(w);
 if(typeof window.claude!=='undefined'){w.innerHTML='<p>Here in Claude your projects save to your Claude account as you work, so they follow you to other devices.</p><p>A full backup ZIP with your reference files and the plan gallery is made by the local app (Start-Planmill.cmd). For a copy of one project from here, use Save project.</p>';return}
 w.innerHTML='<p>Keep a private copy of all projects, saved homes, lots, budgets, update history, reference files and the publisher gallery.</p><button class="primary" id="makeArchive">Download complete backup</button><hr><label>Restore workspace from ZIP<input type="file" accept=".zip"></label><p class="stFine">Restore replaces browser projects after confirmation. New local reference files are kept. Keep your backup private.</p><div class="stMessage" role="status"></div>';
 const note=w.querySelector('.stMessage'),save=w.querySelector('button');
 save.onclick=async()=>{
  save.disabled=true;note.textContent='Packing projects and local files…';
  try{pjFlush();const data={version:1,projects,activeId,lots:s.lots,homes:s.homes,customLayouts:s.customLayouts||{},updates:updLoad(),renders:await rdExport()};
   const archive=await libraryAPI('backup',data,{},true);download('Planmill-'+new Date().toISOString().slice(0,10)+'.zip',archive,'application/zip');note.textContent=projects.length+' projects'+(data.renders.length?' and '+data.renders.length+' saved render'+(data.renders.length>1?'s':''):'')+' packed.'}
  catch(e){note.textContent=e.message}finally{save.disabled=false}
 };
 const input=w.querySelector('input');
 input.onchange=async()=>{
  w.querySelector('.stRestore')?.remove();const f=input.files[0];if(!f)return;
  try{
   const snap=await libraryAPI('read',f);
   const {projects:rows,activeId:id,lots,homes,customLayouts,updates}=snap;
   if(!Array.isArray(rows)||!Array.isArray(updates)||!Array.isArray(lots)||!Array.isArray(homes)||!rows.some(p=>p.id===id)||new Set(rows.map(x=>x.id)).size!==rows.length)throw Error('Invalid archive.');
   for(const p of rows){if(!/^[\w-]{1,100}$/.test(p.id))throw Error('Invalid project ID.');check({...JSON.parse(p.state),lots,homes,customLayouts})}
   note.textContent=rows.length+' projects · '+lots.length+' saved lots'+(snap.renders?.length?' · '+snap.renders.length+' saved renders':'')+'. Replace the current workspace?';
   const yes=pmBtn('Restore these projects',true,async()=>{
    yes.disabled=true;const keys=[PJ_KEY,PJ_ACTIVE,UPD_KEY,'planmill-v1'],before=keys.map(k=>localStorage.getItem(k));
    try{
     const restored=await libraryAPI('restore',f);const addedRenders=await rdImport(restored.renders);const current=normalizeProject({...JSON.parse(rows.find(x=>x.id===id).state),lots,homes,customLayouts});
     const data=[JSON.stringify(rows),id,JSON.stringify(updates),JSON.stringify(current)];
     keys.forEach((k,i)=>localStorage.setItem(k,data[i]));
     clearTimeout(pjTimer);projects=rows;activeId=id;pjApply(current);pjFlush();document.querySelector('[data-page=projects]').click();d.close();$('notice').textContent='Restored '+rows.length+' projects'+(addedRenders?' and '+addedRenders+' saved renders':'')+'.'
    }catch(e){keys.forEach((k,i)=>before[i]===null?localStorage.removeItem(k):localStorage.setItem(k,before[i]));note.textContent='Restore failed. '+e.message;yes.disabled=false}
   });yes.classList.add('stRestore');w.append(yes)
  }catch(e){note.textContent='Cannot read backup. '+e.message}
 }
};
function realism(engine,pid,description,refresh){
 const d=studioDialog('stFiles','Photorealistic concept'),w=studioEl('div','stPad');d.append(w);
 const png=engine.capture();
 const prompt='Subject — '+description+'. Environment — architectural exterior, natural daylight, subtle landscaping and realistic materials. Camera — lock the perspective, composition, lot and house proportions to this attached 3D view. Sequence — one realistic architectural photograph. Preserve all visible doors, windows, porches, steps, roof lines and site placements. No text, measurements or people. Illustrative concept only.';
 const im=new Image();im.src=png;im.className='stShot';w.append(im);
 const field=studioEl('textarea');field.value=prompt;field.rows=5;field.setAttribute('aria-label','Rendering instructions');w.append(field);
 w.append(studioEl('p','stFine','Higgsfield · Nano Banana Pro · 2K. Requesting a quote uploads this visible frame and prompt. No project file, deal values or other references are sent. Generation requires separate credit confirmation.'));
 const note=studioEl('p','stMessage'),ask=pmBtn('Send frame for credit quote',true,async()=>{
  ask.disabled=true;field.disabled=true;note.textContent='Requesting price…';
  try{
   const quote=await libraryAPI('realism',{folder:'project/'+pid,png:png.split(',')[1],brief:field.value});
   note.textContent=quote.price;ask.remove();
   const run=pmBtn('Accept price and generate one image',true,async()=>{
    run.disabled=true;note.textContent='Rendering one concept. Check Higgsfield history if interrupted.';
    try{const result=await libraryAPI('realism',{quote:quote.quote});if(result.file){note.textContent='AI concept saved to this project.';im.src=filePath(result.file);refresh()}else note.textContent=result.message}
    catch(e){note.textContent=e.message}
   });w.append(run)
  }catch(e){note.textContent=e.message;ask.disabled=false;field.disabled=false}
 });
 w.append(ask,note)
}

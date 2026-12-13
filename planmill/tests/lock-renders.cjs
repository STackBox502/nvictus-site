// Locked lot stays put in the 3D studio; saved renders travel in Backup & restore without duplicates;
// the roof tag says where the roof form came from (elevations, traced attic walls, or concept).
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({args:['--enable-unsafe-swiftshader']});
 try{
 const p=await b.newPage({viewport:{width:1390,height:960}});p.setDefaultTimeout(9000);
 const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.log(e.stack?.slice(0,360))});
 await p.route('**/OpenDataAddresses/**',r=>r.abort());
 const click=sel=>p.locator(sel).first().click(),tab=t=>click('[data-page='+t+']'),say=async t=>{await p.fill('#pjDetails',t);await p.press('#pjDetails','Enter')};
 await p.goto(process.env.PLANMILL_URL||'http://127.0.0.1:8797/');
 // A saved plan placed on a saved lot, then locked.
 await tab('drawing');await click('#chatDock');await say('Place best duplex plan on 4128 Wilshire Ave');await p.waitForSelector('#siteSvg image');
 await click('#lotLock');assert.equal(await p.locator('#lotLock').innerText(),'Unlock lot');
 const lot=await p.evaluate(()=>JSON.stringify(s.lot));assert.ok(lot&&lot!=='null');
 // 3D studio respects the lock: placement controls disabled, lot unchanged after closing.
 await tab('render');await click('#rdOpen');await p.waitForSelector('.stCanvas canvas');await p.waitForSelector('.stLockNote');
 for(const sel of ['#stX','#stY'])if(await p.locator(sel).count())assert.ok(await p.locator(sel).isDisabled(),sel+' should be disabled');
 assert.match(await p.locator('.stTag').innerText(),/roof/i);
 await p.getByRole('button',{name:'Save render'}).click();await p.getByText('Render saved to this project').waitFor();
 await p.keyboard.press('Escape');await p.waitForTimeout(400);
 assert.equal(await p.evaluate(()=>JSON.stringify(s.lot)),lot,'locked lot changed in studio');
 // Renders leave in the backup ZIP and come back once.
 const pid=await p.evaluate(()=>activeId);
 const r=await p.evaluate(async pid=>{
  const before=(await rdAll(pid)).length;
  pjFlush();const data={version:1,projects,activeId,lots:s.lots,homes:s.homes,customLayouts:s.customLayouts||{},updates:updLoad(),renders:await rdExport()};
  const zip=await libraryAPI('backup',data,{},true);
  const preview=await libraryAPI('read',new Blob([zip]));
  for(const x of await rdAll(pid))await rdDel(x.id);
  const restored=await libraryAPI('restore',new Blob([zip]));
  const added=await rdImport(restored.renders),again=await rdImport(restored.renders);
  return {before,exported:data.renders.length,preview:preview.renders.length,previewHasImage:!!preview.renders[0]?.b64,added,again,after:(await rdAll(pid)).length}
 },pid);
 console.log('renders',r);
 assert.ok(r.before>=1);assert.equal(r.preview,r.exported);assert.equal(r.previewHasImage,false);
 assert.equal(r.added,r.exported);assert.equal(r.again,0);assert.equal(r.after,r.before);
 // Unlocking re-enables the lot.
 await tab('drawing');await click('#lotLock');assert.equal(await p.locator('#lotLock').innerText(),'Lock lot');
 // Roof status: 430823SNG reads its ridge direction from the traced attic walls.
 await tab('render');await click('#rdOpen');await p.waitForSelector('.stCanvas canvas');
 await p.selectOption('#stDesign','430823SNG');await p.waitForFunction(()=>/ridge from plan/.test(document.querySelector('.stTag')?.textContent||''));
 assert.match(await p.locator('.stReview').innerText(),/traced attic walls/);
 await p.selectOption('#stDesign','680677VR');await p.waitForFunction(()=>/matched to elevations/.test(document.querySelector('.stTag')?.textContent||''));
 await p.setViewportSize({width:390,height:844});await p.waitForTimeout(300);
 assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth),0);
 assert.deepEqual(errors,[]);console.log('PASS lock in studio, renders in backup without duplicates, roof status, phone')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

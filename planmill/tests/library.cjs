const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path');
(async()=>{
const b=await chromium.launch({args:['--enable-unsafe-swiftshader']})
try{
 const p=await b.newPage({viewport:{width:390,height:844},hasTouch:true});p.setDefaultTimeout(9000);
 const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,180))});
 const hit=sel=>p.locator(sel).first().click(),close=()=>hit('.stFull .stTop button'),home=path.resolve(__dirname,'..');
 await p.goto('http://127.0.0.1:8798/');await hit('#demoStudy');await p.waitForSelector('.stCanvas canvas');await p.waitForSelector('.stTag');
 for(const action of ['Orbit left','Orbit right','Zoom in','Zoom out','Reset view'])await hit('.stTools [title="'+action+'"]');
 await p.selectOption('#stLevel','0');await p.selectOption('#stLevel','-1');
 await hit('.stLinks button');await p.setInputFiles('#addLocal',['plans/680677VR/01.jpg','tests/sample.pdf','cottage/assets/duplex-1.glb'].map(s=>path.join(home,s)));
 await p.getByText('3 saved locally.').waitFor();assert.equal(await p.locator('.stRow').count(),3);
 await hit('.stFiles .stTop button');
 await p.getByRole('button',{name:/Inspect duplex/}).click();
 await p.getByText('Standalone · scale and placement unverified').waitFor();await hit('[data-cam=Perspective]');
 await p.getByRole('button',{name:'AI concept'}).click();await p.getByText('Send frame for credit quote').waitFor();await hit('.stFiles .stTop button');await close();
 await hit('#backupLibrary');const waiting=p.waitForEvent('download');await hit('#makeArchive');const file=await (await waiting).path();assert.ok(file);await hit('.stFiles .stTop button');
 await p.selectOption('#pjLot',{label:'6313 Utica Rd · 9,583 sq ft irregular'});await hit('#privateFiles');await p.getByText('No private files yet.').waitFor();await hit('.stFiles .stTop button');
 await p.fill('#pjAddress','2303 W Chestnut St');await p.locator('#pjAddress').blur();await hit('#pjStudyOpen');
 const fr=p.frameLocator('.cinewrap iframe');
 for(const item of ['overview','render','exterior','plan','cutaway','site','parking']){
  await fr.locator('[data-view='+item+']').click();
  if(['exterior','cutaway','parking'].includes(item))await fr.locator('canvas').first().waitFor()
 }
 await hit('#pmFoot button.primary');await hit('#backupLibrary');await p.setInputFiles('.stFiles input',file);await hit('.stRestore');await p.waitForSelector('.stFiles',{state:'detached'});await hit('#privateFiles');await p.locator('.stRow').nth(2).waitFor();await hit('.stFiles .stTop button');
 await hit('#global3');await p.waitForSelector('.stCanvas canvas');await close();
 console.log('PASS phone, three local file formats, standalone model, backup and library association, Cottage views');assert.deepEqual(errs,[])
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

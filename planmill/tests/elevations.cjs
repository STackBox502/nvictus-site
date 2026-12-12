const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
 try{
 const p=await browser.newPage({viewport:{width:1340,height:870},acceptDownloads:true}),errors=[];
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.stack?.slice(0,280))});
 p.setDefaultTimeout(9500);
 const click=x=>p.locator(x).first().click(),txt=x=>p.locator(x).first().innerText();
 await p.goto(process.env.PLANMILL_URL||'http://127.0.0.1:8797/');
 await click('#demoStudy');await p.waitForSelector('.stEnd .primary');
 const original=await p.evaluate(()=>materials());
 assert.equal(await p.evaluate(()=>clearancePorches(s,piecesFor(s).porch).find(a=>a[3]===6)[2]),15.5);
 assert.equal(await p.inputValue('#stRoof'),'Elevation');
 await click('.stCompare');
 for(const side of ['Front','Rear','Left','Right']){
   await p.locator('.proofNav button',{hasText:side}).click();
   await p.waitForSelector('.proofOverlay:visible');await p.waitForFunction(()=>document.querySelector('.proofStatus').textContent==='Unchecked');
   await p.locator('.proofPair').screenshot({path:'work/'+side+'.png'});
   await click('.proofOverlay');await p.locator('.proofPair').screenshot({path:'work/mix'+side+'.png'});await click('.proofOverlay');
   if(side==='Rear'){await p.fill('.proofBody label input','Check bearing');await click('.proofActions button')}
   else await click('.proofActions .primary');
 }
 await p.setViewportSize({width:390,height:844});await click('.proofNav button');await click('.proofOverlay');
 await p.screenshot({path:'work/phone-review.png'});
 await click('.stProof .stTop button');await p.setViewportSize({width:1340,height:870});
 await p.waitForFunction(()=>/flagged/.test(document.querySelector('.stReview')?.textContent||''),null,{timeout:4000}).catch(()=>{});assert.match(await txt('.stReview'),/flagged/);
 await click('.stEnd .primary');await click('.stFull .stTop button');
 assert.equal(await p.evaluate(()=>s.presentation.checks.Rear.note),'Check bearing');
 await p.reload();await click('#global3');await p.waitForSelector('.stEnd .primary');
 await p.waitForFunction(()=>/flagged/.test(document.querySelector('.stReview')?.textContent||''),null,{timeout:4000}).catch(()=>{});assert.match(await txt('.stReview'),/flagged/);
 await click('.stProjection summary');await p.fill('#stDepth','12');await p.locator('#stDepth').blur();
 assert.match(await txt('.stProjection strong'),/unknown/);
 await p.fill('#stSheet','Fixture A2');await p.locator('#stSheet').blur();
 assert.match(await txt('.stProjection strong'),/30 × 55/);assert.match(await txt('.stReview'),/changed/);
 await click('.stEnd .primary');await click('.stFull .stTop button');
 assert.deepEqual(await p.evaluate(()=>materials()),original);
 assert.equal(await p.locator('#book .savedElevation').count(),4);assert.ok(!(await p.textContent('#book')).includes('6:12'));
 await p.locator('[data-page=sheets]').first().click();
 await p.emulateMedia({media:'print'});
 assert.ok(await p.evaluate(async()=>{const imgs=Array.from(document.querySelectorAll('#book .savedElevation'));await Promise.all(imgs.map(i=>i.decode()));return imgs.every(i=>i.clientHeight>100)}));
 await p.emulateMedia({media:'screen'});

 const [file]=await Promise.all([p.waitForEvent('download'),p.evaluate(()=>document.querySelector('.rfq').click())]);
 const csv=require('fs').readFileSync(await file.path(),'utf8');console.log(csv.slice(0,1800));
 for(const t of ['2×6','Saved trace is 6 in off center','Independent takeoff required','Check bearing','Fixture A2','Roof box crosses','680677VR','114100520271'])assert.ok(csv.includes(t),t);
 assert.ok(!csv.includes('field stud'));
 await click('#global3');await p.waitForSelector('.stEnd .primary');
 const [sheet]=await Promise.all([p.waitForEvent('download'),click('.stSheet')]);
 const doc=await browser.newPage();await doc.setContent(require('fs').readFileSync(await sheet.path(),'utf8'));
 assert.equal(await doc.evaluate(async()=>{await Promise.all(Array.from(document.images,im=>im.decode()));return document.images.length}),4);
 assert.ok((await doc.innerText('body')).includes('Check bearing'));await doc.close();
 const [png]=await Promise.all([p.waitForEvent('download'),p.locator('.stEnd button',{hasText:'Export view'}).click()]);
 assert.ok(require('fs').statSync(await png.path()).size>10000);
 await p.locator('.stPlace button').last().click();
 await click('.stCompare');await p.waitForSelector('.proofOverlay:visible');await p.locator('.proofPair').screenshot({path:'work/turned.png'});await click('.stProof .stTop button');
 await p.selectOption('#stDesign','52401WM');assert.equal(await p.inputValue('#stRoof'),'Gable');assert.match(await txt('.stReview'),/Generic/);assert.equal(await p.inputValue('#stDepth'),'');
 assert.deepEqual(errors,[]);console.log('PASS');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

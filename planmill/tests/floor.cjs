const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({args:['--enable-unsafe-swiftshader']});
 try{
 const p=await b.newPage({viewport:{width:1360,height:910}}),errors=[];p.setDefaultTimeout(7000);
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.stack?.slice(0,400))});
 const click=sel=>p.locator(sel).first().click(),btn=name=>p.getByRole('button',{name,exact:true}).click();
 const inspect=()=>p.evaluate(()=>[s.layout.id,s.layout.rot,s.layout.flipX,s.w,s.d,$('genPanel').hidden,$('plan').textContent.includes('FRONT PORCH'),$('floorBar').hidden,$('plan').getAttribute('viewBox'),materials()]);
 await p.goto(process.env.PLANMILL_URL||'http://127.0.0.1:8797/');
 await click('#demoStudy');await p.waitForSelector('.stEnd .primary');await click('.stFull .stTop button');await click('[data-page=drawing]');
 const init=await inspect();assert.deepEqual(init.slice(0,8),['680677VR',0,false,28,47,true,true,false]);
 const html=await p.locator('#plan').innerHTML();await p.reload();
 assert.deepEqual(await inspect(),init);assert.equal(await p.locator('#plan').innerHTML(),html);
 await btn('Compare drawing');await p.locator('.floorProof img').evaluate(im=>im.decode());await p.screenshot({path:'work/compareFloor.png'});await click('.floorProof .stTop button');
 await btn('Rotate 90°');await btn('Mirror');await p.reload();
 assert.deepEqual((await inspect()).slice(0,8),['680677VR',1,true,47,28,true,true,false]);
 await click('#modelTab');await p.waitForSelector('.stEnd .primary');assert.equal(await p.inputValue('#stLevel'),'0');
 await p.screenshot({path:'work/turnedCut.png'});await click('.stFull .stTop button');
 await btn('Original orientation');assert.deepEqual(await inspect(),init);
 await p.locator('button[data-room-id="4"]').click();await p.screenshot({path:'work/editRoom.png'});
 const ft=p.locator('.fpEditBody input').first(),inch=p.locator('.fpEditBody input').last();
 await ft.fill('23');assert.ok(await p.locator('.fpEditBody button').isDisabled());
 await ft.fill('12');await inch.fill('6');console.log(await p.innerText('.fpEditBody'));
 await btn('Apply room dimension');assert.equal(await p.evaluate(()=>roomInfo()[4].main.w),12.5);
 await btn('Undo dimensions');assert.equal(await p.evaluate(()=>roomInfo()[4].main.w),13);
 await p.fill('#width','0');await click('#generate');assert.ok(await p.innerText('#err'));assert.deepEqual(await inspect(),init);
 await p.fill('#width','29.5');await click('#generate');assert.equal((await inspect())[3],29.5);
 assert.ok(await p.evaluate(()=>designData(s).frame.sx===29.5/28&&designData(s).floors[0].doors.length===12));
 await btn('Undo dimensions');
 await btn('Rotate 90°');await btn('Mirror');await p.locator('button[data-room-id="4"]').click();console.log(await p.innerText('.fpEditBody'));
 await ft.fill('11');await inch.fill('6');await btn('Apply room dimension');await p.reload();
 assert.equal(await p.evaluate(()=>roomInfo()[4].main.w),11.5);
 assert.ok(await p.evaluate(()=>!!designData(s).frame));
 assert.deepEqual((await inspect()).slice(0,8),['680677VR',1,true,47,28,true,true,false]);
 await p.setViewportSize({width:390,height:844});await p.locator('#drawing').scrollIntoViewIfNeeded();await p.locator('#drawing').screenshot({path:'work/phoneFloor.png'});
 assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 assert.ok(await p.isVisible('#plan'));assert.ok(!await p.isVisible('#scheme'));assert.deepEqual(errors,[]);
 console.log('PASS floor reload, source, model, mirror, turn, dimensions, undo and phone')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

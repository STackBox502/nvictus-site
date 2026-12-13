const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({args:['--enable-unsafe-swiftshader']});
 try{
 const p=await b.newPage({viewport:{width:1390,height:960}});p.setDefaultTimeout(4800);
 const errors=[],requests=[];p.on('pageerror',e=>{errors.push(e.message);console.log(e.stack?.slice(0,360))});
 p.on('request',r=>{if(/engine\.js|realism/.test(r.url()))requests.push(r.url())});
 await p.route('**/OpenDataAddresses/**',r=>r.abort());
 const click=sel=>p.locator(sel).first().click(),tab=t=>click('[data-page='+t+']'),say=async t=>{await p.fill('#pjDetails',t);await p.press('#pjDetails','Enter')};
 await p.goto(process.env.PLANMILL_URL||'http://127.0.0.1:8797/');
 await tab('drawing');assert.ok(await p.isVisible('#noDrawing'));assert.ok(!await p.isVisible('#plan'));assert.equal(await p.inputValue('#width'),'');
 await click('#chatDock');await say('Here is 4128 Wilshire Ave');await p.waitForSelector('#pcResults .pcRow');
 console.log((await p.innerText('#lsChat')).slice(-340));
 assert.match(await p.innerText('#lsChat'),/Setbacks in ft/);
 assert.doesNotMatch(await p.locator('#lsLotLine').textContent(),/36 × 24/);
 await say('Place best plan on 998877 Missing Street');
 assert.equal(await p.evaluate(()=>s.layout?.id||''),'');
 await say('Place plan 100303GHR on this lot');await p.waitForSelector('#siteSvg image');
 assert.match(await p.getAttribute('#siteSvg image','href'),/100303GHR\/11.png/);
 assert.equal(await p.locator('#refOriginal img').count(),4);
 assert.equal(await p.evaluate(()=>houseFits()&&!porchNote()),true);
 await p.locator('#refOriginal img').evaluateAll(ims=>Promise.all(ims.map(i=>i.decode())));
 await p.locator('.refTop').scrollIntoViewIfNeeded();await p.screenshot({path:'work/reference-lot.png'});
 await p.waitForSelector('#siteSvg .refTrace',{state:'hidden'});
 assert.match(await p.getAttribute('#estimateLinks a:last-of-type','href'),/GHR_Sample_Plan_Set.pdf/);
 assert.ok(await p.evaluate(()=>homeFit(allHomes().find(h=>h.id==='100303GHR'))==='fits'));
 await click('#siteLayer');assert.ok(await p.isVisible('#siteSvg .refTrace'));assert.equal(await p.locator('#siteSvg image').count(),0);await click('#siteLayer');
 await click('#refOriginal button:nth-child(3)');await p.waitForSelector('.gallery .stage img');await click('#pmClose');
 await click('#lotLock');await p.reload();assert.ok(await p.isVisible('#siteSvg image'));assert.deepEqual(requests,[]);
 await tab('render');await p.screenshot({path:'work/reference-special.png'});
 await click('#rdOpen');await p.waitForSelector('.stEnd .primary');assert.ok(await p.isDisabled('#stX'));assert.ok(await p.isDisabled('.stPlace button:first-child'));await p.screenshot({path:'work/reference-3D.png'});await click('.stFull .stTop button');
 await tab('drawing');await click('#resetHere');await click('#pmFoot .primary');await p.reload();
 await tab('projects');
 for(const id of ['pjName','pjAddress','pjW','pjD','pjSale','pjAsk','pjForm','pjZoning','pjDetails','pjNotes','lot_w','width','depth','brief','lsAddress','dlAsk'])assert.equal(await p.inputValue('#'+id),'',id);
 assert.equal(await p.locator('#estimateLinks a').count(),0);
 assert.equal(await p.innerText('#lsChat'),'');assert.equal(await p.locator('#rooms .roomrow').count(),0);
 await tab('drawing');assert.ok(!await p.isVisible('#plan'));assert.ok(await p.isVisible('#siteEmpty'));
 await tab('estimate');assert.ok(!await p.isVisible('#bom'));await tab('projects');
 await say('Here is 4128 Wilshire Ave');await click('#pcResults .pcRow button.primary');await p.waitForSelector('#siteSvg image');
 await p.setViewportSize({width:390,height:844});await p.locator('.refTop').screenshot({path:'work/reference-phone.png'});
 assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 await click('#chatDock');await say('reset project');await click('#pmFoot .primary');await tab('drawing');assert.ok(await p.isVisible('#noDrawing'));
 await click('#chatDock');await say('Place best duplex plan on 4128 Wilshire Ave');await p.waitForSelector('#siteSvg image');
 assert.ok(await p.evaluate(()=>s.lotMeta.address.includes('Wilshire')&&allHomes().find(h=>h.id===s.layout.id).units===2));
 assert.deepEqual(errors,[]);console.log('PASS original placement + chat + lock + reset + phone')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

const {chromium}=require('playwright'), assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({args:['--enable-unsafe-swiftshader']});
 try{
 const p=await b.newPage({viewport:{width:1350,height:950}}),err=[];p.setDefaultTimeout(5500);
 p.on('pageerror',e=>err.push(e.message));const hit=s=>p.locator(s).first().click();
 await p.goto(process.env.PLANMILL_URL||'http://127.0.0.1:8797/');
 await p.fill('#pjDetails','6807 Sylvania No 4 Rd 40258, 61 x 284, R-1, asking $38k, build 680677VR');
 await hit('#pjFill');assert.equal(await p.inputValue('#pjW'),'61');assert.match(await p.innerText('#pjPlan'),/680677VR/);
 await hit('#pjBuild');await p.waitForSelector('#site:not([hidden])');assert.match(await p.innerText('#fit'),/crosses/);
 await hit('#siteMode');await p.waitForSelector('.stCanvas canvas');await hit('.stFull .stTop button');assert.ok(await p.isVisible('#site'));
 await hit('[data-page=lot]');await p.getByText('Add a home of your own',{exact:true}).click();
 for(const [k,v] of Object.entries({hid:'TEST-22',hname:'Test home',hw:'22',hd:'38',hbeds:'2'}))await p.fill('#lsAddHome [name='+k+']',v);
 await hit('#lsAddHome button');await hit('[data-page=projects]');
 await hit('#global3');await p.selectOption('#stDesign','TEST-22');await p.waitForSelector('.stCanvas canvas');assert.match(await p.innerText('.stFacts'),/22 × 38/);await hit('.stEnd button.primary');await hit('.stFull .stTop button');await p.reload();
 assert.match(await p.innerText('#pjPlan'),/TEST-22/);
 const picker=async name=>p.selectOption('#pjLot',await p.locator('#pjLot option').filter({hasText:name}).getAttribute('value'));
 await picker('Virginia');await hit('#global3');await p.waitForSelector('.stCanvas canvas');assert.match(await p.innerText('.stFit'),/Lot only/);await hit('.stFull .stTop button');
 await p.route('**/OpenDataAddresses/**',async route=>{await new Promise(resolve=>setTimeout(resolve,400));await route.fulfill({json:{features:[{attributes:{FULL_ADDRESS:'7611 VIRGINIA AVE',PARCELID:'TEST-OLD'}}]}})});
 await p.route('**/OpenDataPVA/**',route=>route.fulfill({json:{features:[]}}));
 await p.route('**/hazards.fema.gov/**',route=>route.fulfill({json:{features:[]}}));
 await hit('#pjLojic');await picker('Utica');await p.waitForFunction(()=>!document.querySelector('#pjLojic').disabled);
 assert.match(await p.inputValue('#pjAddress'),/Utica/);assert.equal(await p.inputValue('#pjW'),'');assert.doesNotMatch(await p.innerText('#pjRecord'),/TEST-OLD/);
 await picker('Sylvania');assert.match(await p.innerText('#pjPlan'),/TEST-22/);assert.deepEqual(err,[]);console.log('PASS Build it, custom design, empty site, late lookup and saved lot switch')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

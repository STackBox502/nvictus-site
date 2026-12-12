const {chromium}=require('playwright'), assert=require('node:assert/strict'), fs=require('node:fs'),path=require('node:path');
(async()=>{
const b=await chromium.launch({args:['--enable-unsafe-swiftshader']})
try{
const p=await b.newPage({viewport:{width:1300,height:910},acceptDownloads:true}),errors=[];
p.setDefaultTimeout(7000);p.on('pageerror',e=>{errors.push(e.message);console.log(e.stack?.slice(0,280))});
p.on('console',m=>{if(m.type()==='error')console.log('console',m.text().slice(0,220))});
const click=sel=>p.locator(sel).first().click(),close=()=>click('.stFull .stTop button'),tab=name=>click('[data-page='+name+']');
const launch=async (sel='#global3')=>{await click(sel);await p.locator('.stFull .stEnd button.primary').waitFor({state:'attached'});await p.waitForFunction(()=>document.querySelector('.stFit')?.textContent.length>0)};
const state=()=>p.evaluate(()=>({id:activeId,address:s.lotMeta.address,parcel:s.lotMeta.parcel,poly:s.lot?.poly,plan:s.project.plan,layout:s.layout?.id,style:s.presentation?.style,quote:Object.keys(s.deal?.quotes||{}).length,ask:s.lotMeta.ask,dim:[s.project.lotW,s.project.lotD]}));
await p.goto(process.env.PLANMILL_URL||'http://127.0.0.1:8797/');
await launch('#demoStudy');
assert.match(await p.innerText('.stFit'),/crosses/);
await p.selectOption('.stScenario select','15');assert.match(await p.innerText('.stFit'),/fits.*1 porch/);
await p.selectOption('.stScenario select','30');
const snap=()=>p.locator('.stCanvas canvas').evaluate(c=>c.toDataURL().slice(-5000));
const initial=await snap();
for(const label of ['Orbit right','Zoom in','Zoom out','Orbit left','Reset view']){await click('.stTools button[title="'+label+'"]'); await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))); if(label==='Orbit right')assert.notEqual(initial,await snap())}
for(const view of ['Street','Rear','Lot','Overhead','Perspective'])await click('[data-cam="'+view+'"]')
await click('#stMask');await click('#stContext');
await click('[title="Cedar"]');
await click('.stCompare');await p.waitForFunction(()=>document.querySelector('.proofStatus').textContent==='Unchecked');
await p.fill('.proofBody label input','Check porch against revision');await click('.proofActions button');await click('.stProof .stTop button');
await click('.stEnd button.primary');console.log(await p.innerText('.stMessage'));await close();
const first=await state();console.log(first);assert.equal(first.plan,'680677VR');assert.equal(first.style,'Cedar');
await tab('deal');
await p.fill('#dlSale','240000');await p.fill('#dlAsk','35000');
for(const [key,val] of Object.entries({closing:2000,conting:10000,monthly:500,months:6,finance:5000,salec:12000,debt:100000,offer:30000}))await p.fill('#dl_'+key,String(val));
await p.fill('#dlNewScope','Build');await p.fill('#dlNewEst','120000');await click('#dlAddScope button.primary');
await p.fill('.scopecard [data-k=co]','Demo');await p.fill('.scopecard [data-k=bid]','115000');await click('[data-act=addq]');await click('[data-act=pick]');await p.check('#dlComplete');
const figures=async ask=>{
 const total=ask+2000+115000+10000+500*6+5000+12000,profit=240000-total,roi=(profit*100/total).toFixed(2)+'%';
 const vals=await p.locator('#dlFigures div b').allInnerTexts(),ledger=await p.innerText('#dlLedger .deal.on');
 const money=n=>'$'+n.toLocaleString('en-US');
 assert.equal(vals[0],money(total));assert.equal(vals[2],money(profit));assert.equal(vals[3],roi);assert.ok(ledger.includes(roi)&&ledger.includes(money(profit)),ledger);console.log('verified',vals)
};
await figures(35000);
await launch();assert.match(await p.innerText('.stReadout'),/31.87/);await close();assert.ok(await p.isVisible('#dlFigures'));
await click('#dlImport');await p.fill('#upText','2026-12-12\n6807 Sylvania No 4 Rd | parcel 114100520271 | asking $32000');await click('#pmFoot button.primary');await figures(32000);
await tab('projects');
const pick=async name=>{const val=await p.locator('#pjLot option').filter({hasText:name}).getAttribute('value');await p.selectOption('#pjLot',val)};
await pick('Utica');const two=await state();console.log(two);assert.deepEqual(two.dim,['','']);assert.ok(!two.parcel&&!two.poly&&!two.plan&&!two.quote);
await launch();assert.ok(await p.locator('.stWorld.empty').count());await p.selectOption('#stDesign','52401WM');await click('.stEnd button.primary');await close();assert.equal((await state()).layout,'52401WM');
await p.reload();assert.equal((await state()).id,two.id);await pick('Sylvania');assert.equal((await state()).id,first.id);assert.equal((await state()).quote,1);assert.equal((await state()).style,'Cedar');
await tab('deal');await figures(32000);
await tab('projects');await click('#backupLibrary');const dl=p.waitForEvent('download',{timeout:35000});await click('#makeArchive');const backup=await (await dl).path();console.log('backup',fs.statSync(backup).size);
await click('.stFiles .stTop button');await p.fill('#pjAsk','55555');await click('#backupLibrary');await p.setInputFiles('.stFiles input[type=file]',backup);
await click('.stRestore');await p.locator('.stFiles').waitFor({state:'detached',timeout:25000});await p.reload();await tab('deal');await figures(32000);
await tab('projects');await pick('Utica');assert.equal((await state()).layout,'52401WM');assert.equal((await state()).quote,0);await pick('Sylvania');assert.equal((await state()).id,first.id);
assert.equal(await p.evaluate(()=>s.presentation.checks.Front.note),'Check porch against revision');
console.log('PASS backup + project isolation + review note');
const refs=await p.evaluate(async()=>{const files=Object.values(GALLERY_INDEX).flat();let good=0;for(let i=0;i<files.length;i+=6)await Promise.all(files.slice(i,i+6).map(async f=>{const im=new Image();im.src=f.f;await im.decode();if(im.naturalWidth>0)good++}));return good});assert.equal(refs,296);console.log('Decoded',refs);
await launch();
const plans=await p.locator('#stDesign option').evaluateAll(els=>els.map(el=>el.value).filter(Boolean));
assert.equal(plans.length,39);
for(const id of plans){
 await p.selectOption('#stDesign',id);assert.match(await p.innerText('.stFacts'),/floor/);
 const n=await p.locator('#stLevel option').count();if(n>2)await p.selectOption('#stLevel',String(n-2))
}
console.log('Rendered',plans.length,'plans');await close();
await p.reload();await p.route('**/engine.js',route=>route.abort());await tab('deal');await click('#global3');await p.waitForSelector('.stFail');await close();await p.fill('#dlAsk','30000');await figures(30000);await p.reload();await tab('deal');await figures(30000);
assert.deepEqual(errors,[]);console.log('PASS failed engine and saved budget')
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

const {chromium}=require('playwright'), assert=require('node:assert/strict');
(async()=>{
const b=await chromium.launch({args:['--enable-unsafe-swiftshader']})
try{
const p=await b.newPage({viewport:{width:1420,height:890},acceptDownloads:true}),errors=[];
p.setDefaultTimeout(8000);p.on('pageerror',e=>{errors.push(e.message);console.log(e.stack?.slice(0,360))});
p.on('console',m=>{if(m.type()==='error')console.log('console',m.text().slice(0,260))});
const click=sel=>p.locator(sel).first().click(),close=()=>click('.stFull .stTop button'),tab=name=>click('[data-page='+name+']');
const launch=async(sel='#global3')=>{await click(sel);await p.locator('.stFull .stEnd button.primary').waitFor({state:'attached'});await p.waitForFunction(()=>document.querySelector('.stFit')?.textContent.length>0)};
await p.goto(process.env.PLANMILL_URL||'http://127.0.0.1:8797/');await launch('#demoStudy');
console.log('loaded',await p.locator('.stFacts').innerText(),await p.locator('.stFit').innerText(),await p.locator('.stCanvas canvas').count());
await p.screenshot({path:'work/scene.png'});
await p.selectOption('.stScenario select','15');
console.log('alternate',await p.locator('.stFit').innerText())
await p.selectOption('#stLevel','0');await p.screenshot({path:'work/cut.png'});
await p.selectOption('#stDesign','52401WM');await click('[data-cam=Street]');
await p.setViewportSize({width:390,height:844});await p.screenshot({path:'work/mobile.png'});
await close();await p.setViewportSize({width:1420,height:890});await p.screenshot({path:'work/app.png'});
console.log('project',await p.inputValue('#pjW'),await p.innerText('#pjPlan'));
assert.equal(errors.length,0)
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

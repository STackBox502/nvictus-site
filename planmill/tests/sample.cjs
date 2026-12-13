const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch();
 try{
 const p=await b.newPage({viewport:{width:1300,height:900}});p.setDefaultTimeout(8000);
 p.on('pageerror',e=>console.error(e.message));p.on('console',m=>{if(['error','warning'].includes(m.type()))console.log(m.text().slice(0,160))});
 await p.goto(process.env.PLANMILL_URL||'http://127.0.0.1:8797/');
 await p.click('[data-page=estimate]');await p.click('#sampleGuide');
 await p.waitForSelector('.wmSheet canvas');
 const stamp=()=>p.locator('.wmSheet canvas').evaluate(c=>c.toDataURL().length);
 const first=await stamp();await p.screenshot({path:'work/reading.png'});
 await p.getByRole('button',{name:'Show original'}).click();await p.waitForFunction(()=>document.querySelector('.wmBar span').innerText==='1 / 15');
 const source=await stamp();console.log(first,source);
 assert.notEqual(first,source);
 await p.getByRole('button',{name:'Reading view'}).click();
 for(let i=2;i<=15;i++){
  await p.selectOption('[aria-label="Sample sheet"]',String(i));
  await p.waitForFunction(i=>document.querySelector('.wmBar span').innerText===i+' / 15',i)
 }
 await p.screenshot({path:'work/reading15.png'});
 console.log('PASS 15 sample sheets with source toggle')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

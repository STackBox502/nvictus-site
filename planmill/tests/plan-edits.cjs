// The project assistant edits a rendered reference plan by chat, and every room size it reports adds up.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
 try{
  const p=await browser.newPage({viewport:{width:1320,height:920}}),errors=[];
  p.setDefaultTimeout(8000);p.on('pageerror',e=>errors.push(e.message));
  await p.route('**/OpenDataAddresses/**',r=>r.abort());await p.route('**/OpenDataPVA/**',r=>r.abort());
  await p.goto(process.env.PLANMILL_URL||'http://127.0.0.1:8797/');
  const ask=async t=>{const n=await p.locator('#lsChat .bot').count();await p.fill('#pjDetails',t);await p.press('#pjDetails','Enter');
   await p.waitForFunction(n=>document.querySelectorAll('#lsChat .bot').length>n,n);return p.locator('#lsChat .bot').last().innerText()};
  const area=()=>p.evaluate(()=>s.w*s.d);
  // the Sylvania saved lot carries the LOJIC parcel outline, and an older saved copy at 60 × 270 is moved to it
  assert.deepEqual(await p.evaluate(()=>{const l=s.lots.find(l=>/^6807 Sylvania/.test(l.addr));return [l.w,l.d]}),[61.1,284.3]);
  assert.deepEqual(await p.evaluate(()=>{const keep=s.lots;s.lots=[{id:'old',addr:'6807 Sylvania 4 Rd',w:60,d:270,size:'60 × 270 ft',ask:'$35,000',source:'LOJIC 12/10/2026 · lot size from comparison sheet'},{id:'mine',addr:'6807 Sylvania 4 Rd',w:60,d:270,source:'my tape measure'}];lsState();const out=s.lots.map(l=>[l.id,l.w,l.d,l.ask||'']);s.lots=keep;return out}),[['old',61.1,284.3,'$35,000'],['mine',60,270,'']]);
  await ask('6807 Sylvania No 4 Rd 40258');
  assert.match(await ask('render 680677VR'),/680677VR/);
  const a0=await area();
  assert.match(await ask('make it bigger by 200 sq ft'),/Footprint now/);
  assert.ok(Math.abs(await area()-(a0+200))<12,'footprint grew by about 200 sq ft');
  assert.match(await ask('add a closet to bedroom 1'),/Added Closet .*Bedroom 1/);
  // each reported room: the listed rectangles must add up to the listed square footage
  const report=await p.evaluate(()=>roomReport());
  for(const part of report.split('; ')){
   const m=part.match(/^(.+?) ((?:[\d.]+x[\d.]+(?: \+ )?)+)(?: L-shape)? \((\d+) sf\)$/);assert.ok(m,'unreadable room entry: '+part);
   const sum=m[2].split(' + ').reduce((a,d)=>{const [w,h]=d.split('x').map(Number);return a+w*h},0);
   assert.ok(Math.abs(sum-Number(m[3]))<=Math.max(3,Number(m[3])*.03),part+' lists '+sum.toFixed(1)+' sf of rectangles');
  }
  assert.match(report,/Bedroom 1 [\d.x +]+ L-shape/);
  assert.match(await ask('remove the dining'),/No room called dining/);
  assert.match(await ask('what would you change'),/Review of/);
  assert.deepEqual(errors,[]);
  console.log('PASS plan edits by chat');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});

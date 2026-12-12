const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch();
 try{
  const p=await b.newPage({viewport:{width:1100,height:900}}),errors=[];
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)});
  const goto=()=>p.goto(process.env.PLANMILL_URL||'http://127.0.0.1:8797/');
  const send=async text=>{await p.fill('#pjDetails',text);await p.press('#pjDetails','Enter')};
  const done=()=>p.waitForSelector('#lsStop',{state:'hidden',timeout:40000});
  await goto();
  if(process.env.LIVE_MAP==='yes'){
   p.on('requestfailed',r=>console.log(r.failure().errorText));
   await send('Pull my vacant lots and recommend the best home plans');
   await done();
   const lot=await p.evaluate(()=>s.lots.find(l=>l.addr.includes('Utica')));
   console.log('Utica',lot.parcel,lot.w,lot.d,lot.shape?.poly?.length,await p.innerText('#pjFillMsg'));
   console.log((await p.innerText('#pcResults')).slice(0,720));
   while(await p.locator('#pcResults>button').count())await p.locator('#pcResults>button').click();
   console.log((await p.locator('.pcRow').allInnerTexts()).filter(t=>t.includes('Need')||t.includes('match.')||t.includes('Bundled')));
   assert.equal(lot.parcel,'336900470000');assert.ok(lot.shape.poly.length>=3);
   assert.equal(await p.inputValue('#pjAddress'),'');await p.reload();
   await send('Which plans fit 6313 Utica Rd?');await done();
   assert.match(await p.innerText('#pcResults'),/LOJIC map estimate/);
   console.log('PASS live map checks');return
  }
  let lookups=0;
  await p.route('**/OpenDataAddresses/**',async r=>{
   lookups++;
   const where=new URL(r.request().url()).searchParams.get('where');
   const addr=where.split("'")[1];
   if(addr==='555 LATE ST')await new Promise(r=>setTimeout(r,600));
   if(addr==='777 MISSING ST')return r.abort();
   const f={attributes:{FULL_ADDRESS:addr,PARCELID:'TEST123456',ZONING_CODE:'R5',ZIPCODE:'40201',DISTRICT_ABBR:'N'},geometry:{x:30,y:2}};
   if(addr==='111 WRONG ST')f.attributes.FULL_ADDRESS='111 WRONG ST APT 1';
   await r.fulfill({json:{features:[f]}})
  });
  await p.route('**/OpenDataPVA/**',r=>r.fulfill({json:{features:[{attributes:{PARCELID:'TEST123456','SHAPE.AREA':7000},geometry:{rings:[[[0,0],[60,0],[50,140],[0,140],[0,0]]]}}]}}));
  await send('123 Main St, asking $25k');await done();
  console.log(await p.innerText('#pjFillMsg'),await p.inputValue('#pjAddress'));
  assert.equal(await p.inputValue('#pjW'),'60');assert.equal(await p.inputValue('#pjD'),'140');
  assert.equal(await p.inputValue('#lot_w'),'60');assert.equal(await p.inputValue('#pjZoning'),'R-5');
  assert.equal(await p.inputValue('#pjAsk'),'$25,000');assert.equal(await p.inputValue('#pjSale'),'');
  assert.ok(await p.evaluate(()=>s.lot.poly.length>=4));
  await p.reload();await send('What fits this lot?');await done();assert.equal(lookups,1);
  await send('555 Late St, asking $28k');await send('Lot 80 x 120, R-5, form N');
  await p.waitForTimeout(800);assert.equal(await p.inputValue('#pjW'),'80');
  await send('111 Wrong St, asking $21k');await done();
  assert.equal(await p.inputValue('#pjW'),'');assert.match(await p.innerText('#pcResults'),/No exact address/);
  await send('777 Missing St, asking $31k');await done();assert.equal(await p.inputValue('#pjAsk'),'$31,000');
  assert.equal(await p.inputValue('#pjD'),'');assert.match(await p.innerText('#pcResults'),/unavailable/);
  await send('7611 Virginia Ave, asking $19k');await done();assert.equal(await p.inputValue('#pjW'),'32');assert.equal(await p.inputValue('#pjAsk'),'$19,000');
  assert.equal(lookups,4);assert.deepEqual(errors,[]);console.log('PASS map, saved-first, late result, mismatch, network failure and reload')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch();
 try{
  const p=await browser.newPage({viewport:{width:1300,height:912}}),errors=[];
  p.on('pageerror',err=>errors.push(err.message));p.setDefaultTimeout(7000);
  await p.goto(process.env.PLANMILL_URL||'http://127.0.0.1:8797/');
  const ids=await p.evaluate(()=>catalog.map(h=>h.id));
  assert.equal(ids.length,39);
  const linked=await p.evaluate(()=>designerExamples.flatMap(([ids])=>ids));
  assert.equal(new Set(linked).size,31);assert.ok(linked.every(id=>ids.includes(id)));

  for(const id of ids){
   const result=await p.evaluate(async id=>{
    const v=blankState('Test lot');v.lotMeta={address:'Test lot'};pjApply(v);
    applyLot(160,220,15,5,25);await placeReference(id);
    const source=document.querySelector('#siteSvg image');
    const ext=document.querySelector('#refOriginal img');
    if(ext){ext.loading='eager';await ext.decode()}
    const path=source?.getAttribute('href');
    return [s.layout?.id,!!visualNotes[id],ext?.src.includes('/'+id+'/'),path===galleryFor(id).find(a=>a.kind==='plan').f,houseFits(),porchNote(),holdTakeoff(s),!document.querySelector('#siteSvg').textContent.includes('House')]
   },id);
   assert.deepEqual(result,[id,true,true,true,true,'',true,true],id+' '+JSON.stringify(result));
   assert.equal(await p.locator("#estimateLinks a").count(),linked.includes(id)?2:1,id);
   if(id==='100303GHR'){
    await p.locator('#site article').screenshot({path:'work/lot-original.png'});
    const [file]=await Promise.all([p.waitForEvent('download'),p.evaluate(()=>document.querySelector('.rfq').click())]);
    const csv=require('node:fs').readFileSync(await file.path(),'utf8');
    assert.match(csv,/Independent takeoff required/);assert.doesNotMatch(csv,/field stud/);
   }
  }
  await p.evaluate(()=>{const l=s.lots.find(l=>l.addr.startsWith('6807'));selectLot(l);return placeReference('680677VR')});
  await p.locator('#site article').screenshot({path:'work/site-ranch.png'});
  await p.evaluate(()=>{const v=blankState('Utica check');v.lotMeta={address:'6313 Utica Rd'};pjApply(v);applyLot(87,115.2,15,5,25);return placeReference('430823SNG')});
  await p.locator('#site article').screenshot({path:'work/site-utica.png'});
  assert.equal(await p.evaluate(()=>typeof window.THREE),'undefined');
  assert.deepEqual(errors,[]);
  console.log('PASS all 39 original site sheets, photos, traced fit including porches, RFQ hold and two lot checks')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

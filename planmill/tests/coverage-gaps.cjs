// Checks carried over from the retired Python suites (tests/legacy/) that no other .cjs suite covers:
// no native browser dialogs, Find lots on a fixtured LOJIC layer-17 response, project duplicate/delete,
// site objects placed and undone on Plan on lot, the drawing set, and phone width on every tab.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const FIX_COUNT={count:142},FIX_PAGE={features:[
 {attributes:{OBJECTID:1,PARCELID:'012G01110000',PROP_ADDRESS:'3103 PORTLAND AVE',LAND_SIZE:'   0.04940',CUR_FIRSTNAME:'AUTHORITY INC LOUISVIL',CUR_LASTNAME:'LANDBANK',CUR_NAME2:'',CUR_PROP_CLASS:'E',PROP_CLASS:620,CUR_TOTAL:3100}},
 {attributes:{OBJECTID:2,PARCELID:'022F00220000',PROP_ADDRESS:'2600 ELLIOTT AVE',LAND_SIZE:'   0.11200',CUR_FIRSTNAME:'AUTHORITY INC LOUISVIL',CUR_LASTNAME:'LANDBANK',CUR_NAME2:'',CUR_PROP_CLASS:'E',PROP_CLASS:620,CUR_TOTAL:5200}}]};
(async()=>{
 // Static: the Claude viewer refuses alert/confirm/prompt/print, so the app must never call them.
 const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8').replace(/<script[^>]*src=[^>]*><\/script>/g,'');
 const scripts=[...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map(m=>m[1]).join('\n');
 for(const fn of ['alert','confirm','prompt'])assert.ok(!new RegExp('(?<![\\w.$])(?:window\\.)?'+fn+'\\(').test(scripts),'native '+fn+'() in app scripts');
 // window.print() is allowed only outside Claude; printDrawingSet() hands over a printable file inside the viewer.
 assert.ok(/function printDrawingSet\(\)\{\s*const inClaude=/.test(scripts),'print path must check for the Claude viewer');
 const b=await chromium.launch({args:['--enable-unsafe-swiftshader']});
 try{
 const ctx=await b.newContext({viewport:{width:1390,height:960}}),p=await ctx.newPage();p.setDefaultTimeout(9000);
 const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.log(e.stack?.slice(0,360))});
 p.on('dialog',d=>{errors.push('native dialog '+d.type());d.dismiss()});
 await ctx.route('**gis.lojic.org**',r=>{const u=new URL(r.request().url());const body=u.searchParams.get('returnCountOnly')==='true'?FIX_COUNT:/\/17\/query/.test(u.pathname)?FIX_PAGE:{features:[]};r.fulfill({contentType:'application/json',body:JSON.stringify(body)})});
 const click=sel=>p.locator(sel).first().click(),tab=t=>click('[data-page='+t+']');
 await p.goto(process.env.PLANMILL_URL||'http://127.0.0.1:8797/');
 // Find lots: fixtured inventory, labels, start a project, dedupe.
 await tab('findlots');assert.equal(await p.inputValue('#flOwner'),'LANDBANK');
 await click('#flGo');await p.waitForFunction(()=>document.querySelectorAll('#flTable tbody tr').length>0);
 const msg=await p.innerText('#flMsg');assert.ok(/142 parcels/.test(msg)&&/not an asking price/.test(msg),msg);
 const rows=p.locator('#flTable tbody tr');assert.equal(await rows.count(),2);
 assert.ok(/3103 PORTLAND AVE/.test(await rows.first().innerText())&&/\$3,100/.test(await rows.first().innerText()));
 await rows.first().locator('[data-make]').click();await p.waitForSelector('#projects:not([hidden])');
 assert.ok((await p.inputValue('#pjAddress')).toLowerCase().startsWith('3103 portland'));
 await tab('findlots');assert.equal(await p.locator('#flTable tbody tr').first().locator('[data-open]').count(),1);
 // Projects: duplicate then delete through the app's own confirm.
 await tab('projects');const n0=await p.locator('#pjList .pjitem').count();
 await click('#pjDup');assert.equal(await p.locator('#pjList .pjitem').count(),n0+1);
 await click('#pjDelete');await click('#pmFoot button.primary');assert.equal(await p.locator('#pjList .pjitem').count(),n0);
 // Plan on lot: a saved lot, a site object placed by click and undone.
 await p.evaluate(()=>{s.lot={w:60,d:140,front:25,rear:25,left:5,right:5,x:0,y:25};s.yard={items:[]};drawSite()});
 await tab('drawing');await p.waitForSelector('#yardTool');await p.selectOption('#yardTool','Driveway');
 const before=await p.evaluate(()=>yardItems().length);const box=await p.locator('#siteSvg').boundingBox();
 const state=await p.evaluate(()=>({tools:!$('yardTools').hidden,locked:!!s.project?.locked,lot:!!s.lot}));assert.ok(state.tools&&!state.locked&&state.lot,JSON.stringify(state));
 const pt=await p.evaluate(()=>{const svg=$('siteSvg'),k=yardScale(),l=s.lot,m=svg.getScreenCTM(),q=svg.createSVGPoint();q.x=75+(l.w*.5)*k;q.y=327-(l.d*.85)*k;const r=q.matrixTransform(m);return [r.x,r.y]});
 await p.mouse.click(pt[0],pt[1]);await p.waitForTimeout(200);
 assert.equal(await p.evaluate(()=>yardItems().length),before+1,'site object not placed');
 await click('#dropYard');assert.equal(await p.evaluate(()=>yardItems().length),before);
 // Drawing set renders sheets.
 await p.evaluate(()=>placeReference('680677VR'));await p.waitForTimeout(800);
 await tab('sheets');await p.waitForFunction(()=>document.querySelectorAll('#book svg').length>0);
 // Phone width: no sideways scrolling on any tab.
 await p.setViewportSize({width:390,height:844});
 for(const t of await p.locator('nav.tabs [data-page]').evaluateAll(els=>els.map(e=>e.dataset.page))){
  await tab(t);await p.waitForTimeout(150);
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth),0,'overflow on '+t)}
 assert.deepEqual(errors,[]);console.log('PASS no native dialogs, Find lots fixture, duplicate/delete, site object place+undo, drawing set, phone on every tab')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

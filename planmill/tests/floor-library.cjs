const {chromium}=require('playwright'), assert=require('node:assert/strict');
(async()=>{
const b=await chromium.launch({args:['--enable-unsafe-swiftshader']});
try{
 const p=await b.newPage({viewport:{width:1320,height:890}}),errors=[];p.setDefaultTimeout(10000);
 p.on('pageerror',e=>errors.push(e.stack.slice(0,330)));
 await p.goto(process.env.PLANMILL_URL||'http://127.0.0.1:8797/');
 const click=x=>p.locator(x).first().click();
 await click('[data-page=drawing]');
 assert.ok(await p.isVisible('#noDrawing'));assert.ok(!await p.isVisible('#scheme'));
 await click('#specialHere');await click('#customBrief');
 await p.fill('#brief','36 x 24 ft living room, kitchen, bedroom and office');await click('#read');
 assert.ok(await p.isVisible('#scheme'));await p.selectOption('#scheme','down');await click('#generate');
 assert.equal(await p.evaluate(()=>s.scheme),'down');
 await click('[data-page=projects]');await p.fill('#pjDetails','Plan 680677VR');await click('#pjFill');await click('[data-page=drawing]');
 await click('#pendingPlan button');await p.waitForSelector('#layoutPanel:visible');assert.ok(!await p.isVisible('#scheme'));
 await p.selectOption('#pen','Bed');
 await p.locator('#plan').scrollIntoViewIfNeeded();const pos=await p.evaluate(()=>{const pt=planSVG(s,true).P(6,11),point=new DOMPoint(...pt).matrixTransform($('plan').getScreenCTM());return [point.x,point.y]});
 await p.mouse.click(...pos);assert.equal(await p.evaluate(()=>geometry(s).solids.length),1);
 await click('[data-lay=rotate]');await click('[data-lay=mirror]');await p.reload();
 assert.deepEqual(await p.evaluate(()=>geometry(s).solids[0].coords.map(Math.round)),[36,22]);
 await click('#undoEdit');assert.equal(await p.evaluate(()=>geometry(s).solids.length),0);
 const result=await p.evaluate(()=>{
   let floors=0,layouts=0,levels=0;
   for(const h of allHomes()){
     const raw=getLayoutRaw(h.id);if(!raw)continue;
     layouts++;const L=expandLayout(raw);
     s={...s,w:L.W,d:L.D,layout:L,rooms:summaryRooms(L),project:{...s.project,plan:h.id}};
     for(let i=0;i<L.floors.length;i++){
       L.floor=i;s.rooms=summaryRooms(L);controls();render();
       if($('genPanel').hidden!==true||$('floorBar').hidden||!$('plan').querySelector('[data-room]'))throw Error(h.id+' '+i);
       if($('layoutPanel').querySelectorAll('[data-room-id]').length!==L.floors[i].rooms.length)throw Error('room count '+h.id);
       if(designData(s).floors.length!==L.floors.length)throw Error('cutaway '+h.id);
       floors++;
     }
     if(L.floors.length>1){
       L.floor=0;mutableEdits(s).push({kind:'Bed',coords:[5,5]});L.floor=1;
       if(edits(s).length!==0)throw Error('Item leaked into second floor '+h.id);levels++;
     }
   }
   return {layouts,floors,levels}
 });
 console.log(result);assert.equal(result.layouts,39);assert.ok(result.levels>0);assert.deepEqual(errors,[]);
 console.log('PASS generator, pending plan, furniture, library and floor isolation')
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

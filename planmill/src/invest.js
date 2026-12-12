// Deal & budget, portfolio ranking, daily-update import and Find lots (Louisville).
// Loaded after projects.js. Money math ported from the verified Property Scout formulas:
// total = ask + closing + work + contingency + monthly×months + financing + sale costs;
// profit = resale − total; cash = pre-sale costs − loan; returns divide profit by each.

/* ---------- money helpers ---------- */
function mny(v){if(v==null||v==='')return null;const s=String(v).toLowerCase().replace(/[$,\s]/g,'');if(!s)return null;const m=s.match(/^(\d+(?:\.\d+)?)(k|m)?$/);if(!m)return null;let n=+m[1];if(m[2]==='k')n*=1000;if(m[2]==='m')n*=1e6;return Math.round(n*100)/100}
const musd=n=>n==null?'—':'$'+fmt(n);
const mpct=n=>n==null?'—':n.toFixed(2)+'%';

/* ---------- deal model ---------- */
const DEAL_FIELDS={offer:'Proposed offer',closing:'Buyer closing',conting:'Contingency',monthly:'Holding / month',months:'Months to sale',finance:'Interest & fees',debt:'Loan proceeds',salec:'All sale costs'};
function deal(st){const v=st||s;if(!v.deal||typeof v.deal!=='object')v.deal={offer:'',closing:'',conting:'',monthly:'',months:'',finance:'',debt:'',salec:'',scopes:{},est:{},act:{},quotes:{},sel:{},complete:false};for(const k of ['scopes','est','act','quotes','sel'])if(!v.deal[k])v.deal[k]={};return v.deal}
function dealCalc(st){
 const d=deal(st),m=st.lotMeta||{},ask=mny(m.ask),arv=mny(m.sale);
 const lines={},missing=[];let build=0;
 for(const id in d.scopes){
  let amt=d.est[id]??null,src='Estimate';
  const q=d.sel[id]&&d.quotes[d.sel[id]];
  if(q){amt=q[2];src='Quote · '+q[1]}
  if(d.act[id]!=null&&d.act[id]!==''){amt=+d.act[id];src='Final actual'}
  if(amt==null||amt==='')missing.push(d.scopes[id]);else build+=+amt;
  lines[id]={src:amt==null||amt===''?'Unpriced':src,amt:amt==null||amt===''?null:+amt};
 }
 if(!Object.keys(d.scopes).length||!d.complete)missing.push('scope coverage');
 const months=d.months===''?null:+d.months,monthly=mny(d.monthly);
 const holding=months==null||monthly==null?null:monthly*months;
 const costs={'Acquisition':ask,'Buyer closing':mny(d.closing),'Work':missing.length?null:build,'Contingency':mny(d.conting),'Holding':holding,'Financing':mny(d.finance),'Sale costs':mny(d.salec)};
 for(const k in costs)if(costs[k]==null&&k!=='Work')missing.push(k);
 const out={missing,lines,costs,priced:build};
 if(!missing.length){
  const total=Object.values(costs).reduce((a,b)=>a+b,0);
  out.total=Math.round(total*100)/100;
  const debt=mny(d.debt),pre=total-costs['Sale costs'];
  if(debt!=null&&pre-debt>=0)out.cash=Math.round((pre-debt)*100)/100;
  if(arv!=null){out.profit=Math.round((arv-total)*100)/100;if(total>0)out.roi=100*out.profit/total;if(out.cash>0)out.coc=100*out.profit/out.cash}
  if(debt!=null&&pre-debt<=0)missing.push('check loan vs pre-sale costs');
 }
 if(arv==null)missing.push('resale value');
 if(mny(d.debt)==null)missing.push('loan for cash ROI');
 return out;
}
function dealState(p){ // metrics for any project card (active uses live s)
 if(p.id===activeId)return dealCalc(s);
 try{return dealCalc(JSON.parse(p.state))}catch{return {missing:['unreadable'],lines:{},costs:{},priced:0}}
}

/* ---------- deal tab rendering ---------- */
function moneyInput(k,label,v){return '<div><label for="dl_'+k+'">'+label+(k==='months'?'':' ($)')+'</label><input id="dl_'+k+'" inputmode="decimal" placeholder="Unknown" value="'+escapeHTML(v??'')+'"></div>'}
function renderDeal(){
 const d=deal(),m=s.lotMeta||{},r=dealCalc(s);
 if(!$('dlDesign')){const n=document.createElement('p');n.id='dlDesign';n.className='bidGuard';$('dlGaps').after(n)}
 const rev=bidRevision(s);
 $('dlDesign').textContent=bidNotice(s)+(Object.values(d.sel).some(id=>d.quotes[id]&&d.quotes[id][3]!==rev)?' Selected bid needs review. Forecast retains the selected price.':'');
 $('dlTitle').textContent=s.title+' · deal & budget';
 $('dlFigures').innerHTML=[['Total cost',musd(r.total)],['Cash invested',musd(r.cash)],['Net profit',musd(r.profit)],['Return on cost',mpct(r.roi)],['Return on cash',mpct(r.coc)]].map(([l,v])=>'<div><span>'+l+'</span><b>'+v+'</b></div>').join('');
 $('dlGaps').textContent=r.missing.length?'Check '+r.missing.join(' · '):'All inputs covered. Figures above are the full resale case.';
 $('dlMathBody').innerHTML=Object.entries(r.costs).map(([k,v])=>k+' <b>'+musd(v)+'</b>').join(' · ')+'<br>Cost = the seven amounts above. Holding = '+musd(mny(d.monthly))+' × '+(d.months||'—')+' months. Cash invested = pre-sale costs less '+musd(mny(d.debt))+' loan. Net profit = '+musd(mny(m.sale))+' resale less total cost. The offer is a negotiating target; acquisition uses the ask.';
 $('dlAsk').value=m.ask||'';$('dlSale').value=m.sale||'';
 $('dlMoney').innerHTML=Object.entries(DEAL_FIELDS).map(([k,l])=>moneyInput(k,l,d[k])).join('');
 for(const k in DEAL_FIELDS)$('dl_'+k).oninput=e=>{deal()[k]=e.target.value.trim();persist();renderDealLive()};
 $('dlPriced').textContent='Priced work '+musd(r.priced);
 $('dlScopes').innerHTML=Object.keys(d.scopes).map(id=>{
  const l=r.lines[id],qs=Object.entries(d.quotes).filter(([,q])=>q[0]===id);
  return '<article class="scopecard" data-id="'+escapeHTML(id)+'"><div class="bar"><b>'+escapeHTML(d.scopes[id])+'</b><span>'+musd(l.amt)+' · '+escapeHTML(l.src)+'</span></div>'
  +'<div class="inline"><label>Scope<input data-k="name" value="'+escapeHTML(d.scopes[id])+'"></label><label>Estimate ($)<input data-k="est" inputmode="decimal" placeholder="Unknown" value="'+escapeHTML(d.est[id]??'')+'"></label><label>Final actual ($)<input data-k="act" inputmode="decimal" placeholder="Unknown" value="'+escapeHTML(d.act[id]??'')+'"></label><button data-act="delscope">Remove</button></div>'
  +qs.map(([qid,q])=>'<div class="quote" data-q="'+escapeHTML(qid)+'"><span>'+escapeHTML(q[1])+(q[3]===rev?'':q[3]?' · Design changed':' · Revision unknown')+'</span><b>'+musd(q[2])+'</b><button data-act="pick" aria-pressed="'+(d.sel[id]===qid)+'">'+(d.sel[id]===qid?'Deselect':'Select quote')+'</button><button data-act="delq" aria-label="Remove quote">✕</button></div>').join('')
  +'<div class="inline bid"><label>Contractor<input data-k="co" placeholder="Oak Builders"></label><label>Quote ($)<input data-k="bid" inputmode="decimal"></label><button data-act="addq">Add quote</button></div></article>';
 }).join('')||'<p class="minor">No scopes yet. Add the work lines that make up the build or rehab.</p>';
 $('dlComplete').checked=!!d.complete;
 renderLedger();renderLog();
}
function renderDealLive(){ // light refresh of figures without rebuilding inputs
 const r=dealCalc(s);
 $('dlFigures').innerHTML=[['Total cost',musd(r.total)],['Cash invested',musd(r.cash)],['Net profit',musd(r.profit)],['Return on cost',mpct(r.roi)],['Return on cash',mpct(r.coc)]].map(([l,v])=>'<div><span>'+l+'</span><b>'+v+'</b></div>').join('');
 $('dlGaps').textContent=r.missing.length?'Check '+r.missing.join(' · '):'All inputs covered. Figures above are the full resale case.';
 $('dlPriced').textContent='Priced work '+musd(r.priced);renderLedger();
}
function renderLedger(){
 pjFlush();
 const rank=$('dlRank').value||'roi';
 const rows=projects.map(p=>({p,m:dealState(p),st:p.id===activeId?s:null}));
 rows.sort((a,b)=>((b.m[rank]??-Infinity)-(a.m[rank]??-Infinity)));
 let pos=0;
 $('dlLedger').innerHTML=rows.map(({p,m})=>{const ranked=m[rank]!=null;if(ranked)pos++;
  return '<button type="button" class="deal'+(p.id===activeId?' on':'')+'" data-id="'+escapeHTML(p.id)+'"><span class="pos">'+(ranked?pos:'–')+'</span><span class="who"><b>'+escapeHTML(p.name)+'</b><em>'+escapeHTML(p.addr&&p.addr!==p.name?p.addr:'')+'</em></span><span class="nums">'+[['Cost',musd(m.total)],['Profit',musd(m.profit)],['On cost',mpct(m.roi)],['On cash',mpct(m.coc)]].map(([l,v])=>'<i><em>'+l+'</em>'+v+'</i>').join('')+'</span>'+(m.missing?.length?'<span class="minor">Needs '+escapeHTML(m.missing.slice(0,4).join(', '))+(m.missing.length>4?'…':'')+'</span>':'')+'</button>'}).join('');
}
$('dlRank').onchange=renderLedger;
$('dlLedger').onclick=e=>{const b=e.target.closest('.deal');if(b&&b.dataset.id!==activeId){pjOpen(b.dataset.id);renderDeal()}};
$('dlAsk').oninput=e=>{s.lotMeta.ask=e.target.value.trim();persist();renderDealLive()};
$('dlSale').oninput=e=>{s.lotMeta.sale=e.target.value.trim();persist();renderDealLive()};
$('dlComplete').onchange=e=>{deal().complete=e.target.checked;persist();renderDealLive()};
$('dlScopes').addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;const card=b.closest('.scopecard');if(!card)return;const id=card.dataset.id,d=deal();
 if(b.dataset.act==='delscope'){pmConfirm('Remove scope','Remove “'+d.scopes[id]+'” and its bids from this budget?','Remove').then(ok=>{if(!ok)return;delete d.scopes[id];delete d.est[id];delete d.act[id];delete d.sel[id];for(const q in d.quotes)if(d.quotes[q][0]===id)delete d.quotes[q];persist();renderDeal()});return}
 if(b.dataset.act==='addq'){const co=card.querySelector('[data-k=co]').value.trim(),amt=mny(card.querySelector('[data-k=bid]').value);if(!co||amt==null){$('dlGaps').textContent='A quote needs a contractor name and an amount.';return}d.quotes[uid()]=[id,co,amt,bidRevision(s)];persist();renderDeal();return}
 const q=b.closest('.quote');if(!q)return;const qid=q.dataset.q;
 if(b.dataset.act==='pick'){d.sel[id]=d.sel[id]===qid?undefined:qid;if(!d.sel[id])delete d.sel[id];persist();renderDeal()}
 if(b.dataset.act==='delq'){if(d.sel[id]===qid)delete d.sel[id];delete d.quotes[qid];persist();renderDeal()}
});
$('dlScopes').addEventListener('input',e=>{
 const i=e.target.closest('input');if(!i||!i.dataset.k||i.dataset.k==='co'||i.dataset.k==='bid')return;const id=i.closest('.scopecard').dataset.id,d=deal();
 if(i.dataset.k==='name')d.scopes[id]=i.value;
 if(i.dataset.k==='est'){const v=mny(i.value);if(v==null)delete d.est[id];else d.est[id]=v}
 if(i.dataset.k==='act'){const v=mny(i.value);if(v==null)delete d.act[id];else d.act[id]=v}
 persist();renderDealLive();
});
$('dlAddScope').onsubmit=e=>{e.preventDefault();const n=$('dlNewScope').value.trim();if(!n)return;const d=deal();if(Object.values(d.scopes).some(x=>x.toLowerCase()===n.toLowerCase())){$('dlGaps').textContent='Scope names must be unique.';return}const id=uid();d.scopes[id]=n;const v=mny($('dlNewEst').value);if(v!=null)d.est[id]=v;d.complete=false;$('dlNewScope').value='';$('dlNewEst').value='';persist();renderDeal()};
$('dlOpenProjects').onclick=()=>document.querySelector('[data-page=projects]').click();

/* ---------- daily update import ---------- */
const UPD_KEY='planmill-updates-v1';
function updLoad(){try{const v=JSON.parse(localStorage.getItem(UPD_KEY)||'[]');return Array.isArray(v)?v:[]}catch{return []}}
function updSave(list){try{localStorage.setItem(UPD_KEY,JSON.stringify(list.slice(0,80)))}catch{}}
function normAddr(t){const alias={west:'w',east:'e',north:'n',south:'s',street:'st',road:'rd',avenue:'ave',drive:'dr',lane:'ln',court:'ct',boulevard:'blvd',place:'pl',parkway:'pkwy',number:'',no:''};return String(t||'').toLowerCase().split(',')[0].replace(/[^\w\s-]/g,' ').split(/\s+/).filter(Boolean).map(x=>alias[x]??x).filter(Boolean).join(' ')}
const BRIEF_KEYS=[[/^(?:asking(?: price)?|ask|list(?:ing)? price|lot price|price)$/,'ask'],[/^(?:proposed |suggested )?offer$/,'offer'],[/^(?:arv|resale(?: value)?|sale|target sale)$/,'sale'],[/^(?:buyer closing|closing)$/,'closing'],[/^contingency$/,'conting'],[/^(?:financing|finance|interest)$/,'finance'],[/^(?:monthly holding|holding per month|holding)$/,'monthly'],[/^(?:sale costs|selling costs)$/,'salec'],[/^(?:loan|debt|loan proceeds)$/,'debt'],[/^months$/,'months']];
const ADDR_RE=/\b\d{1,6}[a-z]?\s+(?:[\w.'-]+\s+){1,6}(?:st(?:reet)?|rd|road|ave(?:nue)?|dr(?:ive)?|ln|lane|ct|court|blvd|boulevard|way|place|pl|pkwy|parkway|loop|terrace|pike|cir|circle)\b/i;
const MONEY_RE=/\$?\s*(\d+(?:,\d{3})*(?:\.\d{1,2})?[km]?)\b/i;
function parseBrief(text,effective){
 const out=[];let cur={};
 for(const raw of text.split(/\r?\n/)){
  let line=raw.replace(/[*`_#•]/g,'').trim().replace(/^[-\s]+/,'');if(!line)continue;
  const ds=line.match(/\b(\d{4}-\d{2}-\d{2})\b/);if(ds){effective=ds[1];line=line.replace(ds[1],'').trim();if(!line||/^(daily )?(brief|update|date|as of)[:\s]*$/i.test(line))continue}
  const item={line:raw.trim(),date:effective||'',values:{}};
  const addr=line.match(ADDR_RE);const parcel=line.match(/\b(?:parcel(?: id)?|apn|pin)\s*[:=#-]?\s*([a-z0-9][\w-]{3,})\b/i);
  if(addr||parcel)cur={address:addr?addr[0].trim():'',parcel:parcel?parcel[1].toUpperCase():''};
  Object.assign(item,cur);
  if(/\brehab\b/i.test(line))item.kind='Rehab';else if(/\bnew build\b/i.test(line))item.kind='New build';else if(/\bvacant lot\b/i.test(line))item.kind='Vacant lot';
  const comp=line.match(/\b(?:sold comp|comparable|comp)\s*[:=]?\s*(.+)$/i);if(comp)item.values.comp=comp[1].trim();
  const note=line.match(/\b(note|recommendation|recommend)\s*[:=]?\s*(.+)$/i);
  for(const seg of line.split(/[;|]/)){
   const sq=seg.match(/\b(quote|estimate|actual)\s*[:=]?\s*([^$;|]+?)\s*[:=]?\s*\$?\s*([\d,.]+[km]?)\s*\.?\s*$/i);
   if(sq){const parts=sq[2].trim().split(/\s*(?:\/|:|—| - | from | by )\s*/i);item.values[sq[1].toLowerCase()]=[parts[0].trim(),(parts[1]||'').trim(),mny(sq[3])];continue}
   const kv=seg.match(/\b([a-z][a-z /&]{2,24}?)\s*(?:is|to|now|reduced to|at)?\s*[:=]?\s*\$\s*([\d,.]+[km]?)\b/i);
   if(kv){const label=kv[1].trim().toLowerCase();for(const [re,key] of BRIEF_KEYS)if(re.test(label)){item.values[key]=mny(kv[2]);break}}
   const mo=seg.match(/\b(\d{1,3})\s*months\b/i);if(mo)item.values.months=+mo[1];
  }
  if(note)item.values[/^note$/i.test(note[1])?'note':'recommendation']=note[2].trim();
  if(Object.keys(item.values).length||item.kind||((item.address||item.parcel)&&ADDR_RE.test(item.address||'')))out.push(item);
  else item.line&&out.push({...item,unparsed:true});
 }
 return out;
}
function projStates(){ // id → mutable state (active = live s)
 const map={};for(const p of projects)map[p.id]=p.id===activeId?s:null;return {
  get(pid){if(map[pid])return map[pid];const p=projects.find(x=>x.id===pid);map[pid]=JSON.parse(p.state);return map[pid]},
  commit(ev){for(const pid in map){if(!map[pid])continue;if(pid===activeId){persist()}else{const p=projects.find(x=>x.id===pid);if(!p)continue;p.state=JSON.stringify(map[pid]);p.name=map[pid].title||p.name;p.addr=map[pid].lotMeta?.address||p.addr;p.updated=Date.now();pjCloud(p)}}pjSaveLocal()}
 }}
function briefMatch(item){
 const a=normAddr(item.address),pid=item.parcel||'';
 const hits=projects.filter(p=>{let st;try{st=p.id===activeId?s:JSON.parse(p.state)}catch{return false}
  const pp=(st.lotMeta?.parcel||'').toUpperCase();
  if(pid&&pp)return pid===pp;
  if(!a)return false;
  return normAddr(st.lotMeta?.address||st.title||p.name)===a});
 return hits.length===1?hits[0].id:null;
}
function applyBrief(d){
 const rows=parseBrief(d.text,d.date),store=projStates();
 const ev={id:uid(),at:Date.now(),src:d.src||'Manual',date:d.date||'',file:d.file||'',text:d.text,changes:[],pending:[]};
 if(!rows.length)return {err:'No update records found. Use one property per block, starting with its street address.'};
 const log=(pid,name,path,oldV,newV,label)=>{if(JSON.stringify(oldV??null)===JSON.stringify(newV??null))return;ev.changes.push({pid,name,path,old:oldV??null,new:newV??null,date:d.date||'',label:label||path.join('.')})};
 for(const item of rows){
  if(item.unparsed&&!Object.keys(item.values).length){ev.pending.push({line:item.line,why:'Unparsed text'});continue}
  let pid=briefMatch(item);
  if(!pid){
   if(projects.some(p=>{const v=p.id===activeId?s:pjMeta(p);return (item.address&&normAddr(v.lotMeta?.address||v.title)===normAddr(item.address))||(item.parcel&&item.parcel===v.lotMeta?.parcel)})){ev.pending.push({line:item.line,why:'Ambiguous property or conflicting parcel'});continue}
   if(!item.address){ev.pending.push({line:item.line,why:'No address or parcel matched a project'});continue}
   const name=item.address.replace(/\b\w/g,c=>c.toUpperCase());
   const v=blankState(name);v.lotMeta={address:name,zip:'',zoning:'',form:'N',source:d.src||'Daily update',parcel:item.parcel||''};deal(v);
   const p=pjCreate(name,v);p.addr=name;pid=p.id;
   log(pid,name,['created'],null,name,'New opportunity'+(item.kind?' · '+item.kind:''));
  }
  const st=store.get(pid),P=projects.find(x=>x.id===pid),nm=P.name;
  st.lotMeta=st.lotMeta||{};const D=deal(st);
  if(item.parcel&&!st.lotMeta.parcel){log(pid,nm,['parcel'],st.lotMeta.parcel||null,item.parcel);st.lotMeta.parcel=item.parcel}
  for(const [k,v] of Object.entries(item.values)){
   if(k==='ask'||k==='sale'){const old=st.lotMeta[k]||null,nv='$'+fmt(v);if(old!==nv)log(pid,nm,[k],old,nv,k==='ask'?'Asking price':'Resale');st.lotMeta[k]=nv}
   else if(k in DEAL_FIELDS){const old=D[k]===''?null:D[k];if(String(old)!==String(v))log(pid,nm,[k],old,v,DEAL_FIELDS[k]);D[k]=String(v)}
   else if(k==='quote'||k==='estimate'||k==='actual'){
    const [scope,co,amt]=v;let sid=Object.keys(D.scopes).find(i=>D.scopes[i].toLowerCase()===scope.toLowerCase());
    if(!sid){sid=uid();D.scopes[sid]=scope;D.complete=false;log(pid,nm,['scope'],null,scope,'New scope')}
    if(k==='quote'){const dup=Object.values(D.quotes).some(q=>q[0]===sid&&q[1]===(co||'Unspecified')&&q[2]===amt);if(!dup){D.quotes[uid()]=[sid,co||'Unspecified',amt,bidRevision(st)];log(pid,nm,['quote',sid],null,(co||'Unspecified')+' '+musd(amt),'Quote · '+scope)}}
    else{const map=k==='estimate'?D.est:D.act;const old=map[sid]??null;if(old!==amt)log(pid,nm,[k,sid],old,amt,(k==='estimate'?'Estimate':'Final actual')+' · '+scope);map[sid]=amt}
   }
   else if(k==='comp'||k==='note'||k==='recommendation'){
    st.project=st.project||{};const cur=st.project.notes||'';const line=(k==='comp'?'Comp: ':k==='recommendation'?'Recommend: ':'')+v;
    if(!cur.split('\n').includes(line)){st.project.notes=cur?cur+'\n'+line:line;log(pid,nm,[k],null,v,k)}
   }
  }
  if(item.kind&&!(st.project&&st.project.kind)){st.project=st.project||{};st.project.kind=item.kind}
 }
 store.commit(ev);
 const list=updLoad();list.unshift(ev);updSave(list);
 if(typeof renderProjects==='function')renderProjects();
 return {ev};
}
function undoEvent(evId){
 const list=updLoad(),ev=list.find(x=>x.id===evId);if(!ev||ev.undone)return;
 const store=projStates();let undone=0;
 for(const c of [...ev.changes].reverse()){
  const p=projects.find(x=>x.id===c.pid);if(!p)continue;
  if(c.path[0]==='created'){ // remove the project only if it is still empty of newer work
   if(c.pid!==activeId){const st=store.get(c.pid);const d=deal(st);const empty=!Object.keys(d.scopes).length&&!st.lotMeta?.ask;if(empty){projects=projects.filter(x=>x.id!==c.pid);if(pjDb)pjDb.doc(c.pid).delete().catch(()=>{});undone++}}
   continue}
  const st=store.get(c.pid),D=deal(st),k=c.path[0],sid=c.path[1];
  const eq=(a,b)=>JSON.stringify(a??null)===JSON.stringify(b??null);
  if(k==='ask'||k==='sale'){if(eq(st.lotMeta[k]||null,c.new)){st.lotMeta[k]=c.old||'';undone++}}
  else if(k==='parcel'){if(eq(st.lotMeta.parcel||null,c.new)){st.lotMeta.parcel=c.old||'';undone++}}
  else if(k in DEAL_FIELDS){if(eq(D[k]===''?null:D[k],c.new)){D[k]=c.old==null?'':String(c.old);undone++}}
  else if(k==='estimate'||k==='actual'){const map=k==='estimate'?D.est:D.act;if(eq(map[sid]??null,c.new)){if(c.old==null)delete map[sid];else map[sid]=c.old;undone++}}
  else if(k==='quote'){for(const qid in D.quotes){const q=D.quotes[qid];if(q[0]===sid&&(q[1]+' '+musd(q[2]))===c.new&&!Object.values(D.sel).includes(qid)){delete D.quotes[qid];undone++;break}}}
  else if(k==='scope'){const id=Object.keys(D.scopes).find(i=>D.scopes[i]===c.new);if(id&&!(id in D.est)&&!(id in D.act)&&!Object.values(D.quotes).some(q=>q[0]===id)){delete D.scopes[id];undone++}}
 }
 store.commit(ev);ev.undone=true;updSave(list);
 renderDeal();if(typeof renderProjects==='function')renderProjects();
 $('dlGaps').textContent='Undo reversed '+undone+' untouched changes. Later edits and selected bids were kept.';
}
function renderLog(){
 const list=updLoad();
 $('dlLog').innerHTML=list.slice(0,12).map(ev=>'<details class="updlog"'+(ev===list[0]?' open':'')+'><summary>'+escapeHTML(ev.src)+' · '+escapeHTML(ev.file||new Date(ev.at).toLocaleString('en-US',{month:'numeric',day:'numeric',hour:'numeric',minute:'2-digit'}))+' · '+(ev.undone?'Undone':ev.changes.length+' changes')+(ev.pending?.length?' · '+ev.pending.length+' to review':'')+'</summary>'
  +ev.changes.map(c=>'<div class="change"><b>'+escapeHTML(c.name)+'</b> '+escapeHTML(c.label)+': '+escapeHTML(c.old==null?'—':String(c.old))+' → <b>'+escapeHTML(c.new==null?'—':String(c.new))+'</b>'+(c.date?' <span class="minor">'+escapeHTML(c.date)+'</span>':'')+'</div>').join('')
  +(ev.pending||[]).map(r=>'<div class="change minor">Review · '+escapeHTML(r.why)+': '+escapeHTML(r.line)+'</div>').join('')
  +(ev.undone?'':'<button type="button" data-undo="'+ev.id+'">Undo this import</button>')
  +'</details>').join('')||'<p class="minor">Imported daily updates appear here with every change they made.</p>';
}
$('dlLog').onclick=e=>{const b=e.target.closest('[data-undo]');if(b)pmConfirm('Undo import','Undo untouched changes from this update? Later edits and selected bids are kept.','Undo').then(ok=>{if(ok)undoEvent(b.dataset.undo)})};
function importDialog(){
 const w=document.createElement('div');
 w.innerHTML='<div class="inline"><label>Source<select id="upSrc"><option>Claude</option><option>ChatGPT</option><option>My notes</option></select></label><label>Effective date<input id="upDate" type="date"></label></div>'
 +'<label for="upText">Paste the daily update</label><textarea id="upText" rows="7" placeholder="2026-12-11\n1005 Cecil Ave | parcel 027E00110000 | vacant lot | asking $22,000 | offer $18k\nquote Framing / Oak Builders $18000\nestimate Roofing $6000\nrecommendation Walk the alley\n2303 W Chestnut St | asking $32000"></textarea>'
 +'<label class="file">Or choose a TXT, Markdown or text-PDF file<input type="file" id="upFile" accept=".txt,.md,.markdown,.csv,.pdf"></label>'
 +'<p class="minor">One property per block, starting with its street address (a parcel ID also works). Lines like “asking $85,000”, “offer $75k”, “quote Framing / Oak Builders $18,000”, “estimate Roofing $6000”, “actual Roofing $5,800”, “months 6”, “note …”, “recommendation …” update that property. Clear matches save at once; everything is listed under Updates and can be undone.</p>';
 pmOpen('Import daily update',w,[pmBtn('Cancel',false,()=>pmClose(null)),pmBtn('Import & recalculate',true,async()=>{
  let text=$('upText').value.trim();const f=$('upFile').files[0];
  try{
   if(f&&text)throw Error('Choose a file or paste text, one at a time.');
   if(f){
    if(/\.pdf$/i.test(f.name)){const lib=await pdfModule();const doc=await lib.getDocument({data:await f.arrayBuffer()}).promise;const parts=[];for(let i=1;i<=doc.numPages;i++){const tc=await (await doc.getPage(i)).getTextContent();parts.push(tc.items.map(x=>x.str).join(' '))}text=parts.join('\n');if(!text.trim())throw Error('No readable text in that PDF. Scans need OCR first.')}
    else text=await f.text();
   }
   if(!text)throw Error('Paste the update or choose a file first.');
   const r=applyBrief({text,src:$('upSrc').value,date:$('upDate').value,file:f?.name||''});
   if(r.err)throw Error(r.err);
   pmClose(null);renderDeal();
   $('dlGaps').textContent='Imported · '+r.ev.changes.length+' changes'+(r.ev.pending.length?' · '+r.ev.pending.length+' to review under Updates':'');
  }catch(err){w.querySelector('p.minor').textContent=String(err.message||err)}
 })],true);
}
$('dlImport').onclick=importDialog;

/* ---------- Find lots: LOJIC Metro Government Properties (live inventory) ---------- */
let flOffset=0,flLast=null;
const FL_FIELDS='OBJECTID,PARCELID,PROP_ADDRESS,LAND_SIZE,CUR_FIRSTNAME,CUR_LASTNAME,CUR_NAME2,CUR_PROP_CLASS,PROP_CLASS,CUR_TOTAL';
function flClean(v){return v.replace(/[^A-Za-z0-9 .&/'-]/g,'').trim().toUpperCase().replace(/'/g,"''")}
function flWhere(){
 const parts=[];
 const own=flClean($('flOwner').value||'');
 if(own)parts.push("(UPPER(CUR_LASTNAME) LIKE '%"+own+"%' OR UPPER(CUR_FIRSTNAME) LIKE '%"+own+"%' OR UPPER(CUR_NAME2) LIKE '%"+own+"%')");
 const ad=flClean($('flAddr').value||'');
 if(ad)parts.push("UPPER(PROP_ADDRESS) LIKE '%"+ad+"%'");
 return parts.join(' AND ')||'1=1';
}
async function flSearch(off=0){
 flOffset=off;$('flMsg').textContent='Searching the live LOJIC inventory…';$('flGo').disabled=true;
 try{
  const where=flWhere();
  const count=await arc('OpenDataDevelopment',17,{where,returnCountOnly:'true'});
  const page=await arc('OpenDataDevelopment',17,{where,outFields:FL_FIELDS,returnGeometry:'false',orderByFields:'OBJECTID ASC',resultOffset:String(off),resultRecordCount:String(Math.min(50,Math.max(1,+$('flRows').value||20)))});
  if(!Array.isArray(page.features))throw Error('The source answered without rows.');
  flLast={where,total:count.count,rows:page.features.map(f=>f.attributes)};
  renderFindLots();
 }catch(e){$('flMsg').textContent='Inventory unavailable: '+(e.message||e)+'. LOJIC may be down or the layer changed; try again or search by address in Lot studio.';}
 $('flGo').disabled=false;
}
function renderFindLots(){
 if(!flLast)return;
 const have=new Set(projects.map(p=>{try{return (p.id===activeId?s:JSON.parse(p.state)).lotMeta?.parcel||''}catch{return ''}}));
 $('flMsg').textContent=flLast.total+' parcels match · showing '+flLast.rows.length+' from #'+(flOffset+1)+' · PVA assessed value is not an asking price, and being in this inventory does not mean the parcel is for sale.';
 $('flTable').innerHTML='<thead><tr><th>Parcel</th><th>Address</th><th>Acres</th><th>Assessed</th><th>Owner (PVA text)</th><th></th></tr></thead><tbody>'
 +flLast.rows.map(a=>{const acres=parseFloat(a.LAND_SIZE)||null;const owner=[a.CUR_LASTNAME,a.CUR_FIRSTNAME,a.CUR_NAME2].map(x=>String(x||'').trim()).filter(Boolean).join(' ');const mine=have.has(a.PARCELID);
  return '<tr><td class="mono">'+escapeHTML(a.PARCELID||'')+'</td><td>'+escapeHTML(a.PROP_ADDRESS||'')+'</td><td>'+(acres!=null?acres.toFixed(3)+(acres>0?' · ~'+fmt(acres*43560)+' sf':''):'—')+'</td><td>'+(a.CUR_TOTAL!=null?musd(a.CUR_TOTAL):'—')+'</td><td>'+escapeHTML(owner)+'</td><td>'+(mine?'<button data-open="'+escapeHTML(a.PARCELID)+'">Open project</button>':'<button class="primary" data-make="'+escapeHTML(a.PARCELID)+'">Start project</button>')+'</td></tr>'}).join('')
 +'</tbody>';
 $('flPrev').disabled=flOffset<=0;$('flNext').disabled=flOffset+flLast.rows.length>=flLast.total;
}
$('flGo').onclick=()=>flSearch(0);
$('flPrev').onclick=()=>flSearch(Math.max(0,flOffset-(+$('flRows').value||20)));
$('flNext').onclick=()=>flSearch(flOffset+(+$('flRows').value||20));
$('flOwnerChips').onclick=e=>{const b=e.target.closest('button');if(!b)return;$('flOwner').value=b.dataset.v;flSearch(0)};
$('flTable').onclick=async e=>{
 const open=e.target.closest('[data-open]');if(open){const pid=projects.find(p=>{try{return (p.id===activeId?s:JSON.parse(p.state)).lotMeta?.parcel===open.dataset.open}catch{return false}});if(pid){pjOpen(pid.id);document.querySelector('[data-page=projects]').click()}return}
 const b=e.target.closest('[data-make]');if(!b)return;
 const a=flLast.rows.find(x=>x.PARCELID===b.dataset.make);if(!a)return;
 const name=String(a.PROP_ADDRESS||a.PARCELID).replace(/\b\w+/g,w=>w.charAt(0)+w.slice(1).toLowerCase());
 pjFlush();
 const v=blankState(name);const acres=parseFloat(a.LAND_SIZE)||null;
 v.lotMeta={address:name,zip:'',zoning:'',form:'N',source:'LOJIC Metro Government Properties inventory, pulled '+new Date().toLocaleDateString('en-US'),parcel:a.PARCELID,area:acres?Math.round(acres*43560):undefined};
 v.project.notes='From Find lots: owned by '+[a.CUR_LASTNAME,a.CUR_FIRSTNAME].map(x=>String(x||'').trim()).filter(Boolean).join(' ')+(a.CUR_TOTAL!=null?'. PVA assessed '+musd(a.CUR_TOTAL)+' (assessment, not a price).':'.')+' Confirm availability, price and program terms with Louisville Metro before spending money.';
 deal(v);
 const p=pjCreate(name,v);p.addr=name;activeId=p.id;pjSaveLocal();s=v;lsState();pjProject();pjFlush();pjApply(s);
 document.querySelector('[data-page=projects]').click();
 $('pjFillMsg').textContent='Project started from the inventory. Pulling the parcel and zoning from LOJIC…';
 try{if(!await lookup(name))return;if(s.lotMeta.estW){applyParcel();pjProject().lotW=s.lotMeta.estW;pjProject().lotD=s.lotMeta.estD;persist()}$('pjFillMsg').textContent='LOJIC record loaded: '+(s.lotMeta.zoning||'zoning unknown')+' · press Build it once you pick a plan.'}
 catch{$('pjFillMsg').textContent='Created the project; the LOJIC address lookup did not answer. Press Pull lot from LOJIC to retry.'}
 renderProjects();
};

/* ---------- Cottage Duplex study (2303 W Chestnut) ---------- */
function studyFor(){return String(s.lotMeta?.parcel||'').toUpperCase()==='001C01000000'?{name:'Cottage Duplex',plan:'52401WM',img:'cottage/assets/duplex-1-street.jpg',page:'cottage/index.html',sub:'Two homes · 992 heated sq ft · 32′ × 33′ envelope · your saved site study'}:null}
function renderStudy(){
 const el=$('pjStudy'),st=studyFor();if(!el)return;el.hidden=!st;if(!st)return;
 el.innerHTML='<img alt="Cottage Duplex street elevation" src="'+st.img+'"><div><small>Design study · '+st.plan+'</small><b>'+st.name+'</b><span class="minor">'+st.sub+'</span><button class="primary" id="pjStudyOpen">Original Cottage study</button></div>';
 el.querySelector('img').onerror=()=>{el.querySelector('img').remove()};
 $('pjStudyOpen').onclick=()=>{
  if(location.protocol==='file:'){pmOpen('Cottage Duplex',Object.assign(document.createElement('p'),{textContent:'The 3D study needs the app to be served (Start Planmill on localhost, or open Planmill in Claude). The single downloaded file cannot load it.'}),[pmBtn('Close',true,()=>pmClose(null))]);return}
  const w=document.createElement('div');w.className='cinewrap';
  const f=document.createElement('iframe');f.title='Cottage Duplex';f.src=st.page;f.allowFullscreen=true;
  const warn=setTimeout(()=>{w.replaceChildren(Object.assign(document.createElement('p'),{textContent:'The viewer did not load. Close and reopen to retry; your project is unchanged.'}))},11000);
  addEventListener('message',function onmsg(e){if(e.data==='cottage-open'){clearTimeout(warn);removeEventListener('message',onmsg)}});
  w.append(f);pmOpen('Cottage Duplex · '+(s.lotMeta.address||s.title),w,[pmBtn('Back to project',true,()=>pmClose(null))],true);
 };
}
const _rpStudy=renderProjects;renderProjects=function(){_rpStudy();renderStudy();};

/* ---------- wiring ---------- */
document.querySelector('[data-page=deal]').addEventListener('click',renderDeal);
document.querySelector('[data-page=findlots]').addEventListener('click',()=>{if(flLast)renderFindLots();else if(!$('flOwner').value)$('flOwner').value='LANDBANK'});
$('pjDeal').onclick=()=>{document.querySelector('[data-page=deal]').click()};
renderStudy();

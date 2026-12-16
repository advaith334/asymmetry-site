const el = id => document.getElementById(id);
const form=el('request');
const mode=document.documentElement.dataset.search;
const sample=mode==='examples';
const snapshot=mode==='snapshot';
if(!sample){
  el('intro').textContent=snapshot?'Local snapshot · Stock and prices unverified':'Search Target listings';
  el('notice').textContent=snapshot?'Development only · Historical data':'Check stock and price at Target before buying.';
  el('source').replaceChildren(new Option('Target','target',true,true));
  el('query').defaultValue=snapshot?'Sheet set':'Wireless headphones';
  if(snapshot)document.querySelectorAll('.examples button').forEach((b,i)=>b.textContent=['Sheet set','Necklace','Hot cocoa'][i]);
}
const historyKey='asym-search-v2-'+mode;
let tab='results', response, last;
const fields=['query','source','min','price','limit'];
const values=()=>Object.fromEntries(fields.map(k=>[k,el(k).value]));
function validate(){
  el('query').setCustomValidity(el('query').value.trim() ? '' : 'Enter a query.');
  el('price').setCustomValidity(el('price').valueAsNumber < el('min').valueAsNumber ? 'Maximum must be at least the minimum.' : '');
  return form.checkValidity();
}
function request(){
  const body={mode:'unified',query:el('query').value.trim(),limit:Number(el('limit').value)};
  body.sources=el('source').value?[el('source').value]:['google_shopping','amazon'];
  if(body.sources[0]==='target')body.maxChargeMicros=0;
  if(el('min').value) body.minPrice=Math.round(Number(el('min').value)*100);
  if(el('price').value) body.maxPrice=Math.round(Number(el('price').value)*100);
  return body;
}
function code(){
  const json=JSON.stringify(request(),null,2);
  const url='/v1/search';
  switch(el('language').value){
    case 'MCP': return JSON.stringify({jsonrpc:'2.0',id:1,method:'tools/call',params:{name:'search_products',arguments:request()}},null,2);
    case 'JavaScript': return `const response = await fetch(process.env.ASYM_BASE_URL + "${url}", {
  method: "POST",
  headers: {
    "Authorization": "Bearer " + process.env.ASYM_API_KEY,
    "Content-Type": "application/json"
  },
  body: JSON.stringify(${json})
});
console.log(await response.json());`;
    case 'Python': return `import os, requests

r = requests.post(
    os.environ["ASYM_BASE_URL"] + "${url}",
    headers={"Authorization": "Bearer " + os.environ["ASYM_API_KEY"]},
    json=${json},
    timeout=50
)
print(r.json())`;
    default: return [
      'curl "$ASYM_BASE_URL/v1/search"',
      '  -H "Authorization: Bearer $ASYM_API_KEY"',
      "  -H 'Content-Type: application/json'",
      "  -d '"+json.replaceAll("'","'\\''")+"'"
    ].join(' '+String.fromCharCode(92,10));
  }
}
let recent=[];
try {
  const items=JSON.parse(sessionStorage.getItem(historyKey));
  if(Array.isArray(items)) recent=items.filter(v=>fields.every(k=>typeof v?.[k]==='string')).slice(0,10);
} catch {}
function save(){
  try { sessionStorage.setItem(historyKey,JSON.stringify(recent)) } catch {}
}
function node(tag,text,cls=''){
  const n=document.createElement(tag);
  n.className=cls;
  n.textContent=text;
  return n;
}
function listingRows(){
  if(pending||failure)return;
  const products=response.products.slice();
  if(el('sort').value!=='rank') products.sort((a,b)=>(a.price.amount-b.price.amount)*(el('sort').value==='asc'?1:-1));
  const list=el('results');
  list.replaceChildren();
  const max=Math.max(...products.map(p=>p.price.amount));
  products.forEach((p,i)=>{
    const item=node('details','','item'), row=node('summary','');
    const name=node('div','');
    name.append(node('strong',p.title),node('small',p.merchantName+(sample?' · Example':p.available===true?' · In stock at '+new Date(p.observedAt).toLocaleTimeString():' · Stock unknown')));
    const amount=node('span','$'+(p.price.amount/100).toFixed(2),'amount');
    amount.style.setProperty('--width',100*p.price.amount/max+'%');
    row.append(node('span',String(i+1).padStart(2,'0'),'rank'),name,amount);
    const link=node('a','View on Target ↗','merchant-link');
    link.target='_blank';
    link.rel='noopener noreferrer';
    if(/^https:\/\/www\.target\.com\/p\//.test(p.url)) link.href=p.url;
    item.append(row);
    if(link.hasAttribute('href'))item.append(link);
    item.append(node('pre',JSON.stringify(p,null,2)));
    list.append(item);
  });
  if(!products.length) list.append(node('p','No matches. Try a different query or reset the filters.','empty'));
}
function render(){
  const coding=tab==='code', historyView=tab==='history', raw=coding||tab==='json';
  const dirty=fields.some(k=>last[k]!==el(k).value);
  document.querySelectorAll('[data-view]').forEach(b=>b.setAttribute('aria-pressed',String(tab===b.dataset.view)));
  el('results').hidden=el('sort').hidden=tab!=='results';
  el('text').hidden=el('copy').hidden=!raw;
  el('language').hidden=!coding;
  el('clear').hidden=el('history').hidden=!historyView;
  el('copy').textContent='Copy';
  el('copy').disabled=coding&&!validate();
  el('status').textContent=coding?(el('language').value==='MCP'?'POST /v1/mcp':'API key required'):historyView?'Recent requests in this tab':
    pending?'Searching…':failure?'Search unavailable':dirty?'Showing last run · Run to update':response.products.length+(sample?(response.products.length===1?' example':' examples'):' results · '+elapsed+' ms');
  if(raw) el('text').textContent=coding?(el('copy').disabled?'Check your query, prices and limit.':code()):JSON.stringify(response,null,2);
  if(historyView){
    el('history').replaceChildren();
    recent.forEach(v=>{
      const b=node('button',v.query);
      b.append(node('small',(v.source||'Google Shopping + Amazon')+' · $'+(v.min||0)+'–'+(v.price?'$'+v.price:'∞')+' · Limit '+v.limit));
      b.onclick=()=>restore(v);
      el('history').append(b);
    });
    if(!recent.length) el('history').append(node('p','Run a search to save it here.','empty'));
  }
}
let pending=false, failure='', elapsed=0, active, expiry;
function expire(){
  if(!response)return;
  if(!sample&&!snapshot&&response.products?.some(p=>!(Date.parse(p.observedAt)+300000>Date.now()))){
    response={products:[],error:'Inventory expired'};
    failure='Inventory expired. Run again to refresh.';
    el('results').replaceChildren(node('p',failure,'empty'));
    render();
  }
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)expire()});
async function search(body,controller){
  if(sample)return (await import('./examples.js')).examples(body);
  const timer=setTimeout(()=>controller.abort(),6000);
  try{
    const r=await fetch('/playground/search',{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify(body),redirect:'error',signal:controller.signal});
    if(!r.ok)throw Error(r.status===429?'Search limit reached. Try again later.':'Search unavailable. Try again later.');
    const data=await r.json();
    if(!Array.isArray(data.products)||data.products.some(p=>p.source!=='target'||typeof p.title!=='string'||!Number.isSafeInteger(p.price?.amount)||(!snapshot&&p.available!==true)))throw Error('Invalid response');
    return data;
  }finally{clearTimeout(timer)}
}
async function run(remember=true){
  last=values();
  clearTimeout(expiry);
  active?.abort();
  const controller=active=new AbortController();
  const started=performance.now();
  pending=true;failure='';tab='results';response={products:[]};
  el('results').replaceChildren(node('p',sample?'Loading examples…':'Searching Target…','empty'));
  render();
  try{
    const data=await search(request(),controller);
    if(controller!==active)return;
    response=data;
    elapsed=Math.round(performance.now()-started);
  }catch(error){
    if(controller!==active)return;
    failure=error.message.startsWith('Search ')?error.message:'Could not reach search. Please retry.';
    response={error:failure,products:[]};
    el('results').replaceChildren(node('p',failure,'empty'));
    pending=false;render();return;
  }
  pending=false;
  if(remember){
    recent=[last,...recent.filter(v=>fields.some(k=>v[k]!==last[k]))].slice(0,10);
    save();
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
      document.querySelectorAll('.stack img').forEach((n,i)=>n.animate([{translate:'0 0'},{translate:'0 -9px'},{translate:'0 0'}],{duration:380,delay:i*65}));
  }
  listingRows();
  if(!sample&&!snapshot&&response.products.length){
    const until=Math.min(...response.products.map(p=>Date.parse(p.observedAt)+300000));
    expiry=setTimeout(expire,Math.max(0,until-Date.now()+10));
  }
  render();
  if(remember&&matchMedia('(max-width:800px)').matches)document.querySelector('.output').scrollIntoView();
}
function restore(v,remember=true){
  HTMLFormElement.prototype.reset.call(form);
  for(const k of fields) if(typeof v[k]==='string') el(k).value=v[k];
  if(!validate()||fields.some(k=>el(k).value.length>500)||el('source').selectedIndex<0){HTMLFormElement.prototype.reset.call(form);validate()}
  if(!remember&&!sample&&!snapshot){
    active?.abort();active=null;clearTimeout(expiry);
    pending=false;failure='';last=values();response={products:[]};tab='results';
    el('results').replaceChildren(node('p','Run a search to see current listings.','empty'));
    render();return;
  }
  run(remember);
}
form.onsubmit=e=>{e.preventDefault();if(validate())run()};
form.oninput=()=>{validate();render()};
el('reset').onclick=()=>restore({},false);
document.querySelectorAll('.examples button').forEach(b=>b.onclick=()=>{el('query').value=b.textContent;validate();form.requestSubmit()});
document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>{tab=b.dataset.view;render()});
el('clear').onclick=()=>{recent=[];save();render()};
el('sort').onchange=listingRows;
el('language').onchange=render;
el('copy').onclick=async()=>{
  try{await navigator.clipboard.writeText(el('text').textContent);el('copy').textContent='Copied'}
  catch{getSelection().selectAllChildren(el('text'));el('copy').textContent='Selected'}
};
el('share').onclick=async()=>{
  if(!validate()){form.reportValidity();return}
  const link=location.origin+location.pathname+'#'+new URLSearchParams(values());
  const label=el('share').querySelector('span');
  try{await navigator.clipboard.writeText(link);label.textContent='Link copied';setTimeout(()=>label.textContent='Copy request link',1800)}
  catch{prompt('Copy request link',link)}
};
document.addEventListener('keydown',e=>{if((e.metaKey||e.ctrlKey)&&e.key==='Enter'){e.preventDefault();form.requestSubmit()}});
if(!navigator.platform.includes('Mac'))document.querySelector('kbd').textContent='Ctrl ↵';
function loadLink(){restore(Object.fromEntries(new URLSearchParams(location.hash.slice(1))),false)}
addEventListener('hashchange',()=>{if(location.hash!=='#main')loadLink()});
loadLink();

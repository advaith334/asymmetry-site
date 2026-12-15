// Fictional products for the public, offline sandbox. No account data or network calls.
const el = id => document.getElementById(id);
const inventory = {
  'Wireless headphones': ['Studio One','Forma ANC','Arc Mini','Mono Pro','Field Audio'],
  'Running shoes': ['Tempo 3','Sprint LT','Everyday Runner','Road 02','Trail One'],
  'Desk lamp': ['Orbit','Task 01','Studio Mini','Pivot','Linear']
};
const prices = [[189,204,99,239,149],[115,88,129,175,95],[59,85,45,120,99]];
const stores = ['Northline','Amazon','Arc Supply','Amazon','Forma'];
const catalog = Object.entries(inventory).flatMap(([type,names],i) => names.map((name,j) => ({
  id: 'sample-'+i+j, title: name+' · '+type, merchantId: j%2 ? 'amazon':'google_shopping',
  merchantName: stores[j], price:{amount:prices[i][j]*100,currency:'USD'}
})));
const form=el('request');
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
  if(el('min').value) body.minPrice=Math.round(Number(el('min').value)*100);
  if(el('price').value) body.maxPrice=Math.round(Number(el('price').value)*100);
  return body;
}
function code(){
  const json=JSON.stringify(request(),null,2);
  const url='/v1/search';
  switch(el('language').value){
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
  const items=JSON.parse(sessionStorage.getItem('searchHistory'));
  if(Array.isArray(items)) recent=items.filter(v=>fields.every(k=>typeof v?.[k]==='string')).slice(0,10);
} catch {}
function save(){
  try { sessionStorage.setItem('searchHistory',JSON.stringify(recent)) } catch {}
}
function node(tag,text,cls=''){
  const n=document.createElement(tag);
  n.className=cls;
  n.textContent=text;
  return n;
}
function listingRows(){
  const products=response.products.slice();
  if(el('sort').value!=='rank') products.sort((a,b)=>(a.price.amount-b.price.amount)*(el('sort').value==='asc'?1:-1));
  const list=el('results');
  list.replaceChildren();
  const max=Math.max(...products.map(p=>p.price.amount));
  products.forEach((p,i)=>{
    const item=node('details','','item'), row=node('summary','');
    const name=node('div','');
    name.append(node('strong',p.title),node('small',p.merchantName+' · '+(p.merchantId==='amazon'?'Marketplace':'Google Shopping')));
    const amount=node('span','$'+(p.price.amount/100).toFixed(2),'amount');
    amount.style.setProperty('--width',100*p.price.amount/max+'%');
    row.append(node('span',String(i+1).padStart(2,'0'),'rank'),name,amount);
    item.append(row,node('pre',JSON.stringify(p,null,2)));
    list.append(item);
  });
  if(!products.length) list.append(node('p','No sample matches. Try headphones, running shoes or a desk lamp, or reset the filters.','empty'));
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
  el('status').textContent=coding?'Live API · Charges may apply':historyView?'Recent requests in this tab':
    dirty?'Showing last run · Run to update':response.products.length+' sample listings';
  if(raw) el('text').textContent=coding?(el('copy').disabled?'Check your query, prices and limit.':code()):JSON.stringify(response,null,2);
  if(historyView){
    el('history').replaceChildren();
    recent.forEach(v=>{
      const b=node('button',v.query);
      b.append(node('small',(v.source||'All sources')+' · $'+(v.min||0)+'–'+(v.price?'$'+v.price:'∞')+' · Limit '+v.limit));
      b.onclick=()=>restore(v);
      el('history').append(b);
    });
    if(!recent.length) el('history').append(node('p','Run a search to save it here.','empty'));
  }
}
function run(remember=true){
  last=values();
  const body=request(), counts={};
  const terms=body.query.toLowerCase().split(/\s+/);
  const products=catalog.filter(p=>{
    if(body.sources && !body.sources.includes(p.merchantId))return false;
    if(p.price.amount>(body.maxPrice??Infinity)||p.price.amount<(body.minPrice??0))return false;
    if(!terms.every(t=>(p.title+' '+p.merchantName).toLowerCase().includes(t)))return false;
    counts[p.merchantId]=(counts[p.merchantId]||0)+1;
    return counts[p.merchantId]<=body.limit;
  });
  response={mode:'unified',page:1,products,errors:[],providerCalls:0,cost:{upstreamMicros:0,chargeMicros:0}};
  if(remember){
    recent=[last,...recent.filter(v=>fields.some(k=>v[k]!==last[k]))].slice(0,10);
    save();
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
      document.querySelectorAll('.stack img').forEach((n,i)=>n.animate([{translate:'0 0'},{translate:'0 -9px'},{translate:'0 0'}],{duration:380,delay:i*65}));
  }
  tab='results';
  listingRows();
  render();
  if(remember&&matchMedia('(max-width:800px)').matches)document.querySelector('.output').scrollIntoView();
}
function restore(v,remember=true){
  HTMLFormElement.prototype.reset.call(form);
  for(const k of fields) if(typeof v[k]==='string') el(k).value=v[k];
  if(!validate()||el('query').value.length>500||el('source').selectedIndex<0){HTMLFormElement.prototype.reset.call(form);validate()}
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

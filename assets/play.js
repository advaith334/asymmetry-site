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
let tab='results', response;
function request(){
  const body={mode:'unified',query:el('query').value.trim(),limit:Number(el('limit').value)};
  if(el('source').value) body.sources=[el('source').value];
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
function render(){
  document.querySelectorAll('[data-view]').forEach(b=>b.setAttribute('aria-pressed',String(tab===b.dataset.view)));
  el('results').hidden=tab!=='results';
  el('raw').hidden=tab==='results';
  el('language').hidden=tab!=='code';
  el('copy').textContent='Copy';
  el('status').textContent=tab==='code'?'Set ASYM_BASE_URL and ASYM_API_KEY to use the live API. Live calls may cost money.':
    response.products.length+' sample results · $0.00 charged';
  el('text').textContent=tab==='code'?code():JSON.stringify(response,null,2);
}
function search(){
  const body=request(), counts={};
  const terms=body.query.toLowerCase().split(/\s+/).filter(Boolean);
  const products=catalog.filter(p=>{
    if(body.sources && !body.sources.includes(p.merchantId))return false;
    if(p.price.amount>(body.maxPrice??Infinity))return false;
    if(!terms.length || !terms.every(t=>(p.title+' '+p.merchantName).toLowerCase().includes(t)))return false;
    counts[p.merchantId]=(counts[p.merchantId]||0)+1;
    return counts[p.merchantId]<=body.limit;
  });
  response={mode:'unified',page:1,products,errors:[],providerCalls:0,cost:{upstreamMicros:0,chargeMicros:0}};
  el('results').replaceChildren();
  products.forEach((p,i)=>{
    const row=document.createElement('div');
    row.className='item';
    row.innerHTML='<span class="rank"></span><div><strong></strong><small></small></div><span class="amount"></span>';
    row.querySelector('.rank').textContent=String(i+1).padStart(2,'0');
    row.querySelector('strong').textContent=p.title;
    row.querySelector('small').textContent=p.merchantName+' · '+(p.merchantId==='amazon'?'Marketplace':'Google Shopping');
    row.querySelector('.amount').textContent='$'+(p.price.amount/100).toFixed(2);
    el('results').append(row);
  });
  if(!products.length)el('results').textContent='No sample matches. Try headphones, running shoes or a desk lamp, or reset your filters.';
  render();
}
form.onsubmit=e=>{
  e.preventDefault();
  if(!el('query').value.trim()){el('query').focus();return}
  tab='results';search();
  if(matchMedia('(max-width:800px)').matches)document.querySelector('.output').scrollIntoView();
};
form.oninput=()=>{ if(tab==='code')render();else el('status').textContent='Run search to update results.' };
form.onreset=()=>setTimeout(()=>{tab='results';search()});
document.querySelectorAll('.examples button').forEach(b=>b.onclick=()=>{el('query').value=b.textContent;form.requestSubmit()});
document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>{tab=b.dataset.view;search()});
el('language').onchange=render;
el('copy').onclick=async()=>{
  try{await navigator.clipboard.writeText(el('text').textContent);el('copy').textContent='Copied'}
  catch{getSelection().selectAllChildren(el('text'));el('copy').textContent='Selected'}
};
document.addEventListener('keydown',e=>{if((e.metaKey||e.ctrlKey)&&e.key==='Enter'){e.preventDefault();form.requestSubmit()}});
if(!navigator.platform.includes('Mac'))document.querySelector('kbd').textContent='Ctrl ↵';
search();

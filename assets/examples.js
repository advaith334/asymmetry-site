// Offline walkthrough only. No URLs, customer data, credentials, or network requests.
export function examples(body) {
  const inventory = [
    ['Wireless headphones','Studio One','Forma ANC','Arc Mini','Mono Pro','Field Audio'],
    ['Running shoes','Tempo 3','Sprint LT','Everyday Runner','Road 02','Trail One'],
    ['Desk lamp','Orbit','Task 01','Studio Mini','Pivot','Linear'],
    ['Sheet set','Cotton twin','Linen queen','Percale king','Blue stripe','Classic full'],
    ['Necklace','Silver chain','Gold pendant','Mini pearl','Rose charm','Paperclip'],
    ['Hot cocoa','Dark chocolate','Vanilla','Classic','Peppermint','Caramel']
  ];
  const prices=[[189,204,99,239,149],[115,88,129,175,95],[59,85,45,120,99],[35,69,99,49,39],[35,61,84,51,24],[6,4,5,8,7]];
  const words=body.query.toLowerCase().split(/\s+/);
  const products=[];
  for(const source of body.sources) {
    const merchantName={amazon:'Amazon',google_shopping:'Google Shopping',target:'Target'}[source];
    const matches=[];
    inventory.forEach(([type,...names],i)=>names.forEach((name,j)=>{
      if(source!=='target' && (source==='amazon')!==Boolean(j%2))return;
      const title=name+' · '+type;
      const amount=prices[i][j]*100;
      if(amount<(body.minPrice??0)||amount>(body.maxPrice??Infinity)||!words.every(w=>title.toLowerCase().includes(w)))return;
      matches.push({id:'example-'+source+'-'+i+j,title,source,merchantId:source,merchantName,price:{amount,currency:'USD'}});
    }));
    products.push(...matches.slice(0,body.limit));
  }
  return {example:true,mode:'unified',page:1,sources:body.sources,products,errors:[],providerCalls:0,cost:{upstreamMicros:0,chargeMicros:0}};
}

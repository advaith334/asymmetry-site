// The sample search has four filters. Each rank leaves the field once.
// All positions derive from scroll, so reversing restores the same listings.
(() => {
  const one = selector => document.querySelector(selector);
  const scene = one('.selection');
  const stage = one('.selection-stage');
  const canvas = one('#field');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const checks = [...document.querySelectorAll('.criteria li')];
  const paper = one('.printer');
  const range = one('.range');
  const lines = [...document.querySelectorAll('.type-line')];
  const count = one('#remaining');
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  const pin = matchMedia('(min-height:680px)');
  const clamp = x => Math.max(0,Math.min(1,x));
  function ease(x) {
    const t = clamp(x);
    return t*t*(3-2*t);
  }
  const metal = ctx.createLinearGradient(-26,-10,26,14);
  metal.addColorStop(0,'#f9faf8');
  metal.addColorStop(.48,'#b6bdbb');
  metal.addColorStop(1,'#909794');
  const tiles = Array.from({length:96},(_,id)=>({
    x:id%12-5.5, y:Math.floor(id/12)-3.5,
    rank:id
  }));
  // Seeded shuffle avoids diagonal bands and keeps reverse scrubbing deterministic.
  let seed=77;
  for(let i=95;i>0;i--){
    seed=(Math.imul(1664525,seed)+1013904223)>>>0;
    const j=Math.floor((seed/4294967296)*(i+1));
    [tiles[i].rank,tiles[j].rank]=[tiles[j].rank,tiles[i].rank];
  }
  // Keep the chosen listing near the center of the composition.
  const winner=tiles[54];
  tiles.find(t=>t.rank===95).rank=winner.rank;
  winner.rank=95;
  const diamond = new Path2D('M-27 0L0 -14L27 0L0 14Z');
  const sides = new Path2D('M-27 0V6L0 20L27 6V0L0 14Z');
  const steps=[96,52,24,9,1];
  function field(p) {
    const phase=clamp((p-.04)/.83)*4;
    const index=Math.min(3,Math.floor(phase));
    const left=steps[index]+(steps[index+1]-steps[index])*ease(phase-index);
    count.textContent=String(Math.round(left)).padStart(2,'0');
    checks.forEach((li,i)=>li.style.setProperty('--done',ease((phase-i)*1.3)));
    const match=ease((p-.76)/.21);
    stage.style.setProperty('--match',match);
    ctx.setTransform(2,0,0,2,600,460);
    ctx.clearRect(-300,-230,600,460);
    const zoom=.9+.1*p;
    ctx.scale(zoom,zoom);
    const pos=t=>[(t.x-t.y)*30-30*match,(t.x+t.y)*16];
    // A faint footprint stays in place as each metal tile falls away.
    for (const t of tiles) {
      ctx.save();
      ctx.translate(...pos(t));
      ctx.strokeStyle='#ffffff24';
      ctx.stroke(diamond);
      ctx.restore();
    }
    function drawTile(t) {
      const [x,y]=pos(t);
      const drop=ease(96-left-t.rank);
      if(drop===1)return;
      ctx.save();
      ctx.translate(x,y+drop*58-56*match*(t===winner));
      ctx.globalAlpha=1-drop;
      if(t===winner && match){
        ctx.strokeStyle='#83f6c8';
        ctx.setLineDash([3,4]);
        ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(0,56*match);ctx.stroke();
        ctx.scale(1+match*1.3,1+match*1.3);
        ctx.shadowBlur=32*match;
        ctx.shadowColor='#16ec8b80';
      }
      ctx.fillStyle=t===winner?'#008455':'#495051';
      ctx.fill(sides);
      ctx.fillStyle=t===winner?'#72f4b6':metal;
      ctx.fill(diamond);
      ctx.restore();
    }
    for(const t of tiles)if(t!==winner)drawTile(t);
    drawTile(winner);
  }
  let frame=0,last=-1;
  function update(){
    frame=0;
    const h=innerHeight;
    const rect=scene.getBoundingClientRect();
    const receipt=paper.getBoundingClientRect();
    const strip=range.getBoundingClientRect();
    const p=motion.matches && pin.matches ? clamp((64-rect.top)/Math.max(1,rect.height-stage.offsetHeight)):1;
    if(p!==last){field(p);last=p}
    paper.style.setProperty('--printed',motion.matches?ease((h-receipt.top)/(receipt.height*.95)):1);
    const progress=clamp((h-strip.top)/(h+strip.height));
    lines.forEach((line,i)=>{
      const travel=Math.min(740,innerWidth*.68);
      const offset=(i?1-progress:progress)*travel;
      line.style.transform=motion.matches?'translate3d('+(-offset)+'px,0,0)':'';
    });
  }
  function queue(){if(!frame)frame=requestAnimationFrame(update)}
  function setup(){
    document.documentElement.classList.toggle('journey-motion',motion.matches && pin.matches);
    last=-1;
    queue();
  }
  motion.addEventListener('change',setup);
  pin.addEventListener('change',setup);
  addEventListener('resize',setup);
  addEventListener('pageshow',setup);
  addEventListener('scroll',queue,{passive:true});
  setup();
})();

// Every transform is a function of scroll position, including reverse scroll.
(() => {
  const stage=document.querySelector('.hero-scroll');
  const sticky=stage.querySelector('.hero-sticky');
  const chapters=[...stage.querySelectorAll('.chapter')];
  const layers=[...stage.querySelectorAll('.plate')].map(group=>({
    group, plane:group.querySelector('.plane'), label:group.querySelector('.callout'),
    detail:group.querySelector('.detail'), beam:group.querySelector('.beam')
  }));
  // Reveal each transparent studio pass only after it has loaded. The
  // inverse isometric projection keeps the beveled edges aligned with the grid.
  layers.forEach(({plane})=>{
    const image=plane.querySelector('.render');
    image.onload=()=>{
      image.setAttribute('opacity','1');
      plane.querySelector('.vector').setAttribute('opacity','0');
    };
    image.setAttribute('href',image.dataset.src);
  });
  const grid=stage.querySelector('#back-grid');
  const packet=stage.querySelector('#packet');
  const rails=stage.querySelector('#rails');
  const tracks=[-1,0,1].map(()=>{
    const path=document.createElementNS('http://www.w3.org/2000/svg','path');
    rails.append(path);
    return path;
  });
  const preference=matchMedia('(prefers-reduced-motion:no-preference) and (min-height:650px)');
  const clamp=x=>Math.min(1,Math.max(0,x));
  const ramp=(p,a,b)=>{const t=clamp((p-a)/(b-a));return t*t*(3-2*t)};
  const move=(node,x,y)=>node.setAttribute('transform','translate('+x+' '+y+')');
  let frame=0,previous=-1;
  function draw(){
    frame=0;
    const p=preference.matches?clamp((64-stage.getBoundingClientRect().top)/Math.max(1,stage.offsetHeight-sticky.offsetHeight)):0;
    if(p===previous)return;
    previous=p;
    sticky.style.setProperty('--progress',.05+.95*p);
    const open=ramp(p,0,.31), close=ramp(p,.72,.99);
    const spread=open-close;
    const orbit=Math.sin(p*Math.PI*2)*spread;
    const sweep=ramp(p,.16,.84);
    move(grid,-26*orbit,-45*p);
    grid.style.opacity=.25+.65*spread;
    const points=layers.map(({group,plane,label,detail,beam},i)=>{
      const depth=i-1;
      const x=203+orbit*(i*16-14)+spread*depth*9;
      const y=255-depth*(94+49*open-119*close)-orbit*(i+1)*6;
      const angle=Math.PI/4+orbit*(.1+i*.07);
      const scale=1+spread*(i-1)*.035;
      const c=Math.cos(angle)*scale,s=Math.sin(angle)*scale;
      move(group,x,y);
      plane.setAttribute('transform',`matrix(${c} ${s*.48} ${-s} ${c*.48} 0 0)`);
      const anchor=128*(c+s);
      const dy=128*(s-c)*.48;
      move(label,anchor-181,dy);
      label.style.opacity=1-ramp(p,.75,.89)*(i===2?0:1);
      const focus=ramp(p,.12+i*.23,.23+i*.23)-ramp(p,.35+i*.23,.48+i*.23);
      detail.style.opacity=focus;
      move(beam,-130+340*ramp(p,.15+i*.23,.43+i*.23),0);
      return {x,y};
    });
    tracks.forEach((path,i)=>path.setAttribute('d',points.map(({x,y},j)=>(j?'L':'M')+(x+(i-1)*120)+' '+y).join(' ')));
    rails.style.opacity=spread*.7;
    const t=sweep*2, a=points[t<1?0:1], b=points[t<1?1:2], f=t<1?t:t-1;
    move(packet,a.x+(b.x-a.x)*f,a.y+(b.y-a.y)*f);
    packet.style.opacity=ramp(p,.12,.18)-ramp(p,.84,.9);
    const blend=ramp(p,.1,.22)+ramp(p,.39,.51)+ramp(p,.68,.8);
    chapters.forEach((el,i)=>{
      const distance=i-blend;
      el.style.opacity=clamp(1-Math.abs(distance)*1.15);
      el.style.transform='translateY('+distance*110+'%)';
      el.setAttribute('aria-hidden',String(Math.round(blend)!==i));
    });
  }
  function queue(){if(!frame)frame=requestAnimationFrame(draw)}
  function sync(){document.documentElement.classList.toggle('scrub',preference.matches);previous=-1;queue()}
  preference.addEventListener('change',sync);
  addEventListener('resize',sync);
  addEventListener('scroll',queue,{passive:true});
  addEventListener('pageshow',sync);
  sync();
})();

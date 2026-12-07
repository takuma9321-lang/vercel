(()=>{
const $=s=>document.querySelector(s),pad=n=>String(n).padStart(2,'0');
const rm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const fine=matchMedia('(hover:hover) and (pointer:fine)').matches;
const items=[...document.querySelectorAll('.gallery-item')];
if(!items.length)return;
const N=items.length;
let lightOn=true,corOn=false,mainVis=true;
let px=innerWidth/2,py=innerHeight/2,lx=px,ly=py;

// ---- control bar
const bar=document.createElement('div');bar.className='gx-bar';
bar.innerHTML='<button data-a="grid" class="on">Grid</button><button data-a="cor">Corridor</button><i class="sep"></i><button data-a="light" class="lt on">Light</button><button data-a="shot"><span style="color:#e5484d">●</span> Shutter</button>';
document.body.append(bar);
const bGrid=bar.querySelector('[data-a=grid]'),bCor=bar.querySelector('[data-a=cor]');

// ---- 1. light: dark gallery lit only around the cursor
const lt=document.createElement('div');lt.className='gx-light on';document.body.append(lt);
if(!fine)lt.style.setProperty('--r','58vw');
const upLight=()=>lt.classList.toggle('on',lightOn&&mainVis&&!corOn);
new IntersectionObserver(e=>{mainVis=e[0].isIntersecting;upLight()}).observe($('main'));

// ---- 3. shutter: random photo
const deck=[];let ac;
const snd=()=>{try{
  ac=ac||new(window.AudioContext||window.webkitAudioContext)();
  const burst=t=>{const n=ac.sampleRate*.04|0,b=ac.createBuffer(1,n,ac.sampleRate),d=b.getChannelData(0);
    for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*(1-i/n)**3;
    const s=ac.createBufferSource(),g=ac.createGain();g.gain.value=.2;s.buffer=b;s.connect(g);g.connect(ac.destination);s.start(ac.currentTime+t)};
  burst(0);burst(.07);
}catch(e){}};
const fl=document.createElement('div');fl.className='gx-flash';document.body.append(fl);
const shot=(tries=0)=>{
  if(window.lbOpen)return;
  if(!deck.length){
    for(let i=0;i<N;i++)deck.push(i);
    for(let i=N-1;i>0;i--){const j=Math.random()*(i+1)|0;[deck[i],deck[j]]=[deck[j],deck[i]]}
  }
  const i=deck.pop(),im=items[i].querySelector('img');
  if(im.complete&&!im.naturalWidth&&tries<5)return shot(tries+1); // skip broken images
  snd();
  if(!rm)fl.animate([{opacity:0},{opacity:.6,offset:.12},{opacity:0}],{duration:420,easing:'ease-out'});
  setTimeout(()=>items[i].click(),rm?0:150);
};

// ---- 5. corridor
const cor=document.createElement('div');cor.className='cor3d';cor.setAttribute('data-lenis-prevent','');
cor.innerHTML='<div class="stage"><div class="world"></div></div><p class="cor-hint">Scroll / Drag</p>';
document.body.append(cor);
const stage=cor.querySelector('.stage'),world=cor.querySelector('.world'),hint=cor.querySelector('.cor-hint');
const STEP=360,END=N*STEP+500,frames=[];
let built=false,pos=0,tgt=0,sx=0,sy=0,tsx=0,tsy=0;
const go=d=>{tgt=Math.max(0,Math.min(END,tgt+d));hint.classList.add('gone')};
const load=f=>{
  f.loaded=1;
  const im=new Image();im.decoding='async';im.alt='';
  im.onerror=()=>{if(im.dataset.f)f.classList.add('bad');else{im.dataset.f=1;im.src=im.src.replace('.webp','.jpg')}};
  im.src=f._src;f.append(im);
};
const build=()=>{
  built=true;
  const X=Math.min(Math.max(innerWidth*.42,230),440);
  items.forEach((it,i)=>{
    const f=document.createElement('div'),left=i%2===0;
    f.className='cf';f.dataset.i=i;f.dataset.n=`REC / ${pad(i+1)}`;
    f.z=-(i*STEP)-600;f._src=it.querySelector('img').src;
    f.style.transform=`translate3d(${left?-X:X}px,0,${f.z}px) rotateY(${left?90:-90}deg) translate(-50%,-50%)`;
    frames.push(f);world.append(f);
  });
  const end=document.createElement('div');end.className='cend';end.z=-(N*STEP+900);
  end.style.transform=`translate3d(0,0,${end.z}px) translate(-50%,-50%)`;
  end.innerHTML='<p>FRAGMENTS</p><span>END</span>';
  frames.push(end);world.append(end);
};
const upd=()=>{
  pos+=(tgt-pos)*.08;
  sx+=(tsx-sx)*.06;sy+=(tsy-sy)*.06;
  world.style.transform=`translate3d(0,0,${pos}px)`;
  stage.style.transform=`rotateX(${sy}deg) rotateY(${sx}deg)`;
  for(const f of frames){
    const r=f.z+pos,o=Math.max(0,Math.min(1,(r+4500)/3500,(450-r)/250));
    if(o<=0){if(f.vis!==0){f.style.visibility='hidden';f.vis=0}continue}
    if(!f.loaded&&f.classList.contains('cf'))load(f);
    if(f.vis!==1){f.style.visibility='visible';f.vis=1}
    f.style.opacity=o.toFixed(3);
  }
};
const setCor=on=>{
  corOn=on;if(on&&!built)build();
  cor.classList.toggle('on',on);bar.classList.toggle('cormode',on);
  bGrid.classList.toggle('on',!on);bCor.classList.toggle('on',on);
  document.documentElement.style.overflow=on?'hidden':'';
  if(on)hint.classList.remove('gone');
  upLight();
};

// input
let dn=0,dy=0,mv=0;
cor.addEventListener('wheel',e=>{e.preventDefault();go(e.deltaY*(e.deltaMode?32:1)*1.2)},{passive:false});
cor.addEventListener('pointerdown',e=>{dn=1;dy=e.clientY;mv=0});
addEventListener('pointerup',()=>{dn=0});
addEventListener('pointermove',e=>{
  if(fine){px=e.clientX;py=e.clientY}
  if(!corOn)return;
  if(dn){const d=e.clientY-dy;dy=e.clientY;mv+=Math.abs(d);go(-d*2.4)}
  if(fine&&!rm){tsx=(e.clientX/innerWidth-.5)*8;tsy=-(e.clientY/innerHeight-.5)*4}
},{passive:true});
cor.addEventListener('click',e=>{const f=e.target.closest('.cf');if(f&&mv<8)items[+f.dataset.i].click()});
addEventListener('keydown',e=>{
  if(!corOn||window.lbOpen)return;
  if(e.key==='Escape'){setCor(false);return}
  const d={ArrowDown:1,ArrowRight:1,PageDown:1,' ':1,ArrowUp:-1,ArrowLeft:-1,PageUp:-1}[e.key];
  if(d){e.preventDefault();go(d*STEP)}
},true);
document.addEventListener('click',e=>{if(corOn&&e.target.closest('#main-nav a[href^="#"]'))setCor(false)},true);

bar.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  const a=b.dataset.a;
  if(a==='grid')setCor(false);
  if(a==='cor')setCor(true);
  if(a==='light'){lightOn=!lightOn;b.classList.toggle('on',lightOn);upLight()}
  if(a==='shot')shot();
});

// one loop
const tick=()=>{
  if(corOn)upd();
  else if(fine&&lt.classList.contains('on')){
    lx+=(px-lx)*.15;ly+=(py-ly)*.15;
    lt.style.setProperty('--x',lx+'px');lt.style.setProperty('--y',ly+'px');
  }
  requestAnimationFrame(tick);
};
requestAnimationFrame(tick);
})();

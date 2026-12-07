(()=>{
const $=s=>document.querySelector(s),pad=n=>String(n).padStart(2,'0');
const rm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const fine=matchMedia('(hover:hover) and (pointer:fine)').matches;
const items=[...document.querySelectorAll('.gallery-item')];
if(!items.length)return;
const N=items.length;
let lightOn=false,corOn=false,mainVis=true;
let px=innerWidth/2,py=innerHeight/2,lx=px,ly=py;

// ---- control bar
const bar=document.createElement('div');bar.className='gx-bar';
bar.innerHTML='<button data-a="grid" class="on">Grid</button><button data-a="cor">Corridor</button><i class="sep"></i><button data-a="light" class="lt">Light</button><button data-a="shot"><span style="color:#e5484d">●</span> Shutter</button>';
document.body.append(bar);
const bGrid=bar.querySelector('[data-a=grid]'),bCor=bar.querySelector('[data-a=cor]');

// ---- 1. light: dark gallery lit only around the cursor
const lt=document.createElement('div');lt.className='gx-light';document.body.append(lt);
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
  if(tries>N)return;
  const i=deck.pop(),im=items[i].querySelector('img');
  if(items[i].classList.contains('gone')||(im.complete&&!im.naturalWidth))return shot(tries+1); // skip missing photos
  snd();
  if(!rm)fl.animate([{opacity:0},{opacity:.6,offset:.12},{opacity:0}],{duration:420,easing:'ease-out'});
  setTimeout(()=>items[i].click(),rm?0:150);
};

// ---- 5. corridor = museum walk: side-scrolling gallery wall, a pixel photographer walks along it
const cor=document.createElement('div');cor.className='cor3d';cor.setAttribute('data-lenis-prevent','');
cor.innerHTML='<div class="track"><div class="cf cend msign"><p>FRAGMENTS</p><span>PHOTO EXHIBITION</span></div></div><div class="walker"><canvas width="12" height="17"></canvas><i></i></div><p class="cor-hint">Scroll / Drag to walk</p>';
document.body.append(cor);
const track=cor.querySelector('.track'),hint=cor.querySelector('.cor-hint'),frames=[];
const cv=cor.querySelector('canvas'),cx=cv.getContext('2d');
const SPR={"idle": ["....DDDD....", "..DDDDDDDD..", ".DDDDDDDDDD.", ".DDDDDDDDDD.", ".DDWWWWWWDD.", ".DWWWKWWKWD.", ".DWWWKWWKWD.", "..WWWWWWWW..", "...WWWWWW...", "...GGGGGG...", "..GGKKKKRG..", "..GGKLLKGG..", "...GGGGGG...", "....D..D....", "....D..D....", "...DD..DD..."], "w1": ["....DDDD....", "..DDDDDDDD..", ".DDDDDDDDDD.", ".DDDDDDDDDD.", ".DDWWWWWWDD.", ".DWWWKWWKWD.", ".DWWWKWWKWD.", "..WWWWWWWW..", "...WWWWWW...", "...GGGGGG...", "..GGKKKKRG..", "..GGKLLKGG..", "...GGGGGG...", "...D...D....", "..D.....D...", ".DD.....DD.."], "w2": ["....DDDD....", "..DDDDDDDD..", ".DDDDDDDDDD.", ".DDDDDDDDDD.", ".DDWWWWWWDD.", ".DWWWKWWKWD.", ".DWWWKWWKWD.", "..WWWWWWWW..", "...WWWWWW...", "...GGGGGG...", "..GGKKKKRG..", "..GGKLLKGG..", "...GGGGGG...", "....DD......", "....D.D.....", "...DD.DD...."], "shot": ["....DDDD....", "..DDDDDDDD..", ".DDDDDDDDDD.", ".DDDDDDDDDD.", ".DDWWWWDDDD.", ".DWWWKKKKKL.", ".DWWWKKRKKL.", "..WWWKKKKKL.", "...WWWWWW...", "...GGGGGG...", "..GGGGGGG...", "...GGGGGG...", "...GGGGGG...", "....D..D....", "....D..D....", "...DD..DD..."]};
const PAL={D:'#4a4a4a',W:'#e8e8e8',G:'#9a9a9a',K:'#121212',R:'#e5484d',L:'#cfcfcf'};
let last='';
const draw=(n,dir,up)=>{
  const k=n+dir+up;if(k===last)return;last=k;
  cx.clearRect(0,0,12,17);cx.save();if(dir<0){cx.translate(12,0);cx.scale(-1,1)}
  SPR[n].forEach((row,y)=>{for(let x=0;x<12;x++){const c=row[x];if(c!=='.'){cx.fillStyle=PAL[c];cx.fillRect(x,y+1-up,1,1)}}});
  cx.restore();
};
let built=false,pos=0,tgt=0,minP=0,maxP=0,dir=1,walked=0,still=0,prev=0;
const clamp=v=>Math.max(minP,Math.min(maxP,v));
const live=()=>frames.filter(f=>!f.classList.contains('bad'));
const measure=()=>{
  for(const f of frames)f.c=f.offsetLeft+f.offsetWidth/2;
  const l=live();if(!l.length)return;
  minP=l[0].c-innerWidth/2;maxP=l[l.length-1].c-innerWidth/2;
  tgt=clamp(tgt);pos=clamp(pos);
};
const go=d=>{tgt=clamp(tgt+d);hint.classList.add('gone')};
const step=s=>{
  const mid=tgt+innerWidth/2,cs=live().map(f=>f.c);
  let i=0,b=1e9;cs.forEach((c,j)=>{const a=Math.abs(c-mid);if(a<b){b=a;i=j}});
  i=Math.max(0,Math.min(cs.length-1,i+s));tgt=clamp(cs[i]-innerWidth/2);hint.classList.add('gone');
};
const load=f=>{
  f.loaded=1;
  const im=new Image();im.decoding='async';im.alt='';
  im.onload=()=>{f.classList.add('ok');measure()};
  im.onerror=()=>{if(im.dataset.f){f.classList.add('bad');measure()}else{im.dataset.f=1;im.src=im.src.replace('.webp','.jpg')}};
  im.src=f._src;f.querySelector('.pic').append(im);
};
const build=()=>{
  built=true;frames.push(track.querySelector('.msign'));
  items.forEach((it,i)=>{
    if(it.classList.contains('gone'))return;
    const f=document.createElement('div');
    f.className='cf';f.dataset.i=i;f._src=it.querySelector('img').src;
    const r=parseFloat(it.style.aspectRatio);if(r>0)f.style.setProperty('--r',r);
    f.innerHTML=`<div class="pic"></div><p class="plate">${(it.querySelector('img').alt||'').replace(/\s+/,' ')}</p>`;
    frames.push(f);track.append(f);
  });
  const end=document.createElement('div');end.className='cf cend';
  end.innerHTML='<p>FRAGMENTS</p><span>END</span>';
  frames.push(end);track.append(end);
  measure();pos=tgt=minP;
};
const upd=t=>{
  const d0=(tgt-pos)*.09;pos+=d0;
  track.style.transform=`translate3d(${(-pos).toFixed(1)}px,0,0)`;
  const iw=innerWidth,mid=pos+iw/2;
  let near=null,nd=1e9;
  for(const f of frames){
    const a=Math.abs(f.c-mid)/iw;
    if(a>1.4){if(f.vis!==0){f.style.visibility='hidden';f.vis=0}continue}
    if(!f.loaded&&!f.classList.contains('cend'))load(f);
    if(f.vis!==1){f.style.visibility='visible';f.vis=1}
    if(a<nd){nd=a;near=f}
  }
  for(const f of frames)if(f.vis===1)f.classList.toggle('lit',f===near&&nd<.18);
  // walker: walk while moving, raise the camera after standing in front of a photo for a moment
  const moving=Math.abs(d0)>.4;
  if(moving){dir=d0>0?1:-1;walked+=Math.abs(d0);still=t}
  if(rm){draw('idle',dir,0);return}
  if(moving){const k=(walked/16|0)%4;draw(k===0?'w1':k===2?'w2':'idle',dir,k%2?1:0)}
  else draw(near&&nd<.18&&!near.classList.contains('cend')&&t-still>700?'shot':'idle',dir,0);
};
const setCor=on=>{
  corOn=on;if(on&&!built)build();
  cor.classList.toggle('on',on);bar.classList.toggle('cormode',on);
  bGrid.classList.toggle('on',!on);bCor.classList.toggle('on',on);
  document.documentElement.style.overflow=on?'hidden':'';
  if(on){hint.classList.remove('gone');requestAnimationFrame(measure)}
  upLight();
};
addEventListener('resize',()=>{if(built)measure()});

// input
let dn=0,dx=0,mv=0,vel=0,vt=0;
cor.addEventListener('wheel',e=>{
  e.preventDefault();
  const d=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY;
  go(d*(e.deltaMode?32:1));
},{passive:false});
cor.addEventListener('pointerdown',e=>{dn=1;dx=e.clientX;mv=0;vel=0;vt=performance.now()});
// flick: keep walking in the swipe direction, like native scrolling
addEventListener('pointerup',()=>{if(dn&&corOn&&Math.abs(vel)>.25&&performance.now()-vt<80)go(-vel*420);dn=0});
addEventListener('pointermove',e=>{
  if(fine){px=e.clientX;py=e.clientY}
  if(!corOn||!dn)return;
  const d=e.clientX-dx,now=performance.now();dx=e.clientX;mv+=Math.abs(d);go(-d*1.3);
  vel=vel*.6+(d/Math.max(1,now-vt))*.4;vt=now;
},{passive:true});
cor.addEventListener('click',e=>{const f=e.target.closest('.cf:not(.cend)');if(f&&mv<8)items[+f.dataset.i].click()});
addEventListener('keydown',e=>{
  if(!corOn||window.lbOpen)return;
  if(e.key==='Escape'){setCor(false);return}
  const s={ArrowDown:1,ArrowRight:1,PageDown:1,' ':1,ArrowUp:-1,ArrowLeft:-1,PageUp:-1}[e.key];
  if(s){e.preventDefault();step(s)}
  if(e.key==='Home'){e.preventDefault();tgt=minP;hint.classList.add('gone')}
  if(e.key==='End'){e.preventDefault();tgt=maxP;hint.classList.add('gone')}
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
  if(corOn)upd(performance.now());
  else if(fine&&lt.classList.contains('on')){
    lx+=(px-lx)*.15;ly+=(py-ly)*.15;
    lt.style.setProperty('--x',lx+'px');lt.style.setProperty('--y',ly+'px');
  }
  requestAnimationFrame(tick);
};
requestAnimationFrame(tick);
})();

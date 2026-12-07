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

// ---- 5. corridor = museum walk: side-scrolling gallery wall, a pixel photographer strolls along it
const cor=document.createElement('div');cor.className='cor3d';cor.setAttribute('data-lenis-prevent','');
cor.innerHTML='<div class="track"><div class="cf cend msign"><p>FRAGMENTS</p><span>PHOTO EXHIBITION</span></div></div><div class="walker"><canvas width="16" height="22"></canvas><i></i><b class="bub"></b></div><p class="cor-hint">Scroll / Drag to walk · Tap a photo</p>';
document.body.append(cor);
const track=cor.querySelector('.track'),hint=cor.querySelector('.cor-hint'),bub=cor.querySelector('.bub'),frames=[];
const cv=cor.querySelector('canvas'),cx=cv.getContext('2d');

// sprite parts (12 wide). heads: f=front u=looking up b=eyes closed; legs: i=idle w1/w2=walk t=tiptoe s=sitting; x=extra arm pixels
const P={
  h:{ // heads (12x9)
    f:["....DDDD....","..DDDDDDDD..",".DDDDDDDDDD.",".DDDDDDDDDD.",".DDWWWWWWDD.",".DWWWKWWKWD.",".DWWWKWWKWD.","..WWWWWWWW..","...WWWWWW..."],
    u:["....DDDD....","..DDDDDDDD..",".DDDDDDDDDD.",".DDWWWWWWDD.",".DWWWKWWKWD.",".DWWWKWWKWD.",".DWWWWWWWWD.","..WWWWWWWW..","...WWWWWW..."],
    b:["....DDDD....","..DDDDDDDD..",".DDDDDDDDDD.",".DDDDDDDDDD.",".DDWWWWWWDD.",".DWWWWWWWWD.",".DWWKKWKKWD.","..WWWWWWWW..","...WWWWWW..."]},
  b:["...GGGGGG...","..GGKKKKRG..","..GGKLLKGG..","...GGGGGG..."], // body with camera (12x4)
  l:{i:["....D..D....","....D..D....","...DD..DD..."],w1:["...D...D....","..D.....D...",".DD.....DD.."],w2:["....DD......","....D.D.....","...DD.DD...."],
     t:["....D..D....","....D..D....","....D..D....","....D..D...."],s:["...DDDDDDDD."]},
  x:{point:[[10,9,'G'],[11,8,'G'],[12,7,'G'],[13,6,'G'],[13,5,'W']],
     hold:[[1,9,'G'],[0,8,'G'],[-1,7,'G'],[-1,6,'G'],[-1,5,'W'],[10,9,'G'],[11,8,'G'],[12,7,'G'],[12,6,'G'],[12,5,'W']],
     clap1:[[10,10,'W'],[11,10,'W']],clap2:[[10,9,'W'],[12,11,'W']]}
};
const PAL={D:'#4a4a4a',W:'#e8e8e8',G:'#9a9a9a',K:'#121212',R:'#e5484d',L:'#cfcfcf'};
let last='';
const draw=(s,dir)=>{
  const k=JSON.stringify(s)+dir;if(k===last)return;last=k;
  const{h='f',hx=0,hy=0,l='i',x=null,dy=0}=s,sit=l==='s',by=dy+(sit?2:0);
  cx.clearRect(0,0,16,22);cx.save();if(dir<0){cx.translate(16,0);cx.scale(-1,1)}
  const put=(i,y,c)=>{if(c!=='.'){cx.fillStyle=PAL[c];cx.fillRect(i+2,y+5,1,1)}};
  const L=P.l[l],ly=l==='t'?12:16-L.length;
  L.forEach((r,y)=>{for(let i=0;i<12;i++)put(i,ly+y+(l==='t'||sit?0:dy),r[i])});
  P.b.forEach((r,y)=>{for(let i=0;i<12;i++)put(i,9+y+by,r[i])});
  P.h[h].forEach((r,y)=>{for(let i=0;i<12;i++)put(i+hx,y+by+hy,r[i])});
  if(x)P.x[x].forEach(([i,y,c])=>put(i,y+by,c));
  cx.restore();
};

let built=false,pos=0,tgt=0,minP=0,maxP=0,dir=1,walked=0,still=0,wk=0,wkT=0;
let act=null,pending=null,anims=[];
const clamp=v=>Math.max(minP,Math.min(maxP,v));
const live=()=>frames.filter(f=>!f.classList.contains('bad'));
const measure=()=>{
  for(const f of frames)f.c=f.offsetLeft+f.offsetWidth/2;
  const l=live();if(!l.length)return;
  minP=l[0].c-innerWidth/2;maxP=l[l.length-1].c-innerWidth/2;
  tgt=clamp(tgt);pos=clamp(pos);
};
const stopAct=()=>{anims.forEach(a=>a.cancel());anims=[];act=null;pending=null;bub.classList.remove('on')};
const go=d=>{stopAct();tgt=clamp(tgt+d);hint.classList.add('gone')};
const step=s=>{
  stopAct();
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

// ---- reactions when a photo is clicked (t = 0..1 over d ms). b = speech bubble, fx = effect on the photo
const walkerTop=()=>cor.querySelector('.walker').getBoundingClientRect();
const FX={
  // take the photo off the wall and hold it up
  present:pic=>{const p=pic.getBoundingClientRect(),w=walkerTop(),s=Math.min(.32,90/p.height),
    dx=w.left+w.width/2-(p.left+p.width/2),dy=w.top+8-p.height*s/2-(p.top+p.height/2),m=`translate(${dx}px,${dy}px) scale(${s})`;
    return pic.animate([{transform:'none'},{transform:m,offset:.28},{transform:m,offset:.72},{transform:'none'}],{duration:2400,easing:'cubic-bezier(.5,0,.3,1)'})},
  // frame is crooked, gets straightened
  fix:pic=>pic.animate([{transform:'rotate(0)'},{transform:'rotate(4deg)',offset:.12},{transform:'rotate(4deg)',offset:.5},{transform:'rotate(-1deg)',offset:.68},{transform:'rotate(0)'}],{duration:2000,easing:'ease-in-out'})
};
const ACT={
  point:{d:1500,b:'!',f:t=>({h:'u',x:t>.12?'point':null})},
  nod:{d:1600,f:t=>{const k=(t*4|0)%2;return{h:k?'b':'u',hy:k}}},
  jump:{d:1500,b:'♪',f:t=>{const p=(t*2)%1,up=Math.round(Math.sin(p*Math.PI)*3);return{h:'b',dy:-up,l:up>1?'w2':'i'}}},
  present:{d:2400,b:'♡',fx:'present',f:t=>t>.18&&t<.8?{h:'f',x:'hold'}:{h:'u'}},
  clap:{d:1600,b:'♡',f:t=>({h:'b',x:(t*9|0)%2?'clap1':'clap2'})},
  spin:{d:1100,f:t=>({h:'f',flip:(t*6|0)%2})},
  tiptoe:{d:1800,f:t=>({h:'u',dy:-1,l:'t',hx:(t*3|0)%2})},
  tilt:{d:1600,b:'?',f:t=>({h:'u',hx:t>.15?1:0})},
  sit:{d:2400,b:'…',f:t=>t<.1||t>.92?{h:'f'}:{h:'u',l:'s'}},
  fix:{d:2000,b:'!',fx:'fix',f:t=>t>.3&&t<.7?{h:'u',x:'point'}:{h:'u'}},
  bow:{d:1500,f:t=>{const k=(t*2)%1>.25&&(t*2)%1<.75;return{h:'b',hy:k?2:0,hx:k?1:0}}}
};
const actDeck=[];
const startAct=(f,now)=>{
  if(!actDeck.length){actDeck.push(...Object.keys(ACT));for(let i=actDeck.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[actDeck[i],actDeck[j]]=[actDeck[j],actDeck[i]]}}
  const n=actDeck.pop(),a=ACT[n];
  act={n,a,f,t0:now};dir=1;
  if(a.b){bub.textContent=a.b;bub.classList.add('on')}
  if(a.fx)anims.push(FX[a.fx](f.querySelector('.pic')));
};

const upd=t=>{
  const d0=(tgt-pos)*.065;pos+=d0;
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
  const moving=Math.abs(d0)>.35;
  if(moving){dir=d0>0?1:-1;walked+=Math.abs(d0);still=t}
  else if(pending){startAct(pending,t);pending=null}
  if(rm){draw({},dir);return}
  if(act){ // reaction in progress; when it ends, open the photo
    const p=(t-act.t0)/act.a.d;
    if(p>=1){const i=+act.f.dataset.i;bub.classList.remove('on');anims=[];act=null;items[i].click()}
    else{const s=act.a.f(p);draw(s,s.flip?-1:1);return}
  }
  if(moving){
    // slow, roomy stride: change pose every ~38px walked, never faster than every 130ms
    const k=(walked/38|0)%4;if(k!==wk&&t-wkT>130){wk=k;wkT=t}
    draw(wk===0?{l:'w1'}:wk===2?{l:'w2'}:{dy:0},dir);
  }else{
    // idle: blink now and then; in front of a photo, look up at it for a while
    const idle=t-still,blink=t%3700<150,look=near&&near.classList.contains('lit')&&!near.classList.contains('cend')&&idle%9000>1600&&idle%9000<5200;
    draw({h:blink?'b':look?'u':'f'},dir);
  }
};
const setCor=on=>{
  corOn=on;if(on&&!built)build();
  if(!on)stopAct();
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
  go(d*(e.deltaMode?32:1)*.8);
},{passive:false});
cor.addEventListener('pointerdown',e=>{dn=1;dx=e.clientX;mv=0;vel=0;vt=performance.now()});
// flick: keep walking in the swipe direction, like native scrolling
addEventListener('pointerup',()=>{if(dn&&corOn&&Math.abs(vel)>.25&&performance.now()-vt<80)go(-vel*420);dn=0});
addEventListener('pointermove',e=>{
  if(fine){px=e.clientX;py=e.clientY}
  if(!corOn||!dn)return;
  const d=e.clientX-dx,now=performance.now();dx=e.clientX;mv+=Math.abs(d);if(mv>=8)go(-d*1.3);
  vel=vel*.6+(d/Math.max(1,now-vt))*.4;vt=now;
},{passive:true});
// click a photo: walk over to it, react, then open it. Clicking again during the reaction opens it right away
cor.addEventListener('click',e=>{
  const f=e.target.closest('.cf:not(.cend)');if(!f||mv>=8)return;
  if(rm||(act&&act.f===f)){stopAct();items[+f.dataset.i].click();return}
  stopAct();pending=f;tgt=clamp(f.c-innerWidth/2);hint.classList.add('gone');
});
addEventListener('keydown',e=>{
  if(!corOn||window.lbOpen)return;
  if(e.key==='Escape'){setCor(false);return}
  const s={ArrowDown:1,ArrowRight:1,PageDown:1,' ':1,ArrowUp:-1,ArrowLeft:-1,PageUp:-1}[e.key];
  if(s){e.preventDefault();step(s)}
  if(e.key==='Enter'){const l=frames.find(f=>f.classList.contains('lit')&&!f.classList.contains('cend'));if(l){e.preventDefault();stopAct();pending=l}}
  if(e.key==='Home'){e.preventDefault();stopAct();tgt=minP;hint.classList.add('gone')}
  if(e.key==='End'){e.preventDefault();stopAct();tgt=maxP;hint.classList.add('gone')}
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

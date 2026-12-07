(()=>{
const $=s=>document.querySelector(s),pad=n=>String(n).padStart(2,'0');
const rm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const fine=matchMedia('(hover:hover) and (pointer:fine)').matches;
const items=[...document.querySelectorAll('.gallery-item')];
if(!items.length)return;
const N=items.length;
let corOn=false;

// ---- control bar
const bar=document.createElement('div');bar.className='gx-bar';
bar.innerHTML='<button data-a="shot"><span style="color:#e5484d">●</span> Shutter</button>';
document.body.append(bar);
// small door in the corner: the way into the exhibition (museum) mode
const door=document.createElement('button');door.className='gx-door';door.setAttribute('aria-label','Enter the exhibition');
door.innerHTML='<span>Exhibition</span><svg viewBox="0 0 14 20" width="21" height="30" shape-rendering="crispEdges" aria-hidden="true"><rect width="14" height="20" fill="rgba(255,255,255,.7)"/><rect class="lt" x="1" y="1" width="12" height="19" fill="#e8c77e"/><g class="leaf"><rect x="1" y="1" width="12" height="19" fill="#141414"/><rect x="3" y="3" width="8" height="5" fill="#262626"/><rect x="3" y="10" width="8" height="7" fill="#262626"/><rect x="10" y="11" width="1" height="2" fill="#c9a75a"/></g></svg>';
document.body.append(door);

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

// ---- sound: everything is synthesized with WebAudio (no audio files). Cafe-jazz loop + footsteps + reaction sounds
const AU=(()=>{
  let ac=null,master,mus,sfx,on=false,timer=null,next=0,s8=0,bar=0,nb=null;
  const mtof=m=>440*Math.pow(2,(m-69)/12);
  const init=()=>{
    if(ac)return;
    ac=new(window.AudioContext||window.webkitAudioContext)();
    master=ac.createGain();master.gain.value=0;master.connect(ac.destination);
    mus=ac.createGain();mus.gain.value=.5;sfx=ac.createGain();sfx.gain.value=.75;
    const rev=ac.createConvolver(),len=ac.sampleRate*2.2|0,ir=ac.createBuffer(2,len,ac.sampleRate);
    for(let c=0;c<2;c++){const d=ir.getChannelData(c);for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/len,3)}
    rev.buffer=ir;const rg=ac.createGain();rg.gain.value=.22;
    mus.connect(master);sfx.connect(master);mus.connect(rev);sfx.connect(rev);rev.connect(rg);rg.connect(master);
    nb=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const d=nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  };
  const tone=(type,f,t,d,g,dest,o={})=>{
    const os=ac.createOscillator(),gn=ac.createGain();os.type=type;os.frequency.setValueAtTime(f,t);
    if(o.to)os.frequency.exponentialRampToValueAtTime(o.to,t+d*.8);
    gn.gain.setValueAtTime(0,t);gn.gain.linearRampToValueAtTime(g,t+(o.a||.006));gn.gain.exponentialRampToValueAtTime(.0001,t+d);
    let n=os;if(o.f){const fl=ac.createBiquadFilter();fl.type='lowpass';fl.frequency.value=o.f;os.connect(fl);n=fl}
    n.connect(gn);gn.connect(dest);os.start(t);os.stop(t+d+.05);
  };
  const noise=(t,d,g,dest,type,freq,q=1,o={})=>{
    const s=ac.createBufferSource(),fl=ac.createBiquadFilter(),gn=ac.createGain();s.buffer=nb;
    fl.type=type;fl.frequency.setValueAtTime(freq,t);if(o.to)fl.frequency.exponentialRampToValueAtTime(o.to,t+d);fl.Q.value=q;
    gn.gain.setValueAtTime(0,t);gn.gain.linearRampToValueAtTime(g,t+(o.a||.003));gn.gain.exponentialRampToValueAtTime(.0001,t+d);
    s.connect(fl);fl.connect(gn);gn.connect(dest);s.start(t,Math.random()*.5);s.stop(t+d+.05);
  };
  // 8-bar loop: Fmaj7 Em7 Dm7 G7 Cmaj7 Am7 Dm7 G7  [bass root, voicing]
  const PROG=[[41,[53,57,60,64]],[40,[52,55,59,62]],[38,[50,53,57,60]],[43,[53,55,59,62]],[36,[52,55,59,62]],[45,[55,57,60,64]],[38,[50,53,57,60]],[43,[53,55,59,62]]];
  const BEAT=60/76;
  const ep=(m,t,d,g)=>{const f=mtof(m);tone('sine',f,t,d,g,mus,{f:2400,a:.012});tone('triangle',f*2,t,d*.45,g*.18,mus,{f:3000})};
  const sched=()=>{
    while(next<ac.currentTime+.3){
      const t=next,i=s8,[r,ch]=PROG[bar%8],[nr]=PROG[(bar+1)%8],beat=i>>1,off=i%2;
      // electric piano comping
      if(i===0)ch.forEach((m,k)=>ep(m,t+k*.012,BEAT*2.2,.05));
      if(i===5&&Math.random()<.6)ch.forEach(m=>ep(m,t,BEAT*.7,.032));
      // walking bass (quarter notes)
      if(!off){
        const third=ch.some(m=>(m-r-3)%12===0)?3:4;let a=nr-1;while(a<r-5)a+=12;while(a>r+7)a-=12;
        tone('triangle',mtof([r,r+third,r+7,a][beat]),t,BEAT*.9,.15,mus,{f:520,a:.01});
      }
      // brushes / ride / soft kick
      if([0,2,3,4,6,7].includes(i))noise(t,.07,.03,mus,'highpass',7000,.7);
      if(i===2||i===6)noise(t,.22,.028,mus,'bandpass',3200,.6,{a:.04});
      if(i===0||i===4)tone('sine',72,t,.2,.1,mus,{to:44});
      // sparse vibraphone melody
      if(Math.random()<(bar%4===3?.08:.2)){const m=ch[Math.random()*4|0]+12+(Math.random()<.3?12:0),f=mtof(m);tone('sine',f,t,1.3,.04,mus);tone('sine',f*4,t,.25,.006,mus)}
      next+=off?BEAT*.38:BEAT*.62;s8=(s8+1)%8;if(!s8)bar++;
    }
  };
  const SE={
    step:t=>{noise(t,.06,.16,sfx,'lowpass',650+Math.random()*250,.7);tone('sine',95,t,.07,.06,sfx)},
    bang:t=>{tone('triangle',880,t,.08,.1,sfx);tone('triangle',1320,t+.09,.14,.1,sfx)},
    tick:t=>tone('triangle',1700,t,.04,.05,sfx),
    nod:t=>tone('triangle',720,t,.07,.07,sfx),
    jump:t=>tone('sine',330,t,.2,.12,sfx,{to:880}),
    sparkle:t=>[1047,1319,1568,2093].forEach((f,i)=>tone('sine',f,t+i*.06,.6,.05,sfx)),
    clap:t=>{noise(t,.07,.2,sfx,'bandpass',1400,.8);noise(t,.035,.1,sfx,'highpass',3000)},
    whoosh:t=>noise(t,.45,.1,sfx,'bandpass',400,1.2,{to:2400,a:.15}),
    q:t=>tone('triangle',520,t,.25,.09,sfx,{to:780}),
    thud:t=>{tone('sine',150,t,.25,.14,sfx,{to:70});noise(t,.12,.06,sfx,'lowpass',400)},
    dots:t=>[0,.22,.44].forEach(k=>tone('sine',620,t+k,.08,.04,sfx)),
    click:t=>noise(t,.03,.2,sfx,'bandpass',2600,2),
    chime:t=>{tone('sine',1568,t,1,.05,sfx);tone('sine',1175,t+.13,1.1,.045,sfx)},
    open:t=>{noise(t,1.4,.05,sfx,'lowpass',300,1,{a:.5,to:1100});tone('sine',784,t+.5,1.4,.04,sfx);tone('sine',1175,t+.62,1.6,.035,sfx)}
  };
  return{
    get on(){return on},
    start(){
      try{init();ac.resume();on=true;
        master.gain.cancelScheduledValues(ac.currentTime);master.gain.setTargetAtTime(.9,ac.currentTime,.4);
        if(!timer){next=ac.currentTime+.15;s8=0;bar=0;timer=setInterval(sched,60)}
      }catch(e){}
    },
    stop(){
      if(!ac||!on)return;on=false;
      master.gain.cancelScheduledValues(ac.currentTime);master.gain.setTargetAtTime(0,ac.currentTime,.15);
      setTimeout(()=>{if(!on){clearInterval(timer);timer=null;ac.suspend()}},700);
    },
    se(n){if(on&&ac&&SE[n])try{SE[n](ac.currentTime+.01)}catch(e){}},
    vis(h){if(ac&&on)h?ac.suspend():ac.resume()}
  };
})();
document.addEventListener('visibilitychange',()=>AU.vis(document.hidden));

// ---- 5. corridor = museum walk: a luxurious gallery wall, a pixel photographer strolls along it (auto or by hand)
const cor=document.createElement('div');cor.className='cor3d';cor.setAttribute('data-lenis-prevent','');
cor.innerHTML=
  '<div class="track"><div class="wall"></div><div class="floor"></div><div class="cf cend msign"><p>FRAGMENTS</p><span>PHOTO EXHIBITION</span></div></div>'+
  '<div class="walker"><canvas width="22" height="32"></canvas><i></i><b class="bub"></b></div>'+
  '<p class="cor-hint">Auto walk · Scroll or drag to take over · Tap a photo</p>'+
  '<div class="mhud"><p class="mlab"><b>●</b> Exhibition mode</p><div class="mbtns"><button data-m="auto" class="on">Auto</button><button data-m="snd">Sound</button><button data-m="exit">Exit ✕</button></div></div>'+
  '<div class="gate"><i class="door l"></i><i class="door r"></i><div class="gin"><p class="t1">FRAGMENTS</p><p class="t2">PHOTO EXHIBITION</p><p class="t3">美術館モード — 写真の回廊を歩きます</p><div class="gb"><button data-g="1">♪ Enter with sound</button><button data-g="0">Enter without sound</button></div></div></div>';
document.body.append(cor);
const track=cor.querySelector('.track'),hint=cor.querySelector('.cor-hint'),bub=cor.querySelector('.bub'),frames=[];
const gate=cor.querySelector('.gate'),hud=cor.querySelector('.mhud'),bAuto=hud.querySelector('[data-m=auto]'),bSnd=hud.querySelector('[data-m=snd]');
const cv=cor.querySelector('canvas'),cx=cv.getContext('2d');

// sprite: original big-headed (~2 heads tall) dreamy chibi in flat RPG-style pixels, side view, 22x32 canvas.
// head rows (eye variants f/u/b made in code), body rows, legs (stand / A,B = stride / t tiptoe / sit), arm overlays (pixels relative to body top)
const SP={head:["......KKKKK.........", "....KKHHHHHKK.......", "...KHHhhHHHHHK......", "..KHHhhHHHHHHHK.....", "..KHHHHHHHHHHHHK....", ".KHHHHHHHHHHHHHK....", ".KHHHHHHHHHHHHHHK...", ".KHHHHHHHHFFFFFFK...", ".KHHHHHHHFFFFFFFK...", ".KHHHHHHHFFFFEFFK...", ".KHHHHHHHFFFFEFFK...", ".KHHHHHHHfFFFFFFK...", "..KHHHHHHfFFFFFK....", "..KHHHHHHKfFFFK.....", "...KKKKKK.KKKK......"],body:[".......KJJJJK.......", "......KJJJJJJK......", ".....KJJJJJJJJK.....", ".....KJJJJJJJJK.....", ".....KjJJJJJJjK.....", "......KKKKKKKK......"],legs:{"stand": ["......KPPKPPK.......", "......KPPKPPK.......", "......KWWKWWK.......", "......KSSKSSSK......", ".......KK.KKK......."], "A": ["......KpPKPPK.......", ".....KpWK.KWPK......", "....KSSK...KSSSK....", ".....KK.....KKK....."], "B": ["......KPPKpPK.......", ".....KPWK.KWpK......", "....KSSK...KSSSK....", ".....KK.....KKK....."], "t": ["......KPPKPPK.......", "......KPPKPPK.......", "......KWWKWWK.......", "......KWWKWWK.......", ".......KSKKSK.......", "........K..K........"], "sit": ["......KPPPPPPWWSSK..", ".......KKKKKKKKKK..."]},arm:{"down": [[10, 1, "a"], [10, 2, "a"], [10, 3, "a"], [10, 4, "F"]], "back": [[9, 1, "a"], [8, 2, "a"], [7, 3, "a"], [6, 4, "F"]], "fwd": [[11, 1, "a"], [12, 2, "a"], [13, 3, "a"], [14, 4, "F"]], "point": [[11, 1, "a"], [12, 0, "a"], [13, -1, "a"], [14, -2, "a"], [15, -3, "F"]], "hold": [[11, 1, "a"], [12, 0, "a"], [12, -1, "a"], [12, -2, "F"], [7, 1, "a"], [6, 0, "a"], [6, -1, "a"], [6, -2, "F"]], "clap1": [[11, 1, "a"], [12, 2, "a"], [13, 2, "F"], [14, 2, "F"]], "clap2": [[11, 1, "a"], [12, 1, "a"], [13, 0, "F"], [15, 3, "F"]]}};
const PAL={"K": "#120d10", "H": "#423342", "h": "#5e4a5c", "F": "#f4e2d6", "f": "#dcc4b6", "E": "#1e161c", "J": "#708068", "j": "#566450", "a": "#606e58", "P": "#463a44", "p": "#342a32", "W": "#e2ded2", "S": "#422c28"};
const WALK=[{legs:'A',arm:'back'},{},{legs:'B',arm:'fwd'},{}]; // stride, stand, other stride, stand
let last='';
const draw=(s,dir)=>{
  const k=JSON.stringify(s)+dir;if(k===last)return;last=k;
  const{h='f',arm='down',legs='stand',lift=0,hx=0,hy=0}=s;
  cx.clearRect(0,0,22,32);cx.save();if(dir<0){cx.translate(22,0);cx.scale(-1,1)}
  const put=(x,y,c)=>{if(c&&c!=='.'){cx.fillStyle=PAL[c];cx.fillRect(x+1,y+4+lift,1,1)}};
  const L=SP.legs[legs],ly=26-L.length,bob=5-L.length; // shorter legs (stride/sit) lower the body, longer (tiptoe) raise it
  L.forEach((r,y)=>{for(let x=0;x<20;x++)put(x,ly+y,r[x])});
  SP.body.forEach((r,y)=>{for(let x=0;x<20;x++)put(x,15+y+bob,r[x])});
  SP.head.forEach((r,y)=>{for(let x=0;x<20;x++){let c=r[x];
    if(h==='u'){if(y===10&&x===13)c='F';if(y===8&&x===13)c='E'}
    if(h==='b'){if(y===9&&x===13)c='F';if(y===10&&(x===12||x===13))c='K'}
    put(x+hx,y+bob+hy,c)}});
  SP.arm[arm].forEach(([x,y,c])=>put(x,15+y+bob,c));
  cx.restore();
};

let built=false,pos=0,tgt=0,minP=0,maxP=0,dir=1,walked=0,still=0,wk=0,wkT=0,lastT=0;
let act=null,pending=null,anims=[],nearF=null;
// auto walk state
let auto=true,gateUp=false,holdUntil=0,dwell0=0,reacted=false,autoTo=null,autoDir=1;
let sndOn=false;try{sndOn=localStorage.getItem('nsGallerySound')==='1'}catch(e){}
const clamp=v=>Math.max(minP,Math.min(maxP,v));
const live=()=>frames.filter(f=>!f.classList.contains('bad'));
const measure=()=>{
  for(const f of frames)f.c=f.offsetLeft+f.offsetWidth/2;
  const l=live();if(!l.length)return;
  minP=l[0].c-innerWidth/2;maxP=l[l.length-1].c-innerWidth/2;
  tgt=clamp(tgt);pos=clamp(pos);if(autoTo!==null)autoTo=clamp(autoTo);
};
const stopAct=()=>{anims.forEach(a=>a.cancel());anims=[];act=null;pending=null;bub.classList.remove('on')};
const hold=()=>{holdUntil=performance.now()+7000;autoTo=null;dwell0=0;reacted=false}; // hand control to the user for a while
const go=d=>{stopAct();hold();tgt=clamp(tgt+d);hint.classList.add('gone')};
const step=s=>{
  stopAct();hold();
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
  let n=0;
  items.forEach((it,i)=>{
    if(it.classList.contains('gone'))return;
    const f=document.createElement('div');
    f.className='cf';f.dataset.i=i;f._src=it.querySelector('img').src;
    const r=parseFloat(it.style.aspectRatio);if(r>0)f.style.setProperty('--r',r);
    f.innerHTML=`<div class="pic"></div><p class="plate">${(it.querySelector('img').alt||'').replace(/\s+/,' ')}</p>`;
    frames.push(f);track.append(f);
    if(++n%6===0){const b=document.createElement('i');b.className='bench';track.append(b)} // a bench every 6 photos
  });
  const end=document.createElement('div');end.className='cf cend';
  end.innerHTML='<p>FRAGMENTS</p><span>END</span>';
  frames.push(end);track.append(end);
  measure();pos=tgt=minP;
};

// ---- reactions (t = 0..1 over d ms). b = speech bubble, fx = effect on the photo, se = [[t, sound]]
const walkerTop=()=>cor.querySelector('.walker').getBoundingClientRect();
const FX={
  present:pic=>{const p=pic.getBoundingClientRect(),w=walkerTop(),s=Math.min(.32,90/p.height),
    dx=w.left+w.width/2-(p.left+p.width/2),dy=w.top+8-p.height*s/2-(p.top+p.height/2),m=`translate(${dx}px,${dy}px) scale(${s})`;
    return pic.animate([{transform:'none'},{transform:m,offset:.28},{transform:m,offset:.72},{transform:'none'}],{duration:2400,easing:'cubic-bezier(.5,0,.3,1)'})},
  fix:pic=>pic.animate([{transform:'rotate(0)'},{transform:'rotate(4deg)',offset:.12},{transform:'rotate(4deg)',offset:.5},{transform:'rotate(-1deg)',offset:.68},{transform:'rotate(0)'}],{duration:2000,easing:'ease-in-out'})
};
const ACT={
  point:{d:1500,b:'!',se:[[.12,'bang']],f:t=>({h:'u',arm:t>.12?'point':'down'})},
  nod:{d:1600,se:[[.25,'nod'],[.75,'nod']],f:t=>{const k=(t*4|0)%2;return{h:k?'b':'u',hy:k}}},
  jump:{d:1500,b:'♪',se:[[0,'jump'],[.5,'jump']],f:t=>{const p=(t*2)%1,up=Math.round(Math.sin(p*Math.PI)*4);return{h:'b',lift:-up,legs:up>1?'B':'stand',arm:up>1?'fwd':'down'}}},
  present:{d:2400,b:'♡',fx:'present',se:[[.1,'sparkle'],[.75,'sparkle']],f:t=>t>.18&&t<.8?{h:'f',arm:'hold'}:{h:'u'}},
  clap:{d:1600,b:'♡',se:[[.111,'clap'],[.333,'clap'],[.555,'clap'],[.777,'clap']],f:t=>({h:'b',arm:(t*9|0)%2?'clap1':'clap2'})},
  spin:{d:1100,se:[[0,'whoosh']],f:t=>({h:'f',flip:(t*6|0)%2})},
  tiptoe:{d:1800,se:[[0,'tick'],[.33,'tick'],[.66,'tick']],f:t=>({h:'u',legs:'t',hx:(t*3|0)%2})},
  tilt:{d:1600,b:'?',se:[[.15,'q']],f:t=>({h:'u',hx:t>.15?1:0})},
  sit:{d:2400,b:'…',se:[[.1,'thud'],[.3,'dots']],f:t=>t<.1||t>.92?{h:'f'}:{h:'u',legs:'sit'}},
  fix:{d:2000,b:'!',fx:'fix',se:[[.1,'click'],[.6,'click'],[.72,'chime']],f:t=>t>.3&&t<.7?{h:'u',arm:'point'}:{h:'u'}},
  bow:{d:1500,se:[[.3,'chime']],f:t=>{const k=(t*2)%1>.25&&(t*2)%1<.75;return{h:'b',hy:k?2:0,hx:k?1:0}}}
};
const actDeck=[];
const startAct=(f,now,open)=>{
  if(!actDeck.length){actDeck.push(...Object.keys(ACT));for(let i=actDeck.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[actDeck[i],actDeck[j]]=[actDeck[j],actDeck[i]]}}
  const n=actDeck.pop(),a=ACT[n];
  act={n,a,f,t0:now,open,fired:0};dir=1;
  if(a.b){bub.textContent=a.b;bub.classList.add('on')}
  if(a.fx)anims.push(FX[a.fx](f.querySelector('.pic')));
};

// auto walk: stand in front of each photo for a while (sometimes reacting), then stroll to the next; turn around at the ends
const autoStep=(t,dt)=>{
  if(!(auto&&!gateUp&&!dn&&!act&&!pending&&!window.lbOpen&&t>holdUntil))return false;
  const l=live();if(!l.length)return false;
  if(autoTo===null){
    const here=nearF;
    if(!here){ // between photos (after the user moved): head for the next one
      const mid=pos+innerWidth/2;let nx=autoDir>0?l.find(f=>f.c>mid):[...l].reverse().find(f=>f.c<mid);
      if(!nx){autoDir*=-1;nx=l[autoDir>0?0:l.length-1]}
      autoTo=clamp(nx.c-innerWidth/2);return false;
    }
    if(!dwell0)dwell0=t;
    const isEnd=here.classList.contains('cend');
    if(!reacted&&!isEnd&&t-dwell0>1600){reacted=true;if(Math.random()<.45){startAct(here,t,false);return false}}
    if(t-dwell0>(isEnd?3200:4800)){
      const i=l.indexOf(here);let n=i+autoDir;
      if(n<0||n>=l.length){autoDir*=-1;n=i+autoDir}
      if(l[n])autoTo=clamp(l[n].c-innerWidth/2);
      dwell0=0;reacted=false;
    }
    return false;
  }
  const d=autoTo-tgt;tgt+=Math.sign(d)*Math.min(.075*dt,Math.abs(d)); // ~75px per second, steady pace
  if(Math.abs(autoTo-tgt)<.5)autoTo=null;
  hint.classList.add('gone');
  return true;
};

const upd=t=>{
  const dt=lastT?Math.min(50,t-lastT):16;lastT=t;
  const steady=autoStep(t,dt);
  const d0=steady?tgt-pos:(tgt-pos)*.065;pos+=d0;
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
  nearF=nd<.18?near:null;
  for(const f of frames)if(f.vis===1)f.classList.toggle('lit',f===nearF);
  const moving=Math.abs(d0)>.35;
  if(moving){dir=d0>0?1:-1;walked+=Math.abs(d0);still=t}
  else if(pending){startAct(pending,t,true);pending=null}
  if(rm){draw({},dir);return}
  if(act){ // reaction in progress; a clicked photo opens when it ends
    const p=(t-act.t0)/act.a.d,se=act.a.se||[];
    while(act.fired<se.length&&p>=se[act.fired][0])AU.se(se[act.fired++][1]);
    if(p>=1){const i=+act.f.dataset.i,open=act.open;bub.classList.remove('on');anims=[];act=null;if(open)items[i].click();else dwell0=t-2600}
    else{const s=act.a.f(p);draw(s,s.flip?-1:1);return}
  }
  if(moving){
    // pixel walk cycle: stride, stand, other stride, stand. ~22px walked per frame, at most ~7fps; footstep on each stride
    const k=(walked/22|0)%4;if(k!==wk&&t-wkT>140){wk=k;wkT=t;if(k===0||k===2)AU.se('step')}
    draw(WALK[wk],dir);
  }else{
    // idle: blink now and then; in front of a photo, look up at it for a while
    const idle=t-still,blink=t%3700<150,look=nearF&&!nearF.classList.contains('cend')&&idle%9000>1600&&idle%9000<5200;
    draw({h:blink?'b':look?'u':'f'},dir);
  }
};

// ---- entering / leaving, sound and auto toggles
const setSnd=v=>{
  sndOn=v;try{localStorage.setItem('nsGallerySound',v?'1':'0')}catch(e){}
  bSnd.classList.toggle('on',v);bSnd.textContent=v?'Sound On':'Sound Off';
  if(!v)AU.stop();else if(corOn&&!gateUp)AU.start();
};
const setAuto=v=>{auto=v;bAuto.classList.toggle('on',v);bAuto.textContent=v?'Auto On':'Auto Off';if(v){holdUntil=0;autoTo=null;dwell0=0}};
setSnd(sndOn);setAuto(true);
const setCor=on=>{
  corOn=on;if(on&&!built)build();
  if(!on){stopAct();AU.stop()}
  cor.classList.toggle('on',on);bar.classList.toggle('cormode',on);document.body.classList.toggle('in-cor',on);
  document.documentElement.style.overflow=on?'hidden':'';
  if(on){
    gateUp=true;gate.classList.remove('open','gone');hint.classList.remove('gone');
    pos=tgt=minP;autoTo=null;dwell0=0;autoDir=1;requestAnimationFrame(measure);
    gate.querySelectorAll('[data-g]').forEach(b=>b.classList.toggle('pref',b.dataset.g===(sndOn?'1':'0')));
  }
};
const enter=withSound=>{
  if(!gateUp||gate.classList.contains('open'))return;
  setSnd(withSound);if(withSound)AU.start();AU.se('open');
  gate.classList.add('open');
  setTimeout(()=>{gate.classList.add('gone');gateUp=false;holdUntil=performance.now()+1200},1250);
};
gate.addEventListener('click',e=>{const b=e.target.closest('[data-g]');if(b)enter(b.dataset.g==='1')});
hud.addEventListener('click',e=>{
  const b=e.target.closest('[data-m]');if(!b)return;
  if(b.dataset.m==='auto')setAuto(!auto);
  if(b.dataset.m==='snd')setSnd(!sndOn);
  if(b.dataset.m==='exit')setCor(false);
});
addEventListener('resize',()=>{if(built)measure()});
addEventListener('pagehide',()=>AU.stop());

// input
let dn=0,dx=0,mv=0,vel=0,vt=0;
const ui=e=>gateUp||e.target.closest('.mhud,.gate');
cor.addEventListener('wheel',e=>{
  e.preventDefault();if(gateUp)return;
  const d=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY;
  go(d*(e.deltaMode?32:1)*.8);
},{passive:false});
cor.addEventListener('pointerdown',e=>{if(ui(e))return;dn=1;dx=e.clientX;mv=0;vel=0;vt=performance.now()});
// flick: keep walking in the swipe direction, like native scrolling
addEventListener('pointerup',()=>{if(dn&&corOn&&Math.abs(vel)>.25&&performance.now()-vt<80)go(-vel*420);dn=0});
addEventListener('pointermove',e=>{
  if(!corOn||!dn)return;
  const d=e.clientX-dx,now=performance.now();dx=e.clientX;mv+=Math.abs(d);if(mv>=8)go(-d*1.3);
  vel=vel*.6+(d/Math.max(1,now-vt))*.4;vt=now;
},{passive:true});
// click a photo: walk over to it, react, then open it. Clicking again during the reaction opens it right away
cor.addEventListener('click',e=>{
  if(ui(e))return;
  const f=e.target.closest('.cf:not(.cend)');if(!f||mv>=8)return;
  if(rm||(act&&act.f===f&&act.open)){stopAct();items[+f.dataset.i].click();return}
  stopAct();hold();pending=f;tgt=clamp(f.c-innerWidth/2);hint.classList.add('gone');
});
addEventListener('keydown',e=>{
  if(!corOn||window.lbOpen)return;
  if(e.key==='Escape'){setCor(false);return}
  if(gateUp){if(e.key==='Enter'){e.preventDefault();enter(sndOn)}return}
  const s={ArrowDown:1,ArrowRight:1,PageDown:1,' ':1,ArrowUp:-1,ArrowLeft:-1,PageUp:-1}[e.key];
  if(s){e.preventDefault();step(s)}
  if(e.key==='Enter'&&nearF&&!nearF.classList.contains('cend')){e.preventDefault();stopAct();hold();pending=nearF}
  if(e.key==='Home'){e.preventDefault();stopAct();hold();tgt=minP;hint.classList.add('gone')}
  if(e.key==='End'){e.preventDefault();stopAct();hold();tgt=maxP;hint.classList.add('gone')}
},true);
document.addEventListener('click',e=>{if(corOn&&e.target.closest('#main-nav a[href^="#"]'))setCor(false)},true);

door.addEventListener('click',()=>setCor(true));
bar.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  const a=b.dataset.a;
  if(a==='shot')shot();
});

// one loop
const tick=()=>{
  if(corOn)upd(performance.now());
  requestAnimationFrame(tick);
};
requestAnimationFrame(tick);
})();

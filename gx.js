(()=>{
const $=s=>document.querySelector(s),pad=n=>String(n).padStart(2,'0');
const rm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const fine=matchMedia('(hover:hover) and (pointer:fine)').matches;
const items=window.galleryItems||[...document.querySelectorAll('.gallery-item')]; // all photos, whatever tab is open
if(!items.length)return;
const N=items.length;
let corOn=false;

// small door in the corner: the way into the exhibition (museum) mode
const door=document.createElement('button');door.className='gx-door';door.setAttribute('aria-label','Enter the exhibition');
{const c=document.querySelector('footer p');if(c&&'IntersectionObserver' in window)new IntersectionObserver(e=>document.body.classList.toggle('at-end',e[e.length-1].isIntersecting)).observe(c)}
door.innerHTML='<span>Exhibition</span><svg viewBox="0 0 14 20" width="21" height="30" shape-rendering="crispEdges" aria-hidden="true"><rect width="14" height="20" fill="rgba(255,255,255,.7)"/><rect class="lt" x="1" y="1" width="12" height="19" fill="#e8c77e"/><g class="leaf"><rect x="1" y="1" width="12" height="19" fill="#141414"/><rect x="3" y="3" width="8" height="5" fill="#262626"/><rect x="3" y="10" width="8" height="7" fill="#262626"/><rect x="10" y="11" width="1" height="2" fill="#c9a75a"/></g></svg>';
document.body.append(door);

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
  // instruments
  const ep=(m,t,d,g)=>{const f=mtof(m);tone('sine',f,t,d,g,mus,{f:2400,a:.012});tone('triangle',f*2,t,d*.45,g*.18,mus,{f:3000})};
  const pluck=(m,t,d,g)=>{const f=mtof(m);tone('triangle',f,t,d,g,mus,{f:2600,a:.004});tone('sine',f*2,t,d*.3,g*.25,mus)};
  const pno=(m,t,d,g)=>{const f=mtof(m);tone('triangle',f,t,d,g,mus,{f:1600,a:.004});tone('sine',f*2,t,d*.5,g*.25,mus)};
  const box=(m,t,g)=>{const f=mtof(m);tone('sine',f,t,1.4,g,mus,{a:.002});tone('sine',f*4.2,t,.3,g*.12,mus,{a:.002})};
  // tracks: 8-bar loops [bass root, voicing], 8 eighth notes per bar; swing = share of the beat taken by the on-beat eighth
  const TR=[
    {name:'Cafe Jazz',bpm:76,swing:.62, // Fmaj7 Em7 Dm7 G7 Cmaj7 Am7 Dm7 G7
     prog:[[41,[53,57,60,64]],[40,[52,55,59,62]],[38,[50,53,57,60]],[43,[53,55,59,62]],[36,[52,55,59,62]],[45,[55,57,60,64]],[38,[50,53,57,60]],[43,[53,55,59,62]]],
     play:(t,i,bar,ch,r,nr,B)=>{
      const beat=i>>1,off=i%2;
      if(i===0)ch.forEach((m,k)=>ep(m,t+k*.012,B*2.2,.05)); // electric piano comping
      if(i===5&&Math.random()<.6)ch.forEach(m=>ep(m,t,B*.7,.032));
      if(!off){ // walking bass
        const third=ch.some(m=>(m-r-3)%12===0)?3:4;let a=nr-1;while(a<r-5)a+=12;while(a>r+7)a-=12;
        tone('triangle',mtof([r,r+third,r+7,a][beat]),t,B*.9,.15,mus,{f:520,a:.01});
      }
      if([0,2,3,4,6,7].includes(i))noise(t,.07,.03,mus,'highpass',7000,.7); // brushes / ride / soft kick
      if(i===2||i===6)noise(t,.22,.028,mus,'bandpass',3200,.6,{a:.04});
      if(i===0||i===4)tone('sine',72,t,.2,.1,mus,{to:44});
      if(Math.random()<(bar%4===3?.08:.2)){const m=ch[Math.random()*4|0]+12+(Math.random()<.3?12:0),f=mtof(m);tone('sine',f,t,1.3,.04,mus);tone('sine',f*4,t,.25,.006,mus)} // vibraphone
     }},
    {name:'Bossa',bpm:128,swing:.5, // Am7 D7 Gmaj7 Cmaj7 F#m7b5 B7 Em7 Em7
     prog:[[45,[55,57,60,64]],[38,[54,57,60,62]],[43,[54,55,59,62]],[36,[55,59,60,64]],[42,[52,54,57,60]],[35,[51,54,57,59]],[40,[50,52,55,59]],[40,[50,52,55,59]]],
     play:(t,i,bar,ch,r,nr,B)=>{
      const A=bar%2===0;
      if(i===0)tone('triangle',mtof(r),t,B*1.4,.16,mus,{f:480,a:.01}); // bossa bass: root, fifth
      if(i===3)tone('triangle',mtof(r+7),t,B*.5,.11,mus,{f:480,a:.01});
      if(i===4)tone('triangle',mtof(r+7),t,B*1.4,.14,mus,{f:480,a:.01});
      if(i===7)tone('triangle',mtof(r),t,B*.5,.1,mus,{f:480,a:.01});
      if((A?[0,3,6]:[2,4,7]).includes(i))ch.forEach((m,k)=>pluck(m,t+k*.009,B*.6,.042)); // nylon guitar, syncopated
      if((A?[0,3,6]:[2,4]).includes(i))noise(t,.03,.05,mus,'bandpass',1800,4); // rim click
      noise(t,.05,i%2?.011:.02,mus,'highpass',8000,.7); // shaker
      if(Math.random()<.1){const m=ch[Math.random()*4|0]+12;tone('sine',mtof(m),t,B*1.8,.033,mus,{a:.07})} // soft flute
     }},
    {name:'Piano',bpm:66,swing:.5, // Cmaj7 Am7 Fmaj7 G6 Em7 Am7 Dm7 G7
     prog:[[36,[52,55,59,64]],[45,[52,55,57,60]],[41,[53,57,60,64]],[43,[55,59,62,64]],[40,[52,55,59,62]],[45,[55,57,60,64]],[38,[53,57,60,62]],[43,[53,55,59,62]]],
     play:(t,i,bar,ch,r,nr,B)=>{
      if(i===0){tone('sine',mtof(r),t,B*3.6,.12,mus,{a:.02});ch.forEach(m=>tone('triangle',mtof(m),t,B*3.8,.011,mus,{f:900,a:.4}))} // bass + soft pad
      const m=ch[[0,1,2,3,2,1,2,3][i]]+(i>=4&&i%2===0?12:0);pno(m,t,B*1.8,.05); // arpeggio
      if(i===6&&Math.random()<.35)pno(ch[3]+12,t+B*.25,B*2,.035);
     }},
    {name:'Night Box',bpm:60,swing:.58,night:true, // Dm9 G9 Cmaj9 Am7 Dm9 G9 Em7 A7
     prog:[[38,[53,57,60,64]],[43,[53,57,59,62]],[36,[52,55,59,62]],[45,[52,55,57,60]],[38,[53,57,60,64]],[43,[53,57,59,62]],[40,[50,55,59,62]],[45,[49,52,55,57]]],
     play:(t,i,bar,ch,r,nr,B)=>{
      if(i===0){tone('sine',mtof(r),t,B*3.5,.09,mus,{a:.03});ch.forEach(m=>tone('sine',mtof(m),t,B*3.8,.009,mus,{a:.6}))}
      if([0,2,3,5,6].includes(i)||Math.random()<.15)box(ch[(i*3+bar)%4]+24,t,.05); // music box
      if(Math.random()<.25)noise(t+Math.random()*.2,.012,.02,mus,'highpass',2500,.5); // vinyl crackle
     }}
  ];
  let tr=0;
  const sched=()=>{
    while(next<ac.currentTime+.3){
      const T=TR[tr],B=60/T.bpm,t=next,i=s8,P=T.prog,[r,ch]=P[bar%P.length],[nr]=P[(bar+1)%P.length];
      T.play(t,i,bar,ch,r,nr,B);
      next+=(i%2?1-T.swing:T.swing)*B;s8=(s8+1)%8;if(!s8)bar++;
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
    sneeze:t=>{noise(t,.2,.13,sfx,'bandpass',2400,1.2);tone('triangle',700,t,.2,.06,sfx,{to:320})},
    open:t=>{noise(t,1.4,.05,sfx,'lowpass',300,1,{a:.5,to:1100});tone('sine',784,t+.5,1.4,.04,sfx);tone('sine',1175,t+.62,1.6,.035,sfx)},
    shutter:t=>{noise(t,.025,.25,sfx,'bandpass',3500,1.5);noise(t+.07,.05,.18,sfx,'bandpass',2200,1.2);tone('sine',1800,t,.03,.04,sfx)},
    torch:t=>{noise(t,.02,.15,sfx,'bandpass',2000,3);tone('triangle',1200,t,.03,.03,sfx)}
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
    // talking voice: one short blip per character, random pitch around the voice's own; cats slide up a little (meow-ish)
    voice(v){if(!on||!ac)return;try{const t=ac.currentTime+.005,f=v.f*(.84+Math.random()*.36);tone(v.w,f,t,.075,.05,sfx,{to:f*(v.up||.9),a:.004})}catch(e){}},
    tracks:TR.map(T=>({name:T.name,night:!!T.night})),
    get track(){return tr},
    setTrack(k){tr=(k+TR.length)%TR.length;if(ac){next=ac.currentTime+.12;s8=0;bar=0}},
    vis(h){if(ac&&on)h?ac.suspend():ac.resume()}
  };
})();
document.addEventListener('visibilitychange',()=>AU.vis(document.hidden));

// ---- 5. corridor = museum walk: a luxurious gallery wall, a pixel photographer strolls along it (auto or by hand)
const cor=document.createElement('div');cor.className='cor3d';cor.setAttribute('data-lenis-prevent','');
cor.innerHTML=
  '<div class="track"><div class="wall"></div><div class="floor"></div><div class="cf cend msign"><p>FRAGMENTS</p><span>PHOTO EXHIBITION</span></div></div>'+
  '<div class="motes" aria-hidden="true">'+'<i></i>'.repeat(14)+'</div>'+
  '<i class="nveil" aria-hidden="true"></i><i class="mflash" aria-hidden="true"></i>'+
  '<div class="walker" title="♡"><canvas width="22" height="32"></canvas><i></i><b class="bub"></b><b class="emo" aria-hidden="true"></b></div>'+
  '<div class="mdlg" aria-live="polite"><b class="nm"></b><p></p><i class="nx" aria-hidden="true"></i></div>'+
  '<div class="mcard" hidden><div class="mc-in"><button class="mc-x" aria-label="Close">✕</button><p class="mc-t">MUSEUM CARD</p><p class="mc-s"></p><div class="mc-st"></div><p class="mc-h"></p><div class="mc-g"></div></div></div>'+
  '<div class="cor-hint"><i class="swipe" aria-hidden="true"><b></b></i><p>← Scroll / Drag →</p><span>Tap a photo or the visitor</span></div>'+
  '<button class="nav-arr l" aria-label="Previous photo">‹</button><button class="nav-arr r" aria-label="Next photo">›</button>'+
  '<div class="mprog" aria-hidden="true"><i><b></b></i><span>01 / 01</span></div><p class="mseen" aria-live="polite"></p>'+
  '<div class="mhud"><p class="mlab">Exhibition mode</p><div class="mbtns"><button data-m="auto" class="on">Auto</button><button data-m="snd">Sound</button><button data-m="trk">♪</button><button data-m="night">☾</button><button data-m="card">Card</button><button data-m="exit">Exit ✕</button></div></div>'+
  '<div class="gate"><div class="gscene">'+
    '<div class="gwall"><i class="sconce l"></i><i class="sconce r"></i></div>'+
    '<div class="gtitle"><p class="t1">FRAGMENTS</p><p class="t2">PHOTO EXHIBITION</p></div>'+
    '<div class="gframe"><div class="gtrans"></div><div class="gdoors"><i class="glight"></i><i class="door l"><b></b></i><i class="door r"><b></b></i></div></div>'+
    '<div class="gfloor"></div></div>'+
    '<div class="gin"><p class="t3">美術館モード — 写真の回廊を歩きます</p><div class="gb"><button data-g="1">♪ Enter with sound</button><button data-g="0">Enter without sound</button></div></div></div>';
document.body.append(cor);
const track=cor.querySelector('.track'),hint=cor.querySelector('.cor-hint'),bub=cor.querySelector('.bub'),frames=[];
const arrL=cor.querySelector('.nav-arr.l'),arrR=cor.querySelector('.nav-arr.r'),progDot=cor.querySelector('.mprog b'),progTxt=cor.querySelector('.mprog span');let progLast='';
const gate=cor.querySelector('.gate'),hud=cor.querySelector('.mhud'),bAuto=hud.querySelector('[data-m=auto]'),bSnd=hud.querySelector('[data-m=snd]');
const bTrk=hud.querySelector('[data-m=trk]'),bNight=hud.querySelector('[data-m=night]'),flashEl=cor.querySelector('.mflash'),seenEl=cor.querySelector('.mseen');
const narrow=matchMedia('(max-width:640px)');
const walkerEl=cor.querySelector('.walker'),emoEl=walkerEl.querySelector('.emo'),dlg=cor.querySelector('.mdlg'),dlgN=dlg.querySelector('.nm'),dlgP=dlg.querySelector('p');
const card=cor.querySelector('.mcard'),bCard=hud.querySelector('[data-m=card]');
const cv=cor.querySelector('canvas'),cx=cv.getContext('2d');

// sprite: original big-headed (~2 heads tall) chibi in soft flat pixels (same-hue outlines, big eye with a highlight, blush,
// mitten hands), 22x32 canvas. Side view (facing the walking direction) and a front view for waving / looking at the viewer.
// head rows (eye variants f / u = looking up / b = eyes closed made in code), body rows, legs (stand / A,B stride / t tiptoe / sit),
// arm overlays = pixels relative to the body top. Spec: {h, arm, legs, lift, hx, hy, front}
const SP={side:{head:["......KKKKKK........", "....KKHHHHHHKK......", "...KHHhhHHHHHHK.....", "..KHHhhHHHHHHHHK....", "..KHHHHHHHHHHHHHK...", ".KHHHHHHHHHHHHHHK...", ".KHHHHHHHHHHFFFHHK..", ".KHHHHHHHFFFFFFFFK..", ".KHHHHHHFFFFFWEFFK..", ".KHHHHHHFFFFFEEFFK..", ".KHHHHHHFFFFBBFFFK..", "..KHHHHHFFFFFFFFK...", "...KHHHKKFFFFFFK....", "....KKK..KKKKKK....."],body:[".......kJJJJk.......", "......kJJJJJJk......", ".....kJJJJJJJJk.....", ".....kjJJJJJJjk.....", "......kkkkkkkk......"],legs:{"stand": [".......KPPKPPK......", ".......sSSKSSs......", "........ss.ss......."], "A": [".......KPPPPK.......", "......sSK..KSs......", ".....ss.....ss......"], "B": [".......KPPPPK.......", "......KPs..sPK......", ".....ss.....ss......"], "t": [".......KPPKPPK......", ".......KPPKPPK......", "........sS.Ss.......", "........s..s........"], "sit": [".......KPPPPPSSs....", "........KKKKsss....."]},arm:{"down": [[10, 1, "a"], [10, 2, "a"], [10, 3, "F"], [11, 3, "F"]], "back": [[9, 1, "a"], [8, 2, "a"], [7, 3, "F"], [6, 3, "F"]], "fwd": [[11, 1, "a"], [12, 2, "a"], [13, 2, "F"], [14, 2, "F"]], "point": [[11, 1, "a"], [12, 0, "a"], [13, -1, "a"], [14, -2, "F"], [15, -2, "F"]], "hold": [[11, 1, "a"], [12, 0, "a"], [12, -1, "F"], [13, -1, "F"], [7, 1, "a"], [6, 0, "a"], [5, -1, "F"], [6, -1, "F"]], "clap1": [[11, 1, "a"], [12, 1, "a"], [13, 1, "F"], [14, 1, "F"]], "clap2": [[11, 1, "a"], [12, 0, "F"], [13, 0, "F"], [14, 2, "F"]], "torch": [[11, 1, "a"], [12, 1, "a"], [13, 1, "F"], [14, 1, "L"], [15, 1, "L"], [16, 1, "Y"]]},eyes:[[13,14]]},
 front:{head:["......KKKKKKKK......", "....KKHHHHHHHHKK....", "...KHHhhHHHHHHHHK...", "..KHHhhHHHHHHHHHHK..", "..KHHHHHHHHHHHHHHK..", ".KHHHHHHHHHHHHHHHHK.", ".KHHHFFFFFFFFFFHHHK.", ".KHHFFFFFFFFFFFFHHK.", ".KHHFFWEFFFFWEFFHHK.", ".KHHFFEEFFFFEEFFHHK.", ".KHHFBBFFFFFFBBFHHK.", "..KHHFFFFFFFFFFHHK..", "..KHHKFFFFFFFFKHHK..", "...KK.KKKKKKKK.KK..."],body:["........kJJJJk......", ".......kJJJJJJk.....", "......kJJJJJJJJk....", "......kjJJJJJJjk....", ".......kkkkkkkk....."],legs:{"stand": ["........KPPKPPK.....", "........sSSKSSs.....", ".........ss.ss......"]},arm:{"down": [[6, 2, "a"], [6, 3, "F"], [15, 2, "a"], [15, 3, "F"]], "wave1": [[6, 2, "a"], [6, 3, "F"], [15, 1, "a"], [16, 0, "a"], [16, -1, "F"], [17, -1, "F"]], "wave2": [[6, 2, "a"], [6, 3, "F"], [15, 1, "a"], [16, 1, "a"], [17, 0, "F"], [18, 0, "F"]],
  "cam": [[6, 1, "a"], [5, 0, "a"], [4, -1, "a"], [3, -2, "a"], [15, 1, "a"], [16, 0, "a"], [16, -1, "a"], [16, -2, "a"], [6, -7, "G"], [7, -7, "G"], [12, -7, "L"], [13, -7, "L"], [4, -6, "L"], [5, -6, "L"], [6, -6, "L"], [7, -6, "L"], [8, -6, "L"], [9, -6, "L"], [10, -6, "L"], [11, -6, "L"], [12, -6, "L"], [13, -6, "L"], [14, -6, "L"], [15, -6, "L"], [4, -5, "G"], [5, -5, "G"], [6, -5, "G"], [7, -5, "G"], [8, -5, "O"], [9, -5, "O"], [10, -5, "O"], [11, -5, "O"], [12, -5, "G"], [13, -5, "G"], [14, -5, "G"], [15, -5, "G"], [4, -4, "G"], [5, -4, "G"], [6, -4, "G"], [7, -4, "O"], [8, -4, "E"], [9, -4, "W"], [10, -4, "E"], [11, -4, "E"], [12, -4, "O"], [13, -4, "G"], [14, -4, "G"], [15, -4, "G"], [4, -3, "G"], [5, -3, "G"], [6, -3, "G"], [7, -3, "O"], [8, -3, "E"], [9, -3, "E"], [10, -3, "E"], [11, -3, "E"], [12, -3, "O"], [13, -3, "G"], [14, -3, "G"], [15, -3, "G"], [4, -2, "G"], [5, -2, "G"], [6, -2, "G"], [7, -2, "G"], [8, -2, "O"], [9, -2, "O"], [10, -2, "O"], [11, -2, "O"], [12, -2, "G"], [13, -2, "G"], [14, -2, "G"], [15, -2, "G"], [3, -3, "F"], [3, -4, "F"], [16, -3, "F"], [16, -4, "F"]]},eyes:[[6,7],[12,13]]}};
// boy: the same body with short hair (only the heads differ)
SP.side.headBoy=["......KKKKK.........", "....KKHHHHHKKK......", "...KHHhhHHHHHHK.....", "..KHHhhHHHHHHHHK....", "..KHHHHHHHHHHHHHK...", ".KHHHHHHHHHHHHHHK...", ".KHHHHHHHHHFHFHHK...", ".KHHHHHHFFFFFFFFK...", ".KHHHHFFFFFFFWEFFK..", ".KHHHFFFFFFFFEEFFK..", ".KHHHFFFFFFFBBFFFK..", "..KHHFFFFFFFFFFK....", "...KKFFFFFFFFFK.....", "....KKKKKKKKKK......"];
SP.front.headBoy=["......KKKKKKKK......", "....KKHHHHHHHHKK....", "...KHHhhHHHHHHHHK...", "..KHHhhHHHHHHHHHHK..", "..KHHHHHHHHHHHHHHK..", ".KHHHHHHHHHHHHHHHHK.", ".KHHHFHFFFFFFHFHHHK.", "..KHFFFFFFFFFFFFHK..", "..KFFFWEFFFFWEFFFK..", "..KFFFEEFFFFEEFFFK..", "..KFFBBFFFFFFBBFFK..", "...KFFFFFFFFFFFFK...", "....KKFFFFFFFFKK....", "......KKKKKKKK......"];
// cats: side view (top rows + legs, 13 rows tall, standing on the floor) and a sitting front view (16 rows)
// chibi cats (2026-12-09 redraw): big round head, big eyes with a highlight, pink ears and blush, small smile, slim body and curly tail
const CAT={"side":["...........K....K...","..KK......KNK..KNK..",".KCK......KNNKKNNK..",".KCK.....KCCCCCCCCK.","..KCK....KCCCCCWECK.","..KCK....KCCCCCEECK.","...KCK...KCCCCBBCNK.","...KCKKKKKCCCCCCCCK.","...KCCCCCCKKCCCCKK..","...KCCCCCCCCCCCCK...","...KCCCCCCCCCCCK...."],"legs":{"stand":["....KCKKCK.KCKKCK...","....KKKKKK.KKKKKK..."],"A":["...KCK.KCK..KCK.KCK.","...KK..KKK..KK..KKK."],"B":["....KCKKCK..KCKKCK..","....KKKKK...KKKKK..."],"sit":["...KCCCCCCCCCCCK....","...KKKKKKKKKKFFK...."]},"front":["..K..........K......",".KNK........KNK.....",".KNNKKKKKKKKNNK.....","KCCCCCCCCCCCCCCK....","KCCCCCCCCCCCCCCK....","KCCWECCCCCCWECCK....","KCCEECCCCCCEECCK....","KCBBCCCNNCCCBBCK....","KCCCCCMCCMCCCCCK....",".KCCCCCMMCCCCCK.....","..KKCCCCCCCCKK......","...KCCCCCCCCK..KK...","...KCCCCCCCCK.KCK...","...KCCCCCCCCKKCK....","...KCFFCCFFCKCK.....","....KKKKKKKKK......."],"calicoSide":[[10,3,"R"],[11,3,"R"],[12,3,"R"],[10,4,"R"],[11,4,"R"],[16,3,"D"],[17,3,"D"],[17,4,"D"],[5,8,"R"],[6,8,"R"],[7,8,"R"],[5,9,"R"],[6,9,"R"],[6,10,"R"],[2,2,"D"],[2,3,"D"],[3,4,"D"]],"calicoFront":[[2,2,"R"],[3,2,"R"],[1,3,"R"],[2,3,"R"],[3,3,"R"],[4,3,"R"],[1,4,"R"],[2,4,"R"],[3,4,"R"],[11,3,"D"],[12,3,"D"],[13,3,"D"],[14,3,"D"],[12,4,"D"],[13,4,"D"],[14,4,"D"],[9,11,"D"],[10,11,"D"],[11,11,"D"],[10,12,"D"],[11,12,"D"],[4,12,"R"],[4,13,"R"],[16,12,"D"],[15,13,"R"]]};
const PAL={"K": "#342434", "k": "#46543e", "H": "#4c3a50", "h": "#705a76", "F": "#faeae0", "B": "#f0acb0", "E": "#281c2c", "W": "#ffffff", "J": "#809674", "j": "#687c5e", "a": "#708666", "P": "#4e4052", "S": "#6e4c3e", "s": "#4e362c",
  "L": "#3c3c46", "Y": "#fff2b0", "G": "#26262c", "O": "#5c6370"};
// other visitors: the same original sprite in other colours (hair / outline / coat / trousers)
const pal=o=>Object.assign({},PAL,o);
const BOYPAL=pal({K:'#2c2220',H:'#3a2c26',h:'#5a463c',J:'#7f9cb0',j:'#6a8596',k:'#4a5e6c',a:'#7894a6',P:'#3c3a44'});
const CATPAL={
  black:{K:'#141118',C:'#2b2733',c:'#1f1c25',W:'#fffbe0',E:'#e9c95a',B:'#7a4a58',N:'#d98c98',F:'#615a6c',M:'#6e5e72',R:'#c98a4a',D:'#2a2420',G:'#55555e',O:'#8a909c',L:'#3c3c46'},
  calico:{K:'#6a5446',C:'#f7f2ea',c:'#ddd5c8',W:'#ffffff',E:'#3a2c28',B:'#f3b3b6',N:'#ef9aa4',F:'#ffffff',M:'#8a6c5e',R:'#e3a256',D:'#4a3a36',G:'#26262c',O:'#5c6370',L:'#3c3c46'}};
const NPAL={
  coat:pal({K:'#3a2a22',H:'#6b4a32',h:'#8a6446',J:'#b8a07a',j:'#9c8662',k:'#6e5e44',a:'#a89070',P:'#3e3a46'}),
  elder:pal({K:'#4a4a52',H:'#9a9aa2',h:'#c0c0c6',J:'#6a5040',j:'#58422f',k:'#44342a',a:'#604838',P:'#3a3a40',B:'#e8b0a8'}),
  kid:pal({K:'#6a5030',H:'#c9a55a',h:'#e2c27e',J:'#5b6e9a',j:'#4d5e86',k:'#3a4766',a:'#566890',P:'#2e3348'}),
  guard:pal({K:'#171a26',H:'#23283a',h:'#2f3650',J:'#2c3550',j:'#252c44',k:'#1b2134',a:'#29314a',P:'#1f2433',S:'#1a1a1e',s:'#111114'})
};
const WALK=[{legs:'A',arm:'back'},{},{legs:'B',arm:'fwd'},{}]; // stride, stand, other stride, stand
const makeDraw=(cx,PAL,boy)=>{let last='';return(s,dir)=>{
  const k=JSON.stringify(s)+dir;if(k===last)return;last=k;
  const V=s.front?SP.front:SP.side,{h='f',lift=0,hx=0,hy=0}=s,arm=V.arm[s.arm]?s.arm:'down',legs=V.legs[s.legs]?s.legs:'stand';
  cx.clearRect(0,0,22,32);cx.save();if(dir<0&&!s.front){cx.translate(22,0);cx.scale(-1,1)}
  const put=(x,y,c)=>{if(c&&c!=='.'){cx.fillStyle=PAL[c];cx.fillRect(x+1,y+8+lift,1,1)}};
  const L=V.legs[legs],ly=22-L.length,bob=3-L.length; // shorter legs (sit) lower the body, longer (tiptoe) raise it
  L.forEach((r,y)=>{for(let x=0;x<20;x++)put(x,ly+y,r[x])});
  V.body.forEach((r,y)=>{for(let x=0;x<20;x++)put(x,14+y+bob,r[x])});
  const hd=(boy&&V.headBoy?V.headBoy:V.head).map(r=>[...r]);
  for(const[a,b]of V.eyes){
    if(h==='u'){hd[9][a]=hd[9][b]='F';hd[8][a]='E';hd[8][b]='E';hd[7][a]='W';hd[7][b]='E'}
    if(h==='b'){hd[8][a]=hd[8][b]='F';hd[9][a]=hd[9][b]='E'}
  }
  hd.forEach((r,y)=>{for(let x=0;x<20;x++)put(x+hx,y+bob+hy,r[x])});
  V.arm[arm].forEach(([x,y,c])=>put(x,14+y+bob,c));
  cx.restore();
}};
// a cat: same specs as the people ({h, legs, front, arm, lift, hx, hy}); arms become paws, the camera hangs at the chest
const makeCatDraw=(cx,P,calico)=>{let last='';return(s,dir)=>{
  const k=JSON.stringify(s)+dir;if(k===last)return;last=k;
  const{h='f',lift=0,hx=0,hy=0}=s,front=!!s.front;
  cx.clearRect(0,0,22,32);cx.save();if(dir<0&&!front){cx.translate(22,0);cx.scale(-1,1)}
  const put=(x,y,c)=>{if(c&&c!=='.'&&P[c]){cx.fillStyle=P[c];cx.fillRect(x+1+hx,y+lift+hy,1,1)}};
  if(front){
    const R=CAT.front.map(r=>[...r]),oy=16;
    for(const[a,b]of[[3,4],[11,12]]){
      if(h==='b'){R[5][a]=R[5][b]='C';R[6][a]=R[6][b]='K'}
      if(h==='u'){R[5][a]='W';R[5][b]='E';R[6][a]=R[6][b]='C'}
    }
    R.forEach((r,y)=>r.forEach((c,x)=>put(x,y+oy,c)));
    if(calico)CAT.calicoFront.forEach(([x,y,c])=>{if(R[y][x]==='C')put(x,y+oy,c)});
    const paw=(x,y)=>{put(x,y-1,'K');put(x-1,y,'K');put(x+1,y,'K');put(x,y,'F')};
    if(s.arm==='wave1')paw(17,oy+9);
    if(s.arm==='wave2')paw(18,oy+8);
    if(s.arm==='cam'){for(let x=6;x<=11;x++)for(let y=oy+9;y<=oy+11;y++)put(x,y,'G');put(7,oy+8,'L');put(8,oy+10,'O');put(9,oy+10,'O');put(8,oy+9,'O');put(9,oy+11,'O');put(8,oy+10,'W');put(5,oy+10,'F');put(12,oy+10,'F')}
  }else{
    const legs=CAT.legs[s.legs]?s.legs:s.legs==='t'?'stand':'stand',sit=s.legs==='sit',up=s.legs==='t'?-1:0;
    const T=CAT.side.map(r=>[...r]),oy=19+(sit?1:0)+up;
    if(h==='b'){T[4][15]=T[4][16]='C';T[5][15]=T[5][16]='K'}
    if(h==='u'){T[5][15]=T[5][16]='C'}
    T.forEach((r,y)=>r.forEach((c,x)=>put(x,y+oy,c)));
    if(calico)CAT.calicoSide.forEach(([x,y,c])=>{if(T[y][x]==='C')put(x,y+oy,c)});
    CAT.legs[sit?'sit':legs].forEach((r,y)=>[...r].forEach((c,x)=>put(x,y+oy+11-(sit?1:0),c)));
  }
  cx.restore();
}};
// the guide: chosen at random each time you enter (girl / boy / black cat / calico cat)
const GUIDES={
  girl:{label:'女の子',name:'しずく',col:'#7f9672',v:{f:640,w:'triangle'},make:()=>makeDraw(cx,PAL)},
  boy:{label:'男の子',name:'そら',col:'#6f8ea4',v:{f:430,w:'triangle'},make:()=>makeDraw(cx,BOYPAL,true)},
  black:{label:'黒猫',name:'よる',col:'#4a4356',v:{f:760,w:'sine',up:1.3},cat:true,make:()=>makeCatDraw(cx,CATPAL.black)},
  calico:{label:'三毛猫',name:'みけ',col:'#d0924c',v:{f:900,w:'sine',up:1.3},cat:true,make:()=>makeCatDraw(cx,CATPAL.calico,true)}};
let guide='girl',draw=GUIDES.girl.make();
let night=false;
const drawW=(s,d)=>draw(s,d);

let built=false,pos=0,tgt=0,minP=0,maxP=0,dir=1,walked=0,still=0,wk=0,wkT=0,lastT=0;
let act=null,pending=null,anims=[],nearF=null;
// auto walk state
let auto=true,gateUp=false,holdUntil=0,dwell0=0,reacted=false,autoTo=null,autoDir=1;
let sndOn=false;try{sndOn=localStorage.getItem('nsGallerySound')==='1'}catch(e){}
// what this browser has seen: photo names, number of visits, and how many photos there were when everything had been seen
const REC=(()=>{let d={seen:[],visits:0,done:0,met:{},days:[],cards:[]};try{Object.assign(d,JSON.parse(localStorage.getItem('nsMuseum')||'{}'))}catch(e){}
  if(!Array.isArray(d.days))d.days=[];if(!Array.isArray(d.cards))d.cards=[];
  const seen=new Set(d.seen);const save=()=>{try{localStorage.setItem('nsMuseum',JSON.stringify({seen:[...seen],visits:d.visits,done:d.done,met:d.met,days:d.days,cards:d.cards}))}catch(e){}};
  return{seen,save,get visits(){return d.visits},visit(){d.visits++;save()},get done(){return d.done},set done(v){d.done=v;save()},
    met:g=>d.met&&d.met[g]||0,meet(g){d.met=d.met||{};d.met[g]=(d.met[g]||0)+1;save()},
    days:d.days,cards:d.cards,stamp(day){if(d.days.includes(day))return false;d.days.push(day);save();return true},card(n){d.cards.push(n);save()}}})();
const today=()=>{const d=new Date();return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())};
let trkPick=null;try{const v=localStorage.getItem('nsGalleryTrack');if(v!==null)trkPick=+v}catch(e){}
let nightPick=null; // the user switched day / night by hand (this visit only)
const clamp=v=>Math.max(minP,Math.min(maxP,v));
const live=()=>frames.filter(f=>!f.classList.contains('bad'));
let benches=[],nextEvt=0,toBench=null,byeDone=false;
const measure=()=>{
  for(const f of frames)f.c=f.offsetLeft+f.offsetWidth/2;
  benches=[...track.querySelectorAll('.bench')];for(const b of benches)b.c=b.offsetLeft+b.offsetWidth/2;
  for(const f of frames)if(f._dk){f._dk.style.transform=`translateX(${f.c.toFixed(1)}px)`;f._dk.style.setProperty('--rw',(f.offsetWidth+64)+'px');f._dk.style.display=f.classList.contains('bad')?'none':''}
  const tr=track.getBoundingClientRect();floorY=tr.bottom;
  for(const f of frames){const p=f.querySelector('.pic');if(p){const r=p.getBoundingClientRect();f._py=r.top+r.height/2}}
  const l=live();if(!l.length)return;
  minP=l[0].c-innerWidth/2;maxP=l[l.length-1].c-innerWidth/2;
  tgt=clamp(tgt);pos=clamp(pos);if(autoTo!==null)autoTo=clamp(autoTo);
};
let floorY=0,nearSince=0,lastNear=null,compPending=false;
const stopAct=()=>{anims.forEach(a=>a.cancel());anims=[];if(act&&act.a.dlg)dlgOff=performance.now()+700;act=null;pending=null;bub.classList.remove('on')};
// ---- talking: a rounded dialog box at the bottom with a name tag; the text types out with a little voice
let dlgTx='',dlgI=0,dlgT0=0,dlgOff=0,dlgShown='';
const say=(tx,t)=>{const g=GUIDES[guide];dlgN.textContent=g.name;dlg.style.setProperty('--nc',g.col);dlgTx=tx;dlgI=0;dlgT0=t;dlgOff=0;dlgShown='';dlgP.textContent='';
  dlg.classList.remove('done');dlg.classList.add('on');if(rm){dlgI=tx.length;dlgP.textContent=tx;dlg.classList.add('done')}};
const dlgStep=t=>{
  if(!dlg.classList.contains('on'))return;
  if(dlgOff&&t>dlgOff){dlg.classList.remove('on');dlgOff=0;return}
  if(dlgI<dlgTx.length){const n=Math.min(dlgTx.length,Math.floor((t-dlgT0)/48));
    while(dlgI<n){const c=dlgTx[dlgI++];if(!/[\s、。…！？!?・♪♡（）]/.test(c)&&dlgI%2)AU.voice(GUIDES[guide].v)}
    dlgP.textContent=dlgTx.slice(0,dlgI);if(dlgI>=dlgTx.length)dlg.classList.add('done')}
};
// short emotes (! ? ♪ ♡ … z z…) pop up over the head like icons; longer mutterings stay in the small bubble
const EMO={'!':'ex','?':'qu','♪':'no','♡':'he','…':'do','z z…':'zz'};
const speak=tx=>{
  if(EMO[tx]){emoEl.className='emo '+EMO[tx];emoEl.textContent=tx==='z z…'?'z z':tx;
    if(!rm)emoEl.animate([{opacity:0,transform:'translateY(6px) scale(.3)'},{opacity:1,transform:'translateY(-4px) scale(1.25)',offset:.12},{opacity:1,transform:'none',offset:.22},{opacity:1,transform:'none',offset:.85},{opacity:0,transform:'translateY(-6px)'}],{duration:1500,easing:'ease-out'})}
  else{bub.textContent=tx;bub.classList.add('on')}
};
// dust puffs at the feet on each stride
const puff=()=>{if(rm)return;const e=document.createElement('i');e.className='puff';e.style.left=`calc(50% + ${-dir*14}px)`;cor.append(e);
  e.animate([{opacity:.75,transform:'translate(-50%,0) scale(.35)'},{opacity:0,transform:`translate(calc(-50% + ${-dir*28}px),-12px) scale(1.4)`}],{duration:650,easing:'ease-out'}).onfinish=()=>e.remove()};
const hold=()=>{holdUntil=performance.now()+7000;autoTo=null;toBench=null;dwell0=0;reacted=false}; // hand control to the user for a while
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
  im.onerror=()=>{
    if(f._full&&im.src!==new URL(f._full,location.href).href&&!im.dataset.t){im.dataset.t=1;im.src=f._full;return} // thumbnail missing: full photo
    if(im.dataset.f){f.classList.add('bad');measure()}else{im.dataset.f=1;im.src=im.src.replace('.webp','.jpg')}};
  im.src=f._src;f.querySelector('.pic').append(im);
};
const deco=document.createElement('div');deco.className='deco';track.append(deco);
let npcs=[],endF=null;
const build=()=>{
  built=true;frames.push(track.querySelector('.msign'));
  let n=0,prev=null,room=0;
  const rooms=new Set(items.filter(it=>!it.classList.contains('gone')).map(it=>it.dataset.cat)).size>1;
  items.forEach((it,i)=>{
    if(it.classList.contains('gone'))return;
    if(rooms&&it.dataset.cat!==prev){ // a sign at the start of each category's room
      prev=it.dataset.cat;const s=document.createElement('div');s.className='cf cend msign room';
      s.innerHTML=`<p>ROOM ${++room}</p><span>${(it.querySelector('img').alt||'').replace(/\s*\d+$/,'')}</span>`;frames.push(s);track.append(s);
    }
    const f=document.createElement('div');
    f.className='cf';f.dataset.i=i;f._full=it.querySelector('img').src;f._src=it.dataset.thumb||f._full; // the frames are small: show the thumbnail
    const r=parseFloat(it.style.aspectRatio);if(r>0)f.style.setProperty('--r',r);
    const ex=(it.dataset.ex||'').split('|'),exl=[[ex[6]],[ex[2],ex[3],ex[4]]].map(a=>a.filter(Boolean).join(' · ')).filter(Boolean);
    f.innerHTML=`<i class="fix" aria-hidden="true"></i><i class="beam" aria-hidden="true"></i><i class="glow" aria-hidden="true"></i><div class="pic"></div><p class="plate">${(it.querySelector('img').alt||'').replace(/\s+/,' ')}${exl.length?'<small>'+exl.join('<br>')+'</small>':''}</p>`;
    f._name=it.querySelector('img').alt||'';if(REC.seen.has(f._name))f.classList.add('seen');
    const tc=it.dataset.tone||'#ffd696';f.style.setProperty('--tc',tc);
    // on the floor in front of it: a pool of light and a velvet rope between two brass posts
    const dk=document.createElement('div');dk.className='dk';dk.style.setProperty('--tc',tc);
    dk.innerHTML='<i class="pool"></i><div class="rope"><i></i><i></i><svg viewBox="0 0 100 30" preserveAspectRatio="none"><path d="M3 4Q50 30 97 4"/><path class="hl" d="M3 3Q50 27 97 3"/></svg></div>';
    deco.append(dk);f._dk=dk;
    frames.push(f);track.append(f);
    if(++n%6===0){const b=document.createElement('i');b.className='bench';track.append(b)} // a bench every 6 photos
    if(n%9===4){const w=document.createElement('div');w.className='win';w.setAttribute('aria-hidden','true'); // a window every 9 photos
      w.innerHTML='<div class="sky"><i class="sun"></i>'+'<i class="pt"></i>'.repeat(9)+'</div>';track.append(w)}
  });
  const end=document.createElement('div');end.className='cf cend mend';
  end.innerHTML='<i class="exit" title="Exit"><svg viewBox="0 0 30 16" aria-hidden="true"><rect width="30" height="16" rx="1.5"/><circle cx="8" cy="4" r="1.6"/><path d="M8 6.2l-2 4 2 1-1.5 3.3M8 6.2l2.6 2.2 2.4-.6M7.4 9.6l3 1.2-.6 3.4"/><path class="dr" d="M17 3h9v11h-9z"/></svg></i><p>FRAGMENTS</p><span>END</span>'+
    '<a class="mcta" href="request.html">撮影のご依頼 <em>Request</em> →</a>';
  frames.push(end);track.append(end);endF=end;if(rm)end.classList.add('invited');
  const ph=frames.filter(f=>!f.classList.contains('cend'));
  // other visitors (daytime) and a night guard
  if(!rm){
    for(const k of ['coat','elder','kid'])npcs.push(mkNpc(NPAL[k],k));
    npcs.push(mkNpc(NPAL.guard,'guard'));
  }
  measure();pos=tgt=minP;
  npcs.forEach((n,j)=>{const l=ph.filter(f=>!f.classList.contains('bad'));if(l.length){const f=l[Math.min(l.length-1,Math.floor(l.length*(j+.6)/(npcs.length+.4)))];n.x=f.c+(j%2?40:-40)}});
};
// other visitors: stroll between nearby photos and look at them for a while
const mkNpc=(p,kind)=>{
  const el=document.createElement('div');el.className='npc '+kind;el.innerHTML='<canvas width="22" height="32"></canvas><b class="bub"></b>';deco.append(el);
  return{el,kind,dr:makeDraw(el.firstChild.getContext('2d'),p),bub:el.lastChild,x:0,to:null,until:0,dir:1,walked:0,pose:{},bubT:0,met:0};
};
const npcStep=(n,t,dt)=>{
  const l=live().filter(f=>!f.classList.contains('cend'));if(!l.length)return;
  const guard=n.kind==='guard';
  if(n.to===null){
    if(t<n.until){const c=t+n.x*7,look=!guard&&c%7000>1500&&c%7000<5200;n.pose={h:c%4100<150?'b':look?'u':'f',hy:c%2000<1000?0:1};return}
    let i=0,b=1e9;l.forEach((f,j)=>{const a=Math.abs(f.c-n.x);if(a<b){b=a;i=j}});
    let j=i+(Math.random()<(n.dir>0?.7:.3)?1:-1)*(1+(Math.random()*2|0));
    if(j<0||j>=l.length)j=i+(j<0?1:-1);j=Math.max(0,Math.min(l.length-1,j));
    n.to=l[j].c+(Math.random()*70-35);
  }
  const d=n.to-n.x,sp=(guard?.05:.04)*dt;
  if(Math.abs(d)<=sp){
    n.x=n.to;n.to=null;n.until=t+(guard?2500+Math.random()*3000:5000+Math.random()*7000);n.pose={};
    if(!guard&&Math.random()<.18)npcSay(n,['♪','…','ほぉ','きれい'][Math.random()*4|0],t);
    return;
  }
  n.dir=Math.sign(d);n.x+=n.dir*sp;n.walked+=sp;n.pose=WALK[(n.walked/20|0)%4];
};
const npcSay=(n,txt,t)=>{n.bub.textContent=txt;n.bub.classList.add('on');n.bubT=t+1600};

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
  bow:{d:1500,se:[[.3,'chime']],f:t=>{const k=(t*2)%1>.25&&(t*2)%1<.75;return{h:'b',hy:k?2:0,hx:k?1:0}}},
  // not used for photo clicks: tapping the visitor, little moments on the walk, benches, greetings
  pet:{d:1300,b:()=>pick(LN().pet),se:[[0,'jump'],[.3,'sparkle']],f:t=>({front:true,h:'b',lift:-Math.round(Math.sin(Math.min(1,t*1.6)*Math.PI)*4),arm:t<.6?'wave1':'down'})},
  wave:{d:1900,b:'♪',se:[[.1,'tick'],[.4,'tick']],f:t=>({front:true,h:t>.8?'b':'f',arm:(t*6|0)%2?'wave1':'wave2'})},
  stumble:{d:1100,b:'!',se:[[.05,'thud']],f:t=>t<.45?{h:'b',hx:1,hy:1,legs:'A',arm:'fwd'}:{h:'f',hy:t<.6?1:0}},
  sneeze:{d:1400,b:()=>LN().sneeze,se:[[.4,'sneeze']],f:t=>t<.38?{front:true,h:'u'}:{front:true,h:'b',hy:t<.6?1:0}},
  muse:{d:2200,b:()=>pick(LN().muse),f:t=>({h:'u',hy:(t*2|0)%2&&t>.5?0:0})},
  rest:{d:6200,b:'z z…',se:[[.05,'thud'],[.45,'dots']],f:t=>t<.08||t>.94?{h:'f'}:{h:t>.25?'b':'f',legs:'sit',lift:-7,hy:t>.3?((t*5|0)%2):0}},
  hello:{d:3000,dlg:1,b:()=>helloLine(),se:[[.1,'chime']],f:t=>({front:true,h:t<.15?'f':'b',arm:(t*6|0)%2?'wave1':'wave2'}),
    end:()=>{if(giftDue)giftReady=true}},
  // once a day: a postcard of one of the photos as a souvenir (it flies into the museum card)
  gift:{d:4600,dlg:1,bsf:()=>[[.03,LN().gift[0]],[.42,LN().gift[1]]],se:[[.03,'q'],[.45,'sparkle']],
    f:t=>({front:true,h:t>.45?'b':'f',lift:t>.42&&t<.52?-Math.round(Math.sin((t-.42)*10*Math.PI)*3):0,arm:t>.42&&t<.75?'wave1':'down'}),
    at:[[.45,()=>giveCard()]]},
  talk:{d:4600,dlg:1,bsf:()=>talkLines(),se:[[0,'tick']],f:t=>({front:true,h:t>.08&&t<.16||t>.62&&t<.68?'b':'f',arm:t<.22?((t*14|0)%2?'wave1':'wave2'):'down',hy:t>.4&&(t*5|0)%2?1:0})},
  complete:{d:4200,dlg:1,bsf:()=>[[0,LN().complete[0]],[.5,LN().complete[1]]],se:[[0,'jump'],[.15,'sparkle'],[.55,'sparkle']],f:t=>({front:true,h:'b',lift:-Math.round(Math.abs(Math.sin(t*3*Math.PI))*4),arm:(t*8|0)%2?'wave1':'wave2'})},
  // at the exit: turns round, raises a camera at you, flash, "how about your photo on these walls?" -> the request page
  inviteCat:{d:5600,dlg:1,bsf:()=>[[.12,LN().invite[0]],[.78,LN().invite[1]]],se:[[.1,'tick'],[.8,'chime']],
    f:t=>t<.7?{front:true,h:t>.3&&t<.36?'b':'f',hy:t>.4&&(t*6|0)%2?1:0}:{front:true,h:'b',arm:(t*10|0)%2?'wave1':'wave2'},
    end:()=>{if(endF)endF.classList.add('invited')}},
  invite:{d:6600,dlg:1,bsf:()=>[[.34,LN().invite[0]],[.84,LN().invite[1]]],se:[[.1,'tick'],[.27,'shutter']],
    f:t=>t<.1?{front:true,h:'f'}:t<.78?{front:true,h:t<.3?'f':'b',arm:'cam'}:{front:true,h:'b',arm:(t*10|0)%2?'wave1':'wave2'},
    end:()=>{if(endF)endF.classList.add('invited')}},
  bye:{d:2800,b:'またね',se:[[.1,'chime']],f:t=>({front:true,h:t>.6?'b':'f',arm:(t*6|0)%2?'wave1':'wave2'})}
};
// things the visitor says to you in front of a photo. Nothing about what is in the photo (it can't know):
// only the room (cosplay / scenes), day or night, and how far you have come
const pick=a=>a[Math.random()*a.length|0];
const TALK={
  any:[['ねえ、これ好き？'],['ここ、お気に入りなんだ'],['じっくり見ていってね'],['ゆっくりでいいよ'],['ねえ見て見て！'],['どの写真が好き？'],
       ['…','ずっと見てられるね'],['ねえ','この一枚、いいよね'],['タップすると','大きく見られるよ'],['ここの光','すき'],['いっしょに見よ'],['ふふ','いい場所でしょ']],
  cosplay:[['いい表情…'],['衣装すごいね'],['ねえ','目が合った気がする'],['かっこいい…'],['このポーズ、まねしたい']],
  scenes:[['ここ行ってみたいな'],['ねえ','この景色、知ってる？'],['静かな写真だね'],['空気までうつってる']],
  night:[['夜の美術館も','いいでしょ'],['静かだね'],['しーっ…'],['夜は写真が','ちがって見えるね']],
  half:[['もう半分見たね！']],
  few:[['まだまだあるよ'],['こっちもおすすめ']]
};
const TALK_CAT={
  any:[['にゃ'],['にゃー？'],['この写真','すきにゃ'],['ごろごろ…'],['…','（じーっ）'],['しっぽ','ゆらゆら'],['タップすると','大きく見られるにゃ'],['ゆっくり','見ていくにゃ'],['ねえねえ','こっちも見るにゃ']],
  cosplay:[['いい顔してるにゃ'],['キラキラしてるにゃ'],['この服','ひっかきたいにゃ…']],
  scenes:[['お外…','行きたいにゃ'],['ここで','ひなたぼっこしたいにゃ'],['この景色','すきにゃ']],
  night:[['夜は','ねこの時間にゃ'],['しーっ…'],['静かだにゃ']],
  half:[['もう半分','見たにゃ！']],
  few:[['まだまだ','あるにゃ']]
};
const LINES={
  human:{pet:['♡','♪','えへへ','!'],muse:['きれい…','いい光','ふむ','すてき','♪','ほぉ…','好き'],sneeze:'くしゅん',
    complete:['ぜんぶ見てくれた！','ありがとう♡'],invite:['あなたの写真も\n飾ってみない？','またね'],gift:['今日のおみやげ！','ポストカード、どうぞ♪']},
  cat:{pet:['にゃ♡','ごろごろ…','にゃっ！','ふみゃ'],muse:['にゃ…','ふみゃ','…','にゃ♪','（じーっ）'],sneeze:'くしゅっ',
    complete:['ぜんぶ見たにゃ！','ありがとにゃ♡'],invite:['あなたの写真も\n飾ってみないにゃ？','またにゃ'],gift:['おみやげにゃ！','ポストカード、あげるにゃ']}
};
const LN=()=>LINES[GUIDES[guide].cat?'cat':'human'];
// first meeting / met before / regular, for each guide separately
const HELLO={
  girl:{first:'ようこそ',again:'また来てくれた！',often:['おかえり！','いつもありがとう♡','また会えたね'],nf:'こんばんは…',na:'こんばんは、また来たね'},
  boy:{first:'はじめまして！',again:'また会えたね',often:['よっ、常連さん','おかえり！','今日もゆっくりね'],nf:'こんばんは。はじめまして',na:'こんばんは、また会えたね'},
  black:{first:'にゃ…？',again:'にゃ！おぼえてるにゃ',often:['ごろごろ…','おかえりにゃ'],nf:'にゃ…（夜のおさんぽ）',na:'こんばんにゃ'},
  calico:{first:'にゃーん',again:'また来たにゃ♪',often:['すりすり…','おかえりにゃー'],nf:'にゃーん（夜もあいてるにゃ）',na:'こんばんにゃ♪'}};
let metPrev=0;
const talkLines=()=>{
  const TALK_=GUIDES[guide].cat?TALK_CAT:TALK;
  const all=photoNames(),n=all.filter(x=>REC.seen.has(x)).length;
  const room=nearF&&nearF.dataset.i!=null?items[+nearF.dataset.i].dataset.cat:'';
  let pool=[...TALK_.any];
  if(TALK_[room])pool.push(...TALK_[room],...TALK_[room]); // the room's lines come up more often
  if(night)pool.push(...TALK_.night,...TALK_.night);
  if(all.length&&n>=all.length/2&&n<all.length&&!talkHalf){talkHalf=true;pool=TALK_.half}
  else if(n<5)pool.push(...TALK_.few);
  const l=pick(pool);
  return l.length>1?[[.04,l[0]],[.46,l[1]]]:[[.04,l[0]]];
};
let talkHalf=false;
const helloLine=()=>{const H=HELLO[guide],v=metPrev; // times this guide had met you before today
  if(night)return v?H.na:H.nf;
  return v<1?H.first:v<4?H.again:pick(H.often)};
const flash=()=>{if(!rm)flashEl.animate([{opacity:0},{opacity:.92,offset:.12},{opacity:0}],{duration:480,easing:'ease-out'})};
const fire=n=>{AU.se(n);if(n==='shutter')flash()};
const PHOTO_ACTS=['point','nod','jump','present','clap','spin','tiptoe','tilt','sit','fix','bow'];
const CAT_ACTS=['nod','jump','spin','tiptoe','tilt','sit']; // no hands: no pointing, clapping, holding or fixing frames
const actDeck=[];
const startAct=(f,now,open,name)=>{
  if(!name&&!actDeck.length){actDeck.push(...(GUIDES[guide].cat?CAT_ACTS:PHOTO_ACTS));for(let i=actDeck.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[actDeck[i],actDeck[j]]=[actDeck[j],actDeck[i]]}}
  let n=name||actDeck.pop();if(n==='invite'&&GUIDES[guide].cat)n='inviteCat'; // a cat just asks, no camera
  const a=ACT[n];
  act={n,a,f,t0:now,open,fired:0,fa:0,bi:-1,bs:a.bsf?a.bsf():a.bs};if(f)dir=1;
  bub.classList.remove('on');
  if(a.b){const tx=typeof a.b==='function'?a.b():a.b;a.dlg?say(tx,now):speak(tx)}
  if(a.fx&&f)anims.push(FX[a.fx](f.querySelector('.pic')));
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
    const isEnd=here.classList.contains('cend'),last=here===l[l.length-1];
    if(!reacted&&t-dwell0>1600){
      reacted=true;
      if(last&&!byeDone){byeDone=true;startAct(null,t,false,'invite');return false} // at the exit: the camera and the invitation
      if(!isEnd){const r=Math.random();if(r<.3){startAct(here,t,false);return false}if(r<.55){startAct(null,t,false,'muse');return false}if(r<.8){startAct(null,t,false,'talk');return false}}
    }
    if(t-dwell0>(isEnd?3200:4800)){
      const i=l.indexOf(here);let n=i+autoDir;
      if(n<0||n>=l.length){autoDir*=-1;n=i+autoDir}
      if(l[n]){
        // a bench on the way? sometimes sit down for a rest first
        const lo=Math.min(here.c,l[n].c),hi=Math.max(here.c,l[n].c),b=benches.find(b=>b.c>lo&&b.c<hi);
        if(b&&Math.random()<.55){toBench=b;autoTo=clamp(b.c-innerWidth/2)}else autoTo=clamp(l[n].c-innerWidth/2);
      }
      dwell0=0;reacted=false;
    }
    return false;
  }
  // a little moment now and then while walking: stumble, wave at you, sneeze
  if(!nextEvt)nextEvt=t+12000+Math.random()*14000;
  if(t>nextEvt){nextEvt=t+16000+Math.random()*18000;startAct(null,t,false,['stumble','wave','sneeze'][Math.random()*3|0]);return false}
  const d=autoTo-tgt;tgt+=Math.sign(d)*Math.min(.075*dt,Math.abs(d)); // ~75px per second, steady pace
  if(Math.abs(autoTo-tgt)<.5){autoTo=null;if(toBench){toBench=null;startAct(null,t,false,'rest')}}
  return true;
};

let bnc='';const bounce=v=>{if(v!==bnc){bnc=v;cv.style.transform=v}};
const upd=t=>{
  const dt=lastT?Math.min(50,t-lastT):16;lastT=t;
  dlgStep(t);
  if(t-skyT>30000){skyT=t;sky();if(trkPick===null&&!night){const k=hourTrack();if(k!==AU.track)setTrack(k)}} // music changes with the hour, like the light outside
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
  for(const f of frames)if(f.vis===1){const on=f===nearF;f.classList.toggle('lit',on);if(f._dk)f._dk.classList.toggle('lit',on)}
  cor.classList.toggle('motes-on',!night&&!!nearF&&!nearF.classList.contains('cend')); // dust drifting in the spotlight
  // visit record: a photo counts as seen after standing in front of it for a moment
  if(nearF!==lastNear){lastNear=nearF;nearSince=t}
  if(nearF&&nearF._name&&!REC.seen.has(nearF._name)&&t-nearSince>1200){
    REC.seen.add(nearF._name);REC.save();nearF.classList.add('seen');updSeen();
    if(photoNames().every(n=>REC.seen.has(n))&&REC.done!==photoNames().length){REC.done=photoNames().length;compPending=true}
  }
  if(giftReady&&!act&&!pending&&!window.lbOpen&&!gateUp&&card.hidden&&t>holdUntil-3000){giftReady=false;giftDue=false;startAct(null,t,false,'gift')}
  if(compPending&&!act&&!pending&&!window.lbOpen&&!gateUp){compPending=false;if(!rm)startAct(null,t,false,'complete');updSeen()}
  // where am I: progress line + "03 / 39", and the edge arrows (hidden at either end)
  {const span=maxP-minP||1,fr=Math.max(0,Math.min(1,(pos-minP)/span)),ph=live().filter(f=>!f.classList.contains('cend')),
    idx=Math.max(1,ph.filter(f=>f.c<=mid+iw*.09).length),key=(fr*400|0)+'|'+idx;
    if(key!==progLast){progLast=key;progDot.style.transform=`translateX(${(fr*100).toFixed(2)}cqw)`;progTxt.textContent=`${pad(Math.min(idx,ph.length))} / ${pad(ph.length)}`;
      arrL.classList.toggle('off',fr<.003);arrR.classList.toggle('off',fr>.997)}}
  const moving=Math.abs(d0)>.35;
  if(moving){dir=d0>0?1:-1;walked+=Math.abs(d0);still=t}
  else if(pending){startAct(pending,t,true);pending=null}
  // reached the exit by hand: the invitation plays too
  if(!byeDone&&endF&&nearF===endF&&!act&&!pending&&!moving&&!gateUp&&t-still>1600){byeDone=true;if(rm)endF.classList.add('invited');else startAct(null,t,false,'invite')}
  // other visitors
  for(const n of npcs){
    const show=n.kind==='guard'?night:!night;
    if(n.el.hidden!==!show)n.el.hidden=!show;if(!show)continue;
    npcStep(n,t,dt);
    const sx=n.x-pos;
    if(sx<-200||sx>iw+200)continue;
    n.el.style.transform=`translate3d(${n.x.toFixed(1)}px,0,0)`;n.dr(n.pose,n.dir);
    if(n.bubT&&t>n.bubT){n.bubT=0;n.bub.classList.remove('on')}
    // the night guard greets the visitor when they pass each other
    if(n.kind==='guard'&&Math.abs(sx-iw/2)<80&&t-n.met>20000){n.met=t;npcSay(n,'こんばんは',t);setTimeout(()=>{if(night)npcSay(n,'ごゆっくり',performance.now())},1700)}
  }
  if(rm){drawW({},dir);return}
  if(act){ // reaction in progress; a clicked photo opens when it ends
    const p=(t-act.t0)/act.a.d,se=act.a.se||[],bs=act.bs;
    while(act.fired<se.length&&p>=se[act.fired][0])fire(se[act.fired++][1]);
    if(bs){let k=-1;bs.forEach(([q],j)=>{if(p>=q)k=j});if(k!==act.bi){act.bi=k;if(k>=0){if(act.a.dlg)say(bs[k][1],t);else{bub.textContent=bs[k][1];bub.classList.add('on')}}}}
    const at=act.a.at||[];while(act.fa<at.length&&p>=at[act.fa][0])at[act.fa++][1]();
    if(p>=1){const a=act.a,f=act.f,open=act.open;bub.classList.remove('on');if(a.dlg)dlgOff=t+1500;anims=[];act=null;if(a.end)a.end();if(open&&f)items[+f.dataset.i].click();else if(dwell0)dwell0=t-2600}
    else{bounce('');const s=act.a.f(p);drawW(s,s.flip?-1:1);return}
  }
  if(moving){
    // pixel walk cycle: stride, stand, other stride, stand. ~22px walked per frame, at most ~7fps; footstep on each stride
    const k=(walked/22|0)%4;if(k!==wk&&t-wkT>140){wk=k;wkT=t;if(k===0||k===2){AU.se('step');puff()}}
    drawW(WALK[wk],dir);
    // a springy step: up on each stride, a little squash when the foot lands
    const ph=Math.abs(Math.sin(walked/44*Math.PI)),b=ph*5;bounce(`translateY(${(-b).toFixed(1)}px) scale(${(1-ph*.03+(1-ph)*.04).toFixed(3)},${(1+ph*.04-(1-ph)*.05).toFixed(3)})`);
  }else{
    // idle: blink now and then; in front of a photo, look up at it for a while
    const idle=t-still,blink=t%3700<150,look=nearF&&!nearF.classList.contains('cend')&&idle%9000>1600&&idle%9000<5200;
    bounce('');drawW({h:blink?'b':look?'u':'f',hy:t%1800<900?0:1},dir); // slow breathing: the head dips 1px
  }
};

// ---- entering / leaving, sound and auto toggles
const labels=()=>{
  const sh=narrow.matches;
  bAuto.textContent=sh?'Auto':auto?'Auto On':'Auto Off';
  bSnd.textContent=sh?(sndOn?'♪ On':'♪ Off'):sndOn?'Sound On':'Sound Off';
  bTrk.textContent=sh?'♫ '+(AU.track+1):'♫ '+AU.tracks[AU.track].name;bTrk.title='BGM: '+AU.tracks[AU.track].name;
  bNight.textContent=night?(sh?'☀':'☀ Day'):(sh?'☾':'☾ Night');bNight.title=night?'照明をつける':'夜の美術館';
  bCard.textContent=sh?'✉':'✉ Card';bCard.title='ミュージアムカード';
};
narrow.addEventListener?narrow.addEventListener('change',labels):narrow.addListener(labels);
const setSnd=v=>{
  sndOn=v;try{localStorage.setItem('nsGallerySound',v?'1':'0')}catch(e){}
  bSnd.classList.toggle('on',v);labels();
  if(!v)AU.stop();else if(corOn&&!gateUp)AU.start();
};
const setAuto=v=>{auto=v;bAuto.classList.toggle('on',v);labels();if(v){holdUntil=0;autoTo=null;dwell0=0}};
const setTrack=(k,save)=>{AU.setTrack(k);if(save){trkPick=AU.track;try{localStorage.setItem('nsGalleryTrack',trkPick)}catch(e){}}labels()};
const isNightNow=()=>{const h=new Date().getHours();return h>=19||h<5};
const hourTrack=()=>{const h=new Date().getHours();return h>=5&&h<10?2:h<16?0:h<19?1:3}; // morning piano, daytime jazz, evening bossa, night box
let skyT=0;
const sky=()=>{
  const d=new Date(),h=d.getHours(),m=d.getMonth(),key=d.getFullYear()*1e4+(m+1)*100+d.getDate();
  const tod=night?'night':h>=5&&h<10?'morning':h<16?'day':h<19?'evening':'day'; // switched to day by hand at night: daylight
  const ssn=m<2||m===11?'winter':m<5?'spring':m<8?'summer':'autumn';
  let r=key%97/97;const wx=r<.62?'clear':r<.8?'cloud':'rain'; // the same weather all day, a new one each day
  cor.dataset.tod=tod;cor.dataset.ssn=ssn;cor.dataset.wx=ssn==='winter'&&wx==='rain'?'snow':wx;
};
const setNight=v=>{
  night=v;cor.classList.toggle('night',v);last0();
  gate.querySelector('.t3').textContent=v?'夜間開館中 — 夜の回廊を歩きます':'美術館モード — 写真の回廊を歩きます';
  if(trkPick===null)AU.setTrack(v?3:hourTrack()); // unless a track was chosen: the music follows the time of day
  sky();
  labels();
};
const last0=()=>{};
const photoNames=()=>live().filter(f=>f._name).map(f=>f._name);
// ---- the museum card: visit stamps, the photos you have seen (an album that fills up) and the postcards you were given
let giftDue=false,giftReady=false;
const giveCard=()=>{
  const all=live().filter(f=>f._name);if(!all.length)return;
  const fresh=all.filter(f=>!REC.cards.includes(f._name)),f=pick(fresh.length?fresh:all);REC.card(f._name);bCard.classList.add('new');
  if(rm)return;
  const w=walkerEl.getBoundingClientRect(),b=bCard.getBoundingClientRect(),pc=document.createElement('div');pc.className='mpost';
  pc.innerHTML=`<img src="${f._src}" alt=""><span>${f._name}</span>`;cor.append(pc);
  const x0=w.left+w.width/2-34,y0=w.top-60,dx=b.left+b.width/2-34-x0,dy=b.top-y0-30;pc.style.left=x0+'px';pc.style.top=y0+'px';
  pc.animate([{opacity:0,transform:'translateY(30px) scale(.2) rotate(-8deg)'},{opacity:1,transform:'translateY(-6px) scale(1.08) rotate(3deg)',offset:.14},{opacity:1,transform:'none',offset:.2},
    {opacity:1,transform:'none',offset:.62},{opacity:0,transform:`translate(${dx}px,${dy}px) scale(.18) rotate(20deg)`}],{duration:2600,easing:'cubic-bezier(.5,0,.3,1)'}).onfinish=()=>{pc.remove();bCard.animate([{transform:'scale(1)'},{transform:'scale(1.25)'},{transform:'scale(1)'}],{duration:400})};
};
const openCard=()=>{
  const all=live().filter(f=>f._name),seen=all.filter(f=>REC.seen.has(f._name)).length,days=REC.days.length,ten=days%10||(days?10:0),full=Math.max(0,Math.ceil(days/10)-1);
  card.querySelector('.mc-s').textContent=`Visits ${REC.visits} · ${days} day${days===1?'':'s'}`+(full?` · ${full} card${full>1?'s':''} completed`:'');
  const st=REC.days.slice(days-ten);
  card.querySelector('.mc-st').innerHTML=Array.from({length:10},(_,i)=>st[i]?`<i class="on" style="--r:${(i*37%13)-6}deg"><b>${+st[i].slice(5,7)}/${+st[i].slice(8)}</b></i>`:'<i></i>').join('');
  card.querySelector('.mc-h').textContent=`Album  ${seen} / ${all.length}   ·   Postcards ${new Set(REC.cards).size}`;
  card.querySelector('.mc-g').innerHTML=all.map((f,i)=>REC.seen.has(f._name)||REC.cards.includes(f._name)
    ?`<button data-k="${i}" class="${REC.cards.includes(f._name)?'pc':''}" title="${f._name}"><img src="${f._src}" alt="" loading="lazy"></button>`
    :'<button class="no" disabled>?</button>').join('');
  card.hidden=false;bCard.classList.remove('new');bCard.classList.add('on');stopAct();holdUntil=1e15;AU.se('tick');
};
const closeCard=()=>{if(card.hidden)return;card.hidden=true;bCard.classList.remove('on');hold()};
card.addEventListener('click',e=>{
  if(e.target.closest('.mc-x')||e.target===card){closeCard();return}
  const b=e.target.closest('[data-k]');if(!b)return;
  const f=live().filter(f=>f._name)[+b.dataset.k];closeCard();if(f){tgt=clamp(f.c-innerWidth/2);hint.classList.add('gone')}
});
const updSeen=()=>{const all=photoNames(),n=all.filter(x=>REC.seen.has(x)).length;
  seenEl.textContent=all.length&&n?(n>=all.length?`★ All ${all.length} seen`:`Seen ${n} / ${all.length}`):''};
setSnd(sndOn);setAuto(true);
const setCor=on=>{
  corOn=on;if(on&&!built)build();
  if(!on){stopAct();AU.stop();card.hidden=true;bCard.classList.remove('on');dlg.classList.remove('on')}
  cor.classList.toggle('on',on);document.body.classList.toggle('in-cor',on);
  document.documentElement.style.overflow=on?'hidden':'';
  if(on){
    gateUp=true;gate.classList.remove('open','gone');hint.classList.remove('gone');
    pos=tgt=minP;autoTo=null;dwell0=0;autoDir=1;requestAnimationFrame(()=>{measure();updSeen()});
    setNight(nightPick!==null?nightPick:isNightNow());
    gate.querySelectorAll('[data-g]').forEach(b=>b.classList.toggle('pref',b.dataset.g===(sndOn?'1':'0')));
    const ks=Object.keys(GUIDES);guide=ks[Math.random()*ks.length|0];draw=GUIDES[guide].make();actDeck.length=0;
    cor.querySelector('.walker').classList.toggle('cat',!!GUIDES[guide].cat);
  }
};
const enter=withSound=>{
  if(!gateUp||gate.classList.contains('open'))return;
  REC.visit();metPrev=REC.met(guide);REC.meet(guide);giftReady=false;giftDue=REC.stamp(today());if(giftDue&&rm){giftDue=false;giveCard()}setSnd(withSound);if(withSound)AU.start();AU.se('open');
  gate.classList.add('open');
  setTimeout(()=>{gate.classList.add('gone');gateUp=false;holdUntil=performance.now()+3600;byeDone=false;nextEvt=0;
    if(!rm)setTimeout(()=>{if(corOn&&!act)startAct(null,performance.now(),false,'hello')},500);
    setTimeout(()=>hint.classList.add('gone'),9000)},rm?300:1650); // the swipe hint stays ~9s unless the user moves first
};
gate.addEventListener('click',e=>{const b=e.target.closest('[data-g]');if(b)enter(b.dataset.g==='1')});
hud.addEventListener('click',e=>{
  const b=e.target.closest('[data-m]');if(!b)return;
  if(b.dataset.m==='auto')setAuto(!auto);
  if(b.dataset.m==='snd')setSnd(!sndOn);
  if(b.dataset.m==='trk'){setTrack(AU.track+1,true);if(!sndOn)setSnd(true)}
  if(b.dataset.m==='night'){nightPick=!night;setNight(nightPick);AU.se('click')}
  if(b.dataset.m==='card')card.hidden?openCard():closeCard();
  if(b.dataset.m==='exit')setCor(false);
});
addEventListener('resize',()=>{if(built)measure()});
addEventListener('pagehide',()=>AU.stop());

// input
let dn=0,dx=0,mv=0,vel=0,vt=0;
const ui=e=>gateUp||e.target.closest('.mhud,.gate,.nav-arr,.mcta,.mcard');
arrL.addEventListener('click',()=>step(-1));arrR.addEventListener('click',()=>step(1));
cor.addEventListener('wheel',e=>{
  if(e.target.closest('.mcard'))return;
  e.preventDefault();if(gateUp||!card.hidden)return;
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
// tap the visitor: a happy little reaction
cor.querySelector('.walker').addEventListener('click',e=>{
  e.stopPropagation();if(gateUp||rm)return;
  stopAct();holdUntil=performance.now()+4000;startAct(null,performance.now(),false,'pet');
});
// click a photo: walk over to it, react, then open it. Clicking again during the reaction opens it right away
cor.addEventListener('click',e=>{
  if(ui(e))return;
  const f=e.target.closest('.cf:not(.cend)');if(!f||mv>=8)return;
  if(rm||(act&&act.f===f&&act.open)){stopAct();items[+f.dataset.i].click();return}
  stopAct();hold();pending=f;tgt=clamp(f.c-innerWidth/2);hint.classList.add('gone');
});
addEventListener('keydown',e=>{
  if(!corOn||window.lbOpen)return;
  if(e.key==='Escape'){if(!card.hidden)closeCard();else setCor(false);return}
  if(!card.hidden)return;
  if(gateUp){if(e.key==='Enter'){e.preventDefault();enter(sndOn)}return}
  const s={ArrowDown:1,ArrowRight:1,PageDown:1,' ':1,ArrowUp:-1,ArrowLeft:-1,PageUp:-1}[e.key];
  if(s){e.preventDefault();step(s)}
  if(e.key==='Enter'&&nearF&&!nearF.classList.contains('cend')){e.preventDefault();stopAct();hold();pending=nearF}
  if(e.key==='Home'){e.preventDefault();stopAct();hold();tgt=minP;hint.classList.add('gone')}
  if(e.key==='End'){e.preventDefault();stopAct();hold();tgt=maxP;hint.classList.add('gone')}
},true);
document.addEventListener('click',e=>{if(corOn&&e.target.closest('#main-nav a[href^="#"]'))setCor(false)},true);

door.addEventListener('click',()=>setCor(true));

// one loop
const tick=()=>{
  if(corOn)upd(performance.now());
  requestAnimationFrame(tick);
};
requestAnimationFrame(tick);
})();

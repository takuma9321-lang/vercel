(()=>{
const $=s=>document.querySelector(s),pad=n=>String(n).padStart(2,'0');
const rm=matchMedia('(prefers-reduced-motion:reduce)').matches;
// no copying / cutting page text (user wish); copies from form fields (request.html's copy-button fallback) still work
for(const ev of ['copy','cut'])document.addEventListener(ev,e=>{if(!/^(TEXTAREA|INPUT)$/.test((e.target&&e.target.tagName)||''))e.preventDefault()});
const fine=matchMedia('(hover:hover) and (pointer:fine)').matches;

// smooth scroll
let lenis;
if(window.Lenis&&!rm){
  lenis=new Lenis({duration:1.2,easing:t=>Math.min(1,1.001-Math.pow(2,-10*t))});
  const r=t=>{lenis.raf(t);requestAnimationFrame(r)};requestAnimationFrame(r);
  // the gallery builds its grid and loads photos after Lenis starts, so keep its idea of the page height up to date
  if(window.ResizeObserver)new ResizeObserver(()=>lenis.resize()).observe(document.body);
}

// image grid (data-dir / data-count / data-tag on #grid)
// data-layout="editorial": photo-book rows on a 12-col grid, using data-ratios (w/h per photo, 0 = unknown)
const g=$('#grid');
if(g){
  const{dir,count,tag,layout}=g.dataset,ed=layout==='editorial';
  // categories (gallery.html): data-cats="key:Label:path-prefix,..." with data-n-<key> (count) and data-r-<key> (ratios).
  // Without data-cats it is one category from data-dir / data-count / data-ratios (top page).
  const CATS=(g.dataset.cats||`all:${tag}:${dir}/${dir}`).split(',').map((s,k)=>{
    const[key,label,path]=s.split(':'),n=+(g.dataset['n'+key[0].toUpperCase()+key.slice(1)]??(k?0:count))||0,
      rs=g.dataset['r'+key[0].toUpperCase()+key.slice(1)]??(k?'':g.dataset.ratios||'');
    // data-o-<key>: display order (colour order written by update_gallery.py); numbers not listed follow in numeric order
    const os=g.dataset['o'+key[0].toUpperCase()+key.slice(1)]||'',O=[...new Set(os.split(',').map(Number).filter(i=>i>=1&&i<=n))];
    for(let i=1;i<=n;i++)O.includes(i)||O.push(i);
    // data-c-<key>: tone of each photo (glow colour), data-x-<key>: "n~camera|lens|mm|f|shutter|iso|date;..." (both written by update_gallery.py)
    const K=key[0].toUpperCase()+key.slice(1),C=(g.dataset['c'+K]||'').split(','),X={};
    (g.dataset['x'+K]||'').split(';').forEach(e=>{const j=e.indexOf('~');if(j>0)X[e.slice(0,j)]=e.slice(j+1)});
    return{key,label,path,n,O,C,X,R:rs?rs.split(',').map(Number):[]};
  });
  const multi=!!g.dataset.cats&&CATS.filter(c=>c.n>0).length>1;
  const make=(c,i)=>{
    const n=pad(i),d=document.createElement('div'),r=c.R[i-1],cap=g.dataset.cats?c.label.toUpperCase():tag;
    d.className='gallery-item ld reveal group cursor-zoom-in relative overflow-hidden bg-black'+(ed?'':' break-inside-avoid mb-4');
    d.dataset.cat=c.key;
    if(c.C[i-1])d.dataset.tone=c.C[i-1];
    if(c.X[i])d.dataset.ex=c.X[i];
    if(r>0)d.style.aspectRatio=r;
    // the grid shows the 800px thumbnail (images/thumbs/...) when it is big enough; the lightbox always loads the full photo
    const full=`images/${c.path} (${i}).webp`,thumb=`images/thumbs/${c.path} (${i}).webp`,fw=r>0?(r>=1?2048:Math.round(2048*r)):2048;
    d.dataset.thumb=thumb;
    d.innerHTML=`<img class="fx-img" src="${full}" srcset="${encodeURI(thumb)} 800w, ${encodeURI(full)} ${fw}w" sizes="${ed?'(min-width:768px) 33vw, 50vw':'(min-width:1024px) 25vw, (min-width:768px) 33vw, 50vw'}"${r>0?` width="${Math.round(r*1000)}" height="1000"`:''} loading="lazy" decoding="async" alt="${cap} ${n}">`+
      (ed?'':`<div class="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity duration-500 flex items-end p-3 pointer-events-none"><span class="text-[8px] text-white/90 tracking-[0.3em] uppercase">${cap} / ${n}</span></div>`);
    const im=d.firstChild;
    const ok=()=>{
      im.classList.add('ok');d.classList.remove('ld');
      // ratio not listed (photo added without running update_gallery.py): size it from the loaded image
      if(!(r>0)&&im.naturalWidth){const p=d.parentElement;p&&p.classList.contains('ed-cell')&&p.style.setProperty('--r',im.naturalWidth/im.naturalHeight)}
    };
    const gone=()=>{d.classList.add('gone');d.parentElement&&d.parentElement.classList.contains('ed-cell')&&d.parentElement.classList.add('gone')}; // missing photo: drop it
    im.onload=ok;
    const noThumb=()=>{im.removeAttribute('srcset');im.removeAttribute('sizes');delete d.dataset.thumb};
    im.onerror=()=>{
      if(im.hasAttribute('srcset')){noThumb();im.src=full;return} // thumbnail missing: use the full photo
      if(im.dataset.f)return gone();im.dataset.f=1;im.src=full.replace('.webp','.jpg');
    };
    // photos listed with a ratio by update_gallery.py are known to exist; only unlisted ones are checked early
    // (before lazy-load) so a missing photo never leaves a hole or shifts the layout
    if(!(r>0)&&location.protocol.startsWith('http')){
      const base=`images/${c.path} (${i})`,head=u=>fetch(u,{method:'HEAD'}).then(r=>r.ok);
      head(base+'.webp').then(w=>w||head(base+'.jpg').then(j=>{if(j){noThumb();im.dataset.f=1;im.src=base+'.jpg'}else gone()})).catch(()=>{});
    }
    return d;
  };
  if(!ed){for(const c of CATS)for(const i of c.O)g.append(make(c,i))}
  else{
    // in-between density: rows of 2-3 photos sized by aspect ratio (equal height within a row),
    // with some editorial rhythm: side margins on some rows, a dropped photo now and then, a single feature photo every 6th row
    const cells=[];
    for(const c of CATS)for(const i of c.O){
      if(c.R.length&&c.R[i-1]===0)continue;
      const f=document.createElement('figure'),r=c.R[i-1]||.667;
      f.className=`ed-cell ed-${r>1.1?'l':'p'}`;f.r=r;f.cat=c.key;f.style.setProperty('--r',r);
      f.append(make(c,i));
      const cap=document.createElement('figcaption');cap.textContent=`${g.dataset.cats?c.label.toUpperCase():tag} ${pad(i)}`;f.append(cap);
      cells.push(f);
    }
    window.galleryItems=cells.map(f=>f.firstChild); // every photo in order, whatever the tab (used by museum mode)
    let mob=null,cur='all';
    const lay=force=>{
      const m=innerWidth<768;if(m===mob&&!force)return;mob=m;
      g.querySelectorAll('.ed-row').forEach(r=>r.remove());
      const list=cells.filter(f=>cur==='all'||f.cat===cur);
      const MAX=m?2:3,WT=m?2.3:3.8;
      let j=0,k=0,prevSolo=false,soloN=0;
      while(j<list.length){
        // in ALL, a quiet divider where one category ends and the next begins (rows never mix categories)
        if(j>0&&list[j].cat!==list[j-1].cat){const c=CATS.find(c=>c.key===list[j].cat),sep=document.createElement('div');
          sep.className='ed-row ed-sep';sep.setAttribute('role','separator');
          sep.innerHTML=`<span>${c?c.label.toUpperCase():''}</span><sup>${list.filter(f=>f.cat===list[j].cat).length}</sup>`;g.append(sep);k=0}
        const row=document.createElement('div');row.className='ed-row';
        const grp=[list[j]],feat=!m&&k%6===5;let w=list[j].r;
        if(!feat)while(grp.length<MAX&&j+grp.length<list.length&&list[j+grp.length].cat===list[j].cat&&w+list[j+grp.length].r<=WT){w+=list[j+grp.length].r;grp.push(list[j+grp.length])}
        // phone: avoid a run of full-width landscape rows. After one lone landscape, pull a portrait from the next few
        // photos (same category) up beside this landscape; if there is none, put two landscapes side by side
        if(m&&prevSolo&&grp.length===1&&list[j].r>1.1){
          for(let t=j+1;t<Math.min(list.length,j+6)&&list[t].cat===list[j].cat;t++)
            if(list[t].r<=1.1&&w+list[t].r<=WT){const[x]=list.splice(t,1);list.splice(j+1,0,x);grp.push(x);w+=x.r;break}
          if(grp.length===1&&j+1<list.length&&list[j+1].cat===list[j].cat&&list[j+1].r>1.1){grp.push(list[j+1]);w+=list[j+1].r}
        }
        prevSolo=m&&grp.length===1&&grp[0].r>1.1;
        if(prevSolo){row.classList.add('mo-off',(soloN++)%2?'mo-r':'mo-l')} // phone: a lone landscape sits a little smaller, nudged left / right in turn
        if(grp.length===1&&!m)row.classList.add('solo',k%2?'r':'l'); // single feature photo, offset left/right
        else if(!m&&k%3)row.classList.add(k%2?'il':'ir');            // some rows leave a margin on one side
        grp.forEach((c,n)=>{
          c.style.flex=grp.length>1||m?`${c.r} ${c.r} 0`:'';           // width proportional to aspect ratio = equal heights in a row
          c.classList.toggle('ed-drop',!m&&grp.length>1&&k%2===1&&n===1);
          row.append(c);
        });
        g.append(row);j+=grp.length;k++;
      }
      // tell the browser the real width of each photo so it picks the thumbnail or the full photo correctly
      for(const c of list){const im=c.firstChild.firstChild;if(im&&im.hasAttribute('srcset'))im.sizes=Math.ceil(c.getBoundingClientRect().width)+'px'}
      g.querySelectorAll('.reveal:not(.active)').forEach(el=>el.classList.add('active'));
    };
    // category tabs (only when 2+ categories have photos): ALL · COSPLAY · SCENES, also reachable as gallery.html#scenes
    if(multi){
      const tabs=document.createElement('nav');tabs.className='cat-tabs';tabs.setAttribute('aria-label','Categories');
      const all=cells.length,btn=(k,l,n)=>`<button data-c="${k}"><span>${l}</span><sup>${n}</sup></button>`;
      tabs.innerHTML=btn('all','All',all)+CATS.filter(c=>c.n>0).map(c=>btn(c.key,c.label,cells.filter(f=>f.cat===c.key).length)).join('');
      g.before(tabs);
      const pick=k=>{
        cur=CATS.some(c=>c.key===k&&c.n>0)?k:'all';
        tabs.querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.dataset.c===cur));
        g.classList.remove('swap');void g.offsetWidth;g.classList.add('swap');lay(true);
      };
      tabs.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
        history.replaceState(null,'',b.dataset.c==='all'?location.pathname:'#'+b.dataset.c);pick(b.dataset.c)});
      addEventListener('hashchange',()=>pick(location.hash.slice(1)));
      cur=location.hash.slice(1);pick(cur);
    }else lay();
    addEventListener('resize',()=>lay());
    // ambient glow: the colour of the photo nearest the middle of the screen seeps softly into the black around the grid
    if(!rm&&cells.some(f=>f.firstChild.dataset.tone)){
      const amb=document.createElement('div');amb.className='amb';amb.innerHTML='<i></i><i></i>';document.body.prepend(amb);document.body.classList.add('has-amb'); // the body's own black would cover the glow; the page black comes from <html>
      const [A,B]=amb.children;let front=A,shown='',tick=0;
      const set=col=>{
        if(col===shown)return;shown=col;
        const back=front===A?B:A;back.style.setProperty('--c',col);back.classList.add('on');front.classList.remove('on');front=back;
      };
      const pickTone=()=>{
        tick=0;const gr=g.getBoundingClientRect(),mid=innerHeight/2;
        const on=gr.top<innerHeight*.75&&gr.bottom>innerHeight*.25;amb.classList.toggle('vis',on);if(!on)return;
        let best=null,bd=1e9;
        for(const f of cells){if(!f.isConnected||f.classList.contains('gone'))continue;const r=f.getBoundingClientRect();if(r.bottom<0||r.top>innerHeight)continue;
          const d=Math.abs((r.top+r.bottom)/2-mid);if(d<bd){bd=d;best=f}}
        const t=best&&best.firstChild.dataset.tone;if(t)set(t);
      };
      addEventListener('scroll',()=>{if(!tick)tick=setTimeout(pickTone,120)},{passive:true});
      addEventListener('resize',pickTone);setTimeout(pickTone,300);
    }
  }
}

// corner glow: Home / Request / profile. Not on the gallery page, which has its own photo-coloured glow (.amb).
// The page stays black; one faint mist-blue light rests at the middle of the left edge and one at the right edge.
// Scrolling pushes them a little against the scroll direction, and they float back to the middle when it stops. The right one is
// "near" (moves further, returns sooner), the left one "far", which gives the depth. At rest, fx.css keeps a slow breathing (cgIdle).
if(!rm&&!$('#grid[data-layout]')){
  // side: -1 left, 1 right | gain: push per scrolled px | max: furthest shift (screen heights) | back: return time (s)
  const L=[{side:-1,gain:.1,max:.07,back:1.5},{side:1,gain:.2,max:.13,back:1}];
  const gw=document.createElement('div');gw.className='cg';gw.setAttribute('aria-hidden','true');
  for(const l of L){l.e=document.createElement('b');l.e.className=l.side<0?'cl':'cr';l.e.append(document.createElement('i'));gw.append(l.e);l.u=l.p=0}
  document.body.prepend(gw);document.body.classList.add('has-cg');
  let sy=scrollY,run=0,last=0;
  const step=t=>{
    const dt=Math.min(.05,Math.max(.001,(t-last)/1000)),ds=scrollY-sy,H=innerHeight;last=t;sy=scrollY;let busy=false; // time-based: same feel at 60Hz and 120Hz
    for(const l of L){
      const m=l.max*H;l.u=Math.max(-2*m,Math.min(2*m,l.u*Math.exp(-dt/l.back)-ds*l.gain)); // pushed by the scroll, pulled back to 0
      l.p+=(m*Math.tanh(l.u/m)-l.p)*(1-Math.exp(-dt/.16)); // soft limit, then smoothing so quick flicks never jerk
      if(Math.abs(l.u)>.3||Math.abs(l.p)>.3)busy=true;else l.u=l.p=0;
      const k=Math.abs(l.p)/m; // 0 at rest .. 1 at the limit: it also leans out towards its edge a touch
      l.e.style.transform=`translate3d(${(l.side*k*14).toFixed(1)}px,${l.p.toFixed(1)}px,0) scale(1,${(1+k*.05).toFixed(3)})`;
    }
    run=busy||ds?requestAnimationFrame(step):0;
  };
  addEventListener('scroll',()=>{if(!run){last=performance.now();run=requestAnimationFrame(step)}},{passive:true});
}

// nav
const nav=$('#main-nav'),NC=['bg-black/60','backdrop-blur-md','py-4','border-b','border-white/5'];
const onScroll=()=>{const s=scrollY>20;NC.forEach(c=>nav.classList.toggle(c,s));nav.classList.toggle('py-6',!s)};
addEventListener('scroll',onScroll,{passive:true});onScroll();

// end mark: every page closes with the logo in thin lines, drawn once as it comes into view (N first, then S)
const foot=$('footer');
if(foot){
  foot.insertAdjacentHTML('afterbegin','<svg class="end-mark" viewBox="0 0 46 34" aria-hidden="true"><path d="M.4 .3L45.6 33.7"/><path d="M.4 34V.3"/><path d="M45.6 0V33.7"/><path d="M0 .4H38.25"/><path d="M46 33.6H7.75"/></svg>');
  const em=foot.firstChild;em.querySelectorAll('path').forEach(p=>p.setAttribute('pathLength','1'));
  if(rm||!('IntersectionObserver' in window))em.classList.add('on');
  else{const o=new IntersectionObserver(e=>{if(e[0].isIntersecting){em.classList.add('on');o.disconnect()}},{threshold:.6});o.observe(em)}
}
// reveal
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('active');io.unobserve(e.target)}}),{threshold:.1});
document.querySelectorAll('.reveal').forEach((el,i)=>{el.style.transitionDelay=`${(i%4)*.15}s`;io.observe(el)});

// lightbox (viewfinder counter, swipe, arrow keys)
const items=[...document.querySelectorAll('.gallery-item')];
if(items.length){
  const m=document.createElement('div');
  m.className='fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-md opacity-0 pointer-events-none transition-opacity duration-300 select-none cursor-zoom-out';
  m.innerHTML=`<div class="absolute top-6 left-6 text-[9px] text-white/60 tracking-[0.4em] font-mono pointer-events-none"><span id="mc"></span></div><button id="mx" class="absolute top-6 right-6 text-2xl font-thin px-4 py-2 text-white/50 hover:text-white" aria-label="Close">✕</button><button id="mp" class="absolute left-4 md:left-8 top-1/2 -translate-y-1/2 text-3xl font-thin p-4 text-white/30 hover:text-white hidden sm:block" aria-label="Previous">‹</button><img id="mi" class="fx-m max-w-full max-h-[80vh] object-contain p-4" alt=""><div id="mx2" class="lb-ex" aria-live="polite"></div><button id="mn" class="absolute right-4 md:right-8 top-1/2 -translate-y-1/2 text-3xl font-thin p-4 text-white/30 hover:text-white hidden sm:block" aria-label="Next">›</button>`;
  document.body.append(m);
  m.classList.add('lbx');
  const mi=m.querySelector('#mi'),mc=m.querySelector('#mc'),mex=m.querySelector('#mx2');
  // shooting data: camera | lens | mm | f | shutter | iso | date  ->  settings first, gear and date after
  const exHTML=s=>{const[cam,lens,mm,f,t,iso,date]=s.split('|');const a=[mm,f,t,iso].filter(Boolean),b=[cam,lens,date].filter(Boolean);
    return (a.length?`<b>${a.join('<em>·</em>')}</b>`:'')+(b.length?`<span>${b.join('<em>·</em>')}</span>`:'')};
  let cur=0,isOpen=false;
  Object.defineProperty(window,'lbOpen',{get:()=>isOpen});
  let L=items; // photos currently shown (missing ones skipped)
  const live=()=>items.filter(it=>it.isConnected&&!it.classList.contains('gone')).sort((a,b)=>a.compareDocumentPosition(b)&4?-1:1); // skip missing photos and other tabs; in on-screen order
  const src=i=>L[(i+L.length)%L.length].querySelector('img').src;
  let busy=false;
  let swapTok=0;
  const swap=()=>{
    const it=L[(cur+L.length)%L.length],gi=it.querySelector('img'),full=gi.src,tok=++swapTok;
    // never leave the previous photo on screen: show the grid's already-loaded image (usually the thumbnail) at once,
    // out of focus, and swap in the full photo when it has arrived. With nothing loaded yet, show nothing until then.
    const quick=gi.complete&&gi.naturalWidth?gi.currentSrc:'';
    mi.classList.remove('ok');
    if(quick){mi.style.opacity='';mi.src=quick}else mi.style.opacity='0';
    mc.textContent=`${pad(cur+1)} / ${pad(L.length)}`;
    mex.classList.remove('on');mex.innerHTML=it.dataset.ex?exHTML(it.dataset.ex):'';
    if(it.dataset.tone)m.style.setProperty('--lc',it.dataset.tone);m.classList.toggle('toned',!!it.dataset.tone);
    const done=()=>{if(tok!==swapTok)return;mi.src=full;mi.style.opacity='';mi.classList.add('ok');if(mex.innerHTML)setTimeout(()=>mex.classList.add('on'),rm?0:180)};
    const pre=new Image();pre.src=full;pre.decode().then(done,done);
    new Image().src=src(cur+1);new Image().src=src(cur-1);
  };
  // dir: 0=no slide (opening), 1=next, -1=prev, undefined=infer from index
  const show=(i,dir)=>{
    const n=L.length,t=(i+n)%n;
    if(dir===undefined){const d=(t-cur+n)%n;dir=d===1?1:d===n-1?-1:0}
    if(!dir||rm){cur=t;swap();return}
    if(busy)return;
    busy=true;
    const o=dir>0?'slide-next-out':'slide-prev-out',s=dir>0?'slide-next-in':'slide-prev-in';
    mi.classList.add(o);
    setTimeout(()=>{
      mi.classList.remove(o);cur=t;swap();mi.classList.add(s);
      setTimeout(()=>{mi.classList.remove(s);busy=false},260);
    },230);
  };
  const hide=()=>{isOpen=false;m.classList.add('opacity-0','pointer-events-none');document.body.style.overflow='';lenis&&lenis.start()};
  items.forEach((it,i)=>it.addEventListener('click',()=>{
    L=live();if(!L.includes(it))L=items.filter(x=>!x.classList.contains('gone')); // opened from museum mode for a photo outside the current tab
    isOpen=true;show(L.indexOf(it),0);m.classList.remove('opacity-0','pointer-events-none');
    document.body.style.overflow='hidden';lenis&&lenis.stop();
  }));
  m.addEventListener('click',e=>{if(!e.target.closest('button'))hide()});
  m.querySelector('#mx').onclick=hide;
  m.querySelector('#mp').onclick=()=>show(cur-1);
  m.querySelector('#mn').onclick=()=>show(cur+1);
  addEventListener('keydown',e=>{
    if(!isOpen)return;
    if(e.key==='Escape')hide();
    if(e.key==='ArrowRight')show(cur+1);
    if(e.key==='ArrowLeft')show(cur-1);
  });
  let sx=0;
  m.addEventListener('touchstart',e=>{sx=e.changedTouches[0].screenX},{passive:true});
  m.addEventListener('touchend',e=>{const d=e.changedTouches[0].screenX-sx;if(d<-50)show(cur+1);if(d>50)show(cur-1)},{passive:true});
}

// aperture (iris) transition between pages: 11 rounded blades (like a high-end lens) open on load and close before leaving.
// The hole's edges are arcs, so it reads as a soft polygon when open and turns rounder, almost a circle, as it stops down.
// Each blade's edge is drawn as a faint line running on past the corner.
const iris=$('.iris'),norm=p=>p.replace(/index\.html$/,'');
const irisDraw=p=>{ // p: 0 = closed, 1 = fully open
  const w=innerWidth,h=innerHeight,cx=w/2,cy=h/2,n=11,R=Math.hypot(w,h)/2/Math.cos(Math.PI/n)+2,r=R*p,rot=-1.1+p*1.1,L=R*2.4;
  const rho=r/(1-.55*p); // arc radius of each blade edge: r = a perfect circle (stopped down), larger = flatter (open)
  let hole='',edges='';
  for(let k=0;k<=n;k++){
    const a=rot+k*2*Math.PI/n,x=cx+r*Math.cos(a),y=cy+r*Math.sin(a);
    hole+=k?`A${rho.toFixed(1)} ${rho.toFixed(1)} 0 0 1 ${x.toFixed(1)} ${y.toFixed(1)}`:`M${x.toFixed(1)} ${y.toFixed(1)}`;
    if(k<n){const t=rot+(k-.5)*2*Math.PI/n+Math.PI/2;edges+=`M${x.toFixed(1)} ${y.toFixed(1)}l${(Math.cos(t)*L).toFixed(1)} ${(Math.sin(t)*L).toFixed(1)}`}
  }
  iris.setAttribute('viewBox',`0 0 ${w} ${h}`);
  iris.firstChild.setAttribute('d',`M0 0H${w}V${h}H0Z`+(r>.5?hole+'Z':''));
  iris.lastChild.setAttribute('d',edges);
};
const irisRun=(from,to,ms,ease,done)=>{
  iris.style.display='';const t0=performance.now();
  const f=t=>{const k=Math.min(1,(t-t0)/ms);irisDraw(from+(to-from)*ease(k));if(k<1)requestAnimationFrame(f);else{if(to>=1)iris.style.display='none';done&&done()}};
  requestAnimationFrame(f);
};
const easeIO=k=>k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2,easeIn=k=>k*k*k;
// focal-plane ("sensor") shutter: two curtains of 5 horizontal blades that travel top to bottom, like a camera's
// mechanical shutter. Leaving: the second curtain's blades fan down from the top and cover the page.
// Arriving: the first curtain's blades fold down to the bottom, uncovering the page from the top.
// Each page change picks the iris or the sensor shutter at random; the next page opens with the same one (sessionStorage).
const FPN=5;let fps=null;
const fpsMake=()=>{if(fps)return fps;fps=document.createElement('div');fps.className='fps';fps.setAttribute('aria-hidden','true');
  for(let i=0;i<FPN;i++)fps.appendChild(document.createElement('i'));document.body.appendChild(fps);return fps};
const fpsDraw=(dir,p)=>{ // dir 'close': p 0 = open (blades stacked above the top) .. 1 = covered; 'open': p 0 = covered .. 1 = open (stacked below)
  const H=innerHeight,sh=H/FPN;
  [...fps.children].forEach((b,i)=>{const y=dir==='close'?-sh*1.2+(i*sh+sh*1.2)*p:i*sh+(H-i*sh)*p;b.style.transform=`translate3d(0,${y.toFixed(1)}px,0)`});
};
const fpsRun=(dir,ms,ease,done)=>{
  fpsMake();fps.style.display='block';const t0=performance.now();
  const f=t=>{const k=Math.min(1,(t-t0)/ms);fpsDraw(dir,ease(k));if(k<1)requestAnimationFrame(f);else{if(dir==='open')fps.style.display='none';done&&done()}};
  requestAnimationFrame(f);
};
const easeOut=k=>1-Math.pow(1-k,3);
// Every time Home is opened (not via Back or a #section link), and on the first visit ever to any page (localStorage nsIntro):
// instead of the shutter, the NS logo draws itself on black - N, then S in one
// stroke over the same diagonal - and flies up into the header while the page fades in behind it. A tap skips ahead.
// intro.js adds showier versions: one is picked at random, and none comes back until all have been shown (localStorage nsIntroFx). Without it, the plain one above plays.
// Add ?intro to the address to see it again, ?intro=<name in intro.js> or plain for a particular one.
const introWanted=()=>{if(rm||!$('.ns-mark path'))return false;
  if(/[?&]intro\b/.test(location.search))return true;
  const nav=performance.getEntriesByType('navigation')[0],home=!!$('#hero');
  if(home&&(location.hash||nav&&nav.type==='back_forward'))return false;
  if(home){try{localStorage.setItem('nsIntro','1')}catch(e){}return true}
  try{if(localStorage.getItem('nsIntro'))return false;localStorage.setItem('nsIntro','1');return localStorage.getItem('nsIntro')==='1'}catch(e){return false}};
const introRun=()=>{
  const root=document.documentElement,mark=$('.ns-mark'),box=document.createElement('div');
  box.className='intro';box.setAttribute('aria-hidden','true');
  box.innerHTML='<div class="intro-bg"></div><svg class="intro-lg" viewBox="0 0 46 34"><g fill="none" stroke="#fff" stroke-width="2" stroke-miterlimit="12"><g><path d="M0 0L1.68 0L46 32.76L46 34L44.32 34L0 1.24Z" fill="#fff" stroke="none"/><path/><path/></g><path d="M37 1H1L45 33H9" pathLength="1"/></g><path fill="#fff"/></svg>';
  document.body.appendChild(box);root.classList.add('intro-on');
  const bg=box.firstChild,lg=box.lastChild,g=lg.firstChild,[ng,s]=g.children,[dg,u1,u2]=ng.children,fin=lg.lastChild;
  fin.setAttribute('d',$('.ns-mark path').getAttribute('d'));
  const seg=(t,a,b)=>Math.min(1,Math.max(0,(t-a)/(b-a))),mix=(a,b,k)=>a+(b-a)*k,op=(e,v)=>e.setAttribute('opacity',v),out4=k=>1-Math.pow(1-k,4);
  const FX=window.nsIntroFx;let fx=null,cx,cv;
  if(FX){
    const ask=(location.search.match(/[?&]intro=(\w+)/)||[])[1];let seen=[];try{seen=(localStorage.getItem('nsIntroFx')||'').split(',').filter(n=>FX.names.includes(n))}catch(e){}
    if(seen.length>=FX.names.length)seen=seen.slice(-1); // all shown once: start over, but not with the one just seen
    const pool=FX.names.filter(n=>!seen.includes(n)),name=ask==='plain'?'':ask&&FX[ask]&&FX[ask].f?ask:pool[Math.random()*pool.length|0];
    if(name){fx=FX[name];try{localStorage.setItem('nsIntroFx',[...seen.filter(n=>n!==name),name].join())}catch(e){}
      cv=document.createElement('canvas');cv.className='intro-cv';box.insertBefore(cv,lg);cx=cv.getContext('2d');lg.style.visibility='hidden'}
  }
  const paint=t=>{ // one frame of a canvas version, placed exactly where the logo will take over
    const w=cv.clientWidth,h=cv.clientHeight,d=Math.min(2,devicePixelRatio||1),q=lg.getBoundingClientRect();
    if(cv.width!==Math.round(w*d)||cv.height!==Math.round(h*d)){cv.width=Math.round(w*d);cv.height=Math.round(h*d)}
    cx.setTransform(1,0,0,1,0,0);cx.clearRect(0,0,cv.width,cv.height);cx.setTransform(d,0,0,d,(q.left+q.width/2)*d,(q.top+q.height/2)*d);
    FX.setup(cx,w,h,q.width/46);fx.f(t);
  };
  const DRAW=fx?fx.end:1,HOLD=.38,FLY=.8;let t0=0,fly=0,from=null;
  const draw=t=>{
    if(fx)return paint(t);
    const v=out4(seg(t,.05,.34)),k=easeIO(seg(t,.4,.78)),d=mix(1,.18,seg(t,.38,.46)),up=mix(d,1,seg(t,.84,1)),e=t>=DRAW;
    g.style.display=e?'none':'';op(fin,e?1:0);if(e)return;
    u1.setAttribute('d',`M1 0V${34*v}`);u2.setAttribute('d',`M45 34V${34-34*v}`);
    op(dg,seg(t,0,.06));op(u1,v?1:0);op(u2,v?1:0);op(ng,up); // dim N as one group: line by line, the overlapping corners show up brighter
    s.setAttribute('stroke-dasharray',k>=1?'none':`${k} 2`);op(s,k?1:0);
  };
  const skip=()=>{if(t0&&!fly)t0=Math.min(t0,performance.now()-(DRAW+HOLD)*1000)};
  bg.addEventListener('pointerdown',skip);addEventListener('keydown',skip);addEventListener('wheel',skip,{passive:true});
  const f=n=>{
    if(!t0)t0=n+(document.referrer.startsWith(location.origin)?20:180); // a beat of black first; none when coming from another page here (it was black already)
    const t=(n-t0)/1000;
    if(!fly){draw(Math.max(0,t));
      if(t>=DRAW+HOLD){if(fx){op(fin,1);g.style.display='none';lg.style.visibility='';cv.remove()}else draw(DRAW);fly=n;from=lg.getBoundingClientRect();bg.style.pointerEvents='none';root.classList.remove('intro-on')}
    }else{
      const p=seg((n-fly)/1000,0,FLY),k=easeIO(p),to=mark.getBoundingClientRect();
      lg.style.transform=`translate(${mix(0,to.left-from.left,k)}px,${mix(0,to.top-from.top,k)}px) scale(${mix(1,to.width/from.width,k)})`;
      bg.style.opacity=1-seg(p,.12,.9);
      if(p>=1){box.remove();root.classList.remove('intro-fly');removeEventListener('keydown',skip);removeEventListener('wheel',skip);return}
    }
    requestAnimationFrame(f);
  };
  root.classList.add('intro-fly');draw(0);requestAnimationFrame(f);
};
let shut='iris';try{shut=sessionStorage.getItem('nsShutter')||(Math.random()<.5?'iris':'fps')}catch(e){}
if(iris){
  iris.style.animation='none'; // the script runs, so drop the CSS safety timeout
  if(rm)iris.style.display='none';
  else if(introWanted()){iris.style.display='none';introRun()}
  else if(shut==='fps'){fpsMake();fpsDraw('open',0);fps.style.display='block';iris.style.display='none';setTimeout(()=>fpsRun('open',620,easeOut),140)}
  else{irisDraw(0);setTimeout(()=>irisRun(0,1,950,easeIO),60)}
  addEventListener('pageshow',e=>{if(e.persisted){document.querySelectorAll('.to-black').forEach(x=>x.remove());iris.style.display='none';if(fps)fps.style.display='none'}});
}
document.addEventListener('click',e=>{
  const a=e.target.closest('a[href]');
  if(!a||a.target||e.metaKey||e.ctrlKey||e.shiftKey||e.button)return;
  const u=new URL(a.href,location);
  if(u.origin!==location.origin)return;
  if(norm(u.pathname)===norm(location.pathname)){
    if(u.hash&&lenis&&$(u.hash)){e.preventDefault();lenis.resize();lenis.scrollTo(u.hash);return} // re-measure first, or it stops short of sections below late-loaded content
    if(!u.hash||!$(u.hash)){ // a link to the page you are already on: no reload (it would start with the blades shut), just glide back to the top
      e.preventDefault();if(lenis)lenis.scrollTo(0);else scrollTo({top:0,behavior:rm?'auto':'smooth'});
    }
    return;
  }
  e.preventDefault();
  if(rm||!iris){location.href=a.href;return}
  const next=Math.random()<.5?'iris':'fps';try{sessionStorage.setItem('nsShutter',next)}catch(e){}
  if(norm(u.pathname)==='/'&&!u.hash){ // to Home: quicker, and the blades sink into plain black on the way, so the logo intro can start right away (the next page takes a moment to arrive, so it is asked for just before the fade ends)
    const k=document.createElement('div');k.className='to-black';document.body.appendChild(k);
    if(next==='fps')fpsRun('close',300,easeIO,()=>{});else irisRun(1,0,320,easeIO,()=>{});
    setTimeout(()=>{location.href=a.href},260);return;
  }
  if(next==='fps')fpsRun('close',380,easeIn,()=>setTimeout(()=>{location.href=a.href},60));
  else irisRun(1,0,560,easeIn,()=>{location.href=a.href});
});

// hero parallax: the photo drifts at ~0.4x scroll speed and fades into a pre-blurred copy (opacity only, no live blur);
// the title rises a little faster and fades out. Runs only while the hero is on screen.
const hero=$('#hero');
if(hero&&!rm){
  const px=hero.querySelector('.hero-px'),tx=hero.querySelector('.hero-txt'),cue=hero.querySelector('.hero-cue');
  let vis=true,req=0;
  const paint=()=>{
    req=0;
    const y=Math.max(0,scrollY),h=hero.offsetHeight||1,p=Math.min(1,y/h);
    px.style.transform=`translate3d(0,${(y*.4).toFixed(1)}px,0)`;
    hero.style.setProperty('--hb',Math.min(1,p*1.6).toFixed(3)); // blur copies of every slide
    tx.style.transform=`translate3d(0,${(-y*.15).toFixed(1)}px,0)`;
    tx.style.opacity=Math.max(0,1-p*1.8).toFixed(3);
    if(cue)cue.style.opacity=Math.max(0,1-p*3).toFixed(3); // the "Scroll" cue goes first
  };
  const ask=()=>{if(vis&&!req)req=requestAnimationFrame(paint)};
  new IntersectionObserver(e=>{vis=e[0].isIntersecting;ask()}).observe(hero);
  addEventListener('scroll',ask,{passive:true});addEventListener('resize',ask);ask();
}

// hero opening: split the title into letters that rise one by one as the aperture opens
const ttl=$('.hero-title');
if(ttl&&!rm){
  ttl.innerHTML=[...ttl.textContent].map((c,i)=>`<span class="ch" aria-hidden="true" style="animation-delay:${(.55+i*.08).toFixed(2)}s">${c}</span>`).join('');
}

// hero slideshow: photos listed in #hero[data-slides] cross-fade every 7s (one photo = no slideshow).
// each entry: path|focus on phones|focus on PCs|opacity. The extra photos start loading only after the page itself has loaded
if(hero&&!rm){
  const box=hero.querySelector('.hero-slides'),list=(hero.dataset.slides||'').split(',').map(s=>s.trim().split('|')).filter(s=>s[0]);
  for(const [src,ph,pc,op] of list.slice(1)){
    const d=document.createElement('div');d.className='hs';
    if(ph)d.style.setProperty('--ph',ph);if(pc)d.style.setProperty('--pc',pc);
    d.innerHTML=`<img decoding="async" class="absolute inset-0 w-full h-full object-cover opacity-80" alt=""><img decoding="async" class="hero-blur absolute inset-0 w-full h-full object-cover" alt="" aria-hidden="true">`;
    if(op)d.firstElementChild.style.opacity=op;
    d._load=()=>{const bi=d.lastElementChild;bi.onerror=()=>{bi.onerror=null;bi.classList.add('raw');bi.src=src}; // no blur file: let CSS blur the photo
      d.firstElementChild.src=src;bi.src=src.replace(/\.(webp|jpe?g|png)$/i,'-blur.webp')};
    box.append(d);
  }
  const sl=[...box.querySelectorAll('.hs')];
  if(sl.length>1){
    const load=()=>sl.forEach(d=>d._load&&d._load());
    document.readyState==='complete'?load():addEventListener('load',load,{once:true});
    let i=0,seen=true;new IntersectionObserver(e=>{seen=e[0].isIntersecting}).observe(hero);
    setInterval(()=>{if(!seen||document.hidden)return;
      const n=(i+1)%sl.length,im=sl[n].firstElementChild;if(!im.complete||!im.naturalWidth)return; // not ready yet: stay on this photo
      sl[i].classList.remove('on');i=n;sl[i].classList.add('on')},7000);
  }
}

// gallery entrance: wall of tiny square tiles (images/wall) inside the button, 5 rows drifting left as one, built when it comes near
const gw=$('.gal-wall');
if(gw){
  const n=+gw.dataset.n||0,R=5,k=Math.ceil(n/R);
  // one "set" = k tiles per row. The set is repeated m times so that it is wider than the button (plus a tile for the
  // brick offset), then the whole thing is doubled; sliding by half loops with no black gap at the right edge.
  let m0=0;
  const fill=()=>{
    const btn=gw.closest('.gal-btn'),bw=btn?btn.clientWidth:innerWidth;
    const s=parseFloat(getComputedStyle(btn||gw).getPropertyValue('--s'))||0;
    const unit=gw.querySelector('.gal-row img')?gw.querySelector('.gal-row img').getBoundingClientRect().width+3:(s||32)+3;
    const m=Math.max(1,Math.ceil((bw+2*unit)/(k*unit)));
    if(m===m0&&gw.children.length)return;m0=m;
    let h='';
    for(let r=0;r<R;r++){
      let row='';for(let c=0;c<k;c++){const i=(r*k+c)%n+1;row+=`<img src="images/wall/wall (${i}).webp" alt="" decoding="async" onload="this.classList.add('ok')" onerror="this.style.display='none'">`}
      const set=row.repeat(m);h+=`<div class="gal-row">${set+set}</div>`;
    }
    gw.innerHTML=h;
    const half=gw.scrollWidth/2;if(half>0)gw.style.animationDuration=(half/14).toFixed(1)+'s'; // ~14px/s (tiles are tiny; the flicker below assumes this speed)
  };
  const build=()=>{
    gw.innerHTML='<div class="gal-row"><img alt=""></div>';m0=0; // one probe tile to measure the real tile size
    fill();
    let rt;addEventListener('resize',()=>{clearTimeout(rt);rt=setTimeout(fill,200)});
    // like a failing fluorescent tube: now and then one tile inside the button flickers on, then fades back
    const btn=gw.closest('.gal-btn');let vis=false;
    if(btn&&!rm){
      new IntersectionObserver(es=>{vis=es[0].isIntersecting}).observe(btn);
      const lite=(b,txt,used)=>{
        const c=[...gw.querySelectorAll('img.ok')].filter(i=>{if(used.has(i))return false;const r=i.getBoundingClientRect();if(!(r.left>b.left+4&&r.right<b.right-30))return false;return !txt.some(s=>r.right>s.left-10&&r.left<s.right+10&&r.bottom>s.top-8&&r.top<s.bottom+8)});
        const i=c[Math.random()*c.length|0];if(!i)return;used.add(i);
        const r=i.getBoundingClientRect(),l=document.createElement('img'),short=Math.random()<.4,dur=short?.75:1.7;
        l.className='gal-lit'+(short?' short':'');l.src=i.src;l.alt='';
        Object.assign(l.style,{left:(r.left-b.left-1)+'px',top:(r.top-b.top-1)+'px',width:r.width+'px',height:r.height+'px'});
        l.style.setProperty('--dx',(-14*dur).toFixed(1)+'px'); // same drift as the wall (~14px/s)
        // spill: the light also falls on the tiles around it. Copies of the neighbours sit over the shade, fading out with distance
        // (radial mask in fx.css) and flickering in step with the lit tile; tiles behind the text stay dark
        const sp=document.createElement('div'),R=r.width*1.25,mx=(r.left+r.right)/2,my=(r.top+r.bottom)/2;
        sp.className='gal-spill'+(short?' short':'');
        Object.assign(sp.style,{left:(mx-R-b.left-1)+'px',top:(my-R-b.top-1)+'px',width:R*2+'px',height:R*2+'px'});
        sp.style.setProperty('--dx',(-14*dur).toFixed(1)+'px');
        gw.querySelectorAll('img.ok').forEach(o=>{
          if(o===i)return;const q=o.getBoundingClientRect();
          if(q.right<mx-R||q.left>mx+R||q.bottom<my-R||q.top>my+R)return;
          if(txt.some(s=>q.right>s.left-6&&q.left<s.right+6&&q.bottom>s.top-4&&q.top<s.bottom+4))return;
          const n=document.createElement('img');n.src=o.src;n.alt='';
          Object.assign(n.style,{left:(q.left-mx+R)+'px',top:(q.top-my+R)+'px',width:q.width+'px',height:q.height+'px'});sp.append(n);
        });
        btn.querySelector('.gal-shade').after(sp,l);l.addEventListener('animationend',e=>{if(e.animationName==='galFlick'){l.remove();sp.remove()}});
      };
      const flick=()=>{
        setTimeout(flick,600+Math.random()*1900);
        if(!vis||document.hidden)return;
        const txt=[...btn.querySelectorAll('span')].map(s=>s.getBoundingClientRect()); // keep the text readable: never light a tile right behind it
        const b=btn.getBoundingClientRect(),used=new Set(),n=Math.random()<.25?3:Math.random()<.45?2:1; // sometimes a burst of 2-3
        for(let k=0;k<n;k++)setTimeout(()=>lite(b,txt,used),k*(60+Math.random()*160));
      };
      setTimeout(flick,1500);
    }
  };
  const io=new IntersectionObserver(es=>{if(es.some(e=>e.isIntersecting)){io.disconnect();build()}},{rootMargin:'800px 0px'});
  io.observe(gw.closest('.gal-gate')||gw);
}

// AF-frame cursor (mouse only)
const af=fine&&!rm?document.body.appendChild(Object.assign(document.createElement('div'),{className:'af',innerHTML:'<b></b><b></b><b></b><b></b>'})):null;
if(af){
  let tx=0,ty=0,x=0,y=0,on=0;
  addEventListener('pointermove',e=>{
    tx=e.clientX;ty=e.clientY;
    if(!on){on=1;x=tx;y=ty;af.style.opacity=1}
    af.classList.toggle('lock',!!e.target.closest('.gallery-item'));
  },{passive:true});
  document.documentElement.addEventListener('mouseleave',()=>{af.style.opacity=0});
  document.documentElement.addEventListener('mouseenter',()=>{if(on)af.style.opacity=1});
  const tick=()=>{x+=(tx-x)*.2;y+=(ty-y)*.2;af.style.transform=`translate(${x}px,${y}px)`;requestAnimationFrame(tick)};
  requestAnimationFrame(tick);
}
})();

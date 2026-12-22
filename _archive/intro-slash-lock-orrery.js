// ARCHIVE (2026-12-22): the logo intros used before the glitch ones. Not published (.vercelignore).
//   a 一閃 / e 照準ロック / o 天球儀 / b 絞りの陣
// To bring them all back: copy this file over /intro.js. To mix some in with the current ones: copy the entry (a, e, o, b)
// and the helpers it uses into intro.js and add its letter to `names`.
// The showy versions of the logo intro, drawn on a canvas (fx.js introRun plays them and then flies the logo to the header).
// Each one: end = seconds until the logo is complete, f(t) = draw the frame at t (also called a little past end, for afterglow).
// Coordinates: the logo is 46 x 34 units, its centre is the origin, u = pixels per unit.
//   a: slash           - a cut of light across the screen shrinks into the logo's diagonal, the other strokes fly in from outside
//   b: aperture circle - lens scale, f-numbers and blade lines turn like a magic circle around the logo (not in the rotation, only with ?intro=b)
//   e: target lock     - hairlines cross the whole screen and the crossings lock into the logo
//   o: orrery          - three rings turning in 3D fall into one plane, then burst outwards
window.nsIntroFx=(()=>{
let c,W,H,u;
const TAU=Math.PI*2,cl=x=>Math.min(1,Math.max(0,x)),seg=(t,a,b)=>cl((t-a)/(b-a)),mix=(a,b,k)=>a+(b-a)*k,
  io=x=>x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2,out=x=>1-Math.pow(1-x,4),X=x=>(x-23)*u,Y=y=>(y-17)*u;
const ln=(x1,y1,x2,y2,w,a)=>{if(a<=0)return;c.globalAlpha=cl(a);c.lineWidth=w;c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.stroke()};
const ring=(r,w,a,to=TAU)=>{if(a<=0||r<=0)return;c.globalAlpha=cl(a);c.lineWidth=w;c.beginPath();c.arc(0,0,r,0,to);c.stroke()};
const halo=(x,y,r,a)=>{if(a<=0)return;const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,`rgba(255,255,255,${cl(a)})`);g.addColorStop(.25,`rgba(205,222,232,${cl(a)*.35})`);g.addColorStop(1,'rgba(140,170,185,0)');c.globalAlpha=1;c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);c.fillStyle='#fff'};
const shock=(t,t0,R,a=1)=>{const k=seg(t,t0,t0+.45);if(k<=0||k>=1)return;ring(R*out(k),2.5*(1-k)+.4,(1-k)*.8*a);ring(R*.82*out(k),.8,(1-k)*.35*a)};
const sparks=(t,t0,n,s,seed)=>{const d=t-t0;if(d<0||d>.6)return;const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
  for(let i=0;i<n;i++){const a=rnd()*TAU,v=(.35+rnd())*s,k=d/(.25+rnd()*.35);if(k>=1)continue;const r=v*out(k),l=r-v*.12*(1-k),x=Math.cos(a),y=Math.sin(a);ln(x*r,y*r,x*l,y*l,1.2,(1-k)*.9)}};
const font=px=>{c.font=`300 ${px}px Montserrat,"Helvetica Neue",Arial,sans-serif`;c.textAlign='center';c.textBaseline='middle'};
// all strokes of the logo go into one path, so where they overlap the tone stays even
const DIAG=[[0,0],[1.68,0],[46,32.76],[46,34],[44.32,34],[0,1.24]],R4=(a,b,x,y)=>[[a,b],[x,b],[x,y],[a,y]];
const fill=(ps,a)=>{if(a<=0)return;c.globalAlpha=cl(a);c.beginPath();for(const p of ps){p.forEach((q,i)=>i?c.lineTo(X(q[0]),Y(q[1])):c.moveTo(X(q[0]),Y(q[1])));c.closePath()}c.fill('nonzero')};
const ups=v=>[R4(0,0,2,34*v),[[44,34-34*v],[46,34-34*v],[46,34],[44,34]]],bars=v=>[R4(0,0,37*v,2),R4(46-37*v,32,46,34)];
const logo=()=>fill([DIAG,...ups(1),...bars(1)],1);
const SP=[[37,1],[1,1],[45,33],[9,33]],SL=[36,Math.hypot(44,32),36],ST=SL[0]+SL[1]+SL[2];
const sDraw=(k,g)=>{ // S in one stroke, with a soft glow while it is being drawn
  if(k<=0)return;let d=k*ST,i=0;while(i<2&&d>SL[i])d-=SL[i++];const f=cl(d/SL[i]),ex=mix(SP[i][0],SP[i+1][0],f),ey=mix(SP[i][1],SP[i+1][1],f);
  for(const [w,a] of g?[[7,.025],[5.2,.03],[3.8,.045],[2.7,.06],[1.8,.09],[1,1]]:[[1,1]]){
    c.save();if(w===1){c.beginPath();c.rect(X(0),Y(0),46*u,34*u);c.clip();c.miterLimit=12}else c.lineJoin=c.lineCap='round';
    c.globalAlpha=a;c.lineWidth=2*u*w;c.beginPath();c.moveTo(X(37),Y(1));for(let j=1;j<=i;j++)c.lineTo(X(SP[j][0]),Y(SP[j][1]));c.lineTo(X(ex),Y(ey));c.stroke();c.restore()}
};
const nThenS=d=>{ // N grows out of the diagonal, dims, S is drawn over it (0.7s)
  if(d<=0)return;if(d>=.7)return logo();
  const k=io(seg(d,.28,.58));fill([DIAG,...ups(out(seg(d,0,.24)))],mix(mix(1,.18,seg(d,.26,.34)),1,seg(d,.6,.7)));sDraw(k,k<1)};
const F=['1.2','1.4','1.8','2','2.8','4','5.6','8','11','16','22'],WORDS='NS PHOTOGRAPHY · FRAGMENTS · LIGHT · SHADOW · MOMENT · ';
return{
  names:['a','e','o'], // the ones picked at random
  setup(ctx,w,h,unit){c=ctx;W=w;H=h;u=unit;c.fillStyle=c.strokeStyle='#fff'},
  a:{end:.98,f(t){
    if(t>=.98)return logo();
    const L=Math.hypot(W,H),q=Math.hypot(44,32),dx=44/q,dy=32/q,cut=out(seg(t,.03,.15)),back=io(seg(t,.2,.42)),h=mix(L*.6,q/2*u,back),e=mix(-h,h,cut);
    if(t<.42&&cut>0){
      const o=out(seg(t,.12,.22))*(1-seg(t,.22,.4));
      if(o>0){c.save();c.rotate(Math.atan2(dy,dx));const g=c.createLinearGradient(0,-H*.35,0,H*.35);g.addColorStop(0,'rgba(120,145,158,0)');g.addColorStop(.5,'rgba(190,212,224,.34)');g.addColorStop(1,'rgba(120,145,158,0)');c.globalAlpha=o;c.fillStyle=g;c.fillRect(-L,-H*.35,2*L,H*.7);c.restore()}
      const w=mix(2.4,2*u*.82,back);for(const [m,a] of [[9,.05],[4.5,.1],[2.2,.2],[1,1]])ln(-dx*h,-dy*h,dx*e,dy*e,m>1?2.4*m:w,m>1?a*(1-back):1);
      if(cut<1)halo(dx*e,dy*e,70,.9)}
    sparks(t,.14,26,W*.5,11);
    if(t>=.42){const far=Math.max(W,H)/u,n=(1-out(seg(t,.4,.58)))*far,m=(1-out(seg(t,.6,.8)))*far;
      fill([DIAG,R4(0,0,2,34+n),R4(44,-n,46,34)],mix(mix(1,.2,seg(t,.56,.64)),1,seg(t,.84,.95)));
      if(t>.6)fill([DIAG,R4(0,0,37+m,2),R4(9-m,32,46,34)],1)}}},
  b:{end:1,f(t){
    const R=Math.min(W*.42,230),sc=mix(1,.9,io(seg(t,.88,1))),fade=1-seg(t,.98,1.1),rot=mix(-1.5,0,out(seg(t,0,.95))),s=TAU*io(seg(t,0,.3));
    if(fade>0){
      c.save();c.scale(sc,sc);c.rotate(rot);ring(R,1.4,.9*fade,s);ring(R*.93,.6,.5*fade,s);
      for(let i=0;i<66;i++){const a=i/66*TAU,m=i%6===0,q=m?.86:.9;if(a>s)break;ln(Math.cos(a)*R*.93,Math.sin(a)*R*.93,Math.cos(a)*R*q,Math.sin(a)*R*q,m?1.4:.7,(m?.9:.5)*fade)}
      font(R*.075);F.forEach((x,i)=>{const a=i/11*TAU;if(a>s)return;c.save();c.rotate(a);c.globalAlpha=.75*fade;c.fillText(x,0,-R*1.08);c.restore()});c.restore();
      c.save();c.scale(sc,sc);c.rotate(-rot*1.4);const r=R*.8,p=out(seg(t,.12,.5));
      for(let i=0;i<11;i++){const a=i/11*TAU,b=(i+4)/11*TAU,x=Math.cos(a)*r,y=Math.sin(a)*r;ln(x,y,mix(x,Math.cos(b)*r,p),mix(y,Math.sin(b)*r,p),.7,.42*fade*seg(t,.1,.2)*(1-.55*seg(t,.4,.6)))}
      ring(r,.8,.6*fade*p);c.restore()}
    nThenS(t-.28);if(t>.98)halo(0,0,R*1.2,.45*(1-seg(t,.98,1.2)));shock(t,.96,R*1.9)}},
  e:{end:1,f(t){
    const far=Math.max(W,H),q=Math.hypot(44,32),dx=44/q,dy=32/q,k=i=>out(seg(t,i*.045,i*.045+.26)),back=1-io(seg(t,.62,.9)),al=.6*(1-seg(t,.85,1));
    const hv=(v,p,i,dir)=>{if(!k(i))return;const a=-far*dir*back,b=mix(-far*dir,far*dir,k(i))*back;v?ln(p,a,p,b,.8,al):ln(a,p,b,p,.8,al)};
    if(al>0){hv(1,X(1),0,1);hv(1,X(45),1,-1);hv(0,Y(1),3,-1);hv(0,Y(33),4,1);if(k(2)){const e=mix(-far,far,k(2))*back;ln(-dx*far*back,-dy*far*back,dx*e,dy*e,.8,al)}}
    const n=out(seg(t,.42,.6)),s=out(seg(t,.62,.8));
    if(t>=.98)logo();else{if(n)fill([DIAG,...ups(n)],mix(mix(1,.2,seg(t,.58,.66)),1,seg(t,.86,.98)));if(s)fill([DIAG,...bars(s)],1)}
    [[1,1],[45,1],[1,33],[45,33]].forEach((p,i)=>{const z=seg(t,.3+i*.05,.42+i*.05),a=1-seg(t,.86,1);if(z<=0||a<=0)return;const r=mix(34,9,out(z));
      c.save();c.translate(X(p[0]),Y(p[1]));c.rotate((1-out(z))*1.6);c.globalAlpha=a;c.lineWidth=1.2;for(let j=0;j<4;j++){c.rotate(TAU/4);c.beginPath();c.moveTo(-r,-r*.4);c.lineTo(-r,-r);c.lineTo(-r*.4,-r);c.stroke()}c.restore();
      halo(X(p[0]),Y(p[1]),40,.8*z*(1-seg(t,.42+i*.05,.6+i*.05)))});
    if(t>.9)halo(0,0,50*u,.35*(1-seg(t,.9,1.15)))}},
  o:{end:1.02,f(t){
    const R=Math.min(W*.4,215),al=seg(t,0,.12)*(1-seg(t,1.0,1.22)),lock=out(seg(t,.0,.86)),burst=out(seg(t,.98,1.25));
    // a tilted ring seen from the front is just a squeezed one: rotate, squash, rotate, then stroke without the squash
    const tilt=(axis,ang,spin,draw)=>{c.save();c.rotate(axis);c.scale(1,Math.cos(ang));c.rotate(-axis+spin);draw();c.restore()};
    const circ=(r,w,a,axis,ang,spin)=>{c.save();tilt(axis,ang,spin,()=>{c.beginPath();c.arc(0,0,r,0,TAU)});c.beginPath();c.ellipse(0,0,r,Math.max(.01,r*Math.abs(Math.cos(ang))),axis,0,TAU);c.globalAlpha=cl(a);c.lineWidth=w;c.stroke();c.restore()};
    const g=mix(.55,1,out(seg(t,0,.35)))*(1+burst*.55),un=1-lock;
    if(al>0){[[1,.4,5.2,3.4],[.84,2.1,-6.4,-2.6],[.66,-.9,7.6,4]].forEach(([k,ax,ang,sp],i)=>{
      const r=R*k*g,A=ax+un*1.4,G=ang*un,S=sp*un;
      circ(r,i?1:1.5,.85*al,A,G,S);if(i<2)circ(r*.95,.6,.45*al,A,G,S);
      tilt(A,G,S,()=>{
        if(i===0){const n=WORDS.length*2;font(r*.062);for(let j=0;j<n;j++){c.save();c.rotate(j/n*TAU);c.globalAlpha=.8*al;c.fillText(WORDS[j%WORDS.length],0,-r*1.07);c.restore()}
          for(let j=0;j<72;j++){const a=j/72*TAU,q=j%6?.925:.89;ln(Math.cos(a)*r*.95,Math.sin(a)*r*.95,Math.cos(a)*r*q,Math.sin(a)*r*q,.8,(j%6?.4:.9)*al)}}
        if(i===1)for(const o of [0,TAU/8]){c.globalAlpha=.4*al*(1-.5*seg(t,.45,.65));c.lineWidth=.8;c.beginPath();for(let j=0;j<4;j++){const a=o+j*TAU/4;c[j?'lineTo':'moveTo'](Math.cos(a)*r*.95,Math.sin(a)*r*.95)}c.closePath();c.stroke()}
        for(let j=0;j<4;j++){const a=(j+(i%2)/2)*TAU/4,x=Math.cos(a)*r,y=Math.sin(a)*r;c.globalAlpha=al;c.save();c.translate(x,y);c.rotate(a);c.beginPath();c.moveTo(-4,0);c.lineTo(0,-4);c.lineTo(4,0);c.lineTo(0,4);c.closePath();c.fill();c.restore()}
      })})}
    nThenS(t-.3);if(t>.98)halo(0,0,R*1.2,.4*(1-seg(t,.98,1.22)));shock(t,.98,Math.hypot(W,H)*.5,.7)}}
}})();

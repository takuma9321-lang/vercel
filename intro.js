// The logo intros drawn on a canvas (fx.js introRun plays one and then flies the logo to the header).
// Each one: end = seconds until the logo is complete, f(t) = draw the frame at t (also called a little past end, for afterglow).
// The origin is the centre of the logo box (46 x 34 units, u = pixels per unit). White only, no sideways shake.
//   d: broken data - square pieces of N and S lie scattered like a corrupt image and click into place one by one
//   t: old TV tube - a line opens into a picture that rolls vertically (N, S, logo) and settles
// Earlier ones (slash, target lock, orrery, aperture circle) are kept in _archive/.
window.nsIntroFx=(()=>{
let c,W,H,u,D,X0,Y0,key='';const IM={};
const cl=x=>Math.min(1,Math.max(0,x)),seg=(t,a,b)=>cl((t-a)/(b-a)),mix=(a,b,k)=>a+(b-a)*k,out=x=>1-Math.pow(1-x,4);
let sd=1;const rnd=()=>(sd=sd*16807%2147483647)/2147483647,rr=(a,b)=>a+(b-a)*rnd(),seed=n=>{sd=(n*7919+13)%2147483647||1;rnd();rnd();rnd()};
const step=t=>Math.floor(t*20); // glitches jump, 20 times a second
const DIAG=[[0,0],[1.68,0],[46,32.76],[46,34],[44.32,34],[0,1.24]],R=(a,b,x,y)=>[[a,b],[x,b],[x,y],[a,y]],UP=[R(0,0,2,34),R(44,0,46,34)],BAR=[R(0,0,37,2),R(9,32,46,34)];
const image=ps=>{const o=document.createElement('canvas');o.width=Math.ceil(46*u*D);o.height=Math.ceil(34*u*D);const x=o.getContext('2d');x.scale(u*D,u*D);x.fillStyle='#fff';x.beginPath();ps.forEach(p=>{p.forEach((q,i)=>i?x.lineTo(...q):x.moveTo(...q));x.closePath()});x.fill('nonzero');return o};
// a piece of N, S or L(ogo): x, y, w, h are 0..1 of the logo box; dx, dy move it, in pixels
const bit=(k,x,y,w,h,dx=0,dy=0,a=1)=>{const o=IM[k],sx=Math.round(x*o.width),sy=Math.round(y*o.height),sw=Math.min(o.width,Math.round((x+w)*o.width))-sx,sh=Math.min(o.height,Math.round((y+h)*o.height))-sy;
  if(sw<1||sh<1||a<=0)return;c.globalAlpha=a;c.drawImage(o,sx,sy,sw,sh,X0+sx/D+dx,Y0+sy/D+dy,sw/D,sh/D)};
const all=(k,dy=0,a=1)=>bit(k,0,0,1,1,0,dy,a);
return{
  names:['d','t'], // the ones picked at random (with two they simply take turns)
  setup(ctx,w,h,unit){c=ctx;W=w;H=h;u=unit;c.fillStyle='#fff';const m=c.getTransform();D=m.a;
    X0=(Math.round(m.e-23*u*D)-m.e)/D;Y0=(Math.round(m.f-17*u*D)-m.f)/D; // whole device pixels, or hairlines show between the pieces
    const n=u+'/'+D;if(n!==key){key=n;IM.N=image([DIAG,...UP]);IM.S=image([DIAG,...BAR]);IM.L=image([DIAG,...UP,...BAR])}},
  d:{end:1,f(t){
    if(t>=1)return all('L');
    const nx=8,ny=6,w=46*u/nx,h=34*u/ny;
    for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const id=j*nx+i;seed(id*31+7);const at=.16+rnd()*.72; // when this square gets repaired
      if(t>at)bit('L',i/nx,j/ny,1/nx,1/ny);
      else{seed(id*17+step(t)*101);if(rnd()<mix(.25,.75,seg(t,0,.3))){const si=Math.floor(rnd()*nx),sj=Math.floor(rnd()*ny),z=mix(1.5,.4,seg(t,0,.8));
        bit(rnd()<.5?'N':'S',si/nx,sj/ny,1/nx,1/ny,(i-si+Math.round(rr(-3,3)*z))*w,(j-sj+Math.round(rr(-3,3)*z))*h,rr(.3,1))}}
      if(t>at-.03&&t<at+.05){c.globalAlpha=.22;c.fillRect(X0+i*w,Y0+j*h,w,h)}}}},
  t:{end:1.05,f(t){
    if(t>=1.05)return all('L');
    const wide=out(seg(t,0,.12)),open=out(seg(t,.12,.3)),bw=Math.min(W*.86,46*u*1.7),bh=34*u*1.9;
    if(t<.3){c.globalAlpha=mix(.08,1,(1-seg(t,.12,.17))*.75)*mix(.3,1,1-seg(t,.16,.3));const y=Math.max(1.2,bh/2*open);c.fillRect(-bw/2*wide,-y,bw*wide,2*y)}
    if(t<.18)return;
    const a=seg(t,.18,.26),fade=1-seg(t,.85,1.05),roll=(1-out(seg(t,.2,.86)))*bh*3,off=roll%bh,n=Math.floor(roll/bh),pic=['L','S','N','N','N'];
    c.save();c.beginPath();c.rect(-bw/2,-bh/2*open,bw,bh*open);c.clip();
    const g=c.createLinearGradient(0,-bh/2,0,bh/2);g.addColorStop(0,'rgba(150,175,186,0)');g.addColorStop(.5,'rgba(150,175,186,.16)');g.addColorStop(1,'rgba(150,175,186,0)');c.globalAlpha=fade;c.fillStyle=g;c.fillRect(-bw/2,-bh/2,bw,bh);c.fillStyle='#fff';
    all(pic[n],off,a);all(pic[n+1],off-bh,a);if(off>2){c.globalAlpha=.3*fade;c.fillRect(-bw/2,off-bh/2-3,bw,2)}
    seed(step(t)+9);for(let i=0;i<60;i++){c.globalAlpha=rr(.05,.35)*fade;c.fillRect(rr(-.5,.5)*bw,rr(-.5,.5)*bh,rr(1,7),1)}
    c.globalAlpha=.42*fade;c.fillStyle='#000';for(let y=-bh/2+(t*60)%4;y<bh/2;y+=4)c.fillRect(-bw/2,y,bw,1.6);c.restore()}}
}})();

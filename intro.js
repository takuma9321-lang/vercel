// The logo intros drawn on a canvas (fx.js introRun plays one and then flies the logo to the header).
// Each one: end = seconds until the logo is complete, f(t) = draw the frame at t (also called a little past end, for afterglow).
// The origin is the centre of the logo box (46 x 34 units, u = pixels per unit). White only, no sideways shake.
//   d: broken data - square pieces of N and S lie scattered like a corrupt image and click into place one by one
//   t: old TV tube - a line opens into a picture that rolls vertically (N, S, logo) and settles
//   board:  circuit board - traces run in from the edges, the current flickers N and then S alight
//   sensor: sensor readout - a scan line passes three times: coarse mosaic N, finer S, sharp logo
//   text:   0/1 and symbols swarm and settle into N, S, logo
//   wave:   oscilloscope - a flat trace swells into a wave, becomes N, and its uprights fold over into S
//   led:    LED board - dots light up column by column as N, S, logo, then melt into solid lines
//   light:  a black relief and one lamp - lit from the side the uprights shine (N), from above the bars do (S), from the front the logo
//   focus:  uprights near, bars far - the lens pulls focus from N to S, then stops down until everything is sharp
//   horizon: a line of light opens on the horizon behind the logo standing there as a solid, then the logo turns white (WebGL; plain fade without it)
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
// shared by the electronic ones: strokes, a polyline drawn up to k of its length, and how much ink falls in each cell of a grid
const io=x=>x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2,X=x=>(x-23)*u,Y=y=>(y-17)*u;
const poly=(p,w,a)=>{if(a<=0||p.length<2)return;c.globalAlpha=cl(a);c.lineWidth=w;c.beginPath();p.forEach((q,i)=>i?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1]));c.stroke()};
const part=(p,k)=>{let L=0,l=[];for(let i=1;i<p.length;i++){l.push(Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]));L+=l[i-1]}let d=L*k,o=[p[0]];for(let i=1;i<p.length;i++){if(d>=l[i-1]){o.push(p[i]);d-=l[i-1]}else{const f=d/l[i-1];o.push([mix(p[i-1][0],p[i][0],f),mix(p[i-1][1],p[i][1],f)]);break}}return o};
const covs={};const cov=(k,nx,ny)=>{const id=k+nx+'x'+ny+key;if(covs[id])return covs[id];const o=document.createElement('canvas');o.width=nx;o.height=ny;const x=o.getContext('2d');const s=4,b=document.createElement('canvas');b.width=nx*s;b.height=ny*s;const y=b.getContext('2d');y.imageSmoothingQuality='high';y.drawImage(IM[k],0,0,nx*s,ny*s);const d=y.getImageData(0,0,nx*s,ny*s).data,r=new Float32Array(nx*ny);for(let j=0;j<ny*s;j++)for(let i=0;i<nx*s;i++)r[(j/s|0)*nx+(i/s|0)]+=d[(j*nx*s+i)*4+3]/255/s/s;return covs[id]=r};
const dot=(x,y,r)=>{c.beginPath();c.arc(x,y,r,0,7);c.fill()};
// horizon: the logo as five solid boxes seen from straight ahead, one light behind it, and a glossy floor. Drawn by the graphics chip, only when this one is picked
const HZ=`precision highp float;uniform vec2 C,S;uniform float U,T,L,Z;float gE=0.;
struct H{float t;vec3 n;};
void nf(vec3 o,vec3 d,vec3 h,out float a,out float b,out vec3 n){vec3 m=1./d,k=o*m,q=abs(m)*h,u=-k-q,v=-k+q;a=max(max(u.x,u.y),u.z);b=min(min(v.x,v.y),v.z);n=-sign(d)*step(u.yzx,u.xyz)*step(u.zxy,u.xyz);}
void ed(vec3 p,vec3 h,vec3 n){vec3 e=(1.-abs(n))*smoothstep(.42,0.,h-abs(p));gE=max(max(e.x,e.y),e.z);}
void bx(vec3 o,vec3 d,vec2 c,vec2 s,inout float r){vec3 q=o-vec3(c,Z),h=vec3(s,Z),n;float a,b;nf(q,d,h,a,b,n);if(a<b&&a>0.&&a<r){r=a;ed(q+d*a,h,n);}}
float logo(vec2 p){vec3 o=vec3(0,0,-125),d=vec3(p,125)+1e-4,q=o-vec3(0,0,Z),n;float r=1e5,A,B;nf(q,d,vec3(23,17,Z),A,B,n);if(A>B)return r;
bx(o,d,vec2(-22,0),vec2(1,17),r);bx(o,d,vec2(22,0),vec2(1,17),r);bx(o,d,vec2(-4.5,16),vec2(18.5,1),r);bx(o,d,vec2(4.5,-16),vec2(18.5,1),r);
const float c=.80904,s=-.58775;vec3 e=d,h=vec3(30,.98,Z);q.xy=vec2(q.x*c+q.y*s,-q.x*s+q.y*c);e.xy=vec2(e.x*c+e.y*s,-e.x*s+e.y*c);float a,b;nf(q,e,h,a,b,n);float t=max(a,A);if(t<min(b,B)&&t<r){r=t;if(a>A)ed(q+e*a,h,n);}return r;}
void main(){vec2 p=(gl_FragCoord.xy-C)/U;float s=smoothstep(-.12,1.,T),y=p.y+17.,w=mix(1.5,38.,s*s);vec2 z=vec2(p.x,abs(y));
float g=exp(-z.y*mix(2.6,1.3,s))*exp(-z.x*z.x/(w*w*1.6))*1.7+exp(-length(z*vec2(.55,1.))*mix(.2,.062,s))*.42*s;vec3 b=vec3(.72,.84,.92)*g*smoothstep(0.,.25,T),c;bool hit=false;
if(y<0.){c=b*.42*exp(y*.16);if(logo(vec2(p.x,-34.-p.y))<9e4)c*=.12;}
else{hit=logo(p)<9e4;c=hit?vec3(.004,.006,.008)+vec3(.72,.84,.92)*s*.12*gE*exp(-y*.05):b;}
c*=1.-.32*smoothstep(.3,1.1,length((gl_FragCoord.xy-S*.5)/S.y)*.8);c=pow(1.-exp(-c*1.55),vec3(.86));
c+=(fract(sin(dot(gl_FragCoord.xy+T*61.,vec2(12.9898,78.233)))*43758.5)-.5)*.022*(1.-L);
vec3 k=vec3(.0196);gl_FragColor=vec4(hit?mix(c,vec3(1),L):mix(max(c,k),k,L),1);}`;
let gl,gc,gu;
const glOn=()=>{if(gl!==undefined)return gl;gl=null;try{gc=document.createElement('canvas');const g=gc.getContext('webgl',{alpha:false,antialias:false,preserveDrawingBuffer:true});if(!g)return gl;
  const q=g.createProgram();for(const [t,s] of [[g.VERTEX_SHADER,'attribute vec2 a;void main(){gl_Position=vec4(a,0,1);}'],[g.FRAGMENT_SHADER,HZ]]){const h=g.createShader(t);g.shaderSource(h,s);g.compileShader(h);g.attachShader(q,h)}
  g.bindAttribLocation(q,0,'a');g.linkProgram(q);if(!g.getProgramParameter(q,g.LINK_STATUS))return gl;g.useProgram(q);g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),g.STATIC_DRAW);g.enableVertexAttribArray(0);g.vertexAttribPointer(0,2,g.FLOAT,false,0,0);
  gu={};for(const n of ['C','S','U','T','L','Z'])gu[n]=g.getUniformLocation(q,n);gl=g}catch(e){}return gl};
const FX={
  names:['d','t','board','sensor','text','wave','led','light','focus','horizon'], // the ones picked at random
  setup(ctx,w,h,unit){c=ctx;W=w;H=h;u=unit;c.fillStyle=c.strokeStyle='#fff';const m=c.getTransform();D=m.a;
    X0=(Math.round(m.e-23*u*D)-m.e)/D;Y0=(Math.round(m.f-17*u*D)-m.f)/D; // whole device pixels, or hairlines show between the pieces
    const n=u+'/'+D;if(n!==key){key=n;IM.N=image([DIAG,...UP]);IM.S=image([DIAG,...BAR]);IM.L=image([DIAG,...UP,...BAR]);IM.U=image(UP);IM.B=image(BAR);IM.D=image([DIAG]);
      IM.K=image([DIAG,...UP,...BAR]);const k=IM.K.getContext('2d');k.globalCompositeOperation='source-in';k.fillStyle='#050505';k.fillRect(0,0,999,999)}}, // K = the logo in black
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
    c.globalAlpha=.42*fade;c.fillStyle='#000';for(let y=-bh/2+(t*60)%4;y<bh/2;y+=4)c.fillRect(-bw/2,y,bw,1.6);c.restore()}},
  board:{end:1.05,f(t){
    if(t>=1.05)return all('L');seed(77);const al=1-seg(t,.8,1.05);
    for(let s=0;s<4;s++)for(let i=0;i<9;i++){const h=s<2,sg=s%2?1:-1,pos=mix(-1,1,i/8),a=(h?17:23)*u*1.25*pos,e=(h?23:17)*u+rr(10,34),st=rr(14,60),jog=(rnd()<.5?-1:1)*rr(12,46),t0=rr(0,.14),pin=i%4===0;
      let p=[[e,a],[e+st,a],[e+st+Math.abs(jog),a+jog],[Math.max(h?W/2:H/2,e+st+Math.abs(jog))+4,a+jog]];if(pin){const q=h?[23*u-u,Math.sign(pos)*16*u]:[17*u-u,Math.sign(pos)*22*u];p=[[q[0],pos?q[1]:0],[e-Math.abs((pos?q[1]:0)-a),pos?q[1]:0],...p]}
      p=p.map(q=>h?[sg*q[0],q[1]]:[q[1],sg*q[0]]).reverse();const k=1-Math.pow(1-seg(t,t0,t0+.36),2),g=part(p,k);poly(g,.9,.38*al);
      const q=g[g.length-1];if(k<1&&k>0){c.globalAlpha=.9;dot(q[0],q[1],1.8);poly(part(p,k).slice(-2).map((v,n,A)=>n?v:[mix(A[1][0],v[0],Math.min(1,26/(Math.hypot(v[0]-A[1][0],v[1]-A[1][1])||1))),mix(A[1][1],v[1],Math.min(1,26/(Math.hypot(v[0]-A[1][0],v[1]-A[1][1])||1)))]),1.6,.9)}
      else if(k===1){c.globalAlpha=(.4+.6*(1-seg(t,t0+.36,t0+.6)))*al;dot(q[0],q[1],2.2);const z=seg(t,.44+rnd()*.2,.7+rnd()*.1);if(z>0&&z<1){const v=part(p,z),b=v[v.length-1];c.globalAlpha=.85*al;dot(b[0],b[1],1.6)}}}
    seed(step(t));const f1=t>.44?(t<.54?(rnd()<.5?.25:1):mix(1,.25,seg(t,.62,.68))):0,f2=t>.68?(t<.78?(rnd()<.5?.3:1):1):0;
    if(t>.9)all('L');else{all('N',0,f1);if(f2)all('S',0,f2)}}},
  sensor:{end:1.0,f(t){
    if(t>=1)return all('L');const LW=46*u,LH=34*u,ps=[[0,.32,'N',12,9],[.34,.62,'S',23,17],[.66,.96,'L',0,0]];
    const top=-LH/2-LH*.35,bot=LH/2+LH*.35;
    const pic=(k,nx,ny,y0,y1,q)=>{c.save();c.beginPath();c.rect(-W/2,y0,W,y1-y0);c.clip();if(!nx)all(k);else{const r=cov(k,nx,ny),w=LW/nx,h=LH/ny;seed(q*50+3);for(let j=-3;j<ny+3;j++)for(let i=-4;i<nx+4;i++){const v=i>=0&&j>=0&&i<nx&&j<ny?Math.min(1,r[j*nx+i]*(q?1.6:2.2)):0,z=rnd()*(q?.05:.1);c.globalAlpha=Math.min(1,v+z);c.fillRect(X0+i*w,Y0+j*h,w-.8,h-.8)}}c.restore()};
    for(let q=0;q<3;q++){const [a,b,k,nx,ny]=ps[q],y=mix(top,bot,seg(t,a,b));if(t<a)break;if(q&&t<b){const o=ps[q-1];pic(o[2],o[3],o[4],y,bot+99,q-1)}if(q===2||t<ps[q+1][0])pic(k,nx,ny,-999,y,q);
      if(t<b){c.globalAlpha=.9;c.fillRect(-W/2,y-.8,W,1.6);c.globalAlpha=.1;c.fillRect(-W/2,y-16,W,16);c.globalAlpha=.06;c.fillRect(-W/2,y-34,W,18)}}}},
  text:{end:1.05,f(t){
    if(t>=1.05)return all('L');const nx=27,ny=14,w=46*u/nx,h=34*u/ny,s=seg(t,.84,1.02),CH='01010110<>/{}[]#$%&*+=;:NS';
    c.font=`700 ${h*1.12}px ui-monospace,Menlo,Consolas,monospace`;c.textAlign='center';c.textBaseline='middle';
    const wt=[['N',1-seg(t,.46,.54)],['S',seg(t,.46,.54)],['L',seg(t,.64,.78)]],out0=mix(.34,0,io(seg(t,.05,.6))),inn=seg(t,.06,.34);
    for(let j=-9;j<ny+9;j++)for(let i=-7;i<nx+7;i++){let v=0;if(i>=0&&j>=0&&i<nx&&j<ny)for(const [k,a] of wt)v=Math.max(v,Math.min(1,cov(k,nx,ny)[j*nx+i]*3)*a);
      const id=(j+20)*61+i+20;const st=step(t+((id*37)%50)/1000),z=Math.sin(id*127.1+st*311.7)*43758.5453;seed(Math.floor((z-Math.floor(z))*1e6));const on=rnd(),ch=CH[Math.floor(rnd()*CH.length)],q=rnd();
      const a=v>.12&&on<inn?Math.min(1,v*1.5)*mix(.75,1,q):on<out0?.15+.4*q:0;if(a){c.globalAlpha=a*(1-s);c.fillText(ch,X0+(i+.5)*w,Y0+(j+.5)*h)}}
    all('L',0,s)}},
  wave:{end:1.0,f(t){
    if(t>=1)return all('L');const LW=46*u,LH=34*u,g=.13*(1-seg(t,.75,1))*seg(t,0,.1);c.strokeStyle='#fff';
    for(let i=-5;i<=5;i++){poly([[i*LW/6,-LH],[i*LW/6,LH]],.6,g*(i?1:2));if(Math.abs(i)<5)poly([[-LW*.84,i*LH/4],[LW*.84,i*LH/4]],.6,g*(i?1:2))}
    const NP=[[1,34],[1,1],[45,33],[45,0]],SP=[[37,1],[1,1],[45,33],[9,33]],at=(P,k)=>{const L=[33,54.4,33];let d=k*120.4,i=0;while(i<2&&d>L[i])d-=L[i++];const f=cl(d/L[i]);return[X(mix(P[i][0],P[i+1][0],f)),Y(mix(P[i][1],P[i+1][1],f))]};
    const wave=(tt,a,w)=>{const m=io(seg(tt,.24,.46)),fo=io(seg(tt,.56,.76)),amp=LH*.42*Math.sin(Math.PI*seg(tt,.04,.4)),P=SP.map((q,i)=>[mix(NP[i][0],q[0],fo),mix(NP[i][1],q[1],fo)]),o=[];
      for(let i=0;i<=180;i++){const k=i/180,b=at(P,k),x=mix(-W/2,W/2,k),y=amp*Math.exp(-Math.pow((k-.5)*3.2,2))*(Math.sin(k*38+tt*46)*.6+Math.sin(k*91-tt*70)*.4);o.push([mix(x,b[0],m),mix(y,b[1],m)])}
      c.lineJoin='miter';if(m>=1){c.save();c.beginPath();c.rect(X(0)-(fo%1?40:0),Y(0)-(fo%1?40:0),LW+(fo%1?80:0),LH+(fo%1?80:0));c.clip();poly(P.map(q=>[X(q[0]),Y(q[1])]),w,a);c.restore()}else poly(o,w,a)};
    const lw=mix(1.6,2*u,io(seg(t,.4,.52)));if(t<.8)for(let i=5;i;i--)wave(t-i*.016,.1,lw);wave(t,.12,lw*2.4*(1-seg(t,.4,.5))+.01);wave(t,1,lw);all('L',0,seg(t,.78,.96))}},
  led:{end:1.05,f(t){
    if(t>=1.05)return all('L');const nx=23,ny=17,w=46*u/nx,h=34*u/ny,s=seg(t,.86,1.04),m=4,bd=seg(t,0,.12)*(1-seg(t,.84,1));
    const I=[['',0],['N',.12],['S',.42],['L',.68]];
    for(let j=-m;j<ny+m;j++)for(let i=-m-1;i<nx+m+1;i++){const inb=i>=0&&j>=0&&i<nx&&j<ny;seed((j+9)*71+i+9);const jit=rnd()*.05;let k='',edge=0;
      for(const [n,a] of I){const at=a+(i+m)/(nx+2*m)*.13+jit;if(t>=at){k=n;edge=n?1-seg(t,at,at+.07):0}}
      const v=k&&inb&&cov(k,nx,ny)[j*nx+i]>.3?1:0,x=X0+(i+.5)*w,y=Y0+(j+.5)*h;c.globalAlpha=v?(1-s):Math.max(.09*bd,edge*.45*bd);dot(x,y,w*(v?mix(.36,.5,s):.2+edge*.14));
      if(v){c.globalAlpha=.1*(1-s);dot(x,y,w*.85)}}
    all('L',0,s)}},
  light:{end:1.5,f(t){ // one black relief, one lamp: lit from the side only the uprights catch it (N), from above only the bars do (S)
    if(t>=1.5)return all('L');
    const go=io(seg(t,.42,.86)),an=mix(Math.PI,Math.PI*1.5,go),on=out(seg(t,.04,.3)),fr=io(seg(t,1.02,1.4)),ra=mix(1,.0,fr),lx=Math.cos(an)*30*u*ra,ly=Math.sin(an)*25*u*ra,up=Math.pow(Math.abs(Math.cos(an)),1.5),ba=Math.pow(Math.abs(Math.sin(an)),1.5),wall=on*(1-seg(t,1.1,1.45));
    const R=46*u,G=c.createRadialGradient(lx,ly,0,lx,ly,R*1.25);[[0,.42],[.12,.33],[.35,.17],[.65,.05],[1,0]].forEach(q=>G.addColorStop(q[0],`rgba(150,172,184,${q[1]*wall})`));c.globalAlpha=1;c.fillStyle=G;c.fillRect(-W/2,-H/2,W,H);c.fillStyle='#fff';
    const n=26;for(let i=n;i>0;i--){const s=1+i/n*.42;c.globalAlpha=.13*(1-i/n*.85)*(1-fr);c.save();c.translate(lx,ly);c.scale(s,s);c.translate(-lx,-ly);c.drawImage(IM.K,X0,Y0,46*u,34*u);c.restore()}
    c.globalAlpha=1-fr;c.drawImage(IM.K,X0,Y0,46*u,34*u);
    const lit=(p,k)=>{const g=c.createRadialGradient(lx,ly,0,lx,ly,R*1.35);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.45,'rgba(255,255,255,.9)');g.addColorStop(1,`rgba(255,255,255,${mix(.35,1,fr)})`);c.globalAlpha=cl(mix(k*on,1,fr));c.fillStyle=g;c.beginPath();p.forEach((q,i)=>i?c.lineTo(X(q[0]),Y(q[1])):c.moveTo(X(q[0]),Y(q[1])));c.closePath();c.fill()};
    for(const p of BAR)lit(p,.05+.95*ba);for(const p of UP)lit(p,.05+.95*up);lit(DIAG,.9);c.fillStyle='#fff';all('L',0,seg(t,1.38,1.5))}},
  focus:{end:1.45,f(t){ // the uprights stand near, the bars far away: the lens racks focus from N to S, then stops down and everything is sharp
    if(t>=1.45)return all('L');
    const a=seg(t,0,.16),rk=io(seg(t,.42,.78)),st=io(seg(t,.98,1.34)),op=1-st,first=1-out(seg(t,0,.34)),near=op*Math.max(first,rk),far=op*mix(1,0,rk)+op*first*.3,mid=op*first*.8;
    seed(23);for(let i=0;i<17;i++){const x=rr(-.56,.56)*W,y=rr(-.5,.5)*Math.min(H,W*1.5),z=rr(.5,1),r=mix(1,z*7.5*u,op*mix(.72,1,1-rk)),b=rr(.05,.17)*a*(1-seg(t,1.1,1.36)),px=x*(1+.05*(1-rk)*z);
      c.beginPath();for(let k=0;k<11;k++){const q=k/11*Math.PI*2+.2;c[k?'lineTo':'moveTo'](px+Math.cos(q)*r,y+Math.sin(q)*r)}c.closePath();c.globalAlpha=b;c.fill();c.lineWidth=1;c.globalAlpha=b*1.1;c.stroke()}
    c.globalCompositeOperation='lighter';
    const lens=(im,blur,sc)=>{const r=blur*7.5*u,w=46*u*sc,h=34*u*sc;if(r<.4){c.globalAlpha=a;c.drawImage(im,sc===1?X0:-w/2,sc===1?Y0:-h/2,w,h);return}
      const big=r>5,n=big?96:20,g=(1+Math.min(1.5,r*.035))/n; // big blurs are gathered on a small canvas: smooth and cheap
      let x=c,q=1,o;if(big){q=Math.min(.4,3.2/r);o=IM.F||(IM.F=document.createElement('canvas'));const ow=Math.ceil(92*u*q),oh=Math.ceil(80*u*q);if(o.width!==ow||o.height!==oh){o.width=ow;o.height=oh}x=o.getContext('2d');x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,ow,oh);x.setTransform(q,0,0,q,46*u*q,40*u*q);x.globalCompositeOperation='lighter'}
      x.globalAlpha=big?Math.min(1,g):a*Math.min(1,g);for(let i=0;i<n;i++){const d=Math.sqrt((i+.5)/n)*r,b=i*2.39996;x.drawImage(im,-w/2+Math.cos(b)*d,-h/2+Math.sin(b)*d,w,h)}
      if(big){c.globalAlpha=a;c.imageSmoothingQuality='high';c.drawImage(o,-46*u,-40*u,o.width/q,o.height/q)}};
    lens(IM.B,far,1-.1*op*(1-rk));lens(IM.U,near,1+.12*op*rk);lens(IM.D,mid,1);
    c.globalCompositeOperation='source-over';all('L',0,seg(t,1.3,1.45))}},
  horizon:{end:2,f(t){
    if(t>=2){if(gc&&gc.width>1)gc.width=gc.height=1;return all('L')} // done: give the big buffer back
    const k=seg(t,1.35,1.92),L=k*k*k*(k*(6*k-15)+10);if(!glOn()||gl.isContextLost())return all('L',0,seg(t,.5,1.4));
    const m=c.getTransform(),z=Math.min(1,Math.sqrt(1.6e6/(W*H*D*D))),w=Math.round(W*D*z),h=Math.round(H*D*z);if(gc.width!==w||gc.height!==h){gc.width=w;gc.height=h}
    gl.viewport(0,0,w,h);gl.uniform2f(gu.C,m.e*z,h-m.f*z);gl.uniform2f(gu.S,w,h);gl.uniform1f(gu.U,u*D*z);gl.uniform1f(gu.T,t);gl.uniform1f(gu.L,L);gl.uniform1f(gu.Z,mix(1.5,.02,L));gl.drawArrays(gl.TRIANGLES,0,3);
    c.save();c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;c.drawImage(gc,0,0,Math.round(W*D),Math.round(H*D));c.restore();all('L',0,seg(L,.7,1))}}
};
// the slower ones are written at their own pace and played faster, so that every one takes the same time
const LONG=1.05;for(const n in FX){const e=FX[n],o=e.end,f=e.f;if(o>LONG){e.end=LONG;e.f=t=>f(t>=LONG?o:t*o/LONG)}}
return FX;
})();

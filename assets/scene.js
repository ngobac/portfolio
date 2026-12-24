import * as T from './vendor/three.module.min.js';   // three.js r160, MIT
import {mangrove} from './mangrove.js';
const demSrc=new URL('langbiang.png',import.meta.url).href;   // elevation: AWS Terrain Tiles (open data), 12-bit in R+G

const V=(x,y,z)=>new T.Vector3(x,y,z), clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)), mix=(a,b,t)=>a+(b-a)*t;
const smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t)};
const rng=s=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const SIZE=100, HGT=10.5, N=384, SUN=V(.78,.36,-.5).normalize();
const LOT={x:-5,z:24,s:30}, LOSS=[4,2];          // plot mosaic region; flagged plot (col,row)

const GL=`
uniform float uTime,uMist,uFog; uniform vec3 uSun;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return vn(p)*.5+vn(p*2.03+7.)*.27+vn(p*4.1+3.)*.15+vn(p*8.3)*.08;}
vec3 sky(vec3 d){float t=clamp(d.y,0.,1.);vec3 c=mix(vec3(.955,.93,.865),vec3(.50,.735,.79),pow(t,.62));
 float s=max(dot(normalize(d),uSun),0.);return c+vec3(.30,.13,-.06)*pow(s,5.)+vec3(.5,.36,.16)*pow(s,60.);}
`;

const pause=()=>new Promise(r=>setTimeout(r));
export async function start(canvas,{mobile,still,onFrame}){
  const R=new T.WebGLRenderer({canvas,antialias:!mobile,powerPreference:'high-performance'});
  let dpr=Math.min(devicePixelRatio||1,mobile?1.6:1.75);
  const uTime={value:0}, uSun={value:SUN}, cam=new T.PerspectiveCamera(42,1,.1,400);
  const land=new T.Scene(), wood=new T.Scene();
  const uMist={value:0},uFog={value:.0080},base=u=>({uTime,uSun,uMist,uFog,...u});
  const skyMesh=()=>{const m=new T.Mesh(new T.SphereGeometry(190,32,20),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:base({}),
    vertexShader:'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
    fragmentShader:'varying vec3 d;'+GL+'void main(){gl_FragColor=vec4(sky(normalize(d)),1.);}'}));m.frustumCulled=false;m.renderOrder=-1;return m};
  land.add(skyMesh());wood.add(skyMesh());

  /* ---------- real terrain ---------- */
  const im=new Image();im.src=demSrc;await im.decode();
  const cv=document.createElement('canvas');cv.width=cv.height=N;const cx=cv.getContext('2d',{willReadFrequently:true});cx.drawImage(im,0,0);
  const px=cx.getImageData(0,0,N,N).data, H=new Float32Array(N*N);
  for(let i=0;i<N*N;i++)H[i]=((px[i*4]<<4)|(px[i*4+1]>>4))/4095*HGT;
  { // plantations sit on gentle ground: ease the relief inside the plot mosaic
    let B=H.slice();for(let n=0;n<5;n++){const o=B.slice();for(let j=3;j<N-3;j++)for(let i=3;i<N-3;i++){let a=0;for(let d=-3;d<=3;d++)a+=(n&1?o[j*N+i+d]:o[(j+d)*N+i]);B[j*N+i]=a/7}}
    for(let j=0;j<N;j++)for(let i=0;i<N;i++){const x=(i/(N-1)-.5)*SIZE-LOT.x,z=(j/(N-1)-.5)*SIZE-LOT.z,w=.86*(1-smooth(12.5,18,Math.hypot(x,z*1.05)));H[j*N+i]=mix(H[j*N+i],B[j*N+i],w)}}
  const hAt=(x,z)=>{const u=clamp((x/SIZE+.5)*(N-1),0,N-1.01),v=clamp((z/SIZE+.5)*(N-1),0,N-1.01),i=u|0,j=v|0,a=u-i,b=v-j,k=j*N+i;
    return mix(mix(H[k],H[k+1],a),mix(H[k+N],H[k+N+1],a),b)};
  const step=SIZE/(N-1), data=new Uint16Array(N*N*4), hf=T.DataUtils.toHalfFloat;
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){
    const k=j*N+i,l=H[j*N+Math.max(i-1,0)],r=H[j*N+Math.min(i+1,N-1)],u=H[Math.max(j-1,0)*N+i],d=H[Math.min(j+1,N-1)*N+i];
    const n=V(l-r,2*step,u-d).normalize();
    let sh=1,x=(i/(N-1)-.5)*SIZE,z=(j/(N-1)-.5)*SIZE,y=H[k]+.04;
    for(let s=1;s<34;s++){const t=s*.42,q=y+SUN.y*t;if(q>HGT)break;sh=Math.min(sh,clamp(.5+(q-hAt(x+SUN.x*t,z+SUN.z*t))/(t*.09)))}
    data[k*4]=hf(H[k]);data[k*4+1]=hf(n.x);data[k*4+2]=hf(n.z);data[k*4+3]=hf(sh);
  }
  const tH=new T.DataTexture(data,N,N,T.RGBAFormat,T.HalfFloatType);tH.minFilter=tH.magFilter=T.LinearFilter;tH.needsUpdate=true;

  /* plot mosaic: R = boundary, G = flagged, B = tone */
  const M=1536,mc=document.createElement('canvas');mc.width=mc.height=M;const g=mc.getContext('2d');g.fillStyle='#000';g.fillRect(0,0,M,M);
  const rr=rng(21),C=8,Q=7,pt=[];
  for(let j=0;j<=Q;j++)for(let i=0;i<=C;i++){const u=.07+.86*(i+(rr()-.5)*.42)/C,v=.09+.82*(j+(rr()-.5)*.42)/Q,a=.16;
    pt.push([.5+(u-.5)*Math.cos(a)-(v-.5)*Math.sin(a),.5+(u-.5)*Math.sin(a)+(v-.5)*Math.cos(a)])}
  let lossUV=[.5,.5];
  for(let j=0;j<Q;j++)for(let i=0;i<C;i++){
    const flag=i===LOSS[0]&&j===LOSS[1],edge=(i===0||i===C-1)+(j===0||j===Q-1);if(!flag&&rr()<.1+edge*.24)continue;
    const p=[pt[j*(C+1)+i],pt[j*(C+1)+i+1],pt[(j+1)*(C+1)+i+1],pt[(j+1)*(C+1)+i]],c=p.reduce((s,q)=>[s[0]+q[0]/4,s[1]+q[1]/4],[0,0]);
    if(flag)lossUV=c;
    g.beginPath();p.forEach((q,n)=>{const x=mix(q[0],c[0],.07)*M,y=mix(q[1],c[1],.07)*M;n?g.lineTo(x,y):g.moveTo(x,y)});g.closePath();
    g.fillStyle=`rgb(0,${flag?255:0},${70+rr()*185|0})`;g.fill();g.globalCompositeOperation='lighter';g.strokeStyle='#f00';g.lineJoin='round';g.lineWidth=2.3;g.stroke();g.globalCompositeOperation='source-over'}
  const tM=new T.CanvasTexture(mc);tM.flipY=false;tM.anisotropy=8;
  const lossP=V(LOT.x+(lossUV[0]-.5)*LOT.s,0,LOT.z+(lossUV[1]-.5)*LOT.s);lossP.y=hAt(lossP.x,lossP.z);

  const uScan={value:-.1},uLoss={value:0};
  const seg=mobile?210:383,tg=new T.PlaneGeometry(SIZE,SIZE,seg,seg);tg.rotateX(-Math.PI/2);
  const terr=new T.Mesh(tg,new T.ShaderMaterial({uniforms:base({tH:{value:tH},tM:{value:tM},uScan,uLoss,uL:{value:V(LOT.x,LOT.z,LOT.s)},uC:{value:new T.Vector2(lossP.x,lossP.z)}}),
    vertexShader:`uniform sampler2D tH;varying vec3 w;varying vec2 u;void main(){u=(position.xz/${SIZE}.+.5)*${(N-1)/N}+${.5/N};w=position;w.y=texture2D(tH,u).r;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
    fragmentShader:`uniform sampler2D tH,tM;uniform float uScan,uLoss;uniform vec3 uL;uniform vec2 uC;varying vec3 w;varying vec2 u;`+GL+`
void main(){
 vec4 t=texture2D(tH,u);vec3 n=normalize(vec3(t.g,sqrt(max(0.,1.-t.g*t.g-t.b*t.b)),t.b));
 vec3 vd=w-cameraPosition;float dist=length(vd);vd/=dist;
 float near=1.-smoothstep(18.,60.,dist);
 float can=vn(w.xz*13.),can2=vn(w.xz*31.+5.),patchy=fbm(w.xz*.55);
 n=normalize(n+vec3(can-.5,0.,can2-.5)*.55*near);
 float e=w.y/${HGT.toFixed(1)},slope=1.-n.y;
 vec3 pine=mix(vec3(.055,.185,.125),vec3(.13,.32,.19),patchy),open=mix(vec3(.42,.50,.27),vec3(.55,.52,.33),can);
 float clear=smoothstep(.56,.68,patchy)*(1.-smoothstep(.10,.28,slope))*.75;
 vec3 al=mix(pine,open,clear);al*=mix(1.,.72+.5*can2,near);
 float dif=max(dot(n,uSun),0.)*t.a;
 vec3 lit=al*(vec3(1.95,1.62,1.18)*dif+vec3(.50,.66,.72)*(.55+.45*n.y));
 // satellite pass: vegetation-index view behind the scan line
 vec2 m=(w.xz-uL.xy)/uL.z+.5;float inR=step(0.,m.x)*step(m.x,1.)*step(0.,m.y)*step(m.y,1.);
 float x=m.x+(m.y-.5)*.12,done=smoothstep(uScan,uScan-.012,x);
 float vi=clamp(.30+patchy*.85-clear*.45+(can-.5)*.3,0.,1.);
 vec3 idx=mix(mix(vec3(.93,.80,.47),vec3(.62,.80,.36),smoothstep(.2,.5,vi)),vec3(.05,.50,.30),smoothstep(.45,.85,vi));
 float rad=smoothstep(.62,.40,length((m-.5)*vec2(1.,1.05)));
 vec4 k=texture2D(tM,m)*inR;float lot=smoothstep(.1,.3,k.b);
 float shade=.62+.5*dif;
 vec3 sc=mix(lit,idx*shade,.50*rad);
 sc=mix(sc,mix(vec3(.05,.40,.27),vec3(.50,.80,.42),smoothstep(.3,.95,k.b))*shade,lot*.72);
 float an=k.b*9.,rw=dot(w.xz,vec2(cos(an),sin(an)));sc*=mix(1.,.74+.5*smoothstep(.25,.75,.5+.5*sin(rw*30.+can*1.2)),lot*(1.-smoothstep(16.,44.,dist)));
 float pt=smoothstep(.02,.10,1.55-length((w.xz-uC-vec2(.25,-.15))*vec2(.95,1.2))+(fbm(w.xz*1.7)-.5)*2.3+(can-.5)*.28);sc=mix(sc,mix(vec3(.93,.60,.36),vec3(.98,.27,.13),pt)*(shade+.14),k.g*uLoss*mix(.50,1.,pt));
 sc=mix(sc,mix(vec3(1.),vec3(1.,.93,.88),k.g*uLoss),smoothstep(.2,.7,k.r)*.92);
 lit=mix(lit,sc,done);
 float rg=length(w.xz-uC),pr=fract(uTime*.32)*7.;lit+=vec3(1.,.42,.25)*uLoss*(1.-pr/7.)*smoothstep(.22,0.,abs(rg-pr))*.9;
 lit+=vec3(.75,1.,.85)*smoothstep(.010,0.,abs(x-uScan))*step(-.03,x)*step(x,1.03)*smoothstep(.62,.5,abs(m.y-.5));
 // sea of cloud lying in the valleys
 float cl=fbm(w.xz*.10+vec2(uTime*.012,uTime*.006)),lvl=.50+uMist+.20*(cl-.5)*2.;
 float mist=smoothstep(lvl+.05,lvl-.10,e)*(.72+.35*vn(w.xz*.7-uTime*.03));
 vec3 mc=mix(vec3(.90,.92,.90),vec3(1.,.93,.82),clamp(dot(vd,uSun)*.6+.35,0.,1.));
 lit=mix(lit,mc,clamp(mist,0.,.97));
 float f=1.-exp(-pow(dist*.0125,2.1));float ed=smoothstep(.40,.5,max(abs(w.x),abs(w.z))/${SIZE}.);
 lit=mix(lit,sky(vec3(vd.x,max(vd.y,0.),vd.z)),max(clamp(f,0.,1.),ed));
 gl_FragColor=vec4(lit,1.);}`}));
  terr.frustumCulled=false;land.add(terr);

  /* simple lit material for the satellite and the drone */
  const solid=(c,o={})=>new T.ShaderMaterial({uniforms:base({c:{value:new T.Color(c).convertLinearToSRGB()},g:{value:o.grid||0}}),side:T.DoubleSide,
    vertexShader:'varying vec3 n;varying vec2 u;void main(){u=uv;n=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'uniform vec3 c;uniform float g;varying vec3 n;varying vec2 u;'+GL+`void main(){vec3 k=c;if(g>0.){vec2 q=fract(u*vec2(g,3.));float l=step(.07,q.x)*step(.05,q.y);k=mix(vec3(.80,.86,.88),k,l)*(1.+.25*hash(floor(u*vec2(g,3.))));}
      float d=max(dot(normalize(n)*(gl_FrontFacing?1.:-1.),uSun),0.);gl_FragColor=vec4(k*(.62+.10*n.y+vec3(.75,.66,.5)*d),1.);}`});
  const box=(p,x,y,z,m,a,b,c)=>{const o=new T.Mesh(new T.BoxGeometry(x,y,z),m);o.position.set(a,b,c);p.add(o);return o};
  const glow=(geo,col,a)=>new T.Mesh(geo,new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{c:{value:new T.Color(col).convertLinearToSRGB()},a:{value:a}},
    vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'uniform vec3 c;uniform float a;varying vec2 u;void main(){float e=smoothstep(0.,.08,u.x)*smoothstep(1.,.92,u.x);gl_FragColor=vec4(c,a*mix(.95,.25,1.-u.y)*mix(.6,1.,e));}'}));
  const tri=()=>{const b=new T.BufferGeometry();b.setAttribute('position',new T.BufferAttribute(new Float32Array(9),3));b.setAttribute('uv',new T.BufferAttribute(new Float32Array([.5,1,0,0,1,0]),2));return b};
  const setTri=(m,a,b,c)=>{const p=m.geometry.attributes.position;[a,b,c].forEach((v,i)=>p.setXYZ(i,v.x,v.y,v.z));p.needsUpdate=true;m.frustumCulled=false};

  const sat=new T.Group(),gold=solid('#d9a441'),panel=solid('#1d4f8f',{grid:6}),grey=solid('#dfe5e6'),dark=solid('#2a3533');
  box(sat,1,1.1,1,gold,0,0,0);box(sat,.7,.25,.7,dark,0,-.65,0);
  for(const s of[-1,1]){box(sat,.5,.07,.07,grey,s*.72,0,0);const p=box(sat,3,.05,1.15,panel,s*2.45,0,0);p.rotation.x=.5}
  for(let i=0;i<7;i++)box(sat,.98,.03,1.03,i%2?solid('#e9bd62'):solid('#b98631'),0,-.45+i*.15,0);
  const dish=new T.Mesh(new T.SphereGeometry(.62,24,8,0,6.2832,0,.95),grey);dish.scale.y=.55;dish.rotation.x=Math.PI*.82;dish.position.set(0,1.02,.42);sat.add(dish);box(sat,.05,.6,.05,dark,0,.8,.3);
  land.add(sat);const satBeam=glow(tri(),'#d7ffe9',.34);land.add(satBeam);

  /* ---------- rubber plantation: straight rows, pale trunks, broad crowns ---------- */
  await pause();
  const gy=(x,z)=>Math.sin(x*.022+.6)*1.3+Math.cos(z*.026+x*.01)*1.2;
  const tc=document.createElement('canvas');tc.width=tc.height=256;const q=tc.getContext('2d'),r2=rng(5);
  for(let s=0;s<15;s++){const a=s*2.4,d=s?30+r2()*66:0,ox=128+Math.cos(a)*d,oy=128+Math.sin(a)*d,ph=r2()*6;       // trifoliate leaves
    for(let l=0;l<4;l++)for(let i=-1;i<2;i++){const b=ph+l*1.57+i*.5,n=22+r2()*8,v=75+r2()*165|0;q.save();q.translate(ox+Math.cos(ph+l*1.57)*7,oy+Math.sin(ph+l*1.57)*7);q.rotate(b);q.fillStyle=`rgb(${v},${v},${v})`;q.beginPath();q.ellipse(n*.5,0,n*.5,n*.17,0,0,6.29);q.fill();q.restore()}}
  const tuft=new T.CanvasTexture(tc);tuft.anisotropy=4;

  // unit height = 1. kind 0: wood, 1: leaf card
  function rubber(seed,o){const r=rng(seed),P=[],Nn=[],U=[],K=[],I=[],pts=[];
    const at=y=>V(Math.sin(y*3+seed)*.012*y,y,Math.cos(y*2.4+seed*2)*.012*y);
    const tube=(a,b,ra,rb,s)=>{const d=b.clone().sub(a).normalize(),e=Math.abs(d.y)>.9?V(1,0,0):V(0,1,0),x=e.cross(d).normalize(),y=d.clone().cross(x),o0=P.length/3;
      for(let i=0;i<=s;i++){const t=i/s*6.2832,n=x.clone().multiplyScalar(Math.cos(t)).addScaledVector(y,Math.sin(t));for(const[c,w]of[[a,ra],[b,rb]]){P.push(c.x+n.x*w,c.y+n.y*w,c.z+n.z*w);Nn.push(n.x,n.y,n.z);U.push(i/s,0);K.push(0)}if(i<s){const k=o0+i*2;I.push(k,k+1,k+2,k+1,k+3,k+2)}}};
    for(let i=0;i<4;i++){const a=i/4*.86,b=(i+1)/4*.86;tube(at(a),at(b),mix(.0125,.004,a),mix(.0125,.004,b),o.sides)}
    const cc=V(0,.64,0);
    for(let i=0;i<o.limbs;i++){const t=i/(o.limbs-1),a=i*2.4+r()*.6,s=at(mix(.40,.76,t)),L=mix(.26,.15,t)*(.8+r()*.4),e=s.clone().add(V(Math.cos(a)*L*1.08,L*mix(.50,.95,t),Math.sin(a)*L*1.08));tube(s,e,.006*(1.1-t*.5),.0015,3);
      for(let c=0;c<o.cards;c++){const p=s.clone().lerp(e,.35+r()*.75).add(V((r()-.5)*.17,(r()-.4)*.12,(r()-.5)*.17)),h=o.card*(.75+r()*.5),n=p.clone().sub(cc);n.y=n.y*.9+.12;n.normalize();
        const dir=V(r()-.5,(r()-.4)*.8,r()-.5).normalize(),x=V(r()-.5,r()-.5,r()-.5).cross(dir).normalize().multiplyScalar(h),y=dir.clone().cross(x).normalize().multiplyScalar(h),k=P.length/3;
        for(const[u,v]of[[-1,-1],[1,-1],[1,1],[-1,1]]){P.push(p.x+x.x*u+y.x*v,p.y+x.y*u+y.y*v,p.z+x.z*u+y.z*v);Nn.push(n.x,n.y,n.z);U.push(u*.5+.5,v*.5+.5);K.push(1)}I.push(k,k+1,k+2,k,k+2,k+3);pts.push(p)}}
    const ge=new T.BufferGeometry();ge.setAttribute('position',new T.Float32BufferAttribute(P,3));ge.setAttribute('normal',new T.Float32BufferAttribute(Nn,3));ge.setAttribute('uv',new T.Float32BufferAttribute(U,2));ge.setAttribute('kind',new T.Float32BufferAttribute(K,1));ge.setIndex(I);return{ge,pts,at}}

  const uSweep={value:-140},FOG=`vec3 vd=w-cameraPosition;float dist=length(vd);vd/=dist;float f=1.-exp(-pow(dist*uFog,2.));f=max(f,smoothstep(16.,-14.,w.y)*smoothstep(40.,130.,dist)*.75);`;
  const treeMat=inst=>new T.ShaderMaterial({side:T.DoubleSide,uniforms:base({map:{value:tuft},uSweep,own:{value:inst?0:1}}),
    vertexShader:`attribute float kind;varying float k;varying vec3 w,n,o;varying vec2 u;varying float tone;uniform float uTime;void main(){k=kind;u=uv;o=position;
      mat4 m=modelMatrix;${inst?'m=m*instanceMatrix;':''}vec4 q=m*vec4(position,1.);tone=fract(m[3].x*3.17+m[3].z*1.31);
      q.x+=sin(uTime*1.1+m[3].x*.3+position.y*3.)*position.y*position.y*.16;w=q.xyz;n=normalize(mat3(m)*normal);gl_Position=projectionMatrix*viewMatrix*q;}`,
    fragmentShader:`uniform sampler2D map;uniform float uSweep,own;varying float k;varying vec3 w,n,o;varying vec2 u;varying float tone;`+GL+`void main(){
      float eg=w.x-uSweep-(vn(w.xy*.9+w.z*.7)-.5)*2.4;if(eg<0.)discard;vec3 al;vec3 N=normalize(n);float tr=0.;
      if(k>.5){vec4 t=texture2D(map,u);if(t.a<.34)discard;al=mix(vec3(.085,.225,.10),vec3(.31,.44,.16),tone*.5+t.r*.5)*(.42+t.r*.95)*(.76+.42*vn(o.xy*26.+o.z*17.));tr=.30;}
      else{float b=vn(vec2(u.x*22.,o.y*70.)),b2=vn(vec2(u.x*7.,o.y*26.));al=mix(vec3(.42,.39,.34),vec3(.70,.67,.59),b*.6+b2*.4);}
      float d=max(dot(N,uSun),0.);float inner=mix(1.,clamp(.40+length(o.xz)*2.6+smoothstep(.55,.95,o.y)*.35,0.,1.),step(.5,k));
      ${FOG}
      float back=pow(max(dot(vd,uSun),0.),3.);
      float rim=smoothstep(.32,0.,eg);vec3 c=al*(vec3(1.75,1.45,1.02)*d+vec3(.76,.90,.88)*(.66+.34*N.y))*inner+al*vec3(1.6,1.45,.6)*tr*back;
      c=mix(c,vec3(.30,.86,.58),rim*.85);gl_FragColor=vec4(mix(c,sky(vec3(vd.x,max(vd.y,0.),vd.z)),clamp(f,0.,1.)),1.);}`});

  const kinds=[1,2,3].map(s=>rubber(s*7+1,{sides:6,limbs:mobile?9:12,cards:mobile?7:10,card:mobile?.066:.056}));
  const spots=[[],[],[]],r3=rng(99),all=[],ROW=8.5,GAP=mobile?4.4:3.6;
  for(let x=-85;x<=85;x+=ROW)for(let z=-104;z<=34;z+=GAP){if(r3()<.025)continue;const t={x:x+(r3()-.5)*.5,z:z+(r3()-.5)*.5,h:15.5+r3()*3.4,a:r3()*6.28};t.v=r3()*3|0;all.push(t);spots[t.v].push(t)}
  // the three trees that get measured, one per row, clear of the text panel
  const marks=(mobile?[[-8.5,-4],[0,12]]:[[-17,6],[-8.5,-8],[0,2]]).map(([x,z])=>all.reduce((m,t)=>Math.hypot(t.x-x,t.z-z)<Math.hypot(m.x-x,m.z-z)?t:m));
  const dm=new T.Object3D(),PC=mobile?110:190,pp=[],ph=[],pw=[],stand=[];
  spots.forEach((L,v)=>{const m=new T.InstancedMesh(kinds[v].ge,treeMat(true),L.length);m.frustumCulled=false;stand.push(m);
    L.forEach((t,i)=>{dm.position.set(t.x,gy(t.x,t.z)-.1,t.z);dm.rotation.set(0,t.a,0);dm.scale.setScalar(t.h);dm.updateMatrix();m.setMatrixAt(i,dm.matrix);
      const key=marks.includes(t),n=key?(mobile?1700:4600):PC;
      for(let k=0;k<n;k++){const p=r3()<(key?.10:.30)?kinds[v].at(r3()*.75):kinds[v].pts[r3()*kinds[v].pts.length|0].clone().add(V((r3()-.5)*.075,(r3()-.5)*.055,(r3()-.5)*.075));
        const y=p.y;p.applyMatrix4(dm.matrix);pp.push(p.x,p.y,p.z);ph.push(y);pw.push(key?1:0)}});
    wood.add(m)});
  for(let i=0;i<(mobile?5000:14000);i++){const x=(r3()-.5)*180,z=-104+r3()*150;pp.push(x,gy(x,z)+.1,z);ph.push(0);pw.push(0)}
  const pg=new T.BufferGeometry();pg.setAttribute('position',new T.Float32BufferAttribute(pp,3));pg.setAttribute('h',new T.Float32BufferAttribute(ph,1));pg.setAttribute('m',new T.Float32BufferAttribute(pw,1));
  const uPx={value:1},cloud=new T.Points(pg,new T.ShaderMaterial({uniforms:base({uSweep,uPx}),
    vertexShader:`attribute float h,m;uniform float uSweep,uPx;varying float v,k;varying vec3 w;void main(){v=h;k=m;w=position;vec4 q=viewMatrix*vec4(position,1.);gl_Position=projectionMatrix*q;gl_PointSize=uPx*clamp(100./-q.z,.95,2.7)*mix(1.,1.18,m);if(position.x>uSweep+1.2)gl_Position=vec4(2.,2.,2.,1.);}`,
    fragmentShader:'varying float v,k;varying vec3 w;'+GL+`void main(){vec2 p=gl_PointCoord-.5;if(dot(p,p)>.25)discard;
      vec3 c=mix(vec3(.55,.64,.60),vec3(.05,.33,.36),smoothstep(0.,.12,v));c=mix(c,vec3(.02,.50,.33),smoothstep(.3,.55,v));c=mix(c,vec3(.52,.68,.12),smoothstep(.58,.76,v));c=mix(c,vec3(.93,.50,.10),smoothstep(.8,.98,v));
      c=mix(mix(c,vec3(.80,.84,.77),.26),c,k);${FOG} gl_FragColor=vec4(mix(c,sky(vec3(vd.x,max(vd.y,0.),vd.z)),clamp(f,0.,1.)*.6),1.);}`}));
  cloud.frustumCulled=false;wood.add(cloud);

  // ground with baked tree shadows
  const S=1024,sc=document.createElement('canvas');sc.width=sc.height=S;const b=sc.getContext('2d');b.fillStyle='#fff';b.fillRect(0,0,S,S);
  const blob=(x,z,h)=>{const u=(x/240+.5)*S,v=(z/240+.5)*S;for(let i=0;i<4;i++){const t=(.45+i*.16)*h*1.25,cx=u-SUN.x*t/240*S,cy=v-SUN.z*t/240*S,rd=h*.2/240*S*(1.3-i*.15),gr=b.createRadialGradient(cx,cy,0,cx,cy,rd);gr.addColorStop(0,'rgba(20,45,45,.42)');gr.addColorStop(1,'rgba(20,45,45,0)');b.fillStyle=gr;b.fillRect(cx-rd,cy-rd,rd*2,rd*2)}};
  all.forEach(t=>blob(t.x,t.z,t.h*.95));
  const tS=new T.CanvasTexture(sc);tS.flipY=false;
  const gg=new T.PlaneGeometry(240,240,110,110);gg.rotateX(-Math.PI/2);const gp=gg.attributes.position;for(let i=0;i<gp.count;i++)gp.setY(i,gy(gp.getX(i),gp.getZ(i)));
  wood.add(new T.Mesh(gg,new T.ShaderMaterial({uniforms:base({tS:{value:tS},uSweep}),vertexShader:'varying vec3 w;void main(){w=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
    fragmentShader:'uniform sampler2D tS;uniform float uSweep;varying vec3 w;'+GL+`void main(){vec3 s=texture2D(tS,w.xz/240.+.5).rgb;float a=fbm(w.xz*.22),b2=vn(w.xz*5.),b3=vn(w.xz*17.);
      vec3 al=mix(vec3(.52,.40,.26),vec3(.36,.43,.19),smoothstep(.35,.62,a));al*=.72+.32*b2+.28*b3;vec3 c=al*mix(vec3(.55,.62,.62),vec3(1.65,1.42,1.05),s.r);
      ${FOG} float done=step(w.x,uSweep),nr=1.-smoothstep(60.,150.,dist);
      vec2 gd=abs(fract(w.xz/10.)-.5);float ln=smoothstep(.485,.5,max(gd.x,gd.y));
      vec3 dk=mix(vec3(.915,.925,.875),vec3(.62,.72,.66),ln*.8*nr);c=mix(c,dk,done);
      c=mix(c,vec3(.10,.72,.45),smoothstep(.7,0.,abs(w.x-uSweep)));
      gl_FragColor=vec4(mix(c,sky(vec3(vd.x,max(vd.y,0.),vd.z)),clamp(f,0.,1.)),1.);}`})));
  // drone
  const drone=new T.Group(),rot=[];box(drone,1.5,.42,.8,solid('#46524f'),0,0,0);box(drone,.36,.36,.36,dark,.62,-.34,0);
  for(const[a,c]of[[1,1],[1,-1],[-1,1],[-1,-1]]){const m=box(drone,1.5,.11,.15,solid('#5b6764'),a*.95,.1,c*.75);m.rotation.y=-a*c*.7;box(drone,.2,.3,.2,dark,a*1.5,.2,c*1.2);
    const d=new T.Mesh(new T.CircleGeometry(.95,28),new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{uTime},vertexShader:'varying vec2 u;void main(){u=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:'varying vec2 u;uniform float uTime;void main(){float a=atan(u.y,u.x)+uTime*26.;gl_FragColor=vec4(.1,.16,.15,.16+.42*pow(abs(cos(a)),24.));}'}));d.rotation.x=-Math.PI/2;d.position.set(a*1.5,.38,c*1.2);drone.add(d);rot.push(d)}
  drone.scale.setScalar(mobile?1.35:1.75);wood.add(drone);const curtain=glow(tri(),'#4fd39a',.26);wood.add(curtain);

  // height rule on the trunk and a ring at crown width
  const lines=new T.LineSegments(new T.BufferGeometry(),new T.LineBasicMaterial({color:'#0f2219',depthTest:false,transparent:true}));lines.renderOrder=5;lines.frustumCulled=false;
  {const p=[];marks.forEach(t=>{const y=gy(t.x,t.z),R=t.h*.31,n=44;p.push(t.x,y,t.z,t.x,y+t.h,t.z,t.x-1.1,y,t.z,t.x+1.1,y,t.z,t.x-1.1,y+t.h,t.z,t.x+1.1,y+t.h,t.z);
    for(let i=0;i<n;i++){const a=i/n*6.2832,b=(i+1)/n*6.2832;p.push(t.x+Math.cos(a)*R,y+t.h*.62,t.z+Math.sin(a)*R,t.x+Math.cos(b)*R,y+t.h*.62,t.z+Math.sin(b)*R)}t.top=V(t.x,y+t.h,t.z)});lines.geometry.setAttribute('position',new T.Float32BufferAttribute(p,3))}
  wood.add(lines);
  await pause();

  /* ---------- mangrove ---------- */
  const mang=mangrove(T,{base,GL,V,mix,smooth,rng,mobile,skyMesh}),mx=mang.focus;

  /* ---------- camera ---------- */
  const lc=V(LOT.x,5.4,LOT.z);
  const A=[[0,V(7,12.4,45),V(-7,6.6,-4),40],[1,V(LOT.x+1,39,LOT.z+25),lc.clone(),40],[2,lossP.clone().add(V(4.5,13,15)),lossP.clone(),38],[2.5,lossP.clone().add(V(.5,3,3)),lossP.clone(),44]];
  const B=[[2.5,V(6,84,92),V(0,14,0),44],[3,mobile?V(5,33,60):V(9,33,58),mobile?V(-1,10,-6):V(-3.5,11.5,-6),42],[3.5,V(3,27,34),V(-3,14,-6),42]],
    M4=[[3.5,V(mx+3,9.5,31),V(mx,1,-6),42],[4,V(mx+(mobile?1.05:2.2),3.3,20.6),V(mx+(mobile?1.05:2.2),1.75,0),42]];
  const ca=V(0,0,0),ct=V(0,0,0);
  function pose(K,p){let i=0;while(i<K.length-2&&p>K[i+1][0])i++;const a=K[i],c=K[i+1],t=clamp((p-a[0])/(c[0]-a[0])),e=t*t*(3-2*t);ca.lerpVectors(a[1],c[1],e);ct.lerpVectors(a[2],c[2],e);return mix(a[3],c[3],e)}
  let W=1,Hh=1;const size=f=>{const w0=canvas.clientWidth,h0=canvas.clientHeight;if(f!==true&&w0===W&&h0===Hh)return;W=w0;Hh=h0;R.setPixelRatio(dpr);R.setSize(W,Hh,false);cam.aspect=W/Hh;uPx.value=dpr*(mobile?1.5:1.55)};size();addEventListener('resize',size);
  const st={p:0,mx:0,my:0,scan:-.1,loss:0,sweep:-120};
  const proj=v=>{const q=v.clone().project(cam);return{x:(q.x+1)/2*W,y:(1-q.y)/2*Hh,ok:q.z<1}};
  function draw(target,dt,time,mouse,snap){
    uTime.value=time;const k=snap?1:1-Math.exp(-dt*4.2);st.p=mix(st.p,target,k);if(Math.abs(st.p-target)<.0004)st.p=target;st.mx=mix(st.mx,mouse.x,snap?1:1-Math.exp(-dt*2.5));st.my=mix(st.my,mouse.y,snap?1:1-Math.exp(-dt*2.5));
    const p=st.p;if(p>2.62&&p<3.5&&st.sweep<(mobile?-16:-24))st.sweep=mobile?-16:-24;const go=(key,to,sp)=>{st[key]=snap?to:st[key]+clamp(to-st[key],-dt*sp*2.2,dt*sp)};
    go('scan',p>.62?1.15:-.1,.42);go('loss',p>1.55&&st.scan>.8?1:0,.9);go('sweep',p>2.62&&p<3.5?(mobile?4:9):-122,p>=3.5?400:26);
    uMist.value=.10*(1-smooth(.1,.9,p));uScan.value=st.scan;uLoss.value=st.loss;uSweep.value=st.sweep;
    const inWood=p>=2.5&&p<3.5,inMud=p>=3.5,fov=pose(inMud?M4:inWood?B:A,p),tall=W/Hh<.8;
    if(inMud){const f=tall?Math.max(1.5,.832/(W/Hh)):Math.max(1,(W<1240?1.85:1.62)/(W/Hh));ca.sub(ct).multiplyScalar(f).add(ct)}cam.position.copy(ca);const dd=ca.distanceTo(ct)*.05;cam.position.x+=st.mx*dd+(p<1?Math.sin(time*.07)*1.1*(1-p):0);cam.position.y-=st.my*dd*.5;
    cam.fov=tall?fov*(inMud?1.12:1.22):fov;cam.lookAt(ct);
    const side=smooth(.25,.9,p),ox=tall?0:-(inMud&&W<1240?.2:.17)*side*W,oy=tall?mix(-.17,inMud?(mobile?.205:.235):.19,side)*Hh:0;cam.setViewOffset(W,Hh,ox,oy,W,Hh);cam.updateProjectionMatrix();cam.updateMatrixWorld();
    let dir=0;if(inMud){dir=mang.tick(time,snap);R.render(mang.scene,cam)}
    else if(!inWood){const sx=clamp(st.scan,0,1),a=smooth(.35,.85,p)*(1-smooth(1.35,1.8,p));sat.visible=a>.01;
      sat.position.set(LOT.x+(sx-.5)*LOT.s*.42-(tall?4.4:1.2),mix(34,18.5,a),LOT.z+(tall?4.6:3.6)+(1-a)*-12);sat.rotation.set(.25,-.45+Math.sin(time*.3)*.06,.12);sat.scale.setScalar(tall?.62:.74);
      satBeam.visible=a>.6&&st.scan>0&&st.scan<1.02;const gx=LOT.x+(sx-.5)*LOT.s;setTri(satBeam,sat.position.clone().add(V(0,-1,0)),V(gx+1.6,6,LOT.z-13.5),V(gx-1.6,6,LOT.z+13.5));R.render(land,cam)}
    else{const on=st.sweep>-118,x=clamp(st.sweep,-70,60),y=(mobile?21.5:25.5)+Math.sin(time*1.3)*.4;drone.visible=true;drone.position.set(x,y,-2+Math.sin(time*.5)*1.5);drone.rotation.set(Math.sin(time)*.03,-.15,-.07);
      curtain.visible=on&&p<3.45;setTri(curtain,V(x+.6,y-1,drone.position.z),V(x,gy(x,-48),-48),V(x,gy(x,34),34));
      const ma=smooth(-2,mobile?4:8,st.sweep)*(1-smooth(3.15,3.35,p));lines.material.opacity=ma*.9;lines.visible=ma>.01;R.render(wood,cam)}
    onFrame({p,veil:.93*(1-smooth(.03,.24,Math.min(Math.abs(p-2.5),Math.abs(p-3.5)))),loss:st.loss*(1-smooth(2.05,2.25,p)),lossAt:p<2.5?proj(lossP):null,
      marks:inWood?marks.map(t=>({...proj(t.top),h:t.h})):[],tideUp:dir>=0,mud:inMud?{a:smooth(3.8,3.97,p),...Object.fromEntries(Object.entries(mang.labels).map(([k,v])=>[k,proj(v)]))}:null,markA:lines.visible&&inWood?lines.material.opacity:0});
  }
  await pause();R.compile(wood,cam);await pause();R.compile(mang.scene,cam);await pause();
  draw(0,.016,0,{x:0,y:0},true);
  return{draw,setDpr:f=>{dpr=Math.max(mobile?.9:.8,dpr*f);size(true);return dpr},lighter(){stand.forEach(m=>m.count=m.count*.7|0)},state:st,info:()=>R.info.render};
}

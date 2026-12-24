// Tidal mangrove, cut open at z = 0: prop roots and breathing roots above the mud, root mass below it, a tide that rises and falls.
export function mangrove(T,{base,GL,V,mix,smooth,rng,mobile,skyMesh}){
  const S=new T.Scene();S.add(skyMesh());
  const uTide={value:.3},FOG=`vec3 vd=w-cameraPosition;float dist=length(vd);vd/=dist;float f=1.-exp(-pow(dist*.0165,2.));`,
    HAZE=`mix(c,sky(vec3(vd.x,max(vd.y,0.),vd.z)),clamp(f,0.,1.))`;
  const X=2.4,WX=X+(mobile?6.0:7.0),S0=WX+1.5,S1=WX+9.5,ss=t=>(t=Math.min(1,Math.max(0,t)),t*t*(3-2*t)),
    my=(x,z)=>{const k=ss((x-S0-Math.sin(z*.13)*.9)/(S1-S0));return .072*Math.min(13,Math.max(0,WX-x))+Math.sin(x*.55+z*.2)*.06+Math.sin(x*1.7-z*.9)*.03-1.6*k+Math.max(0,-z-14)*.012*(1-ss((x-WX+3)/3))};
  const f1=v=>v.toFixed(3),GND=`float gnd(float x,float z){return .072*clamp(${f1(WX)}-x,0.,13.)+sin(x*.55+z*.2)*.06+sin(x*1.7-z*.9)*.03-1.6*smoothstep(${f1(S0)},${f1(S1)},x-sin(z*.13)*.9);}
    float swell(float x,float z){return smoothstep(${f1(WX+1)},${f1(WX+6)},x)*(.055*sin(x*1.15+z*.10+sin(z*.31)*.8+uTime*.95)+.022*sin(x*2.3-z*.22+uTime*1.5));}`;
  const TOP=`float tide(vec2 p){return uTide+.018*sin(p.x*2.1+uTime*1.1)+.014*sin(p.y*2.7-uTime*.9+p.x);}`;

  /* geometry builder: 0 bark, 1 leaves, 2 root below ground */
  function B(){const P=[],N=[],U=[],K=[],I=[];return{
    tube(a,b,ra,rb,s,k=0){const d=b.clone().sub(a).normalize(),e=Math.abs(d.y)>.9?V(1,0,0):V(0,1,0),x=e.cross(d).normalize(),y=d.clone().cross(x),o=P.length/3;
      for(let i=0;i<=s;i++){const t=i/s*6.2832,n=x.clone().multiplyScalar(Math.cos(t)).addScaledVector(y,Math.sin(t));for(const[c,w]of[[a,ra],[b,rb]]){P.push(c.x+n.x*w,c.y+n.y*w,c.z+n.z*w);N.push(n.x,n.y,n.z);U.push(i/s,0);K.push(k)}
        if(i<s){const q=o+i*2;I.push(q,q+1,q+2,q+1,q+3,q+2)}}},
    path(p,r0,r1,s,k){for(let i=0;i<p.length-1;i++)this.tube(p[i],p[i+1],mix(r0,r1,i/(p.length-1)),mix(r0,r1,(i+1)/(p.length-1)),s,k)},
    card(p,h,n,r,hang){const dir=V(r()-.5,hang?-(.25+r()*.9):(r()-.1)*1.1,r()-.5).normalize(),x=V(r()-.5,r()-.5,r()-.5).cross(dir).normalize().multiplyScalar(h),y=dir.clone().cross(x).normalize().multiplyScalar(h),o=P.length/3;
      for(const[u,v]of[[-1,-1],[1,-1],[1,1],[-1,1]]){P.push(p.x+x.x*u+y.x*v,p.y+x.y*u+y.y*v,p.z+x.z*u+y.z*v);N.push(n.x,n.y,n.z);U.push(u*.5+.5,v*.5+.5);K.push(1)}I.push(o,o+1,o+2,o,o+2,o+3)},
    ball(c,r,k){for(let j=0;j<3;j++){const a=[-.75,-.35,.25][j],z=[-.35,.25,.75][j],w=[.35,.98,.95][j],v=[.98,.95,.3][j];this.tube(V(c.x,c.y+a*r,c.z),V(c.x,c.y+z*r,c.z),r*w,r*v,8,k)}},
    done(){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setAttribute('kind',new T.Float32BufferAttribute(K,1));g.setIndex(I);return g}}}

  /* one tree, metres, base at y = 0. prop: Rhizophora stilt roots. droop: hanging outer twigs */
  function tree(b,seed,Ht,o){const r=rng(seed),lean=o.lean??(r()-.5)*.5,y0=o.prop?Ht*.2:-.12,lo=o.lo??.36,hi=o.hi??.84,sp=o.spread??.36,up=o.up??[.45,.95],at=y=>V(Math.sin(y*.7+seed)*.10-Math.sin(seed)*.10+lean*Math.pow(Math.max(y,0)/Ht,.8),y,Math.cos(y*.6+seed)*.09-Math.cos(seed)*.09);
    const tr=[];for(let i=0;i<=o.seg;i++)tr.push(at(mix(y0,Ht*.9,i/o.seg)));b.path(tr,o.r,o.r*.22,o.side);
    if(!o.prop&&o.flare)for(let i=0;i<7;i++){const a=i*.9+.3;b.path([at(.55),V(Math.cos(a)*o.r*.7,.16,Math.sin(a)*o.r*.7),V(Math.cos(a)*o.r*o.flare,-.1,Math.sin(a)*o.r*o.flare)],o.r*.55,o.r*.30,6)}
    const c=V(lean*.7,Ht*.64,0),tips=[];
    for(let i=0;i<o.limbs;i++){const t=i/(o.limbs-1),a=i*2.4+r()*.7,s=at(Ht*mix(lo,hi,t)),L=Ht*sp*Math.sin(Math.PI*mix(.32,.93,t))*(.75+r()*.45),e=s.clone().add(V(Math.cos(a)*L,L*mix(up[0],up[1],t),Math.sin(a)*L*.8)),m=s.clone().lerp(e,.5).add(V(0,L*(o.droop?.10:-.08),0)),q=[s,m,e];
      if(o.droop){const h=-Ht*o.droop*(.6+r()*.8);q.push(e.clone().add(V(Math.cos(a)*L*.11,h*.08,Math.sin(a)*L*.10)),e.clone().add(V(Math.cos(a)*L*.19,h*.42,Math.sin(a)*L*.17)),e.clone().add(V(Math.cos(a)*L*.22,h,Math.sin(a)*L*.2)))};b.path(q,o.r*.42*(1.15-t*.6),.012,o.limb);const end=q[q.length-1];tips.push(end);
      for(let k=0;k<o.cards;k++){const w=r(),p=(o.droop&&w>.6?e.clone().lerp(end,(w-.6)/.4*1.1):m.clone().lerp(e,.12+r()*1.0)).add(V((r()-.5)*Ht*.18,(r()-.4)*Ht*.11,(r()-.5)*Ht*.18)),n=p.clone().sub(c);n.y=n.y*.8+Ht*.10;n.normalize();b.card(p,o.leaf*(.75+r()*.5),n,r,o.hang)}}
    // diameter tape: 1.3 m, or just above the highest stilt root
    if(o.tape){const y=o.tape,q=at(y);b.tube(at(y-.035),at(y+.035),o.r*.98,o.r*.97,14,.2)}
    const land=[];if(o.prop)for(let i=0;i<o.roots;i++){const a=i*2.4+r()*.5,h=Ht*mix(.07,.34,Math.pow(r(),.8)),R=mix(.35,.30*Ht,h/(Ht*.34))*(.75+r()*.4),s=at(Math.max(h,y0)),pts=[];
      let dz=Math.sin(a)*R;if(dz>1.25)dz=1.25;for(let k=0;k<=o.rseg;k++){const t=k/o.rseg;pts.push(V(s.x+Math.cos(a)*R*t,s.y+Math.sin(t*2.2)*.12-(s.y+.22)*Math.pow(t,2.3),s.z+dz*t))}
      b.path(pts,o.r*.40,o.r*.25,o.rside);land.push(pts[pts.length-1]);
      if(o.under&&r()<.5){const q=pts[o.rseg>>1].clone(),e=V(q.x+Math.cos(a)*.35,-.2,Math.min(q.z+.25,1.2));b.path([q,q.clone().lerp(e,.5).add(V(Math.cos(a)*.12,.1,0)),e],o.r*.25,o.r*.18,o.rside);land.push(e)}}
    land.tips=tips;return land}
  /* root mass on the cut face */
  function under(b,x,y,r,depth,w){let p=V(x,y,.05+r()*.12),dir=(r()-.5)*.9;const pts=[p];const n=7;for(let i=1;i<=n;i++){dir+=(r()-.5)*.7;p=V(p.x+dir*depth/n*.75,p.y-depth/n*(.75+r()*.5),.04+r()*.16);pts.push(p)}b.path(pts,w,w*.22,6,2);
    for(let i=1;i<n;i++)for(let k=0;k<(mobile?2:3);k++){let q=pts[i],a=(r()<.5?-1:1)*(.5+r()*.8);const f=[q];for(let j=0;j<4;j++){a+=(r()-.5)*.6;q=V(q.x+Math.sin(a)*.17*(1+r()),q.y-Math.abs(Math.cos(a))*.13,.03+r()*.14);f.push(q)}b.path(f,w*.32,.004,4,2)}}

  /* leaf cards. 0 Rhizophora: thick ellipses in tufts at the shoot tip. 1 Avicennia alba: narrow pointed pairs. 2 Sonneratia: rounded pairs */
  function leaves(kind){const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d'),r=rng(8+kind);
    const blade=(x,y,q,l,w,pt)=>{const v=95+r()*140|0;g.save();g.translate(x,y);g.rotate(q);const gr=g.createLinearGradient(0,-w,0,w);gr.addColorStop(0,`rgb(${v},${v},${v})`);gr.addColorStop(.5,`rgb(${v*.92|0},${v*.92|0},${v*.92|0})`);gr.addColorStop(1,`rgb(${v*.68|0},${v*.68|0},${v*.68|0})`);g.fillStyle=gr;g.beginPath();g.moveTo(0,0);
      if(pt){g.quadraticCurveTo(l*.35,-w*1.9,l,0);g.quadraticCurveTo(l*.35,w*1.9,0,0)}else g.ellipse(l*.55,0,l*.48,w,0,0,6.29);g.fill();g.strokeStyle=`rgb(${v*.75|0},${v*.75|0},${v*.75|0})`;g.lineWidth=1.2;g.beginPath();g.moveTo(0,0);g.lineTo(l*.92,0);g.stroke();g.restore()};
    g.lineCap='round';
    if(!kind)for(let s=0;s<5;s++){const a=s*1.257+.3,x=128+Math.cos(a)*68,y=128+Math.sin(a)*68,ph=r()*6;for(let i=0;i<7;i++)blade(x,y,ph+i*.9+(r()-.5)*.2,46+r()*10,8,0)}
    else for(let s=0;s<3;s++){const n=5,l=kind>1?38:48,w=kind>1?11.5:5.6,gap=kind>1?27:25;let y=44+s*84,x=34+r()*16,a=(r()-.5)*.5;for(let i=0;i<n;i++){g.strokeStyle='rgb(90,90,90)';g.lineWidth=3;g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(a)*gap,y+Math.sin(a)*gap);g.stroke();blade(x,y,a+.85,l+r()*7,w,kind<2);blade(x,y,a-.85,l+r()*7,w,kind<2);x+=Math.cos(a)*gap;y+=Math.sin(a)*gap;a+=(r()-.5)*.25}blade(x,y,a,l,w,kind<2)}
    const t=new T.CanvasTexture(c);t.anisotropy=4;return t}
  const col=h=>new T.Color().setStyle(h,T.LinearSRGBColorSpace),SP=[['#4a3a30','#9a8370','#18381e','#5f8232','#c57a4c'],['#4b4a42','#9b9886','#2c4a34','#8ea374','#e3c79a'],['#57493c','#ab9a83','#1f4a22','#7fa03c','#b58a5c']]
    .map((a,i)=>({map:leaves(i),c:a.map(col)}));

  const wood=(inst,sp=0)=>new T.ShaderMaterial({side:T.DoubleSide,uniforms:base({map:{value:SP[sp].map},uTide,cB0:{value:SP[sp].c[0]},cB1:{value:SP[sp].c[1]},cL0:{value:SP[sp].c[2]},cL1:{value:SP[sp].c[3]},cR:{value:SP[sp].c[4]}}),
    vertexShader:`attribute float kind;varying float k,tone;varying vec3 w,n,o;varying vec2 u;uniform float uTime;void main(){k=kind;u=uv;o=position;mat4 m=modelMatrix;${inst?'m=m*instanceMatrix;':''}vec4 q=m*vec4(position,1.);tone=fract(m[3].x*3.17+m[3].z*1.31);
      if(kind<1.5)q.x+=sin(uTime*.9+q.x*.4+q.z*.3)*max(position.y-1.5,0.)*.012;w=q.xyz;n=normalize(mat3(m)*normal);gl_Position=projectionMatrix*viewMatrix*q;}`,
    fragmentShader:`uniform sampler2D map;uniform float uTide;uniform vec3 cB0,cB1,cL0,cL1,cR;varying float k,tone;varying vec3 w,n,o;varying vec2 u;`+GL+TOP+`void main(){vec3 N=normalize(n),al,c;float d;
      if(k>1.5){float s=vn(vec2(w.x*9.,w.y*22.));al=mix(cR*.80,min(cR*1.14+.03,vec3(1.)),s);d=.58+.38*max(dot(N,normalize(vec3(.4,.6,.7))),0.);c=al*d;gl_FragColor=vec4(c,1.);return;}
      if(k>.5){vec4 t=texture2D(map,u);if(t.a<.4)discard;al=mix(cL0,cL1,tone*.25+t.r*.8);}
      else if(k>.45)al=vec3(.80,.16,.22);else if(k>.35)al=vec3(.13,.30,.52);else if(k>.25)al=vec3(.50,.62,.26);else if(k>.15)al=mix(vec3(.98,.80,.10),vec3(.75,.12,.08),step(.86,fract(u.x*14.)));else if(k>.05||k>.02&&k<.05){al=mix(vec3(.78,.61,.40),vec3(1.18,1.0,.74),vn(vec2(o.x*31.+o.z*17.,o.y*7.)));if(k<.05)al*=vec3(.60,.52,.46);al*=mix(.55,1.,smoothstep(.0,.60,o.y));}
      else{float b=vn(vec2(o.x*14.+o.z*9.,o.y*26.)),b2=vn(vec2(o.x*4.,o.y*7.));al=mix(cB0,cB1,b*.6+b2*.4);float wet=smoothstep(1.5,.9,o.y+b*.25);al=mix(al,vec3(.27,.235,.19)*(.8+.5*b),wet*.72);}
      d=k>.5?max((dot(N,uSun)+.70)/1.70,0.)*.80:max((dot(N,uSun)+.2)/1.2,0.);${FOG}float back=pow(max(dot(vd,uSun),0.),3.);
      c=al*(vec3(1.70,1.42,1.02)*d+vec3(.62,.74,.75)*(.62+.38*N.y))+al*vec3(1.4,1.35,.5)*back*.4*step(.5,k);
      float sub=smoothstep(.03,-.03,w.y-tide(w.xz))*step(w.z,-.02);c=mix(c,mix(c*vec3(.50,.66,.62),vec3(.26,.38,.35),.45),sub);
      gl_FragColor=vec4(${HAZE},1.);}`});

  /* ---- three species on the cut ---- */
  const r2=rng(31),RX=X-4.12,SX=X-1.0,MX=X+2.35,PL=X+(mobile?3.95:4.45),Ht=5.3,mats=[0,1,2].map(i=>wood(false,i)),D=new T.Object3D(),
    put=(b,x,z,sp)=>{const g=b.done();g.translate(x,my(x,z),z);const m=new T.Mesh(g,mats[sp]);m.frustumCulled=false;S.add(m)},
    flatMesh=(b,sp)=>{const m=new T.Mesh(b.done(),mats[sp]);m.frustumCulled=false;S.add(m)},
    inst=(geo,list,sp=0)=>{const m=new T.InstancedMesh(geo,wood(true,sp),list.length);m.frustumCulled=false;list.forEach((t,i)=>{D.position.set(t[0],my(t[0],t[1])-.04,t[1]);D.rotation.set(t[4]||0,t[3]||0,t[5]||0);D.scale.setScalar(t[2]);D.updateMatrix();m.setMatrixAt(i,D.matrix)});S.add(m)},
    q=mobile?.62:1,big={seg:9,side:12,limb:6,rseg:8,rside:7};

  /* a root following the cut face: from (x,y) towards dir, sinking to `depth`, then running level */
  function cable(b,x,dir,len,depth,w){const n=14,p=[];for(let i=0;i<=n;i++){const t=i/n,xx=x+dir*len*t;p.push(V(xx,my(xx,0)-depth*smooth(0,.22,t)-.05+Math.sin(t*9+x+dir)*.035,.09+Math.sin(t*5+x)*.03))}b.path(p,w,w*.38,8,2);return t=>{const f=Math.min(t,.999)*n,i=f|0;return p[i].clone().lerp(p[i+1],f-i)}}
  /* descending anchor root with a few forks */
  function anchor(b,p,depth,w){let a=(r2()-.5)*.5,c=p.clone();const pts=[c];for(let i=0;i<6;i++){a+=(r2()-.5)*.5;c=V(c.x+Math.sin(a)*depth/6,c.y-depth/6*(.8+r2()*.35),.05+r2()*.09);pts.push(c)}b.path(pts,w,w*.25,6,2);
    for(let i=1;i<6;i++)for(let k=0;k<2;k++){let f=pts[i],e=(k?-1:1)*(.6+r2()*.6);const g=[f];for(let j=0;j<3;j++){e*=.86;f=V(f.x+Math.sin(e)*.13,f.y-Math.cos(e)*.12,.04+r2()*.09);g.push(f)}b.path(g,w*.34,.004,4,2)}}
  /* tuft of fine absorbing roots just under the surface */
  function feeder(b,p,s,n){for(let i=0;i<n;i++){let a=(i/(n-1)-.5)*2.6+(r2()-.5)*.4,c=p.clone();const g=[c];for(let j=0;j<3;j++){a*=.8;c=V(c.x+Math.sin(a)*s*(.6+r2()*.5),c.y-Math.abs(Math.cos(a))*s*.55,.05+r2()*.07);g.push(c)}b.path(g,.0055,.0025,3,2)}}

  // 1. Avicennia alba, the seaward pioneer: forked low, slender pencil roots in dense lines above shallow cable roots
  {const b=B(),o={...big,prop:0,flare:1.7,limb:5,hang:0,limbs:Math.round(17*q),cards:mobile?30:58,leaf:mobile?.27:.235,lo:.30,spread:.37,up:[.5,1]};
    tree(b,5,4.5,{...o,r:.13,lean:-.55,tape:1.3});tree(b,11,3.9,{...o,r:.10,lean:.95,flare:0,limbs:Math.round(12*q)});put(b,MX,-.42,1);
    const u=B(),pencil=(x,y,h)=>{u.path([V(x,y,.08),V(x+(r2()-.5)*.02,my(x,0)+.01,.05)],.013,.012,5,2);u.path([V(x,my(x,0)-.03,-.05),V(x+(r2()-.5)*.03,my(x,0)+h,-.05)],.0135,.005,6,0)};
    for(const[d,l]of[[-1,1.7],[1,2.2]]){const f=cable(u,MX+d*.10,d,l,.24,.062);for(let t=.10;t<1;t+=(.095+r2()*.05)/l){const p=f(t);pencil(p.x,p.y,.13+r2()*.17);if(r2()<.8)feeder(u,V(p.x,p.y+.10,.08),.055,5)}
      for(const t of[.22,.42,.62,.84])anchor(u,f(t+r2()*.06),.62+r2()*.45,.024)}
    for(let i=0;i<4;i++)anchor(u,V(MX+(i-1.5)*.11,my(MX,0)-.06,.09),1.15+r2()*.45,.046);flatMesh(u,1);
    const pb=B();pb.path([V(0,-.03,0),V(.008,.13,0),V(0,.25,0)],.0135,.005,5);const L=[];for(let i=0;i<13;i++){const a=Math.PI+.10+i/12*(Math.PI-.2),l=1.7+r2()*.8;for(let t=.35;t<l;t+=.11+r2()*.05){const x=MX+Math.cos(a+Math.sin(t*2+i)*.06)*t+(r2()-.5)*.05,z=-.42+Math.sin(a)*t+(r2()-.5)*.05;if(z<-.1)L.push([x,z,.55+r2()*.75,0])}}inst(pb.done(),L,1)}

  // 2. Sonneratia caseolaris: open crown with hanging twigs, stout conical breathing roots, tall and widely spaced, on thick deep cables
  {const b=B(),l=tree(b,23,6.0,{...big,prop:0,r:.19,flare:1.9,lean:.15,limbs:Math.round(19*q),cards:mobile?28:54,leaf:mobile?.29:.25,lo:.32,hi:.86,spread:.37,up:[.42,.9],droop:.11,hang:1,tape:1.3});
    const r=rng(4);l.tips.forEach((p,i)=>{if(i%2)b.ball(V(p.x+(r()-.5)*.2,p.y+.02,p.z+.22),.085,.3);else if(i%4===0){const f=V(p.x+(r()-.5)*.2,p.y+.05,p.z+.24);b.ball(f,.03,.3);for(let j=0;j<16;j++){const a=j*2.4,e=.35+j%4*.22;b.tube(f,f.clone().add(V(Math.cos(a)*Math.sin(e)*.13,Math.cos(e)*.13,Math.sin(a)*Math.sin(e)*.13)),.005,.004,3,.48)}}});put(b,SX,-.5,2);
    const u=B(),cone=(x,y,h,w)=>{const g=my(x,0),e=(r2()-.5)*.10;u.path([V(x,y,.08),V(x,g+.01,.04)],w*.8,w,7,2);u.path([V(x,g-.05,-.10),V(x+e*.35,g+h*.45,-.10),V(x+e*.8,g+h*.85,-.10),V(x+e,g+h,-.10)],w*1.08,w*.16,9,0)};
    for(const[d,l]of[[-1,1.75],[1,1.7]]){const f=cable(u,SX+d*.14,d,l,.46,.105);for(let t=.22,i=0;t<1;t+=(.30+r2()*.10)/l,i++){const p=f(t);cone(p.x,p.y,.42+r2()*.36,.040+r2()*.012);feeder(u,V(p.x,p.y+.22,.09),.085,7);if(i%2)feeder(u,V(p.x,p.y+.36,.09),.07,5)}
      for(const t of[.30,.58,.86])anchor(u,f(t),1.0+r2()*.6,.042)}
    for(let i=0;i<4;i++)anchor(u,V(SX+(i-1.5)*.15,my(SX,0)-.08,.09),1.65+r2()*.55,.070);flatMesh(u,2);
    const cb=B();cb.path([V(0,-.05,0),V(.01,.25,0),V(.025,.46,0),V(.03,.55,0)],.046,.007,8);const L=[];for(let i=0;i<8;i++){const a=Math.PI+.12+i/7*(Math.PI-.24),l=2.2+r2()*.8;for(let t=.65;t<l;t+=.33+r2()*.14){const x=SX+Math.cos(a+Math.sin(t*2+i)*.08)*t+(r2()-.5)*.08,z=-.5+Math.sin(a)*t;if(z<-.18)L.push([x,z,.65+r2()*.65,r2()*6,(r2()-.5)*.16,(r2()-.5)*.16])}}inst(cb.done(),L,2)}

  // 3. Rhizophora apiculata: stilt roots arching from the trunk, forking before they reach the mud
  {const b=B(),l=tree(b,12,Ht,{...big,prop:1,r:.16,limbs:Math.round(19*q),cards:mobile?32:62,leaf:mobile?.27:.235,roots:mobile?13:18,under:1,spread:.34,tape:2.25});put(b,RX,-1.35,0);
    const u=B();l.forEach((p,i)=>{if(i%2===0||!mobile)under(u,RX+p.x,my(RX+p.x,0)+.03,r2,.75+r2()*1.0,.030+r2()*.012)});for(let i=0;i<4;i++)under(u,RX+(r2()-.5)*1.0,my(RX,0),r2,1.5+r2()*.5,.045);flatMesh(u,0)}

  // soft wave barrier, running away from the viewer so its section is open: two rows of bamboo driven deep, bundles of branches stacked between them
  {const G=.60,H=1.85,N=10,mod=(seed,front,lite)=>{const b=B(),r=rng(seed);
      for(const x of[-G,G]){for(let i=0;i<N;i++){const z=-(i+.5)*2/N+(front&&!i?.10:0),h=H+(r()-.4)*.26,q=(r()-.5)*.05;b.tube(V(x,-.3,z),V(x+q,h,z),.062,.054,8,.1);b.ball(V(x+q,h,z),.052,.1);
          if(front&&!i){b.tube(V(x,-1.25,.09),V(x,-.0,.09),.056,.064,9,2);b.tube(V(x,-1.55,.09),V(x,-1.25,.09),.004,.056,9,2)}}
        for(const y of[.55,1.35]){const o=x*1.17;b.tube(V(o,y,.04),V(o,y+(r()-.5)*.03,-2.04),.042,.040,7,.1);if(front)b.ball(V(o,y,.05),.042,.1)}}
      for(let row=0;row<4;row++)for(const c of[-1,1]){const cx=c*.262+(row%2?.012:-.012),cy=.21+row*.415,R=.168,n=lite?3:mobile?8:12;      // tied bundles, seen end on
        for(let k=0;k<n;k++){const d=R*Math.sqrt((k+.4)/n),a=k*2.4+row,x=cx+Math.cos(a)*d,y=cy+Math.sin(a)*d,w=lite?.07:.026+r()*.018,z0=front?.02+r()*.12:0,e=(r()-.5)*.07;b.tube(V(x,y,z0),V(x+e,y+(r()-.5)*.05,-2.05),w,w*.8,5,.03);if(front)b.ball(V(x,y,z0),w*1.02,.1)}
        if(!lite)for(const z of[-.02,-1.3])for(let k=0;k<8;k++){const a=k*.785,a2=a+.785,p=R+.052;b.tube(V(cx+Math.cos(a)*p,cy+Math.sin(a)*p,z),V(cx+Math.cos(a2)*p,cy+Math.sin(a2)*p,z),.017,.017,5,.4)}
        for(let k=0;k<(mobile?2:5);k++){const z=-r()*1.9,y=cy+(r()-.5)*.2;b.path([V(cx,y,z),V(cx+c*(.3+r()*.16),y+.05+r()*.16,z-.25-r()*.2)],.010,.003,3,0)}}
      for(const z of[-.10,-1.1])b.tube(V(-G*1.32,H-.17,z),V(G*1.32,H-.17,z),.040,.040,7,.1);return b.done()};
    // one line on the seaward edge: open section at the cut, running out of sight; the landward side leans on the old forest
    const L=[[],[]];for(let z=-2;z>-72;z-=2)L[z<-15?1:0].push([WX,z,1,0]);inst(mod(3,1),[[WX,0,1,0]],1);inst(mod(10,0),L[0]);inst(mod(10,0,1),L[1])}

  // the plot: young Avicennia in rows, each tied to crossed bamboo stakes
  {const b=B(),r=rng(3);b.path([V(0,-.05,0),V(.015,.4,.01),V(0,.78,0)],.016,.009,5);for(let i=0;i<9;i++)b.card(V((r()-.5)*.20,.48+r()*.42,(r()-.5)*.20),.13,V(r()-.5,.8,r()-.5).normalize(),r);
    for(let i=0;i<3;i++){const a=i*2.09+.5;b.tube(V(Math.cos(a)*.24,-.1,Math.sin(a)*.24),V(-Math.cos(a)*.10,.74,-Math.sin(a)*.10),.017,.014,5,.1)}
    b.tube(V(-.05,.50,0),V(.05,.53,0),.034,.034,6,.4);
    const L=[],u=B();for(let x=X+1.35;x<WX-.75;x+=.62)for(let z=-.38;z>-48;z-=1.12){if(z>-4.2&&x<PL+.3)continue;L.push([x+(r()-.5)*.12,z+(z<-1?(r()-.5)*.14:0),.85+r()*.35,r()*6]);if(z===-.38){const xx=L[L.length-1][0],y=my(xx,0);for(let k=0;k<3;k++)anchor(u,V(xx+(k-1)*.03,y-.02,.08),.26+r()*.16,.011);feeder(u,V(xx,y-.06,.08),.10,6)}}
    inst(b.done(),L,1);flatMesh(u,1)}

  // plot pole, half-metre bands
  {const b=B();for(let i=0;i<5;i++)b.tube(V(0,i*.4-.1,0),V(0,i*.4+.3,0),.026,.026,8,i%2?.2:.48);put(b,X-2.55,-.6,0)}

  /* stand behind, planted rows, pencil roots */
  const far=[1,2].map(s=>{const b=B();tree(b,s*9,5.4,{prop:1,seg:4,side:5,r:.15,limbs:9,limb:3,cards:mobile?8:12,leaf:.50,roots:9,rseg:5,rside:3});return b.done()}),F=[[],[]];
  for(let i=0,n=mobile?90:210;i<n;i++){const z=-24-Math.pow(r2(),1.3)*52,x=X-1.6-r2()*(24-z*.72);F[i%2].push([x,z,.8+r2()*.65,r2()*6])}
  for(const[x,z,s]of[[-5.2,-3.4,1],[-9.5,-6,1.12],[-3.4,-11,1.05],[-12,-13,1.1],[1.0,-8.5,1.05],[-1.8,-15,1.1],[1.4,-14,1.1],[.9,-20,1.15]])F[0].push([x,z,s,x]);
  far.forEach((g,i)=>inst(g,F[i]));

  /* mud, cut face, water */
  const mg=new T.PlaneGeometry(190,96,mobile?150:300,mobile?70:130);mg.rotateX(-Math.PI/2);mg.translate(2,0,-48);{const p=mg.attributes.position;for(let i=0;i<p.count;i++)p.setY(i,my(p.getX(i),p.getZ(i)))}
  const flat='varying vec3 w;void main(){w=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}';
  const mud=new T.Mesh(mg,new T.ShaderMaterial({uniforms:base({uTide}),vertexShader:flat,fragmentShader:'uniform float uTide;varying vec3 w;'+GL+TOP+`void main(){${FOG}
    float a=fbm(w.xz*.9),b=vn(w.xz*vec2(5.,9.)),e=.03;vec2 q=w.xz*vec2(3.,5.);vec3 n=normalize(vec3((vn(q)-vn(q+vec2(e*6.,0.)))*.9,1.,(vn(q)-vn(q+vec2(0.,e*6.)))*.9));
    vec3 al=mix(vec3(.31,.27,.215),vec3(.47,.42,.34),a*.7+b*.3);float d=max(dot(n,uSun),0.);vec3 c=al*(vec3(1.35,1.16,.9)*d+vec3(.55,.64,.66)*.8);
    vec3 rf=reflect(vd,n);float fr=pow(1.-max(-vd.y,0.),4.);float wet=smoothstep(.62,.40,a);c=mix(c,sky(vec3(rf.x,abs(rf.y),rf.z)),clamp(.12+fr*.75,0.,1.)*wet);
    c*=mix(1.,.72,smoothstep(.07,-.02,w.y-uTide));gl_FragColor=vec4(${HAZE},1.);}`}));mud.frustumCulled=false;S.add(mud);
  const n=mobile?260:520,strip=(top,bot,z)=>{const p=[],ix=[];for(let i=0;i<=n;i++){const x=-60+i*124/n;p.push(x,top(x),z,x,bot(x),z);if(i<n){const k=i*2;ix.push(k,k+1,k+2,k+1,k+3,k+2)}}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(ix);return g};
  const face=new T.Mesh(strip(x=>my(x,0),()=>-30,0),new T.ShaderMaterial({side:T.DoubleSide,uniforms:base({}),vertexShader:flat.replace('varying vec3 w;','varying vec3 w;varying float d;').replace('w=position;',`w=position;d=gnd(w.x,0.)-w.y;`).replace('void main',`uniform float uTime;${GND}void main`),
    fragmentShader:'varying vec3 w;varying float d;'+GL+`void main(){float a=fbm(w.xy*vec2(1.1,2.6)),b=vn(w.xy*vec2(8.,14.)),gr=vn(w.xy*46.);
      vec3 c=mix(vec3(.40,.315,.235),vec3(.285,.265,.245),smoothstep(.05,.55,d+a*.25));c=mix(c,vec3(.215,.225,.225),smoothstep(.9,2.6,d+a*.5));c=mix(c,vec3(.13,.145,.15),smoothstep(2.6,6.,d));
      c*=.80+.26*a+.16*b+.12*gr;float st=smoothstep(.47,.5,abs(fract((w.y+a*.35)*1.15)-.5));c*=1.-.13*st;
      vec2 sg=w.xy*vec2(5.,7.),si=floor(sg),sf=fract(sg)-.5-(vec2(hash(si+3.),hash(si+9.))-.5)*.6;float sh=step(.93,hash(si))*smoothstep(.13,.08,length(sf*vec2(.75,1.5)))*smoothstep(.3,.8,d);c=mix(c,vec3(.74,.70,.62),sh*.65);
      c+=vec3(.30,.23,.14)*smoothstep(.05,.0,d);gl_FragColor=vec4(c,1.);}`}));face.frustumCulled=false;S.add(face);
  const wg=new T.PlaneGeometry(300,170,mobile?180:270,mobile?30:50);wg.rotateX(-Math.PI/2);wg.translate(40,0,-85.01);
  const water=new T.Mesh(wg,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:base({uTide}),vertexShader:'uniform float uTide,uTime;varying vec3 w;'+GND+'void main(){w=position;w.y=uTide+swell(w.x,w.z);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
    fragmentShader:'uniform float uTide;varying vec3 w;'+GL+GND+`void main(){${FOG}float sea=smoothstep(${f1(WX+.6)},${f1(WX+4)},w.x);f=mix(f,1.-exp(-pow(dist*.0066,2.)),sea);float s=1./(1.+dist*dist*.006);vec2 q=w.xz*vec2(1.5,3.2)+vec2(uTime*.22,uTime*.3);float h=vn(q)+.5*vn(q*2.7-uTime*.35),hx=vn(q+vec2(.12,0.))+.5*vn((q+vec2(.12,0.))*2.7-uTime*.35),hz=vn(q+vec2(0.,.12))+.5*vn((q+vec2(0.,.12))*2.7-uTime*.35);
      float ph=w.x*1.15+w.z*.10+sin(w.z*.31)*.8+uTime*.95,sw=smoothstep(110.,20.,dist)*sea;vec3 n=normalize(vec3((h-hx)*1.1*s-cos(ph)*.17*sw,1.,(h-hz)*1.1*s)),rf=reflect(vd,n);float fr=.06+.94*pow(1.-max(dot(-vd,n),0.),4.);vec3 c=mix(mix(vec3(.30,.42,.37),vec3(.22,.43,.43),sea),sky(vec3(rf.x,abs(rf.y),rf.z))*mix(1.,.86,sea),clamp(fr*mix(1.,.72,sea),0.,1.));
      c+=vec3(1.,.85,.55)*pow(max(dot(rf,uSun),0.),90.)*.8;
      float dep=uTide-gnd(w.x,w.z),nz=vn(w.xz*vec2(1.1,2.6)+uTime*.12),crest=pow(.5+.5*sin(ph-.5),7.)*smoothstep(.42,.74,vn(w.xz*vec2(.5,.35)+vec2(uTime*.2,0.)))*sw,lap=smoothstep(.20,.03,dep+.05*sin(ph*2.))*smoothstep(-.04,.02,dep)*sea;
      float fo=clamp(crest*.55*(.5+nz)+lap*smoothstep(.25,.65,nz)*.8,0.,.85);c=mix(c,vec3(.97,.985,.97),fo);gl_FragColor=vec4(${HAZE},max(mix(mix(.52,.80,sea*smoothstep(.0,.7,dep)),.96,clamp(fr*1.3,0.,1.)),fo));}`}));water.frustumCulled=false;water.renderOrder=2;S.add(water);
  const wf=new T.Mesh(strip(()=>1,()=>0,.012),new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:base({uTide}),vertexShader:'uniform float uTide,uTime;varying vec3 w;varying float t;'+GND+'void main(){w=position;t=uTide+.018*sin(w.x*2.1+uTime*1.1)+swell(w.x,0.);float g=gnd(w.x,0.);w.y=mix(min(g,t),max(t,g-.001),position.y);if(t<g)w.y=g-.01;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
    fragmentShader:'varying vec3 w;varying float t;void main(){float e=smoothstep(.035,.012,t-w.y);gl_FragColor=vec4(mix(vec3(.25,.46,.44),vec3(.90,.97,.93),e),mix(.42,.95,e));}'}));wf.frustumCulled=false;wf.renderOrder=3;S.add(wf);

  /* wind farm on the horizon, rotors turning */
  const tm=new T.ShaderMaterial({uniforms:base({}),vertexShader:'varying vec3 w,n;void main(){vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;n=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*q;}',
    fragmentShader:'varying vec3 w,n;'+GL+'void main(){vec3 vd=normalize(w-cameraPosition),c=mix(vec3(.47,.56,.59),vec3(.80,.85,.85),.5+.5*dot(normalize(n),uSun));gl_FragColor=vec4(mix(c,sky(vec3(vd.x,max(vd.y,0.),vd.z)),.14+.28*smoothstep(110.,190.,length(w-cameraPosition))),1.);}'}),rotors=[];
  {const k=mobile?1.5:1,tw=B(),ro=B();tw.tube(V(0,-1,0),V(0,11,0),.30*k,.17*k,8);tw.tube(V(0,11.1,-.7),V(0,11.1,.45),.24*k,.22*k,8);ro.ball(V(0,0,0),.30*k,0);
    for(let i=0;i<3;i++){const a=i*2.0944,p=t=>V(Math.sin(a)*t,Math.cos(a)*t,0);ro.tube(p(.2),p(1.5),.12*k,.24*k,5);ro.tube(p(1.5),p(6.2),.24*k,.05*k,5)}
    const tg=tw.done(),rg=ro.done();[[13,-112],[23,-108],[33.5,-112],[44,-107],[55,-111],[21,-146],[35,-149],[49,-145],[63,-149],[77,-146]].forEach(([x,z],i)=>{const a=new T.Mesh(tg,tm),b=new T.Mesh(rg,tm);a.position.set(x,0,z);b.position.set(x,11.1,z+.6);b.rotation.z=i*1.7;b.userData=[i*1.7,.75+(i*37%10)*.035];a.frustumCulled=b.frustumCulled=false;S.add(a,b);rotors.push(b)})}

  /* brackets: biomass above and below ground */
  const bx=X+(mobile?8.95:10.15),lp=[],yt=6.5,g0=my(bx,0),seg=(a,b,c,d)=>lp.push(a,b,.3,c,d,.3);
  seg(bx,g0+.06,bx,yt);seg(bx-.22,yt,bx+.0,yt);seg(bx-.22,g0+.06,bx,g0+.06);seg(bx,g0-.06,bx,-2.1);seg(bx-.22,-2.1,bx,-2.1);seg(bx-.22,g0-.06,bx,g0-.06);
  // dashed level line at the foot of the fence: the bank climbs away from it, inland
  {const y0=my(WX-.7,0);for(let x=WX-.9;x>RX-2.4;x-=.36)seg(x,y0,x-.2,y0);for(const x of[RX-.95,SX-.95,MX-1.0])seg(x,y0,x,my(x,0))}
  const lg=new T.BufferGeometry();lg.setAttribute('position',new T.Float32BufferAttribute(lp,3));const ln=new T.LineSegments(lg,new T.LineBasicMaterial({color:'#ffffff',depthTest:false,transparent:true}));ln.renderOrder=9;ln.frustumCulled=false;S.add(ln);
  return{scene:S,focus:X,labels:{agb:V(bx,(yt+.0)/2,.3),bgb:V(bx,-1.1,.3),tide:V(X+.75,0,.3),rise:V(X-2.7,my(X-2.7,0),.3),wall:V(WX-1.1,2.15,.1),sp4:V(WX-.75,-2.0,.3),sp1:V(MX,-2.0,.3),sp2:V(SX,-2.0,.3),sp3:V(RX,-2.0,.3)},
    tick(time,still){const a=time*.33-1.2,t=still?-.10:.14+.42*Math.sin(a);for(const b of rotors)b.rotation.z=b.userData[0]-(still?0:time*b.userData[1]);uTide.value=t;this.labels.tide.y=Math.max(t,.05);return still?1:Math.cos(a)}}}

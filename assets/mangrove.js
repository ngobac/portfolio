// Tidal mangrove, cut open at z = 0: prop roots and breathing roots above the mud, root mass below it, a tide that rises and falls.
export function mangrove(T,{base,GL,V,mix,smooth,rng,mobile,skyMesh}){
  const S=new T.Scene();S.add(skyMesh());
  const uTide={value:.3},FOG=`vec3 vd=w-cameraPosition;float dist=length(vd);vd/=dist;float f=1.-exp(-pow(dist*.0165,2.));`,
    HAZE=`mix(c,sky(vec3(vd.x,max(vd.y,0.),vd.z)),clamp(f,0.,1.))`;
  const my=(x,z)=>Math.sin(x*.55+z*.2)*.06+Math.sin(x*1.7-z*.9)*.03-.95*Math.exp(-Math.pow((x-11.5-Math.sin(z*.13)*2.2)/2.1,2))+Math.max(0,-z-14)*.012;
  const TOP=`float tide(vec2 p){return uTide+.018*sin(p.x*2.1+uTime*1.1)+.014*sin(p.y*2.7-uTime*.9+p.x);}`;

  /* geometry builder: 0 bark, 1 leaves, 2 root below ground */
  function B(){const P=[],N=[],U=[],K=[],I=[];return{
    tube(a,b,ra,rb,s,k=0){const d=b.clone().sub(a).normalize(),e=Math.abs(d.y)>.9?V(1,0,0):V(0,1,0),x=e.cross(d).normalize(),y=d.clone().cross(x),o=P.length/3;
      for(let i=0;i<=s;i++){const t=i/s*6.2832,n=x.clone().multiplyScalar(Math.cos(t)).addScaledVector(y,Math.sin(t));for(const[c,w]of[[a,ra],[b,rb]]){P.push(c.x+n.x*w,c.y+n.y*w,c.z+n.z*w);N.push(n.x,n.y,n.z);U.push(i/s,0);K.push(k)}
        if(i<s){const q=o+i*2;I.push(q,q+1,q+2,q+1,q+3,q+2)}}},
    path(p,r0,r1,s,k){for(let i=0;i<p.length-1;i++)this.tube(p[i],p[i+1],mix(r0,r1,i/(p.length-1)),mix(r0,r1,(i+1)/(p.length-1)),s,k)},
    card(p,h,n,r){const dir=V(r()-.5,(r()-.1)*1.1,r()-.5).normalize(),x=V(r()-.5,r()-.5,r()-.5).cross(dir).normalize().multiplyScalar(h),y=dir.clone().cross(x).normalize().multiplyScalar(h),o=P.length/3;
      for(const[u,v]of[[-1,-1],[1,-1],[1,1],[-1,1]]){P.push(p.x+x.x*u+y.x*v,p.y+x.y*u+y.y*v,p.z+x.z*u+y.z*v);N.push(n.x,n.y,n.z);U.push(u*.5+.5,v*.5+.5);K.push(1)}I.push(o,o+1,o+2,o,o+2,o+3)},
    done(){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setAttribute('kind',new T.Float32BufferAttribute(K,1));g.setIndex(I);return g}}}

  /* one tree, metres, base at y = 0. prop: Rhizophora stilt roots */
  function tree(b,seed,Ht,o){const r=rng(seed),lean=(r()-.5)*.5,y0=o.prop?Ht*.2:-.1,at=y=>V(Math.sin(y*.7+seed)*.10+lean*y/Ht,y,Math.cos(y*.6+seed)*.09);
    const tr=[];for(let i=0;i<=o.seg;i++)tr.push(at(mix(y0,Ht*.9,i/o.seg)));b.path(tr,o.r,o.r*.22,o.side);
    const c=V(lean*.7,Ht*.66,0);
    for(let i=0;i<o.limbs;i++){const t=i/(o.limbs-1),a=i*2.4+r()*.7,s=at(Ht*mix(.36,.84,t)),L=Ht*.36*Math.sin(Math.PI*mix(.3,.93,t))*(.75+r()*.45),e=s.clone().add(V(Math.cos(a)*L,L*mix(.45,.95,t),Math.sin(a)*L*.85)),m=s.clone().lerp(e,.5).add(V(0,-L*.08,0));
      b.path([s,m,e],o.r*.42*(1.15-t*.6),.012,o.limb);
      for(let k=0;k<o.cards;k++){const p=m.clone().lerp(e,.15+r()*1.0).add(V((r()-.5)*Ht*.20,(r()-.35)*Ht*.13,(r()-.5)*Ht*.20)),n=p.clone().sub(c);n.y=n.y*.9+.5;n.normalize();b.card(p,o.leaf*(.75+r()*.5),n,r)}}
    const land=[];if(o.prop)for(let i=0;i<o.roots;i++){const a=i*2.4+r()*.5,h=Ht*mix(.07,.36,Math.pow(r(),.8)),R=mix(.35,.34*Ht,h/(Ht*.36))*(.75+r()*.4),s=at(Math.max(h,y0)),pts=[];
      let dz=Math.sin(a)*R;if(dz>1.35)dz=1.35;for(let k=0;k<=o.rseg;k++){const t=k/o.rseg;pts.push(V(s.x+Math.cos(a)*R*t,s.y+Math.sin(t*2.2)*.12-(s.y+.22)*Math.pow(t,2.3),s.z+dz*t))}
      b.path(pts,o.r*.40,o.r*.25,o.rside);land.push(pts[pts.length-1]);
      if(o.under&&r()<.5){const q=pts[o.rseg>>1].clone(),e=V(q.x+Math.cos(a)*.35,-.2,Math.min(q.z+.25,1.3));b.path([q,q.clone().lerp(e,.5).add(V(Math.cos(a)*.12,.1,0)),e],o.r*.25,o.r*.18,o.rside);land.push(e)}}
    return land}
  /* root mass on the cut face */
  function under(b,x,y,r,depth,w){let p=V(x,y,.05+r()*.12),dir=(r()-.5)*.9;const pts=[p];const n=7;for(let i=1;i<=n;i++){dir+=(r()-.5)*.7;p=V(p.x+dir*depth/n*.75,p.y-depth/n*(.75+r()*.5),.04+r()*.16);pts.push(p)}b.path(pts,w,w*.22,6,2);
    for(let i=1;i<n;i++)for(let k=0;k<(mobile?2:3);k++){let q=pts[i],a=(r()<.5?-1:1)*(.5+r()*.8);const f=[q];for(let j=0;j<4;j++){a+=(r()-.5)*.6;q=V(q.x+Math.sin(a)*.17*(1+r()),q.y-Math.abs(Math.cos(a))*.13,.03+r()*.14);f.push(q)}b.path(f,w*.32,.004,4,2)}}

  const lc=document.createElement('canvas');lc.width=lc.height=256;const g=lc.getContext('2d'),r1=rng(8);
  for(let s=0;s<8;s++){const a=s*2.4+r1()*.5,d=s?48+r1()*38:0,x=128+Math.cos(a)*d,y=128+Math.sin(a)*d,ph=r1()*6;
    for(let i=0;i<9;i++){const q=ph+i*.698+(r1()-.5)*.2,l=30+r1()*10,v=80+r1()*150|0;g.save();g.translate(x,y);g.rotate(q);const gr=g.createLinearGradient(0,-8,0,8);gr.addColorStop(0,`rgb(${v},${v},${v})`);gr.addColorStop(1,`rgb(${v*.7|0},${v*.7|0},${v*.7|0})`);g.fillStyle=gr;g.beginPath();g.ellipse(l*.55,0,l*.5,l*.165,0,0,6.29);g.fill();g.strokeStyle=`rgb(${v+25},${v+25},${v+25})`;g.lineWidth=1;g.beginPath();g.moveTo(0,0);g.lineTo(l*1.05,0);g.stroke();g.restore()}}
  const leaf=new T.CanvasTexture(lc);leaf.anisotropy=4;

  const wood=inst=>new T.ShaderMaterial({side:T.DoubleSide,uniforms:base({map:{value:leaf},uTide}),
    vertexShader:`attribute float kind;varying float k,tone;varying vec3 w,n,o;varying vec2 u;uniform float uTime;void main(){k=kind;u=uv;o=position;mat4 m=modelMatrix;${inst?'m=m*instanceMatrix;':''}vec4 q=m*vec4(position,1.);tone=fract(m[3].x*3.17+m[3].z*1.31);
      if(kind<1.5)q.x+=sin(uTime*.9+q.x*.4+q.z*.3)*max(position.y-1.5,0.)*.012;w=q.xyz;n=normalize(mat3(m)*normal);gl_Position=projectionMatrix*viewMatrix*q;}`,
    fragmentShader:`uniform sampler2D map;uniform float uTide;varying float k,tone;varying vec3 w,n,o;varying vec2 u;`+GL+TOP+`void main(){vec3 N=normalize(n),al,c;float d;
      if(k>1.5){float s=vn(vec2(w.x*9.,w.y*22.));al=mix(vec3(.70,.44,.27),vec3(.93,.70,.48),s);d=.62+.38*max(dot(N,normalize(vec3(.4,.6,.7))),0.);c=al*d;gl_FragColor=vec4(c,1.);return;}
      if(k>.5){vec4 t=texture2D(map,u);if(t.a<.4)discard;al=mix(vec3(.10,.23,.12),vec3(.36,.47,.20),tone*.35+t.r*.7);}
      else{float b=vn(vec2(o.x*14.+o.z*9.,o.y*26.)),b2=vn(vec2(o.x*4.,o.y*7.));al=mix(vec3(.27,.20,.16),vec3(.60,.50,.41),b*.6+b2*.4);float wet=smoothstep(1.5,.9,o.y+b*.25);al=mix(al,vec3(.27,.235,.19)*(.8+.5*b),wet*.8);}
      d=max(dot(N,uSun),0.);${FOG}float back=pow(max(dot(vd,uSun),0.),3.);
      c=al*(vec3(1.70,1.42,1.02)*d+vec3(.62,.74,.75)*(.62+.38*N.y))+al*vec3(1.4,1.35,.5)*back*.4*step(.5,k);
      float sub=smoothstep(.03,-.03,w.y-tide(w.xz))*step(w.z,-.02);c=mix(c,mix(c*vec3(.50,.66,.62),vec3(.26,.38,.35),.45),sub);
      gl_FragColor=vec4(${HAZE},1.);}`});

  /* trees on the cut */
  const key=B(),r2=rng(31),shift=(g,x,z)=>{g.translate(x,my(x,z),z);return g},put=(b,x,z,mat)=>{const m=new T.Mesh(shift(b.done(),x,z),mat);m.frustumCulled=false;S.add(m)},m1=wood(false);
  const X=2.4,Ht=5.5,big={prop:1,seg:9,side:12,r:.17,limbs:mobile?14:20,limb:6,cards:mobile?24:40,leaf:mobile?.34:.29,roots:mobile?13:18,rseg:8,rside:7,under:1};
  const land=tree(key,12,Ht,big);put(key,X,-1.5,m1);
  const ub=B();land.forEach((p,i)=>{if(i%2===0||!mobile)under(ub,X+p.x,my(X+p.x,0)+.03,r2,1.0+r2()*1.5,.034+r2()*.016)});for(let i=0;i<5;i++)under(ub,X+(r2()-.5)*1.2,my(X,0),r2,2.1+r2()*.5,.05);
  const av=B(),AX=7.7;tree(av,5,4.9,{...big,prop:0,r:.15,roots:0});put(av,AX,-1.2,m1);
  { // Avicennia: cable roots under the mud with pencil roots standing above it
    const c=[];for(let i=0;i<=16;i++){const x=AX-3+i*.375;c.push(V(x,my(x,0)-.34+Math.sin(i*1.3)*.05,.10))}ub.path(c,.045,.03,7,2);
    for(let x=AX-3;x<AX+2.2;x+=.17+r2()*.12){const y=my(x,0),h=.18+r2()*.24;ub.path([V(x,y-.36,.10),V(x+.01,y+.02,.06)],.016,.014,6,2);ub.path([V(x+.01,y,.02),V(x+(r2()-.5)*.03,y+h,.02)],.017,.007,6,0);if(r2()<.55)under(ub,x,y-.36,r2,.35+r2()*.5,.014)}
    for(let i=0;i<4;i++)under(ub,AX+(r2()-.5)*.8,my(AX,0),r2,1.3+r2()*.5,.05)}
  const um=new T.Mesh(ub.done(),m1);um.frustumCulled=false;S.add(um);

  /* stand behind, planted rows, pencil roots */
  const D=new T.Object3D(),inst=(geo,list)=>{const m=new T.InstancedMesh(geo,wood(true),list.length);m.frustumCulled=false;list.forEach((t,i)=>{D.position.set(t[0],my(t[0],t[1])-.04,t[1]);D.rotation.set(0,t[3]||0,0);D.scale.setScalar(t[2]);D.updateMatrix();m.setMatrixAt(i,D.matrix)});S.add(m)};
  const far=[1,2].map(s=>{const b=B();tree(b,s*9,5.4,{prop:1,seg:4,side:5,r:.15,limbs:9,limb:3,cards:mobile?8:12,leaf:.50,roots:9,rseg:5,rside:3});return b.done()}),F=[[],[]];
  for(let i=0,n=mobile?90:210;i<n;i++){const z=-24-Math.pow(r2(),1.3)*52,x=(r2()-.5)*(46-z*1.5);if(Math.abs(x-11.5-Math.sin(z*.13)*2.2)<3.4)continue;F[i%2].push([x,z,.8+r2()*.65,r2()*6])}
  for(const[x,z,s]of[[-5.2,-3.4,1],[-9.5,-6,1.12],[-3.4,-11,1.05],[-12,-13,1.1],[17,-6,1.05],[20,-11,1.15],[7,-19,1]])F[0].push([x,z,s,x]);
  far.forEach((g,i)=>inst(g,F[i]));
  const sb=B(),r5=rng(3);sb.path([V(0,-.05,0),V(.02,.45,.01),V(0,.82,0)],.017,.010,5);for(let i=0;i<5;i++)sb.card(V((r5()-.5)*.16,.66+r5()*.3,(r5()-.5)*.16),.17,V(r5()-.5,.8,r5()-.5).normalize(),r5);
  const rows=[];for(let a=0;a<(mobile?13:22);a++)for(let b=0;b<(mobile?9:13);b++){const x=-6.5+a*1.15+(r2()-.5)*.18,z=-3.6-b*1.55+(r2()-.5)*.18;if(Math.hypot(x-X,z+1.5)<2.7||Math.hypot(x-AX,z+1.2)<2||my(x,z)<-.3||x<-3&&z<-8)continue;rows.push([x,z,.75+r2()*.55,r2()*6])}inst(sb.done(),rows);
  const pb=B();pb.path([V(0,-.03,0),V(.01,.3,0)],.017,.006,5);const pen=[];for(let i=0;i<(mobile?160:420);i++){const a=r2()*6.28,d=Math.sqrt(r2())*3.3,x=AX+Math.cos(a)*d,z=-1.6+Math.sin(a)*d*.8;if(z<-.06&&my(x,z)>-.5)pen.push([x,z,.6+r2()*.9,0])}inst(pb.done(),pen);

  /* mud, cut face, water */
  const mg=new T.PlaneGeometry(190,96,mobile?150:300,mobile?70:130);mg.rotateX(-Math.PI/2);mg.translate(2,0,-48);{const p=mg.attributes.position;for(let i=0;i<p.count;i++)p.setY(i,my(p.getX(i),p.getZ(i)))}
  const flat='varying vec3 w;void main(){w=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}';
  const mud=new T.Mesh(mg,new T.ShaderMaterial({uniforms:base({uTide}),vertexShader:flat,fragmentShader:'uniform float uTide;varying vec3 w;'+GL+TOP+`void main(){${FOG}
    float a=fbm(w.xz*.9),b=vn(w.xz*vec2(5.,9.)),e=.03;vec2 q=w.xz*vec2(3.,5.);vec3 n=normalize(vec3((vn(q)-vn(q+vec2(e*6.,0.)))*.9,1.,(vn(q)-vn(q+vec2(0.,e*6.)))*.9));
    vec3 al=mix(vec3(.31,.27,.215),vec3(.47,.42,.34),a*.7+b*.3);float d=max(dot(n,uSun),0.);vec3 c=al*(vec3(1.35,1.16,.9)*d+vec3(.55,.64,.66)*.8);
    vec3 rf=reflect(vd,n);float fr=pow(1.-max(-vd.y,0.),4.);float wet=smoothstep(.62,.40,a);c=mix(c,sky(vec3(rf.x,abs(rf.y),rf.z)),clamp(.12+fr*.75,0.,1.)*wet);
    c*=mix(1.,.72,smoothstep(.07,-.02,w.y-uTide));gl_FragColor=vec4(${HAZE},1.);}`}));mud.frustumCulled=false;S.add(mud);
  const n=mobile?260:520,strip=(top,bot,z)=>{const p=[],ix=[];for(let i=0;i<=n;i++){const x=-60+i*124/n;p.push(x,top(x),z,x,bot(x),z);if(i<n){const k=i*2;ix.push(k,k+1,k+2,k+1,k+3,k+2)}}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(ix);return g};
  const face=new T.Mesh(strip(x=>my(x,0),()=>-14,0),new T.ShaderMaterial({side:T.DoubleSide,uniforms:base({}),vertexShader:flat.replace('varying vec3 w;','varying vec3 w;varying float d;').replace('w=position;',`w=position;d=(sin(w.x*.55)*.06+sin(w.x*1.7)*.03-.95*exp(-pow((w.x-11.5)/2.1,2.)))-w.y;`),
    fragmentShader:'varying vec3 w;varying float d;'+GL+`void main(){float a=fbm(w.xy*vec2(1.1,2.6)),b=vn(w.xy*vec2(8.,14.)),gr=vn(w.xy*46.);
      vec3 c=mix(vec3(.40,.315,.235),vec3(.285,.265,.245),smoothstep(.05,.55,d+a*.25));c=mix(c,vec3(.215,.225,.225),smoothstep(.9,2.6,d+a*.5));c=mix(c,vec3(.13,.145,.15),smoothstep(2.6,6.,d));
      c*=.80+.26*a+.16*b+.12*gr;float st=smoothstep(.47,.5,abs(fract((w.y+a*.35)*1.15)-.5));c*=1.-.13*st;
      vec2 sg=w.xy*vec2(5.,7.),si=floor(sg),sf=fract(sg)-.5-(vec2(hash(si+3.),hash(si+9.))-.5)*.6;float sh=step(.93,hash(si))*smoothstep(.13,.08,length(sf*vec2(.75,1.5)))*smoothstep(.3,.8,d);c=mix(c,vec3(.74,.70,.62),sh*.65);
      c+=vec3(.30,.23,.14)*smoothstep(.05,.0,d);gl_FragColor=vec4(c,1.);}`}));face.frustumCulled=false;S.add(face);
  const wg=new T.PlaneGeometry(190,96,1,1);wg.rotateX(-Math.PI/2);wg.translate(2,0,-48.01);
  const water=new T.Mesh(wg,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:base({uTide}),vertexShader:'uniform float uTide;varying vec3 w;void main(){w=position;w.y=uTide;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
    fragmentShader:'varying vec3 w;'+GL+`void main(){${FOG}float s=1./(1.+dist*dist*.006);vec2 q=w.xz*vec2(1.5,3.2)+vec2(uTime*.22,uTime*.3);float h=vn(q)+.5*vn(q*2.7-uTime*.35),hx=vn(q+vec2(.12,0.))+.5*vn((q+vec2(.12,0.))*2.7-uTime*.35),hz=vn(q+vec2(0.,.12))+.5*vn((q+vec2(0.,.12))*2.7-uTime*.35);
      vec3 n=normalize(vec3((h-hx)*1.1*s,1.,(h-hz)*1.1*s)),rf=reflect(vd,n);float fr=.06+.94*pow(1.-max(dot(-vd,n),0.),4.);vec3 c=mix(vec3(.30,.42,.37),sky(vec3(rf.x,abs(rf.y),rf.z)),clamp(fr,0.,1.));
      c+=vec3(1.,.85,.55)*pow(max(dot(rf,uSun),0.),90.)*.8;gl_FragColor=vec4(${HAZE},mix(.52,.94,clamp(fr*1.3,0.,1.)));}`}));water.frustumCulled=false;water.renderOrder=2;S.add(water);
  const wf=new T.Mesh(strip(()=>1,()=>0,.012),new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:base({uTide}),vertexShader:'uniform float uTide,uTime;varying vec3 w;varying float t;void main(){w=position;t=uTide+.018*sin(w.x*2.1+uTime*1.1);float g=sin(w.x*.55)*.06+sin(w.x*1.7)*.03-.95*exp(-pow((w.x-11.5)/2.1,2.));w.y=mix(min(g,t),max(t,g-.001),position.y);if(t<g)w.y=g-.01;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
    fragmentShader:'varying vec3 w;varying float t;void main(){float e=smoothstep(.035,.012,t-w.y);gl_FragColor=vec4(mix(vec3(.25,.46,.44),vec3(.90,.97,.93),e),mix(.42,.95,e));}'}));wf.frustumCulled=false;wf.renderOrder=3;S.add(wf);

  /* brackets: biomass above and below ground */
  const bx=X+2.75,lp=[],yt=Ht+.25,g0=my(bx,0),seg=(a,b,c,d)=>lp.push(a,b,.3,c,d,.3);
  seg(bx,g0+.06,bx,yt);seg(bx-.22,yt,bx+.0,yt);seg(bx-.22,g0+.06,bx,g0+.06);seg(bx,g0-.06,bx,-2.65);seg(bx-.22,-2.65,bx,-2.65);seg(bx-.22,g0-.06,bx,g0-.06);
  const lg=new T.BufferGeometry();lg.setAttribute('position',new T.Float32BufferAttribute(lp,3));const ln=new T.LineSegments(lg,new T.LineBasicMaterial({color:'#ffffff',depthTest:false,transparent:true}));ln.renderOrder=9;ln.frustumCulled=false;S.add(ln);
  return{scene:S,focus:X,labels:{agb:V(bx,3.5,.3),bgb:V(bx,-1.45,.3),tide:V(mobile?X-1.9:X+7.2,0,.3)},
    tick(time,still){const a=time*.36+.4,t=still?.62:.40+.52*Math.sin(a);uTide.value=t;this.labels.tide.y=t;return still?1:Math.cos(a)}}}

// Drawing. Reads a Game (or a guest's Mirror) and shows it. Nothing here changes the rules.
const View=(()=>{
const T=THREE,{N,MID,B,U,E}=Sim;
const COL={bone:0xece2cc,dark:0x26383d,orange:0xf07a35,steel:0x8fa3a3,glow:0xffd48a,teal:0x74e3d2,rock:0x8a7c98,rockD:0x6c5f7d,red:0xc0264c,redD:0x7c1838,eye:0xffe27a,maw:0x3b0f22};
const PC=[0xff8a3d,0x55b4f5,0xf5d04a,0xc49bff],PCS=['#ff8a3d','#55b4f5','#f5d04a','#c49bff'];
let ren,scene,cam,sun,hemi,ground,rockM,seamG,W=1,H=1,ratio=2,low=false;
const focus={x:MID,z:MID+1},V=new T.Vector3(),M=new T.Matrix4(),Q=new T.Quaternion(),P=new T.Vector3(),SC=new T.Vector3(),EU=new T.Euler(),C=new T.Color();
let dist=24,bill=new T.Quaternion(),shake=0,game=null,tm=0;
const TILT=.98;

// ---- models: a few primitives with flat colours, joined into one mesh each ----
function part(g,c,x=0,y=0,z=0,o={}){g=g.index?g.toNonIndexed():g;if(o.s)g.scale(...o.s);if(o.r)g.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(...o.r)));g.translate(x,y,z);g.computeVertexNormals();
  const n=g.attributes.position.count,a=new Float32Array(n*3);C.set(c);for(let i=0;i<n;i++)C.toArray(a,i*3);g.setAttribute('color',new T.BufferAttribute(a,3));return g}
function join(l){const g=new T.BufferGeometry();for(const k of['position','normal','color']){let n=0;for(const p of l)n+=p.attributes[k].array.length;const a=new Float32Array(n);n=0;for(const p of l){a.set(p.attributes[k].array,n);n+=p.attributes[k].array.length}g.setAttribute(k,new T.BufferAttribute(a,3))}return g}
const box=(w,h,d)=>new T.BoxGeometry(w,h,d),cyl=(a,b,h,s=8)=>new T.CylinderGeometry(a,b,h,s),ball=(r,d=0)=>new T.IcosahedronGeometry(r,d),cone=(r,h,s=6)=>new T.ConeGeometry(r,h,s);
const c=COL,MODEL={
  core:()=>[part(cyl(1.45,1.6,.35,8),c.dark,0,.17,0),part(cyl(1.05,1.35,.9,8),c.bone,0,.8,0),part(cyl(.75,1.05,.5,8),c.orange,0,1.5,0),part(cyl(.5,.7,.45,8),c.bone,0,1.97,0),part(ball(.42,1),c.glow,0,2.4,0),part(cyl(.03,.04,1.6,4),c.steel,.6,2.4,-.4),
    ...[0,1,2,3].map(i=>part(box(.5,.7,.8),c.bone,Math.cos(i*1.571+.785)*1.35,.4,Math.sin(i*1.571+.785)*1.35,{r:[0,-i*1.571-.785,0]})),...[0,1,2,3].map(i=>part(box(.1,.25,.45),c.glow,Math.cos(i*1.571)*1.24,.85,Math.sin(i*1.571)*1.24,{r:[0,-i*1.571,.2]}))],
  drill:()=>[part(box(1.8,.22,1.8),c.dark,0,.11,0),...[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>part(cyl(.07,.1,1.5,5),c.bone,a*.45,.85,b*.45,{r:[b*-.3,0,a*.3]})),part(box(.75,.3,.75),c.orange,0,1.55,0),part(cyl(.14,.05,1.3,6),c.steel,0,.8,0),part(cyl(.3,.34,.6,8),c.bone,.62,.5,.6)],
  gen:()=>[part(box(1.8,.2,1.8),c.dark,0,.1,0),part(cyl(.62,.72,1,10),c.bone,0,.7,0),part(cyl(.74,.74,.18,10),c.orange,0,.55,0),part(cyl(.45,.62,.25,10),c.steel,0,1.3,0),part(cyl(.3,.3,.3,8),c.glow,0,1.5,0),part(box(.35,.5,.6),c.bone,.72,.45,0),part(box(.35,.5,.6),c.bone,-.72,.45,0)],
  wall:()=>[part(box(1,.3,1),c.dark,0,.15,0),part(box(.86,.75,.86),c.bone,0,.6,0),part(box(.94,.14,.94),c.steel,0,1,0),part(box(.88,.12,.88),c.orange,0,.5,0)],
  gun:()=>[part(cyl(.46,.5,.25,8),c.dark,0,.12,0),part(cyl(.27,.38,.55,8),c.bone,0,.5,0)],
  mortar:()=>[part(cyl(.95,1,.25,10),c.dark,0,.12,0),part(cyl(.75,.85,.35,10),c.bone,0,.42,0),part(cyl(.78,.78,.08,10),c.orange,0,.55,0)],
  arc:()=>[part(cyl(.42,.5,.25,8),c.dark,0,.12,0),part(cyl(.14,.32,1.3,8),c.bone,0,.9,0),part(new T.TorusGeometry(.3,.06,5,10),c.orange,0,1.05,0,{r:[1.571,0,0]}),part(new T.TorusGeometry(.22,.05,5,10),c.orange,0,1.4,0,{r:[1.571,0,0]}),part(ball(.26,1),c.teal,0,1.75,0)],
  camp:()=>[part(box(1.9,.2,1.9),c.dark,0,.1,0),part(cyl(.8,.8,1.75,10),c.bone,0,.25,0,{r:[0,0,1.571],s:[1,1,1]}),part(cyl(.83,.83,.3,10),c.orange,0,.25,0,{r:[0,0,1.571]}),part(box(.5,.7,.3),c.dark,.0,.5,.72),part(cyl(.03,.03,1.3,4),c.steel,-.8,1,-.6),part(box(.5,.3,.03),c.orange,-.55,1.5,-.6)],
  fix:()=>[part(cyl(.46,.5,.2,6),c.dark,0,.1,0),part(cyl(.3,.4,.5,6),c.bone,0,.45,0),part(box(.6,.16,.16),c.teal,0,1,0),part(box(.16,.6,.16),c.teal,0,1,0),part(box(.16,.16,.6),c.teal,0,1,0)],
  gunT:()=>[part(box(.5,.34,.56),c.bone,0,0,0),part(box(.52,.1,.3),c.orange,0,.18,-.08),part(cyl(.06,.06,.7,6),c.dark,.13,.02,.5,{r:[1.571,0,0]}),part(cyl(.06,.06,.7,6),c.dark,-.13,.02,.5,{r:[1.571,0,0]})],
  mortarT:()=>[part(cyl(.3,.36,1.15,8),c.bone,0,.35,.28,{r:[.7,0,0]}),part(cyl(.34,.34,.16,8),c.orange,0,.72,.6,{r:[.7,0,0]}),part(ball(.4,1),c.dark,0,.05,0)],
  cmdr:()=>[part(box(.34,.4,.26),0xffffff,0,.62,0),part(ball(.17,1),c.bone,0,.98,0),part(box(.2,.08,.1),c.dark,0,.99,.13),part(box(.13,.4,.15),c.dark,.1,.22,0),part(box(.13,.4,.15),c.dark,-.1,.22,0),part(box(.46,.14,.3),0xffffff,0,.82,-.02),part(box(.09,.1,.7),c.dark,.24,.62,.25),part(box(.26,.36,.16),c.steel,0,.66,-.2),part(cyl(.015,.015,.6,4),c.dark,-.1,1.05,-.24)],
  rifle:()=>[part(box(.26,.32,.2),0xffffff,0,.5,0),part(ball(.13,1),c.bone,0,.78,0),part(box(.1,.32,.12),c.dark,.07,.18,0),part(box(.1,.32,.12),c.dark,-.07,.18,0),part(box(.06,.07,.55),c.dark,.17,.52,.2)],
  heavy:()=>[part(box(.46,.42,.34),0xffffff,0,.6,0),part(ball(.15,1),c.bone,0,.92,.04),part(box(.17,.4,.2),c.dark,.13,.2,0),part(box(.17,.4,.2),c.dark,-.13,.2,0),part(cyl(.1,.12,.7,7),c.dark,.3,.6,.25,{r:[1.571,0,0]}),part(box(.2,.2,.36),c.bone,-.32,.72,0)],
  eng:()=>[part(box(.25,.3,.2),0xffffff,0,.48,0),part(ball(.15,1),c.glow,0,.76,0),part(box(.1,.3,.12),c.dark,.07,.17,0),part(box(.1,.3,.12),c.dark,-.07,.17,0),part(box(.24,.3,.16),c.teal,0,.5,-.18),part(box(.05,.05,.35),c.steel,.17,.5,.15)],
  skit:()=>[part(ball(.24),c.red,0,.25,0,{s:[.85,.7,1.35]}),part(cone(.12,.34,5),c.redD,0,.36,-.18,{r:[-.9,0,0]}),part(ball(.05),c.eye,.09,.3,.27),part(ball(.05),c.eye,-.09,.3,.27),...[-1,1].flatMap(s=>[-.16,.02,.2].map(z=>part(box(.34,.05,.05),c.maw,s*.26,.16,z,{r:[0,z*s,s*-.55]})))],
  brute:()=>[part(ball(.5),c.red,0,.62,-.05,{s:[1.1,.9,1.2]}),part(ball(.34),c.redD,0,.98,-.2,{s:[1.2,.7,1.2]}),part(ball(.28),c.maw,0,.5,.5),part(cone(.09,.4,5),c.bone,.2,.62,.68,{r:[.9,0,-.2]}),part(cone(.09,.4,5),c.bone,-.2,.62,.68,{r:[.9,0,.2]}),part(ball(.06),c.eye,.15,.66,.6),part(ball(.06),c.eye,-.15,.66,.6),...[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>part(cyl(.14,.1,.5,5),c.redD,a*.38,.22,b*.36))],
  spit:()=>[part(ball(.27),c.redD,0,.45,0,{s:[1,.9,1.2]}),part(ball(.3,1),0xb7d94c,0,.68,-.24),part(cyl(.05,.12,.45,6),c.red,0,.55,.4,{r:[1.3,0,0]}),part(ball(.05),c.eye,.13,.58,.24),part(ball(.05),c.eye,-.13,.58,.24),...[-1,1].flatMap(s=>[-.2,.15].map(z=>part(box(.09,.5,.09),c.maw,s*.26,.24,z,{r:[0,0,s*.35]})))],
  wing:()=>[part(ball(.2),c.red,0,0,0,{s:[.7,.6,2]}),part(box(.8,.03,.34),0xe0557a,.42,.08,-.04,{r:[0,.35,.25]}),part(box(.8,.03,.34),0xe0557a,-.42,.08,-.04,{r:[0,-.35,-.25]}),part(ball(.05),c.eye,.07,.05,.34),part(ball(.05),c.eye,-.07,.05,.34)],
  boss:()=>[part(ball(1.2,1),c.redD,0,1.6,-.2,{s:[1.05,.85,1.3]}),part(ball(.7),c.red,0,2.3,-.6,{s:[1.2,.8,1.3]}),part(ball(.65),c.maw,0,1.25,1.25),...[[.45,1.5],[-.45,1.5]].map(([x,y])=>part(cone(.17,1.1,5),c.bone,x,y,1.7,{r:[1,0,x>0?-.3:.3]})),...[.25,-.25,.42,-.42].map((x,i)=>part(ball(.1),c.eye,x,1.65+(i>1?.18:0),1.55)),...[-.9,-.2,.5].map(z=>part(cone(.22,.8,5),c.bone,0,2.95,z-.4,{r:[-.5,0,0]})),...[[-1,-1],[1,-1],[1,1],[-1,1],[-1,0],[1,0]].map(([a,b])=>part(cyl(.3,.2,1.3,6),c.redD,a*1.05,.62,b*.95,{r:[0,0,a*.2]}))],
  nest:()=>[part(cyl(.8,1.6,.7,9),c.maw,0,.35,0),part(ball(.8,1),c.redD,0,.95,0,{s:[1,1.1,1]}),part(cyl(.25,.4,.4,7),c.eye,0,1.75,0),...[0,1,2,3,4].map(i=>part(cone(.2,1.3,5),c.red,Math.cos(i*1.257)*1.2,.7,Math.sin(i*1.257)*1.2,{r:[Math.sin(i*1.257)*.35,0,-Math.cos(i*1.257)*.35]})),...[0,1,2].map(i=>part(ball(.25,1),0xb7d94c,Math.cos(i*2.1+.6)*1.05,.45,Math.sin(i*2.1+.6)*1.05))],
  pod:()=>[part(cyl(.42,.55,.9,8),c.bone,0,.5,0),part(cone(.42,.45,8),c.orange,0,1.15,0),part(cyl(.57,.57,.14,8),c.teal,0,.45,0)],
  pip:()=>[part(box(.16,.16,.16),c.glow,0,0,0,{r:[.785,0,.785]})],
  oreA:()=>[...[[0,0,.42],[.55,.3,.3],[-.5,.45,.33],[.3,-.55,.3],[-.45,-.45,.26]].map(([x,z,r])=>part(ball(r),0xe59a4e,x,r*.45,z,{s:[1.1,.7,1]})),part(ball(.18),0xffd59a,.12,.4,.1)],
  oreC:()=>[[0,0,1.1],[.5,.3,.7],[-.5,.4,.8],[.35,-.5,.65],[-.45,-.45,.6]].map(([x,z,h],i)=>part(cone(.17,h,5),i%2?0x4cc9b8:c.teal,x,h/2,z,{r:[z*.4,0,-x*.4]})),
  fern:()=>[0,1,2,3,4].map(i=>part(cone(.07,.6,3),i%2?0x3d8c74:0x57a27f,Math.cos(i*1.257)*.16,.24,Math.sin(i*1.257)*.16,{r:[Math.sin(i*1.257)*.7,0,-Math.cos(i*1.257)*.7]})),
  stone:()=>[part(ball(.62),c.rock,0,.3,0,{s:[1,1,1]}),part(ball(.4),c.rockD,.3,.2,.28)],
};
const inst={};
function mesh(k,max,o={}){const m=new T.InstancedMesh(o.geo||join(MODEL[k]()),o.mat||mats.lit,max);m.frustumCulled=false;m.count=0;m.castShadow=!o.flat;m.receiveShadow=!o.flat&&!!o.rec;if(o.order)m.renderOrder=o.order;m.setColorAt(0,C.set(0xffffff));scene.add(m);return inst[k]=m}
const put=(k,x,y,z,ry=0,sx=1,sy=sx,sz=sx,col=0xffffff,rx=0,rz=0)=>{const m=inst[k];if(m.count>=m.instanceMatrix.count)return;EU.set(rx,ry,rz);Q.setFromEuler(EU);M.compose(P.set(x,y,z),Q,SC.set(sx,sy,sz));m.setMatrixAt(m.count,M);m.setColorAt(m.count,C.set(col));m.count++};
const putB=(k,x,y,z,sx,sy,col)=>{const m=inst[k];if(m.count>=m.instanceMatrix.count)return;M.compose(P.set(x,y,z),bill,SC.set(sx,sy,1));m.setMatrixAt(m.count,M);m.setColorAt(m.count,C.set(col));m.count++};
let mats;
function radial(stops){const v=document.createElement('canvas');v.width=v.height=128;const g=v.getContext('2d'),r=g.createRadialGradient(64,64,0,64,64,64);for(const[a,b]of stops)r.addColorStop(a,b);g.fillStyle=r;g.fillRect(0,0,128,128);const t=new T.CanvasTexture(v);t.colorSpace=T.SRGBColorSpace;return t}
function init(canvas){
  ren=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});ren.shadowMap.enabled=true;ren.shadowMap.type=T.PCFShadowMap;ren.toneMapping=T.ACESFilmicToneMapping;
  scene=new T.Scene();cam=new T.PerspectiveCamera(38,1,1,160);scene.fog=new T.Fog(0,40,90);
  hemi=new T.HemisphereLight(0xffffff,0x334455,1);sun=new T.DirectionalLight(0xffffff,2);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);const sc=sun.shadow.camera;sc.left=sc.bottom=-20;sc.right=sc.top=20;sc.near=1;sc.far=70;sun.shadow.bias=-.002;scene.add(hemi,sun,sun.target);
  const add=(tex,op=1)=>new T.MeshBasicMaterial({map:tex,transparent:true,opacity:op,blending:T.AdditiveBlending,depthWrite:false,fog:false});
  mats={lit:new T.MeshLambertMaterial({vertexColors:true}),glow:add(radial([[0,'#fff'],[.35,'#777'],[1,'#000']])),flat:new T.MeshBasicMaterial({fog:false,toneMapped:false}),over:new T.MeshBasicMaterial({fog:false,toneMapped:false,depthTest:false,transparent:true}),soft:new T.MeshBasicMaterial({fog:false,toneMapped:false,transparent:true,opacity:.42,depthWrite:false})};
  const big={wall:500,skit:220,brute:120,spit:150,wing:150,boss:6,nest:6,gun:120,gunT:120,rifle:40,heavy:40,eng:40,cmdr:5,core:1,pod:8,pip:500};
  for(const k of Object.keys(MODEL))if(!['oreA','oreC','fern','stone'].includes(k))mesh(k,big[k]||60,{rec:!!B[k]});
  const flat=new T.PlaneGeometry(1,1);flat.rotateX(-Math.PI/2);const ring=new T.RingGeometry(.86,1,28);ring.rotateX(-Math.PI/2);
  mesh('pool',260,{geo:flat,mat:mats.glow,flat:1,order:1});mesh('ring',260,{geo:ring,mat:mats.flat,flat:1});mesh('tile',90,{geo:flat.clone(),mat:mats.soft,flat:1,order:2});
  const thin=new T.RingGeometry(.985,1,64);thin.rotateX(-Math.PI/2);mesh('range',4,{geo:thin,mat:mats.flat,flat:1});
  mesh('bar',700,{geo:new T.PlaneGeometry(1,1),mat:mats.over,flat:1,order:5});
  mesh('beam',240,{geo:box(1,1,1),mat:mats.flat,flat:1});mesh('bit',420,{geo:ball(1),mat:mats.flat,flat:1});mesh('puff',200,{geo:new T.PlaneGeometry(1,1),mat:mats.glow,flat:1,order:4});
}
// ---- the ground of one planet ----
function land(g){
  for(const o of[ground,rockM,...(seamG||[])])if(o){scene.remove(o);o.geometry.dispose()}
  const r=Sim.rng(g.seed^77),R=30,S=N+R*2,geo=new T.PlaneGeometry(S,S,S,S);geo.rotateX(-Math.PI/2);geo.translate(MID,0,MID);
  const waves=[...Array(7)].map((_,i)=>[(.05+i*.045)*(r()<.5?-1:1),(.05+i*.05)*(r()<.5?-1:1),r()*6.28]),noise=(x,z)=>{let v=0;waves.forEach(([a,b,c],i)=>v+=Math.sin(x*a+z*b+c+Math.sin(z*a*1.7+c)*1.3)/(1+i*.35));return v/3.4};
  const p=geo.attributes.position,col=new Float32Array(p.count*3),A=new T.Color(0x3f7f78),D=new T.Color(0x2f6168),O=new T.Color(0xa58f63),K=new T.Color(0x5e5570);
  for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),n=noise(x,z),out=Math.max(0,-x,-z,x-N,z-N);
    C.copy(A).lerp(D,Math.max(0,Math.min(1,.5-n)));if(n>.28)C.lerp(O,Math.min(.8,(n-.28)*3));const near=1-Math.min(1,Math.hypot(x-MID,z-MID)/6);if(near>0)C.lerp(O,Math.min(.75,near*1.4));if(out>0)C.lerp(K,Math.min(1,out/7));const j=.95+r()*.1;C.multiplyScalar(j);C.toArray(col,i*3);
    p.setY(i,out>0?Math.pow(out,.8)*(1.05+n*.9+r()*.35):0)}
  geo.setAttribute('color',new T.BufferAttribute(col,3));geo.computeVertexNormals();ground=new T.Mesh(geo,mats.lit);ground.receiveShadow=true;scene.add(ground);
  const stone=join(MODEL.stone()),spots=[];for(let i=0;i<N*N;i++)if(g.rock[i])spots.push([i%N+.5,(i/N|0)+.5]);
  rockM=new T.InstancedMesh(stone,mats.lit,spots.length);spots.forEach(([x,z],i)=>{const inner=[1,-1,N,-N].filter(d=>g.rock[(z|0)*N+(x|0)+d]).length,s=.85+r()*.3;Q.setFromEuler(EU.set(0,r()*6.3,0));M.compose(P.set(x+(r()-.5)*.15,0,z+(r()-.5)*.15),Q,SC.set(s,s*(.7+inner*.38+r()*.3),s));rockM.setMatrixAt(i,M);rockM.setColorAt(i,C.setScalar(.9+r()*.2))});rockM.castShadow=rockM.receiveShadow=true;rockM.frustumCulled=false;scene.add(rockM);
  seamG=['a','c'].map(k=>{const l=g.seams.filter(s=>s.k===k),m=new T.InstancedMesh(join(MODEL[k==='a'?'oreA':'oreC']()),mats.lit,l.length);l.forEach((s,i)=>{M.compose(P.set(s.x+1,0,s.z+1),Q.setFromEuler(EU.set(0,r()*6,0)),SC.set(1.1,1.1,1.1));m.setMatrixAt(i,M)});m.castShadow=true;m.frustumCulled=false;scene.add(m);return m});
  const f=new T.InstancedMesh(join(MODEL.fern()),mats.lit,300);let n=0;for(let i=0;i<900&&n<300;i++){const x=r()*N,z=r()*N;if(noise(x,z)>.1||g.rock[(z|0)*N+(x|0)]||Math.hypot(x-MID,z-MID)<6||g.seams.some(s=>Math.hypot(s.x+1-x,s.z+1-z)<1.8))continue;const s=.7+r()*.9;M.compose(P.set(x,0,z),Q.setFromEuler(EU.set(0,r()*6,0)),SC.set(s,s,s));f.setMatrixAt(n++,M)}f.count=n;f.frustumCulled=false;scene.add(f);seamG.push(f);
}
// ---- light over a night: dusk, dark, dawn. Colours are sky, sun, fill, ground bounce ----
const SKY=[[0,0xd98a6a,0xffb27a,0xb9a6c4,0x4a4a5c,2.6,1.35],[.1,0x6d5a86,0xe08a8a,0x8f8fc0,0x3d4a62,2,1.5],[.2,0x2a4468,0xc2d2ff,0x86a6d4,0x34485c,1.9,1.6],[.8,0x26405f,0xc2d2ff,0x86a6d4,0x34485c,1.9,1.6],[.93,0x7a5f86,0xffa98a,0x9f94bd,0x3b4358,2.05,1.45],[1,0xf0b080,0xffd29a,0xc9c0c8,0x55564e,2.8,1.4]],DAY=[0,0xb9d3c4,0xfff0d0,0xcfe4e4,0x6a6a58,2.7,1.5];
const lit={a:DAY.map((v,i)=>i&&i<5?new T.Color(v):v)};
function light(g,dt){let L;if(g.phase==='calm')L=DAY.map((v,i)=>i&&i<5?C.clone().set(v):v);else{const f=Math.min(1,g.t/Sim.NIGHT);let i=0;while(i<SKY.length-2&&SKY[i+1][0]<f)i++;const a=SKY[i],b=SKY[i+1],k=(f-a[0])/(b[0]-a[0]);L=a.map((v,j)=>j&&j<5?new T.Color(v).lerp(new T.Color(b[j]),k):v+(b[j]-v)*k)}
  const k=Math.min(1,dt*1.5);for(let i=1;i<7;i++)i<5?lit.a[i].lerp(L[i],k):lit.a[i]+=(L[i]-lit.a[i])*k;
  scene.fog.color.copy(lit.a[1]);ren.setClearColor(lit.a[1]);sun.color.copy(lit.a[2]);hemi.color.copy(lit.a[3]);hemi.groundColor.copy(lit.a[4]);sun.intensity=lit.a[5];hemi.intensity=lit.a[6]*1.5;
  dark=Math.max(0,Math.min(1,1-(lit.a[5]-1.9)/.75))}
let dark=0;

// ---- effects ----
const fx=[];const add=o=>{if(fx.length<380)fx.push({t:0,...o})};
const seen=new Map(),aim=new Map();
function smooth(e,dt,sp){let v=seen.get(e.id);if(!v){v={x:e.x,z:e.z,h:Math.random()*6.28,n:0,kick:0};seen.set(e.id,v)}v.f=frame;const k=1-Math.exp(-dt*sp),dx=e.x-v.x,dz=e.z-v.z,d=Math.hypot(dx,dz);if(d>4){v.x=e.x;v.z=e.z}else{v.x+=dx*k;v.z+=dz*k}
  v.mv=d>.03;if(v.mv){const a=Math.atan2(dx,dz);v.h+=Math.atan2(Math.sin(a-v.h),Math.cos(a-v.h))*Math.min(1,dt*9);v.n+=dt}v.kick=Math.max(0,v.kick-dt*6);return v}
let frame=0;
function burst(x,y,z,n,col,sp,life,size){for(let i=0;i<n;i++){const a=Math.random()*6.28,s=sp*(.4+Math.random());add({k:'bit',x,y,z,vx:Math.cos(a)*s,vz:Math.sin(a)*s,vy:sp*(.5+Math.random()),col,life:life*(.6+Math.random()*.7),size:size*(.6+Math.random()*.7)})}}
function event(e){const[k,a,b,d,f,id]=e;
  if(k==='s'||k==='q'||k==='h'){const h=k==='s'?.75:.6;add({k:'beam',x:a,z:b,X:d,Z:f,y:h,Y:.45,col:k==='q'?0xc6ef4f:k==='h'?0x74e3d2:0xffe6a0,life:k==='h'?.4:k==='q'?.22:.09,w:k==='q'?.11:.045});if(k==='s'){const v=seen.get(id);if(v){v.h=Math.atan2(d-a,f-b);v.kick=1}else aim.set(id,{h:Math.atan2(d-a,f-b),kick:1});add({k:'puff',x:a+(d-a)*.08,y:.8,z:b+(f-b)*.08,col:0xffb45e,life:.08,size:1.1})}}
  else if(k==='a'){for(let i=0,x=a,y=1.6,z=b;i<4;i++){const q=(i+1)/4,X=a+(d-a)*q+(i<3?(Math.random()-.5)*.7:0),Z=b+(f-b)*q+(i<3?(Math.random()-.5)*.7:0),Y=1.6-q+(i<3?Math.random()*.4:0);add({k:'beam',x,y,z,X,Y,Z,col:0xaef7ff,life:.16,w:.07});x=X;y=Y;z=Z}add({k:'puff',x:d,y:.5,z:f,col:0x7fe8ff,life:.2,size:1.8})}
  else if(k==='m'){aim.set(id,{h:Math.atan2(d-a,f-b),kick:1});add({k:'shell',x:a,z:b,X:d,Z:f,life:1.1});add({k:'puff',x:a,y:1.3,z:b,col:0xffb45e,life:.2,size:2.4})}
  else if(k==='x'){add({k:'puff',x:a,y:.6,z:b,col:0xff9a4a,life:d>3?.7:.35,size:d*3.4});add({k:'wave',x:a,z:b,col:0xffc890,life:d>3?.6:.3,size:d*1.15});if(d>1){burst(a,.3,b,d>3?26:7,0xffa050,d>3?5:3,.6,.1);shake=Math.max(shake,d>3?.6:.06)}}
  else if(k==='k'){const q=[1,2.4,1.2,1.2,7,4][d]||1;burst(a,.4,b,Math.min(26,4+q*4),0xd23a63,1.6+q*.4,.5,.08+q*.012);if(q>3){shake=.7;add({k:'puff',x:a,y:1,z:b,col:0xff5a7a,life:.8,size:9})}}
  else if(k==='b'){burst(a,.5,b,8+d*7,0xcfc3a8,3,.8,.13);burst(a,.4,b,5+d*3,0xff8a3d,2.5,.6,.1);add({k:'puff',x:a,y:.7,z:b,col:0xff9a4a,life:.5,size:2+d*2.4});shake=Math.max(shake,d*.16)}
  else if(k==='p')add({k:'wave',x:a,z:b,col:0xece2cc,life:.4,size:d*.9});
  else if(k==='d')burst(a,.5,b,9,0xece2cc,2.2,.6,.09);
  else if(k==='y')burst(a,.5,b,2,0xffd9a0,1.6,.25,.05);
  else if(k==='c')burst(a,.6,b,22,0x74e3d2,3,.8,.1);
  else if(k==='o'){add({k:'mark',x:a,z:b,col:0xff5a3d,life:1.6,size:3.4})}
  else if(k==='g'){add({k:'mark',x:a,z:b,col:PC[d]||PC[0],life:3,size:1.6,loop:1})}
  else if(k==='go')add({k:'wave',x:a,z:b,col:PC[d]||0xffffff,life:.45,size:.8,inw:1})}
function beam(f){const dx=f.X-f.x,dy=f.Y-f.y,dz=f.Z-f.z,L=Math.hypot(dx,dy,dz)||.01,m=inst.beam;if(m.count>=240)return;V.set(dx/L,dy/L,dz/L);Q.setFromUnitVectors(P.set(0,0,1),V);M.compose(P.set(f.x+dx/2,f.y+dy/2,f.z+dz/2),Q,SC.set(f.w,f.w,L));m.setMatrixAt(m.count,M);m.setColorAt(m.count,C.set(f.col));m.count++}
function effects(dt){for(let i=fx.length-1;i>=0;i--){const f=fx[i];f.t+=dt;const k=f.t/f.life;if(k>=1){fx[i]=fx[fx.length-1];fx.pop();continue}const o=1-k;
    if(f.k==='beam')beam({...f,w:f.w*(.4+o*.6)});
    else if(f.k==='bit'){f.vy-=11*dt;f.x+=f.vx*dt;f.z+=f.vz*dt;f.y=Math.max(.05,f.y+f.vy*dt);put('bit',f.x,f.y,f.z,0,f.size*o,f.size*o,f.size*o,f.col)}
    else if(f.k==='puff')putB('puff',f.x,f.y,f.z,f.size*(.6+k*.6),f.size*(.6+k*.6),C.set(f.col).multiplyScalar(o*1.6).getHex());
    else if(f.k==='wave')put('ring',f.x,.07,f.z,0,Math.max(.05,f.size*(f.inw?o:k)),1,Math.max(.05,f.size*(f.inw?o:k)),f.col);
    else if(f.k==='mark'){const q=f.loop?(f.t*1.4)%1:o;put('ring',f.x,.08,f.z,0,f.size*Math.max(.1,q),1,f.size*Math.max(.1,q),f.col);put('ring',f.x,.08,f.z,0,f.size,1,f.size,f.col)}
    else if(f.k==='shell'){const y=.9+Math.sin(k*3.14)*(2.5+Math.hypot(f.X-f.x,f.Z-f.z)*.28);put('bit',f.x+(f.X-f.x)*k,y,f.z+(f.Z-f.z)*k,0,.16,.16,.16,0xffd48a)}}}

// ---- one frame ----
const bar=(x,y,z,w,f,col)=>{const h=.13*Math.max(1,dist/26);putB('bar',x,y,z,w+.08,h+.07,0x14262a);V.set(1,0,0).applyQuaternion(bill);const s=-(1-f)*w/2;putB('bar',x+V.x*s,y,z+V.z*s,Math.max(.01,w*f),h,col)};
function draw(g,dt,ui){
  if(g!==game){if(!game||g.seed!==game.seed)land(g);game=g;seen.clear();aim.clear()}
  tm+=dt;frame++;light(g,dt);for(const k in inst)inst[k].count=0;
  shake=Math.max(0,shake-dt*1.6);const sx=(Math.random()-.5)*shake*.5,sz=(Math.random()-.5)*shake*.5;
  cam.position.set(focus.x+sx,Math.sin(TILT)*dist,focus.z+Math.cos(TILT)*dist+sz);cam.lookAt(focus.x+sx,0,focus.z+sz);cam.updateMatrixWorld();bill.copy(cam.quaternion);
  scene.fog.near=dist*1.25;scene.fog.far=dist*1.25+46;sun.position.set(focus.x-11,24,focus.z-9);sun.target.position.set(focus.x,0,focus.z);
  const pool=(x,z,s,col,k)=>{k*=.25+dark*.75;put('pool',x,.045,z,0,s,1,s,C.set(col).multiplyScalar(k).getHex())};
  for(const b of g.b){const d=B[b.k],s=d.s/2,x=b.x+s,z=b.z+s,mx=g.maxHp(b),f=Math.min(1,b.hp/mx),grow=b.ct>0?Math.max(.25,1-b.ct/d.bt*.75):1,tint=b.ct>0?0x9fc4c0:f<.35?0xb08a80:0xffffff,ly=grow*(1+(b.l-1)*.13);
    put(b.k,x,0,z,0,1,ly,1,tint);
    if(b.k==='gun'||b.k==='mortar'){let a=aim.get(b.id);if(!a)aim.set(b.id,a={h:Math.atan2(x-MID,z-MID),kick:0,v:0});if(a.v===undefined)a.v=a.h;a.kick=Math.max(0,a.kick-dt*7);a.v+=Math.atan2(Math.sin(a.h-a.v),Math.cos(a.h-a.v))*Math.min(1,dt*16);const q=a.kick*.12;put(b.k+'T',x-Math.sin(a.v)*q,(b.k==='gun'?.92:.62)*ly,z-Math.cos(a.v)*q,a.v,(1+(b.l-1)*.14)*(b.ct>0?grow:1),undefined,undefined,tint)}
    for(let i=1;i<b.l;i++)put('pip',x-.13*(b.l-2)+(i-1)*.26,(b.k==='wall'?1.2:.35)*1,z+s-.05,tm*1.5,1);
    if(b.ct<=0){if(b.k==='core')pool(x,z,15,0xffb668,.75+Math.sin(tm*2)*.05);else if(b.k==='gen')pool(x,z,6.5,0xffb668,.55);else if(b.k==='arc'||b.k==='fix')pool(x,z,4.6,0x5fd8cc,.5);else if(b.k==='gun'||b.k==='camp'||b.k==='mortar')pool(x,z,4.4,0xffb668,.32);else if(b.k==='drill')pool(x,z,4.4,0xffa04a,.3)}
    if(b.ct<=0&&dark>.05){const q=dark*(.8+Math.sin(tm*2.4+b.id)*.12),hot=(y,s,col)=>putB('puff',x,y*ly,z,s,s,C.set(col).multiplyScalar(q).getHex());if(b.k==='core')hot(2.4,2.6,0xffc46a);else if(b.k==='gen')hot(1.5,1.7,0xffc46a);else if(b.k==='arc')hot(1.75,1.5,0x74e3d2);else if(b.k==='fix')hot(1,1.3,0x74e3d2)}
    if(b.ct>0)bar(x,1.6,z,d.s*.8,1-b.ct/d.bt,0x74e3d2);else if(f<.985||ui.sel===b.id)bar(x,b.k==='core'?3.1:b.k==='wall'?1.45:2.1,z,d.s*.8,Math.max(0,f),f>.6?0x9bd36a:f>.3?0xf5c04a:0xf2506a);
    if(b.q.length&&b.ct<=0)bar(x,1.75,z,1.3,Math.min(1,b.qt/U[b.q[0]].t),0x55b4f5)}
  for(const u of g.u){const v=smooth(u,dt,11),hop=v.mv?Math.abs(Math.sin(v.n*11))*.09:0,s=u.k==='cmdr'?1.35:1.2;put(u.k,v.x,hop,v.z,v.h,s,s,s,PC[u.o]||PC[0],-v.kick*.12);
    if(ui.units.has(u.id))put('ring',v.x,.06,v.z,0,.52,1,.52,0xffffff);else if(u.k==='cmdr')put('ring',v.x,.05,v.z,0,.5,1,.5,PC[u.o]);
    if(u.k==='cmdr')pool(v.x,v.z,5,PC[u.o],.4);const m=g.uMax(u),f=u.hp/m;if(f<.98||ui.units.has(u.id))bar(v.x,1.65,v.z,.8,Math.max(0,Math.min(1,f)),f>.4?0x9bd36a:0xf2506a)}
  for(const e of g.e){const v=smooth(e,dt,11),d=E[e.k],w=tm*(e.k==='boss'?4:e.k==='brute'?7:15)+e.id;
    if(e.k==='wing')put('wing',v.x,2.1+Math.sin(tm*4+e.id)*.2,v.z,v.h,1.15,1.15*(1+Math.sin(w)*.5),1.15,0xffffff,0,Math.sin(tm*3+e.id)*.25);
    else if(e.k==='nest'){const q=1+Math.sin(tm*2+e.id)*.04;put('nest',v.x,0,v.z,0,q,2-q,q);pool(v.x,v.z,9,0xe0325e,.7)}
    else{put(e.k,v.x,v.mv?Math.abs(Math.sin(w))*.07:0,v.z,v.h,1.12,1.12,1.12,0xffffff,0,v.mv?Math.sin(w)*.07:0)}
    if(dark>.3&&e.k!=='nest'&&(e.id&1||d.rad>.5))pool(v.x,v.z,d.rad*5+1,0xe0325e,.42);
    const f=e.hp/e.m;if(f<.97)bar(v.x,e.k==='boss'?3.7:e.k==='wing'?2.7:e.k==='nest'?2.4:1.35,v.z,Math.max(.7,d.rad*1.8),Math.max(0,f),0xf2506a)}
  for(const p of g.pods){put('pod',p.x,0,p.z,.3,1.15);pool(p.x,p.z,8,0x5fd8cc,.9);const s=2;put('ring',p.x,.06,p.z,0,s,1,s,0x74e3d2);if(p.got>0)bar(p.x,1.9,p.z,1.6,p.got,0x74e3d2);beam({x:p.x,y:1.2,z:p.z,X:p.x,Y:9,Z:p.z,w:.06,col:0x74e3d2})}
  const b=ui.sel&&g.byId.get(ui.sel);if(b){const d=B[b.k],s=d.s/2;put('ring',b.x+s,.07,b.z+s,0,s*1.35,1,s*1.35,0xffffff);if(d.r)put('range',b.x+s,.08,b.z+s,0,d.r+(d.dmg?(b.l-1)*.7:0),1,d.r+(d.dmg?(b.l-1)*.7:0),0xece2cc)}
  if(ui.build)for(const s of g.seams)if(ui.build==='drill'&&!g.occ[s.z*N+s.x]){const q=1.35+Math.sin(tm*5)*.12;put('ring',s.x+1,.07,s.z+1,0,q,1,q,s.k==='a'?0xffb45e:0x74e3d2)}
  for(const s of ui.ghost||[]){const x=s.x+s.s/2,z=s.z+s.s/2;put('tile',x,.09,z,0,s.s*.96,1,s.s*.96,s.ok?0x8ff0a8:0xff4a5e);if(ui.ghost.length<3){put(ui.build,x,0,z,0,1,1,1,s.ok?0xbfeccb:0xff9a9a);const d=B[ui.build];if(d.r)put('range',x,.1,z,0,d.r,1,d.r,s.ok?0xece2cc:0xff8a8a)}}
  if(ui.aim)put('ring',ui.aim.x,.1,ui.aim.z,0,3.4,1,3.4,0xff5a3d);
  effects(dt);
  for(const k in inst){const m=inst[k];m.visible=m.count>0;if(m.count){m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true}}
  if(frame%240===0)for(const[k,v]of seen)if(v.f<frame-5)seen.delete(k);
  ren.render(scene,cam)}
function size(w,h){W=w;H=h;ren.setPixelRatio(Math.min(ratio,devicePixelRatio||1));ren.setSize(w,h,false);cam.aspect=w/h;cam.fov=w<h?46:36;cam.updateProjectionMatrix()}
function ground2(px,py){V.set(px/W*2-1,1-py/H*2,.5).unproject(cam).sub(cam.position);const k=-cam.position.y/Math.min(-.01,V.y);return{x:cam.position.x+V.x*k,z:cam.position.z+V.z*k}}
function screen(x,y,z){V.set(x,y,z).project(cam);return{x:(V.x+1)/2*W,y:(1-V.y)/2*H,z:V.z}}
const clampF=()=>{focus.x=Math.max(3,Math.min(N-3,focus.x));focus.z=Math.max(3,Math.min(N-1,focus.z))};
// small pictures of the buildings and troops for the buttons, made from the same models
function icons(list,px=144){
  const r=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});r.setSize(px,px);const s=new T.Scene(),k=new T.PerspectiveCamera(26,1,.1,40),out={};
  s.add(new T.HemisphereLight(0xffffff,0x55707a,2.4));const l=new T.DirectionalLight(0xfff0d8,2.6);l.position.set(-3,5,4);s.add(l);
  for(const n of list){const g=new T.Group();g.add(new T.Mesh(join(MODEL[n]()),mats.lit));if(n==='gun'||n==='mortar'){const t=new T.Mesh(join(MODEL[n+'T']()),mats.lit);t.position.y=n==='gun'?.92:.62;t.rotation.y=.5;g.add(t)}
    const b=new T.Box3().setFromObject(g),c=b.getCenter(new T.Vector3()),q=b.getSize(new T.Vector3()).length();s.add(g);k.position.set(c.x+q*1.1,c.y+q*1.05,c.z+q*1.6);k.lookAt(c);r.render(s,k);out[n]=r.domElement.toDataURL();s.remove(g)}
  r.dispose();r.forceContextLoss();return out}
return{init,icons,draw,event,size,ground:ground2,screen,focus,PCS,pos:id=>seen.get(id),
  pan(dx,dz){focus.x+=dx;focus.z+=dz;clampF();cam.position.set(focus.x,Math.sin(TILT)*dist,focus.z+Math.cos(TILT)*dist);cam.lookAt(focus.x,0,focus.z);cam.updateMatrixWorld()},
  go(x,z){focus.x=x;focus.z=z;clampF()},zoom(k){dist=Math.max(11,Math.min(44,dist*k))},get dist(){return dist},set dist(v){dist=v},
  // drop detail one step at a time when a phone cannot keep up
  lower(){if(ratio>1.5)ratio=1.5;else if(!low){low=true;sun.castShadow=false}else if(ratio>1)ratio=1;else return false;size(W,H);return true}};
})();

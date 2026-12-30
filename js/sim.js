// The rules of the game, with no drawing in it. The host's phone runs this; guests receive snapshots of it.
// Everything is measured in tiles. Runs in the browser and in Node (see test/).
const Sim=(()=>{
const N=56,MID=28,NIGHT=1800,WAVES=14,FIRST=110,GAP=118;
const waveAt=i=>FIRST+(i-1)*GAP;// waves are numbered from 1

// s: footprint, a: alloy, c: crystal, pw: power made (+) or used (-), bt: seconds to build at night
const B={
  core:{n:'Core',s:3,hp:1800,pw:12,r:6,dmg:9,cd:.5,air:1,stock:12,make:.25,d:'Lose this and the night is lost.'},
  drill:{n:'Drill',s:2,hp:260,a:60,c:0,pw:-1,bt:4,d:'Mines alloy or crystal. Must sit on a seam.'},
  gen:{n:'Generator',s:2,hp:260,a:80,c:0,pw:12,bt:5,d:'Makes 12 power for turrets and drills.'},
  wall:{n:'Wall',s:1,hp:340,a:6,c:0,pw:0,bt:1.5,d:'Drag to draw a line. Your own troops can climb it.'},
  gun:{n:'Gun turret',s:1,hp:320,a:70,c:0,pw:-2,bt:4,r:7,dmg:9,cd:.5,air:1,ammo:70,d:'Quick and steady. Hits air and ground.'},
  mortar:{n:'Mortar',s:2,hp:300,a:130,c:30,pw:-4,bt:7,r:12,min:3,dmg:48,cd:2.8,aoe:1.9,ammo:9,d:'Long range blast that also hurts your own troops. Cannot hit flyers.'},
  arc:{n:'Arc tower',s:1,hp:340,a:110,c:60,pw:-6,bt:7,r:5.5,dmg:24,cd:1.1,chain:4,air:1,d:'Lightning that jumps between targets. Needs power, not ammo.'},
  camp:{n:'Barracks',s:2,hp:520,a:120,c:0,pw:0,bt:7,d:'Trains troops. Each one houses six.'},
  fix:{n:'Repair bay',s:1,hp:280,a:90,c:20,pw:-3,bt:5,r:6,d:'Mends everything nearby and puts out fires.'},
  depot:{n:'Ammo depot',s:2,hp:300,a:90,c:0,pw:0,bt:5,stock:40,make:.8,d:'Packs alloy into ammo. Its trucks keep turrets loaded. Blows up if lost.'},
  gate:{n:'Gate',s:1,hp:260,a:12,c:0,pw:0,bt:2,d:'Lets supply trucks through a wall. Can replace a wall piece.'},
};
const U={
  cmdr:{n:'Commander',hp:380,sp:2.9,r:5.5,dmg:17,cd:.45,air:1},
  rifle:{n:'Rifle',hp:100,sp:2.4,r:4.6,dmg:8,cd:.5,air:1,a:40,c:0,t:6,d:'Cheap, hits air and ground'},
  heavy:{n:'Heavy',hp:300,sp:1.8,r:4,dmg:30,cd:1.2,aoe:1,a:90,c:15,t:11,d:'Tough, with a blast gun'},
  eng:{n:'Engineer',hp:80,sp:2.4,r:1.6,dmg:0,cd:1,mend:18,a:50,c:0,t:7,d:'Mends damage and fights fires'},
  truck:{n:'Supply truck',hp:170,sp:3.2,r:0,dmg:0,cd:1},
};
const E={
  skit:{n:'Skitter',hp:30,sp:2.2,r:.7,dmg:6,cd:.8,cost:1,rad:.3},
  brute:{n:'Brute',hp:260,sp:1.05,r:.9,dmg:32,cd:1.4,cost:6,rad:.6},
  spit:{n:'Spitter',hp:75,sp:1.4,r:5,dmg:12,cd:2,cost:3,rad:.4},
  wing:{n:'Shrike',hp:60,sp:2.5,r:.8,dmg:9,cd:1,cost:3,rad:.4,fly:1},
  boss:{n:'Behemoth',hp:4200,sp:.62,r:1.8,dmg:130,cd:2,cost:0,rad:1.4},
  nest:{n:'Nest',hp:700,sp:0,r:0,dmg:0,cd:14,cost:0,rad:1.2},
};
const TECH={
  guns:{n:'Ordnance',d:'Turrets hit 12% harder'},
  hull:{n:'Plating',d:'Buildings 12% tougher'},
  mine:{n:'Drilling',d:'Drills dig 12% faster'},
  troop:{n:'Drill sergeant',d:'Troops 12% stronger and tougher'},
  hero:{n:'Command suit',d:'Commanders 20% stronger, strikes sooner'},
};
const techCost=l=>40+l*45,TMAX=5;
const EK=Object.keys(E),UK=Object.keys(U),BK=Object.keys(B);
const rng=a=>()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const RANK=[['Private',0],['Corporal',10],['Sergeant',30],['Lieutenant',70],['Captain',140]],rankOf=xp=>{let i=0;while(i<4&&xp>=RANK[i+1][1])i++;return i};
const TRAIT={tough:{n:'Tough',d:'20% more health'},sharp:{n:'Sharp',d:'15% more damage'},quick:{n:'Quick',d:'Moves 15% faster'},steady:{n:'Steady',d:'Shoots 15% further'},lucky:{n:'Lucky',d:'Walks away from one killing blow each night'}},TK=Object.keys(TRAIT);
const GIVEN='Ines Tomas Amara Joss Mei Rafi Greta Kofi Lena Omar Suri Dag Noor Pavel Tess Idris Yuki Bram Zola Mateo Anya Cole Farah Nils Rosa Teo Vera Hugo Lin Sam'.split(' '),FAMILY='Okafor Lindqvist Varga Mensah Torres Haas Novak Ibarra Sato Reyes Dunn Kaur Petrov Adeyemi Moreau Falk Bishop Chen Quill Osei Marsh Duarte Holt Nakata Brandt Silva Roux Idowu Keane Vance'.split(' ');
const pickOf=l=>l[Math.random()*l.length|0],soft=k=>k==='wall'||k==='gate',burns=k=>!soft(k)&&k!=='core';
const lvMul=l=>[0,1,1.6,2.4][l],upCost=b=>({a:Math.round((B[b.k].a||0)*(b.l===1?1.1:2)),c:Math.round((B[b.k].c||0)*(b.l===1?1:1.8)+(b.l===2&&b.k!=='wall'?25:0))});
const D8=[[1,0,1],[-1,0,1],[0,1,1],[0,-1,1],[1,1,1.414],[1,-1,1.414],[-1,1,1.414],[-1,-1,1.414]];

// ---- terrain: always the same for the same seed, so it is never sent or saved ----
function terrain(seed){
  const r=rng(seed),rock=new Uint8Array(N*N),seams=[];
  for(let i=0;i<34;i++){
    const x=r()*N,z=r()*N,rad=1+r()*1.9;if(Math.hypot(x-MID,z-MID)<11)continue;
    for(let a=0;a<N;a++)for(let b=0;b<N;b++)if(Math.hypot(a+.5-x,(b+.5-z)*(.7+r()*.1))<rad)rock[b*N+a]=1;
  }
  const lay=(k,n,lo,hi,off)=>{for(let i=0;i<n;i++)for(let t=0;t<60;t++){
    const a=off+(i+r()*.6)/n*6.283,d=lo+r()*(hi-lo),x=Math.round(MID+Math.cos(a)*d-1),z=Math.round(MID+Math.sin(a)*d-1);
    if(x<3||z<3||x>N-5||z>N-5||seams.some(s=>Math.hypot(s.x-x,s.z-z)<4))continue;
    seams.push({x,z,k});for(let p=-1;p<3;p++)for(let q=-1;q<3;q++)rock[(z+q)*N+x+p]=0;break}};
  const o=r()*6.28;lay('a',3,5.5,7.5,o);lay('c',2,8,10.5,o+1);lay('a',5,12,18,o+.5);lay('c',3,14,20,o+2);
  // seal pockets nobody could walk out of
  const seen=new Uint8Array(N*N),q=[MID*N+MID];seen[q[0]]=1;
  while(q.length){const c=q.pop(),x=c%N,z=c/N|0;for(let i=0;i<4;i++){const a=x+D8[i][0],b=z+D8[i][1];if(a<0||b<0||a>=N||b>=N)continue;const k=b*N+a;if(!seen[k]&&!rock[k]){seen[k]=1;q.push(k)}}}
  for(let i=0;i<N*N;i++)if(!seen[i])rock[i]=1;
  return{rock,seams};
}
// distance to a set of goal tiles over the whole map; cost() gives the price of entering a tile, or Infinity
function field(goals,cost){
  const d=new Float64Array(N*N).fill(1e9),hk=[],hv=[];
  const push=(k,v)=>{let i=hk.length;while(i){const p=i-1>>1;if(hv[p]<=v)break;hk[i]=hk[p];hv[i]=hv[p];i=p}hk[i]=k;hv[i]=v};
  const pop=()=>{const k=hk[0],lk=hk.pop(),lv=hv.pop(),n=hk.length;if(n){let i=0;for(;;){let c=i*2+1;if(c>=n)break;if(c+1<n&&hv[c+1]<hv[c])c++;if(hv[c]>=lv)break;hk[i]=hk[c];hv[i]=hv[c];i=c}hk[i]=lk;hv[i]=lv}return k};
  for(const g of goals){d[g]=0;push(g,0)}
  while(hk.length){const v=hv[0],k=pop();if(v>d[k])continue;const x=k%N,z=k/N|0;
    for(let i=0;i<8;i++){const D=D8[i],a=x+D[0],b=z+D[1];if(a<0||b<0||a>=N||b>=N)continue;const m=b*N+a,c=cost(m);if(c===Infinity)continue;
      if(i>3&&(cost(z*N+a)>1||cost(b*N+x)>1))continue;// no squeezing past corners
      const w=v+c*D[2];if(w<d[m]){d[m]=w;push(m,w)}}}
  return d;
}
const downhill=(d,x,z)=>{let best=d[z*N+x],k=-1;for(let i=0;i<8;i++){const a=x+D8[i][0],b=z+D8[i][1];if(a<0||b<0||a>=N||b>=N)continue;if(i>3&&(d[z*N+a]>=1e9||d[b*N+x]>=1e9))continue;const v=d[b*N+a];if(v<best){best=v;k=b*N+a}}return k};
const boxDist=(b,x,z)=>{const s=B[b.k].s,dx=Math.max(b.x-x,0,x-b.x-s),dz=Math.max(b.z-z,0,z-b.z-s);return Math.hypot(dx,dz)};
const num=v=>typeof v==='number'&&isFinite(v);

class Game{
  constructor(save){
    const fresh={v:1,seed:Math.random()*1e9|0,night:1,phase:'calm',t:0,alloy:420,crystal:40,salvage:0,tech:{guns:0,hull:0,mine:0,troop:0,hero:0},nid:1,b:[],u:[],e:[],pods:[],players:[],fallen:[],wave:0,q:[],dirs:[],stats:{kills:0,pods:0,nests:0,lost:0},report:null,best:0};
    Object.assign(this,fresh,save?JSON.parse(JSON.stringify(save)):{});
    this.ev=[];this.shells=[];this.gone=[];this.occ=new Int32Array(N*N);this.byId=new Map();this.dirty=true;this.flowT=0;this.sup=0;this.dem=0;
    Object.assign(this,terrain(this.seed));
    if(!this.b.length)this.put('core',MID-1,MID-1,1);
    for(const b of this.b){this.link(b);if(B[b.k].ammo&&b.am===undefined)b.am=B[b.k].ammo;if(B[b.k].stock&&b.cr===undefined)b.cr=B[b.k].stock;b.fire=b.fire||0}
    this.u=this.u.filter(u=>u.k!=='truck');for(const u of this.u)if(u.k!=='cmdr'&&!u.nm)this.enlist(u);this.supT=0;
    for(const p of this.players)p.on=false;
    this.power();
  }
  toJSON(){const o={};for(const k of['v','seed','night','phase','t','alloy','crystal','salvage','tech','nid','fallen','e','pods','wave','q','dirs','stats','report','best'])o[k]=this[k];
    o.b=this.b.map(({_k,...b})=>b);o.u=this.u.filter(u=>u.k!=='truck');o.players=this.players.map(p=>({...p}));return o}
  // ---- players ----
  join(token,name){let p=this.players.find(q=>q.token===token);
    if(!p){const used=this.players.map(q=>q.slot);let s=[0,1,2,3].find(i=>!used.includes(i));
      if(s===undefined){const old=this.players.find(q=>!q.on&&q.slot>0);if(!old)return null;s=old.slot;this.drop(s,true)}
      p={slot:s,token,name:'',strike:0,back:0,on:true};this.players.push(p)}
    p.name=String(name||'Player').slice(0,14);p.on=true;
    if(!this.u.some(u=>u.k==='cmdr'&&u.o===p.slot))this.spawnUnit('cmdr',p.slot,MID+p.slot-1,MID+3);
    return p}
  drop(slot,forget){const p=this.players.find(q=>q.slot===slot);if(!p)return;p.on=false;
    // a leaver's commander goes home; the troops they trained answer to the host
    this.u=this.u.filter(u=>!(u.k==='cmdr'&&u.o===slot));for(const u of this.u)if(u.o===slot)u.o=0;
    if(forget)this.players=this.players.filter(q=>q!==p)}
  get crew(){return Math.max(1,this.players.filter(p=>p.on).length)}
  // ---- buildings ----
  link(b){this.byId.set(b.id,b);const s=B[b.k].s;for(let i=0;i<s;i++)for(let j=0;j<s;j++)this.occ[(b.z+j)*N+b.x+i]=b.id;this.dirty=true}
  maxHp(b){return Math.round(B[b.k].hp*lvMul(b.l)*(1+.12*this.tech.hull))}
  enlist(u){let nm;for(let i=0;i<20;i++){nm=pickOf(GIVEN)+' '+pickOf(FAMILY);if(!this.u.some(q=>q.nm===nm)&&!this.fallen.some(q=>q.nm===nm))break}u.nm=nm;u.tr=pickOf(TK);u.xp=0;u.kl=0;u.nt=0}
  put(k,x,z,built){const b={id:this.nid++,k,x,z,l:1,hp:0,ct:built?0:B[k].bt,cd:0,q:[],qt:0,fire:0};if(B[k].ammo)b.am=B[k].ammo;if(B[k].stock)b.cr=B[k].stock/(built?1:4);b.hp=built?this.maxHp(b):this.maxHp(b)*.15;this.b.push(b);return b}
  seamFor(x,z){// the free seam whose middle is nearest to a point
    let best=null,bd=2.6;for(const s of this.seams){const d=Math.hypot(s.x+1-x,s.z+1-z);if(d<bd&&!this.occ[s.z*N+s.x]){bd=d;best=s}}return best}
  // where a building of kind k would land for a point on the ground, and whether that is allowed
  spot(k,x,z){
    const d=B[k];let X,Z,why='';
    if(k==='drill'){const s=this.seamFor(x,z);if(s){X=s.x;Z=s.z}else{X=Math.round(x-1);Z=Math.round(z-1);why='Drills go on a seam'}}
    else{X=Math.round(x-d.s/2);Z=Math.round(z-d.s/2)}
    if(X<2||Z<2||X+d.s>N-2||Z+d.s>N-2)why='Too close to the edge';
    else for(let i=0;i<d.s&&!why;i++)for(let j=0;j<d.s;j++){const c=(Z+j)*N+X+i;if(this.occ[c]&&!(k==='gate'&&this.byId.get(this.occ[c]).k==='wall')){why='Something is there';break}if(this.rock[c]){why='Rock in the way';break}
      if(k!=='drill'&&this.seams.some(s=>X+i>=s.x&&X+i<s.x+2&&Z+j>=s.z&&Z+j<s.z+2)){why='Keep the seam for a drill';break}}
    if(!why){const cx=X+d.s/2,cz=Z+d.s/2,reach=k==='drill'?11:8;
      if(!this.b.some(b=>!soft(b.k)&&boxDist(b,cx,cz)<reach))why='Too far from the outpost';
      else if(this.e.some(e=>!E[e.k].fly&&Math.abs(e.x-cx)<d.s/2+.4&&Math.abs(e.z-cz)<d.s/2+.4))why='Enemy in the way'}
    return{x:X,z:Z,s:d.s,ok:!why,why}}
  power(){let s=0,d=0;for(const b of this.b){if(b.ct>0)continue;const p=B[b.k].pw;if(p>0)s+=p*(b.k==='gen'?lvMul(b.l):1);else d-=p*(b.k==='drill'?1:1+(b.l-1)*.5)}this.sup=Math.round(s);this.dem=Math.round(d);return this.eff=d>s?s/d:1}
  cap(){return Math.min(30,this.b.filter(b=>b.k==='camp'&&b.ct<=0).length*6)}
  troops(){return this.u.filter(u=>u.nm).length+this.b.reduce((n,b)=>n+b.q.length,0)}
  remove(b,boom){this.b=this.b.filter(q=>q!==b);this.byId.delete(b.id);this.gone.push(b.id);const s=B[b.k].s;for(let i=0;i<s;i++)for(let j=0;j<s;j++)this.occ[(b.z+j)*N+b.x+i]=0;this.dirty=true;
    if(boom){this.ev.push(['b',b.x+s/2,b.z+s/2,s]);
      // stored ammo goes up a moment later, and can set off the next depot
      if(b.k==='depot'){const d=40+Math.min(50,b.cr||0)*2.4;this.shells.push({t:.35,x:b.x+1,z:b.z+1,dmg:d,r:2.6+Math.min(1.6,(b.cr||0)*.03),big:1,ff:1,boom:1});this.ev.push(['T','Ammo depot hit. It is going up'])}}}
  ignite(b){if(burns(b.k)&&b.ct<=0&&!b.fire){b.fire=1;b.ft=3;this.ev.push(['f',b.x+B[b.k].s/2,b.z+B[b.k].s/2])}}
  hurtB(b,d){b.hp-=d;if(b.hp<=0&&this.byId.has(b.id)){this.remove(b,true);this.stats.lost++;if(b.k==='core')this.finish(false)}else if(!b.fire&&b.hp<this.maxHp(b)*.4&&Math.random()<d*.0025)this.ignite(b)}
  // ---- orders: every one is checked here, whoever sent it ----
  cmd(slot,m){
    const p=this.players.find(q=>q.slot===slot);if(!p||!m||typeof m!=='object')return'';const night=this.phase==='night';
    const pay=(a,c)=>{if(this.alloy<a)return'Not enough alloy';if(this.crystal<c)return'Not enough crystal';this.alloy-=a;this.crystal-=c;return''};
    switch(m.c){
    case'build':{const d=Object.hasOwn(B,m.k)&&B[m.k];if(!d||m.k==='core'||!num(m.x)||!num(m.z))return'';
      const s=this.spot(m.k,m.x,m.z);if(!s.ok)return s.why;const no=pay(d.a,d.c);if(no)return no;
      const old=m.k==='gate'&&this.byId.get(this.occ[s.z*N+s.x]);if(old)this.remove(old);const b=this.put(m.k,s.x,s.z,!night);this.link(b);this.power();this.ev.push(['p',s.x+d.s/2,s.z+d.s/2,d.s]);return''}
    case'up':{const b=this.byId.get(m.id);if(!b||b.k==='core'||b.l>2||b.ct>0)return'';const c=upCost(b),no=pay(c.a,c.c);if(no)return no;
      const f=b.hp/this.maxHp(b);b.l++;b.hp=this.maxHp(b)*f;if(night)b.ct=B[b.k].bt;this.power();this.ev.push(['p',b.x+B[b.k].s/2,b.z+B[b.k].s/2,B[b.k].s]);return''}
    case'sell':{const b=this.byId.get(m.id);if(!b||b.k==='core')return'';const r=this.refund(b);this.alloy+=r.a;this.crystal+=r.c;for(const k of b.q){this.alloy+=U[k].a;this.crystal+=U[k].c}this.remove(b);this.power();this.ev.push(['p',b.x+B[b.k].s/2,b.z+B[b.k].s/2,B[b.k].s]);return''}
    case'train':{const b=this.byId.get(m.id),k=U[Object.hasOwn(U,m.k)?m.k:'cmdr'];if(!b||b.k!=='camp'||b.ct>0||!k.a)return'';if(this.troops()>=this.cap())return'Barracks are full. Build another';if(b.q.length>5)return'Queue is full';
      const no=pay(k.a,k.c);if(no)return no;b.q.push(m.k);b.by=slot;return''}
    case'move':{if(!Array.isArray(m.ids)||!num(m.x)||!num(m.z))return'';const set=new Set(m.ids.slice(0,60));this.order(this.u.filter(u=>u.o===slot&&set.has(u.id)),m.x,m.z);return''}
    case'strike':{if(!night||!num(m.x)||!num(m.z))return'';if(p.strike>0)return'Strike is reloading';p.strike=90-this.tech.hero*8;this.shells.push({t:1.6,x:m.x,z:m.z,dmg:190*(1+.2*this.tech.hero),r:3.4,big:1,ff:1});this.ev.push(['o',m.x,m.z]);return''}
    case'ping':if(num(m.x)&&num(m.z))this.ev.push(['g',m.x,m.z,slot]);return'';
    case'mend':{if(night)return'';const c=this.mendCost();if(!c)return'';const no=pay(c,0);if(no)return no;for(const b of this.b){b.hp=this.maxHp(b);b.fire=0}return''}
    }
    if(slot!==0)return'Only the host can do that';
    switch(m.c){
    case'tech':{if(night||!Object.hasOwn(TECH,m.k))return'';const l=this.tech[m.k];if(l>=TMAX)return'';if(this.salvage<techCost(l))return'Not enough salvage';this.salvage-=techCost(l);
      const f=this.b.map(b=>b.hp/this.maxHp(b)),g=this.u.map(u=>u.hp/this.uMax(u));this.tech[m.k]++;this.b.forEach((b,i)=>b.hp=f[i]*this.maxHp(b));this.u.forEach((u,i)=>u.hp=g[i]*this.uMax(u));return''}
    case'start':if(!night)this.begin();return'';
    case'retreat':if(night)this.finish(false);return''}
    return''}
  refund(b){const l=b.l,m=(l>1?1.1:0)+(l>2?2:0)+1,f=(this.phase==='calm'?1:.7)*Math.min(1,b.hp/this.maxHp(b)+(b.ct>0?1:0));return{a:Math.round((B[b.k].a||0)*m*f),c:Math.round((B[b.k].c||0)*(l>2?3.8:l>1?2:1)*f)}}
  mendCost(){let c=0;for(const b of this.b)c+=(1-b.hp/this.maxHp(b))*(B[b.k].a||200)*(b.l>1?1.5:1)*.4;return Math.ceil(c)}
  order(us,x,z){
    if(!us.length)return;const blocked=c=>this.rock[c]||this.occ[c]&&!soft(this.byId.get(this.occ[c]).k);
    x=Math.max(1,Math.min(N-1.01,x));z=Math.max(1,Math.min(N-1.01,z));
    // tiles around the goal, nearest first, one for each unit
    const free=[];for(let r=0;r<8&&free.length<us.length;r++)for(let a=-r;a<=r;a++)for(let b=-r;b<=r;b++){if(Math.max(Math.abs(a),Math.abs(b))!==r)continue;const X=(x|0)+a,Z=(z|0)+b;if(X<1||Z<1||X>=N-1||Z>=N-1||blocked(Z*N+X))continue;free.push([X+.5,Z+.5])}
    if(!free.length)return;const g=free[0],d=field([(g[1]|0)*N+(g[0]|0)],c=>blocked(c)?Infinity:1);
    us.forEach((u,i)=>{const to=free[i%free.length],path=[];let k=(u.z|0)*N+(u.x|0);
      if(d[k]>=1e9){let b=1e9,bk=k;for(let r=1;r<4&&b>=1e9;r++)for(let a=-r;a<=r;a++)for(let c=-r;c<=r;c++){const X=(u.x|0)+a,Z=(u.z|0)+c;if(X<0||Z<0||X>=N||Z>=N)continue;const m=Z*N+X;if(d[m]<b){b=d[m];bk=m}}k=bk;path.push([k%N+.5,(k/N|0)+.5])}
      for(let n=0;n<200&&d[k]>0;n++){k=downhill(d,k%N,k/N|0);if(k<0)break;path.push([k%N+.5,(k/N|0)+.5])}
      // straighten: keep only the corners
      const out=[];for(let j=0;j<path.length;j++){const a=path[j-1],b=path[j],c=path[j+1];if(!a||!c||b[0]*2!==a[0]+c[0]||b[1]*2!==a[1]+c[1])out.push(b)}
      out.push(to);u.path=out;u.home=to})}
  uMax(u){return U[u.k].hp*(u.k==='truck'?1:u.k==='cmdr'?1+.2*this.tech.hero:(1+.12*this.tech.troop)*(1+.08*rankOf(u.xp||0))*(u.tr==='tough'?1.2:1))}
  spawnUnit(k,o,x,z){const u={id:this.nid++,k,o,x,z,hp:0,cd:0,path:null,home:[x,z]};if(k!=='cmdr'&&k!=='truck')this.enlist(u);u.hp=this.uMax(u);this.u.push(u);return u}
  // ---- a night ----
  begin(){this.phase='night';this.t=0;this.wave=0;this.q=[];this.e=[];this.pods=[];this.stats={kills:0,pods:0,nests:0,lost:0,dead:0};this.report=null;this.coreHit=-9;this.dirs=this.pickDirs(1);
    for(const p of this.players){p.strike=20;p.back=0}
    for(const u of this.u){u.hp=this.uMax(u);u.lk=0}
    for(const b of this.b){const d=B[b.k];b.fire=0;if(d.ammo)b.am=d.ammo;if(d.stock)b.cr=this.stock(b)}// everything is loaded at dusk
    this.dry=-99;
    const n=Math.min(4,1+(this.night/2|0));for(let i=0;i<n;i++)this.nest();this.ev.push(['n'])}
  far(lo,hi){for(let i=0;i<200;i++){const a=Math.random()*6.283,d=lo+Math.random()*(hi-lo),x=MID+Math.cos(a)*d,z=MID+Math.sin(a)*d;if(x<3||z<3||x>N-3||z>N-3)continue;const c=(z|0)*N+(x|0);if(!this.rock[c]&&!this.occ[c]&&!this.b.some(b=>boxDist(b,x,z)<4.5)&&!this.e.some(e=>e.k==='nest'&&Math.hypot(e.x-x,e.z-z)<8))return[x,z]}return null}
  nest(){const s=this.far(18,25);if(s)this.spawnE('nest',s[0],s[1])}
  hpMul(){return 1+.17*(this.night-1)+.12*(this.crew-1)}
  spawnE(k,x,z){const hp=E[k].hp*this.hpMul();this.e.push({id:this.nid++,k,x,z,hp,m:hp,cd:Math.random(),th:Math.random()*.4,tg:0})}
  pickDirs(w){const n=w<4?1:w<9?2:3,o=Math.random()*6.283,l=[];for(let i=0;i<n;i++)l.push(+((o+i*6.283/n+Math.random()*.8)%6.283).toFixed(2));return l}
  edge(a){// an open tile on the rim, near the given bearing
    for(let i=0;i<60;i++){const b=a+(Math.random()-.5)*(.35+i*.04),c=Math.cos(b),s=Math.sin(b),m=(N/2-1.6)/Math.max(Math.abs(c),Math.abs(s)),x=MID+c*m,z=MID+s*m;if(!this.rock[(z|0)*N+(x|0)])return[x,z]}return[MID,1.5]}
  sendWave(w){
    let left=(7+w*5.5+w*w*.85)*(1+.42*(this.night-1))*(1+.6*(this.crew-1));const q=[];
    const mix=[['skit',10],['spit',w>2||this.night>1?4:0],['wing',w>3?3:0],['brute',w>4||this.night>2&&w>2?4:0]],tot=mix.reduce((a,m)=>a+m[1],0);
    while(left>0&&q.length<170){let r=Math.random()*tot,k='skit';for(const m of mix){if(r<m[1]){k=m[0];break}r-=m[1]}if(E[k].cost>left)k='skit';q.push(k);left-=E[k].cost}
    if(w===7||w===WAVES)for(let i=0;i<(w===7?1:1+(this.night/3|0));i++)q.push('boss');
    const span=16+w;q.forEach((k,i)=>this.q.push({k,t:this.t+i/q.length*span,a:this.dirs[i%this.dirs.length]}));
    this.q.sort((a,b)=>a.t-b.t);this.ev.push(['w',w]);this.wave=w;this.dirs=w<WAVES?this.pickDirs(w+1):[]}
  finish(won){if(this.phase!=='night')return;const w=won?WAVES:Math.max(0,this.wave-1);
    const gain=w*4+this.stats.pods*15+this.stats.nests*25+(won?70:0);
    this.report={id:this.seed+'-'+Date.now(),won,night:this.night,waves:w,t:Math.round(this.t),...this.stats,gain};this.salvage+=gain;this.best=Math.max(this.best,w+(this.night-1)*WAVES);
    this.phase='calm';this.e=[];this.q=[];this.pods=[];this.shells=[];this.dirs=[];
    for(const b of this.b){if(b.ct>0)b.ct=0;b.fire=0}
    this.u=this.u.filter(u=>u.k!=='truck');for(const u of this.u)if(u.nm){u.nt++;this.learn(u,won?6:3)}
    if(won){this.night++;this.alloy+=200;this.crystal+=40}
    else{if(!this.b.some(b=>b.k==='core')){const s=this.put('core',MID-1,MID-1,1);s.hp*=.5;this.link(s)}this.alloy=Math.max(this.alloy,260)}
    for(const p of this.players)if(p.on&&!this.u.some(u=>u.k==='cmdr'&&u.o===p.slot))this.spawnUnit('cmdr',p.slot,MID+p.slot-1,MID+3);
    this.power();this.ev.push([won?'W':'L'])}
  // ---- fighting ----
  learn(u,n){const a=rankOf(u.xp);u.xp+=n;const b=rankOf(u.xp);if(b>a){u.hp*=1+.08/(1+.08*a);this.ev.push(['T',u.nm+' is now a '+RANK[b][0]])}}
  hurtE(e,d,by){if(e.hp<=0)return;e.hp-=d;if(e.hp<=0){this.stats.kills++;if(by&&by.nm){by.kl++;this.learn(by,e.k==='boss'?25:e.k==='nest'?12:E[e.k].cost)}this.ev.push(['k',e.x,e.z,EK.indexOf(e.k)]);
    if(e.k==='nest'){this.stats.nests++;this.crystal+=50;this.ev.push(['T','Nest destroyed. +50 crystal, +25 salvage'])}
    if(e.k==='boss'){this.alloy+=150;this.ev.push(['T','Behemoth down. +150 alloy'])}}}
  blast(x,z,r,d,air,by){for(const e of this.e){if(!air&&E[e.k].fly)continue;const q=Math.hypot(e.x-x,e.z-z)-E[e.k].rad;if(q<r)this.hurtE(e,d*(q<r*.5?1:.6),by)}}
  // blasts do not care whose side you are on
  splash(s){for(const u of[...this.u]){const q=Math.hypot(u.x-s.x,u.z-s.z)-.25;if(q<s.r)this.hurtU(u,s.dmg*(q<s.r*.5?1:.6)*(s.ff||.4),s.boom?'an ammo explosion':s.ff?'our own strike':'our own mortars')}
    if(s.ff)for(const b of[...this.b]){if(!this.byId.has(b.id))continue;const q=boxDist(b,s.x,s.z);if(q<s.r){if(s.boom&&Math.random()<.6)this.ignite(b);this.hurtB(b,s.dmg*(q<s.r*.5?1:.6)*(b.k==='core'?.25:.6));if(this.phase==='calm')return}}}
  // ---- supply: trucks drive from the Core and depots to turrets that are running low ----
  stock(b){return B[b.k].stock*(b.k==='depot'?lvMul(b.l):1)}
  supply(dt,night){
    if(this.dirty)this.roads=null;
    for(const b of this.b){const d=B[b.k];if(!d.stock||b.ct>0)continue;const mx=this.stock(b);
      if(night&&b.cr<mx&&this.alloy>40){const n=Math.min(mx-b.cr,d.make*lvMul(b.l)*dt);b.cr+=n;this.alloy-=n*2}
      const mine=this.u.filter(u=>u.src===b.id),want=b.k==='core'?1:b.l;
      if(mine.length<want){b.tk=(b.tk===undefined||!night?0:b.tk)-dt;if(b.tk<=0){b.tk=22;const u=this.spawnUnit('truck',-1,b.x+d.s/2+(mine.length-.5)*.9,b.z+d.s+.45);u.src=b.id;u.load=0}}}
    if(!night)return;
    const blocked=c=>{if(this.rock[c])return true;const o=this.occ[c];return!!o&&this.byId.get(o).k!=='gate'};
    this.roads=this.roads||new Map();const road=b=>{let f=this.roads.get(b.id);if(!f){const s=B[b.k].s,g=[];for(let i=0;i<s;i++)for(let j=0;j<s;j++)g.push((b.z+j)*N+b.x+i);f=field(g,c=>blocked(c)?Infinity:1);this.roads.set(b.id,f)}return f};
    // the closest place to a turret that a truck can stop at: close enough to pass crates over a wall
    const stop=(f,b)=>{const s=B[b.k].s;let best=-1,bd=1e9;for(let z=b.z-2;z<b.z+s+2;z++)for(let x=b.x-2;x<b.x+s+2;x++){if(x<0||z<0||x>=N||z>=N||boxDist(b,x+.5,z+.5)>1.6)continue;const c=z*N+x;if(f[c]<bd&&!blocked(c)){bd=f[c];best=c}}return best};
    const walk=(f,c)=>{const l=[];for(let i=0;i<200&&c>=0&&f[c]>0;i++){l.push([c%N+.5,(c/N|0)+.5]);c=downhill(f,c%N,c/N|0)}return l};
    for(const u of this.u){if(u.k!=='truck'||u.path)continue;const src=this.byId.get(u.src);if(!src){u.hp=0;u.gone=1;continue}
      const t=u.tgt&&this.byId.get(u.tgt);
      if(u.tgt){if(t&&boxDist(t,u.x,u.z)<2.2&&u.load>0){const m=B[t.k].ammo,n=Math.min(u.load,Math.ceil((m-t.am)/m*4));t.am=Math.min(m,t.am+n*m/4);u.load-=n;this.ev.push(['l',t.x+B[t.k].s/2,t.z+B[t.k].s/2])}
        u.tgt=0;u.back=1;const f=road(src);u.path=walk(f,(u.z|0)*N+(u.x|0)).slice(1);if(!u.path.length)u.path=null;continue}
      if(u.back){u.back=0;src.cr=Math.min(this.stock(src),src.cr+u.load);u.load=0}
      if(src.cr<1)continue;const f=road(src);let best=null,bs=1e9,bc=-1;
      for(const b of this.b){const m=B[b.k].ammo;if(!m||b.ct>0||b.am>m*.7||this.u.some(q=>q.tgt===b.id))continue;const c=stop(f,b);if(c<0)continue;const w=b.am/m+f[c]/45;if(w<bs){bs=w;best=b;bc=c}}
      if(best){const m=B[best.k].ammo,n=Math.min(4,Math.floor(src.cr),Math.ceil((m-best.am)/m*4));src.cr-=n;u.load=n;u.tgt=best.id;u.path=walk(f,bc).reverse();if(!u.path.length)u.path=[[bc%N+.5,(bc/N|0)+.5]]}}
    this.u=this.u.filter(u=>!u.gone);
    // which turrets no truck can get to at all
    const all=this.b.filter(b=>B[b.k].stock&&b.ct<=0);for(const b of this.b)if(B[b.k].ammo){b.nr=all.some(d=>stop(road(d),b)>=0)?0:1;if(b.am<=0&&this.t-(this.dry||-99)>25){this.dry=this.t;this.ev.push(['T',b.nr?'A turret is dry and trucks cannot reach it. Open a gate':'A '+B[b.k].n.toLowerCase()+' is out of ammo'])}}}
  near(x,z,r,min,air){let b=null,bd=r;for(const e of this.e){if(e.hp<=0||!air&&E[e.k].fly)continue;const d=Math.hypot(e.x-x,e.z-z)-E[e.k].rad;if(d<bd&&d>=min){bd=d;b=e}}return b}
  step(dt){
    const night=this.phase==='night';
    if(night){
      this.t+=dt;
      if(this.wave<WAVES&&this.t>=waveAt(this.wave+1))this.sendWave(this.wave+1);
      while(this.q.length&&this.q[0].t<=this.t&&this.e.length<190){const s=this.q.shift(),[x,z]=this.edge(s.a);this.spawnE(s.k,x,z)}
      const m=this.t|0;if(m!==this._s){this._s=m;if(m%210===160&&m<1700){const s=this.far(9,17);if(s){this.pods.push({id:this.nid++,x:s[0],z:s[1],t:130,got:0});this.ev.push(['T','Supply pod down. Send troops to collect it'])}}}
      if(this.t>=NIGHT){this.finish(true);return}
    }
    this.eff=this.power();
    if(this.dirty&&(this.flowT-=dt)<=0){this.dirty=false;this.flowT=.4;const g=[];const c=this.b.find(b=>b.k==='core');if(c)for(let i=0;i<3;i++)for(let j=0;j<3;j++)g.push((c.z+j)*N+c.x+i);
      this.flow=field(g,k=>{if(this.rock[k])return Infinity;const o=this.occ[k];if(!o)return 1;const b=this.byId.get(o);return b.k==='wall'?7+b.l*4:b.k==='gate'?6+b.l*3:8})}
    if((this.supT-=dt)<=0){this.supT=.5;this.supply(.5,night)}
    this.stepB(dt,night);this.stepU(dt,night);if(this.phase!=='calm')this.stepE(dt);
    for(const s of this.shells)if((s.t-=dt)<=0){this.blast(s.x,s.z,s.r,s.dmg,s.big);if(night&&this.phase==='night')this.splash(s);this.ev.push(['x',s.x,s.z,s.r])}
    this.shells=this.shells.filter(s=>s.t>0);this.e=this.e.filter(e=>e.hp>0);
    if(night)for(const p of this.pods){p.t-=dt;if(this.u.some(u=>Math.hypot(u.x-p.x,u.z-p.z)<2)){p.got+=dt/4;if(p.got>=1){p.t=-1;const a=120+this.night*20;this.alloy+=a;this.crystal+=40;this.stats.pods++;this.ev.push(['c',p.x,p.z],['T','Pod collected. +'+a+' alloy, +40 crystal'])}}else p.got=Math.max(0,p.got-dt/8)}
    this.pods=this.pods.filter(p=>p.t>0);
  }
  stepB(dt,night){const gm=1+.12*this.tech.guns;
    for(const b of this.b){const d=B[b.k],s=d.s/2,x=b.x+s,z=b.z+s;
      if(b.ct>0){b.ct-=dt;b.hp=Math.min(this.maxHp(b),b.hp+this.maxHp(b)*.85*dt/d.bt);continue}
      if(b.k==='camp'&&b.q.length){b.qt+=dt*(1+(b.l-1)*.5)*(night?1:4);const k=b.q[0];if(b.qt>=U[k].t){b.qt=0;b.q.shift();const o=this.players.some(p=>p.on&&p.slot===b.by)?b.by:0,u=this.spawnUnit(k,o,x,z+1.3);this.order([u],x+Math.random()*3-1.5,z+2.5);this.ev.push(['r',x,z])}}
      if(!night||!this.byId.has(b.id))continue;
      if(b.fire){b.fire-=dt/16;if((b.ft-=dt)<=0){b.ft=3;for(const o of this.b)if(o!==b&&!o.fire&&burns(o.k)&&boxDist(o,x,z)<s+.8&&Math.random()<.1)this.ignite(o)}if(b.fire<=0)b.fire=0;this.hurtB(b,this.maxHp(b)*.022*dt);if(!this.byId.has(b.id))continue}
      if(b.k==='drill'){const c=this.seams.find(q=>q.x===b.x&&q.z===b.z),r=lvMul(b.l)*(1+.12*this.tech.mine)*(.4+.6*this.eff)*dt;if(c&&c.k==='c')this.crystal+=.3*r;else this.alloy+=.85*r}
      if(b.k==='core')this.alloy+=1.1*dt;
      if(b.k==='fix'){for(const o of this.b){const m=this.maxHp(o);if(boxDist(o,x,z)>=d.r)continue;if(o.fire)o.fire=Math.max(0,o.fire-.18*this.eff*dt);if(o.hp<m&&o.ct<=0)o.hp=Math.min(m,o.hp+5*lvMul(b.l)*this.eff*dt)}}
      if(!d.dmg||d.ammo&&b.am<=0)continue;
      b.cd-=dt*(b.k==='core'?1:.25+.75*this.eff);if(b.cd>0)continue;
      const R=d.r+(b.l-1)*.7,t=this.near(x,z,R,d.min||0,d.air);if(!t){b.cd=.15;continue}
      b.cd=d.cd;if(d.ammo)b.am--;const dm=d.dmg*lvMul(b.l)*gm;
      if(b.k==='mortar'){// lead a walking target
        const f=1.1;let tx=t.x,tz=t.z;if(t.vx!==undefined){tx+=t.vx*f;tz+=t.vz*f}
        this.shells.push({t:f,x:tx,z:tz,dmg:dm,r:d.aoe});this.ev.push(['m',x,z,tx,tz,b.id])}
      else if(b.k==='arc'){let fx=x,fz=z,c=t;const hit=new Set();for(let i=0;i<d.chain+b.l-1&&c;i++){this.ev.push(['a',fx,fz,c.x,c.z,i?0:b.id]);hit.add(c);fx=c.x;fz=c.z;this.hurtE(c,dm);let n=null,nd=2.8;for(const e of this.e)if(e.hp>0&&!hit.has(e)){const q=Math.hypot(e.x-fx,e.z-fz);if(q<nd){nd=q;n=e}}c=n}}
      else{this.hurtE(t,dm);this.ev.push(['s',x,z,t.x,t.z,b.id])}
    }}
  stepU(dt,night){const tm=1+.12*this.tech.troop,hm=1+.2*this.tech.hero;
    for(const p of this.players){if(p.strike>0)p.strike-=dt;if(p.back>0&&(p.back-=dt)<=0&&p.on)this.spawnUnit('cmdr',p.slot,MID+p.slot-1,MID+3)}
    for(const u of this.u){const d=U[u.k];
      if(u.path&&u.path.length){let go=d.sp*(u.tr==='quick'?1.15:1)*dt;while(go>0&&u.path.length){const[tx,tz]=u.path[0],q=Math.hypot(tx-u.x,tz-u.z);if(q<=go){u.x=tx;u.z=tz;go-=q;u.path.shift()}else{u.x+=(tx-u.x)/q*go;u.z+=(tz-u.z)/q*go;go=0}}if(!u.path.length)u.path=null}
      const mx=this.uMax(u);if(u.hp<mx&&Math.hypot(u.x-MID,u.z-MID)<5.5)u.hp=Math.min(mx,u.hp+6*dt);
      u.cd-=dt;if(u.k==='truck')continue;
      if(d.mend){let b=null,bd=9;for(const o of this.b){const m=this.maxHp(o);if(o.ct<=0&&o.hp>=m-.5&&!o.fire)continue;const q=boxDist(o,u.x,u.z)-(o.fire?5:0);if(q<bd){bd=q;b=o}}if(b)bd=boxDist(b,u.x,u.z);
        if(b&&night){if(bd<=d.r){if(b.fire)b.fire=Math.max(0,b.fire-.4*dt);if(b.ct>0)b.ct-=dt;else b.hp=Math.min(this.maxHp(b),b.hp+d.mend*tm*(1+.08*rankOf(u.xp))*(u.tr==='sharp'?1.15:1)*dt);if((u.wk=(u.wk||0)+dt)>9){u.wk=0;this.learn(u,1)}if(u.cd<=0){u.cd=.6;this.ev.push(['h',u.x,u.z,b.x+B[b.k].s/2,b.z+B[b.k].s/2])}}
          else if(!u.path){const h=u.home,s=B[b.k].s/2;this.order([u],b.x+s,b.z+s);u.home=h;u.away=1}}
        else if(u.away&&!u.path){u.away=0;this.order([u],u.home[0],u.home[1])}
        continue}
      if(!night||u.cd>0)continue;const t=this.near(u.x,u.z,d.r*(u.tr==='steady'?1.15:1),0,d.air);if(!t){u.cd=.1;continue}
      u.cd=d.cd;const dm=d.dmg*(u.k==='cmdr'?hm:tm*(1+.08*rankOf(u.xp))*(u.tr==='sharp'?1.15:1));if(d.aoe){this.blast(t.x,t.z,d.aoe,dm,0,u);this.ev.push(['x',t.x,t.z,.8])}else this.hurtE(t,dm,u);this.ev.push(['s',u.x,u.z,t.x,t.z,u.id]);
    }}
  hurtU(u,d,by){u.hp-=d;if(u.hp<=0&&u.tr==='lucky'&&!u.lk){u.lk=1;u.hp=this.uMax(u)*.25;this.ev.push(['T',u.nm+' got lucky']);return}
    if(u.hp<=0&&!u.dead){u.dead=1;if(u.nm){const rk=RANK[rankOf(u.xp)][0];this.fallen.unshift({nm:u.nm,rk,k:u.k,kl:u.kl,nt:u.nt,n:this.night,by:by||'the swarm'});this.fallen.length=Math.min(60,this.fallen.length);this.stats.dead=(this.stats.dead||0)+1;this.ev.push(['T',rk+' '+u.nm+' was killed by '+(by||'the swarm')])}else if(u.k==='truck'){this.ev.push(['T','Supply truck lost'],['b',u.x,u.z,1])}this.u=this.u.filter(q=>q!==u);this.ev.push(['d',u.x,u.z]);if(u.k==='cmdr'){const p=this.players.find(q=>q.slot===u.o);if(p){p.back=18;this.ev.push(['T',p.name+' is down. Back in 18 seconds'])}}}}
  stepE(dt){const es=this.e,mul=1+.1*(this.night-1);
    for(let i=0;i<es.length;i++){const e=es[i],d=E[e.k];if(e.hp<=0)continue;e.cd-=dt;
      if(e.k==='nest'){if(e.cd<=0){e.cd=d.cd;if(es.length<150)for(let j=0;j<2+(this.night/3|0);j++)this.spawnE('skit',e.x+Math.random()-.5,e.z+Math.random()-.5)}continue}
      if((e.th-=dt)<=0){e.th=.35;let b=null,bd=d.fly?2:d.r+2.2;for(const u of this.u){const q=Math.hypot(u.x-e.x,u.z-e.z);if(q<bd){bd=q;b=u}}e.tg=b?b.id:0;
        if(!b&&d.r>3||d.fly){let bb=null,bq=d.fly?99:d.r;for(const o of this.b){let q=boxDist(o,e.x,e.z);if(d.fly){if(soft(o.k))continue;if(o.k==='depot')q*=.7;if(o.k==='gen'||o.k==='drill')q*=.6}if(q<bq){bq=q;bb=o}}if(bb&&!(d.fly&&b))e.tg=bb.id}}
      let tx,tz,dist=99,foe=null;const o=e.tg&&this.byId.get(e.tg),u=e.tg&&!o&&this.u.find(q=>q.id===e.tg);
      if(u){tx=u.x;tz=u.z;dist=Math.hypot(tx-e.x,tz-e.z);foe=u}else if(o){const s=B[o.k].s/2;tx=o.x+s;tz=o.z+s;dist=boxDist(o,e.x,e.z);foe=o}
      const hit=(t,isB)=>{e.vx=e.vz=0;if(e.cd>0)return;e.cd=d.cd;const bx=isB?t.x+B[t.k].s/2:t.x,bz=isB?t.z+B[t.k].s/2:t.z;if(d.r>3)this.ev.push(['q',e.x,e.z,bx,bz]);else this.ev.push(['y',(e.x+bx)/2,(e.z+bz)/2]);if(isB)this.hurtB(t,d.dmg*mul);else this.hurtU(t,d.dmg*mul,'a '+d.n);if(isB&&d.r>3&&Math.random()<.05)this.ignite(t)};
      if(foe&&dist<=d.r){hit(foe,!!o);if(this.phase==='calm')return;continue}
      if(!foe){const cx=e.x|0,cz=e.z|0;if(!this.flow)continue;const k=downhill(this.flow,cx,cz);if(k<0){const h=this.occ[cz*N+cx];if(h){hit(this.byId.get(h),true);if(this.phase==='calm')return}continue}tx=k%N+.5;tz=(k/N|0)+.5}
      let dx=tx-e.x,dz=tz-e.z;const q=Math.hypot(dx,dz)||1;dx/=q;dz/=q;
      // keep a little distance from each other
      let px=0,pz=0;for(let j=0;j<es.length;j++){const f=es[j];if(f===e||f.k==='nest')continue;const ax=e.x-f.x,az=e.z-f.z,rr=(d.rad+E[f.k].rad)*.9;if(ax>rr||ax<-rr||az>rr||az<-rr)continue;const m=ax*ax+az*az;if(m<rr*rr&&m>1e-5){const w=(1-Math.sqrt(m)/rr)/Math.sqrt(m);px+=ax*w;pz+=az*w}}
      const ph=Math.hypot(px,pz);if(ph>1){px/=ph;pz/=ph}
      const sp=d.sp*dt;let nx=e.x+(dx+px*.8)*sp,nz=e.z+(dz+pz*.8)*sp;
      if(!d.fly){const at=(x,z)=>{const c=(z|0)*N+(x|0);return this.rock[c]?-1:this.occ[c]};
        // the tile straight ahead decides whether something has to be chewed through
        const front=this.occ[(Math.max(0,Math.min(N-1,e.z+dz*Math.max(.6,d.rad+.25)))|0)*N+(Math.max(0,Math.min(N-1,e.x+dx*Math.max(.6,d.rad+.25)))|0)];
        if(front){hit(this.byId.get(front),true);if(this.phase==='calm')return;continue}
        if(at(nx,nz)&&!this.rock[(e.z|0)*N+(e.x|0)]){if(!at(nx,e.z))nz=e.z;else if(!at(e.x,nz))nx=e.x;else{nx=e.x+dx*sp;nz=e.z+dz*sp;const h=at(nx,nz);if(h>0){hit(this.byId.get(h),true);if(this.phase==='calm')return;continue}if(h<0){nx=e.x+((e.x|0)+.5-e.x)*sp;nz=e.z+((e.z|0)+.5-e.z)*sp}}}}
      nx=Math.max(.5,Math.min(N-.5,nx));nz=Math.max(.5,Math.min(N-.5,nz));e.vx=(nx-e.x)/dt;e.vz=(nz-e.z)/dt;e.x=nx;e.z=nz;
    }}
  // ---- what guests are sent ----
  packB(b){return[b.id,BK.indexOf(b.k),b.x,b.z,b.l,Math.ceil(b.hp),+(b.ct>0?b.ct:0).toFixed(1),b.q.map(k=>UK.indexOf(k)).join(''),+b.qt.toFixed(1),b.am===undefined?0:Math.ceil(b.am/B[b.k].ammo*20)*5,b.fire?1:0,Math.round(b.cr||0),b.nr||0]}
  roster(){return this.u.filter(u=>u.nm).map(u=>[u.id,u.nm,TK.indexOf(u.tr),u.xp,u.kl,u.nt])}
  snap(full){const r1=v=>Math.round(v*100),u=[],e=[],bd=[];
    for(const q of this.u)u.push(q.id,UK.indexOf(q.k),q.o,r1(q.x),r1(q.z),Math.ceil(q.hp));for(const q of this.e)e.push(q.id,EK.indexOf(q.k),r1(q.x),r1(q.z),Math.ceil(q.hp/q.m*100));
    for(const b of this.b){const p=this.packB(b),k=p.join();if(full)bd.push(p);else if(b._k!==k){b._k=k;bd.push(p)}}
    const o={ph:this.phase,t:+this.t.toFixed(1),n:this.night,al:this.alloy|0,cr:this.crystal|0,sv:this.salvage,tc:Object.values(this.tech),w:this.wave,di:this.dirs,pw:[this.sup,this.dem],u,e,bd,pd:this.pods.map(p=>[p.id,r1(p.x),r1(p.z),p.t|0,+p.got.toFixed(2)]),pl:this.players.map(p=>[p.slot,p.name,p.on?1:0,Math.ceil(Math.max(0,p.strike)),Math.ceil(Math.max(0,p.back))]),rp:this.report};
    if(full){o.full=1;o.seed=this.seed}
    const n=Date.now();if(full||n-(this._rt||0)>1500){const l=this.roster(),k=JSON.stringify(l);if(full||k!==this._rk){o.ro=l;if(!full)this._rk=k}if(!full)this._rt=n;if(full||this._fk!==this.fallen[0]){o.fl=this.fallen;if(!full)this._fk=this.fallen[0]}}return o}
}
// A guest's copy: the same shape as a Game, so drawing and menus do not care which one they are looking at.
class Mirror extends Game{
  constructor(m){super({seed:m.seed,b:[{id:-1,k:'core',x:MID-1,z:MID-1,l:1,hp:1,ct:0,q:[],qt:0}]});this.mirror=true;this.apply(m)}
  apply(m){
    if(m.full){for(const b of[...this.b])this.remove(b)}
    this.phase=m.ph;this.t=m.t;this.night=m.n;this.alloy=m.al;this.crystal=m.cr;this.salvage=m.sv;Object.keys(this.tech).forEach((k,i)=>this.tech[k]=m.tc[i]);this.wave=m.w;this.dirs=m.di;this.report=m.rp;
    for(const id of m.gone||[]){const b=this.byId.get(id);if(b)this.remove(b)}
    for(const p of m.bd){let b=this.byId.get(p[0]);const n=!b;if(n){b={id:p[0],k:BK[p[1]],x:p[2],z:p[3],cd:0};this.b.push(b)}b.l=p[4];b.hp=p[5];b.ct=p[6];b.q=[...p[7]].map(c=>UK[c]);b.qt=p[8];if(B[b.k].ammo)b.am=p[9]/100*B[b.k].ammo;b.fire=p[10];b.cr=p[11];b.nr=p[12];if(n)this.link(b)}
    [this.sup,this.dem]=m.pw;this.u=[];this.e=[];
    for(let i=0;i<m.u.length;i+=6)this.u.push({id:m.u[i],k:UK[m.u[i+1]],o:m.u[i+2],x:m.u[i+3]/100,z:m.u[i+4]/100,hp:m.u[i+5]});
    if(m.fl)this.fallen=m.fl;if(m.ro)this._ro=new Map(m.ro.map(q=>[q[0],q]));for(const u of this.u)if(u.k!=='cmdr'&&u.k!=='truck'){const q=this._ro&&this._ro.get(u.id);u.nm=q?q[1]:'New recruit';u.tr=q?TK[q[2]]:'';u.xp=q?q[3]:0;u.kl=q?q[4]:0;u.nt=q?q[5]:0}
    for(let i=0;i<m.e.length;i+=5)this.e.push({id:m.e[i],k:EK[m.e[i+1]],x:m.e[i+2]/100,z:m.e[i+3]/100,hp:m.e[i+4],m:100});
    this.pods=m.pd.map(p=>({id:p[0],x:p[1]/100,z:p[2]/100,t:p[3],got:p[4]}));this.players=m.pl.map(p=>({slot:p[0],name:p[1],on:!!p[2],strike:p[3],back:p[4]}));
    if(m.ev)this.ev.push(...m.ev);this.gone=[]}
  step(){}
}
return{RANK,rankOf,TRAIT,soft,N,MID,NIGHT,WAVES,waveAt,B,U,E,EK,UK,BK,TECH,TMAX,techCost,upCost,lvMul,Game,Mirror,rng,boxDist};
})();
if(typeof module!=='undefined')module.exports=Sim;

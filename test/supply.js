// Checks supply, gates, fire, explosions, permanent death, saves and what guests see. Run: node test/supply.js
const assert=require('assert'),Sim=require('../js/sim.js'),{Game,Mirror,N}=Sim;
const g=new Game({seed:7}),run=s=>{for(let i=0;i<s*20;i++){g.step(.05);g.ev.length=0}};g.join('a','A');g.alloy=9e4;g.crystal=9e3;
const T=(k,x,z)=>g.cmd(0,{c:'build',k,x,z});
for(let x=21;x<=35;x++)for(let z=20;z<=35;z++)if((x===21||x===35||z===20||z===35)&&!g.occ[z*N+x]){g.rock[z*N+x]=0;g.link(g.put('wall',x,z,true))}
T('gun',28.5,37.5);const t=g.b.find(b=>b.k==='gun'&&b.z===37);assert(t,'gun outside the wall');
g.cmd(0,{c:'start'});g.e=[];t.am=0;run(20);assert.equal(t.am,0,'a sealed wall stops trucks');assert.equal(t.nr,1);
assert.equal(T('gate',28.5,35.5),'','a gate replaces a wall piece');run(15);assert(t.am>0,'the truck gets out through the gate');assert(!t.nr);
g.e=[];T('depot',25,25);run(10);const d=g.b.find(b=>b.k==='depot');assert(d.cr>10);
const r=g.spawnUnit('rifle',0,d.x+1,d.z+2.6);r.tr='sharp';r.home=[r.x,r.z];r.hp=5;const name=r.nm;assert(name);g.hurtB(d,1e6);run(1);
assert(!g.u.includes(r)&&g.fallen[0].nm===name,'the explosion kills, and is remembered');
const v=g.spawnUnit('rifle',0,30,33);v.xp=29;g.learn(v,1);assert.equal(Sim.rankOf(v.xp),2);
const c=new Game(JSON.parse(JSON.stringify(g)));assert.equal(c.fallen[0].nm,name);assert(c.u.some(u=>u.nm===v.nm&&u.xp===30));
const m=new Mirror(JSON.parse(JSON.stringify(g.snap(true))));assert(m.u.some(u=>u.nm===v.nm));assert.equal(m.fallen.length,g.fallen.length);
console.log('supply, gates, fire and permanent death: ok');

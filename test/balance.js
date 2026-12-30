// Plays whole nights with a simple scripted player, to check the game can be won, can be lost, and survives a save.
// Run: node test/balance.js [nights] [players]
const Sim=require('../js/sim.js'),{Game,Mirror,MID,B,U}=Sim;
const o0={nodepot:process.argv.includes('nodepot')};
function act(g,idle){
  const has=k=>g.b.filter(b=>b.k===k).length,tryB=(k,x,z)=>g.cmd(0,{c:'build',k,x,z})==='';
  const ring=(k,r)=>{const o=Math.random()*6.28;for(let i=0;i<24;i++){const a=o+i*.2618;if(tryB(k,MID+Math.cos(a)*r,MID+Math.sin(a)*r))return true}return false};
  if(idle||g.phase!=='night'&&g.alloy<60)return;
  if(g.dem+3>g.sup){ring('gen',4);return}
  const open=g.seams.filter(s=>!g.occ[s.z*Sim.N+s.x]&&Math.hypot(s.x-MID,s.z-MID)<11);
  if(open.length&&has('drill')<2+has('gun')/2)tryB('drill',open[0].x+1,open[0].z+1);
  else if(has('gun')<4)ring('gun',6);
  else if(!o0.nodepot&&has('depot')<1+has('gun')/7)ring('depot',4);
  else if(has('gun')<6)ring('gun',6);
  else if(!has('camp'))ring('camp',4.5);
  else if(has('mortar')<2)ring('mortar',4.5);
  else if(has('fix')<2)ring('fix',5);
  else if(g.troops()<g.cap()&&g.alloy>120)g.cmd(0,{c:'train',id:g.b.find(b=>b.k==='camp').id,k:Math.random()<.6?'rifle':'heavy'});
  else if(has('gun')<14)ring('gun',7);
  else if(has('arc')<5&&g.crystal>60)ring('arc',7);
  else if(has('mortar')<6&&g.crystal>30)ring('mortar',5);
  else{const u=g.b.filter(b=>b.l<3&&b.k!=='core'&&b.k!=='wall').sort((a,b)=>a.l-b.l)[0];if(u)g.cmd(0,{c:'up',id:u.id})}
}
function night(g,o={}){let i=0,max=0,ms=0,worst=0;g.cmd(0,{c:'start'});while(g.phase==='night'){
    const a=process.hrtime.bigint();g.step(.05);const d=Number(process.hrtime.bigint()-a)/1e6;ms+=d;worst=Math.max(worst,d);g.ev.length=0;max=Math.max(max,g.e.length);
    if(++i%(20*(o.slow||3))===0)act(g,o.idle);
    if(o.reload&&i===12000){const p=g.players[0].token;g=new Game(JSON.parse(JSON.stringify(g)));g.join(p,'Bot')}
    if(o.mirror&&i%2===0){const s=g.snap(false);s.gone=g.gone;g.gone=[];o.mirror.apply(JSON.parse(JSON.stringify(s)));o.bytes=Math.max(o.bytes||0,JSON.stringify(s).length)}
    for(const e of g.e)if(!isFinite(e.x)||!isFinite(e.z))throw Error('lost an enemy '+JSON.stringify(e))}
  const r=g.report;console.log(`night ${r.night}: ${r.won?'WON ':'lost'} at ${r.t}s, ${r.waves} waves, ${r.kills} kills, lost ${r.lost}, dead ${r.dead}, most enemies ${max}, core ${g.b.find(b=>b.k==='core').hp|0}, built ${g.b.length}, step avg ${(ms/i).toFixed(2)}ms worst ${worst.toFixed(1)}ms`);return g}
module.exports={act,night};
if(require.main===module){
  const nights=+process.argv[2]||3,crew=+process.argv[3]||1,only=process.argv[4];
  if(only===undefined){// each seed in its own process, side by side
    const{spawn}=require('child_process');for(const s of['1','2','3','idle']){let out='';const c=spawn(process.execPath,[__filename,nights,crew,s,...(o0.nodepot?['nodepot']:[])]);c.stdout.on('data',d=>out+=d);c.stderr.on('data',d=>out+=d);c.on('close',k=>{console.log(out.trim());if(k)process.exitCode=1})}
  }else if(only==='idle'){console.log('doing nothing:');const g=new Game({seed:5});g.join('a','Idle');night(g,{idle:1});if(g.report.won)throw Error('won by doing nothing')}
  else{console.log('seed',only);let g=new Game({seed:only*7717});for(let i=0;i<crew;i++)g.join('p'+i,'Bot');const m={mirror:new Mirror(JSON.parse(JSON.stringify(g.snap(true))))};
    for(let n=0;n<nights;n++){for(let i=0;i<40;i++){act(g);g.cmd(0,{c:'tech',k:Object.keys(Sim.TECH)[i%5]})}g.cmd(0,{c:'mend'});g=night(g,n?{reload:n===1}:m)}
    console.log('  largest snapshot',m.bytes,'bytes')}
}

// Menus, touch and mouse, saving, and the loop that ties the rules, the drawing and co-op together.
const $=i=>document.getElementById(i),{B,U,TECH,MID,N}=Sim,cv=$('gl');
const ls={get(k){try{return localStorage.getItem('vesper.'+k)}catch(e){return null}},set(k,v){try{localStorage.setItem('vesper.'+k,v);return true}catch(e){return false}}};
let token=ls.get('id');if(!token){token=Math.random().toString(36).slice(2)+Date.now().toString(36);ls.set('id',token)}
let name=ls.get('name')||'';

let g,me=0,mode='title',paused=false,ICON={},room='';
const ui={units:new Set(),sel:0,build:'',ghost:[],aim:null,aiming:false};
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!==undefined)e.textContent=x;return e};
const load=()=>{try{const s=JSON.parse(ls.get('save'));if(s&&s.v===1&&Array.isArray(s.b))return s}catch(e){}return null};
const guest=()=>Net.role==='guest',save=()=>{if(g&&!g.mirror)ls.set('save',JSON.stringify(g))};
const player=()=>g.players.find(p=>p.slot===me)||{strike:0,back:0};
function own(s){g=new Sim.Game(s);const p=g.join(token,name||'Host');me=p.slot;if(me!==0){// the owner of a save is always the host
    g.players=[];g.u=g.u.filter(u=>u.k!=='cmdr');for(const u of g.u)if(u.k!=='truck')u.o=0;g.join(token,name||'Host');me=0}clearSel();lastWave=g.wave;seenRep=g.report&&g.report.id}
let lastWave=0,seenRep=null;

function toast(t,bad){const l=$('toasts');for(const c of l.children)if(c.textContent===t)c.remove();const p=el('p',bad?'bad':'',t);l.append(p);while(l.children.length>3)l.firstChild.remove();setTimeout(()=>p.remove(),bad?4200:3000)}
function send(m){if(guest()){Net.send(m);return}const no=g.cmd(me,m);if(no){toast(no,1);Sound.play('no')}return no}
const clearSel=()=>{ui.units.clear();ui.sel=0;ui.build='';ui.ghost=[];ui.aiming=false;ui.aim=null;dockKey=''};
const mine=()=>g.u.filter(u=>u.o===me);

// ---- dock ----
let dockKey='',actKey='';
const DY=['drill','gen','gun','depot','wall','gate','camp','mortar','arc','fix'];
const price=(a,c)=>{const s=el('small');if(a||!c){s.append(el('i','ic al'),String(a))}if(c)s.append(el('i','ic cr'),String(c));return s};
function card(k,d,fn){const b=el('button','cd');b.dataset.a=d.a;b.dataset.c=d.c;const i=el('img');i.src=ICON[k];i.alt='';b.append(i,el('b','',d.n),price(d.a,d.c));b.onclick=fn;return b}
function afford(){for(const b of document.querySelectorAll('#tray [data-a]'))b.classList.toggle('poor',g.alloy<+b.dataset.a||g.crystal<+b.dataset.c)}
function info(img,title,text){const w=el('div','info');if(img){const i=el('img');i.src=ICON[img];i.alt='';w.append(i)}const t=el('div','tx');t.append(el('b','',title),el('span','',text));w.append(t);return w}
function btn(t,cls,fn,sub){const b=el('button',cls,t);if(sub)b.append(sub);b.onclick=()=>{Sound.init();Sound.play('tap');fn()};return b}
function dock(){
  const p=player(),night=g.phase==='night',b=ui.sel&&g.byId.get(ui.sel);if(ui.sel&&!b)ui.sel=0;
  const troops=mine().filter(u=>u.nm),one=ui.units.size===1&&troops.find(u=>ui.units.has(u.id)),cm=mine().find(u=>u.k==='cmdr'),cmOn=cm&&ui.units.has(cm.id),sq=troops.length&&troops.every(u=>ui.units.has(u.id));
  const ak=[night,cmOn,!!cm,p.back|0,troops.length,g.fallen.length,sq,ui.units.size,Math.ceil(p.strike),ui.aiming,me,g.mendCost()>0&&!night,g.mirror].join();
  if(ak!==actKey){actKey=ak;const a=$('acts');a.textContent='';
    a.append(btn(cm?'Commander':'Back in '+Math.ceil(p.back||0),cmOn?'on':cm?'':'wait',()=>{const c=mine().find(u=>u.k==='cmdr');if(!c)return;if(ui.units.has(c.id)&&ui.units.size===1)View.go(c.x,c.z+1);ui.units.clear();ui.units.add(c.id);if(ui.build||ui.sel)stopBuild()}));
    if(troops.length)a.append(btn('Squad '+troops.length,sq?'on':'',()=>{const l=mine().filter(u=>u.nm);if(l.every(u=>ui.units.has(u.id)))ui.units.clear();else for(const u of l)ui.units.add(u.id);if(ui.build)stopBuild()}));
    if(night)a.append(btn(p.strike>0?'Strike '+Math.ceil(p.strike):'Strike',ui.aiming?'on':p.strike>0?'wait':'',()=>{if(player().strike>0)return;const on=!ui.aiming;stopBuild();ui.aiming=on}));
    else{if(troops.length||g.fallen.length)a.append(btn('Roster','',()=>roster()));if(!g.mirror)a.append(btn('Research','',research));if(g.mendCost()>0)a.append(btn('Repair all','',()=>send({c:'mend'}),undefined));
      if(!g.mirror)a.append(btn('Start night '+g.night,'go',askStart))}}
  const k=ui.aiming?'aim':ui.build?'b'+ui.build:b?['s',b.id,b.l,b.ct>0,b.q.join(),night,g.troops(),g.cap(),Math.ceil(b.hp/20),!!b.fire,b.nr,Math.ceil((b.am||0)/5),b.cr|0].join():one?['u',one.id,one.xp|0,one.kl,Math.ceil(one.hp/8)].join():'cards';
  if(k!==dockKey){const old=dockKey,sc=$('tray').querySelector('.cards');const x=sc&&k[0]===old[0]?sc.scrollLeft:0;dockKey=k;const t=$('tray');t.textContent='';
    if(ui.aiming){const w=info('',"Orbital strike",'Tap where it should land. It arrives after a moment.');w.append(btn('Cancel','b',()=>{ui.aiming=false}));t.append(w)}
    else if(ui.build){const d=B[ui.build],w=info(ui.build,d.n,d.d+(ui.build==='wall'?'':' Touch the ground, slide to line it up, let go to build.'));w.append(btn('Done','b go',stopBuild));t.append(w)}
    else if(b){const d=B[b.k],lab=d.n+(b.k==='core'?'':', level '+b.l),hp=Math.ceil(b.hp)+' of '+g.maxHp(b)+' strength',extra=b.ct>0?'Being built':b.fire?'On fire! Send an Engineer, or build a Repair bay nearby.':d.ammo?'Ammo '+Math.ceil(b.am)+' of '+d.ammo+(b.nr&&night?'. Trucks cannot reach it: add a Gate.':'. '+hp):d.stock?'Ammo crates '+(b.cr|0)+' of '+Math.round(g.stock(b))+', trucks '+(b.k==='core'?1:b.l)+'. '+hp:b.k==='arc'?d.d:b.k==='camp'?g.troops()+' of '+g.cap()+' troops'+(b.q.length?', '+b.q.length+' in training':''):hp,w=info(b.k,lab,extra);
      if(b.k==='camp'&&b.ct<=0){const c=el('div','cards');for(const q of['rifle','heavy','eng'])c.append(card(q,U[q],()=>{Sound.init();if(!send({c:'train',id:b.id,k:q}))Sound.play('tap')}));w.append(c)}
      if(b.k!=='core'){if(b.l<3&&b.ct<=0){const c=Sim.upCost(b),q=btn('Upgrade','b go',()=>send({c:'up',id:b.id}),price(c.a,c.c));q.dataset.a=c.a;q.dataset.c=c.c;w.append(q)}
        const r=g.refund(b);w.append(btn('Sell','b',()=>{send({c:'sell',id:b.id});ui.sel=0},price(r.a,r.c)))}
      w.append(btn('Close','b',()=>{ui.sel=0}));t.append(w)}
    else if(one){const rk=Sim.rankOf(one.xp),tr=Sim.TRAIT[one.tr],w=info(one.k,Sim.RANK[rk][0]+' '+one.nm,U[one.k].n+'. '+(tr?tr.n+': '+tr.d.toLowerCase()+'. ':'')+one.kl+' kills, '+one.nt+(one.nt===1?' night':' nights')+' served. '+Math.ceil(one.hp)+' of '+Math.round(g.uMax(one))+' health.');w.append(btn('Close','b',()=>ui.units.clear()));t.append(w)}
    else{const c=el('div','cards');for(const q of DY)c.append(card(q,B[q],()=>{Sound.init();Sound.play('tap');stopBuild();ui.sel=0;ui.build=q}));t.append(c);c.scrollLeft=x}
  }
  afford()}
function stopBuild(){ui.build='';ui.ghost=[];ui.aiming=false;ui.aim=null}

// ---- readouts ----
const put=(i,t)=>{const e=$(i);if(e.textContent!==t)e.textContent=t},mmss=s=>(s/60|0)+':'+String(s%60|0).padStart(2,'0');
const WAY=['east','south-east','south','south-west','west','north-west','north','north-east'],way=a=>WAY[Math.round(a/(Math.PI/4))%8];
// small icons, pixel by pixel
{const pic=(rows,pal)=>{const c=document.createElement('canvas');c.width=c.height=9;const x=c.getContext('2d');rows.forEach((r,j)=>[...r].forEach((k,i)=>{if(k!=='.'){x.fillStyle=pal[k];x.fillRect(i,j,1,1)}}));return'url('+c.toDataURL()+')'},r=document.documentElement.style;
  r.setProperty('--i-al',pic(['..ooooo..','.olllmmo.','ollmmmmdo','olmmmmddo','ommmmmddo','ommmmdddo','ommddddeo','.oddddeo.','..ooooo..'],{o:'#3a1f2b',l:'#f8d078',m:'#e07f3c',d:'#b85a38',e:'#8c3f36'}));
  r.setProperty('--i-cr',pic(['....o....','...olo...','..ollmo..','.ollmmdo.','.olmmmdo.','.olmmddo.','..ommdo..','...odo...','....o....'],{o:'#102a33',l:'#fbf5e2',m:'#8df0e2',d:'#45c2c4'}));
  r.setProperty('--i-pw',pic(['....ooooo','...ollmo.','..ollmo..','.ollmooo.','.olllmmo.','.ooolmo..','..olmo...','.olmo....','.ooo.....'],{o:'#3a1f2b',l:'#fff0b8',m:'#f2a850'}))}
{const s=$('strip');for(let i=1;i<=Sim.WAVES;i++){const u=el('u');u.style.left=Sim.waveAt(i)/Sim.NIGHT*100+'%';s.prepend(u)}}
let warned=0;
function readouts(){
  put('al',String(g.alloy|0));put('cr',String(g.crystal|0));put('pw',g.dem+'/'+g.sup);$('pwBox').className=g.dem>g.sup?'short':'';
  const night=g.phase==='night';
  if(night){const left=Math.max(0,Math.ceil(Sim.NIGHT-g.t));put('time',mmss(left));const nx=g.wave<Sim.WAVES?Math.max(0,Math.ceil(Sim.waveAt(g.wave+1)-g.t)):0;put('waveT',g.wave<Sim.WAVES?'Wave '+(g.wave+1)+' in '+mmss(nx):'Hold until dawn');$('strip').lastChild.style.width=100-g.t/Sim.NIGHT*100+'%';
    if(nx&&nx<=15&&warned!==g.wave+1){warned=g.wave+1;toast('Wave '+warned+' from the '+g.dirs.map(way).filter((v,i,a)=>a.indexOf(v)===i).join(' and '),1);Sound.play('w')}}
  else{put('time','Night '+g.night);put('waveT','Build in daylight');$('strip').lastChild.style.width='100%';warned=0}
  const cr=$('crew'),on=g.players.filter(p=>p.on),k=on.length>1||room?on.map(p=>p.slot+p.name).join():'';if(cr.dataset.k!==k){cr.dataset.k=k;cr.textContent='';if(k)for(const p of on){const l=el('li','',p.name+(p.slot===me?' (you)':''));l.style.color=View.PCS[p.slot]||'#fff';cr.append(l)}}
  let h='';const has=k=>g.b.some(b=>b.k===k);
  if(guest()&&Net.quiet()>3500)h='Waiting for the host. Their game may be in the background.';
  else if(ui.build||ui.aiming||ui.sel)h='';
  else if(g.night===1&&!ui.quietHint){
    if(!has('drill'))h='Start with a Drill on the orange ore beside the Core. It earns alloy all night.';
    else if(g.b.filter(b=>b.k==='drill').length<2)h='A second Drill pays for itself fast.';
    else if(!has('gen')&&g.dem>=6)h='Turrets and drills need power. Add a Generator.';
    else if(g.b.filter(b=>b.k==='gun').length<2)h='Place two Gun turrets a few steps out from the Core.';
    else if(!has('depot')&&g.b.filter(b=>b.k==='gun').length>2)h='Guns burn through ammo. An Ammo depot adds a truck to keep them loaded.';
    else if(!night&&!g.mirror)h='Ready. Start the night: nothing is mined until you do.';
    else if(night&&g.wave<2&&!has('camp')&&g.t>60)h='Build a Barracks when you can, then train a squad.';
    else if(g.pods.length&&g.stats.pods===0&&g.t<420)h='Supply pod on the map, in blue. Tap Commander, then tap the pod.'}
  if(!h&&night&&!ui.build&&!ui.sel&&!ui.aiming&&g.b.some(b=>b.nr&&b.am<B[b.k].ammo*.7))h='Trucks cannot reach every turret. Swap a wall piece for a Gate.';
  const H=$('hint');if(H.textContent!==h)H.textContent=h;H.hidden=!h}

// ---- map ----
let mapBg=null,mapSeed=null;const mc=$('map').getContext('2d'),MS=224/N;
function minimap(){
  if(mapSeed!==g.seed){mapSeed=g.seed;mapBg=document.createElement('canvas');mapBg.width=mapBg.height=224;const c=mapBg.getContext('2d');c.fillStyle='#2f6168';c.fillRect(0,0,224,224);c.fillStyle='#8a7c98';for(let i=0;i<N*N;i++)if(g.rock[i])c.fillRect(i%N*MS,(i/N|0)*MS,MS+.5,MS+.5);for(const s of g.seams){c.fillStyle=s.k==='a'?'#e9a35c':'#74e3d2';c.beginPath();c.arc((s.x+1)*MS,(s.z+1)*MS,4,0,7);c.fill()}}
  mc.setTransform(.5,0,0,.5,0,0);mc.imageSmoothingEnabled=false;mc.drawImage(mapBg,0,0);mc.fillStyle='#f0e7d3';for(const b of g.b){const s=B[b.k].s*MS;mc.fillRect(b.x*MS,b.z*MS,s,s)}
  for(const e of g.e){const s=e.k==='nest'||e.k==='boss'?13:5;mc.fillStyle='#ff4a6e';mc.fillRect(e.x*MS-s/2,e.z*MS-s/2,s,s)}
  for(const u of g.u){const s=u.k==='cmdr'?10:6;mc.fillStyle=View.PCS[u.o]||'#f5d04a';mc.fillRect(Math.round(u.x*2)*2-s/2,Math.round(u.z*2)*2-s/2,s,s)}
  for(const p of g.pods){mc.fillStyle='#5cc8ff';mc.strokeStyle='#fff';mc.lineWidth=2;mc.beginPath();mc.arc(p.x*MS,p.z*MS,6+2*Math.sin(performance.now()/200),0,7);mc.fill();mc.stroke()}
  if(g.phase==='night'&&g.wave<Sim.WAVES&&Sim.waveAt(g.wave+1)-g.t<40)for(const a of g.dirs){const c=Math.cos(a),s=Math.sin(a),m=100/Math.max(Math.abs(c),Math.abs(s));mc.save();mc.translate(112+c*m,112+s*m);mc.rotate(a);mc.fillStyle=performance.now()%700<400?'#ff4a6e':'#ffd0d8';mc.beginPath();mc.moveTo(-16,0);mc.lineTo(6,-13);mc.lineTo(6,13);mc.fill();mc.restore()}
  const q=[[0,0],[innerWidth,0],[innerWidth,innerHeight],[0,innerHeight]].map(([x,y])=>View.ground(x,y));mc.strokeStyle='#fff';mc.lineWidth=2;mc.beginPath();for(const p of q)mc.lineTo(p.x*MS,p.z*MS);mc.closePath();mc.stroke()}
{const m=$('map');const f=e=>{const r=m.getBoundingClientRect();View.go((e.clientX-r.left)/r.width*N,(e.clientY-r.top)/r.height*N)};m.onpointerdown=e=>{m.setPointerCapture(e.pointerId);f(e)};m.onpointermove=e=>{if(e.buttons)f(e)}}

// ---- touch and mouse ----
const pts=new Map();let gest=null,lastTap={t:0,id:0};
function ghosts(x,y,start){const k=ui.build,p=View.ground(x,y);
  if(k==='wall'){const a=g.spot('wall',p.x,p.z);if(!start)return ui.ghost=[a];const s=gest.from||(gest.from=a),l=[],seen=new Set();let dx=a.x-s.x,dz=a.z-s.z;// an L of wall: along the longer side first, so it never leaves a diagonal gap
      const long=Math.abs(dx)>=Math.abs(dz),steps=[];if(long){for(let i=0;i<=Math.abs(dx);i++)steps.push([s.x+Math.sign(dx)*i,s.z]);for(let i=1;i<=Math.abs(dz);i++)steps.push([a.x,s.z+Math.sign(dz)*i])}else{for(let i=0;i<=Math.abs(dz);i++)steps.push([s.x,s.z+Math.sign(dz)*i]);for(let i=1;i<=Math.abs(dx);i++)steps.push([s.x+Math.sign(dx)*i,a.z])}
      for(const[X,Z]of steps.slice(0,40))if(!seen.has(X+','+Z)){seen.add(X+','+Z);l.push(g.spot('wall',X+.5,Z+.5))}return ui.ghost=l}
  return ui.ghost=[g.spot(k,p.x,p.z)]}
cv.addEventListener('pointerdown',e=>{Sound.init();if(mode!=='play')return;try{cv.setPointerCapture(e.pointerId)}catch(_){}pts.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(pts.size===1){gest={k:'tap',x:e.clientX,y:e.clientY,t:performance.now(),btn:e.button,at:View.ground(e.clientX,e.clientY)};if(ui.build&&e.button===0){gest.k='build';ghosts(e.clientX,e.clientY,1)}
    else if(g.players.filter(p=>p.on).length>1&&!ui.aiming)gest.hold=setTimeout(()=>{if(gest&&gest.k==='tap'){gest.k='done';send({c:'ping',x:gest.at.x,z:gest.at.z})}},550)}
  else if(pts.size===2){clearTimeout(gest&&gest.hold);ui.ghost=[];const[a,b]=[...pts.values()];gest={k:'pinch',d:Math.hypot(a.x-b.x,a.y-b.y),at:View.ground((a.x+b.x)/2,(a.y+b.y)/2)}}});
cv.addEventListener('pointermove',e=>{const p=pts.get(e.pointerId);
  if(!p){if(e.pointerType==='mouse'&&mode==='play'){if(ui.build)ghosts(e.clientX,e.clientY,0);if(ui.aiming)ui.aim=View.ground(e.clientX,e.clientY)}return}
  p.x=e.clientX;p.y=e.clientY;if(!gest)return;
  if(gest.k==='pinch'&&pts.size===2){const[a,b]=[...pts.values()],d=Math.hypot(a.x-b.x,a.y-b.y)||1;View.zoom(gest.d/d);gest.d=d;View.pan(0,0);const n=View.ground((a.x+b.x)/2,(a.y+b.y)/2);View.pan(gest.at.x-n.x,gest.at.z-n.z)}
  else if(gest.k==='build')ghosts(e.clientX,e.clientY,1);
  else if(gest.k==='tap'&&Math.hypot(e.clientX-gest.x,e.clientY-gest.y)>9){clearTimeout(gest.hold);gest.k='pan'}
  if(gest.k==='pan'){const n=View.ground(e.clientX,e.clientY);View.pan(gest.at.x-n.x,gest.at.z-n.z)}});
function up(e){if(!pts.delete(e.pointerId))return;const q=gest;if(q)clearTimeout(q.hold);if(pts.size){gest={k:'done'};return}gest=null;if(!q||e.type==='pointercancel'){ui.ghost=[];return}
  if(q.k==='build'){const l=ui.ghost;ui.ghost=[];const k=ui.build;let ok=0,why='';for(const s of l)if(s.ok){const n=send({c:'build',k,x:s.x+s.s/2,z:s.z+s.s/2});if(n)break;ok++}else why=s.why;if(!ok&&why){toast(why,1);Sound.play('no')}else if(ok&&k!=='wall'&&k!=='gun'&&k!=='drill')stopBuild()}
  else if(q.k==='tap')tap(e.clientX,e.clientY,q.btn)}
cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);cv.oncontextmenu=e=>e.preventDefault();
function tap(x,y,button){const p=View.ground(x,y);
  if(ui.aiming){ui.aiming=false;ui.aim=null;send({c:'strike',x:p.x,z:p.z});return}
  if(button!==2){let best=null,bd=28;for(const u of mine()){const v=View.pos(u.id)||u,s=View.screen(v.x,.6,v.z),d=Math.hypot(s.x-x,s.y-y);if(d<bd){bd=d;best=u}}
    if(best){const now=performance.now();if(lastTap.id===best.id&&now-lastTap.t<380){for(const u of mine())if(u.k===best.k)ui.units.add(u.id)}else if(ui.units.has(best.id)&&ui.units.size>1)ui.units.delete(best.id);else{if(best.k==='cmdr'||[...ui.units].some(i=>{const u=g.u.find(q=>q.id===i);return u&&u.k==='cmdr'}))ui.units.clear();ui.units.add(best.id)}lastTap={t:now,id:best.id};ui.sel=0;Sound.play('tap');return}
    // the tile under the finger, or the taller part of a building standing just below it
    for(const h of[0,.8]){const q=h?View.ground(x,y+h*18):p,id=g.occ[(q.z|0)*N+(q.x|0)];if(q.x>0&&q.z>0&&q.x<N&&q.z<N&&id&&(!ui.units.size||g.byId.get(id).k!=='wall')){ui.sel=ui.sel===id?0:id;Sound.play('tap');return}}}
  if(ui.sel){ui.sel=0;return}
  if(ui.units.size){send({c:'move',ids:[...ui.units],x:p.x,z:p.z});View.event(['go',p.x,p.z,me]);Sound.play('go')}}
cv.addEventListener('wheel',e=>{e.preventDefault();if(mode==='play')View.zoom(Math.exp(e.deltaY*.0012))},{passive:false});
for(const t of['gesturestart','dblclick'])document.addEventListener(t,e=>e.preventDefault());
const keys={};addEventListener('keydown',e=>{if(/INPUT|TEXTAREA/.test(e.target.tagName))return;keys[e.key.toLowerCase()]=1;if(e.key==='Escape'&&mode==='play'){if(!$('dlg').hidden)closeDlg();else if(ui.build||ui.aiming||ui.sel){stopBuild();ui.sel=0}else menu()}});addEventListener('keyup',e=>{keys[e.key.toLowerCase()]=0});addEventListener('blur',()=>{for(const k in keys)keys[k]=0});

// ---- dialogs ----
let dlgClose=null;
function dlg(title,build,onclose){const b=$('dBody');b.textContent='';if(title)b.append(el('h2','',title));build(b);$('dlg').hidden=false;dlgClose=onclose||null;b.parentNode.scrollTop=0}
function closeDlg(){$('dlg').hidden=true;const f=dlgClose;dlgClose=null;if(f)f()}
$('dlg').onclick=e=>{if(e.target===$('dlg')&&mode==='play')closeDlg()};
const row=(...b)=>{const r=el('div','row');r.append(...b);return r},para=(t,c)=>el('p',c||'',t);
function line(t,sub,right,fn){const b=el(fn?'button':'div');const s=el('span','',t);if(sub)s.append(el('small','',sub));b.append(s);if(right!==undefined)b.append(el('b','',right));if(fn)b.onclick=()=>{Sound.init();Sound.play('tap');fn()};return b}
const askStart=()=>dlg('Night '+g.night,b=>{const guns=g.b.filter(q=>B[q.k].dmg&&q.k!=='core').length;b.append(para('Fourteen waves over 30 minutes. Keep the Core standing until dawn. Your progress is saved as you go, so you can stop and come back.'));if(!guns)b.append(para('You have no turrets yet.','err'));b.append(row(btn('Start','go',()=>{closeDlg();send({c:'start'});save()}),btn('Not yet','quiet',closeDlg)))});
function research(){dlg('Research',b=>{b.append(para('You have '+g.salvage+' salvage. Earn it by surviving waves, collecting pods and destroying nests.'));const l=el('div','ls');for(const k in TECH){const v=g.tech[k],c=Sim.techCost(v),max=v>=Sim.TMAX,q=line(TECH[k].n+'  '+v+'/'+Sim.TMAX,TECH[k].d,undefined,max?null:()=>{if(!send({c:'tech',k}))research()});if(g.salvage<c)q.classList.add('poor');q.append(el('b','pr',max?'Done':String(c)));l.append(q)}b.append(l,row(btn('Done','go',closeDlg)))})}
function roster(back){dlg('Roster',b=>{const l=el('div','ls'),live=g.u.filter(u=>u.nm).sort((a,b)=>b.xp-a.xp);if(!live.length&&!g.fallen.length)b.append(para('No soldiers yet. Build a Barracks and train some. Anyone who dies stays dead.'));
    for(const u of live)l.append(line(Sim.RANK[Sim.rankOf(u.xp)][0]+' '+u.nm,U[u.k].n+(Sim.TRAIT[u.tr]?', '+Sim.TRAIT[u.tr].n.toLowerCase():'')+', '+u.nt+(u.nt===1?' night':' nights'),u.kl+(u.kl===1?' kill':' kills')));b.append(l);
    if(g.fallen.length){b.append(el('h2','sub','The fallen'));const f=el('div','ls');for(const q of g.fallen)f.append(line(q.rk+' '+q.nm,(U[q.k]?U[q.k].n:'')+', '+q.kl+(q.kl===1?' kill':' kills')+'. Lost on night '+q.n+' to '+q.by,''));b.append(f)}b.append(row(btn('Done','go',back||closeDlg)))})}
function report(r){const w=r.won;dlg(w?'Dawn':'The Core fell',b=>{b.append(para(w?'Night '+r.night+' is over and the outpost stands. The next one will be harder.':'What is left of the outpost is still yours. Patch it up and try night '+r.night+' again.'));const l=el('div','ls');l.append(line('Waves survived','',r.waves+' of '+Sim.WAVES),line('Enemies killed','',String(r.kills)),line('Pods and nests','',r.pods+' and '+r.nests),line('Buildings lost','',String(r.lost)),line('Soldiers lost','',String(r.dead||0)),line('Salvage earned',guest()?'Also added to your own outpost':'','+'+r.gain));b.append(l,row(btn('Back to the outpost','go',closeDlg)))})}
function menu(){dlg('Paused',b=>{if(guest()||Net.guests)b.firstChild.textContent='Menu';const l=el('div','ls');
    if(!guest())l.append(line('Play with friends',room?'Code '+room+', '+Net.guests+' joined':'Up to four players',room?'Open':'Off',invite));
    l.append(line('Sound','',Sound.on?'On':'Off',()=>{Sound.toggle();menu()}),line('Roster','Your soldiers, and those you lost','',()=>roster(menu)),line('How to play','','',how));
    if(!guest()){l.append(line('Backup','Move your outpost to another phone','',backup));if(g.phase==='night')l.append(line('Give up this night','Keeps what still stands','',()=>dlg('Give up the night?',b=>{b.append(para('It counts as a loss. Your remaining buildings stay.'),row(btn('Give up','go',()=>{send({c:'retreat'})}),btn('Keep fighting','quiet',closeDlg)))})));
      l.append(line('New outpost','A different planet surface, from nothing','',()=>dlg('Abandon this outpost?',b=>{b.append(para('This erases the whole outpost and its research. It cannot be undone.'),row(btn('Erase and start again','go',()=>{Net.close();room='';own(null);save();View.go(MID,MID+2);closeDlg()}),btn('Keep it','quiet',closeDlg)))})))}
    b.append(l,row(btn('Resume','go',closeDlg),btn(guest()?'Leave':'Title screen','quiet',()=>{if(!guest())save();closeDlg();leave()})))})}
function how(){dlg('How to play',b=>{for(const[t,d]of[['Move around.','Drag to look, pinch to zoom, or tap the map.'],['Build.','Tap a building, then touch the ground, slide to line it up, and let go. Drag to draw walls.'],['Command.','Tap Commander or Squad, then tap where they should go. They shoot by themselves. Double tap a soldier to pick all of that kind.'],['Power.','If you use more than you make, turrets and drills slow down.'],['Ammo.','Guns and mortars run dry. Trucks drive ammo out from the Core and from Ammo depots, but they cannot climb walls: leave a Gate. A yellow bar is ammo running low, a flashing red bar is empty.'],['Fire.','Badly hit buildings burn and fire spreads. Engineers and Repair bays put it out. A lost depot explodes, so keep it away from everything else.'],['Soldiers.','Each has a name, a trait and a rank that grows. Death is permanent. Mortars and strikes hurt your own troops too.'],['Pods and nests.','Send troops to blue pods for supplies. Destroy red nests to stop their swarm.'],['Strike.','A heavy orbital blast, ready every 90 seconds.'],['Between nights.','Build, repair and research for as long as you like. The outpost stays as you leave it.']]){const p=el('p');p.append(el('b','',t+' '),d);b.append(p)}b.append(row(btn('Back','go',menu)))})}
function backup(){dlg('Backup',b=>{const t=el('textarea');t.id='fBack';t.setAttribute('aria-label','Backup text');t.value=btoa(unescape(encodeURIComponent(JSON.stringify(g))));const m=para('Copy this text somewhere safe, or paste one from another phone and restore it.');b.append(m,t,row(btn('Copy','alt',async()=>{try{await navigator.clipboard.writeText(t.value);m.textContent='Copied.'}catch(e){t.focus();t.select()}}),btn('Restore','alt',()=>{try{const s=JSON.parse(decodeURIComponent(escape(atob(t.value.trim()))));if(s.v!==1||!Array.isArray(s.b)||!s.b.every(q=>Object.hasOwn(B,q.k))||typeof s.seed!=='number')throw 0;own(s);save();closeDlg();toast('Outpost restored')}catch(e){m.textContent='That is not a Vesper backup.';m.className='err'}}),btn('Back','quiet',menu)))})}
function nameField(b){const l=el('label','','Your name');l.htmlFor='fName';const i=el('input');i.id='fName';i.maxLength=14;i.value=name;i.autocomplete='off';b.append(l,i);return()=>{name=i.value.trim()||name||'Player';ls.set('name',name)}}
function invite(){
  if(!room){dlg('Play with friends',b=>{b.append(para('Friends join your outpost from their own phones. Keep this game open: it runs on your phone.'));const keep=nameField(b);b.append(row(btn('Get a code','go',()=>{keep();const p=player();p.name=name;b.append(para('Opening the outpost'));openRoom()}),btn('Back','quiet',menu)))});return}
  dlg('Play with friends',b=>{const link=location.href.split(/[?#]/)[0]+'?join='+room;b.append(para('Friends open the game, tap Join a friend and enter:'),el('div','code',room));const m=para('Or send them a link. It works while your game is open.');b.append(m,row(btn('Send link','go',async()=>{try{if(navigator.share)await navigator.share({title:'Outpost Vesper',text:'Join my outpost. Code '+room,url:link});else{await navigator.clipboard.writeText(link);m.textContent='Link copied.'}}catch(e){if(e.name!=='AbortError')m.textContent=link}}),btn('Close the outpost','quiet',()=>{Net.close();for(const p of[...g.players])if(p.slot)g.drop(p.slot,true);room='';menu()}),btn('Done','quiet',closeDlg)))})}
function openRoom(){Net.host({open(c){const first=!room;room=c;if(first)invite()},fail(t){room='';toast(t,1);menu()},
  join(tk,n){if(tk===token)return null;const p=g.join(tk,String(n||'Player'));if(!p)return null;toast(p.name+' has joined');return p.slot},
  leave(s){const p=g.players.find(q=>q.slot===s);if(p)toast(p.name+' has left');g.drop(s)},cmd:(s,m)=>g.cmd(s,m),full:()=>g.snap(true)})}
function joinDlg(pre=''){dlg('Join a friend',b=>{const keep=nameField(b),l=el('label','','Five letter code');l.htmlFor='fCode';const i=el('input');i.id='fCode';i.maxLength=5;i.autocomplete='off';i.autocapitalize='characters';i.spellcheck=false;i.value=pre;const m=para('');b.append(l,i,m);
  const go=btn('Join','go',()=>{const c=i.value.toUpperCase().replace(/[^A-Z]/g,'');if(c.length!==5){m.textContent='The code has five letters.';m.className='err';return}keep();go.disabled=true;m.className='';m.textContent='Looking for the outpost';
    Net.join(c,{token,name},{start(s,snap){me=s;g=new Sim.Mirror(snap);clearSel();seenRep=g.report&&g.report.id;lastWave=g.wave;if(mode!=='play')enter()},snap(s){if(g.mirror)g.apply(s)},no(t){toast(t,1);Sound.play('no')},state(t){if(t&&mode==='play')toast(t,1)},fail(t){if(mode==='play'){leave();dlg('Disconnected',b=>b.append(para(t),row(btn('OK','go',closeDlg))))}else{m.textContent=t;m.className='err';go.disabled=false}}})});
  b.append(row(go,btn('Cancel','quiet',()=>{Net.close();closeDlg()})))})}

// ---- getting in and out ----
function titleInfo(){const s=load();$('tInfo').textContent=s?(s.phase==='night'?'Night '+s.night+' in progress, '+mmss(Sim.NIGHT-s.t)+' to dawn.':'Night '+s.night+' is next. '+(s.b.length-1)+' buildings standing.'):'Build a fortress on a hostile planet. Hold it for thirty minutes, until dawn. Whatever still stands is yours to build on.'}
function enter(){mode='play';$('title').hidden=true;$('dlg').hidden=true;$('hud').hidden=false;dockKey=actKey='';View.dist=innerWidth<innerHeight?25:21;View.go(MID,MID+2);const c=mine().find(u=>u.k==='cmdr');if(c)ui.units.add(c.id)}
function leave(){Net.close();room='';mode='title';own(load());$('hud').hidden=true;$('title').hidden=false;titleInfo()}
$('play').onclick=()=>{Sound.init();Sound.play('tap');enter()};$('toJoin').onclick=()=>{Sound.init();joinDlg()};$('menuB').onclick=()=>{Sound.init();Sound.play('tap');menu()};

// ---- the loop ----
let last=0,acc=0,slowT=0,castT=0,saveT=0,avg=16,frames=0,evOut=[],speed=1;
function loop(t){requestAnimationFrame(loop);const raw=t-last;last=t;const dt=Math.min(.1,raw/1000);if(raw<200)avg+=(raw-avg)*.02;
  paused=mode!=='play'||!$('dlg').hidden&&!guest()&&!Net.guests;
  if(mode==='title'){View.focus.x=MID+Math.sin(t/9000)*2.5;View.focus.z=MID+3+Math.cos(t/11000)*1.5;View.dist=innerWidth<innerHeight?25:19}
  if(!g.mirror&&!paused){acc=Math.min(.3,acc+dt*speed);while(acc>=.05){acc-=.05;g.step(.05)}}
  const evs=g.ev.splice(0),far=e=>Math.hypot(e[1]-View.focus.x,e[2]-View.focus.z)>View.dist*.9;
  for(const e of evs){if(e[0]==='T'){toast(e[1]);continue}View.event(e);if(typeof e[1]!=='number'||e.length<3||'og'.includes(e[0])||!far(e))Sound.play(e[0],e)}
  if(!g.mirror){if(Net.guests){evOut.push(...evs);castT+=dt;if(castT>.095){castT=0;const s=g.snap(false);s.gone=g.gone;g.gone=[];s.ev=evOut.slice(0,160);evOut=[];Net.cast(s)}}else{g.gone=[];evOut=[]}
    if(mode==='play'&&(saveT+=dt)>8){saveT=0;save()}}
  if(mode==='play'){const v=dt*View.dist*.9;if($('dlg').hidden)View.pan(((keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0))*v,((keys.s||keys.arrowdown?1:0)-(keys.w||keys.arrowup?1:0))*v);
    for(const id of ui.units)if(!g.u.some(u=>u.id===id))ui.units.delete(id);
    if((slowT+=dt)>.12){slowT=0;readouts();dock();minimap()}
    if(g.report&&g.report.id!==seenRep){seenRep=g.report.id;if(guest()){const s=load()||new Sim.Game().toJSON();if(ls.get('got')!==seenRep){s.salvage+=g.report.gain|0;ls.set('save',JSON.stringify(s));ls.set('got',seenRep)}}else save();clearSel();report(g.report)}}
  Sound.mood(g.phase!=='night'||mode!=='play'?'calm':g.e.filter(e=>e.k!=='nest').length>8?'fight':'watch');Sound.tick();
  View.draw(g,dt,mode==='play'?ui:{units:new Set()});
  if(++frames>240&&avg>27){frames=0;avg=16;View.lower()}}
function resize(){View.size(innerWidth,innerHeight)}
addEventListener('resize',resize);addEventListener('orientationchange',()=>setTimeout(resize,250));
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(mode==='play')save();pts.clear();gest=null;ui.ghost=[]}else{avg=16;frames=0;Sound.init()}});addEventListener('pagehide',()=>{if(mode==='play')save()});
View.init(cv);ICON=View.icons([...Sim.BK,'rifle','heavy','eng']);own(load());resize();titleInfo();$('title').hidden=false;$('load').remove();requestAnimationFrame(t=>{last=t;loop(t)});
{const j=new URLSearchParams(location.search).get('join');if(j){history.replaceState(null,'',location.pathname+(location.hostname==='localhost'?location.search.replace(/[?&]join=\w*/,'').replace(/^&/,'?'):''));joinDlg(j.toUpperCase().replace(/[^A-Z]/g,'').slice(0,5))}}
if(location.hostname==='localhost')window.DEV={Sim,get g(){return g},ui,View,Net,set speed(v){speed=v},set avg(v){avg=v}};
if('serviceWorker'in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).catch(()=>{});

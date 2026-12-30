// Co-op. The host runs the game; guests send orders and get snapshots. Phones talk directly (WebRTC);
// PeerJS's free public server is only used to introduce them by code.
const Net=(()=>{
  const ABC='ACDEFHJKLMNPQRTUVWXY',PRE='vesper-outpost-1-',local=location.hostname==='localhost'&&new URLSearchParams(location.search).get('peer');
  const opts=local?{host:'localhost',port:+local,path:'/',secure:false,config:{iceServers:[]}}:{};
  let peer=null,code='',conns=new Map(),up=null,role='',lastIn=0,tries=0,cb={},closing=false,timer=0;
  const newCode=()=>{const a=crypto.getRandomValues(new Uint32Array(5));return[...a].map(v=>ABC[v%ABC.length]).join('')};
  function close(){closing=true;clearTimeout(timer);for(const c of conns.keys())try{c.close()}catch(e){}conns.clear();if(peer)try{peer.destroy()}catch(e){}peer=null;up=null;role='';code='';closing=false}
  // cb: open(code) fail(text) join(token,name)->slot|null leave(slot) cmd(slot,m) full()
  function host(h,want){close();cb=h;role='host';code=want||newCode();const me=peer=new Peer(PRE+code,opts);let opened=false;
    me.on('open',()=>{opened=true;if(peer===me)cb.open(code)});
    me.on('connection',c=>{
      c.on('data',m=>{if(!m||typeof m!=='object')return;
        if(m.j){if(conns.has(c)||typeof m.j.token!=='string'||m.j.token.length>40)return;for(const[o,s]of conns)if(s.token===m.j.token){conns.delete(o);o.close()}
          const slot=cb.join(m.j.token,m.j.name);if(slot===null){c.send({no:'That outpost already has four players.'});setTimeout(()=>c.close(),500);return}
          conns.set(c,{slot,token:m.j.token,n:0,at:Date.now()});c.send({you:slot,s:cb.full()})}
        else if(m.c){const s=conns.get(c);if(!s)return;const now=Date.now();if(now-s.at>1000){s.at=now;s.n=0}if(s.n++>60)return;const no=cb.cmd(s.slot,m);if(no&&c.open)c.send({no})}});
      const bye=()=>{const s=conns.get(c);if(s&&conns.delete(c))cb.leave(s.slot)};c.on('close',bye);c.on('error',bye);c.on('iceStateChanged',s=>{if(s==='failed'||s==='closed')bye()})});
    me.on('disconnected',()=>{if(peer===me&&!closing)timer=setTimeout(()=>{if(peer===me&&!me.destroyed&&me.disconnected)me.reconnect()},2500)});
    me.on('error',e=>{if(peer!==me)return;if(e.type==='unavailable-id'){if(want&&tries++<4){timer=setTimeout(()=>host(h,want),4000);return}host(h);return}if(e.type==='peer-unavailable')return;if(!me.open&&!conns.size&&!opened){const f=cb.fail;close();f(e.type==='browser-incompatible'?'This browser cannot do co-op.':'Could not reach the matchmaking service. Check your connection.')}})}
  // cb: start(slot,snap) snap(s) no(text) state(text) fail(text)
  function join(cd,who,h){close();cb=h;role='guest';code=cd;tries=0;dial(who)}
  function dial(who){
    if(peer)try{peer.destroy()}catch(e){}const me=peer=new Peer(opts);let ok=false;clearTimeout(timer);
    const again=why=>{if(peer!==me||role!=='guest')return;up=null;clearTimeout(timer);if(++tries>14||!ok&&tries>2&&!lastIn){const f=cb.fail;close();lastIn=0;f(why);return}cb.state('Reconnecting to the host');timer=setTimeout(()=>dial(who),2500)};
    timer=setTimeout(()=>again('No answer. Some mobile networks block direct connections: try joining the same Wi-Fi.'),14000);
    me.on('open',()=>{const c=me.connect(PRE+code,{reliable:true});
      c.on('open',()=>c.send({j:who}));
      c.on('data',m=>{if(peer!==me)return;lastIn=Date.now();if(m.s&&m.you!==undefined){ok=true;tries=0;clearTimeout(timer);up=c;cb.state('');cb.start(m.you,m.s)}else if(m.no){if(!ok){const f=cb.fail;close();f(m.no)}else cb.no(m.no)}else if(m.bye){const f=cb.fail;close();lastIn=0;f('The host closed the outpost.')}else if(ok)cb.snap(m)});
      c.on('close',()=>again('Lost the host.'))});
    me.on('error',e=>{if(e.type==='peer-unavailable'){if(ok||lastIn)again('The host has gone.');else{const f=cb.fail;close();f('No outpost with that code. Check the letters, and that the host has the game open.')}}else again('Could not reach the matchmaking service. Check your connection.')})}
  // coming back from another app: the introduction server drops sleeping phones
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&peer&&!peer.destroyed&&peer.disconnected&&role==='host')try{peer.reconnect()}catch(e){}});
  return{host,join,close:()=>{if(role==='host')for(const c of conns.keys())if(c.open)c.send({bye:1});if(role==='host'&&conns.size){const p=peer;role='';setTimeout(()=>{if(peer===p)close()},300)}else close();lastIn=0},send(m){if(up&&up.open)up.send(m)},cast(m){for(const c of conns.keys())if(c.open)c.send(m)},
    get role(){return role},get code(){return code},get guests(){return conns.size},quiet:()=>role==='guest'&&up?Date.now()-lastIn:0,ABC};
})();

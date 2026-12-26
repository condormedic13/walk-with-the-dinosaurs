// Multiplayer. One player hosts and shares a code; friends connect straight to them (WebRTC, introduced by the PeerJS broker).
// Every dinosaur has one owner whose computer moves it. Playing with a dinosaur makes it yours, unless a friend is busy with it.
const NET={on:false,host:false,id:0,players:new Map(),names:{},peer:null,code:'',t:0,n:0,next:1};
// STUN finds a direct path between two homes; TURN and then our own relay (api/relay.js) are used when there is none
const PEER_OPTS={debug:0,config:{iceServers:[{urls:['stun:stun.l.google.com:19302','stun:stun1.l.google.com:19302','stun:stun.cloudflare.com:3478']},{urls:['turn:eu-0.turn.peerjs.com:3478','turn:us-0.turn.peerjs.com:3478','turn:us-0.turn.peerjs.com:3478?transport=tcp'],username:'peerjs',credential:'peerjsp'}]}},DIRECT_MS=8000;
const NV=1,PFX='walkdino-',MAXP=8,PCOL=[0xe2371d,0x1f8fe0,0xffb52e,0x8d4fd0,0x2fa866,0xff6fa8,0x12b5b0,0xf0f0f0],BUSY=['ridden','pet','chase','return','eat'];
const netClean=(s,n)=>String(s??'').replace(/[\u0000-\u001f\u007f<>]/g,'').replace(/\s+/g,' ').trim().slice(0,n),num=(v,a,b,z=0)=>Number.isFinite(v)?clamp(v,a,b):z,r2=v=>Math.round((v||0)*100)/100;
const nid=d=>d.nid??=d.wild?'w'+Math.random().toString(36).slice(2,10):(d.baby?'b:':'c:')+d.key,byNid=i=>dinos.find(d=>nid(d)==i);
const everyone=()=>[player.pos,...[...NET.players.values()].filter(p=>p.seen).map(p=>p.pos)];
const busy=d=>!!d.ro&&BUSY.includes(d.state);
function take(d){if(!d.ro)return true;if(busy(d))return false;own(d);return true}
function own(d){d.ro=false;d.own=NET.id;d.ep=(d.ep||0)+1;d.nt=null;d.want=0;d.vy=0;d.hop=0;d.spin=0;d.flopT=0;d.jawT=0;d.lowT=0;d.chant=0;d.pitch=d.bank=0;d.turning=0;d.state='idle';d.t=2;d.follow=0;d.home={x:d.pos.x,z:d.pos.z}}
function drop(d){ // a friend has this dinosaur now
 if(ride===d){ride=null;player.pos.y=height(player.pos.x,player.pos.z)}if(petting===d)petting=null;if(toy.by===d){toy.by=null;toy.state='hand'}for(const f of fruits)if(f.by===d)f.by=null;d.ro=true}

// ---------- friends' explorers ----------
function makeExplorer(p){
 const col=PCOL[p.id%PCOL.length],g=new THREE.Group(),body=new THREE.Group(),sk=[0xb9784f,0xe8b48c,0x7d4a2c,0xd39a6a][p.id%4],b=new Build();
 b.add(cyl(.2,.17,.52,9),col,[0,1.1,0],[0,0,0],[1.15,1,.75]);b.add(cyl(.18,.2,.14,9),0x6b5230,[0,.84,0],[0,0,0],[1.1,1,.8]);b.add(cyl(.07,.07,.1,7),sk,[0,1.4,0]);b.add(ico(.17,2),sk,[0,1.57,0],[0,0,0],[.95,1.08,1]);
 for(const s of[-1,1]){b.add(ico(.026,1),0x1b120c,[s*.065,1.6,-.155]);b.add(ico(.035,1),0xf09a86,[s*.1,1.535,-.13],[0,0,0],[1,.7,.5])}b.add(ico(.03,1),sk,[0,1.56,-.175]);
 b.add(cyl(.3,.31,.03,14),0xc9ab6b,[0,1.67,0]);b.add(cyl(.15,.18,.15,12),0xc9ab6b,[0,1.75,0]);b.add(cyl(.181,.184,.045,12),col,[0,1.7,0]);b.add(ico(.18,1),0x7a5a34,[0,1.14,.2],[0,0,0],[.95,1.2,.6]);body.add(mesh(b.geo()));
 const limb=(x,y,len,r,c1,c2,foot)=>{const l=new THREE.Group(),q=new Build();q.add(cyl(r,r*.85,len,7),c1,[0,-len/2,0]);foot?q.add(ico(.095,1),c2,[0,-len-.02,-.05],[0,0,0],[.85,.6,1.5]):0;l.add(mesh(q.geo()));if(!foot){const h=new Build();h.add(ico(.055,1),c2,[0,-len-.02,0]);l.add(l.hand=mesh(h.geo()))}l.position.set(x,y,0);body.add(l);return l};
 p.legs=[-1,1].map(s=>limb(s*.1,.8,.72,.085,0x8f7544,0x4a3320,1));p.arms=[-1,1].map(s=>limb(s*.26,1.3,.5,.055,col,sk,0));g.add(body);p.body=body;
 const c=document.createElement('canvas');c.width=512;c.height=96;const x=c.getContext('2d');x.font='800 52px Nunito,sans-serif';const w=Math.min(500,x.measureText(p.name).width+48);x.fillStyle='rgba(16,42,32,.82)';x.beginPath();x.roundRect(256-w/2,6,w,84,26);x.fill();x.fillStyle='#fff';x.textAlign='center';x.textBaseline='middle';x.fillText(p.name,256,50,460);
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;p.tag=new THREE.Sprite(new THREE.SpriteMaterial({map:t,depthWrite:false,transparent:true}));p.tag.scale.set(1.9,.356,1);p.tag.position.y=2.2;g.add(p.tag);
 p.toys={};for(const k in TOYS){const m=new THREE.Mesh(TOYS[k].m.geometry,TOYS[k].m.material);m.castShadow=true;m.visible=false;scene.add(m);p.toys[k]=m}p.fr=[0,1,2].map(()=>{const m=mesh(fruitGeo);m.visible=false;scene.add(m);return m});
 g.visible=false;scene.add(g);p.g=g;p.pos=new V3();p.yaw=0;p.walk=0;p.sp=0;p.toyPos=new V3()}
// same glove as your own hand, one on each arm, once the model has loaded
function dressHands(p){if(p.gloves||!MODELS.hand)return;p.gloves=p.arms.map((l,i)=>{const h=new THREE.Group(),g=makeGlove(.07);h.position.y=-.557;h.rotation.x=-Math.PI/2;h.scale.x=i?1:-1;h.add(g);l.add(h);l.hand.visible=false;g.rotation.z=Math.PI*1.5;g.children[0].castShadow=true;return g});
 p.snack=mesh(fruitGeo);p.snack.scale.setScalar(.42);p.snack.visible=false;scene.add(p.snack)}
function addPlayer(id,name){if(NET.players.has(id)||id===NET.id)return NET.players.get(id);const p={id,name:netClean(name,14)||'Explorer',seen:false,s:null};makeExplorer(p);NET.players.set(id,p);friendsUI();return p}
function dropPlayer(id){const p=NET.players.get(id);if(!p)return;scene.remove(p.g);p.tag.material.map.dispose();p.g.traverse(o=>{if(o.isMesh&&!o.shared)o.geometry.dispose()});if(p.gloves){for(const g of p.gloves){g.skeleton.dispose();g.children[0].material.dispose()}scene.remove(p.snack)}for(const k in p.toys)scene.remove(p.toys[k]);for(const m of p.fr)scene.remove(m);NET.players.delete(id);friendsUI();return p}
function movePlayer(p,dt){
 const s=p.s;if(!s)return;const k=1-Math.exp(-dt*11),far=Math.hypot(s.x-p.pos.x,s.z-p.pos.z)>9||!p.seen,ox=p.pos.x,oz=p.pos.z;p.seen=true;
 if(far)p.pos.set(s.x,s.y,s.z);else{p.pos.x=lerp(p.pos.x,s.x,k);p.pos.y=lerp(p.pos.y,s.y,k);p.pos.z=lerp(p.pos.z,s.z,k)}p.yaw+=angDiff(s.yaw,p.yaw)*k;
 p.sp=lerp(p.sp,far||!dt?0:Math.hypot(p.pos.x-ox,p.pos.z-oz)/dt,Math.min(1,dt*8));p.walk+=dt*Math.min(p.sp*2.1,13);
 const d=s.ride?byNid(s.ride):null,sit=!!(d&&d.saddle);p.g.visible=true;
 if(sit){const f=d.frames[d.saddleRing];d.root.updateMatrixWorld(true);T1.copy(f.p).addScaledVector(f.u,f.ry);d.pose.localToWorld(T1);p.g.position.set(T1.x,T1.y-.72,T1.z);p.g.rotation.y=d.yaw+Math.PI;p.pos.copy(d.pos)}else{p.g.position.copy(p.pos);p.g.rotation.y=p.yaw}
 const A=sit?0:Math.min(1,p.sp/4)*.75,w=Math.sin(p.walk)*A;p.legs.forEach((l,i)=>{l.rotation.x=sit?1.15:(i?-w:w);l.rotation.z=sit?(i?.75:-.75):0});
 p.arms[0].rotation.x=sit?.8:-w;p.arms[1].rotation.x=s.pet?1.35+Math.sin(time*7)*.25:s.wind?-2.4:s.toy[0]=='hand'?1.05+w*.3:w;p.body.position.y=sit?0:Math.abs(Math.sin(p.walk))*A*.05;p.tag.scale.setScalar(1);{const q=clamp(p.g.position.distanceTo(camera.position)/9,1,5);p.tag.scale.set(1.9*q,.356*q,1);p.tag.position.y=2.05+.18*q}
 for(const q in p.toys)p.toys[q].visible=false;dressHands(p);const G=p.gloves?.[1],held=s.toy[0]=='hand'&&!s.pet;if(G){moveGlove(G,dt,held&&s.item!='fruit'&&s.toy[1],s.pet?0:s.item=='fruit'?Math.PI:Math.PI*1.5);p.snack.visible=s.item=='fruit'&&!s.pet}const[st,kind,tx,ty,tz,by]=s.toy,m=p.toys[kind];
 if(G&&p.snack.visible){p.g.updateMatrixWorld(true);p.snack.position.set(.3,-.72,-1.6).add(T1.set(...GLOVE_AT)).multiplyScalar(G.k).applyMatrix4(G.matrixWorld)}
 if(m){m.scale.setScalar(1);const o=st=='mouth'&&byNid(by);if(o){o.head.localToWorld(T1.set(0,-.17,.78));p.toyPos.copy(T1);m.quaternion.copy(o.root.quaternion)}else if(st=='hand'){p.g.updateMatrixWorld(true);p.arms[1].localToWorld(p.toyPos.set(0,-.6,-.03));if(G){gripToy(m,G,kind);m.scale.setScalar(.42*G.k/GLOVE_K);p.toyPos.copy(m.position)}}else{T1.set(tx,ty,tz);p.toyPos.distanceTo(T1)>14?p.toyPos.copy(T1):p.toyPos.lerp(T1,1-Math.exp(-dt*16));m.rotation.y+=dt*9;if(kind!='disc')m.rotation.x+=dt*7}
  m.visible=st!='hand'||s.item!='fruit'&&!(G&&s.pet);m.position.copy(p.toyPos)}
 p.fr.forEach((q,i)=>{const f=s.fr[i];q.visible=!!f;if(f)q.position.lerp(T1.set(...f),q.position.distanceTo(T1)>14?1:k)})}

// ---------- dinosaurs moved by a friend ----------
function netStep(d,dt){
 const s=d.nt;if(!s){d.speed=0;d.S=0;return}const p=d.pos,k=1-Math.exp(-dt*9),lead=.1,x=s.x+Math.sin(s.yaw)*s.sp*lead,z=s.z+Math.cos(s.yaw)*s.sp*lead;
 if(Math.hypot(x-p.x,z-p.z)>14)p.set(x,s.y,z);else{p.x=lerp(p.x,x,k);p.z=lerp(p.z,z,k);p.y=lerp(p.y,s.y,k)}
 const e=angDiff(s.yaw,d.yaw)*k;d.yaw+=e;d.turning=dt?clamp(e/dt,-3,3):0;d.speed=lerp(d.speed,s.sp,k);d.hop=lerp(d.hop,s.hop,Math.min(1,dt*18));d.spin=s.spin<d.spin-3?s.spin:lerp(d.spin,s.spin,Math.min(1,dt*14));d.alt=s.alt;d.air=lerp(d.air,s.air,k);d.pitch=lerp(d.pitch||0,s.pitch,k);d.bank=lerp(d.bank||0,s.bank,k);d.flapA=s.flapA;if(d.air>0)d.flap+=dt*(s.flapA>.5?9:3.2);d.t-=dt;
 const H=d.sp.legs[0].y*d.s,h=height(p.x,p.z);d.ground=Math.max(h,-H*.62);d.swim=h<-H*.62;d.wet=h<-.08;const v=Math.max(d.speed,Math.abs(d.turning)*.4),S=d.S=d.stride*Math.min(1,Math.sqrt(Math.max(d.speed,Math.abs(d.turning)*.5)/d.run)*1.05),o=d.phase;if(S>.02)d.phase+=v*dt*.58/S;
 if(d.big&&S>.4*d.s&&d.alt<=0&&Math.floor(o*2)!=Math.floor(d.phase*2))thump(d);
 let L=null,b=11;for(const q of NET.players.values())if(q.seen&&q.id==d.own){const w=d.distTo(q.pos.x,q.pos.z);if(w<b&&d.state!='ridden'){b=w;L=(q.eye??=new V3()).copy(q.pos);L.y+=1.6}}d.look=L}
const packDino=d=>[nid(d),d.ep||0,r2(d.pos.x),r2(d.pos.y),r2(d.pos.z),r2(d.yaw%(Math.PI*2)),r2(d.speed),d.state,r2(d.jawT),r2(d.lowT),d.flopT?1:0,r2(d.spin),r2(d.hop),r2(d.alt),r2(d.air),r2(d.flapA),r2(d.pitch),r2(d.bank),r2(d.happy),d.trick|0,r2(d.t),r2(d.chant)];
function gotDino(from,a){
 if(!Array.isArray(a))return;const d=byNid(a[0]);if(!d)return;const ep=num(a[1],0,1e9),me=d.ep||0,ow=d.own??0;if(ep<me||ep==me&&from>ow)return;if(!d.ro)drop(d);d.own=from;d.ep=ep;
 d.nt={x:num(a[2],-200,200),y:num(a[3],-20,90),z:num(a[4],-200,200),yaw:num(a[5],-7,7),sp:num(a[6],0,40),spin:num(a[11],0,7),hop:num(a[12],0,9),alt:num(a[13],0,90),air:num(a[14],0,1),flapA:num(a[15],0,2),pitch:num(a[16],-2,2),bank:num(a[17],-2,2)};
 d.state=typeof a[7]=='string'?a[7].slice(0,10):'idle';d.jawT=num(a[8],0,1);d.lowT=num(a[9],0,1);d.flopT=a[10]?1:0;d.happy=num(a[18],0,10);d.trick=num(a[19],0,3);d.t=num(a[20],-99,99);d.chant=num(a[21],-1,1)}
// how to build a dinosaur that is not part of the starting crew
const describe=d=>d.wild?[nid(d),'w',d.key,r2(d.pos.x),r2(d.pos.z),d.ep||0,d.own??NET.id]:d.baby?[nid(d),'b',d.kind,r2(d.pos.x),r2(d.pos.z),d.ep||0,d.own??NET.id,d.key]:null;
function gotNew(a){
 if(!Array.isArray(a)||typeof a[0]!='string'||a[0].length>40||byNid(a[0])||dinos.length>90)return;const x=num(a[3],-200,200),z=num(a[4],-200,200);let d;
 if(a[1]=='w'){const sp=Object.hasOwn(DEXBY,a[2])&&DEXBY[a[2]];if(!sp)return;d=wildDino(sp,x,z)}else if(a[1]=='b'&&Object.hasOwn(LABEL,a[2])){d=makeBaby(a[2],netClean(a[7],20)||'Baby',x,z)}else return;
 d.nid=a[0];d.ep=num(a[5],0,1e9);d.own=num(a[6],0,1e6);d.ro=d.own!==NET.id;if(S.love[d.key])d.love=S.love[d.key];dub(d)}

// ---------- messages ----------
const send=(c,m)=>{try{if(c.open)c.send(m)}catch(e){}};
function cast(m,not){if(!NET.on)return;m.i??=NET.id;if(NET.host){for(const c of NET.conns.values())if(c.pid!==not)send(c,m)}else send(NET.link,m)}
function me(){const P=player.pos,by=toy.state=='mouth'&&toy.by;return{t:'p',x:r2(P.x),y:r2(P.y),z:r2(P.z),yaw:r2(player.yaw%(Math.PI*2)),ride:ride?nid(ride):'',pet:petting?1:0,wind:charge>0?1:0,item,toy:[toy.state,toy.state=='hand'?(item=='fruit'?'ball':item):toy.kind,r2(toy.pos.x),r2(toy.pos.y),r2(toy.pos.z),by?nid(by):''],fr:fruits.slice(-3).map(f=>[r2(f.pos.x),r2(f.pos.y),r2(f.pos.z)])}}
function gotMsg(from,m){
 if(!m||typeof m!='object')return;const p=NET.players.get(from);
 if(m.t=='p'&&p){const y=Array.isArray(m.toy)?m.toy:[];p.s={x:num(m.x,-200,200),y:num(m.y,-20,90),z:num(m.z,-200,200),yaw:num(m.yaw,-7,7),ride:String(m.ride||'').slice(0,40),pet:!!m.pet,wind:!!m.wind,item:m.item,toy:[y[0],Object.hasOwn(TOYS,y[1])?y[1]:'ball',num(y[2],-200,200),num(y[3],-20,120),num(y[4],-200,200),y[5]],fr:(Array.isArray(m.fr)?m.fr:[]).slice(0,3).map(f=>[0,1,2].map(i=>num(f?.[i],-200,200)))}}
 else if(m.t=='d'&&Array.isArray(m.l))for(const a of m.l.slice(0,90))gotDino(from,a);
 else if(m.t=='new')gotNew(m.d);
 else if(m.t=='rm'){const d=byNid(m.d);if(d&&d.wild&&(d.ro||from===0)){if(!d.ro)drop(d);NET.quiet=true;removeDino(d);NET.quiet=false}}
 else if(m.t=='say'){const d=byNid(m.d);if(d&&d.ro)voice(d.sp.voice,d.sp.pitch*(d.baby?2.3:1),d.pos,num(m.v,0,1.5))}
 else if(m.t=='em'){const d=byNid(m.d);if(d&&d.ro){d.happy=2.2;fx('heart',d.headPos(),num(m.n,1,8,1))}}
 else if(m.t=='watch')setWatch(m.l,m.f);
 else if(m.t=='spot'&&typeof m.k=='string')spotted(m.k,p?p.name:'A friend');
 else if(m.t=='name'&&typeof m.k=='string'){const v=netClean(m.v,20);if(Object.keys(NET.names).length<400||m.k in NET.names)NET.names[m.k.slice(0,40)]=v;for(const d of dinos)if(d.key==m.k)dub(d)}
}
function netTick(dt){
 if(!NET.on)return;for(const p of NET.players.values())movePlayer(p,dt);NET.t-=dt;if(NET.t>0)return;NET.t=.1;NET.n++;if(started)cast(me());
 const l=[];dinos.forEach((d,i)=>{if(!d.ro&&(d.speed>.05||d.state!=d.sent||BUSY.includes(d.state)||d.state=='trick'||d.hop>0||d.alt>0||(NET.n+i)%6==0)){d.sent=d.state;l.push(packDino(d))}});for(let i=0;i<l.length;i+=40)cast({t:'d',l:l.slice(i,i+40)});
 const now=performance.now();if(NET.host){for(const c of NET.conns.values())if(now-c.heard>(c.relay?35000:15000)){c.close();guestGone(c)}}else if(now-NET.heard>(NET.link.relay?35000:15000))lostHost()}
{const say=Dino.prototype.say,em=Dino.prototype.emote;Dino.prototype.say=function(v){say.call(this,v);if(NET.on&&!this.ro)cast({t:'say',d:nid(this),v:v??1})};Dino.prototype.emote=function(k=1){em.call(this,k);if(NET.on&&!this.ro)cast({t:'em',d:nid(this),n:k})}}
const tellNew=d=>{if(NET.on&&d){d.own=NET.id;const a=describe(d);if(a)cast({t:'new',d:a})}},tellGone=d=>{if(NET.on&&!NET.quiet)cast({t:'rm',d:nid(d)})};

// ---------- backup path through our own website ----------
const rkey=()=>[...crypto.getRandomValues(new Uint8Array(9))].map(v=>v.toString(36).padStart(2,'0')).join('').slice(0,18);
const relayUrl=(room,role,id)=>`${location.protocol=='https:'?'wss':'ws'}://${location.host}/api/relay?room=${room}&role=${role}&id=${id}`;
// host side: opened only when a friend could not connect directly, closed when nobody needs it
function openRelay(){
 if(NET.relay){NET.relay.want=performance.now();return}
 const R=NET.relay={id:rkey(),links:new Map(),ws:null,want:performance.now(),dead:false};
 const link=id=>{const c={open:true,relay:true,heard:performance.now(),send:m=>{if(R.ws?.readyState==1)R.ws.send(JSON.stringify({to:id,m}))},close:()=>{if(!c.open)return;c.open=false;R.links.delete(id);if(R.ws?.readyState==1)R.ws.send(JSON.stringify({to:id,bye:1}))}};R.links.set(id,c);return c};
 const dial=()=>{if(R.dead)return;const w=R.ws=new WebSocket(relayUrl(NET.code,'host',R.id));
  w.onmessage=e=>{let m;try{m=JSON.parse(e.data)}catch(x){return}if(m.r=='join'){R.want=performance.now();clearTimeout((R.links.get(m.id)||link(m.id)).away)}else if(m.r=='leave'&&R.links.has(m.id)){const c=R.links.get(m.id);clearTimeout(c.away);c.away=setTimeout(()=>{c.close();guestGone(c)},6000)}else if(m.from&&R.links.has(m.from))guestSays(R.links.get(m.from),m.m)};
  w.onclose=()=>{if(!R.dead&&R.ws===w)setTimeout(dial,500)}};dial();
 // a guest that never comes may have reached another copy of the relay, so dial again; give up after a minute
 R.timer=setInterval(()=>{const now=performance.now();if(R.links.size)R.want=now;else if(now-R.want>60000)closeRelay();else if(now-R.want>9000&&R.ws.readyState==1)R.ws.close()},9000)}
function closeRelay(){const R=NET.relay;if(!R)return;NET.relay=null;R.dead=true;clearInterval(R.timer);try{R.ws.close()}catch(e){}}
// guest side: looks like a normal connection and quietly reconnects when the socket is cut
function relayLink(code,on){
 const id=rkey(),c={open:false,relay:true,dead:false,send:m=>{if(c.ws?.readyState==1)c.ws.send(JSON.stringify(m))},close:()=>{c.dead=true;c.open=false;try{c.ws.close()}catch(e){}}};let first=true;
 const dial=()=>{if(c.dead)return;const w=c.ws=new WebSocket(relayUrl(code,'guest',id));w.onmessage=e=>{let m;try{m=JSON.parse(e.data)}catch(x){return}if(m.r=='ready'){c.open=true;if(first){first=false;on.open()}}else if(m.m)on.data(m.m)};
  w.onclose=e=>{if(c.dead||c.ws!==w)return;if(e.code==4005||e.code==4008){c.dead=true;c.open=false;on.close();return}setTimeout(dial,first?1300:400)}};dial();return c}

// ---------- connecting ----------
const NSAVE='walkdino.net',nsave=o=>{try{o?sessionStorage.setItem(NSAVE,JSON.stringify(o)):sessionStorage.removeItem(NSAVE)}catch(e){}};
const newCode=()=>{const a=crypto.getRandomValues(new Uint32Array(6)),L='BCDFGHJKMNPQRSTVWXZ23456789';return[...a].map(v=>L[v%L.length]).join('')};
const readCode=s=>String(s||'').toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,6);
let peerLib=null;function loadPeer(){return peerLib??=new Promise((ok,no)=>{const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js';s.crossOrigin='anonymous';s.integrity='sha384-nlUQ8ZqCbvStErob+biJNzSgltf6urV3VGqhfIfzhmg9RXmpeRm76ELw0pYnKlTR';s.onload=ok;s.onerror=()=>{peerLib=null;no(Error('lib'))};document.head.append(s)})}
const myName=()=>netClean($('fname').value,14)||'Explorer';
let fmsgT='';function say2(t){fmsgT=t;$('fmsg').textContent=t;if(started&&!paused&&t)toast(t)}
function endNet(){clearTimeout(NET.wait);clearTimeout(NET.wait2);closeRelay();if(NET.link?.relay)NET.link.close();const p=NET.peer;NET.peer=NET.link=null;NET.on=NET.busy=false;NET.conns=new Map();try{p&&p.destroy()}catch(e){}for(const id of[...NET.players.keys()])dropPlayer(id);NET.id=0;NET.host=false;for(const d of dinos){if(d.ro)own(d);d.ep=0;d.own=0;d.nt=null}NET.names={};for(const d of dinos)dub(d);friendsUI()}
async function hostGame(code,until=0){
 if(NET.busy)return;NET.busy=true;say2('Starting your game...');friendsUI();try{await loadPeer()}catch(e){NET.busy=false;friendsUI();return say2('Could not load multiplayer. Check your internet and try again.')}
 const c=code||newCode(),peer=NET.peer=new Peer(PFX+c,PEER_OPTS);clearTimeout(NET.wait);NET.wait=setTimeout(()=>{if(NET.peer===peer&&!NET.on){endNet();say2('Could not reach the multiplayer service. Try again in a moment.')}},15000);
 peer.on('open',()=>{if(NET.peer!==peer||NET.on)return;clearTimeout(NET.wait);Object.assign(NET,{on:true,busy:false,host:true,id:0,code:c,conns:new Map(),next:1});for(const d of dinos){d.own=0;d.ep=0}nsave({role:'host',code:c});say2('Your game is open. Send your friends the code or link.');friendsUI()});
 peer.on('connection',conn=>{let ok=false;conn.on('open',()=>ok=true);setTimeout(()=>{if(!ok&&NET.peer===peer&&NET.on)openRelay()},DIRECT_MS-1500);conn.on('data',m=>guestSays(conn,m));conn.on('close',()=>guestGone(conn));conn.on('error',()=>guestGone(conn));setTimeout(()=>{if(conn.pid==null)conn.close()},DIRECT_MS+4000)});
 peer.on('disconnected',()=>{if(NET.peer===peer&&NET.on)setTimeout(()=>{try{if(NET.peer===peer&&!peer.destroyed)peer.reconnect()}catch(e){}},2000)});
 peer.on('error',e=>{if(NET.peer!==peer||NET.on)return;endNet();if(e.type=='unavailable-id'&&(!code||Date.now()<until))setTimeout(()=>hostGame(code,until),code?1500:50);else{nsave();say2('Could not start a game. Try again in a moment.')}})}
function guestSays(c,m){
 if(!m||typeof m!='object'||!NET.on||!NET.host)return;c.heard=performance.now();
 if(c.pid==null){if(m.t!='hello')return;if(m.v!==NV){send(c,{t:'no',why:'Refresh the page to get the newest version, then join again.'});return}if(NET.conns.size>=MAXP-1){send(c,{t:'no',why:'That game is full.'});return}
  if(m.map!==MAP){send(c,{t:'map',m:MAP});c.pid=-1;return}
  c.pid=NET.next++;NET.conns.set(c.pid,c);const p=addPlayer(c.pid,m.name);const names={...NET.names,...S.names};send(c,{t:'hi',id:c.pid,players:[[0,myName()],...[...NET.players.values()].filter(q=>q!==p).map(q=>[q.id,q.name])],dinos:dinos.map(describe).filter(Boolean),names:Object.entries(names).slice(0,200),watch:WATCH.on?[WATCH.list,WATCH.found]:null});
  cast({t:'join',id:p.id,name:p.name},p.id);say2(`${p.name} joined your game!`);jingle([523,784]);return}
 if(c.pid<1)return;if(!['p','d','new','rm','say','em','name','watch','spot'].includes(m.t))return;m.i=c.pid;gotMsg(c.pid,m);cast(m,c.pid)}
function guestGone(c){if(!NET.host||!NET.conns.delete(c.pid))return;const p=dropPlayer(c.pid);for(const d of dinos)if(d.ro&&d.own===c.pid)own(d);cast({t:'bye',id:c.pid});say2(`${p?p.name:'A friend'} left the game`)}
async function joinGame(code,until=0){
 code=readCode(code);if(code.length!=6)return say2('A code has 6 letters and numbers. Check it and try again.');if(NET.busy)return;NET.busy=true;say2('Joining...');friendsUI();try{await loadPeer()}catch(e){NET.busy=false;friendsUI();return say2('Could not load multiplayer. Check your internet and try again.')}
 const peer=NET.peer=new Peer(PEER_OPTS),fail=t=>{if(NET.peer!==peer)return;endNet();if(Date.now()<until){say2('Waiting for the game...');NET.wait=setTimeout(()=>joinGame(code,until),1800)}else{nsave();say2(t)}};
 clearTimeout(NET.wait);NET.wait=setTimeout(()=>fail('Could not connect. Check your internet, or try a different network.'),45000);
 peer.on('error',e=>{if(NET.link?.relay)return;if(!NET.on&&e.type=='negotiation-failed')return backup();if(!NET.on)fail(e.type=='peer-unavailable'?'No game with that code. Is your friend still playing?':'Could not connect. Try again in a moment.')});
 peer.on('open',()=>{if(NET.link||NET.peer!==peer)return;const c=NET.link=peer.connect(PFX+code,{reliable:true,serialization:'json'});let ok=false;NET.wait2=setTimeout(()=>{if(!ok)backup()},DIRECT_MS);
  c.on('open',()=>{ok=true;hello(c)});c.on('close',()=>{if(NET.link===c&&!ok)backup();else gone(c)});c.on('error',()=>{if(!ok)backup()});c.on('data',m=>hear(c,m))});
 const hello=c=>{if(NET.link===c)send(c,{t:'hello',v:NV,name:myName(),map:MAP})},gone=c=>{if(NET.link===c){if(NET.on)lostHost();else fail('The game closed.')}};
 const backup=()=>{const old=NET.link;if(NET.peer!==peer||NET.on||old?.relay)return;clearTimeout(NET.wait2);say2('Taking the long way round...');const c=NET.link=relayLink(code,{open:()=>hello(c),data:m=>hear(c,m),close:()=>gone(c)});try{old&&old.close()}catch(e){}};
 const hear=(c,m)=>{if(NET.link!==c||!m)return;NET.heard=performance.now();
   if(m.t=='no'){until=0;fail(netClean(m.why,90))}
   else if(m.t=='map'){if(!BIOMES[m.m])return;nsave({role:'guest',code});endNet();goMap(m.m,true)}
   else if(m.t=='hi')enterGame(code,m);
   else if(!NET.on)return;
   else if(m.t=='join'){const p=addPlayer(num(m.id,1,1e6),m.name);if(p)say2(`${p.name} joined the game!`)}
   else if(m.t=='bye'){const p=dropPlayer(m.id);if(p)say2(`${p.name} left the game`)}
   else if(m.i!==NET.id)gotMsg(m.i,m)}}
function enterGame(code,m){
 clearTimeout(NET.wait);if(ride)toggleRide();petting=null;toy.state='hand';toy.by=null;for(const f of fruits.splice(0))scene.remove(f.m);NET.quiet=true;for(const d of dinos.slice())if(d.wild)removeDino(d);NET.quiet=false;
 Object.assign(NET,{on:true,busy:false,host:false,id:num(m.id,1,1e6),code,heard:performance.now()});NET.names={};for(const e of(m.names||[]).slice(0,200))if(Array.isArray(e))NET.names[String(e[0]).slice(0,40)]=netClean(e[1],20);
 for(const d of dinos){d.ep=0;d.nt=null;d.own=0;d.ro=!d.baby;dub(d)}for(const a of(m.dinos||[]).slice(0,90)){const b=Array.isArray(a)&&byNid(a[0]);if(b){b.ro=true;b.own=num(a[6],0,1e6);b.ep=num(a[5],0,1e9)}else gotNew(a)}
 for(const d of dinos)if(d.baby&&!d.ro)tellNew(d);for(const q of(m.players||[]).slice(0,MAXP))addPlayer(num(q[0],0,1e6),q[1]);setWatch(m.watch?.[0],m.watch?.[1]);nsave({role:'guest',code});say2(`You joined ${netClean(m.players?.[0]?.[1],14)||'a friend'}'s game!`);friendsUI()}
function lostHost(){const code=NET.code;endNet();say2('Lost the connection. Trying to get back in...');NET.wait=setTimeout(()=>joinGame(code,Date.now()+30000),1500)}
function leaveGame(){nsave();endNet();say2('You left the game. You are playing on your own again.')}
// the host changing maps brings everyone along; returns false when a guest tries it alone
function netMap(m){if(!NET.on)return true;if(!NET.host){say2('Only the friend who started the game can change maps.');return false}cast({t:'map',m});return true}
function netDots(x,X,Z){for(const p of NET.players.values())if(p.seen){x.fillStyle='#'+PCOL[p.id%PCOL.length].toString(16).padStart(6,'0');x.strokeStyle='#fff';x.lineWidth=3;x.beginPath();x.arc(X(p.pos.x),Z(p.pos.z),8,0,7);x.fill();x.stroke()}}

// ---------- the friends panel ----------
function friendsUI(){const on=NET.on,q=NET.busy;$('foff').hidden=on;$('fon').hidden=!on;$('fhost').disabled=$('fjoin').disabled=q;if(!on)return;$('fcode').textContent=NET.code;const l=$('flist');l.textContent='';for(const[n,i]of[[myName()+' (you)',NET.id],...[...NET.players.values()].map(p=>[p.name,p.id])]){const s=document.createElement('span'),b=document.createElement('i');b.style.background='#'+PCOL[i%PCOL.length].toString(16).padStart(6,'0');s.append(b,n+(i===0?', host':''));l.append(s)}}
function netInit(){
 let n='';try{n=localStorage.getItem('walkdino.nick')||''}catch(e){}$('fname').value=n||pick(['Raptor','Fossil','Jungle','Dino','Fern','Egg'])+' '+pick(['Fan','Scout','Pal','Hero','Friend']);$('fname').onchange=()=>{try{localStorage.setItem('walkdino.nick',myName())}catch(e){}};
 $('fhost').onclick=()=>{$('fname').onchange();hostGame()};$('fjoin').onclick=()=>{$('fname').onchange();joinGame($('fin').value)};$('fin').addEventListener('keydown',e=>{if(e.key=='Enter')$('fjoin').click()});$('fleave').onclick=leaveGame;
 $('fcopy').onclick=async()=>{const u=location.origin+location.pathname+'?join='+NET.code;try{await navigator.clipboard.writeText(u);$('fcopy').textContent='Copied!'}catch(e){$('fmsg').textContent=u}setTimeout(()=>$('fcopy').textContent='Copy invite link',2000)};
 addEventListener('pagehide',()=>{try{NET.peer&&NET.peer.destroy()}catch(e){}});
 // keep the shared world moving while this tab is in the background
 setInterval(()=>{if(!NET.on||!document.hidden)return;const now=performance.now();let q=Math.min((now-last)/1000,1.5);last=now;while(q>0){tick(Math.min(q,.05));q-=.05}},250);
 let s=null;try{s=JSON.parse(sessionStorage.getItem(NSAVE)||'null')}catch(e){}const j=readCode(new URLSearchParams(location.search).get('join'));
 if(s&&s.role=='host')hostGame(readCode(s.code),Date.now()+25000);else if(s&&s.role=='guest')joinGame(s.code,Date.now()+35000);else if(j.length==6){$('fin').value=j;joinGame(j)}
 if(j)history.replaceState(null,'',location.pathname+location.hash);friendsUI()}

// Game: input, player, dino brains, fetch, petting, riding, journal, sound.
const FWD=new V3(),T1=new V3(),T2=new V3();
let started=false,paused=true,dragLook=false,locked=false,ride=null,time=0,charge=-1,item='ball',fruitN=6,petting=null,target=null,toastT=0,call=0;
const touch=matchMedia('(pointer:coarse)').matches&&!matchMedia('(pointer:fine)').matches;
const KEY='walkdino.save';
const S={names:{},love:{},seen:{},eggs:{},pets:{},rides:{},fetch:0,fed:0,belly:0,fell:0,catches:0};
try{Object.assign(S,JSON.parse(localStorage.getItem(KEY)||'{}'))}catch(e){}
let dirty=false;const save=()=>{dirty=false;try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}};
const player={pos:new V3(CAMP.x,0,CAMP.z+12),vy:0,yaw:0,pitch:-.05,bob:0,ground:true};

// ---------- sound (all synthesised) ----------
let AC=null,master=null,muted=false,noiseBuf=null;
function audioOn(){if(AC){AC.resume();return}const X=window.AudioContext||window.webkitAudioContext;if(!X)return;try{AC=new X()}catch(e){return}master=AC.createGain();master.gain.value=muted?0:.8;const cp=AC.createDynamicsCompressor();master.connect(cp);cp.connect(AC.destination);
 noiseBuf=AC.createBuffer(1,AC.sampleRate*2,AC.sampleRate);const d=noiseBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
 const loop=(type,f,q,g)=>{const s=AC.createBufferSource(),b=AC.createBiquadFilter(),a=AC.createGain();s.buffer=noiseBuf;s.loop=true;b.type=type;b.frequency.value=f;b.Q.value=q;a.gain.value=g;s.connect(b);b.connect(a);a.connect(master);s.start();return a};
 loop('lowpass',MAP=='snow'?420:260,.5,.09);audioOn.river=loop('bandpass',900,.6,0);if(MAP=='amazon'||MAP=='redwood'){const c=loop('bandpass',5200,9,.03),l=AC.createOscillator(),lg=AC.createGain();l.frequency.value=7;lg.gain.value=.02;l.connect(lg);lg.connect(c.gain);l.start()}}
const vol=p=>p?1/(1+Math.max(0,camera.position.distanceTo(p)-3)/9):1;
function tone(type,f0,f1,dur,g,o={}){if(!AC||g<.004)return;const t=AC.currentTime+(o.at||0),s=AC.createOscillator(),a=AC.createGain();s.type=type;s.frequency.setValueAtTime(f0,t);s.frequency.exponentialRampToValueAtTime(Math.max(f1,20),t+dur);
 if(o.vib){const l=AC.createOscillator(),lg=AC.createGain();l.frequency.value=o.vib;lg.gain.value=f0*(o.vd||.08);l.connect(lg);lg.connect(s.frequency);l.start(t);l.stop(t+dur)}
 a.gain.setValueAtTime(.0001,t);a.gain.linearRampToValueAtTime(g,t+Math.min(.05,dur*.2));a.gain.exponentialRampToValueAtTime(.0001,t+dur);let n=s;if(o.lp){const b=AC.createBiquadFilter();b.type='lowpass';b.frequency.value=o.lp;s.connect(b);n=b}n.connect(a);a.connect(master);s.start(t);s.stop(t+dur+.05)}
function hiss(f,q,dur,g,at=0,type='bandpass'){if(!AC||g<.004)return;const t=AC.currentTime+at,s=AC.createBufferSource(),b=AC.createBiquadFilter(),a=AC.createGain();s.buffer=noiseBuf;s.loop=true;b.type=type;b.frequency.value=f;b.Q.value=q;a.gain.setValueAtTime(.0001,t);a.gain.linearRampToValueAtTime(g,t+Math.min(.06,dur*.25));a.gain.exponentialRampToValueAtTime(.0001,t+dur);s.connect(b);b.connect(a);a.connect(master);s.start(t,Math.random());s.stop(t+dur+.05)}
function voice(k,p,pos,v=1){const g=vol(pos)*v;
 if(k=='chirp'){const n=2+(Math.random()*3|0);for(let i=0;i<n;i++)tone('triangle',rr(700,1000)*p,rr(1100,1700)*p,.09,.16*g,{at:i*.11,vib:38,vd:.1})}
 else if(k=='roar'){tone('sawtooth',150*p,48*p,1.7,.4*g,{lp:700*p,vib:23,vd:.22});tone('square',82*p,38*p,1.8,.22*g,{lp:380*p,vib:17,vd:.2});hiss(520*p,.7,1.5,.4*g)}
 else if(k=='horn'){tone('sawtooth',150*p,215*p,.5,.2*g,{lp:900});tone('sawtooth',215*p,165*p,1.1,.24*g,{lp:900,at:.45,vib:5,vd:.02})}
 else if(k=='grunt'){tone('sawtooth',105*p,62*p,.45,.32*g,{lp:480,vib:27,vd:.2});hiss(300,1,.35,.13*g)}
 else if(k=='low'){tone('sine',74*p,112*p,1.1,.5*g,{vib:4,vd:.03});tone('triangle',150*p,92*p,1.5,.26*g,{at:.9,lp:600})}
 else if(k=='screech'){tone('sawtooth',900*p,1500*p,.22,.12*g,{lp:3400,vib:42});tone('sawtooth',1500*p,650*p,.5,.12*g,{lp:3000,at:.2,vib:30})}}
const purr=(d)=>{const g=vol(d.pos);tone('sawtooth',d.big?46:88/d.s**.3,d.big?42:80,.5,.17*g,{lp:330,vib:24,vd:.35})};
const jingle=a=>a.forEach((f,i)=>tone('triangle',f,f,.3,.14,{at:i*.09}));
let shake=0;function thump(d){const g=vol(d.pos)*Math.min(d.s,1.5);tone('sine',72,30,.24,.4*g);hiss(160,.7,.18,.24*g,0,'lowpass');shake=Math.min(.6,shake+.12*g);if(Math.random()<.5)fx('dust',d.pos,1)}

// ---------- particles ----------
const texOf=f=>{const c=document.createElement('canvas');c.width=c.height=64;f(c.getContext('2d'));const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t};
const soft=col=>texOf(x=>{const g=x.createRadialGradient(32,32,2,32,32,31);g.addColorStop(0,col);g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,64,64)});
const heartP='M32 56C8 38 4 26 8 16c5-11 19-10 24 1 5-11 19-12 24-1 4 10 0 22-24 40z';
const FXT={heart:texOf(x=>{x.fillStyle='#ff3d5c';x.fill(new Path2D(heartP));x.fillStyle='#ffb3c0';x.beginPath();x.ellipse(19,20,5,7,.6,0,7);x.fill()}),dust:soft('rgba(196,170,125,.7)'),splash:soft('rgba(235,250,255,.9)'),leaf:soft('rgba(255,209,46,.95)')};
const parts=[];for(let i=0;i<90;i++){const s=new THREE.Sprite(new THREE.SpriteMaterial({transparent:true,depthWrite:false}));s.visible=false;scene.add(s);parts.push({s,t:0,v:new V3()})}let pi=0;
function fx(k,pos,n=1){for(let i=0;i<n;i++){const p=parts[pi++%parts.length];p.k=k;p.t=p.T=k=='heart'?1.7:.9;p.s.material.map=FXT[k];p.s.material.needsUpdate=true;p.s.visible=true;p.s.position.set(pos.x+rr(-.3,.3),pos.y+rr(0,.35),pos.z+rr(-.3,.3));
 p.v.set(rr(-.5,.5),k=='heart'?rr(.7,1.2):k=='splash'?rr(1.6,3):rr(.3,.9),rr(-.5,.5));p.z=k=='heart'?rr(.16,.3):k=='dust'?rr(.7,1.5):rr(.15,.5)}}
const updateFx=dt=>{for(const p of parts)if(p.t>0){p.t-=dt;if(p.k=='splash')p.v.y-=7*dt;p.s.position.addScaledVector(p.v,dt);const k=p.t/p.T;p.s.material.opacity=Math.min(1,k*2);p.s.scale.setScalar(p.z*(p.k=='dust'?1.6-k*.7:1));if(p.t<=0)p.s.visible=false}};

// ---------- toys and hands ----------
const TOYS={};
{const b=new Build();b.add(ico(.13,2),0xe2371d);b.add(cyl(.133,.133,.045,16),0xfff6d8);TOYS.ball={m:mesh(b.geo()),r:.13,g:13,b:.62};
 const s=new Build();s.add(cyl(.035,.045,.75,7),0x8a5f33,[0,0,0],[0,0,1.57],1,.2);s.add(cyl(.02,.028,.22,5),0x8a5f33,[.14,.09,0],[0,0,-.6]);s.add(ico(.05,0),0x5fae38,[.2,.18,0],[0,0,0],[1.4,.4,.8]);TOYS.stick={m:mesh(s.geo()),r:.06,g:13,b:.3};
 const f=new Build();f.add(cyl(.19,.23,.045,18),0x1f8fe0);f.add(cyl(.1,.1,.055,14),0xffd12e);TOYS.disc={m:mesh(f.geo()),r:.06,g:3.4,b:.25}}
const fruitGeo=(()=>{const b=new Build();b.add(ico(.11,1),0xff5a1f);b.add(cone(.05,.09,4),0x4d9b35,[0,.12,0]);return b.geo()})();
const toy={state:'hand',kind:'ball',pos:new V3(),vel:new V3(),by:null,t:0};for(const k in TOYS){scene.add(TOYS[k].m);TOYS[k].m.visible=false}
const fruits=[];
const hand=new THREE.Group();{const b=new Build(),sk=0xb9784f;b.add(cyl(.062,.075,.42,9),0xb59a62,[0,0,.32],[1.57,0,0]);b.add(cyl(.082,.082,.06,9),0x8f7544,[0,0,.12],[1.57,0,0]);b.add(ico(.07,1),sk,[0,0,0],[0,0,0],[1,.55,1.25]);
 for(let i=0;i<4;i++){b.add(cyl(.0175,.0165,.1,6),sk,[-.05+i*.033,.002,-.12],[1.45,0,0]);b.add(ico(.018,0),sk,[-.05+i*.033,-.006,-.17])}b.add(cyl(.018,.02,.09,6),sk,[-.085,-.005,-.02],[1.3,.8,0]);const m=new THREE.Mesh(b.geo(),flat);m.scale.setScalar(.92);hand.add(m);hand.simple=m;camera.add(hand)}
// The detailed glove replaces the simple hand once it has loaded. It has 3 bones in each finger; for every toy the
// fingers close until they touch it. Points here are in the model's own units: -z fingertips, -y palm side, -x thumb.
const GLOVE_K=.075,GLOVE_AT=[-.1,.02,1.5];
const FINGERS=[ // knuckle, two joints, tip, thickness
 [[-.12,.13,-1.72],[-.2,.03,-2.15],[-.26,-.05,-2.43],[-.28,-.1,-2.68],.115],
 [[.2,.17,-1.75],[.2,.13,-2.2],[.18,.03,-2.58],[.19,-.04,-2.93],.115],
 [[.55,.15,-1.72],[.585,.085,-2.15],[.62,0,-2.48],[.65,-.06,-2.8],.115],
 [[.8,.08,-1.6],[.92,-.03,-1.95],[1,-.09,-2.18],[1.05,-.16,-2.38],.1],
 [[-.24,-.08,-.85],[-.44,-.28,-1.13],[-.56,-.37,-1.31],[-.68,-.46,-1.48],.14]].map(f=>({p:f.slice(0,4).map(v=>new V3(...v)),r:f[4],a:[0,0,0]}));
const GRIPS={ // at: where the toy sits, roll: how the wrist turns, thumb: the way the thumb closes, d: distance to the toy's surface
 ball:{at:[.28,-.78,-1.55],roll:Math.PI,thumb:[.75,-.65,0],max:[1.4,1.3,.9],d:p=>p.length()-.73},
 stick:{at:[.3,-.31,-1.93],roll:Math.PI,thumb:[.8,-.1,-.6],max:[1.5,1.8,1.2],turn:[Math.PI,0,0],d:p=>Math.hypot(p.y,p.z)-.22},
 disc:{at:[-.43,-1.4,-1.62],roll:Math.PI*1.5,thumb:[-.5,-.85,0],max:[.95,1.25,.8],tmax:[.22,.12,.1],turn:[0,0,Math.PI/2],d:p=>{const a=Math.hypot(p.y,p.z)-1.27,b=Math.abs(p.x)-.13;return Math.min(Math.max(a,b),0)+Math.hypot(Math.max(a,0),Math.max(b,0))}}};
function closeFinger(f,ax,G,max){const at=new V3(...G.at),a=[0,0,0],p=new V3(),q=new V3(),hit=from=>{p.copy(f.p[0]);let sum=0;for(let i=0;i<3;i++){sum+=a[i];q.copy(f.p[i+1]).sub(f.p[i]).applyAxisAngle(ax,sum);if(i>=from)for(let t=.25;t<1.01;t+=.25)if(G.d(T2.copy(p).addScaledVector(q,t).sub(at))<f.r)return true;p.add(q)}return false};
 for(let j=0;j<3;j++)while(a[j]<max[j]&&!hit(j))a[j]+=.03;return a}
function rigGlove(){const D=MODELS.hand,S=4000,geo=D.geos[0];if(geo.attributes.skinIndex)return;const P=geo.attributes.position,n=P.count,si=new Uint16Array(n*4),sw=new Float32Array(n*4),v=new V3(),u=new V3(),dn=new V3(0,-1,0);
 FINGERS.forEach((f,i)=>{f.ax=u.copy(f.p[3]).sub(f.p[0]).clone().cross(dn).normalize();for(const it in GRIPS){const G=GRIPS[it],ax=i==4?u.copy(f.p[3]).sub(f.p[0]).cross(v.set(...G.thumb)).normalize().clone():f.ax;(G.ax||(G.ax=[]))[i]=ax;(G.a||(G.a=[]))[i]=closeFinger(f,ax,G,i==4?G.tmax||[.7,.8,.9]:G.max)}});
 // how far along finger f a point is, and how far from its middle line
 const near=(f,v)=>{let best=9,at=0;for(let i=0;i<3;i++){u.copy(f.p[i+1]).sub(f.p[i]);const L=u.lengthSq(),t=clamp(T2.copy(v).sub(f.p[i]).dot(u)/L,0,1),d=T2.copy(f.p[i]).addScaledVector(u,t).distanceTo(v);if(d<best){best=d;at=i+t}}return[best,at]};
 for(let i=0;i<n;i++){v.fromBufferAttribute(P,i).divideScalar(S);let f=4,[d,at]=near(FINGERS[4],v),w0=ss(.15,.75,at)*(1-ss(.2,.32,d));if(v.z<-1.5){let b=9;for(let q=0;q<4;q++){const[e,t]=near(FINGERS[q],v);if(e<b){b=e;f=q;at=t}}w0=1-ss(FINGERS[f].p[0].z-.13,FINGERS[f].p[0].z+.13,v.z)}
  const w1=w0*ss(.8,1.2,at),w2=w0*ss(1.78,2.22,at);[[0,1-w0],[1+f*3,w0-w1],[2+f*3,w1-w2],[3+f*3,w2]].forEach(([b,w],j)=>{si[i*4+j]=b;sw[i*4+j]=w})}
 geo.setAttribute('skinIndex',new THREE.BufferAttribute(si,4));geo.setAttribute('skinWeight',new THREE.BufferAttribute(sw,4));
}
// one glove with its own finger bones; friends' explorers wear these too (without the long sleeve)
function makeGlove(k,sleeve){rigGlove();const D=MODELS.hand,S=4000,geo=D.geos[0],g=new THREE.Group();
 const put=m=>{m.shared=true;m.scale.setScalar(k/S);m.position.set(...GLOVE_AT).multiplyScalar(k);m.frustumCulled=false;g.add(m);return m},mat=i=>pbr('cloth',{map:D.maps[i],roughness:i?.92:.55});
 const m=put(new THREE.SkinnedMesh(geo,mat(0))),bones=[new THREE.Bone()];m.add(bones[0]);for(const f of FINGERS)for(let i=0;i<3;i++){const b=new THREE.Bone();b.position.copy(f.p[i]);if(i)b.position.sub(f.p[i-1]);b.position.multiplyScalar(S);(i?bones[bones.length-1]:bones[0]).add(b);bones.push(b)}
 g.updateMatrixWorld(true);m.bind(new THREE.Skeleton(bones));if(sleeve)put(new THREE.Mesh(D.geos[1],mat(1)));g.k=k;g.bones=bones;g.skeleton=m.skeleton;g.a=FINGERS.map(()=>[0,0,0]);g.rotation.z=Math.PI;g.grip='ball';return g}
function wearGlove(){if(!MODELS.hand||hand.glove)return;hand.simple.visible=false;hand.add(hand.glove=makeGlove(GLOVE_K,1))}
function moveGlove(g,dt,holding,rest){if(holding)g.grip=holding;const G=GRIPS[g.grip],k=Math.min(1,dt*13);
 g.rotation.z=lerp(g.rotation.z,holding?G.roll:rest,Math.min(1,dt*9));
 FINGERS.forEach((f,i)=>{for(let j=0;j<3;j++){g.a[i][j]=lerp(g.a[i][j],holding?G.a[i][j]:0,k);g.bones[1+i*3+j].quaternion.setFromAxisAngle(G.ax[i],g.a[i][j])}})}
// keep the toy in the grip while the hand moves
function gripToy(m,g,item){const G=GRIPS[item];m.position.set(...G.at).add(T2.set(...GLOVE_AT)).multiplyScalar(g.k).applyMatrix4(g.matrixWorld);g.getWorldQuaternion(m.quaternion);if(G.turn){m.rotateX(G.turn[0]);m.rotateZ(G.turn[2])}}
const holdFruit=new THREE.Mesh(fruitGeo,flat);hand.add(holdFruit);holdFruit.position.set(-.012,.046,-.008);holdFruit.scale.setScalar(.45);
const kindOf={ball:'ball',stick:'stick',disc:'disc'};

function release(p){ // p = 0..1 throw power
 const from=T1.set(.2,-.12,-.5).applyMatrix4(camera.matrixWorld),dir=camera.getWorldDirection(FWD).clone();
 if(item=='fruit'){if(fruitN<=0)return toast('Pick more fruit from a bush');fruitN--;bar();const near=target&&target.type=='dino'?target:null;
  if(near){take(near);feed(near);return}const m=mesh(fruitGeo);m.position.copy(from);scene.add(m);fruits.push({m,pos:m.position,vel:dir.multiplyScalar(6+p*14).add(new V3(0,3,0)),t:0});hiss(900,1,.18,.15);return}
 if(toy.state!='hand'){if(toy.state=='mouth'||dinos.some(d=>!d.ro&&d.state=='chase'))return;toy.state='hand'}
 toy.kind=item;toy.state='air';toy.t=0;toy.caught=false;toy.pos.copy(from);toy.vel.copy(dir).multiplyScalar(8+p*(item=='disc'?15:19));toy.vel.y+=item=='disc'?1.6:3.2;hiss(800,1,.25,.22);
 let n=0;for(const d of dinos.slice().sort((a,b)=>a.distTo(player.pos.x,player.pos.z)-b.distTo(player.pos.x,player.pos.z)))if(d.fetch&&d!==ride&&d.state!='eat'&&d.alt<=0&&n<5&&d.distTo(player.pos.x,player.pos.z)<(d.wild?30:60)&&(!d.big||d.love>=RIDE_AT)&&take(d)){d.state='chase';d.wait=n*.13+rr(0,.15);d.t=30;d.lowT=0;d.flopT=0;n++;if(n<3)d.say(.7)}
 if(!n)toast('No fetchers nearby. Press Q to whistle');
}
const physics=(o,k,dt)=>{o.vel.y-=k.g*dt;o.vel.multiplyScalar(1-dt*.12);o.pos.addScaledVector(o.vel,dt);const p=o.pos,ox=p.x,oz=p.z;p.x=clamp(p.x,-BOUND,BOUND);p.z=clamp(p.z,-BOUND,BOUND);
 const hit=pushOut(p,k.r,p.y);if(hit||p.x!=ox&&Math.abs(ox)>BOUND){o.vel.x*=-.45;o.vel.z*=-.45}
 const g=height(p.x,p.z)+k.r;if(g<-.05&&p.y<.03){if(o.vel.y<-2){fx('splash',p,8);hiss(700,.8,.35,.3*vol(p))}p.y=lerp(p.y,.03,Math.min(1,dt*9));o.vel.y*=1-Math.min(1,dt*9);o.vel.y+=k.g*dt;o.vel.x*=1-dt*2;o.vel.z*=1-dt*2;o.vel.z+=dt*.5}
 else if(p.y<g){p.y=g;if(o.vel.y<-1.4){o.vel.y*=-k.b;tone('sine',190,90,.1,.2*vol(p))}else o.vel.y=0;const e=.8,sx=(height(p.x+e,p.z)-height(p.x-e,p.z))/(2*e),sz=(height(p.x,p.z+e)-height(p.x,p.z-e))/(2*e),f=1-Math.min(1,dt*2.6);o.vel.x=o.vel.x*f-sx*3*dt;o.vel.z=o.vel.z*f-sz*3*dt}};
function updateToys(dt){
 toy.t+=dt;const K=TOYS[toy.kind];for(const k in TOYS){TOYS[k].m.visible=false;TOYS[k].m.scale.setScalar(1)}const m=TOYS[toy.state=='hand'&&item!='fruit'?item:toy.kind].m;
 if(toy.state=='hand'){if(item!='fruit'&&!petting&&!BIN.on){m.visible=true;m.scale.setScalar(.42);if(hand.glove)gripToy(m,hand.glove,item);else{const wind=charge>=0?Math.min(charge,1):0;T1.set(0,item=='stick'?.03:item=='disc'?.035:.066,-.07).applyMatrix4(hand.matrixWorld);m.position.copy(T1);m.quaternion.copy(camera.quaternion);if(item=='disc')m.rotateX(.25+wind*.4)}}}
 else if(toy.state=='mouth'){m.visible=true;const d=toy.by;d.head.localToWorld(toy.pos.set(0,-.17,.78));m.position.copy(toy.pos);m.quaternion.copy(d.root.quaternion)}
 else{m.visible=true;physics(toy,K,dt);m.position.copy(toy.pos);const v=Math.hypot(toy.vel.x,toy.vel.z);if(toy.kind=='disc'){m.rotation.set(0,time*18*Math.min(1,v),0)}else{m.rotation.x+=v*dt*4;m.rotation.y+=v*dt}
  if(toy.t>1&&toy.pos.distanceTo(camera.position)<2.4&&!dinos.some(d=>!d.ro&&d.state=='chase')||toy.t>45){toy.state='hand';dinos.forEach(d=>{if(!d.ro&&d.state=='chase')d.state='attend'})}}
 for(let i=fruits.length;i--;){const f=fruits[i];f.t+=dt;physics(f,{g:13,r:.1,b:.3},dt);if(!f.by&&f.t>.5){let b=null,bd=40;for(const d of dinos){const q=d.distTo(f.pos.x,f.pos.z);if(q<bd&&d!==ride&&['idle','wander','graze','attend','come'].includes(d.state)&&d.alt<=0){b=d;bd=q}}if(b&&take(b)){f.by=b;b.state='eat';b.food=f;b.t=25}}
  if(f.t>50){scene.remove(f.m);fruits.splice(i,1)}}
}

// ---------- friendship ----------
function addLove(d,n){const a=d.love;d.love=Math.min(100,d.love+n);if(d.big&&a<RIDE_AT&&d.love>=RIDE_AT){toast(`${d.name} trusts you! Press F to ride`);jingle([523,659,784,1046])}S.love[d.key]=Math.round(d.love);dirty=true}
function feed(d){if(!d.ro){d.jawT=.55;d.chewT=1.3}setTimeout(()=>hiss(1500,2,.12,.2*vol(d.pos)),200);addLove(d,12);d.emote(3);d.say(.6);S.fed++;dirty=true;if(!d.ro&&d.state!='ridden')d.state='attend',d.t=5}
function brain(d,dt){
 const P=player.pos,dist=d.distTo(P.x,P.z);d.t-=dt;d.want=0;d.turning=0;
 if(d.chewT>0){d.chewT-=dt;d.jawT=d.chewT>0?.1+Math.abs(Math.sin(d.chewT*13))*.3:0}
 d.look=dist<11?camera.position:null;
 if(d.air>0&&d.alt>0){d.alt=Math.max(0,d.alt-dt*3.5);d.pos.y=Math.max(height(d.pos.x,d.pos.z),0)+d.alt;d.flap+=dt*5;d.flapA=1;d.want=5;if(d.alt<=0)d.air=0;return}d.air=Math.max(0,(d.air||0)-dt*2);
 // playful dinos start their own games: twirls, hops and a wiggly bow that ends in a pounce
 if(d.sp.playful&&(d.state=='idle'||d.state=='attend')&&dist<14&&!keys.E&&(d.playT=(d.playT??rr(2,4))-dt)<0){d.playT=rr(4,8);d.state='trick';d.auto=true;d.trick=pick([0,1,3,3]);d.t=d.trick==3?1.9:1.6;d.spin=0;d.lowT=0;d.want=0;d.say(.6)}
 switch(d.state){
 case'idle':if(d.t<0){const q=Math.random();if(q<.55){for(let i=0;i<8;i++){const a=rr(0,6.3),r=rr(4,d.big?26:13),x=clamp(d.home.x+Math.cos(a)*r,-175,175),z=clamp(d.home.z+Math.sin(a)*r,-160,175);if(height(x,z)>.2){d.target.set(x,0,z);d.state='wander';d.t=16;break}}}else if(d.sp.graze&&q<.85){d.state='graze';d.t=rr(4,9)}else{d.t=rr(2,6);if(Math.random()<.4)d.say(.5)}}
  if(dist<6&&d.love>30)d.turn(angDiff(Math.atan2(P.x-d.pos.x,P.z-d.pos.z),d.yaw),dt*.6);d.lowT=0;break;
 case'wander':if(d.goTo(d.target.x,d.target.z,dt,d.walk,1)||d.t<0){d.state='idle';d.t=rr(2,6)}break;
 case'graze':d.lowT=1;if(d.t<0){d.state='idle';d.lowT=0;d.t=2}break;
 case'come':d.lowT=0;if(dist<(ride?ride.r+2:0)+1.5){d.state='attend';d.t=d.follow>0?6:10;d.say(.6)}else{d.goTo(P.x,P.z,dt,dist>6?d.run:d.walk*1.6);if(d.t<0)d.state='idle'}break;
 case'attend':{const a=angDiff(Math.atan2(P.x-d.pos.x,P.z-d.pos.z),d.yaw);if(Math.abs(a)>.25)d.turn(a,dt);d.lowT=d.big&&dist<4?.8:0;if(d.follow>0&&dist>7){d.state='come';d.t=30}else if(d.t<0){d.state='idle';d.t=2;d.home={x:d.pos.x,z:d.pos.z}}break}
 case'chase':if(d.wait>0){d.wait-=dt;break}if(toy.state!='air'||d.t<0){d.state=toy.state=='mouth'&&!d.big?'escort':'attend';d.t=5;break}
  {const dx=toy.pos.x-d.pos.x,dz=toy.pos.z-d.pos.z,q=Math.hypot(dx,dz),reach=d.big?d.z1+1:d.z1+.45,hy=toy.pos.y-d.pos.y;const lead=Math.min(q/d.run,.7);d.goTo(toy.pos.x+toy.vel.x*lead,toy.pos.z+toy.vel.z*lead,dt,d.run,reach*.75);d.lowT=q<reach*2&&hy<.5*d.s?1:0;
   if(q<reach&&hy<(d.big?6:1.9)&&hy>.75&&!d.hop&&toy.t>.35&&!d.big)d.vy=4.2,d.hop=.01;
   if(q<reach&&toy.t>.35&&(hy<(d.big?5:1.5)+d.hop)){if(hy>.7&&toy.vel.length()>4){toy.caught=true;S.catches++;toast(`${d.name} caught it in the air!`)}toy.state='mouth';toy.by=d;d.state='return';d.t=40;d.lowT=0;d.jawT=.28;d.say(.5);tone('sine',300,520,.1,.2*vol(d.pos))}}break;
 case'escort':d.goTo(toy.pos.x+Math.sin(d.phase),toy.pos.z+1,dt,d.run*.85,1.5);if(toy.state!='mouth'||d.t<0){d.state='attend';d.t=5}break;
 case'return':{const stop=(ride?ride.r+1.5:0)+1.2;if(toy.by!==d||toy.state!='mouth'){d.state='idle';break}d.jawT=.28;if(dist<stop||d.t<0){d.jawT=0;toy.state='hand';toy.by=null;d.state='attend';d.t=7;d.vy=4;d.hop=.01;d.say(1);d.emote(4);addLove(d,9);S.fetch++;dirty=true;if(!toy.caught||Math.random()<.4)toast(pick([`Good dino, ${d.name}!`,`${d.name} brought it back!`,`Nice fetch, ${d.name}!`]));jingle([660,880])}else d.goTo(P.x,P.z,dt,d.run*.8,.4)}break;
 case'pet':d.want=0;d.lowT=d.sp.playful?.35:d.big?1:.25;if(!petting||petting!==d){d.state='attend';d.t=5;d.flopT=0;d.lowT=0}break;
 case'eat':{const f=d.food;if(!f||!fruits.includes(f)||d.t<0){d.state='idle';d.food=null;break}const q=Math.hypot(f.pos.x-d.pos.x,f.pos.z-d.pos.z),rc=d.z1+.7;d.lowT=q<rc*1.6?1:0;if(d.goTo(f.pos.x,f.pos.z,dt,d.run*.6,rc)){scene.remove(f.m);fruits.splice(fruits.indexOf(f),1);d.food=null;feed(d)}break}
 case'trick':if(d.trick==0){d.spin+=dt*9;if(d.spin>=6.283){d.spin=0;d.state='attend';d.t=4;d.emote(2)}}else if(d.t<0){d.flopT=0;d.state='attend';d.t=4;d.emote(2)}else if(d.trick==1&&!d.hop&&d.t>.4)d.vy=5.5,d.hop=.01;else if(d.trick==3&&d.t<.45&&!d.hop&&d.t>.3)d.vy=4.5,d.hop=.01,d.say(.7);break;
 }
 if(d.follow>0)d.follow-=dt;
}

// ---------- your own names (the species always stays visible) ----------
const esc=t=>String(t).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
function dub(d){d.name0??=d.name;d.label0??=d.label;const n=S.names[d.key]||NET.names[d.key];d.name=n||d.name0;d.label=n&&d.wild?d.name0+', '+d.label0:d.label0;return d}
let naming=null,nameBack=false;
function openNamer(d,back){if(!d)return toast('Get closer to a dinosaur to name it');naming=d;nameBack=!!back;$('book').hidden=true;for(const k in keys)keys[k]=0;charge=-1;petting=null;paused=true;document.exitPointerLock&&document.exitPointerLock();
 $('nsp').textContent=d.wild?d.name0:d.label0;$('nin').value=S.names[d.key]||'';$('nin').placeholder=d.name0;$('namer').hidden=false;$('nin').focus()}
function closeNamer(keep){const d=naming;if(!d)return;if(keep){const n=$('nin').value.replace(/\s+/g,' ').trim();if(n&&n!=d.name0)S.names[d.key]=n;else delete S.names[d.key];for(const o of dinos)if(o.key==d.key)dub(o);save();if(NET.on)cast({t:'name',k:d.key,v:S.names[d.key]||''})}
 naming=null;$('namer').hidden=true;$('nin').blur();if(nameBack)book(true);else resume();if(keep){toast(`Say hi to ${d.name}!`);d.emote(3);d.say(.7)}}
$('nok').onclick=()=>closeNamer(true);$('nno').onclick=()=>closeNamer(false);$('nin').addEventListener('keydown',e=>{e.stopPropagation();if(e.code=='Enter'||e.code=='NumpadEnter')closeNamer(true);else if(e.code=='Escape')closeNamer(false)});

// ---------- riding ----------
function toggleRide(){
 if(ride){const d=ride,a=d.yaw+Math.PI/2;ride=null;d.state='attend';d.t=6;d.jawT=0;player.pos.set(d.pos.x+Math.sin(a)*(d.r+1),0,d.pos.z+Math.cos(a)*(d.r+1));pushOut(player.pos,.4);player.pos.y=Math.max(camera.position.y-1.65,height(player.pos.x,player.pos.z));player.vy=0;d.home={x:d.pos.x,z:d.pos.z};return}
 const d=target&&target.type=='dino'?target:null;if(!d)return;if(!d.big)return toast(d.sp.playful?`${d.name} would rather play than be ridden. Try a pet or fetch`:`${d.name} is too small to ride. Try a hug`);
 if(d.love<RIDE_AT)return toast(`Pet or feed ${d.name} until you have 2 hearts`);
 if(!take(d))return toast(`${d.name} is busy with a friend right now`);
 ride=d;petting=null;d.state='ridden';d.lowT=0;d.flopT=0;d.spin=0;d.say(.8);S.rides[d.key]=1;dirty=true;toast(d.sp.wings?`Flying ${d.name}! Hold Space to go up`:`Riding ${d.name}!`)
}
function updateRide(dt,mx,mz){
 const d=ride,on=mx||mz;d.turning=0;d.look=null;d.chewT=0;
 if(d.roarT>0){d.roarT-=dt;d.jawT=d.roarT>0?.75:0;d.chant=d.roarT>0?-.3:0}
 if(d.sp.wings){const up=keys.Space,H=Math.max(height(d.pos.x,d.pos.z),0);if(d.alt<=0&&up){d.alt=.4;d.pos.y=H+.4;d.lift=5}
  if(d.alt>0){d.air=Math.min(1,(d.air||0)+dt*2.5);const sp=on?(keys.Shift?21:15):6;let vy=on?Math.sin(player.pitch)*sp*(mz<0?0:1):-1.2;if(up)vy=7;d.lift=lerp(d.lift||0,vy,Math.min(1,dt*2.5));
   d.pos.y=clamp(d.pos.y+d.lift*dt,H,75);d.alt=d.pos.y-H;d.flap+=dt*(up||d.lift>.5?9:3.2);d.flapA=lerp(d.flapA||0,up||d.lift>.5?1.1:.22,dt*4);const e=angDiff(player.yaw+Math.PI+(on?Math.atan2(-mx,Math.max(mz,.2)):0),d.yaw);d.turn(e,dt*1.3);d.want=sp;d.bank=lerp(d.bank||0,-e*.6,dt*3);d.pitch=lerp(d.pitch||0,-d.lift*.04,dt*3);
   if(d.alt<=.05&&!up){d.alt=0;d.pitch=d.bank=0;thump(d)}if(d.pos.z<-150&&d.pos.y>26&&!S.fell){S.fell=1;dirty=true}return}
  d.air=Math.max(0,(d.air||0)-dt*2.5)}
 else if(keys.Space&&!d.hop){d.vy=5.5;d.hop=.01;d.say(.3)}
 if(on){const e=angDiff(player.yaw+Math.PI+Math.atan2(-mx,mz),d.yaw);d.turn(e,dt*1.4);d.want=(keys.Shift||touch?d.run:d.run*.55)*(Math.abs(e)>1.3?.3:1)}
}

// ---------- targets and actions ----------
function findTarget(){
 let best=null,bs=1e9;const p=player.pos,f=FWD.set(-Math.sin(player.yaw),0,-Math.cos(player.yaw));
 if(ride)return null;
 for(const d of dinos){if(d.ro&&d.state=='ridden')continue;const q=d.distTo(p.x,p.z);if(q>2.7)continue;const s=Math.sin(d.yaw),c=Math.cos(d.yaw);let hit=9;for(const z of[d.z0,0,d.z1]){const dx=d.pos.x+s*z-p.x,dz=d.pos.z+c*z-p.z,l=Math.hypot(dx,dz)||1;hit=Math.min(hit,1-(dx*f.x+dz*f.z)/l)}if(hit>.55)continue;const sc=q+hit*3;if(sc<bs){bs=sc;best=d}}
 for(const o of[...eggs,...bushes]){if(o.type=='egg'&&S.eggs[MAP+o.name])continue;if(o.type=='bush'&&o.ripe<1)continue;const dx=o.pos.x-p.x,dz=o.pos.z-p.z,l=Math.hypot(dx,dz);if(l>2.6||Math.abs(o.pos.y-p.y)>3||(dx*f.x+dz*f.z)/l<.6)continue;if(l<bs){bs=l;best=o}}
 return best}
function interact(dt){ // E held
 const o=petting||target;if(!o)return;
 if(o.type=='bush'){if(!keys.E1)return;keys.E1=0;o.ripe=0;o.fruit.visible=false;fruitN+=3;bar();toast('You picked 3 jungle fruit');jingle([520,700]);return}
 if(o.type=='egg'){o.warm+=dt*.45;o.mesh.rotation.z=Math.sin(time*26)*.12*o.warm;if(Math.random()<dt*5)fx('heart',o.pos);if(o.warm>=1)hatch(o);return}
 if(['chase','return'].includes(o.state)||o.state=='trick'&&!o.auto||o.alt>0)return;if(o.auto){o.auto=false;o.spin=0}if(o.distTo(player.pos.x,player.pos.z)>3.2){petting=null;return}const mine=take(o); // two friends can pet the same dino
 if(petting!==o){petting=o;o.petN=0;o.purrT=0}if(mine)o.state='pet';o.happy=1;{o.headPos(T1);const dx=T1.x-camera.position.x,dy=T1.y-camera.position.y,dz=T1.z-camera.position.z,k=Math.min(1,dt*2);player.yaw+=angDiff(Math.atan2(-dx,-dz),player.yaw)*k;player.pitch=lerp(player.pitch,clamp(Math.atan2(dy,Math.hypot(dx,dz)),-1.1,.6),k)}o.petN+=dt;o.purrT-=dt;if(o.purrT<0){o.purrT=.55;purr(o);fx('heart',o.big&&o.headPos(T2).distanceTo(camera.position)>5?T2.set(0,-.2,-1.6).applyMatrix4(camera.matrixWorld):o.headPos(T2))}
 addLove(o,dt*9);if(o.petN>.6&&!S.pets[o.key]){S.pets[o.key]=1;dirty=true}
 if(mine&&!o.big&&o.petN>1.8&&o.love>=55&&!o.flopT){o.flopT=1;o.say(.7);toast(`${o.name} wants a belly rub!`);S.belly++}
}
function makeBaby(kind,name,x,z){return new Dino(kind,name,babyCols(kind),x,z,{baby:true,scale:1.5/BASELEN[kind]/(SPECIES[kind].scale||1),label:'Baby '+LABEL[kind],love:45})}
function hatch(o,quiet){S.eggs[MAP+o.name]=1;dirty=true;o.mesh.visible=false;const old=dinos.find(q=>q.baby&&q.key==o.name),d=old||makeBaby(o.kind,o.name,quiet?CAMP.x+rr(-12,12):o.pos.x,quiet?CAMP.z+rr(-4,16):o.pos.z+.9);if(!old)tellNew(d);else if(!take(d))return;dub(d);d.follow=quiet?0:120;
 if(!quiet){d.state='attend';d.t=20;d.emote(8);d.say(1);d.vy=4;d.hop=.01;fx('leaf',o.pos,14);jingle([523,659,784,1046,1318]);toast(`Meet ${d.name}! Your baby loves fetch too`)}}
const LABEL={trike:'Triceratops',brachio:'Brachiosaurus',rex:'T. rex',para:'Parasaurolophus',stego:'Stegosaurus',allo:'Allosaurus',carno:'Carnotaurus',spino:'Spinosaurus',raptor:'raptor',ostrich:'Gallimimus',ovi:'Oviraptor',theri:'Therizinosaurus',pachy:'Pachycephalosaurus',diplo:'Diplodocus',prosaur:'Plateosaurus',duck:'Edmontosaurus',runner:'Hypsilophodon',proto:'Protoceratops',anky:'Ankylosaurus',nodo:'Edmontonia'};
function whistle(){if(call>0)return;call=1.2;tone('sine',1100,1900,.18,.2);tone('sine',1900,1300,.28,.2,{at:.2});let n=0;for(const d of dinos){if(d===ride||['chase','return','eat'].includes(d.state))continue;const q=d.distTo(player.pos.x,player.pos.z);if((!d.wild||(q<60&&d.love>=30))&&take(d)){d.state='come';d.t=60;d.follow=d.big?0:60;d.flopT=0;d.lowT=0;n++}}toast(n?`${n} dino${n>1?'s are':' is'} coming`:'Nobody heard you')}
function trick(){
 if(ride){if(ride.roarT>0)return;ride.roarT=1.5;ride.say(1.5);if(ride.sp.voice=='roar')shake=1;for(const b of birds)b.o+=.6;return}
 let n=0;for(const d of dinos)if(!d.big&&d.love>=20&&d.distTo(player.pos.x,player.pos.z)<10&&['idle','attend','come','wander','graze'].includes(d.state)&&take(d)){d.state='trick';d.auto=false;d.trick=Math.random()*3|0;d.t=d.trick==2?2.2:1.6;d.spin=0;d.lowT=0;if(d.trick==2)d.flopT=1;d.say(.7);n++}toast(n?pick(['Ta-da!','What a trick!','Look at them go!']):'Get closer to a small dino to ask for a trick')}

// ---------- wild dinosaurs stream in around you ----------
let wildT=1,wildC=player.pos;const here=(d,m=MAP)=>d.all||d.map==m,roster=DEX.filter(d=>here(d)),locals=roster.filter(d=>d.all);
function wildSpot(sp,near,far,ahead){for(let i=0;i<30;i++){const a=ahead?player.yaw+Math.PI+rr(-.5,.5):rr(0,6.3),r=rr(near,far),x=wildC.x+Math.sin(a)*r,z=wildC.z+Math.cos(a)*r;if(Math.abs(x)<172&&z>-155&&z<175&&height(x,z)>.3&&Math.abs(height(x+2,z)-height(x-2,z))<2.5&&!pushOut(T1.set(x,0,z),1.5)&&!dinos.some(d=>d.pos.distanceTo(T2.set(x,d.pos.y,z))<8))return[x,z]}}
function spawnWild(sp,near=38,far=85,ahead){const s=wildSpot(sp,near,far,ahead);if(!s)return null;const d=wildDino(sp,s[0],s[1]);tellNew(d);if(S.love[d.key])d.love=S.love[d.key];return dub(d)}
function updateWild(dt){if(NET.on&&!NET.host)return;wildT-=dt;if(wildT>0)return;wildT=.7;const W=dinos.filter(d=>d.wild),all=everyone();wildC=pick(all);streamWild(W,all);wildC=player.pos}
function streamWild(W,all){
 // during a dino watch, keep a few dinosaurs from the list around to be found
 const want=watchLeft(),missing=want.filter(n=>!W.some(d=>d.key==n));if(missing.length&&want.length-missing.length<3){if(W.length>=11+all.length*4){const o=W.find(d=>!want.includes(d.key)&&!d.sp.playful&&d!==ride&&d!==petting&&toy.by!==d&&!busy(d)&&d.state!='eat'&&all.every(p=>d.distTo(p.x,p.z)>45));if(o){tellGone(o);removeDino(o)}}else spawnWild(DEXBY[pick(missing)],35,80);return}
 for(const d of W)if(d!==ride&&d!==petting&&toy.by!==d&&!busy(d)&&all.every(p=>d.distTo(p.x,p.z)>125)){for(const f of fruits)if(f.by===d)f.by=null;tellGone(d);removeDino(d);return}
 for(const s of locals)if(!W.some(d=>d.key==s.name)){spawnWild(s,28,60);return}
 if(W.length<11+all.length*4){const have=new Set(W.map(d=>d.key)),fresh=roster.filter(s=>!S.seen[s.name]&&!have.has(s.name)),pool=fresh.length&&Math.random()<.85?fresh:roster.filter(s=>!have.has(s.name));if(pool.length)spawnWild(pick(pool))}}
function discover(){for(const d of dinos)if(d.wild&&!S.seen[d.key]&&d.distTo(player.pos.x,player.pos.z)<14){S.seen[d.key]=1;dirty=true;toast(`Discovered ${d.key}! ${Object.keys(S.seen).length} of ${DEX.length}`);jingle([784,988])}}
function visit(sp){if(!here(sp)){if(NET.on&&!NET.host)return netMap();try{sessionStorage.setItem('walkdino.visit',sp.name)}catch(e){}save();goMap(sp.map);return}
 let d=dinos.find(d=>d.wild&&d.key==sp.name);if(!d){const W=dinos.filter(d=>d.wild&&d!==ride&&!busy(d));if(W.length>12+everyone().length*4){tellGone(W[0]);removeDino(W[0])}d=spawnWild(sp,14,22,true)||spawnWild(sp,14,45)}if(d&&!take(d))return toast(`${d.name} is busy with a friend right now`);if(d){d.state='come';d.t=40;d.love=Math.max(d.love,30);toast(`${d.name} is on the way`)}else toast('No room here. Try a clearing')}
function goMap(m,follow){if(!follow&&!netMap(m))return;save();try{localStorage.setItem('walkdino.map',m)}catch(e){}history.replaceState(null,'','#'+m);setTimeout(()=>location.reload(),NET.on?250:0)}

// ---------- HUD ----------
const heart=(on)=>`<svg viewBox="0 0 64 60"><path d="${heartP}" fill="${on?'#ff3d5c':'#8886'}"/></svg>`,hearts=l=>[0,1,2,3,4].map(i=>heart(l>=(i+1)*20-1)).join('');
function toast(t){$('toast').textContent=t;$('toast').style.opacity=1;toastT=2.6}
const ICON={ball:'<circle cx="19" cy="19" r="14" fill="#e2371d"/><path d="M5 17q14 7 28 0v5q-14 7-28 0z" fill="#fff6d8"/>',stick:'<path d="M5 30L31 8M20 17l2-9" stroke="#a87038" stroke-width="5" stroke-linecap="round"/><path d="M22 8q7-6 9 0-5 4-9 0" fill="#5fae38"/>',disc:'<ellipse cx="19" cy="20" rx="17" ry="9" fill="#1f8fe0"/><ellipse cx="19" cy="18" rx="8" ry="4" fill="#ffd12e"/>',fruit:'<circle cx="14" cy="23" r="9" fill="#ff5a1f"/><circle cx="26" cy="24" r="8" fill="#ff7d1f"/><path d="M15 14q4-10 14-8-3 9-14 8" fill="#5fae38"/>'};
function bar(){$('bar').innerHTML=[['ball','Ball'],['stick','Stick'],['disc','Frisbee'],['fruit','Fruit']].map(([k,n],i)=>`<button data-k="${k}" class="${item==k?'on':''}" aria-pressed="${item==k}">${k=='fruit'?`<em>${fruitN}</em>`:''}<svg viewBox="0 0 38 38" fill="none">${ICON[k]}</svg>${n}</button>`).join('')}
$('bar').addEventListener('click',e=>{const b=e.target.closest('button');if(b)setItem(b.dataset.k)});
function setItem(k){item=k;bar()}
const GOALS=[['Play fetch 5 times',()=>S.fetch,5],['Pet 6 different dinosaurs',()=>Object.keys(S.pets).length,6],['Feed 5 jungle fruit',()=>S.fed,5],['Give a belly rub',()=>S.belly,1],['Ride 5 different big dinosaurs',()=>Object.keys(S.rides).length,5],['Hatch the 5 eggs hidden on this map',()=>eggs.filter(e=>S.eggs[MAP+e.name]).length,5],['Fly over the waterfall on Zephyr',()=>S.fell,1],['Discover 50 dinosaurs',()=>Object.keys(S.seen).length,50],['Get 3 mid-air catches',()=>S.catches,3],['Discover all '+DEX.length+' dinosaurs',()=>Object.keys(S.seen).length,DEX.length]];
let hudT=0,lastTip='';
function hud(dt){
 toastT-=dt;if(toastT<=0)$('toast').style.opacity=0;hudT-=dt;
 $('charge').hidden=charge<0;if(charge>=0)$('charge').firstElementChild.style.width=Math.min(charge,1)*100+'%';
 if(hudT>0)return;hudT=.12;discover();
 const g=GOALS.find(g=>g[1]()<g[2]);$('goal').lastElementChild.textContent=g?`${g[0]} (${g[1]()}/${g[2]})`:'You did everything. Enjoy the dinosaurs!';
 const o=petting||target,K=(k,t)=>touch?'':`<span><kbd>${k}</kbd> ${t}</span>`;let who='',acts='';
 if(ride){acts=K('F','hop off')+K('R','call out')+K('N','rename')+(ride.sp.wings?K('Space','fly up'):K('Shift','run'))}
 else if(o&&o.type=='dino'){who=1;acts=K('E','hold to pet')+K('N','rename')+(o.big?(o.love>=RIDE_AT?K('F','ride'):`<span>Ride at 2 hearts</span>`):'')+(item=='fruit'?K('Click','feed'):'')}
 else if(o&&o.type=='egg')acts=K('E','hold to warm the egg')||'<span>Hold Pet to warm the egg</span>';else if(o)acts=K('E','pick fruit')||'<span>Tap Pet to pick fruit</span>';
 const w=$('who');w.hidden=!who;if(who){const k=o.name+o.label+Math.floor((o.love+1)/20);if(lastTip!=k){lastTip=k;w.innerHTML='<strong></strong> <span></span><br>'+hearts(o.love);w.children[0].textContent=o.name;w.children[1].textContent=o.label}}
 if($('acts').innerHTML!=acts)$('acts').innerHTML=acts;drawMap();
}
const mapBg=(()=>{const c=document.createElement('canvas');c.width=c.height=200;const x=c.getContext('2d'),im=x.createImageData(200,200),lo=C(B.ground.sand),hi=C(B.ground.moss),wa=C(0x2f8f9a),r=C(B.ground.rock);for(let j=0;j<200;j++)for(let i=0;i<200;i++){const h=height(i*2-200,j*2-200);tmpC.copy(h<0?wa:h<1.4?lo:h>14?r:hi).multiplyScalar(h<0?1:.85+Math.min(h,20)*.012).convertLinearToSRGB();im.data.set([tmpC.r*255,tmpC.g*255,tmpC.b*255,255],(j*200+i)*4)}x.putImageData(im,0,0);return c})();
function drawMap(){const x=$('map').getContext('2d'),k=1.7,P=player.pos;x.setTransform(1,0,0,1,0,0);x.fillStyle='#17352a';x.fillRect(0,0,264,264);x.translate(132,132);x.rotate(player.yaw);const X=v=>(v-P.x)*k,Z=v=>(v-P.z)*k;x.drawImage(mapBg,X(-200),Z(-200),400*k,400*k);
 for(const e of eggs)if(!S.eggs[MAP+e.name]&&Math.hypot(e.x-P.x,e.z-P.z)<75){x.fillStyle='#fff';x.beginPath();x.ellipse(X(e.x),Z(e.z),6,8,0,0,7);x.fill()}
 for(const d of dinos){x.fillStyle=d.wild?(S.seen[d.key]?'#fff6d8':'#ffd12e'):'#ff3d5c';x.strokeStyle='#000a';x.lineWidth=2;x.beginPath();x.arc(X(d.pos.x),Z(d.pos.z),d.big?7:4.5,0,7);x.fill();x.stroke()}
 netDots(x,X,Z);x.setTransform(1,0,0,1,132,132);x.fillStyle='#fff';x.strokeStyle='#000';x.beginPath();x.moveTo(0,-12);x.lineTo(8,9);x.lineTo(0,4);x.lineTo(-8,9);x.closePath();x.fill();x.stroke()}

// ---------- journal ----------
const mapCards=()=>MAPS.map(m=>`<button class="mapb ${m==MAP?'on':''}" data-m="${m}" style="background:${BIOMES[m].hex}">${BIOMES[m].name}<small>${BIOMES[m].who}</small></button>`).join('');
$('maps').innerHTML=$('p-maps').innerHTML=mapCards();
for(const i of['maps','p-maps'])$(i).addEventListener('click',e=>{const b=e.target.closest('button');if(b&&b.dataset.m!=MAP)goMap(b.dataset.m)});
$('qm').innerHTML='<option value="">All maps</option>'+MAPS.map(m=>`<option value="${m}">${BIOMES[m].name}</option>`).join('');
function dexList(){const q=$('q').value.trim().toLowerCase(),m=$('qm').value,l=DEX.filter(d=>(!m||here(d,m))&&(!q||(d.name+' '+d.label+' '+(S.names[d.name]||'')).toLowerCase().includes(q)));$('dc').textContent=`${l.length} dinosaurs shown, ${Object.keys(S.seen).length} of ${DEX.length} discovered. Sizes are estimates. Names from the Paleobiology Database.`;
 $('dl').innerHTML=l.map(d=>`<div class="r"><div><b>${S.names[d.name]?esc(S.names[d.name])+', '+d.name:d.name}</b>${S.seen[d.name]?' (discovered)':''}<small>${d.label}, ${d.known?d.len+' m long':'size uncertain'}, ${d.all?'every map':BIOMES[d.map].name}</small></div><button data-n="${d.name}">${here(d)?'Call over':'Go visit'}</button></div>`).join('')}
$('q').addEventListener('input',dexList);$('qm').addEventListener('change',dexList);
$('dl').addEventListener('click',e=>{const b=e.target.closest('button');if(b){const s=DEXBY[b.dataset.n];book(false);visit(s)}});
function tab(t){for(const b of document.querySelectorAll('.tabs button'))b.classList.toggle('on',b.dataset.t==t);for(const k of['goals','dex','maps','watch','friends'])$('p-'+k).hidden=k!=t;if(t=='dex')dexList()}
document.querySelector('.tabs').addEventListener('click',e=>{const b=e.target.closest('button');if(b)tab(b.dataset.t)});
function book(on){if(on===!$('book').hidden)return;$('book').hidden=!on;$(on?'p-friends':'fslot').append($('friends'));for(const k in keys)keys[k]=0;charge=-1;if(on){paused=true;document.exitPointerLock&&document.exitPointerLock();$('jt').innerHTML='<h3>Goals</h3>'+GOALS.map(g=>`<div class="r ${g[1]()>=g[2]?'done':''}"><span>${g[0]}</span><b>${Math.min(g[1](),g[2])}/${g[2]}</b></div>`).join('');
  $('jd').innerHTML='<h3>Your crew</h3>'+dinos.filter(d=>!d.wild).map(d=>`<div class="r"><span>${esc(d.name)}<small>${d.label}, ${Math.round(Math.max(0,d.distTo(player.pos.x,player.pos.z)))} m away</small></span><span class="rn">${hearts(d.love)}<button data-r="${dinos.indexOf(d)}" aria-label="Rename ${esc(d.name)}">Rename</button></span></div>`).join('');tab(document.querySelector('.tabs .on')?.dataset.t||'goals')}else resume()}
$('jx').onclick=()=>book(false);$('jd').addEventListener('click',e=>{const b=e.target.closest('button');if(b)openNamer(dinos[b.dataset.r],true)});
const nameTarget=()=>ride||petting||(target&&target.type=='dino'?target:null);

// ---------- input ----------
const keys={},cv=$('c');
const KEYMAP={ShiftLeft:'Shift',ShiftRight:'Shift',KeyE:'E'};
addEventListener('keydown',e=>{if(e.target.matches&&e.target.matches('input,select')){if(e.code=='Escape')book(false);return}if(!started||naming)return;if(e.code=='KeyJ'||(e.code=='Escape'&&!$('book').hidden)){book($('book').hidden);return}if(paused)return;
 const k=KEYMAP[e.code]||e.code;if(['Space','Tab'].includes(e.code)||e.code.startsWith('Arrow'))e.preventDefault();if(!e.repeat){if(k=='E')keys.E1=1;if(k=='KeyF')toggleRide();if(k=='KeyQ')whistle();if(k=='KeyR')trick();if(k=='KeyB')toggleBin();if(k=='KeyN'){e.preventDefault();openNamer(nameTarget());return}if(k=='KeyG'&&charge<0)charge=0;if(k=='KeyM'){muted=!muted;if(master)master.gain.value=muted?0:.8;toast(muted?'Sound off':'Sound on')}const i=['Digit1','Digit2','Digit3','Digit4'].indexOf(e.code);if(i>=0)setItem(['ball','stick','disc','fruit'][i])}keys[k]=1});
addEventListener('keyup',e=>{const k=KEYMAP[e.code]||e.code;keys[k]=0;if(k=='KeyG'&&charge>=0){release(Math.min(charge,1));charge=-1}});
addEventListener('blur',()=>{for(const k in keys)keys[k]=0;charge=-1});
const look=(dx,dy,s=.0023)=>{s*=camera.fov/(BIN.fov||camera.fov);player.yaw-=dx*s;player.pitch=clamp(player.pitch-dy*s,-1.45,1.45)};
function lock(){if(touch||dragLook)return;try{const p=cv.requestPointerLock();if(p&&p.catch)p.catch(()=>noLock())}catch(e){noLock()}}
let everLocked=false;function noLock(){if(!everLocked&&!dragLook){dragLook=true;toast('Drag to look. Hold G to throw')}}
document.addEventListener('pointerlockerror',noLock);
document.addEventListener('pointerlockchange',()=>{locked=document.pointerLockElement===cv;if(locked)everLocked=true;else if(started&&$('book').hidden&&!paused&&!dragLook)pause()});
function pause(){paused=true;$('howto').hidden=GUIDE.on;for(const k in keys)keys[k]=0;charge=-1;$('menu').hidden=false;$('hud').hidden=true;$('play').textContent='Keep playing';save()}
function resume(){paused=false;$('menu').hidden=true;$('hud').hidden=false;$('play').blur();document.activeElement?.blur?.();audioOn();lock()}
$('play').onclick=()=>{const first=!started;started=true;resume();if(first){player.yaw=0;toast(BIOMES[MAP].name);if(touch){$('touch').hidden=false;document.body.classList.add('istouch')}let v=null;try{v=sessionStorage.getItem('walkdino.visit');sessionStorage.removeItem('walkdino.visit')}catch(e){}if(v&&DEXBY[v])setTimeout(()=>visit(DEXBY[v]),1200);guideOpen()}};
let drag=null;
cv.addEventListener('mousedown',e=>{if(paused||touch)return;if(dragLook){if(e.button==2)charge=0;else drag=1;return}if(!locked)return lock();if(e.button==0&&!BIN.on)charge=0});
addEventListener('mouseup',()=>{drag=null;if(charge>=0&&!keys.KeyG){release(Math.min(charge,1));charge=-1}});
addEventListener('mousemove',e=>{if(paused)return;if(locked||drag)look(clamp(e.movementX,-150,150),clamp(e.movementY,-150,150),locked?.0023:.005)});
addEventListener('contextmenu',e=>e.preventDefault());
addEventListener('wheel',e=>{if(paused||!started)return;const l=['ball','stick','disc','fruit'];setItem(l[(l.indexOf(item)+(e.deltaY>0?1:3))%4])},{passive:true});
let js=null,lk=null;
cv.addEventListener('pointerdown',e=>{if(e.pointerType=='mouse'||paused)return;if(e.clientX<innerWidth*.42&&!js){js={id:e.pointerId,x:e.clientX,y:e.clientY,dx:0,dy:0};$('stick').hidden=false;$('stick').style.left=e.clientX+'px';$('stick').style.top=e.clientY+'px'}else if(!lk)lk={id:e.pointerId,x:e.clientX,y:e.clientY}});
addEventListener('pointermove',e=>{if(js&&e.pointerId==js.id){let x=(e.clientX-js.x)/50,y=(e.clientY-js.y)/50;const l=Math.max(1,Math.hypot(x,y));js.dx=x/l;js.dy=y/l;$('stick').firstElementChild.style.transform=`translate(${js.dx*40}px,${js.dy*40}px)`}else if(lk&&e.pointerId==lk.id){look(e.clientX-lk.x,e.clientY-lk.y,.006);lk.x=e.clientX;lk.y=e.clientY}});
const pend=e=>{if(js&&e.pointerId==js.id){js=null;$('stick').hidden=true;$('stick').firstElementChild.style.transform=''}if(lk&&e.pointerId==lk.id)lk=null};addEventListener('pointerup',pend);addEventListener('pointercancel',pend);
const tb=(i,dn,up)=>{const b=$(i);b.addEventListener('pointerdown',e=>{e.preventDefault();dn()});if(up)for(const n of['pointerup','pointercancel','pointerleave'])b.addEventListener(n,up)};
tb('tThrow',()=>{charge=0},()=>{if(charge>=0){release(Math.min(charge,1));charge=-1}});tb('tPet',()=>{keys.E=1;keys.E1=1},()=>keys.E=0);tb('tRide',toggleRide);tb('tJump',()=>keys.Space=1,()=>keys.Space=0);tb('tCall',whistle);tb('tTrick',trick);$('tBook').onclick=()=>book(true);$('tBin').onclick=()=>toggleBin();$('tName').onclick=()=>openNamer(nameTarget());

// ---------- player ----------
function updatePlayer(dt){
 let mx=(keys.KeyD?1:0)-(keys.KeyA?1:0),mz=(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0);if(js){mx=js.dx;mz=-js.dy}
 if(keys.ArrowLeft)player.yaw+=dt*2;if(keys.ArrowRight)player.yaw-=dt*2;const P=player.pos,l=Math.hypot(mx,mz);if(l>1){mx/=l;mz/=l}
 if(ride){updateRide(dt,mx,mz);return}
 const g0=height(P.x,P.z),swim=g0<-1.05,run=keys.Shift||(js&&l>.95),v=(swim?2.6:run?7.6:4.3)*dt*(petting?0:1),s=Math.sin(player.yaw),c=Math.cos(player.yaw),nx=P.x+(mx*c-mz*s)*v,nz=P.z+(-mx*s-mz*c)*v;
 const slope=(height(nx,nz)-P.y)/Math.max(v,.001);if(slope<1.35||!player.ground){P.x=nx;P.z=nz}else{ // slide along steep ground
  if((height(nx,P.z)-P.y)/Math.max(v,.001)<1.1)P.x=nx;else if((height(P.x,nz)-P.y)/Math.max(v,.001)<1.1)P.z=nz}
 pushOut(P,.4,P.y);for(const d of dinos){if(d.alt>1||Math.abs(d.pos.x-P.x)>9||Math.abs(d.pos.z-P.z)>9)continue;const q=d.distTo(P.x,P.z)-.3;if(q<0){const k=Math.sin(d.yaw),e=Math.cos(d.yaw),lz=clamp((P.x-d.pos.x)*k+(P.z-d.pos.z)*e,d.z0,d.z1),dx=P.x-d.pos.x-k*lz,dz=P.z-d.pos.z-e*lz,m=Math.hypot(dx,dz)||1;P.x-=dx/m*q*.6;P.z-=dz/m*q*.6}}
 P.x=clamp(P.x,-BOUND,BOUND);P.z=clamp(P.z,-BOUND,BOUND);
 const g=Math.max(height(P.x,P.z),-1.05);if(keys.Space&&player.ground){player.vy=5.4;player.ground=false}player.vy=Math.max(player.vy-14*dt,-14);P.y+=player.vy*dt;if(P.y<=g||(player.ground&&P.y-g<.35)){P.y=player.ground?lerp(P.y,g,Math.min(1,dt*16)):g;if(P.y<g-.4)P.y=g;player.vy=0;player.ground=true}else player.ground=false;
 const mv=player.ground&&l>.1&&!petting;if(mv){const o=player.bob;player.bob+=dt*(run?11:7.4);if(Math.floor(o/Math.PI)!=Math.floor(player.bob/Math.PI)){if(g<-.05){hiss(650,.8,.2,.13);fx('splash',T1.set(P.x,.02,P.z),2)}else hiss(MAP=='snow'?1700:480,.9,.09,.1)}}
}
let camY=null;
function updateCamera(dt){
 if(ride){const d=ride,f=d.frames[d.saddleRing];T1.copy(f.p).addScaledVector(f.u,f.ry);d.root.updateMatrixWorld(true);d.pose.localToWorld(T1);player.pos.copy(d.pos);T1.y+=.98;camY=camY==null?T1.y:lerp(camY,T1.y,Math.min(1,dt*(d.alt>0?14:9)));camera.position.set(T1.x,camY,T1.z)}
 else{camY=null;const b=Math.sin(player.bob*2)*.028;camera.position.set(player.pos.x,player.pos.y+1.65+b,player.pos.z)}
 shake=Math.max(0,shake-dt*1.6);camera.rotation.set(player.pitch+Math.sin(time*47)*shake*.018,player.yaw+Math.sin(time*39)*shake*.014,0);
 // hand pose: idle, wind-up, or stroking a dino
 const h=hand,w=charge>=0?Math.min(charge,1):0,k=Math.min(1,dt*10);let x=.34,y=-.3+Math.sin(player.bob)*.012,z=-.62,rx=.25;if(w){x=.34;y=-.2+w*.1;z=-.56+w*.06;rx=.5+w*.55}x=Math.min(x,Math.tan(camera.fov*Math.PI/360)*camera.aspect*-z*.6);if(petting){x=.1+Math.sin(time*4.5)*.11;y=-.02+Math.cos(time*9)*.018;z=-.78;rx=.42}
 h.position.set(lerp(h.position.x,x,k),lerp(h.position.y,y,k),lerp(h.position.z,z,k));h.rotation.set(lerp(h.rotation.x,rx,k),petting?.6+Math.sin(time*4.5)*.2:0,0);if(hand.glove)moveGlove(hand.glove,dt,toy.state=='hand'&&item!='fruit'&&!petting&&item,item=='fruit'&&!petting?Math.PI:0);holdFruit.visible=item=='fruit'&&fruitN>0&&!petting;camera.updateMatrixWorld(true);
}
function menuCam(){const a=time*.05+.6,x=CAMP.x+Math.cos(a)*13,z=CAMP.z+3+Math.sin(a)*13;camera.position.set(x,Math.max(height(x,z),0)+2.3,z);camera.lookAt(CAMP.x,height(CAMP.x,CAMP.z)+2.6,CAMP.z);hand.visible=false}

// ---------- main loop ----------
spawnAll();for(const d of dinos){dub(d);if(S.love[d.key])d.love=S.love[d.key]}for(const e of eggs)if(S.eggs[MAP+e.name])hatch(e,true);
{ // a few wild ones are already grazing in view when the page opens
 const n=MAP=='amazon'?3:7,sp=roster.slice().sort(()=>Math.random()-.5);player.yaw=0;for(let i=0;i<n;i++)spawnWild(sp[i],10,34)}
player.pos.y=height(player.pos.x,player.pos.z);bar();
let last=performance.now(),slow=0,frames=0,birdT=2,saveT=0;
function tick(dt){
 time+=dt;call-=dt;
 if(!paused){if(charge>=0)charge+=dt*1.1;updatePlayer(dt);target=findTarget();if(keys.E&&!ride)interact(dt);else petting=null;keys.E1=0}
 if(!paused||NET.on&&started)updateWild(dt);
 if(!paused||!started||NET.on)for(const d of dinos.slice()){const q=d.distTo(player.pos.x,player.pos.z);d.far=q>70;d.root.visible=q<190;d.acc=(d.acc||0)+dt;if(d.far&&(frames+dinos.indexOf(d))%4)continue;const t=Math.min(d.acc,.12);d.acc=0;if(d.ro)netStep(d,t);else{if(d!==ride)brain(d,t);d.step(t)}if(q<190)d.animate(t)}
 for(const b of bushes)if(b.ripe<1){b.ripe+=dt/40;if(b.ripe>=1)b.fruit.visible=true}
 if(started){hand.visible=true;updateCamera(dt);watchTick(dt);if(!paused||NET.on)updateToys(dt);hud(dt);guideTick(dt)}else menuCam();
 updateFx(dt);updateCritters(time,camera.position);updateSetPieces(dt,time,camera.position);updateSky(paused&&started?0:dt,camera.position);
 if(AC){birdT-=dt;if(birdT<0){birdT=rr(1.5,6);if(MAP!='snow'&&nightAmt<.6){const f=rr(1600,3400),n=2+Math.random()*4|0;for(let i=0;i<n;i++)tone('sine',f,f*rr(.8,1.35),.1,.035,{at:i*.13})}}audioOn.river.gain.value=.16*(1-ss(0,26,Math.max(0,riverD(camera.position.x,camera.position.z))))+.35*(1-ss(10,80,Math.hypot(camera.position.x-riverX(FALLZ),camera.position.z-FALLZ)))}
 netTick(dt);
 saveT-=dt;if(dirty&&saveT<0){saveT=2;save()}
}
function loop(now){
 requestAnimationFrame(loop);const raw=(now-last)/1000;last=now;const dt=Math.min(raw,.05);frames++;tick(dt);
 if(raw<.25){slow=lerp(slow,raw,.03);if(frames>150&&frames%90==0){if(slow>.028&&gfxDown());else if(slow>.03&&pixelRatio>.65){pixelRatio-=.2;renderer.setPixelRatio(pixelRatio);resize()}else if(slow>.036&&sun.shadow.mapSize.x>1024){sun.shadow.mapSize.set(1024,1024);sun.shadow.map?.dispose();sun.shadow.map=null}}}
 renderFrame(dt);
}
wearGlove();guideInit();netInit();$('play').disabled=false;$('play').textContent='Play';requestAnimationFrame(loop);
addEventListener('pagehide',save);

// Dino watching: look through binoculars to identify wild dinosaurs and fill in a checklist, alone or shared with friends.
const WATCH={on:false,list:[],found:{}},BIN={on:false,k:0,d:null,t:0,fov:0};
const watchLeft=()=>WATCH.on?WATCH.list.filter(n=>!WATCH.found[n]):[];
function toggleBin(v=!BIN.on){if(ride&&v)return toast('Hop off to use your binoculars');BIN.on=v;BIN.d=null;BIN.t=0;charge=-1;$('bino').hidden=!v;if(v)hiss(2200,3,.08,.12)}
function newList(){const a=roster.slice().sort(()=>Math.random()-.5),out=[],near=dinos.filter(d=>d.wild).map(d=>d.key).slice(0,3);for(const n of near)if(!out.includes(n))out.push(n);for(const s of a){if(out.length>=8)break;if(!out.includes(s.name)&&s.kind!=='compy')out.push(s.name)}return out}
function startWatch(){setWatch(newList(),{},true);cast({t:'watch',l:WATCH.list,f:{}})}
function stopWatch(){WATCH.on=false;WATCH.list=[];WATCH.found={};cast({t:'watch',l:[]});watchUI()}
function setWatch(l,f,mine){l=(Array.isArray(l)?l:[]).filter(n=>typeof n=='string'&&Object.hasOwn(DEXBY,n)).slice(0,12);WATCH.list=l;WATCH.on=l.length>0;WATCH.found={};for(const n of l)if(f&&Object.hasOwn(f,n))WATCH.found[n]=netClean(f[n],14)||'A friend';watchUI();if(WATCH.on)toast(mine?`Dino watch started! Spot ${l.length} dinosaurs`:'A friend started a dino watch!')}
function spotted(n,by,mine){if(!WATCH.on||!WATCH.list.includes(n)||WATCH.found[n])return false;WATCH.found[n]=by;if(mine)cast({t:'spot',k:n,n:by});const left=watchLeft().length;jingle(left?[659,880]:[523,659,784,1046,1318]);toast(left?`${mine?'You':by} spotted ${n}! ${left} to go`:'You found every dinosaur on the list!');watchUI();return true}
function watchUI(){const on=WATCH.on,done=WATCH.list.length-watchLeft().length;$('wlist').hidden=!on;$('wgo').textContent=on?'New list':'Start watching';$('wstop').hidden=!on;for(const id of['wlist','wbook']){const e=$(id);e.textContent='';if(!on)continue;const h=document.createElement('b');h.textContent=`Dino watch ${done}/${WATCH.list.length}`;e.append(h);for(const n of WATCH.list){const r=document.createElement('span'),f=WATCH.found[n];r.className=f?'got':'';r.textContent=(f?'✓ ':'')+n;const s=document.createElement('small');s.textContent=f?'by '+f:DEXBY[n].label;r.append(s);e.append(r)}}}
// is anything (a hill) between the camera and the dinosaur?
function clearView(to){for(let i=1;i<14;i++){T1.lerpVectors(camera.position,to,i/14);if(height(T1.x,T1.z)>T1.y+.4)return false}return true}
function watchTick(dt){
 if(ride&&BIN.on)toggleBin(false);BIN.fov||=camera.fov;BIN.k=lerp(BIN.k,BIN.on?1:0,Math.min(1,dt*10));const f=lerp(BIN.fov,16,BIN.k);if(Math.abs(f-camera.fov)>.02){camera.fov=f;camera.updateProjectionMatrix()}if(!BIN.on)return;hand.visible=false;
 let best=null,bs=1;camera.getWorldDirection(FWD);for(const d of dinos){if(!d.wild)continue;T2.copy(d.pos);T2.y+=d.sp.legs[0].y*d.s;const q=T2.distanceTo(camera.position);if(q>130)continue;const a=FWD.angleTo(T1.copy(T2).sub(camera.position)),r=a/(.035+Math.max(d.z1,.6)/q*.9);if(r<bs&&clearView(T2)){bs=r;best=d}}
 if(best!==BIN.d){BIN.d=best;BIN.t=0}
 if(best){const was=BIN.t;BIN.t+=dt;if(was<1.1&&BIN.t>=1.1){tone('sine',900,1300,.12,.12);if(!spotted(best.key,myName(),true)&&!S.seen[best.key])toast(`Discovered ${best.key}!`);if(!S.seen[best.key]){S.seen[best.key]=1;dirty=true}}}
 const t=!best?'Look for a wild dinosaur':BIN.t<1.1?'Hold steady...':best.key+', '+DEXBY[best.key].label+(WATCH.on?WATCH.list.includes(best.key)?' (on the list)':' (not on the list)':'');if($('bname').textContent!=t)$('bname').textContent=t;$('bbar').style.width=(best?Math.min(BIN.t/1.1,1)*100:0)+'%'}
$('wgo').onclick=startWatch;$('wstop').onclick=stopWatch;
$('wadd').onclick=()=>tab('friends');

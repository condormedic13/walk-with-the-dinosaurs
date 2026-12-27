// First-time tutorial: a few short steps, each finished by doing it. New players get it automatically;
// anyone can replay it from the menu or the journal. Progress is kept, so a map change does not restart it.
const GUIDE={on:false,i:0,t:0,ok:0,pal:null,shown:''},GKEY='walkdino.guide';
const gsave=v=>{try{localStorage.setItem(GKEY,v)}catch(e){}};
const garrow=new THREE.Mesh(new THREE.ConeGeometry(.16,.34,5),new THREE.MeshBasicMaterial({color:0xffd12e,depthTest:false,fog:false,transparent:true}));
garrow.rotation.x=Math.PI;garrow.renderOrder=9;garrow.visible=false;scene.add(garrow);
const gkey=(k,t)=>touch?`<b>${t||k}</b>`:`<kbd>${k}</kbd>`;
const gdist=d=>d.distTo(player.pos.x,player.pos.z);
// the nearest dinosaur that fits and that no friend is using: your own first, then wild ones, and flyers last
const grank=(d,big)=>(d.sp.wings?500:0)+(d.wild?200:0)-(!big&&d.key=='Cass'?100:0)+Math.min(gdist(d),190);
const gpal=big=>dinos.filter(d=>!d.baby&&!!d.big==big&&!d.ro).sort((a,b)=>grank(a,big)-grank(b,big))[0]||null;
// which way to turn when the dinosaur is out of view
function gwhere(d){const a=angDiff(Math.atan2(player.pos.x-d.pos.x,player.pos.z-d.pos.z),player.yaw);return Math.abs(a)<.6?'under the yellow arrow':Math.abs(a)>2.3?'behind you':a>0?'to your left':'to your right'}
function gcall(big){const g=GUIDE;if(!g.pal||g.pal.ro||!dinos.includes(g.pal))g.pal=gpal(big);const d=g.pal;if(d&&d!==ride&&gdist(d)>6&&['idle','walk','wander','attend','graze'].includes(d.state)&&take(d)){d.state='come';d.t=60;d.follow=0;d.flopT=0;d.lowT=0}return d}
// each step: say() is the instruction, done() finishes it, hot() is the phone button that glows
const GSTEPS=[
 {name:'Look around',start:g=>{g.x=player.pos.x;g.z=player.pos.z;g.walk=0;g.look=0;g.yaw=player.yaw},
  tick:g=>{g.walk+=Math.min(1,Math.hypot(player.pos.x-g.x,player.pos.z-g.z));g.look+=Math.abs(angDiff(player.yaw,g.yaw));g.x=player.pos.x;g.z=player.pos.z;g.yaw=player.yaw},
  say:g=>{const w=touch?'Drag on the <b>left</b> side of the screen to walk.':`Use ${gkey('W')} ${gkey('A')} ${gkey('S')} ${gkey('D')} to walk.`,l=touch?'Drag on the <b>right</b> side to look around.':dragLook?'Drag with the mouse to look around.':'Move the mouse to look around.';return g.walk>=4?l:g.look>=.6?w:w+' '+l},done:g=>g.walk>=4&&g.look>=.6},
 {name:'Call your dinosaurs',start:g=>{g.called=false},tick:g=>{if(call>0)g.called=true},say:()=>`${touch?'Tap':'Press'} ${gkey('Q','Call')} to whistle. Your dinosaurs will come running.`,done:g=>g.called,hot:()=>'tCall'},
 {name:'Make a friend',start:g=>{g.pet=0;gcall(false)},tick:(g,dt)=>{g.mark=gcall(false);if(petting)g.pet+=dt},
  say:g=>{const d=g.pal;return petting?'Keep going. Petting fills up their hearts.':d&&gdist(d)>2.7?`${esc(d.name)} is ${gwhere(d)}. Walk right up close.`:`Look at ${d?esc(d.name):'a dinosaur'} and hold ${gkey('E','Pet')} to pet.`},done:g=>g.pet>1.5,hot:g=>petting||g.pal&&gdist(g.pal)<2.7?'tPet':null},
 {name:'Play fetch',start:g=>{g.n=S.fetch},say:()=>toy.state!='hand'?'Good throw! Wait for a dinosaur to bring it back.':item=='fruit'?`${touch?'Tap <b>Ball</b>':`Press ${gkey('1')}`} to hold the ball.`:touch?`Hold ${gkey('','Throw')}, then let go. The longer you hold, the farther it flies.`:'Hold the <b>mouse button</b>, then let go. The longer you hold, the farther it flies.',done:g=>S.fetch>g.n,hot:()=>toy.state=='hand'&&item!='fruit'?'tThrow':null},
 {name:'Go for a ride',start:g=>{g.rode=0;gcall(true)},tick:(g,dt)=>{if(ride){g.rode+=dt;g.mark=null}else{g.mark=gcall(true);if(g.rode<3)g.rode=0}},skip:()=>!ride&&!gpal(true),
  say:g=>{const d=g.pal,n=d?esc(d.name):'your dinosaur';if(ride)return g.rode<3?`You're riding! ${touch?'Drag on the left side to steer.':ride.sp.wings?`Hold ${gkey('Space')} to fly up.`:`Steer with ${gkey('W')} ${gkey('A')} ${gkey('D')} and hold ${gkey('Shift')} to run.`}`:`Have fun! ${touch?'Tap':'Press'} ${gkey('F','Ride')} when you want to hop off.`;if(!d)return'Find a big dinosaur to ride.';return gdist(d)>2.7?`Big dinosaurs can carry you. ${n} is ${gwhere(d)}. Walk right up close.`:d.love<RIDE_AT?`Hold ${gkey('E','Pet')} until ${n} has 2 hearts.`:`${n} trusts you. ${touch?'Tap':'Press'} ${gkey('F','Ride')} to climb on.`},
  done:g=>g.rode>=3&&!ride,hot:g=>ride?(g.rode>=3?'tRide':null):g.pal&&gdist(g.pal)<2.7?(g.pal.love>=RIDE_AT?'tRide':'tPet'):null},
 {name:"You're ready",start:g=>{g.left=16},tick:(g,dt)=>{g.left-=dt},say:()=>`${touch?'Tap':'Press'} ${gkey('J','Journal')} for goals, maps, dino watching and playing with friends. ${touch?'Tap':'Press'} ${gkey('N','Rename')} to name a dinosaur.`,done:g=>g.left<0||!$('book').hidden,hot:()=>'tBook',last:1}];
function guideStart(i=0){GUIDE.on=true;GUIDE.ok=0;document.body.classList.add('guiding');gsave(i);gstep(i)}
function gstep(i){const g=GUIDE;while(GSTEPS[i]?.skip?.())i++;if(i>=GSTEPS.length)return guideEnd();g.i=i;g.pal=null;g.mark=null;gsave(i);GSTEPS[i].start(g);gdraw()}
function guideEnd(){GUIDE.on=false;gsave('done');garrow.visible=false;ghot(null);$('guide').hidden=true;document.body.classList.remove('guiding')}
function ghot(id){if(GUIDE.hot===id)return;GUIDE.hot=id;for(const b of document.querySelectorAll('#touch .hot'))b.classList.remove('hot');if(id)$(id).classList.add('hot')}
function gdraw(){const g=GUIDE,s=GSTEPS[g.i],html=g.ok>0?'Nice work!':s.say(g),key=g.i+html;$('guide').hidden=false;if(g.shown===key)return;g.shown=key;$('gname').textContent=s.name;$('gsay').innerHTML=html;$('gdots').innerHTML=GSTEPS.map((_,i)=>`<i class="${i<g.i||i==g.i&&g.ok>0?'got':i==g.i?'now':''}"></i>`).join('');$('gdots').setAttribute('aria-label',`Step ${g.i+1} of ${GSTEPS.length}`);$('gnext').lastChild.textContent=s.last?' Finish':' Skip step';$('gend').hidden=!!s.last}
function guideTick(dt){
 const g=GUIDE;if(!g.on)return;const s=GSTEPS[g.i];if(paused){if(s.last&&!$('book').hidden)guideEnd();return}
 if(g.ok>0){g.ok-=dt;ghot(null);garrow.visible=false;if(g.ok<=0)return gstep(g.i+1);return gdraw()}
 s.tick&&s.tick(g,dt);if(s.done(g)){if(s.last)return guideEnd();g.ok=1.3;jingle([660,880,1100]);return gdraw()}
 g.t-=dt;if(g.t<=0){g.t=.15;gdraw();ghot(touch&&s.hot?s.hot(g):null)}
 const d=g.mark;garrow.visible=!!d&&!petting;if(garrow.visible){d.headPos(garrow.position);garrow.position.y+=.55+(d.big?.5:0)+Math.sin(time*5)*.09;garrow.scale.setScalar(clamp(garrow.position.distanceTo(camera.position)/5,1,5));garrow.rotation.y=time*2}}
// called the first time Play is pressed
function guideOpen(){let v=null;try{v=localStorage.getItem(GKEY)}catch(e){}if(GUIDE.on||v=='done')return;if(v==null&&(S.fetch||Object.keys(S.pets).length||Object.keys(S.rides).length))return gsave('done');guideStart(clamp(parseInt(v)||0,0,GSTEPS.length-1))}
function guideInit(){
 $('gnext').onclick=()=>{if(GUIDE.on&&GUIDE.ok<=0)gstep(GUIDE.i+1)};$('gend').onclick=guideEnd;
 $('howto').onclick=()=>{guideStart();$('play').click()};$('greplay').onclick=()=>{guideStart();book(false)};
 addEventListener('keydown',e=>{if(!GUIDE.on||!started||paused||naming||e.repeat)return;if(e.code=='Enter'){e.preventDefault();$('gnext').click()}else if(e.code=='KeyX'&&!$('gend').hidden)guideEnd()})}

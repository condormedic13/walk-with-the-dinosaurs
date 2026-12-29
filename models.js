// Detailed sculpted models, attached to the same moving skeleton the simple dinos use.
// T. rex: "Tyrant King - Tyrannosaurus" by Marcel Schanz (sketchfab.com/mschanz), CC BY 4.0. Simplified, recoloured slightly and rigged for this game.
// Player's hand: "Hand and arm for first person perspective" by Igor.Jop (sketchfab.com/Igor.Jop), CC BY 4.0. Simplified and brightened.
// Truidon: "Troodon" by TheAquaticSpinosaurid (sketchfab.com/TheCyanSpino), CC BY 4.0. Simplified and rigged for this game.
SPECIES.rex={...SPECIES.rex,model:'trex',hl:1.5,z:[-1.6,3.9],
 rings:[[-5.82,2.6,.04,.04],[-4.3,2.58,.1,.16],[-2.76,2.55,.24,.32],[-1.21,2.5,.42,.52],[.02,2.48,.74,.76],[1.1,2.5,.72,.8],[1.95,2.6,.62,.74],[2.49,2.8,.44,.66],[2.96,3,.36,.5]],
 legs:[-1,1].map(s=>({x:s*.75,y:2.41,z:.02,a:1.053,b:1.08,m:.8,r:.36,off:s<0?0:.5}))};
SPECIES.truidon={...SPECIES.raptor,label:'Truidon',model:'truidon',hl:.36,hs:1,stripe:1,z:[-.5,1],arms:[.12,.78,.46,.2],
 rings:[[-1.6,.89,.012,.012],[-1.2,.87,.035,.035],[-.75,.845,.05,.055],[-.32,.84,.08,.09],[0,.8,.13,.17],[.28,.82,.155,.18],[.48,.85,.11,.15],[.62,.95,.07,.1],[.74,1.07,.06,.075],[.84,1.16,.06,.065]],
 legs:[-1,1].map(s=>({x:s*.125,y:.831,z:0,a:.314,b:.416,m:.238,r:.09,off:s<0?0:.5}))};
BASELEN.truidon=2.8;
// Cassidyodon: a made-up dinosaur. A sleek two-legged runner with a crest, feathered arms and a tail fan that is for playing with, not riding.
const CASSIDY=[0x4cab78,0xfff0c4,0x2a6a58,0xffb03a];
HEADS.cassidy={...HEADS.raptor,up:[[-.32,0,.2,.2],[-.05,.08,.32,.33],[.2,.1,.31,.31],[.42,.03,.24,.21],[.62,-.01,.185,.15],[.78,-.03,.12,.095],[.83,-.03,.02,.02]],jaw:[[0,0,.23,.09],[.35,0,.19,.075],[.64,.03,.115,.05],[.69,.04,.02,.02]],eye:[.255,.13,.25,.165],teeth:0};
SPECIES.cassidy={...SPECIES.raptor,label:'Cassidyodon',head:'cassidy',hl:.47,playful:1,feathers:0,pitch:1.2,run:9.5,
 rings:[[-1.75,1.08,.012,.012],[-1.25,.98,.035,.04],[-.75,.87,.065,.08],[-.35,.81,.12,.155],[0,.79,.165,.22],[.3,.81,.165,.215],[.52,.9,.115,.155],[.67,1.04,.08,.095],[.78,1.18,.07,.08],[.9,1.27,.066,.072]]};
BASELEN.cassidy=2.95;DEXBY.Cassidyodon.cols=CASSIDY;DEXBY.Cassidyodon.all=true; // lives on every map
{const bh=Dino.prototype.buildHead,ex=Dino.prototype.extras,bl=Dino.prototype.buildLegs,TEAL=0x27b3a4;
 // one feather: a folded blade from base along dir, widest past the middle, with a coloured tip
 const plume=(b,base,dir,side,len,w,col,tip)=>{const d=new V3(...dir).normalize(),s=new V3(...side).normalize(),u=new V3().crossVectors(d,s).normalize(),W=[.35,.85,1,.75,0],c=C(col),t=C(tip),at=(k,e)=>{const q=k/4,h=W[k]*w*e;return base.map((v,i)=>v+d.getComponent(i)*len*q+s.getComponent(i)*h+u.getComponent(i)*(Math.abs(h)*-.35+len*.1*q*q))};
  for(let k=0;k<4;k++){const a=c.clone().lerp(t,k>1?.35+k*.2:0),z=a.clone().multiplyScalar(.8);b.quad(at(k,0),at(k+1,0),at(k+1,1),at(k,1),a).quad(at(k,-1),at(k+1,-1),at(k+1,0),at(k,0),z)}};
 Dino.prototype.buildHead=function(hs){bh.call(this,hs);if(this.kind!='cassidy')return;const b=new Build(),[T,,M,A]=this.hex;
  for(let i=0;i<9;i++){const k=i/8,x=(i%3-1)*.09;plume(b,[x,.31-k*.1,.2-k*.42],[x*1.5,1.05-k*.75,-1],[1,0,0],.62-Math.abs(k-.35)*.35,.065,i%2?M:T,i%2?A:TEAL)}
  for(const s of[-1,1])for(let i=0;i<4;i++)plume(b,[s*.21,.1-i*.08,-.06],[s*.35,-.1-i*.1,-1],[0,1,0],.4,.06,T,M);
  // rosy cheeks, a little smile and an extra sparkle in each eye
  for(const s of[-1,1]){b.add(ico(.075,1),0xff9a8c,[s*.262,-.035,.37],[0,s*.35,0],[.35,.75,1.1]);b.add(cyl(.013,.013,.13,5),0x1d3d34,[s*.235,-.075,.44],[1.1,s*.3,0])}
  for(const g of this.eyes){const q=new THREE.Mesh(sph,eyeG),s=Math.sign(g.position.x);q.position.set(s*.84,-.25,.12);q.scale.setScalar(.1);g.add(q)}
  this.head.add(mesh(b.geo(),extraMat))};
 Dino.prototype.buildLegs=function(){bl.call(this);if(this.kind!='cassidy')return;const[T,,M]=this.hex;this.legs.forEach(l=>{const b=new Build(),s=Math.sign(l.x);for(let r=0;r<4;r++)for(let i=0;i<5;i++){const a=-2.2+i*.95,R=l.r*(1.2-r*.13);plume(b,[Math.sin(a)*R*s,-.02-r*.075,Math.cos(a)*R*1.3],[Math.sin(a)*.35*s,-1,Math.cos(a)*.3-.35],[Math.cos(a)*s,0,-Math.sin(a)],.17,.045,(r+i)%3?T:M,r==3?TEAL:M)}l.A.add(mesh(b.geo(),extraMat))})};
 Dino.prototype.extras=function(){ex.call(this);if(this.kind!='cassidy')return;const[T,Y,M,A]=this.hex,R=this.sp.rings,n=R.length;
  for(let ri=1;ri<this.N;ri++){const k=Math.min(ri/this.SUB|0,n-2),t=ri/this.SUB-k,rx=lerp(R[k][2],R[k+1][2],t),ry=lerp(R[k][3],R[k+1][3],t),b=new Build(),tail=ri<13,m=tail?5:9;
   for(let i=0;i<m;i++){const a=lerp(-.35,Math.PI+.35,(i+(ri%2)*.5)/m),c=Math.cos(a),y=Math.sin(a);plume(b,[c*rx*.96,y*ry*.96,0],[c*.3,y*.22+.02,-1],[-y,c,0],tail?.17:.15+rx*.35,.03+rx*.17,(i+ri)%4?T:M,ri%5==0?TEAL:M)}
   if(ri<11)for(const s of[-1,1])plume(b,[s*rx*.8,0,0],[s*(.5+ri*.035),.06,-1],[1,0,s*.6],.5-ri*.024,.052,ri%2?M:T,ri%2?A:TEAL);
   const q=mesh(b.geo(),extraMat);q.matrixAutoUpdate=false;this.pose.add(q);this.att.push({m:q,ri,up:0})}
  const l=this.sp.arms[3];this.arms.forEach((g,j)=>{const s=j?1:-1,b=new Build();for(let i=0;i<9;i++){const q=i/8;plume(b,[s*.035,-l*(.35+q*.7),l*(.05+q*.75)],[s*.3,-.5-q*.35,-1+q*.25],[0,1,-.55],.3+q*.2,.05,i%2?M:T,i%2?A:TEAL)}for(let i=0;i<6;i++)plume(b,[s*.05,-l*i*.13,.03],[s*.3,-.6,-1],[0,1,-.5],.2,.05,T,M);g.add(mesh(b.geo(),extraMat))})}}
const MODELS={};
{
 // joints are [height, forward]; open = how far the mouth hangs open in the original sculpt; q = points per metre in the file
 const RIG={trex:{hip:[2.41,.02],knee:[1.39,.28],ank:[.76,-.6],toe:[0,-.35],jaw:[2.75,3.07],open:.36,q:4000,tint:.55},
  truidon:{hip:[.831,0],knee:[.537,.111],ank:[.212,-.149],toe:[0,-.041],jaw:[1.139,.871],open:.24,q:10000,tint:0,chest:.45}},M4=THREE.Matrix4;
 const legM=(x,j,a,o)=>o.makeRotationX(-a).setPosition(x,j[0],j[1]),dir=(p,q)=>Math.atan2(q[1]-p[1],-(q[0]-p[0]));
 const frameM=(f,o)=>o.makeBasis(f.r,f.u,f.t).setPosition(f.p),tmp=new M4(),rot=new M4();
 const restOf=d=>{const J=RIG[d.sp.model];d.bend({t:0,a:0,b:0},0,0,0);const inv=d.frames.map(f=>frameM(f,new M4()).invert()),e=d.frames[d.N-1],h=new M4().compose(e.p.clone().addScaledVector(e.t,d.sp.hl*.12),new THREE.Quaternion(),d.head.scale);inv.push(h.invert());
  for(const l of d.legs)inv.push(legM(l.x,J.hip,dir(J.hip,J.knee),new M4()).invert(),legM(l.x,J.knee,dir(J.knee,J.ank),new M4()).invert(),legM(l.x,J.ank,dir(J.ank,J.toe),new M4()).invert(),legM(l.x,J.toe,0,new M4()).invert());const hinge=new M4().makeTranslation(0,...J.jaw);return{inv,hinge,unhinge:hinge.clone().invert(),z:d.frames.map(f=>f.p.z)}};
 // models that came with their own skeleton list body parts per point: 0 spine, 1 head, 2 jaw, 3-10 legs, 11 arms
 function remap(g,R,N,J){const P=g.attributes.position,W=g.attributes.part.array,V=g.attributes.pull.array,n=P.count,si=new Uint16Array(n*4),sw=new Float32Array(n*4);const at=z=>{let k=0;while(k<N-2&&R.z[k+1]<z)k++;return[k,clamp((z-R.z[k])/(R.z[k+1]-R.z[k]),0,1)]},[ck]=at(J.chest);
  for(let i=0;i<n;i++){const[k,t]=at(P.getZ(i)/J.q),w=new Map(),add=(b,v)=>v>.004&&w.set(b,(w.get(b)||0)+v);for(let j=0;j<4;j++){const c=W[i*4+j],v=V[i*4+j]/255;if(!c){add(k,v*(1-t));add(k+1,v*t)}else add(c==11?ck:N+c-1,v)}
   pack(w,i,si,sw)}finish(g,si,sw,J.q)}
 const pack=(w,i,si,sw)=>{const e=[...w].sort((p,q)=>q[1]-p[1]).slice(0,4),s=e.reduce((q,v)=>q+v[1],0)||1;e.forEach(([q,v],j)=>{si[i*4+j]=q;sw[i*4+j]=v/s})};
 const finish=(g,si,sw,Q)=>{const P=g.attributes.position;g.setAttribute('skinIndex',new THREE.BufferAttribute(si,4));g.setAttribute('skinWeight',new THREE.BufferAttribute(sw,4));const q=new Float32Array(P.count*3);for(let i=0;i<q.length;i++)q[i]=P.array[i]/Q;g.setAttribute('position',new THREE.BufferAttribute(q,3));g.deleteAttribute('part');g.deleteAttribute('pull')};
 function bind(g,R,N){ // T. rex has no skeleton, so work out which bones pull on each point
  const P=g.attributes.position,n=P.count,si=new Uint16Array(n*4),sw=new Float32Array(n*4),HEAD=N,JAW=N+1,LEG=N+2;
  for(let i=0;i<n;i++){const x=P.getX(i)/4000,y=P.getY(i)/4000,z=P.getZ(i)/4000,w=new Map(),add=(b,v)=>v>.004&&w.set(b,(w.get(b)||0)+v);
   const nearLeg=ss(-1.25,-.85,z)*(1-ss(.75,1.1,z)),L=nearLeg*Math.max((1-ss(1.75,2.5,y))*ss(.38,.62,Math.abs(x)),(1-ss(1.35,1.6,y))*ss(.3,.4,Math.abs(x)),y<1.4?1:0);
   const H=ss(2.6,3.05,z),line=lerp(2.75,2.35,(z-3.07)/1.28)-y,K=H*ss(3.0,3.12,z)*ss(-.03,.03,line),b=1-L;
   add(HEAD,b*(H-K));add(JAW,b*K);
   if(L){const o=LEG+(x<0?0:4),a=1-ss(1.15,1.6,y),c=1-ss(.6,.92,y),f=1-ss(.1,.3,y);add(o,L*(1-a));add(o+1,L*a*(1-c));add(o+2,L*c*(1-f));add(o+3,L*f)}
   let k=0;while(k<N-2&&R.z[k+1]<z)k++;const t=clamp((z-R.z[k])/(R.z[k+1]-R.z[k]),0,1);add(k,b*(1-H)*(1-t));add(k+1,b*(1-H)*t);
   pack(w,i,si,sw)}finish(g,si,sw,4000)}
 Dino.prototype.dress=function(){
  const D=MODELS[this.sp.model];if(!D||this.baby||this.bones)return;
  const J=RIG[this.sp.model];if(!D.rest){D.rest=restOf(this);D.geos.forEach(g=>g.attributes.part?remap(g,D.rest,this.N,J):bind(g,D.rest,this.N))}
  this.pose.traverse(o=>{if(o.isMesh)o.visible=false});if(this.saddle)this.saddle.visible=this.love>=RIDE_AT;
  this.bones=[];for(let i=0;i<this.N+10;i++){const b=new THREE.Bone();b.matrixAutoUpdate=false;this.pose.add(b);this.bones.push(b)}
  const sk=new THREE.Skeleton(this.bones,this.bones.map(()=>new M4())),tint=C(this.hex[0]);tint.multiplyScalar(1/Math.max(tint.r,tint.g,tint.b)).lerp(C(0xffffff),this.wild&&J.tint?J.tint:1);
  D.geos.forEach((g,i)=>{const m=new THREE.SkinnedMesh(g,pbr(D.cards&&i?'plain':'skin',{map:D.maps[i],color:D.cards?0xc4c4c4:i?0xffffff:tint,...(D.cards&&i?{alphaTest:.14,side:THREE.DoubleSide}:{})},{scale:48}));m.shared=true;m.castShadow=m.receiveShadow=true;m.frustumCulled=false;m.bind(sk,new M4());this.pose.add(m)});this.skeleton=sk;this.pull()};
 Dino.prototype.pull=function(){const D=MODELS[this.sp.model],B=this.bones,R=D.rest,I=R.inv,N=this.N,set=(i,m,inv)=>{B[i].matrix.multiplyMatrices(m,inv);B[i].matrixWorldNeedsUpdate=true};
  for(let i=0;i<N;i++)set(i,frameM(this.frames[i],tmp),I[i]);this.head.updateMatrix();set(N,this.head.matrix,I[N]);
  B[N+1].matrix.copy(B[N].matrix).multiply(R.hinge).multiply(rot.makeRotationX(this.jaw-RIG[this.sp.model].open)).multiply(R.unhinge);B[N+1].matrixWorldNeedsUpdate=true;
  this.legs.forEach((l,k)=>['A','B','M','F'].forEach((q,j)=>{l[q].updateMatrix();set(N+2+k*4+j,l[q].matrix,I[N+1+k*4+j])}))};
 const anim=Dino.prototype.animate;Dino.prototype.animate=function(dt){anim.call(this,dt);if(this.sp.model&&!this.baby){if(this.bones)this.pull();else if(MODELS[this.sp.model]&&this.legs)this.dress()}};
 const drop=removeDino;removeDino=function(d){if(d.skeleton){d.skeleton.dispose();for(const m of d.pose.children.filter(o=>o.shared)){d.pose.remove(m);m.material.dispose()}}drop(d)};
 const pic=u=>new Promise((ok,no)=>new THREE.TextureLoader().load(u,t=>{t.flipY=false;t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;ok(t)},undefined,no));
const load=(name,parts,...pics)=>Promise.all([fetch('models/'+name+'.bin').then(r=>{if(!r.ok)throw Error(r.status);return r.arrayBuffer()}),...pics.map(p=>pic('models/'+p))]).then(([b,...maps])=>{
  const h=new Uint32Array(b,0,4);let o=16;const pad=n=>Math.ceil(n/4)*4,geos=[0,2].map(k=>{const v=h[k],n=h[k+1],g=new THREE.BufferGeometry(),take=(T,c)=>{const a=new T(b,o,c);o+=pad(a.byteLength);return a};
   g.setAttribute('position',new THREE.BufferAttribute(take(Int16Array,v*3),3));g.setAttribute('normal',new THREE.BufferAttribute(take(Int8Array,v*4),4,true));g.setAttribute('uv',new THREE.BufferAttribute(take(Uint16Array,v*2),2,true));
   if(parts){g.setAttribute('part',new THREE.BufferAttribute(take(Uint8Array,v*4),4));g.setAttribute('pull',new THREE.BufferAttribute(take(Uint8Array,v*4),4))}g.setIndex(new THREE.BufferAttribute(take(Uint16Array,n),1));return g});
  MODELS[name]={geos,maps,cards:parts}}).catch(()=>{}); // if a model cannot load, the simple dinosaur stays
 load('trex',0,'trex.jpg','trex-eye.jpg');load('truidon',1,'truidon.jpg','truidon-feathers.webp');
 load('hand',0,'hand.jpg','hand-sleeve.jpg').then(()=>{if(typeof wearGlove=='function')wearGlove()});
}

// Detailed sculpted models, attached to the same moving skeleton the simple dinos use.
// T. rex: "Tyrant King - Tyrannosaurus" by Marcel Schanz (sketchfab.com/mschanz), CC BY 4.0. Simplified, recoloured slightly and rigged for this game.
// Truidon: "Troodon" by TheAquaticSpinosaurid (sketchfab.com/TheCyanSpino), CC BY 4.0. Simplified and rigged for this game.
SPECIES.rex={...SPECIES.rex,model:'trex',hl:1.5,z:[-1.6,3.9],
 rings:[[-5.82,2.6,.04,.04],[-4.3,2.58,.1,.16],[-2.76,2.55,.24,.32],[-1.21,2.5,.42,.52],[.02,2.48,.74,.76],[1.1,2.5,.72,.8],[1.95,2.6,.62,.74],[2.49,2.8,.44,.66],[2.96,3,.36,.5]],
 legs:[-1,1].map(s=>({x:s*.75,y:2.41,z:.02,a:1.053,b:1.08,m:.8,r:.36,off:s<0?0:.5}))};
SPECIES.truidon={...SPECIES.raptor,label:'Truidon',model:'truidon',hl:.36,hs:1,stripe:1,z:[-.5,1],arms:[.12,.78,.46,.2],
 rings:[[-1.6,.89,.012,.012],[-1.2,.87,.035,.035],[-.75,.845,.05,.055],[-.32,.84,.08,.09],[0,.8,.13,.17],[.28,.82,.155,.18],[.48,.85,.11,.15],[.62,.95,.07,.1],[.74,1.07,.06,.075],[.84,1.16,.06,.065]],
 legs:[-1,1].map(s=>({x:s*.125,y:.831,z:0,a:.314,b:.416,m:.238,r:.09,off:s<0?0:.5}))};
BASELEN.truidon=2.8;
// Cassidyodon: a made-up dinosaur. Four legs, saber teeth, sweeping horns, fins on the neck and tail with room to ride bareback between.
const CASSIDY=[0x7a4fb5,0xffdcc4,0x1f9c98,0xff7452];
HEADS.cassidy={up:[[-.3,0,.24,.27],[0,.07,.32,.34],[.22,.1,.3,.31],[.45,.04,.23,.23],[.75,0,.19,.17],[.97,-.03,.14,.11],[1.03,-.04,.03,.03]],jaw:[[0,-.02,.25,.11],[.45,-.02,.17,.085],[.82,0,.11,.06],[.88,0,.02,.02]],eye:[.27,.17,.22,.085],teeth:6};
SPECIES.cassidy={...SPECIES.para,bareback:1,label:'Cassidyodon',head:'cassidy',hl:1,headP:.05,low:1.15,pitch:1.35,run:12.5,graze:1,stripe:1,
 rings:[[-4.1,1.75,.03,.03],[-2.9,1.85,.15,.18],[-1.8,1.95,.34,.42],[-.7,2.05,.6,.72],[.2,2.1,.68,.8],[1.05,2.15,.6,.72],[1.65,2.5,.36,.46],[2,2.9,.27,.33],[2.35,3.2,.24,.27]],legs:LEG4([.5,1.9,-.35,.28],[.46,1.75,1.1,.22])};
BASELEN.cassidy=7.4;DEXBY.Cassidyodon.cols=CASSIDY;
{const bh=Dino.prototype.buildHead,ex=Dino.prototype.extras;
 Dino.prototype.buildHead=function(hs){bh.call(this,hs);if(this.kind!='cassidy')return;const b=new Build(),bone=0xfff0d2,A=this.c.acc.getHex(),M=this.c.mark.getHex();
  for(const s of[-1,1]){let p=[s*.2,.34,.08];[[.075,.3,.35],[.06,.28,.75],[.045,.26,1.15],[.028,.26,1.6]].forEach(([r,l,a],i)=>{const d=[s*.35,Math.cos(a),-Math.sin(a)],n=Math.hypot(...d),q=p.map((v,k)=>v+d[k]/n*l),m=new V3().fromArray(d).normalize(),e=new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new V3(0,1,0),m));b.add(cyl(i==3?.004:r*.75,r,l*1.08,7),bone,p.map((v,k)=>(v+q[k])/2),[e.x,e.y,e.z]);p=q});
   b.add(cone(.04,.34,6),bone,[s*.13,-.2,.82],[Math.PI-.12,0,0]);for(let i=0;i<3;i++)b.add(cone(.07,.34-i*.05,4),i%2?M:A,[s*(.33+i*.01),.12-i*.13,-.12],[-1.1,0,-s*(1+i*.25)],[1,1,.4])}
  this.head.add(mesh(b.geo(),extraMat))};
 Dino.prototype.extras=function(){ex.call(this);if(this.kind!='cassidy')return;const fin=(ri,h,c)=>{const b=new Build();b.add(cone(.24,h,4),c,[0,h*.42,-.08],[-.45,.78,0],[.35,1,1.25]);const m=mesh(b.geo(),extraMat);m.matrixAutoUpdate=false;this.pose.add(m);this.att.push({m,ri,up:.92})},A=this.c.acc.getHex(),M=this.c.mark.getHex();
  for(let i=0;i<8;i++)fin(2+Math.round(i*1.45),.3+.45*Math.sin((i+1)/9*Math.PI),i%2?M:A);for(let i=0;i<5;i++)fin(22+i*2,.62-i*.07,i%2?M:A)}}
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
  D.geos.forEach((g,i)=>{const m=new THREE.SkinnedMesh(g,new THREE.MeshLambertMaterial({map:D.maps[i],color:D.cards?0xc4c4c4:i?0xffffff:tint,...(D.cards&&i?{alphaTest:.14,side:THREE.DoubleSide}:{})}));m.shared=true;m.castShadow=m.receiveShadow=true;m.frustumCulled=false;m.bind(sk,new M4());this.pose.add(m)});this.skeleton=sk;this.pull()};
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
}

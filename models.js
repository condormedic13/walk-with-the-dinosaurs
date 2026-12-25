// Detailed sculpted models, attached to the same moving skeleton the simple dinos use.
// T. rex: "Tyrant King - Tyrannosaurus" by Marcel Schanz (sketchfab.com/mschanz), CC BY 4.0. Simplified, recoloured slightly and rigged for this game.
SPECIES.rex={...SPECIES.rex,model:'trex',hl:1.5,z:[-1.6,3.9],
 rings:[[-5.82,2.6,.04,.04],[-4.3,2.58,.1,.16],[-2.76,2.55,.24,.32],[-1.21,2.5,.42,.52],[.02,2.48,.74,.76],[1.1,2.5,.72,.8],[1.95,2.6,.62,.74],[2.49,2.8,.44,.66],[2.96,3,.36,.5]],
 legs:[-1,1].map(s=>({x:s*.75,y:2.41,z:.02,a:1.053,b:1.08,m:.8,r:.36,off:s<0?0:.5}))};
const MODELS={};
{
 const J={hip:[2.41,.02],knee:[1.39,.28],ank:[.76,-.6],toe:[0,-.35],jaw:[2.75,3.07]},M4=THREE.Matrix4;
 const legM=(x,j,a,o)=>o.makeRotationX(-a).setPosition(x,j[0],j[1]),dir=(p,q)=>Math.atan2(q[1]-p[1],-(q[0]-p[0]));
 const frameM=(f,o)=>o.makeBasis(f.r,f.u,f.t).setPosition(f.p),tmp=new M4(),hinge=new M4().makeTranslation(0,...J.jaw),unhinge=hinge.clone().invert(),rot=new M4();
 let rest=null;
 const restOf=d=>{d.bend({t:0,a:0,b:0},0,0,0);const inv=d.frames.map(f=>frameM(f,new M4()).invert()),e=d.frames[d.N-1],h=new M4().compose(e.p.clone().addScaledVector(e.t,d.sp.hl*.12),new THREE.Quaternion(),d.head.scale);inv.push(h.invert());
  for(const l of d.legs)inv.push(legM(l.x,J.hip,dir(J.hip,J.knee),new M4()).invert(),legM(l.x,J.knee,dir(J.knee,J.ank),new M4()).invert(),legM(l.x,J.ank,dir(J.ank,J.toe),new M4()).invert(),legM(l.x,J.toe,0,new M4()).invert());return{inv,z:d.frames.map(f=>f.p.z)}};
 function bind(g,R,N){ // which bones pull on each point
  const P=g.attributes.position,n=P.count,si=new Uint16Array(n*4),sw=new Float32Array(n*4),HEAD=N,JAW=N+1,LEG=N+2;
  for(let i=0;i<n;i++){const x=P.getX(i)/4000,y=P.getY(i)/4000,z=P.getZ(i)/4000,w=new Map(),add=(b,v)=>v>.004&&w.set(b,(w.get(b)||0)+v);
   const nearLeg=ss(-1.25,-.85,z)*(1-ss(.75,1.1,z)),L=nearLeg*Math.max((1-ss(1.75,2.5,y))*ss(.38,.62,Math.abs(x)),(1-ss(1.35,1.6,y))*ss(.3,.4,Math.abs(x)),y<1.4?1:0);
   const H=ss(2.6,3.05,z),line=lerp(2.75,2.35,(z-3.07)/1.28)-y,K=H*ss(3.0,3.12,z)*ss(-.03,.03,line),b=1-L;
   add(HEAD,b*(H-K));add(JAW,b*K);
   if(L){const o=LEG+(x<0?0:4),a=1-ss(1.15,1.6,y),c=1-ss(.6,.92,y),f=1-ss(.1,.3,y);add(o,L*(1-a));add(o+1,L*a*(1-c));add(o+2,L*c*(1-f));add(o+3,L*f)}
   let k=0;while(k<N-2&&R.z[k+1]<z)k++;const t=clamp((z-R.z[k])/(R.z[k+1]-R.z[k]),0,1);add(k,b*(1-H)*(1-t));add(k+1,b*(1-H)*t);
   const e=[...w].sort((p,q)=>q[1]-p[1]).slice(0,4),s=e.reduce((q,v)=>q+v[1],0)||1;e.forEach(([q,v],j)=>{si[i*4+j]=q;sw[i*4+j]=v/s})}
  g.setAttribute('skinIndex',new THREE.BufferAttribute(si,4));g.setAttribute('skinWeight',new THREE.BufferAttribute(sw,4));
  const q=new Float32Array(n*3);for(let i=0;i<q.length;i++)q[i]=P.array[i]/4000;g.setAttribute('position',new THREE.BufferAttribute(q,3))}
 Dino.prototype.dress=function(){
  const D=MODELS[this.sp.model];if(!D||this.baby||this.bones)return;
  if(!rest){rest=restOf(this);D.geos.forEach(g=>bind(g,rest,this.N))}
  this.pose.traverse(o=>{if(o.isMesh)o.visible=false});if(this.saddle)this.saddle.visible=this.love>=RIDE_AT;
  this.bones=[];for(let i=0;i<this.N+10;i++){const b=new THREE.Bone();b.matrixAutoUpdate=false;this.pose.add(b);this.bones.push(b)}
  const sk=new THREE.Skeleton(this.bones,this.bones.map(()=>new M4())),tint=C(this.hex[0]);tint.multiplyScalar(1/Math.max(tint.r,tint.g,tint.b)).lerp(C(0xffffff),this.wild?.55:1);
  D.geos.forEach((g,i)=>{const m=new THREE.SkinnedMesh(g,new THREE.MeshLambertMaterial({map:D.maps[i],color:i?0xffffff:tint}));m.shared=true;m.castShadow=m.receiveShadow=true;m.frustumCulled=false;m.bind(sk,new M4());this.pose.add(m)});this.skeleton=sk;this.pull()};
 Dino.prototype.pull=function(){const B=this.bones,I=rest.inv,N=this.N,set=(i,m,inv)=>{B[i].matrix.multiplyMatrices(m,inv);B[i].matrixWorldNeedsUpdate=true};
  for(let i=0;i<N;i++)set(i,frameM(this.frames[i],tmp),I[i]);this.head.updateMatrix();set(N,this.head.matrix,I[N]);
  B[N+1].matrix.copy(B[N].matrix).multiply(hinge).multiply(rot.makeRotationX(this.jaw-.36)).multiply(unhinge);B[N+1].matrixWorldNeedsUpdate=true;
  this.legs.forEach((l,k)=>['A','B','M','F'].forEach((q,j)=>{l[q].updateMatrix();set(N+2+k*4+j,l[q].matrix,I[N+1+k*4+j])}))};
 const anim=Dino.prototype.animate;Dino.prototype.animate=function(dt){anim.call(this,dt);if(this.sp.model&&!this.baby){if(this.bones)this.pull();else if(MODELS[this.sp.model]&&this.legs)this.dress()}};
 const drop=removeDino;removeDino=function(d){if(d.skeleton){d.skeleton.dispose();for(const m of d.pose.children.filter(o=>o.shared)){d.pose.remove(m);m.material.dispose()}}drop(d)};
 const pic=u=>new Promise((ok,no)=>new THREE.TextureLoader().load(u,t=>{t.flipY=false;t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;ok(t)},undefined,no));
 Promise.all([fetch('models/trex.bin').then(r=>{if(!r.ok)throw Error(r.status);return r.arrayBuffer()}),pic('models/trex.jpg'),pic('models/trex-eye.jpg')]).then(([b,...maps])=>{
  const h=new Uint32Array(b,0,4);let o=16;const pad=n=>Math.ceil(n/4)*4,geos=[0,2].map(k=>{const v=h[k],n=h[k+1],g=new THREE.BufferGeometry(),take=(T,c)=>{const a=new T(b,o,c);o+=pad(a.byteLength);return a};
   g.setAttribute('position',new THREE.BufferAttribute(take(Int16Array,v*3),3));g.setAttribute('normal',new THREE.BufferAttribute(take(Int8Array,v*4),4,true));g.setAttribute('uv',new THREE.BufferAttribute(take(Uint16Array,v*2),2,true));g.setIndex(new THREE.BufferAttribute(take(Uint16Array,n),1));return g});
  MODELS.trex={geos,maps}}).catch(()=>{}); // if it cannot load, the simple T. rex stays
}

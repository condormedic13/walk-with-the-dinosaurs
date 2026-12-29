// Dinosaurs: every body is a tube lofted along a spine that bends each frame; legs use two-bone IK.
// Ring = [z, y, half width, half height], tail tip first. body:[a,b] is the stiff part of the spine.
const LEG2=(x,y,z,a,b,m,r)=>[-1,1].map(s=>({x:s*x,y,z,a,b,m,r,off:s<0?0:.5}));
const LEG4=(bk,ft)=>[...[-1,1].map(s=>({x:s*bk[0],y:bk[1],z:bk[2],a:bk[1]*.52,b:bk[1]*.52,m:0,r:bk[3],off:s<0?0:.5})),...[-1,1].map(s=>({x:s*ft[0],y:ft[1],z:ft[2],a:ft[1]*.52,b:ft[1]*.52,m:0,r:ft[3],off:s<0?.25:.75,front:1}))];
const SPECIES={
 raptor:{label:'Velociraptor',rings:[[-1.6,.98,.012,.012],[-1.15,.92,.04,.045],[-.72,.85,.07,.085],[-.35,.8,.12,.16],[0,.78,.17,.23],[.3,.8,.175,.23],[.52,.9,.125,.17],[.67,1.07,.085,.1],[.76,1.24,.075,.085],[.86,1.34,.07,.075]],body:[3,5],
  legs:LEG2(.14,.76,.02,.36,.36,.26,.1),head:'raptor',hl:.38,arms:[.12,.74,.44,.2],r:.35,z:[-.5,.9],walk:1.6,run:8.4,stride:.95,low:.5,voice:'chirp',pitch:1,feathers:1,fetch:1},
 compy:{label:'Compsognathus',rings:[[-1.7,.95,.01,.01],[-1.2,.9,.03,.035],[-.72,.84,.06,.07],[-.35,.8,.11,.14],[0,.78,.15,.2],[.28,.82,.14,.19],[.46,.95,.09,.12],[.56,1.12,.065,.075],[.63,1.27,.06,.065],[.72,1.36,.06,.06]],body:[3,5],
  legs:LEG2(.12,.76,0,.36,.38,.26,.075),head:'raptor',hl:.36,hs:1.25,arms:[.1,.74,.36,.14],scale:.46,r:.2,z:[-.2,.35],walk:1.1,run:6.4,stride:.6,low:.4,voice:'chirp',pitch:1.9,fetch:1,stripe:1},
 rex:{label:'Tyrannosaurus rex',big:1,rings:[[-5.4,3.2,.04,.04],[-3.9,3.05,.2,.22],[-2.5,2.95,.4,.5],[-1.15,2.85,.64,.85],[0,2.85,.8,1.05],[1.1,2.95,.86,1.12],[1.95,3.25,.7,.95],[2.6,3.75,.52,.68],[3.1,4.15,.44,.55]],body:[3,5],
  legs:LEG2(.62,2.65,.05,1.25,1.2,.8,.42),head:'rex',hl:1.6,arms:[.55,2.5,1.75,.42],r:1.05,z:[-1.6,3.4],walk:2.6,run:11,stride:3.1,low:1.15,headP:.1,voice:'roar',pitch:1,saddle:[.75,1.05],stripe:1},
 trike:{label:'Triceratops',big:1,rings:[[-3.1,.95,.05,.05],[-2.3,1.2,.2,.24],[-1.5,1.55,.5,.62],[-.6,1.8,.85,.98],[.4,1.82,.92,1],[1.2,1.75,.75,.85],[1.75,1.75,.5,.58],[2.1,1.75,.42,.48]],body:[2,5],
  legs:LEG4([.6,1.5,-.75,.3],[.62,1.4,1.15,.26]),head:'trike',hl:1.35,r:1,z:[-1.4,2.2],walk:1.9,run:9.5,stride:1.7,low:.45,headP:.12,voice:'grunt',pitch:1,saddle:[.15,.95],graze:1},
 brachio:{label:'Brachiosaurus',big:1,rings:[[-7.8,2.1,.05,.05],[-5.8,2.8,.2,.22],[-3.7,3.6,.5,.56],[-1.7,4.4,1.05,1.25],[0,4.85,1.4,1.65],[1.5,5.1,1.35,1.55],[2.6,5.75,.85,1.05],[3.3,7,.55,.65],[3.9,8.5,.42,.48],[4.5,10,.35,.38],[5.2,11.2,.3,.32]],body:[3,5],
  legs:LEG4([.85,4.2,-.75,.52],[.88,4.6,1.7,.46]),head:'brachio',hl:1.15,r:1.7,z:[-2,3],walk:2,run:7,stride:2.8,low:2.35,headP:-.75,voice:'low',pitch:1,saddle:[1.2,1.6],graze:1},
 stego:{label:'Stegosaurus',big:1,rings:[[-3.6,1.7,.04,.04],[-2.6,1.7,.16,.18],[-1.7,1.85,.38,.45],[-.8,2.1,.68,.85],[.1,2.15,.82,1.02],[1,1.85,.68,.85],[1.7,1.5,.4,.5],[2.2,1.35,.26,.3],[2.6,1.3,.2,.22]],body:[3,5],
  legs:LEG4([.55,1.85,-.5,.3],[.55,1.35,.95,.23]),head:'stego',hl:.75,r:1,z:[-1.8,2.6],walk:1.6,run:7,stride:1.5,low:.35,voice:'grunt',pitch:1.25,saddle:[.95,.85],plates:1,graze:1},
 para:{label:'Parasaurolophus',big:1,rings:[[-4.1,2.1,.03,.05],[-2.9,2.1,.14,.28],[-1.7,2.1,.34,.5],[-.7,2.15,.58,.74],[.2,2.2,.66,.85],[1.1,2.2,.58,.74],[1.75,2.55,.36,.45],[2.15,3,.26,.32],[2.55,3.35,.22,.25]],body:[3,5],
  legs:LEG4([.48,2,-.1,.3],[.42,1.75,1.25,.15]),head:'para',hl:.95,r:.85,z:[-1.6,2.4],walk:2.1,run:12,stride:2.2,low:1.3,headP:-.2,voice:'horn',pitch:1,saddle:[.45,.9],stripe:1,graze:1},
 ptero:{label:'Pteranodon',big:1,rings:[[-1.05,1.05,.03,.03],[-.7,1.05,.14,.14],[-.3,1.1,.32,.34],[.2,1.2,.42,.44],[.7,1.4,.36,.38],[1,1.7,.2,.22],[1.2,2.05,.15,.17],[1.4,2.3,.14,.15]],body:[1,4],
  legs:LEG2(.26,1,-.2,.52,.5,.2,.1),head:'ptero',hl:1.5,r:.7,z:[-.6,1.4],walk:1.5,run:6,stride:.9,low:.9,headP:-.1,voice:'screech',pitch:1,saddle:[.2,.45],wings:1}
};
// More body shapes, derived from the ones above
const rs=(k,fz,fy,fr)=>SPECIES[k].rings.map(([z,y,a,b])=>[z*fz,y*fy,a*fr,b*fr]);
const mk=(k,base,o)=>SPECIES[k]={...SPECIES[base],...o};
mk('allo','rex',{hl:1.45,arms:[.6,2.55,1.8,.85],head:'allo'});
mk('carno','rex',{hl:1.25,arms:[.5,2.6,1.75,.3],head:'carno'});
mk('spino','rex',{hl:1.75,arms:[.6,2.55,1.85,.95],head:'croc',sail:1});
mk('ostrich','raptor',{rings:[[-1.5,.98,.015,.015],[-1.05,.95,.05,.055],[-.65,.92,.08,.1],[-.3,.9,.13,.18],[0,.9,.18,.25],[.3,.93,.18,.24],[.5,1.05,.12,.16],[.62,1.3,.07,.08],[.68,1.55,.055,.06],[.76,1.78,.05,.055]],legs:LEG2(.13,.88,.02,.4,.42,.34,.1),head:'beak',hl:.3,arms:[.12,.82,.44,.32],low:1.5,headP:-.3,run:10,graze:1,z:[-.4,.8]});
mk('ovi','ostrich',{head:'crest',hl:.3,rings:[[-1.3,.95,.03,.03],[-.95,.92,.07,.08],[-.6,.88,.1,.12],[-.3,.86,.15,.2],[0,.86,.2,.27],[.28,.9,.19,.25],[.46,1.02,.13,.17],[.58,1.2,.085,.1],[.66,1.38,.07,.08],[.76,1.52,.065,.07]],legs:LEG2(.14,.82,.02,.38,.4,.28,.1)});
mk('theri','ostrich',{big:1,rings:[[-3,1.8,.05,.05],[-2.1,2,.22,.25],[-1.3,2.2,.5,.6],[-.5,2.5,.95,1.15],[.2,2.75,1.05,1.3],[.9,3.2,.8,1],[1.3,3.9,.42,.5],[1.55,4.6,.28,.32],[1.8,5.3,.22,.25],[2.15,5.8,.2,.22]],legs:LEG2(.65,2.1,.1,1,1,.6,.34),head:'beak',hl:.7,arms:[.75,3,1.25,1.5],claws:1,r:1,z:[-1.4,2],walk:1.8,run:6.5,stride:2,low:1.9,headP:-.4,voice:'low',pitch:1.5,saddle:[.35,.7]});
mk('runner','raptor',{head:'stego',hl:.3,feathers:0,stripe:1,graze:1,rings:rs('raptor',1,.98,.95),arms:[.12,.76,.44,.24]});
mk('pachy','raptor',{head:'dome',hl:.4,feathers:0,graze:1,rings:rs('raptor',.9,1,1.12),arms:[.13,.76,.44,.22],r:.4,voice:'grunt',pitch:1.7});
mk('prosaur','para',{rings:[[-4.1,1.4,.04,.04],[-2.9,1.7,.16,.18],[-1.8,1.95,.34,.4],[-.7,2.1,.58,.7],[.2,2.15,.62,.78],[1,2.35,.48,.58],[1.5,2.8,.28,.34],[1.9,3.4,.2,.23],[2.3,4,.17,.19],[2.8,4.4,.16,.17]],body:[3,5],head:'small',hl:.6,legs:LEG4([.45,1.95,-.15,.27],[.42,1.6,1,.16]),low:1.7,headP:-.5,voice:'low',pitch:1.8,saddle:[.3,.8]});
mk('duck','para',{head:'duck'});
mk('diplo','brachio',{rings:[[-12,3,.03,.03],[-9.5,2.9,.09,.09],[-7,2.9,.2,.22],[-4.5,3.2,.5,.55],[-2,3.8,1,1.2],[0,4,1.3,1.5],[1.8,3.9,1.15,1.35],[3.2,4.1,.65,.8],[4.8,4.8,.42,.5],[6.6,5.7,.32,.36],[8.3,6.4,.25,.28],[9.4,6.8,.22,.24]],body:[4,6],legs:LEG4([.8,3.5,-.4,.48],[.8,3.2,1.8,.4]),head:'small',hl:.95,z:[-2,4.5],low:.95,headP:-.2,saddle:[1.1,1.4]});
mk('proto','trike',{head:'proto'});
mk('anky','stego',{plates:0,rings:[[-3.5,1,.13,.1],[-2.7,1,.15,.13],[-1.9,1.1,.35,.3],[-1,1.3,.85,.6],[0,1.4,1.1,.72],[1,1.3,.95,.62],[1.6,1.2,.6,.42],[2,1.15,.38,.34]],body:[2,5],legs:LEG4([.75,1.05,-.6,.28],[.75,1,1,.26]),head:'anky',hl:.75,armor:1,club:1,z:[-1.4,2],stride:1.1,run:5.5,low:.2,pitch:.85,saddle:[.3,.8]});
mk('nodo','anky',{club:0,spikes:1,head:'small2'});
const BASELEN={raptor:2.8,compy:2.6,rex:10.2,allo:10,carno:9.8,spino:10.5,ostrich:2.6,ovi:2.4,theri:6.6,runner:2.8,pachy:2.6,prosaur:7.4,para:7.6,duck:7.6,brachio:14,diplo:22.3,trike:6.5,proto:6.5,stego:7,anky:6.2,nodo:6.2,ptero:4};
const HEADS={ // unit length; upper = skull and top jaw, jaw = lower jaw, eye = [x,y,z,r]
 raptor:{up:[[-.3,-.02,.17,.17],[0,.05,.25,.25],[.25,.07,.235,.24],[.45,.02,.17,.165],[.75,0,.12,.11],[1,-.02,.07,.06],[1.04,-.02,.01,.01]],jaw:[[0,0,.16,.07],[.45,0,.11,.055],[.86,.02,.06,.04],[.9,.02,.01,.01]],eye:[.205,.13,.24,.085],teeth:7},
 rex:{up:[[-.3,.05,.24,.28],[0,.1,.31,.33],[.2,.13,.3,.3],[.42,.08,.21,.25],[.75,.05,.18,.2],[.97,.02,.13,.13],[1.03,.01,.03,.03]],jaw:[[0,-.02,.25,.13],[.45,-.02,.17,.1],[.85,0,.12,.075],[.92,0,.02,.02]],eye:[.255,.24,.22,.055],teeth:9},
 trike:{up:[[-.25,.0,.32,.34],[0,.05,.35,.38],[.3,.05,.3,.32],[.6,-.05,.19,.23],[.85,-.14,.1,.17],[1,-.26,.03,.05]],jaw:[[0,-.08,.24,.12],[.4,-.1,.15,.09],[.68,-.1,.05,.04]],eye:[.31,.14,.27,.065]},
 brachio:{up:[[-.25,-.05,.22,.24],[0,.06,.28,.3],[.2,.16,.24,.3],[.4,.03,.2,.18],[.75,-.02,.22,.14],[.98,-.05,.14,.09],[1.02,-.05,.02,.02]],jaw:[[0,0,.2,.08],[.5,0,.18,.07],[.84,.01,.1,.05],[.88,0,.01,.01]],eye:[.255,.13,.12,.075]},
 stego:{up:[[-.25,0,.24,.25],[0,.04,.28,.27],[.3,.03,.23,.22],[.7,-.03,.14,.14],[1,-.08,.06,.07],[1.03,-.08,.01,.01]],jaw:[[0,0,.19,.08],[.5,0,.12,.07],[.85,0,.04,.03]],eye:[.23,.12,.2,.075]},
 para:{up:[[-.25,-.02,.2,.23],[0,.05,.24,.27],[.25,.05,.21,.23],[.5,-.02,.14,.16],[.78,-.06,.19,.1],[.98,-.09,.16,.06],[1.02,-.09,.02,.02]],jaw:[[0,0,.17,.08],[.5,0,.12,.06],[.84,-.02,.14,.04],[.88,-.02,.01,.01]],eye:[.2,.13,.16,.07]},
 ptero:{up:[[-.15,0,.1,.12],[0,.03,.13,.14],[.15,.03,.11,.12],[.4,0,.065,.07],[.8,-.02,.03,.035],[1,-.03,.005,.005]],jaw:[[0,0,.09,.05],[.4,0,.05,.035],[.92,.02,.005,.005]],eye:[.11,.07,.08,.035]}
};
Object.assign(HEADS,{
 allo:{...HEADS.rex,up:HEADS.rex.up.map(([z,y,a,b])=>[z,y,a*.78,b*.88]),eye:[.215,.22,.22,.055]},
 carno:{...HEADS.rex,up:[[-.3,.05,.24,.3],[0,.12,.31,.37],[.2,.16,.3,.35],[.42,.13,.22,.32],[.7,.1,.19,.27],[.9,.05,.14,.18],[.96,.03,.03,.04]],jaw:[[0,-.02,.25,.1],[.45,-.02,.17,.08],[.8,0,.12,.06],[.84,0,.02,.02]],eye:[.27,.27,.2,.06]},
 croc:{up:[[-.25,.02,.15,.18],[0,.06,.19,.2],[.18,.08,.17,.17],[.4,.02,.1,.1],[.72,0,.07,.07],[.92,-.01,.09,.07],[1,-.01,.02,.02]],jaw:[[0,0,.15,.08],[.45,0,.07,.05],[.8,0,.075,.045],[.92,0,.02,.02]],eye:[.155,.15,.16,.04],teeth:11},
 beak:{up:[[-.3,-.05,.19,.2],[0,.06,.28,.3],[.22,.07,.25,.26],[.45,-.02,.16,.15],[.8,-.08,.09,.07],[1,-.12,.02,.02]],jaw:[[0,0,.17,.07],[.45,-.03,.12,.05],[.85,-.05,.03,.02]],eye:[.23,.13,.22,.1]},
 crest:{up:[[-.3,-.05,.2,.22],[0,.06,.28,.32],[.25,.06,.25,.3],[.5,0,.17,.24],[.72,-.1,.09,.17],[.85,-.2,.02,.04]],jaw:[[0,-.04,.18,.1],[.35,-.08,.12,.08],[.6,-.09,.03,.03]],eye:[.235,.12,.24,.1]},
 dome:{...HEADS.stego,eye:[.24,.06,.24,.075]},
 small:{...HEADS.brachio,up:HEADS.stego.up.map(([z,y,a,b])=>[z,y,a,b])},
 duck:HEADS.para,
 proto:{...HEADS.trike},
 anky:{up:[[-.3,0,.4,.3],[0,.05,.46,.36],[.3,.05,.42,.33],[.65,-.02,.32,.25],[.95,-.1,.2,.14],[1,-.1,.03,.03]],jaw:[[0,-.06,.34,.1],[.5,-.06,.24,.08],[.82,-.06,.06,.04]],eye:[.4,.14,.3,.065]},
 small2:{...HEADS.stego}
});
const SEG=12, eyeW=PBR?new THREE.MeshStandardMaterial({color:0xffc23a,emissive:0x4a2f00,roughness:.08}):new THREE.MeshLambertMaterial({color:0xffc23a,emissive:0x6b4400}), eyeB=PBR?new THREE.MeshStandardMaterial({color:0x0c0906,roughness:.05}):new THREE.MeshBasicMaterial({color:0x0c0906}), eyeG=new THREE.MeshBasicMaterial({color:0xffffff}), sph=new THREE.SphereGeometry(1,HP?24:12,HP?18:9);
const skinM=pbr('skin',{vertexColors:true,flatShading:!PBR,roughness:.7}),skinB=pbr('skin',{vertexColors:true,flatShading:!HP,roughness:.7},{rest:1}),pinkM=pbr('plain',{color:0xd8616a,roughness:.3}), boneM=pbr('plain',{color:0xf3e8cb,flatShading:!HP,roughness:.45});
function skin(c,sinA,ring,sp,out,k,side){ // top colour, belly colour, stripes
 tmpC.copy(c.top).lerp(c.belly,1-ss(-.65,.05,sinA));
 if(sp.stripe&&sinA>-.1&&ring%4<1.5)tmpC.lerp(c.mark,.85);else if(!sp.stripe&&sinA>.55)tmpC.lerp(c.mark,.6);
 tmpC.multiplyScalar(.93+.14*hash(ring*3.1,side*7.7));out[k]=tmpC.r;out[k+1]=tmpC.g;out[k+2]=tmpC.b;
}
function loftGeo(R,c,sp,inside){ // static loft, used for heads
 const n=R.length,v=[],col=[],ix=[],o=[0,0,0];
 R.forEach(([z,y,rx,ry],i)=>{for(let j=0;j<SEG;j++){const a=j/SEG*Math.PI*2;v.push(Math.cos(a)*rx,y+Math.sin(a)*ry,z);skin(c,inside?-1:Math.sin(a)+.25,i+2,{},o,0,j);col.push(...o);
  if(i<n-1){const p=i*SEG+j,q=i*SEG+(j+1)%SEG;ix.push(p,q,q+SEG,p,q+SEG,p+SEG)}}});
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.setIndex(ix);g.computeVertexNormals();return g;
}
// ---------- high-poly dinosaurs ----------
const mono=(p,q,r,s,t)=>clamp(crv(p,q,r,s,t),Math.min(q,r),Math.max(q,r));
function skinHi(c,sinA,A,ring,sp,o){ // same markings as skin(), painted smoothly with wavy edges and speckles
 const w=noise(ring*.45,Math.cos(A)*1.7+sinA+5)-.5;tmpC.copy(c.top).lerp(c.belly,1-ss(-.7,.12,sinA+w*.35));
 if(sp.stripe){const q=Math.abs(((ring+w*1.6-.6)%4+6)%4-2),h=.75*clamp(.45+sinA*.6,0,1);tmpC.lerp(c.mark,.85*(1-ss(h*.7,h*1.15+.12,q))*ss(-.3,.1,sinA))}else tmpC.lerp(c.mark,.6*ss(.42,.72,sinA+w*.4));
 const s=noise(ring*2.7+3,Math.cos(A)*6+sinA*7);tmpC.multiplyScalar((.9+.2*noise(ring*.9,A*1.3))*(1-.16*ss(.72,.86,s)));o[0]=tmpC.r;o[1]=tmpC.g;o[2]=tmpC.b}
function loftHi(R,c,inside,eye){const seg=30,sub=6,n=R.length,rows=(n-1)*sub+1,v=[],col=[],ix=[],o=[0,0,0];
 for(let i=0;i<rows;i++){const k=Math.min(i/sub|0,n-2),t=i/sub-k,g=q=>mono(R[Math.max(k-1,0)][q],R[k][q],R[k+1][q],R[Math.min(k+2,n-1)][q],t),z=g(0),y=g(1),rx=g(2),ry=g(3);
  for(let j=0;j<seg;j++){const A=j/seg*Math.PI*2,s=Math.sin(A);let X=Math.cos(A)*rx,Y=y+s*ry,Z=z;
   if(eye){const[ex,ey,ez,er]=eye,bump=(x,y,z,r,h)=>{const d=((Math.abs(X)-x)**2+(Y-y)**2+(Z-z)**2)/(r*r),q=h*Math.exp(-d);X+=Math.sign(X)*q*.75;Y+=q*.5};bump(ex*.9,ey+er*1.15,ez-er*.2,er*1.5,er*.55);bump(ex,ey-er*2.2,ez-er*1.5,er*2.2,er*.3);const m=ss(.0,.5,(z-ez)/.5)*(1-ss(.9,1,z));Y+=Math.max(s,0)*Math.exp(-((X/(rx*.35+.001))**2))*ry*.1*m}
   v.push(X,Y,Z);skinHi(c,inside?-1:s+.25,A,i/sub+2,{},o);col.push(...o);if(i<rows-1){const p=i*seg+j,q=i*seg+(j+1)%seg;ix.push(p,q,q+seg,p,q+seg,p+seg)}}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.setIndex(ix);g.computeVertexNormals();return g}
// The body bends on the graphics card: every spine frame is a bone, so a detailed skin costs the processor nothing extra.
function bodyGeo(d,seg,sub){const R=d.sp.rings,n=R.length,rows=(d.N-1)*sub+1,V=rows*seg,rest=new Float32Array(V*3),loc=new Float32Array(V*3),col=new Float32Array(V*3),si=new Uint8Array(V*4),sw=new Float32Array(V*4),ix=[],o=[0,0,0],hi=sub>1,F=d.restF;
 for(let i=0;i<rows;i++){const T=i/sub,f=Math.min(T|0,d.N-2),w=T-f,k=Math.min(T/d.SUB|0,n-2),t=T/d.SUB-k,g=q=>Math.max(crv(R[Math.max(k-1,0)][q],R[k][q],R[k+1][q],R[Math.min(k+2,n-1)][q],t),.004),rx=g(2),ry=g(3),a=F[f],b=F[f+1],px=lerp(a.p.x,b.p.x,w),py=lerp(a.p.y,b.p.y,w),pz=lerp(a.p.z,b.p.z,w);
  for(let j=0;j<seg;j++){const q=i*seg+j,A=j/seg*Math.PI*2,c=Math.cos(A),s=Math.sin(A);let m=1;
   if(hi){for(const l of d.sp.legs){if(l.x*c<=0)continue;const e=l.r*(l.front?1.7:2.1),D=((c*rx-l.x)**2*.5+(py+s*ry-l.y-l.r*.2)**2+(pz-l.z)**2)/(e*e);m+=.3*l.r/Math.max(rx,l.r)*Math.exp(-D)}m+=(noise(T*.8+7,c*2+s*1.3)-.5)*.05+.045*Math.exp(-(((A-Math.PI/2)/.2)**2))-.05*ss(-.75,-1,s)}
   const x=c*rx*m,y=s*ry*m;loc[q*3]=x;loc[q*3+1]=y;rest[q*3]=px+lerp(a.r.x,b.r.x,w)*x+lerp(a.u.x,b.u.x,w)*y;rest[q*3+1]=py+lerp(a.u.y,b.u.y,w)*y;rest[q*3+2]=pz+lerp(a.r.z,b.r.z,w)*x+lerp(a.u.z,b.u.z,w)*y;
   si[q*4]=f;si[q*4+1]=f+1;sw[q*4]=1-w;sw[q*4+1]=w;if(HP){skinHi(d.c,s,A,T,d.sp,o);col.set(o,q*3)}else skin(d.c,s,T,d.sp,col,q*3,j);if(i<rows-1){const p=i*seg+j,r=i*seg+(j+1)%seg;ix.push(p,r,r+seg,p,r+seg,p+seg)}}}
 const g=new THREE.BufferGeometry(),B=(a,k)=>new THREE.BufferAttribute(a,k);g.setAttribute('position',B(rest,3));g.setIndex(ix);g.computeVertexNormals();const N=g.attributes.normal.array;
 for(let q=0;q<V;q++){const f=si[q*4],w=sw[q*4+1],a=F[f],b=F[f+1],x=N[q*3],y=N[q*3+1],z=N[q*3+2],D=k=>x*lerp(a[k].x,b[k].x,w)+y*lerp(a[k].y,b[k].y,w)+z*lerp(a[k].z,b[k].z,w),r=D('r'),u=D('u'),t=D('t');N[q*3]=r;N[q*3+1]=u;N[q*3+2]=t}
 g.setAttribute('position',B(loc,3));g.setAttribute('aRest',B(rest,3));g.setAttribute('color',B(col,3));g.setAttribute('skinIndex',B(si,4));g.setAttribute('skinWeight',B(sw,4));return g}
// a back plate: a pointed, slightly swollen leaf shape with a pale rim
function plate(b,h,hex,x){const c=C(hex),e=c.clone().lerp(WHITE,.22),K=[[-.3,-.12],[-.62,.28],[-.45,.72],[0,1.16],[.45,.72],[.62,.28],[.3,-.12]],O=[];for(let k=0;k<K.length-1;k++)for(let i=0;i<5;i++){const P=q=>K[clamp(q,0,K.length-1)],t=i/5;O.push([0,1].map(a=>crv(P(k-1)[a],P(k)[a],P(k+1)[a],P(k+2)[a],t)*h))}O.push(K[6].map(v=>v*h));const n=O.length,at=(i,k,s)=>{const p=O[(i+n)%n];return[x+s*h*.075*(1-k*k),lerp(h*.42,p[1],k),p[0]*k]};
 for(const s of[-1,1])for(let i=0;i<n;i++)for(let r=0;r<4;r++){const k=r/4,z=(r+1)/4,a=at(i,k,s),d=at(i,z,s),f=at(i+1,z,s),g=at(i+1,k,s),q=r==3?e:c;s>0?b.quad(a,d,f,g,q):b.quad(a,g,f,d,q)}return b}
const mesh=(g,m=flat)=>{const o=new THREE.Mesh(g,m);o.castShadow=true;return o};
const dinos=[];
class Dino{
 constructor(kind,name,cols,x,z,opt={}){
  const sp=this.sp=SPECIES[kind];Object.assign(this,{type:'dino',kind,name,baby:!!opt.baby,love:opt.love??(sp.big&&!opt.baby?8:20),state:'idle',t:rr(1,5),phase:rnd(),speed:0,want:0,low:0,lowT:0,hy:0,hp:0,jaw:0,jawT:0,blink:0,happy:0,hop:0,vy:0,flop:0,spin:0,air:0,alt:0,flap:0,breath:rr(0,9),home:{x,z}});
  const sz=opt.scale||1;this.s=(sp.scale||1)*sz;this.big=opt.scale?!this.baby&&!!opt.big:!!sp.big;this.label=opt.label||sp.label;this.wild=!!opt.wild;this.key=opt.key||name;this.h=opt.h||0;this.fetch=!this.big||['rex','allo','carno'].includes(kind);this.r=sp.r*sz*(this.baby?.8:1);
  this.z0=sp.z[0]*sz;this.z1=sp.z[1]*sz;
  this.walk=this.baby?1.5:sp.walk*sz**.4;this.run=this.baby?6.5:Math.max(5,sp.run*sz**.35);this.stride=this.baby?.75:sp.stride*sz**.8;
  this.c={top:C(cols[0]),belly:C(cols[1]),mark:C(cols[2]),acc:C(cols[3])};this.hex=cols;
  this.pos=new V3(x,height(x,z),z);this.yaw=rr(0,6.28);this.target=new V3(x,0,z);
  this.root=new THREE.Group();this.pose=new THREE.Group();this.pose.scale.setScalar(this.s);this.root.add(this.pose);scene.add(this.root);
  const keep=seed;this.buildSpine();this.buildHead(opt.baby?(kind=='diplo'||kind=='brachio'?2.3:1.6):sp.hs||1);this.buildLegs();this.extras();seed=keep;dinos.push(this);this.animate(0);
 }
 buildSpine(){
  const R=this.sp.rings,n=R.length;this.SUB=4;this.N=(n-1)*this.SUB+1;this.cp=R.map(()=>({x:0,y:0,z:0,yaw:0,p:0}));this.frames=[];for(let i=0;i<this.N;i++)this.frames.push({p:new V3(),r:new V3(),u:new V3(),t:new V3()});
  this.bend({t:0,a:0,b:0},0,0,0);this.restF=this.frames.map(f=>({p:f.p.clone(),r:f.r.clone(),u:f.u.clone(),t:f.t.clone()}));
  const id=Array(this.N).fill(0).map(()=>new THREE.Matrix4()),sk=this.spineSk=new THREE.Skeleton(id.map(()=>new THREE.Bone()),id);sk.update=function(){if(this.boneTexture)this.boneTexture.needsUpdate=true};
  const m=this.body=new THREE.SkinnedMesh(this.bodyLo=bodyGeo(this,SEG,1),HP?skinB:flat);m.bindMode='detached';m.bind(sk,new THREE.Matrix4());m.castShadow=m.receiveShadow=true;m.frustumCulled=false;this.pose.add(m);this.bend({t:0,a:0,b:0},0,0,0);
 }
 // swap in the detailed skin when it is close enough to see; true if that meant building it
 detail(near){if(!this.body||this.bones)return false;if(!near){this.body.geometry=this.bodyLo;return false}const n=!this.bodyHi;if(n)this.bodyHi=bodyGeo(this,this.big?40:32,4);this.body.geometry=this.bodyHi;return n}
 bend(tailYaw,tailPitch,neckYaw,neckPitch){
  const R=this.sp.rings,[a,b]=this.sp.body,n=R.length,P=this.cp;
  for(let i=a;i<=b;i++){P[i].x=0;P[i].y=R[i][1];P[i].z=R[i][0];P[i].yaw=0}
  const step=(i,q,yaw,pit)=>{const dy=R[i][1]-R[q][1],dz=R[i][0]-R[q][0],c=Math.cos(pit),s=Math.sin(pit),y=dy*c-dz*s,z=dz*c+dy*s;P[i].x=P[q].x+Math.sin(yaw)*z;P[i].z=P[q].z+Math.cos(yaw)*z;P[i].y=P[q].y+y;P[i].yaw=yaw};
  for(let i=b+1;i<n;i++){const k=(i-b)/(n-1-b);step(i,i-1,neckYaw*k,neckPitch*k)}
  for(let i=a-1;i>=0;i--){const k=(a-i)/a;step(i,i+1,Math.sin(tailYaw.t-k*2.2)*tailYaw.a*k+tailYaw.b*k,tailPitch*k)}
  const cr=(p,q,r,s,t)=>.5*(2*q+(r-p)*t+(2*p-5*q+4*r-s)*t*t+(3*q-p-3*r+s)*t*t*t),br=1+Math.sin(this.breath)*.018,F=this.frames,v=this.spineSk?.boneMatrices;
  for(let i=0;i<this.N;i++){const k=Math.min(i/this.SUB|0,n-2),t=i/this.SUB-k,A=P[Math.max(k-1,0)],B=P[k],D=P[k+1],E=P[Math.min(k+2,n-1)];
   F[i].p.set(cr(A.x,B.x,D.x,E.x,t),cr(A.y,B.y,D.y,E.y,t),cr(A.z,B.z,D.z,E.z,t));const w=lerp(B.yaw,D.yaw,t);F[i].r.set(Math.cos(w),0,-Math.sin(w))}
  for(let i=0;i<this.N;i++){const f=F[i],k=Math.min(i/this.SUB|0,n-2),t=i/this.SUB-k;f.t.copy(F[Math.min(i+1,this.N-1)].p).sub(F[Math.max(i-1,0)].p).normalize();f.u.crossVectors(f.t,f.r).normalize();
   const rx=cr(R[Math.max(k-1,0)][2],R[k][2],R[k+1][2],R[Math.min(k+2,n-1)][2],t)*br,ry=cr(R[Math.max(k-1,0)][3],R[k][3],R[k+1][3],R[Math.min(k+2,n-1)][3],t)*br;f.ry=ry;f.rx=rx;
   if(v){const o=i*16;v[o]=f.r.x*br;v[o+1]=f.r.y*br;v[o+2]=f.r.z*br;v[o+4]=f.u.x*br;v[o+5]=f.u.y*br;v[o+6]=f.u.z*br;v[o+8]=f.t.x;v[o+9]=f.t.y;v[o+10]=f.t.z;v[o+12]=f.p.x;v[o+13]=f.p.y;v[o+14]=f.p.z;v[o+15]=1}}
 }
 buildHead(hs){
  const H=HEADS[this.sp.head],c=this.c,L=this.sp.hl*hs,h=this.head=new THREE.Group();h.rotation.order='YXZ';h.scale.setScalar(L);
  h.add(mesh(HP?loftHi(H.up,c,0,H.eye):loftGeo(H.up,c,this.sp),skinM));const j=this.jawG=new THREE.Group();j.position.set(0,-H.up[2][3]*.55,.08);j.add(mesh(HP?loftHi(H.jaw,c,1):loftGeo(H.jaw,c,this.sp,1),skinM));
  const tg=new THREE.Mesh(sph,pinkM);tg.scale.set(H.jaw[1][2]*.6,.03,.3);tg.position.set(0,H.jaw[1][3]*.95,.45);j.add(tg);h.add(j);
  this.eyes=[-1,1].map(s=>{const g=new THREE.Group(),[x,y,z,r]=H.eye;g.position.set(x*s,y,z);const R=r*(this.baby?1.3:1);g.scale.setScalar(R);const w=new THREE.Mesh(sph,eyeW),p=new THREE.Mesh(sph,eyeB),q=new THREE.Mesh(sph,eyeG);w.scale.set(.75,1,1);p.position.set(s*.42,.02,.2);p.scale.set(.45,.66,.6);q.position.set(s*.8,.32,.42);q.scale.setScalar(.17);g.add(w,p,q);
   const lid=mesh(new Build().add(new THREE.SphereGeometry(1.12,HP?22:10,HP?10:5,0,Math.PI*2,0,Math.PI/2),c.top.getHex()).geo(),skinM);lid.scale.set(.8,1,1);g.lid=lid;g.add(lid);h.add(g);return g});
  const b=new Build(),A=c.acc.getHex(),T=c.top.getHex(),M=c.mark.getHex(),bone=0xf3e8cb,k=this.sp.head;
  if(H.teeth)for(let i=0;i<H.teeth;i++)for(const s of[-1,1]){const t=.38+i/H.teeth*.58,w=lerp(H.up[3][2],H.up[5][2],(t-.4)/.6)*.88;b.add(cone(.017,k=='rex'?.1:.05,4),bone,[s*w,k=='rex'?-.11:-.075,t],[Math.PI,0,0])}
  for(const s of[-1,1])if(k!='ptero')b.add(ico(.022,0),0x2a1c12,[s*H.up[H.up.length-2][2]*.7,H.up[H.up.length-2][1]+.05,H.up[H.up.length-2][0]-.03]);
  if(k=='rex')for(const s of[-1,1])b.add(ico(.075,1),M,[s*.21,.36,.24],[0,0,0],[.8,.7,1.6]);
  const V=this.h%4,Q=(this.h>>3)%5/5;
  if(k=='carno')for(const s of[-1,1])b.add(cone(.07,.3,6),bone,[s*.24,.5,.18],[0,0,-s*.7]);
  if(k=='allo'){if(V==1)for(const s of[-1,1])b.add(cyl(.02,.3,.02,10),A,[s*.09,.42,.4],[0,0,Math.PI/2],[1,1,1.4]);else for(const s of[-1,1])b.add(cone(.06,.2,5),A,[s*.16,.42,.32],[0,0,-s*.2])}
  if(k=='croc')b.add(cone(.05,.2,5),A,[0,.28,.22],[-.3,0,0],[.5,1,1.8]);
  if(k=='crest'){b.add(ico(.2,1),A,[0,.36,.16],[-.3,0,0],[.35,1,1.1]);for(let i=0;i<4;i++)b.add(cone(.05,.3,4),M,[0,.28-i*.03,-.05-i*.09],[-1.1,0,0],[.5,1,1])}
  if(k=='beak'&&this.sp.feathers)for(let i=0;i<4;i++)b.add(cone(.05,.28,4),M,[0,.28-i*.03,.08-i*.1],[-1.1-i*.1,0,0],[.5,1,1.3]);
  if(k=='dome'){b.add(ico(.25,2),A,[0,.23,.06],[0,0,0],[.92,.95,1.15]);for(let i=0;i<9;i++){const a=i/8*Math.PI;b.add(cone(.035,.13,5),bone,[Math.cos(a)*.27,.12,-.05-Math.sin(a)*.22],[-Math.sin(a)*1.3,0,-Math.cos(a)*1.3])}}
  if(k=='anky'||k=='small2')for(const s of[-1,1]){b.add(cone(.09,.26,5),bone,[s*H.up[0][2]*1.05,.26,-.2],[-.7,0,-s*.9]);b.add(cone(.08,.22,5),bone,[s*H.up[0][2]*1.05,-.1,-.12],[-.4,0,-s*1.8])}
  if(k=='trike'||k=='proto'){const three=k=='trike'&&(!this.h||V<2),nose=k=='trike'&&V>=2&&this.h;if(three){for(const s of[-1,1])b.add(cone(.075,.55+Q*.4,7),bone,[s*.21,.52+Q*.12,.38],[.75-Q*.4,0,-s*(.12+Q*.5)]);b.add(cone(.07,.3,6),bone,[0,.2,.72],[.35,0,0])}
   if(nose){b.add(cone(.085,.5+Q*.3,7),bone,[0,.33,.66],[Q*.5-.1,0,0]);for(const s of[-1,1]){b.add(cone(.05,.14,5),bone,[s*.21,.42,.32],[0,0,-s*.2]);if(V==3)for(const q of[.18,.42])b.add(cone(.055,.62,6),bone,[s*(q+.06),1.05-q*.4,-.5],[-.55,0,-s*q*1.5])}}
   const N=17,P=i=>{const a=lerp(-.35,Math.PI+.35,i/N);return[Math.cos(a)*.72,.12+Math.sin(a)*.78,-.12-Math.abs(Math.sin(a))*.3]};
   for(let i=0;i<N;i++){const p=P(i),q=P(i+1),m=x=>[x[0]*.62,.1+(x[1]-.1)*.62,x[2]*.55-.02],bk=x=>[x[0],x[1],x[2]-.08],ca=i%2?c.acc:c.mark;b.quad(m(q),m(p),p,q,ca);b.tri([0,.1,.02],m(p),m(q),c.top);b.quad(bk(p),bk(q),q,p,c.belly);b.tri([0,.1,-.12],bk(q),bk(p),c.top);if(k=='trike')b.add(cone(.05,.12,5),bone,[(p[0]+q[0])/2*1.04,(p[1]+q[1])/2*1.04,p[2]-.04],[0,0,Math.atan2(p[1],p[0])-1.57])}}
  if(k=='para')for(let i=0;i<8;i++)b.add(ico(.1-.004*i,1),i%2?A:M,[0,.24+i*.052,.02-i*.125],[-.4,0,0],[.75,.95,1.35]);
  if(k=='brachio')b.add(ico(.14,1),M,[0,.36,.2],[0,0,0],[.8,1,1.2]);
  if(k=='ptero'){if(HP)tube(b,[[0,.06,.1,.045,.07],[0,.17,-.14,.05,.11],[0,.34,-.42,.035,.1],[0,.5,-.72,.02,.055],[0,.58,-.92,.004]],A,14,5,2,M);else b.add(cone(.09,.95,5),A,[0,.23,-.42],[-1.95,0,0],[.35,1,1.5])}
  if(this.sp.feathers)for(let i=0;i<6;i++)b.add(cone(.05,.36,4),i%2?A:M,[0,.26+(i<3?.03:0)-i*.012,.18-i*.1],[-1.05-i*.1,0,(i%3-1)*.25],[.5,1,1.3]);
  if(b.v.length)h.add(mesh(b.geo(),leafy.clone?extraMat:flat));this.pose.add(h);
 }
 buildLegs(){
  const c=this.c,T=c.top.getHex(),B=c.belly.getHex(),claw=0x2b231c;
  this.legs=this.sp.legs.map(l=>{const o={...l},seg=(len,r0,r1,h,k=1)=>{const b=new Build();b.add(cyl(r0,r1,len,9),h,[0,-len/2,0],[0,0,0],[1,1,k],.1);b.add(ico(r0,1),h,[0,0,0],[0,0,0],[1,1,k],.1);const m=mesh(b.geo(),skinM);this.pose.add(m);return m},limb=(p,h,e)=>{const m=mesh(tube(new Build(),p,h,18,5,3,e).geo(),skinM);this.pose.add(m);return m};
   const pillar=!l.m;if(HP){const r=l.r,a=l.a,q=l.b,A=r*1.25,Z=r*.78,k=pillar?.76:.42,s=Math.sign(l.x),mk=C(c.top).lerp(c.mark,.35);
    o.A=limb([[0,A*.1,0,A*.86,A*1.12],[s*A*.05,-a*.2,A*.03,A*1.02,A*1.38],[0,-a*.52,A*.1,A*.84,A*1.06],[0,-a*.82,A*.04,Z*.98,Z*1.12],[0,-a,0,Z,Z*1.04]],c.top);
    o.B=limb([[0,0,0,Z,Z*1.04],[s*Z*.06,-q*.24,-Z*.2,Z*1.02,Z*1.24],[0,-q*.6,-Z*.08,r*lerp(.75,k,.62),r*lerp(.78,k,.55)],[0,-q,0,r*k,r*k*1.08]],c.top,pillar?c.top:mk);
    if(l.m)o.M=limb([[0,0,0,r*.43],[0,-l.m*.3,-r*.05,r*.33,r*.38],[0,-l.m*.7,0,r*.3,r*.33],[0,-l.m,0,r*.37]],mk,c.mark);
    const f=new Build();if(pillar){tube(f,[[0,r*.78,-r*.02,r*.76],[0,r*.45,r*.04,r*.86],[0,r*.14,r*.1,r*.97,r*1.04],[0,r*.02,r*.1,r*.9,r*.98]],c.top,24,4,1);for(let i=-2;i<3;i++)f.add(new THREE.IcosahedronGeometry(r*.21,3),bone2,[Math.sin(i*.48)*r*.93,r*.13,r*.1+Math.cos(i*.48)*r*.97],[0,i*.48,0],[1,1.05,.6])}
    else{tube(f,[[0,r*.4,-r*.35,r*.2],[0,r*.42,r*.05,r*.4,r*.34],[0,r*.34,r*.5,r*.42,r*.26]],c.mark,14,4,3);for(let i=-1;i<2;i++){tube(f,[[i*r*.22,r*.4,r*.05,r*.27],[i*r*.5,r*.33,r*.7,r*.27,r*.24],[i*r*.74,r*.24,r*1.15,r*.2],[i*r*.84,r*.22,r*1.45,r*.22,r*.2],[i*r*.92,r*.2,r*1.75,r*.13]],c.mark,12,4,3);tube(f,[[i*r*.9,r*.24,r*1.66,r*.12],[i*r*.97,r*.27,r*1.95,r*.095],[i*r*1.02,r*.17,r*2.22,r*.05],[i*r*1.04,r*.04,r*2.36,r*.008]],claw,9,4,1)}}
    o.F=mesh(f.geo(),skinM);this.pose.add(o.F);return o}
   o.A=seg(l.a,l.r*1.25,l.r*.72,T,1.35);o.B=seg(l.b,l.r*.75,l.r*(pillar?.72:.4),T);if(l.m)o.M=seg(l.m,l.r*.42,l.r*.34,c.mark.getHex());
   const f=new Build(),r=l.r;if(pillar){f.add(cyl(r*.75,r*.98,r*.7,9),T,[0,r*.35,0],[0,0,0],1,.1);for(let i=-1;i<2;i++)f.add(ico(r*.27,1),bone2,[i*r*.52,r*.16,r*.8])}
   else for(let i=-1;i<2;i++){f.add(cone(r*.3,r*2.1,5),c.mark.getHex(),[i*r*.5,r*.22,r*.8],[Math.PI/2,0,-i*.35]);f.add(cone(r*.16,r*.7,4),claw,[i*r*.88,r*.22,r*1.95],[1.75,0,-i*.35])}
   o.F=mesh(f.geo(),skinM);this.pose.add(o.F);return o});
 }
 extras(){
  const sp=this.sp,c=this.c;this.att=[];const stick=(m,ri,up)=>{m.matrixAutoUpdate=false;this.pose.add(m);this.att.push({m,ri,up})};
  if(sp.arms){const[x,y,z,l]=sp.arms;this.arms=[-1,1].map(s=>{const g=new THREE.Group(),b=new Build(),w=l*.28;if(HP){tube(b,[[0,l*.06,-l*.05,w*.8,w*.95],[0,-l*.3,0,w*.98,w*1.1],[0,-l*.62,l*.1,w*.72],[0,-l*.84,l*.15,w*.66]],c.top,12,4,3);tube(b,[[0,-l*.82,l*.13,w*.64],[0,-l*.9,l*.4,w*.66,w*.58],[0,-l*.97,l*.72,w*.46],[0,-l*1.0,l*.93,w*.46,w*.36]],c.mark,12,4,3);for(let i=-1;i<2;i++)tube(b,[[i*w*.35,-l*1.0,l*.94,w*.2],[i*w*.6,-l*1.01,l*1.1,w*.17],[i*w*.72,-l*1.08,l*1.22,w*.1],[i*w*.74,-l*1.2,l*1.25,.003]],0x2b231c,8,4,2)}else{b.add(cyl(w,w*.7,l,6),c.top.getHex(),[0,-l*.4,l*.1],[-.35,0,0]);b.add(cyl(w*.65,w*.45,l*.95,6),c.mark.getHex(),[0,-l*.9,l*.5],[-1.35,0,0]);
    for(let i=-1;i<2;i++)b.add(cone(w*.28,l*.38,4),0x2b231c,[i*w*.6,-l*1.05,l*1.02],[2.3,0,0])}
    if(sp.feathers)for(let i=0;i<6;i++)b.add(cone(.045,.36,4),[c.acc.getHex(),c.mark.getHex()][i%2],[s*.03,-.1-i*.02,.12-i*.045],[-1.9-i*.1,0,s*.35],[.4,1,1.2]);
    g.position.set(s*x*1.15,y,z);g.add(mesh(b.geo(),extraMat));this.pose.add(g);return g})}
  if(sp.feathers)for(let i=0;i<5;i++)for(const s of[-1,1]){const b=new Build();b.add(cone(.06,.42,4),[c.acc.getHex(),c.mark.getHex()][i%2],[s*.1,0,-.16],[-1.65,0,s*.75],[.6,1,.5]);stick(mesh(b.geo(),extraMat),1+i,0)}
  if(sp.plates){for(let i=0;i<13;i++){const t=i/12,h=.28+.75*Math.sin(Math.PI*Math.min(t*1.05,1)),b=new Build(),s=i%2?1:-1;if(HP)plate(b,h,i%2?c.acc.getHex():c.mark.getHex(),s*.13);else b.add(cyl(h*.62,h*.4,.09,5),i%2?c.acc.getHex():c.mark.getHex(),[s*.13,h*.5,0],[Math.PI/2,Math.PI/2,0],[1,1,1.25],.12);stick(mesh(b.geo()),5+Math.round(t*22),.9)}
   for(const i of[1,3])for(const s of[-1,1]){const b=new Build();b.add(cone(.075,.8,6),0xf3e8cb,[s*.4,.2,-.1],[-.4,0,-s*1.1]);stick(mesh(b.geo()),i,0)}}
  if(['brachio','rex','allo','carno','diplo'].includes(this.kind))for(let i=0;i<14;i++){const b=new Build();b.add(cone(.09,.24,4),c.mark.getHex(),[0,.05,0]);stick(mesh(b.geo()),3+i*2,1)}
  if(sp.sail)for(let i=0;i<15;i++){const t=i/14,h=.35+1.7*Math.sin(Math.PI*t),b=new Build();b.add(cyl(.2,.26,h,4),i%2?c.acc.getHex():c.mark.getHex(),[0,h*.5-.1,0],[0,.78,0],[.35,1,1],.1);stick(mesh(b.geo()),9+i,.95)}
  if(sp.armor)for(let i=0;i<14;i++)for(let q=-2;q<3;q++){const f=this.sp.rings[Math.min((5+i)/4|0,7)],a=q*.52,b=new Build(),e=i==6||i==7;b.add(cone(e&&Math.abs(q)<2?.01:.13,.2,5),q%2?c.acc.getHex():0xe9dcc0,[Math.sin(a)*f[2]*1.02,(Math.cos(a)-1)*f[3]*.98+.05,0],[0,0,-a]);stick(mesh(b.geo()),6+i,1)}
  if(sp.armor)for(let i=0;i<(sp.spikes?9:6);i++)for(const s of[-1,1]){const ri=8+Math.round(i*(sp.spikes?1.9:2.4)),f=this.sp.rings[Math.min(ri/4|0,7)],L=sp.spikes?.35+i*.07:.3,b=new Build();b.add(cone(.12,L,5),0xf3e8cb,[s*(f[2]+L*.4),0,0],[0,0,-s*1.45]);stick(mesh(b.geo()),ri,0)}
  if(sp.club){const b=new Build();b.add(ico(.36,1),c.mark.getHex(),[0,0,0],[0,0,0],[1.25,.75,1]);for(const s of[-1,1])b.add(ico(.22,1),0xe9dcc0,[s*.32,0,.02],[0,0,0],[1,.8,1.1]);stick(mesh(b.geo()),0,0)}
  if(sp.claws)this.arms.forEach((g,i)=>{const b=new Build();for(let q=-1;q<2;q++)b.add(cone(.055,1.05,5),0xf3e8cb,[q*.16,-1.75,1.85],[2.5,0,q*.15]);g.add(mesh(b.geo()))});
  if(sp.saddle&&this.big){const g=this.saddle=new THREE.Group(),[z,w]=sp.saddle,b=new Build(),i=this.ringAt(z),R=this.sp.rings,k=Math.min(i/this.SUB|0,R.length-2),t=i/this.SUB-k,rx=lerp(R[k][2],R[k+1][2],t)*1.07,ry=lerp(R[k][3],R[k+1][3],t)*1.07,cs=[C(0xe2371d),C(0xffd12e),C(0x1f6fd0),C(0xffd12e)];
   for(let q=0;q<4;q++)for(let j=0;j<10;j++){const a=lerp(.25,Math.PI-.25,j/10),e=lerp(.25,Math.PI-.25,(j+1)/10),z0=(q/4-.5)*w,z1=z0+w/4,p=(a,z)=>[Math.cos(a)*rx,Math.sin(a)*ry,z];b.quad(p(a,z0),p(e,z0),p(e,z1),p(a,z1),cs[q])}
   b.add(ico(.3,1),0x7a4a24,[0,ry+.02,0],[0,0,0],[1,.45,1.35]);b.add(cyl(.05,.07,.28,6),0x5a3216,[0,ry+.16,.36]);const m=mesh(b.geo(),extraMat);stick(m,i,0);this.saddleRing=i;m.visible=false;this.saddle=m}
  if(sp.wings){this.wings=[-1,1].map(s=>{const g=new THREE.Group(),o=new THREE.Group(),a=new Build(),b=new Build(),m=c.acc,d=c.mark,T=c.top.getHex();
    a.quad([0,0,.35],[s*2,0,.75],[s*2,0,-.55],[0,0,-1],m).tri([s*2,0,.75],[s*2,0,-.55],[s*2.1,0,.1],d);a.add(cyl(.09,.12,2.05,6),T,[s*1,.02,.55],[0,-s*.2,Math.PI/2]);
    b.quad([0,0,.75],[s*1.6,0,.35],[s*1.5,0,-.35],[0,0,-.55],d).tri([s*1.6,0,.35],[s*3.2,0,-.75],[s*1.5,0,-.35],d);b.add(cyl(.05,.09,1.7,6),T,[s*.8,.02,.55],[0,s*.24,Math.PI/2]);b.add(cyl(.02,.05,1.95,5),T,[s*2.4,.02,-.2],[0,s*.6,Math.PI/2]);
    g.add(mesh(a.geo(),extraMat),o);o.add(mesh(b.geo(),extraMat));o.position.x=s*2;g.position.set(s*.3,1.45,.45);g.o=o;g.s=s;this.pose.add(g);return g})}
 }
 ringAt(z){const R=this.sp.rings;for(let k=0;k<R.length-1;k++)if(z>=R[k][0]&&z<=R[k+1][0])return Math.round((k+(z-R[k][0])/(R[k+1][0]-R[k][0]))*this.SUB);return 0}
 // ---- movement ----
 distTo(x,z){const dx=x-this.pos.x,dz=z-this.pos.z,s=Math.sin(this.yaw),c=Math.cos(this.yaw),lx=dx*c-dz*s,lz=dx*s+dz*c,q=clamp(lz,this.z0,this.z1);return Math.hypot(lx,lz-q)-this.r}
 goTo(x,z,dt,spd,stop=.3){const dx=x-this.pos.x,dz=z-this.pos.z,d=Math.hypot(dx,dz);if(d<stop){this.want=0;return true}
  let a=Math.atan2(dx,dz);if(this.dodge>0){this.dodge-=dt;a+=this.dodgeS*1.1}const e=angDiff(a,this.yaw);this.turn(e,dt);this.want=spd*(Math.abs(e)>1.2?.3:1)*Math.min(1,d/(stop+spd*.35)+.2);return false}
 turn(e,dt){const m=(this.big?1.7:6)*dt;const k=clamp(e*(this.big?.06:.2),-m,m);this.yaw+=k;this.turning=k/(dt||1)}
 emote(k=1){this.happy=2.2;fx('heart',this.headPos(),k)}
 headPos(v=new V3()){return this.head.getWorldPosition(v)}
 say(v){voice(this.sp.voice,this.sp.pitch*(this.baby?2.3:1)*rr(.93,1.07),this.pos,v)}
 step(dt){ // integrates position, called after the brain picked a target speed
  this.speed+=clamp(this.want-this.speed,-dt*(this.big?9:22),dt*(this.big?6:16));
  const p=this.pos,ox=p.x,oz=p.z,v=this.speed*dt;p.x+=Math.sin(this.yaw)*v;p.z+=Math.cos(this.yaw)*v;
  if(this.alt<3){const h=pushOut(p,Math.min(this.r,1.1),p.y);if(h&&!(this.dodge>0)&&this!==ride){this.dodge=.9;this.dodgeS=Math.random()<.5?-1:1}}
  for(const o of dinos)if(o!==this&&o!==ride&&Math.abs(o.pos.x-p.x)<6&&Math.abs(o.pos.z-p.z)<6&&this.alt<2){const d=Math.hypot(p.x-o.pos.x,p.z-o.pos.z),m=(o.r+this.r)*(this.big&&o.big?1.4:1);if(d<m&&d>.01&&(o.big||!this.big)){const k=Math.min((m-d)/d,.1);p.x+=(p.x-o.pos.x)*k;p.z+=(p.z-o.pos.z)*k}}
  p.x=clamp(p.x,-BOUND,BOUND);p.z=clamp(p.z,-BOUND,BOUND);
  const H=this.sp.legs[0].y*this.s,g=Math.max(height(p.x,p.z),-H*.62);this.swim=height(p.x,p.z)<-H*.62;this.wet=height(p.x,p.z)<-.08;
  if(this.hop>0||this.vy){this.vy-=16*dt;this.hop=Math.max(0,this.hop+this.vy*dt);if(!this.hop)this.vy=0}
  this.ground=g;p.y=this.alt>0?p.y:lerp(p.y,g,Math.min(1,dt*14));if(!dt)p.y=g;
  const moved=Math.hypot(p.x-ox,p.z-oz)/(dt||1);const S=this.S=this.stride*Math.min(1,Math.sqrt(Math.max(this.speed,Math.abs(this.turning||0)*.5)/this.run)*1.05);
  const op=this.phase;if(S>.02)this.phase+=Math.max(this.speed,Math.abs(this.turning||0)*.4)*dt*.58/S;this.moved=moved;
  if(this.big&&S>.4*this.s&&this.alt<=0&&Math.floor(op*2)!=Math.floor(this.phase*2))thump(this);
  if(this.wet&&this.speed>2&&Math.random()<dt*14)fx('splash',new V3(p.x+rr(-.4,.4)*this.r,0,p.z+rr(-.4,.4)*this.r),1);
 }
 animate(dt){
  const sp=this.sp,p=this.pose,k=Math.min(1,dt*6),T=this.anim=(this.anim||0)+dt;this.breath+=dt*(1.6+this.speed*.3);
  this.low=lerp(this.low,this.lowT,Math.min(1,dt*2.4));this.happy=Math.max(0,this.happy-dt);
  // look at the player when close
  let ty=0,tp=0;const L=this.look;if(L){const dx=L.x-this.pos.x,dz=L.z-this.pos.z,a=angDiff(Math.atan2(dx,dz),this.yaw);if(Math.abs(a)<2.2){ty=clamp(a,-1,1);if(!this.big){tp=clamp(-(L.y-this.pos.y-1.2*this.s)/(Math.hypot(dx,dz)+.5)*.6,-.6,.3)}}}
  if(this===ride)ty=clamp((this.turning||0)*.35,-.5,.5);
  this.hy=lerp(this.hy,ty,k);this.hp=lerp(this.hp,tp,k);
  const run=Math.min(1,this.speed/this.run),w=this.happy>0?1:0;this.wag=lerp(this.wag||0,w,k);
  const chew=this.state=='graze'?Math.sin(T*7)*.12+.1:0;this.jaw=lerp(this.jaw,Math.max(this.jawT,chew),Math.min(1,dt*10));
  this.bend({t:T*(2+this.wag*7)+this.phase*6.28*.3,a:.16+this.wag*.38,b:-(this.turning||0)*.12},Math.sin(T*1.1)*.05-(this.wag*.12),this.hy,this.low*sp.low*(this.baby?.5:1)+this.hp*.4+Math.sin(this.phase*12.56)*.05*run+(this.air*-.5*(sp.wings||0)));
  const e=this.frames[this.N-1],h=this.head;h.position.copy(e.p).addScaledVector(e.t,this.sp.hl*.12);h.rotation.set((sp.headP||0)*this.low+this.hp*.7+this.low*.25-this.jaw*.25+(this.chant||0),this.hy*1.1,this.happy>0&&this.state=='pet'?Math.sin(T*2.4)*.22:this.tilt=lerp(this.tilt||0,sp.playful&&L&&this.speed<.5?Math.sign(Math.sin(T*.9))*.3:0,k));
  this.jawG.rotation.x=this.jaw;this.blink-=dt;if(this.blink<-.14)this.blink=rr(1.5,5);const shut=this.state=='pet'||this.flop>.5?.95:this.blink<0?1:0;
  for(const q of this.eyes)q.lid.rotation.x=lerp(q.lid.rotation.x,lerp(-1.5,.75,shut),Math.min(1,dt*22+(dt?0:1)));
  for(const a of this.att){const f=this.frames[Math.min(a.ri,this.N-1)],m=a.m.matrix.elements,u=a.up*f.ry;m[0]=f.r.x;m[1]=f.r.y;m[2]=f.r.z;m[4]=f.u.x;m[5]=f.u.y;m[6]=f.u.z;m[8]=f.t.x;m[9]=f.t.y;m[10]=f.t.z;m[12]=f.p.x+f.u.x*u;m[13]=f.p.y+f.u.y*u;m[14]=f.p.z+f.u.z*u;a.m.matrixWorldNeedsUpdate=true}
  // body pose
  const S=this.S||0,bob=Math.abs(Math.sin(this.phase*6.28))*S*(sp.playful?.13:.07),fl=this.flop=lerp(this.flop,this.flopT?1:0,Math.min(1,dt*5));
  p.position.y=this.hop+bob*this.s*0+bob+fl*sp.rings[4][2]*this.s;this.bow=lerp(this.bow||0,this.state=='trick'&&this.trick==3&&this.t>.45?1:0,Math.min(1,dt*9));const wig=this.bow*Math.sin(T*15)*.09;p.rotation.set((this.pitch||0)+this.bow*.3+Math.sin(this.phase*12.56)*.02*run,this.spin+wig,fl*1.75+Math.sin(this.phase*6.28)*.025*run-(this.turning||0)*.05*run+(this.bank||0));
  const cy=Math.cos(this.yaw),sy=Math.sin(this.yaw),air=this.hop>.05||this.alt>.3||this.swim;
  for(const l of this.legs){let q=((this.phase+l.off)%1+1)%1,A=S/this.s,z,y=0;if(q<.58)z=lerp(.5,-.5,q/.58)*A;else{const t=(q-.58)/.42;z=lerp(-.5,.5,ss(0,1,t))*A;y=Math.sin(t*Math.PI)*A*.34}
   if(fl>.3||air){z=Math.sin(T*6+l.off*6.28)*.18*l.y;y=l.y*(this.alt>.3?.5:.3)}
   if(this.alt>.3)z=-l.y*.7;
   const fz=l.z+z,X=l.x*(1+(l.m?0:.08));if(!air&&fl<.1){const wx=this.pos.x+(X*cy+fz*sy)*this.s,wz=this.pos.z+(-X*sy+fz*cy)*this.s;y+=clamp((height(wx,wz)-this.pos.y)/this.s,-l.y*.22,l.y*.3)}
   y-=bob/this.s;const lift=q>.58?Math.sin((q-.58)/.42*Math.PI)*Math.min(1,S):0;
   let ay=y+(l.m?l.m*.9:l.r*.5),az=fz-(l.m?l.m*(.42+lift*.3):0);const dy=ay-l.y,dz=az-l.z,D=clamp(Math.hypot(dy,dz),.1,(l.a+l.b)*.998),th=Math.atan2(dz,-dy),ca=clamp((l.a*l.a+D*D-l.b*l.b)/(2*l.a*D),-1,1),a1=th+Math.acos(ca)*(l.front?-1:1);
   const ky=l.y-Math.cos(a1)*l.a,kz=l.z+Math.sin(a1)*l.a;ay=l.y-Math.cos(th)*D;az=l.z+Math.sin(th)*D;const a2=Math.atan2(az-kz,-(ay-ky));
   l.A.position.set(l.x,l.y,l.z);l.A.rotation.x=-a1;l.B.position.set(l.x,ky,kz);l.B.rotation.x=-a2;
   if(l.M){const a3=Math.atan2(fz-az,-(y-ay));l.M.position.set(l.x,ay,az);l.M.rotation.x=-a3;l.F.position.set(l.x,ay-Math.cos(a3)*l.m,az+Math.sin(a3)*l.m)}else l.F.position.set(l.x,ay-l.r*.5,az);
   l.F.rotation.x=lift*.9+(air?.5:0)}
  if(this.arms)this.arms.forEach((a,i)=>{a.rotation.x=Math.sin(T*2+i)*.12+(this.wag*Math.sin(T*14+i*3)*.4)-run*.3;a.rotation.z=(i?1:-1)*(.12+run*.25*(sp.feathers||0))});
  if(this.wings)for(const g of this.wings){const A=this.air,f=Math.sin(this.flap)*(.55*this.flapA||0);g.rotation.set(0,g.s*lerp(1.25,0,A),g.s*lerp(-.35,f+.08,A));g.o.rotation.set(0,g.s*lerp(-2.5,0,A),g.s*lerp(0,Math.sin(this.flap-.9)*.5*(this.flapA||0),A));g.scale.setScalar(lerp(.62,1,A))}
  this.root.position.copy(this.pos);this.root.rotation.y=this.yaw;
  if(this.saddle)this.saddle.visible=this.love>=RIDE_AT;
 }
}
const RIDE_AT=40,bone2=0xe9dcc0,extraMat=pbr('plain',{vertexColors:true,side:THREE.DoubleSide,roughness:.6});
const BABY={trike:[0xe58a3d,0xffe3b0,0xb7521e,0xffc62e],brachio:[0x5fa9c4,0xe3f1e2,0x3b7a99,0xffd12e],rex:[0xc55a35,0xffdcae,0x7d2c17,0xffb52e],para:[0x4db596,0xf4ecc4,0x226e63,0xff7b3a],stego:[0xa6b23f,0xf6efbf,0xd9622b,0xffb52e]};
const babyCols=k=>BABY[k]||PALS[(k.charCodeAt(0)*7+k.length)%PALS.length];
function wildDino(sp,x,z){const scale=sp.len/BASELEN[sp.kind]/(SPECIES[sp.kind].scale||1);return new Dino(sp.kind,sp.name,sp.cols,x,z,{scale:clamp(scale,sp.kind=='compy'?.45:.24,2.3),big:sp.len>=4.5&&!!SPECIES[sp.kind].saddle,label:sp.label+(sp.known?', '+sp.len+' m long':''),wild:true,key:sp.name,h:sp.h,love:sp.len>=4.5?8:15})}
function removeDino(d){d.spineSk.dispose();d.bodyLo.dispose();d.bodyHi?.dispose();scene.remove(d.root);d.root.traverse(o=>{if(o.geometry&&o.geometry!==sph)o.geometry.dispose()});dinos.splice(dinos.indexOf(d),1)}
function spawnAll(){
 const X=CAMP.x,at=(k,n,c,x,z)=>new Dino(k,n,c,X+x,z);
 at('raptor','Mango',[0xe07b24,0xffe6bd,0x7d2f12,0x1fa6a0],5,2);
 at('ptero','Zephyr',[0x6a4b86,0xf3dfc0,0x3f2a66,0xe8823a],-4,30);
 at('truidon','Tru',[0x6e7276,0xd9d6cf,0x2e3134,0x4fb0a5],1.5,3.5);
 new Dino('cassidy','Cass',CASSIDY,X+12,20,{scale:4.5/BASELEN.cassidy});
 if(MAP!='amazon')return;
 at('raptor','Kiwi',[0x4f8f3a,0xeef0c4,0x24502a,0xe2371d],-5,0);
 at('raptor','Ziggy',[0x3b6fae,0xe4eef0,0x1c2f5c,0xffc62e],8,9);
 [['Pip',0x9ac23c],['Bean',0xd6b13a],['Dot',0x5fb894],['Tater',0xc98a4a]].forEach(([n,c],i)=>at('compy',n,[c,0xfaf3cf,0x4a4a1f,0xe2371d],-4+i*2.2,11+(i%2)*2));
 at('trike','Boulder',[0x8a7a5c,0xe3d3a9,0x5c4a34,0xe2572b],20,-2);
 at('rex','Duchess',[0x9a4a2b,0xe9c795,0x4e2014,0xffb52e],-6,-20);
 at('stego','Waffles',[0x74843a,0xdfd9a4,0xc9552a,0xf0a23a],12,40);
 at('para','Trumpet',[0x3a937c,0xf0e2b4,0x1c5a58,0xff6b35],30,16);
 at('brachio','Skyler',[0x5b8796,0xd7dcc4,0x3b606f,0xe0c15a],24,-34);
}

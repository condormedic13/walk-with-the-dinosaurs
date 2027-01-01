// World: terrain, water, sky, plants. Everything is generated in code.
const MAPS=Object.keys(BIOMES);
let MAP=decodeURIComponent(location.hash.slice(1));if(!BIOMES[MAP]){try{MAP=localStorage.getItem('walkdino.map')}catch(e){}}if(!BIOMES[MAP])MAP='amazon';
const B=BIOMES[MAP],MI=MAPS.indexOf(MAP),OFF=MI*131.7;
const $=i=>document.getElementById(i), V3=THREE.Vector3;
const clamp=(x,a,b)=>x<a?a:x>b?b:x, lerp=(a,b,t)=>a+(b-a)*t;
const ss=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
const angDiff=(a,b)=>{let d=(a-b)%(Math.PI*2);if(d>Math.PI)d-=Math.PI*2;if(d<-Math.PI)d+=Math.PI*2;return d};
let seed=7+MI*977;const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
const rr=(a,b)=>a+rnd()*(b-a), pick=a=>a[Math.floor(Math.random()*a.length)];
const hash=(x,z)=>{const s=Math.sin(x*127.1+z*311.7)*43758.5453;return s-Math.floor(s)};
const noise=(x,z)=>{x+=OFF;const i=Math.floor(x),j=Math.floor(z),u=ss(0,1,x-i),v=ss(0,1,z-j);
 return lerp(lerp(hash(i,j),hash(i+1,j),u),lerp(hash(i,j+1),hash(i+1,j+1),u),v)};

const renderer=new THREE.WebGLRenderer({canvas:$('c'),antialias:true,powerPreference:'high-performance'});
const fullRatio=Math.min(devicePixelRatio||1,1.5);let pixelRatio=fullRatio;
if(!/localhost|127\.0/.test(location.hostname)&&'debug'in renderer)renderer.debug.checkShaderErrors=false; // waiting for the compiler's report stalls a frame
renderer.setPixelRatio(pixelRatio);
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
const scene=new THREE.Scene(), camera=new THREE.PerspectiveCamera(72,1,.05,520);
camera.rotation.order='YXZ';scene.add(camera);
scene.fog=new THREE.FogExp2(0xbfd8b0,B.den);
const resize=()=>{renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()};
addEventListener('resize',resize);resize();

// ---------- terrain ----------
const SIZE=400,HALF=200,CELLS=240,STEP=SIZE/CELLS,BOUND=189;
const riverX=z=>22*Math.sin(z*.021+MI*1.3)+10*Math.sin(z*.047+1+MI);
const riverW=z=>9+2*Math.sin(z*.05);
const LAKE={x:-78,z:62}, CAMP={x:riverX(8)+29,z:8}, FALLZ=-168;
const riverD=(x,z)=>Math.abs(x-riverX(z))-riverW(z);
function rawHeight(x,z){
 let b=1.9+noise(x*.022,z*.022)*6*B.amp+noise(x*.07+9,z*.07)*1.5;
 if(B.mesa)b+=9*ss(.6,.68,noise(x*.028+40,z*.028))+6*ss(.72,.78,noise(x*.028+40,z*.028));
 b=lerp(1.7+noise(x*.1,z*.1)*.4,b,ss(18,44,Math.hypot(x-CAMP.x,z-CAMP.z)));
 const e=Math.max(Math.abs(x),Math.abs(z)), wall=ss(164,202,e)*42, d=riverD(x,z);
 const cliff=27*ss(FALLZ-.5,FALLZ-5,z)*Math.exp(-Math.pow(d/55,2));
 const land=b+wall+cliff, carved=lerp(-2.7,land,ss(-4,13,d));
 let h=lerp(land,carved,ss(FALLZ-4,FALLZ,z));
 const l=Math.hypot(x-LAKE.x,z-LAKE.z);
 return lerp(-2.4,h,ss(20,36,l))+5*Math.exp(-l*l/42);
}
const HG=new Float32Array((CELLS+1)**2);
for(let j=0;j<=CELLS;j++)for(let i=0;i<=CELLS;i++)HG[j*(CELLS+1)+i]=rawHeight(i*STEP-HALF,j*STEP-HALF);
function height(x,z){
 const fx=clamp((x+HALF)/STEP,0,CELLS-.001),fz=clamp((z+HALF)/STEP,0,CELLS-.001),i=fx|0,j=fz|0,u=fx-i,v=fz-j,n=CELLS+1;
 const a=HG[j*n+i],b=HG[j*n+i+1],c=HG[(j+1)*n+i],d=HG[(j+1)*n+i+1];
 return u+v<1?a+(b-a)*u+(c-a)*v:d+(c-d)*(1-u)+(b-d)*(1-v);
}
const C=h=>new THREE.Color(h), tmpC=new THREE.Color();
{
 const n=CELLS+1,pos=new Float32Array(n*n*3),col=new Float32Array(n*n*3),uv=new Float32Array(n*n*2),ix=[];
 const {sand,mud,moss,grass,litter,rock}=Object.fromEntries(Object.entries(B.ground).map(([k,v])=>[k,C(v)]));
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const k=j*n+i,x=i*STEP-HALF,z=j*STEP-HALF,h=HG[k];pos.set([x,h,z],k*3);uv.set([x/5,z/5],k*2);
  const sl=Math.hypot(HG[j*n+Math.min(i+1,CELLS)]-h,HG[Math.min(j+1,CELLS)*n+i]-h)/STEP;
  tmpC.copy(moss).lerp(litter,ss(.35,.75,noise(x*.09,z*.09))).lerp(grass,1-ss(20,36,Math.hypot(x-CAMP.x,z-CAMP.z)));
  tmpC.lerp(sand,1-ss(.7,1.7,h)).lerp(mud,1-ss(-1.2,.1,h)).lerp(rock,ss(1.1,2.2,sl));
  tmpC.multiplyScalar(.85+.3*hash(i,j));col.set([tmpC.r,tmpC.g,tmpC.b],k*3);
  if(i<CELLS&&j<CELLS)ix.push(k,k+n,k+1,k+1,k+n,k+n+1);
 }
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('color',new THREE.BufferAttribute(col,3));
 g.setAttribute('uv',new THREE.BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();
 const cv=document.createElement('canvas');cv.width=cv.height=256;const x=cv.getContext('2d');x.fillStyle='#d8d8d8';x.fillRect(0,0,256,256);
 for(let i=0;i<2600;i++){const v=140+Math.random()*115|0;x.fillStyle=`rgba(${v},${v},${v},.5)`;x.save();x.translate(Math.random()*256,Math.random()*256);x.rotate(Math.random()*6);x.fillRect(0,0,2+Math.random()*9,1.5+Math.random()*2);x.restore()}
 const t=new THREE.CanvasTexture(cv);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;t.colorSpace=THREE.SRGBColorSpace;
 const m=new THREE.Mesh(g,groundMat(t));m.receiveShadow=true;scene.add(m);
}

// ---------- shared uniforms, sky, water ----------
const U={uT:{value:0},uSun:{value:new V3(0,1,0)},uTop:{value:C(0)},uHor:{value:C(0)},uGlow:{value:C(0)},uFog:{value:scene.fog.color},uDen:{value:B.den},uNight:{value:0},uSunC:{value:C(0)}};
const NOISE=`float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}`;
const TAIL='\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
let waterMesh;
const sky=new THREE.Mesh(new THREE.SphereGeometry(480,32,20),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:U,
 vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:NOISE+`varying vec3 d;uniform vec3 uSun,uTop,uHor,uGlow;uniform float uT,uNight;void main(){vec3 v=normalize(d);float y=max(v.y,0.);
 vec3 c=mix(uHor,uTop,pow(y,.55));float s=max(dot(v,uSun),0.);c+=uGlow*(pow(s,6.)*.35+pow(s,60.)*.6)+uGlow*smoothstep(.9988,.9993,s)*6.;
 vec2 p=v.xz/(y+.12)*1.4+uT*.006;float n=vn(p)*.55+vn(p*2.3)*.3+vn(p*5.)*.15;c=mix(c,uHor*1.25+uGlow*.25,smoothstep(.5,.8,n)*smoothstep(.02,.25,y)*.75);
 vec2 q=floor(v.xz/(y+.3)*170.);c+=step(.9975,h2(q))*uNight*smoothstep(.1,.4,y)*.8;gl_FragColor=vec4(c,1.);${TAIL}}`}));
sky.renderOrder=-1;sky.frustumCulled=false;scene.add(sky);
{
 const g=new THREE.PlaneGeometry(SIZE,SIZE,200,200);g.rotateX(-Math.PI/2);const p=g.attributes.position,d=new Float32Array(p.count);
 for(let i=0;i<p.count;i++)d[i]=-height(p.getX(i),p.getZ(i));g.setAttribute('dep',new THREE.BufferAttribute(d,1));
 const w=new THREE.Mesh(g,new THREE.ShaderMaterial({transparent:true,uniforms:U,
 vertexShader:'attribute float dep;varying float vd;varying vec3 w;uniform float uT;void main(){vd=dep;vec4 p=modelMatrix*vec4(position,1.);p.y+=sin(uT*1.3+p.x*.4+p.z*.3)*.05;w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
 fragmentShader:NOISE+`varying float vd;varying vec3 w;uniform vec3 uSun,uTop,uHor,uGlow,uFog;uniform float uT,uDen;void main(){
 vec2 p=w.xz*.55+vec2(0.,-uT*.5);float e=.12;float a=vn(p)+.5*vn(p*2.7+uT*.4);float b=vn(p+vec2(e,0.))+.5*vn((p+vec2(e,0.))*2.7+uT*.4);float c=vn(p+vec2(0.,e))+.5*vn((p+vec2(0.,e))*2.7+uT*.4);
 vec3 n=normalize(vec3((a-b)*.9,1.,(a-c)*.9));vec3 v=normalize(cameraPosition-w);float f=pow(1.-max(dot(n,v),0.),3.);
 float lit=dot(uHor,vec3(.33));vec3 col=mix(vec3(.10,.20,.09),vec3(.03,.11,.09),smoothstep(0.,2.4,vd))*(.25+lit*1.3);vec3 r=reflect(-v,n);
 col=mix(col,mix(uHor,uTop,clamp(r.y,0.,1.)),.12+f*.75);col+=uGlow*pow(max(dot(r,uSun),0.),140.)*2.5;
 float foam=smoothstep(.38,.0,vd+sin(uT*1.1+w.x*.5+w.z*.7)*.1)*smoothstep(.35,.7,vn(w.xz*2.+uT*.3));col=mix(col,vec3(1.)*(.2+lit),foam*.7);
 float al=mix(.55,.93,smoothstep(0.,1.6,vd));float D=length(cameraPosition-w)*uDen;float fo=1.-exp(-D*D);gl_FragColor=vec4(mix(col,uFog,fo),max(al,fo));${TAIL}}`}));
 scene.add(w);waterMesh=w;
 const fx=riverX(FALLZ),wf=new THREE.Mesh(new THREE.PlaneGeometry(17,30,20,20),new THREE.ShaderMaterial({transparent:true,side:THREE.DoubleSide,uniforms:U,
 vertexShader:'varying vec2 u;varying vec3 w;void main(){u=uv;vec3 q=position;q.z+=pow(1.-uv.y,.6)*4.+sin(uv.x*9.)*.35;vec4 p=modelMatrix*vec4(q,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
 fragmentShader:NOISE+`varying vec2 u;varying vec3 w;uniform vec3 uHor,uFog;uniform float uT,uDen;void main(){float n=vn(vec2(u.x*26.,u.y*5.+uT*2.6))*.6+vn(vec2(u.x*60.,u.y*9.+uT*4.))*.4;
 vec3 c=mix(vec3(.25,.5,.5),vec3(1.1),smoothstep(.25,.75,n+(1.-u.y)*.2))*(.2+dot(uHor,vec3(.33)));float a=smoothstep(0.,.1,u.x)*smoothstep(1.,.9,u.x)*(.7+.3*n);
 float D=length(cameraPosition-w)*uDen;gl_FragColor=vec4(mix(c,uFog,1.-exp(-D*D)),a);${TAIL}}`}));
 wf.position.set(fx,14,FALLZ-3.4);scene.add(wf);
}
const hemi=new THREE.HemisphereLight(0xffffff,0x4a5a2a,1), sun=new THREE.DirectionalLight(0xffffff,2);
sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.0006;
{const s=sun.shadow.camera;s.left=s.bottom=-48;s.right=s.top=48;s.near=1;s.far=260}
scene.add(hemi,sun,sun.target);
const PAL={day:B.day||[0x2f86d6,0xcfe9d8,0xffe2a0,0xb9d6b4],dusk:[0x4a4f9e,0xffa45c,0xff7a2e,0xd79a6c],night:[0x081230,0x1d3a56,0x9fb8ff,0x16303c]};
for(const k in PAL)PAL[k]=PAL[k].map(C);
let dayPhase=.09,nightAmt=0;
function updateSky(dt,focus){
 dayPhase=(dayPhase+dt/720)%1;const a=dayPhase*Math.PI*2,el=Math.sin(a)*.72+.26,day=ss(-.06,.36,el),dusk=Math.exp(-((el/.2)**2));
 nightAmt=1-ss(-.22,.1,el);
 const mix=(o,i)=>o.copy(PAL.night[i]).lerp(PAL.day[i],day).lerp(PAL.dusk[i],dusk*.8);
 mix(U.uTop.value,0);mix(U.uHor.value,1);mix(U.uGlow.value,2);mix(scene.fog.color,3);U.uNight.value=nightAmt;
 const moon=el<-.05;U.uSun.value.set(Math.cos(a)*.85,moon?.65:Math.max(el,.07),-.42).normalize();
 sun.color.copy(U.uGlow.value).lerp(tmpC.set(0xffffff),moon?0:.45);sun.intensity=moon?.9*ss(-.05,-.2,el):3.1*ss(-.05,.25,el);
 hemi.color.copy(U.uHor.value).lerp(tmpC.set(0xffffff),.3);hemi.intensity=(1.5+nightAmt*1.4)*(PBR?.42:1);if(AIR){const k=ss(-.05,.2,el);AIR.through(Math.max(U.uSun.value.y,.045),sun.color);if(moon)sun.color.setRGB(.55,.7,1);sun.intensity=moon?.5*ss(-.05,-.2,el):3.7*ss(-.05,.1,el);hemi.intensity=.16+nightAmt*.5;AIR.S.uDay.value=k;AIR.S.uSC.value.copy(sun.color).multiplyScalar(sun.intensity)}
 U.uSunC.value.copy(sun.color).multiplyScalar(sun.intensity);
 const q=48/1024;sun.target.position.set(Math.round(focus.x/q)*q,focus.y,Math.round(focus.z/q)*q);
 sun.position.copy(U.uSun.value).multiplyScalar(120).add(sun.target.position);
 sky.position.copy(camera.position);U.uT.value+=dt;
}

// ---------- high-poly shapes (not used on Low graphics) ----------
// Detailed versions never draw from rnd(), so every player's world is laid out the same at any graphics level.
const HP=PBR;let LOW=!HP;
const n3d=(x,y,z,f=1)=>noise(x*f+y*f*.7+31.7,z*f-y*f*.9+12.3);
// smooth shading that keeps real creases: average the faces around each point that lean the same way
function creaseNormals(v,cos=.55){const m=v.length/3,n=m/3,F=new Float32Array(m),L=new Float32Array(n),N=new Float32Array(v.length),K=new Int32Array(v.length);
 for(let i=0;i<n;i++){const o=i*9,ax=v[o+3]-v[o],ay=v[o+4]-v[o+1],az=v[o+5]-v[o+2],bx=v[o+6]-v[o],by=v[o+7]-v[o+1],bz=v[o+8]-v[o+2],x=ay*bz-az*by,y=az*bx-ax*bz,z=ax*by-ay*bx;F[i*3]=x;F[i*3+1]=y;F[i*3+2]=z;L[i]=Math.sqrt(x*x+y*y+z*z)||1e-9}
 for(let i=0;i<K.length;i++)K[i]=Math.round(v[i]*2000);
 let B=16;while(B<m)B*=2;const head=new Int32Array(B).fill(-1),next=new Int32Array(m); // corners in the same place form a chain
 for(let a=0;a<m;a++){const h=(Math.imul(K[a*3],73856093)^Math.imul(K[a*3+1],19349663)^Math.imul(K[a*3+2],83492791))&(B-1);next[a]=head[h];head[h]=a}
 for(let h=0;h<B;h++)for(let a=head[h];a>=0;a=next[a]){const f=a/3|0,p=a*3,fx=F[f*3],fy=F[f*3+1],fz=F[f*3+2],lim=cos*L[f];let x=0,y=0,z=0;
  for(let b=head[h];b>=0;b=next[b]){const q=b*3;if(K[q]!=K[p]||K[q+1]!=K[p+1]||K[q+2]!=K[p+2])continue;const g=b/3|0,gx=F[g*3],gy=F[g*3+1],gz=F[g*3+2];if(fx*gx+fy*gy+fz*gz>lim*L[g]){x+=gx;y+=gy;z+=gz}}
  const q=Math.sqrt(x*x+y*y+z*z)||1;N[p]=x/q;N[p+1]=y/q;N[p+2]=z/q}
 return N}
const crv=(p,q,r,s,t)=>.5*(2*q+(r-p)*t+(2*p-5*q+4*r-s)*t*t+(3*q-p-3*r+s)*t*t*t);
// a smooth limb with rounded ends through pts [x,y,z, width, depth]
function tube(b,pts,col,seg=14,sub=4,cap=3,tip){const n=pts.length,c=col.isColor?col:C(col),e=tip==null?c:C(tip),S=[],at=(k,t,i)=>{const P=q=>pts[clamp(q,0,n-1)],g=q=>P(q)[i]??P(q)[3];return crv(g(k-1),g(k),g(k+1),g(k+2),t)};
 for(let i=0;i<=(n-1)*sub;i++){const k=Math.min(i/sub|0,n-2),t=i/sub-k;S.push({p:new V3(at(k,t,0),at(k,t,1),at(k,t,2)),x:Math.max(at(k,t,3),.002),y:Math.max(at(k,t,4),.002),f:i/((n-1)*sub)})}
 S.forEach((s,i)=>{s.t=S[Math.min(i+1,S.length-1)].p.clone().sub(S[Math.max(i-1,0)].p).normalize()});
 const R=[],end=(s,d)=>{for(let k=cap;k>0;k--){const a=k/(cap+.35)*Math.PI/2;R.push({...s,p:s.p.clone().addScaledVector(s.t,d*Math.min(s.x,s.y)*Math.sin(a)*.85),x:s.x*Math.cos(a),y:s.y*Math.cos(a)})}};
 end(S[0],-1);R.push(...S);const m=R.length;end(S[S.length-1],1);R.push(...R.splice(m).reverse());
 const side=Math.abs(S[0].t.x)>.9?new V3(0,0,1):new V3(1,0,0),V=R.map(s=>{const a=side.clone().addScaledVector(s.t,-side.dot(s.t)).normalize(),u=new V3().crossVectors(s.t,a);return Array.from({length:seg},(_,j)=>{const q=j/seg*Math.PI*2,x=Math.cos(q)*s.x,y=Math.sin(q)*s.y;return[s.p.x+a.x*x+u.x*y,s.p.y+a.y*x+u.y*y,s.p.z+a.z*x+u.z*y]})}),K=R.map(s=>{const o=c.clone().lerp(e,s.f*s.f),p=s.p;return o.multiplyScalar(.92+.16*n3d(p.x,p.y,p.z,3))});
 for(let i=0;i<V.length-1;i++)for(let j=0;j<seg;j++){const q=(j+1)%seg;b.quad(V[i][j],V[i][q],V[i+1][q],V[i+1][j],K[i])}
 for(const[r,k,f]of[[V[0],K[0],1],[V[V.length-1],K[K.length-1],0]])for(let j=1;j<seg-1;j++)f?b.tri(r[0],r[j+1],r[j],k):b.tri(r[0],r[j],r[j+1],k);return b}
// a closed wall around the y axis: f(angle, 0..1) gives the point
const WHITE=C(0xffffff);function wall(b,nu,nv,f,col){const from=b.v.length,P=[];for(let j=0;j<=nv;j++){P.push([]);for(let i=0;i<nu;i++)P[j].push(f(i/nu*Math.PI*2,j/nv))}for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const k=(i+1)%nu;b.quad(P[j][i],P[j+1][i],P[j+1][k],P[j][k],WHITE)}for(let i=from;i<b.v.length;i+=3){const q=col([b.v[i],b.v[i+1],b.v[i+2]]);b.c[i]=q.r;b.c[i+1]=q.g;b.c[i+2]=q.b}return b}
function roughen(b,from,amp,f){for(let i=from;i<b.v.length;i+=3){const[x,y,z]=[b.v[i],b.v[i+1],b.v[i+2]];b.v[i]+=(n3d(x,y,z,f)-.5)*amp;b.v[i+1]+=(n3d(y+9,z,x,f)-.5)*amp;b.v[i+2]+=(n3d(z+5,x,y,f)-.5)*amp}return b}
let hs1=1;const h1=()=>hash(hs1++*.731,hs1*.317);
// thousands of single leaves over rounded clumps {p, s (radii), c}; each leaf is lit as part of its clump
function foliage(blobs,per,size){const v=[],c=[],nn=[],d=new V3(),t=new V3(),w=new V3(),p=new V3(),q=C(0);
 blobs.forEach((B,bi)=>{for(let i=0;i<per;i++){const y=1-2*(i+.5)/per,r=Math.sqrt(1-y*y),a=i*2.39996+bi;d.set(Math.cos(a)*r,y,Math.sin(a)*r);const k=.84+h1()*.26;p.set(B.p[0]+d.x*B.s[0]*k,B.p[1]+d.y*B.s[1]*k,B.p[2]+d.z*B.s[2]*k);
  if(blobs.some((o,j)=>j!=bi&&((p.x-o.p[0])/o.s[0])**2+((p.y-o.p[1])/o.s[1])**2+((p.z-o.p[2])/o.s[2])**2<.62)){h1();continue}
  d.set(d.x/B.s[0],d.y/B.s[1],d.z/B.s[2]).normalize();const L=size*(.7+h1()*.7),A=h1()*6.283;t.set(Math.cos(A),-.35-h1()*.5,Math.sin(A));t.addScaledVector(d,-t.dot(d)*.75).normalize();w.crossVectors(d,t).normalize().multiplyScalar(L*.27);
  const m=[p.x+t.x*L*.45+d.x*L*.1,p.y+t.y*L*.45+d.y*L*.1,p.z+t.z*L*.45+d.z*L*.1],T=[p.x+t.x*L,p.y+t.y*L-L*.12,p.z+t.z*L],P0=p.toArray(),X=[m[0]-w.x,m[1]-w.y,m[2]-w.z],Y=[m[0]+w.x,m[1]+w.y,m[2]+w.z];
  q.copy(B.c).multiplyScalar((.62+.55*h1())*(.82+.3*(d.y*.5+.5)));for(const z of[P0,Y,T,P0,T,X]){v.push(...z);c.push(q.r,q.g,q.b);nn.push(d.x,d.y*.8+.25,d.z)}}});
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nn,3));g.normalizeNormals();return g}
// a frond made of separate leaflets either side of a stem
function pinnate(b,len,w,droop,yaw,tilt,cols,o,pairs,wide=.5){const ca=Math.cos(yaw),sa=Math.sin(yaw),P=(t,k=0,up=0)=>{const r=len*t*Math.cos(tilt)*(1-.12*t),y=len*t*Math.sin(tilt)-droop*t*t;return[o[0]+ca*r-sa*k,o[1]+y+up,o[2]+sa*r+ca*k]},K=cols.map(x=>C(x)),st=K[0].clone().multiplyScalar(.6),e=w*.035+.004;
 for(let i=0;i<6;i++){const a=i/6,z=(i+1)/6;b.quad(P(a,-e*(1-a)),P(z,-e*(1-z)-.001),P(z,e*(1-z)+.001),P(a,e*(1-a)),st)}
 for(let i=0;i<pairs;i++){const t=.1+.9*i/pairs,k=w*Math.sin(Math.PI*Math.min(.12+t*.86,1)),g=wide/pairs;for(const s of[-1,1]){const c=K[(i+(s>0?1:0))%K.length].clone().multiplyScalar(.8+h1()*.4);b.tri(P(t-g*.5,0,.004),P(t+g+k/len*.45,k*s,-k*.32),P(t+g*.7,0,.004),c)}}return b}
// cards with pictures of leaves on them; plain coloured triangles can be mixed in
const cardM=HP?cardMat():null;
class Cards{constructor(){this.v=[];this.n=[];this.c=[];this.u=[]}
 card(a,b,w,N,c,kind,k0=1){const[u0,v0,u1,v1]=CARD[kind],P=[[a,-1,u0,v0,k0],[b,-1,u1,v0,1],[b,1,u1,v1,1],[a,1,u0,v1,k0]];for(const i of[0,1,2,0,2,3]){const[o,s,x,y,k]=P[i];this.v.push(o[0]+w[0]*s,o[1]+w[1]*s,o[2]+w[2]*s);this.n.push(N[0],N[1],N[2]);this.u.push(x,y);this.c.push(c.r*k,c.g*k,c.b*k)}}
 raw(v,c,k=1){const N=creaseNormals(v);for(let i=0;i<v.length;i+=3){this.v.push(v[i],v[i+1],v[i+2]);this.n.push(N[i],N[i+1],N[i+2]);this.c.push(c[i]*k,c[i+1]*k,c[i+2]*k);this.u.push(.75,.25)}return this}
 // a crown: clusters of leaves facing outwards, tilted at random, around a dark core
 crown(blobs,per,size,core){blobs.forEach((B,bi)=>{if(core){const b=new Build(),sd=seed;b.add(new THREE.IcosahedronGeometry(1,core),B.c.clone().multiplyScalar(.3).getHex(),B.p,[0,0,0],B.s.map(x=>x*.7));seed=sd;this.raw(b.v,b.c)}
  for(let i=0;i<per;i++){const y=1-2*(i+.5)/per,r=Math.sqrt(1-y*y),a=i*2.39996+bi,R=.72+.3*h1(),d=[Math.cos(a)*r,y,Math.sin(a)*r],p=d.map((q,j)=>B.p[j]+q*B.s[j]*R);if(blobs.some((o,j)=>j!=bi&&((p[0]-o.p[0])/o.s[0])**2+((p[1]-o.p[1])/o.s[1])**2+((p[2]-o.p[2])/o.s[2])**2<.45))continue;
   const e=new V3(d[0]/B.s[0],d[1]/B.s[1],d[2]/B.s[2]).normalize(),N=[e.x,e.y*.8+.35,e.z],q=size*(.75+.5*h1());e.x+=(h1()-.5)*1.5;e.y+=(h1()-.5)*1.5;e.z+=(h1()-.5)*1.5;e.normalize();const A=h1()*6.28,x=new V3(Math.cos(A),.3,Math.sin(A)).cross(e).normalize(),t=e.clone().cross(x),L=Math.hypot(...N);
   this.card(p.map((o,j)=>o-t.getComponent(j)*q),p.map((o,j)=>o+t.getComponent(j)*q),[x.x*q,x.y*q,x.z*q],N.map(o=>o/L),B.c.clone().multiplyScalar((.75+.5*h1())*(.62+.5*(d[1]*.5+.5))*(R-.72+.85)),'leaf')}});return this}
 geo(){const g=new THREE.BufferGeometry();for(const[k,a,m]of[['position',this.v,3],['normal',this.n,3],['color',this.c,3],['uv',this.u,2]])g.setAttribute(k,new THREE.Float32BufferAttribute(a,m));return g}}
// near an instance its detailed version is drawn; farther away the simple one takes over
const LODS=[];
function scatterLod(lo,hi,list,R){if(!list.length)return;const refs=lo.map(([g,m,sh,extra])=>{const sd=seed,r=scatter(g,m,list,sh);if(extra)seed=sd;return r});if(!HP)return;const cap=48,parts=hi.map(([g,m,from,sh])=>{const q=new THREE.InstancedMesh(g,m,cap);q.setColorAt(0,C(0xffffff));q.count=0;q.castShadow=sh;q.receiveShadow=true;q.frustumCulled=false;scene.add(q);return{q,from}});LODS.push({list,refs,parts,R,near:new Map(),cap})}
{const M=new THREE.Matrix4(),Z=new THREE.Matrix4().makeScale(1e-5,1e-5,1e-5),c=C(0);
 var updateLods=(cx,cz,k)=>{for(const L of LODS){const R=L.R*k,now=[];L.list.forEach((o,i)=>{const d=Math.hypot(o.x-cx,o.z-cz);if(d<(L.near.has(i)?R*1.12:R))now.push([d,i])});if(now.length>L.cap){now.sort((a,b)=>a[0]-b[0]);now.length=L.cap}
  if(now.length==L.near.size&&now.every(([,i])=>L.near.has(i)))continue;const old=L.near,near=L.near=new Map();
  for(const[,i]of now)near.set(i,old.get(i)||(L.refs[0].get(L.list[i])[0].getMatrixAt(L.refs[0].get(L.list[i])[1],M),M.clone()));
  for(const r of L.refs){for(const[i,m]of old)if(!near.has(i)){const[q,j]=r.get(L.list[i]);q.setMatrixAt(j,m);q.instanceMatrix.needsUpdate=true}for(const i of near.keys())if(!old.has(i)){const[q,j]=r.get(L.list[i]);q.setMatrixAt(j,Z);q.instanceMatrix.needsUpdate=true}}
  for(const{q,from}of L.parts){let j=0;for(const[i,m]of near){const[s,x]=L.refs[from].get(L.list[i]);s.getColorAt(x,c);q.setMatrixAt(j,m);q.setColorAt(j++,c)}q.count=j;q.visible=j>0;q.instanceMatrix.needsUpdate=true;q.instanceColor.needsUpdate=true}}}}

// ---------- mesh building helpers ----------
class Build{ // collects coloured triangles from many primitives into one geometry
 constructor(){this.v=[];this.c=[]}
 tri(a,b,c,col){for(const p of[a,b,c]){this.v.push(p[0],p[1],p[2]);this.c.push(col.r,col.g,col.b)}return this}
 quad(a,b,c,d,col){return this.tri(a,b,c,col).tri(a,c,d,col)}
 add(g,hex,p=[0,0,0],r=[0,0,0],s=[1,1,1],jit=0){
  if(typeof s=='number')s=[s,s,s];const m=new THREE.Matrix4().compose(new V3(...p),new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)),new V3(...s));
  const n=g.index?g.toNonIndexed():g,q=n.attributes.position,v=new V3(),base=C(hex);
  if(g.lo!=null){for(let i=0;i<g.lo;i++)rnd();for(let i=0;i<q.count;i++){v.fromBufferAttribute(q,i).applyMatrix4(m);const k=1+(n3d(v.x,v.y,v.z,2.3)-.5)*jit*1.4;this.v.push(v.x,v.y,v.z);this.c.push(base.r*k,base.g*k,base.b*k)}return this}
  for(let i=0;i<q.count;i+=3){const k=1+(rnd()-.5)*jit;for(let j=0;j<3;j++){v.fromBufferAttribute(q,i+j).applyMatrix4(m);this.v.push(v.x,v.y,v.z);this.c.push(base.r*k,base.g*k,base.b*k)}}
  return this}
 geo(){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(this.v,3));g.setAttribute('color',new THREE.Float32BufferAttribute(this.c,3));HP?g.setAttribute('normal',new THREE.BufferAttribute(creaseNormals(this.v),3)):g.computeVertexNormals();return g}
}
// on Medium and High these come out rounder; .lo remembers how many triangles the simple shape has
const round=(g,l)=>{g.lo=l;return g},more=n=>n<5?9:Math.min(26,n*2.6|0);
const cyl=(a,b,h,n=8)=>LOW?new THREE.CylinderGeometry(a,b,h,n):round(new THREE.CylinderGeometry(a,b,h,more(n)),new THREE.CylinderGeometry(a,b,h,n).index.count/3), ico=(r,d=1)=>LOW?new THREE.IcosahedronGeometry(r,d):round(new THREE.IcosahedronGeometry(r,d+(r<.15?1:2)),20*(d+1)**2), cone=(r,h,n=6)=>LOW?new THREE.ConeGeometry(r,h,n):round(new THREE.ConeGeometry(r,h,more(n)),new THREE.ConeGeometry(r,h,n).index.count/3), box=(x,y,z)=>new THREE.BoxGeometry(x,y,z);
const flat=pbr('plain',{vertexColors:true,flatShading:!HP,roughness:.72}), nature=pbr('nature',{vertexColors:true,flatShading:!HP,roughness:.9});
const leafy=pbr('leaf',{vertexColors:true,side:THREE.DoubleSide,roughness:.6},{wind:1});
function scatter(geo,mat,list,shadow){ // instanced, split into chunks so off-screen ones are skipped
 const ch={},refs=new Map();
 for(const o of list){const k=((o.x+HALF)/80|0)+100*((o.z+HALF)/80|0);(ch[k]??=[]).push(o)}
 const d=new THREE.Object3D();
 for(const k in ch){const l=ch[k];if(!l.length)continue;const m=new THREE.InstancedMesh(geo,mat,l.length);
  l.forEach((o,i)=>{d.position.set(o.x,o.y,o.z);d.rotation.set(o.tx||0,o.r||0,o.tz||0);const s=o.s||1;d.scale.set(s,s*(o.sy||1),s);d.updateMatrix();m.setMatrixAt(i,d.matrix);m.setColorAt(i,o.c||tmpC.setScalar(.8+rnd()*.4));refs.set(o,[m,i])});
  m.computeBoundingSphere();m.castShadow=!!shadow;m.receiveShadow=true;scene.add(m)}
 return refs}
function frond(b,len,w,droop,yaw,tilt,col,o=[0,0,0],n=5){ // one arching leaf with a folded midrib
 const c=C(col),c2=c.clone().multiplyScalar(.72),P=t=>{const r=len*t*Math.cos(tilt)*(1-.12*t),y=len*t*Math.sin(tilt)-droop*t*t;return[r,y]};
 const at=(t,s)=>{const[r,y]=P(t),k=w*Math.sin(Math.PI*Math.min(.08+t*.95,1))*s;return[o[0]+Math.cos(yaw)*r-Math.sin(yaw)*k,o[1]+y-Math.abs(k)*.3,o[2]+Math.sin(yaw)*r+Math.cos(yaw)*k]};
 for(let i=0;i<n;i++){const a=i/n,e=(i+1)/n;b.quad(at(a,0),at(e,0),at(e,1),at(a,1),c);b.quad(at(a,0),at(a,-1),at(e,-1),at(e,0),c2)}
}

// ---------- plants ----------
const solids=[],solidGrid=new Map(),gk=(x,z)=>Math.floor(x/12)+1000*Math.floor(z/12);
const addSolid=(x,z,r,h=99)=>{const o={x,z,r,h};solids.push(o);const k=gk(x,z);solidGrid.has(k)?solidGrid.get(k).push(o):solidGrid.set(k,[o])};
function pushOut(p,r,y=0){let hit=false;for(let i=-1;i<2;i++)for(let j=-1;j<2;j++){const l=solidGrid.get(gk(p.x+i*12,p.z+j*12));if(l)for(const o of l){
 const dx=p.x-o.x,dz=p.z-o.z,m=o.r+r,d=Math.hypot(dx,dz);if(d<m&&y<o.h){const k=d||1;p.x=o.x+dx/k*m;p.z=o.z+dz/k*m;hit=o}}}return hit}
const dry=(x,z,m)=>riverD(x,z)>m&&Math.hypot(x-LAKE.x,z-LAKE.z)>27+m, camp=(x,z)=>Math.hypot(x-CAMP.x,z-CAMP.z);
const eggSpots=[[CAMP.x+21,28],[LAKE.x,LAKE.z],[riverX(-181)+3,-181],[128,126],[-142,-64]].map(([x,z],i)=>({x,z,kind:EGGKINDS[MAP][i],name:EGGNAMES[MAP][i]}));
const clearOf=(x,z,r)=>eggSpots.every(e=>Math.hypot(x-e.x,z-e.z)>r);
const trees=[];
const pickTree=()=>{let r=rnd();for(const k in B.trees)if(k!='n'&&(r-=B.trees[k])<0)return k;return Object.keys(B.trees)[1]};
{
 const near=(x,z,m)=>trees.some(t=>Math.abs(t.x-x)<m&&Math.abs(t.z-z)<m&&Math.hypot(t.x-x,t.z-z)<m);
 for(let i=0;i<2600&&trees.length<B.trees.n;i++){const x=rr(-198,198),z=rr(-198,198);
  if(!dry(x,z,6)||camp(x,z)<29||!clearOf(x,z,6)||near(x,z,8.5)||(z<FALLZ+3&&riverD(x,z)<12))continue;
  trees.push({x,z,y:height(x,z)-.3,r:rr(0,6),s:rr(.75,1.3),kind:pickTree()})}
 const leafC=[0x2f7a2b,0x3f8f2e,0x256b30,0x5a9c33];
 const kapok=v=>{seed=99+v;LOW=true;const blobs=[];let vine=0;const t=new Build(),l=new Build(),H=v?21:17,bark=v?0x8d8069:0x6f5638;
  t.add(cyl(.42,.85,H,9),bark,[0,H/2,0],[0,0,0],1,.15);
  for(let k=0;k<5;k++){const a=k*1.257+v,c=Math.cos(a),s=Math.sin(a),n=[-s*.13,c*.13],col=C(bark).multiplyScalar(.9);
   const p=[c*.4,4.2,s*.4],q=[c*2.1,-.4,s*2.1],r=[c*.3,-.4,s*.3];const L=([x,y,z],m)=>[x+n[0]*m,y,z+n[1]*m];
   t.tri(L(p,1),L(r,1),L(q,1),col).tri(L(p,-1),L(q,-1),L(r,-1),col).quad(L(p,-1),L(p,1),L(q,1),L(q,-1),col)}
  for(let k=0;k<4;k++){const a=k*1.6+v;t.add(cyl(.12,.26,6,6),bark,[Math.cos(a)*2,H-.6,Math.sin(a)*2],[Math.sin(a)*.95,0,-Math.cos(a)*.95],1,.15)}
  for(let k=0;k<7;k++){const a=k*1.05,R=k?rr(2.8,4.4):0,p=[Math.cos(a)*R,H+rr(.2,2.4)+(k?0:1.8),Math.sin(a)*R],q=[rr(0,3),rr(0,3),0],s=[rr(2.7,3.7),rr(1.2,1.9),rr(2.7,3.7)];l.add(ico(1,1),leafC[k%4],p,q,s,.35);blobs.push({p,s:[s[0]*.95,s[1]*1.05,s[2]*.95],c:C(leafC[k%4])})}
  vine=l.v.length;
  for(let k=0;k<5;k++){const a=k*1.3+.5,R=rr(1.6,4),L=rr(5,11),x=Math.cos(a)*R,z=Math.sin(a)*R;l.add(cyl(.035,.035,L,3),0x4c6b2a,[x,H-L/2+.6,z]);for(let j=0;j<5;j++)frond(l,.5,.13,.3,rr(0,6),-.3,0x4f9a35,[x,H-1-j*L*.17,z],2)}
  LOW=!HP;const lo=[t.geo(),l.geo()];if(!HP)return[lo];
  // detailed: fluted trunk that swells into its buttress roots, curved boughs, and a crown of single leaves
  const T=new Build(),bc=C(bark),fin=th=>{let q=0;for(let k=0;k<5;k++)q=Math.max(q,Math.cos(th-k*1.257-v));return Math.pow(Math.max(q,0),42)};
  wall(T,72,30,(th,f)=>{const y=-.5+(H+.6)*f*f*.6+(H+.6)*f*.4,r=lerp(.86,.4,clamp(y/H,0,1))*(1+.1*(noise(Math.cos(th)*3.5+y*.12,Math.sin(th)*3.5+7)-.5)+.05*Math.sin(th*9+y*.4)),B=lerp(2.15,.3,Math.pow(clamp((y+.4)/5,0,1),.62)),q=fin(th),R=Math.max(r,B*q);return[Math.cos(th)*R,y,Math.sin(th)*R]},p=>bc.clone().multiplyScalar(.78+.4*n3d(p[0],p[1]*.35,p[2],2.6)));
  for(let k=0;k<7;k++){const a=k*.9+v,c=Math.cos(a),z=Math.sin(a),e=k%2?3.6:4.6;tube(T,[[c*.1,H-3.4,z*.1,.3],[c*1.2,H-1.9,z*1.2,.24],[c*2.6,H-.5,z*2.6,.16],[c*e,H+.6,z*e,.07]],bark,10,4,1)}
  
  const Vn=new Build();Vn.v=l.v.slice(vine);Vn.c=l.c.slice(vine);
  lo[1]=new Cards().crown(blobs,17,1.5,1).raw(Vn.v,Vn.c).geo();return[lo,[T.geo(),new Cards().crown(blobs,78,.92,2).geo(),Vn.geo()]]};
 for(const v of[0,1]){const L=trees.filter(o=>o.kind==(v?'b':'a'));if(!L.length)continue;const[[t,l],h]=kapok(v);scatterLod([[t,nature,true],[l,h?cardM:nature,true]],h&&[[h[0],nature,0,true],[h[1],cardM,1,true],[h[2],nature,1,false]],L,52);L.forEach(o=>addSolid(o.x,o.z,1.05*o.s))}
 // conifers: stacked, slightly ragged skirts of needles
 const conifer=(H,rw,sk,skirts,cols,bark,snow)=>{LOW=true;const b=new Build();b.add(cyl(rw*.35,rw,H,9),bark,[0,H/2,0],[0,0,0],1,.2);b.add(cyl(rw*.95,rw*1.5,1.6,9),bark,[0,.5,0],[0,0,0],1,.2);
  for(let k=0;k<skirts;k++){const t=k/skirts,y=lerp(H*sk,H*.99,t),R=lerp(H*.17,H*.035,t),h=H*.95/skirts*1.15;b.add(cone(R,h,9),cols[k%cols.length],[0,y,0],[rr(-.05,.05),k,rr(-.05,.05)],1,.25);if(snow)b.add(cone(R*.86,h*.62,9),0xf4f9fd,[0,y+h*.24,0],[0,k,0],1,.06)}
  LOW=!HP;const lo=b.geo();if(!HP)return[lo];
  const T=new Build(),bc=C(bark);wall(T,40,26,(th,f)=>{const y=-.5+(H*.97+.5)*f,r=rw*lerp(1,.05,f)*(1+.55*Math.exp(-Math.max(y,0)*1.1/Math.max(rw,.5))*(1+.35*Math.cos(th*5+k0)))*(1+.16*(noise(Math.cos(th)*4+9,Math.sin(th)*4+y*.1)-.5)+.05*Math.sin(th*11));return[Math.cos(th)*r,y,Math.sin(th)*r]},p=>bc.clone().multiplyScalar(.72+.5*n3d(p[0]/rw*.5,p[1]*.2,p[2]/rw*.5,3)));
  // drooping needle branches: a flat spray with a second one hanging from it
  const spray=(rows,m0,m1)=>{const N=new Cards();for(let k=0;k<rows;k++){const t=k/(rows-1),y=lerp(H*sk-H*.03,H*.97,t),R=lerp(H*.185,H*.03,t),m=Math.round(lerp(m0,m1,t));for(let i=0;i<m;i++){const c=C(cols[k%cols.length]).multiplyScalar(snow?1.7:1.35*(.8+.4*h1())),a=(i+(k%2)*.5)/m*6.283+h1()*.35,z=R*(.88+h1()*.34),dx=Math.cos(a),dz=Math.sin(a),dy=-.42+t*.55+(h1()-.5)*.14,w=z*.4,Y=y+(h1()-.5)*H*.02,A=[dx*rw*.2,Y,dz*rw*.2],B=[dx*z,Y+dy*z,dz*z],N1=[dx*.75,.62,dz*.75],kd=snow?'snow':'twig';
    N.card(A,B,[-dz*w,w*.2,dx*w],N1,c,kd,.5);N.card(A,[B[0],B[1]-w*.2,B[2]],[-dz*w*.3,w*.62,dx*w*.3],N1,c.clone().multiplyScalar(.85),kd,.45)}}for(let i=0;i<2;i++)N.card([0,H*.93,0],[0,H*1.06,0],i?[H*.02,0,0]:[0,0,H*.02],[0,1,0],C(cols[0]).multiplyScalar(1.4),snow?'snow':'twig');return N.geo()};
  const tl=new Build(),sd=seed;LOW=false;tl.add(new THREE.CylinderGeometry(rw*.12,rw,H*.98,9),bark,[0,H*.49,0]);tl.add(new THREE.CylinderGeometry(rw*.95,rw*1.5,1.6,9),bark,[0,.5,0]);seed=sd;
  return[tl.geo(),T.geo(),spray(Math.round(skirts*3.2),9,5),spray(Math.round(skirts*1.7),7,4)]};const k0=1.3;
 for(const[k,g]of[['pine',()=>conifer(15,.42,.25,7,[0x3f6b2e,0x4d7d35],0x6b4a30)],['snowpine',()=>conifer(14,.4,.17,7,[0x2f5a48,0x3a6a52],0x5a463a,1)],['redwood',()=>conifer(36,1.35,.42,9,[0x37602f,0x456f33],0x8a4a2c)]]){const L=trees.filter(o=>o.kind==k);if(!L.length)continue;const[c,t,n,f]=g();scatterLod(f?[[c,nature,true],[f,cardM,true,1]]:[[c,nature,true]],[[t,nature,0,true],[n,cardM,1,true]],L,k=='redwood'?58:44);L.forEach(o=>addSolid(o.x,o.z,(k=='redwood'?1.6:.55)*o.s))}
 {const L=trees.filter(o=>o.kind=='dead');if(L.length){const b=new Build(),c=MAP=='volcano'?0x2b2526:MAP=='snow'?0x6b6460:0xa89478;b.add(cyl(.14,.45,6,7),c,[0,3,0],[0,0,.06],1,.2);for(let k=0;k<6;k++){const a=k*2.1,y=2.4+k*.6;b.add(cyl(.03,.12,2.6-k*.2,5),c,[Math.cos(a)*.9,y+.7,Math.sin(a)*.9],[Math.sin(a)*.95,0,-Math.cos(a)*.95],1,.2)}scatter(b.geo(),nature,L,true);L.forEach(o=>addSolid(o.x,o.z,.5*o.s))}}
 const TINT=B.tint?C(B.tint):null,tc=()=>TINT?TINT.clone().multiplyScalar(.9+rnd()*.5):undefined;
 LOW=true;const pt=new Build(),pl=new Build();for(let k=0;k<9;k++)pt.add(cyl(.17-k*.006,.21-k*.006,1.05,7),k%2?0x9a7d55:0x866a45,[Math.sin(k*.14)*1.1,k+.4,0],[0,0,-.14]);
 const tx=Math.sin(9*.14)*1.1;for(let k=0;k<13;k++)frond(pl,4.1,.55,3.1,k*.49,.45+(k%3)*.22,[0x4c9a2f,0x5fae38,0x3a8230][k%3],[tx,9.1,0],6);
 for(let k=0;k<5;k++)pl.add(ico(.17,0),0xc2571c,[tx+Math.cos(k*1.3)*.3,8.8,Math.sin(k*1.3)*.3]);
 const P=trees.filter(o=>o.kind=='palm');LOW=!HP;let ph;if(HP&&P.length){const T=new Build(),F=new Build(),bc=C(0x907150);wall(T,22,60,(th,f)=>{const y=-.4+9.6*f,r=lerp(.235,.15,f)*(1+.5*Math.exp(-(y+.4)*2.2))*(1+.13*((f*24)%1));return[Math.sin((y-.4)*.14)*1.1+Math.cos(th)*r,y,Math.sin(th)*r]},p=>bc.clone().multiplyScalar(.7+.5*n3d(p[0],p[1],p[2],5)));
   for(let k=0;k<17;k++)pinnate(F,4.2,.85,3+(k%3)*.3,k*.37+(k%2)*.1,.35+(k%4)*.2,[[0x4c9a2f,0x59a637],[0x5fae38,0x4f9a30],[0x3a8230,0x4a9235]][k%3],[tx,9.1,0],30,.75);const sd=seed;for(let k=0;k<6;k++)F.add(new THREE.IcosahedronGeometry(.17,3),0x9a4a1c,[tx+Math.cos(k*1.05)*.28,8.8,Math.sin(k*1.05)*.28]);seed=sd;ph=[[T.geo(),nature,0,true],[F.geo(),leafy,1,true]]}
 scatterLod([[pt.geo(),nature,true],[pl.geo(),leafy,true]],ph,P,48);P.forEach(o=>addSolid(o.x,o.z,.28*o.s));

 const place=(n,f,m=1.5,cl=0,h=.0)=>{const l=[];for(let i=0;i<n*4&&l.length<n;i++){const x=rr(-192,192),z=rr(-192,192);if(!dry(x,z,m)||camp(x,z)<cl||!clearOf(x,z,2.5))continue;l.push({x,z,y:height(x,z)-h,r:rr(0,6),...f()})}return l};
 const fern=new Build();for(let k=0;k<9;k++)frond(fern,1.25,.17,.75,k*.7,.95-(k%2)*.35,[0x4d9b35,0x3b8431,0x68b03f][k%3],[0,0,0],4);let fh;if(HP){const F=new Build();for(let k=0;k<15;k++)pinnate(F,1.3+h1()*.25,.27,.8,k*2.4,1.05-(k%3)*.3,[[0x4d9b35,0x5aa83e],[0x3b8431,0x4a943a],[0x68b03f,0x5aa038]][k%3],[0,0,0],17,.8);fh=[[F.geo(),leafy,0,false]]}
 scatterLod([[fern.geo(),leafy]],fh,place(B.ferns,()=>({s:rr(.7,1.8),c:tc()}),3.5,20),24);
 LOW=true;const big=new Build();for(let k=0;k<6;k++)frond(big,1.9,.4,.9,k*1.05,1.15-(k%2)*.35,[0x2f8c3a,0x45a544][k%2],[0,0,0],4);
 for(let k=0;k<5;k++){big.add(cone(.09,.42,4),0xe2371d,[.05*(k%2?1:-1),1.35+k*.17,0],[0,0,k%2?-.9:.9]);big.add(cone(.03,.16,4),0xffd12e,[.17*(k%2?1:-1),1.42+k*.17,0],[0,0,k%2?-.9:.9])}
 big.add(cyl(.03,.04,2.1,4),0x5a8f35,[0,1.05,0]);LOW=!HP;let bh;if(HP){const F=new Build();for(let k=0;k<9;k++)frond(F,1.9+(k%2)*.25,.42,.95,k*.72,1.2-(k%3)*.3,[0x2f8c3a,0x45a544,0x3a9a3c][k%3],[0,0,0],14);const st=[];for(let k=0;k<4;k++)st.push([Math.sin(k)*.03,k*.7,0,.04]);tube(F,st,0x5a8f35,8,3,1);
  for(let k=0;k<7;k++){const s=k%2?1:-1,y=1.3+k*.13;tube(F,[[0,y,0,.03],[s*.12,y+.05,0,.075,.05],[s*.26,y+.14,0,.045,.03],[s*.36,y+.27,0,.004]],0xe2371d,8,3,1,0xff6a2a);tube(F,[[s*.1,y+.08,0,.02],[s*.2,y+.17,0,.012],[s*.27,y+.27,0,.003]],0xffd12e,6,2,1)}bh=[[F.geo(),leafy,0,true]]}
 scatterLod([[big.geo(),leafy,true]],bh,place(B.big,()=>({s:rr(.8,1.5)}),2.5,24),32);
 const gr=new Build();for(let k=0;k<7;k++){const a=k*.9,x=Math.cos(a)*.14,z=Math.sin(a)*.14,c=C([0x8abb42,0x6fa337,0xa3c94e][k%3]);gr.tri([x-.035,0,z],[x+.035,0,z],[x*3,.45+(k%3)*.12,z*3],c)}
 const gl=place(B.grass,()=>({s:rr(.7,MAP=='plains'?2.4:1.4),c:tc()}),2,0);for(let i=0;i<1500;i++){const a=rr(0,6.3),d=Math.sqrt(rnd())*34,x=CAMP.x+Math.cos(a)*d,z=CAMP.z+Math.sin(a)*d;if(riverD(x,z)>6)gl.push({x,z,y:height(x,z),r:rr(0,6),s:rr(.6,1.2),c:tc()})}if(PBR){for(const o of gl)if(!o.c)rnd()}else scatter(gr.geo(),leafy,gl); // pbr.js levels grow their own grass; keep the random sequence equal for multiplayer
 LOW=true;const fl=new Build();fl.add(cyl(.012,.012,.4,3),0x5a8f35,[0,.2,0]);for(let k=0;k<5;k++)frond(fl,.14,.05,.03,k*1.257,.3,0xffffff,[0,.4,0],2);fl.add(ico(.035,0),0xffd12e,[0,.42,0]);LOW=!HP;let fg2=null;if(HP){const F=new Build();tube(F,[[0,-.02,0,.007],[.015,.2,.01,.006],[0,.4,0,.007]],0xffffff,5,3,0);for(let i=0;i<F.c.length;i+=3){F.c[i]=.45;F.c[i+1]=1.1;F.c[i+2]=.25}for(let r=0;r<2;r++)for(let k=0;k<9;k++)frond(F,.085-r*.02,.017,.02-r*.03,k*.698+r*.35,.25+r*.5,0xffffff,[0,.4,0],5);const sd=seed;F.add(new THREE.IcosahedronGeometry(.018,2),0xffc21e,[0,.41,0],[0,0,0],[1,.6,1]);seed=sd;fg2=F.geo()}LOW=true;
 if(MAP!='snow'&&MAP!='desert')scatter(fg2||fl.geo(),leafy,gl.filter((o,i)=>i%7==0).map(o=>({...o,x:o.x+.3,y:height(o.x+.3,o.z),s:1.3,c:C([0xff5a8a,0xffb52e,0xd36bff,0xffffff][rnd()*4|0])})));
 const rk=new Build();rk.add(ico(1,1),B.ground.rock,[0,.3,0],[0,0,0],[1,.75,.85],.25);rk.add(ico(.8,1),{snow:0xf4f9fd,desert:0xc4683e,volcano:0x4a4244}[MAP]||0x5d8a3c,[.05,.62,0],[0,0,0],[.95,.55,.8],.2);
 const rl=place(120,()=>({s:rr(.4,1.9)}),-1,32,.1);rl.forEach(o=>o.s>.7&&addSolid(o.x,o.z,o.s*.9,o.y+o.s));LOW=!HP;let rh;if(HP){const F=new Build(),g=new THREE.IcosahedronGeometry(1,9),sd=seed;F.add(g,B.ground.rock,[0,.3,0],[0,0,0],[1,.75,.85],.1);roughen(F,0,.42,1.7);roughen(F,0,.1,7);const n=F.v.length,top=C({snow:0xf4f9fd,desert:0xc4683e,volcano:0x4a4244}[MAP]||0x5d8a3c);seed=sd;
   for(let i=0;i<n;i+=9){const y=(F.v[i+1]+F.v[i+4]+F.v[i+7])/3,k=ss(.55,.8,y+(n3d(F.v[i],y,F.v[i+2],3)-.5)*.5);for(let j=0;j<9;j+=3){F.c[i+j]=lerp(F.c[i+j],top.r,k);F.c[i+j+1]=lerp(F.c[i+j+1],top.g,k);F.c[i+j+2]=lerp(F.c[i+j+2],top.b,k)}}rh=[[F.geo(),nature,0,true]]}
 scatterLod([[rk.geo(),nature,true]],rh,rl,38);LOW=true;
 const lg=new Build();lg.add(cyl(.42,.5,6,9),0x6b4d2e,[0,.4,0],[0,0,Math.PI/2],1,.2);lg.add(cyl(.36,.36,6.05,9),0x3a2817,[0,.4,0],[0,0,Math.PI/2]);for(let k=0;k<6;k++)lg.add(ico(.4,0),{snow:0xf4f9fd,desert:0xa8512e}[MAP]||0x5f9a3a,[k-2.4,.8,0],[0,k,0],[1.2,.3,.8],.2);
 LOW=!HP;let lh;if(HP){const F=new Build(),mc={snow:0xf4f9fd,desert:0xa8512e}[MAP]||0x5f9a3a;tube(F,[[-3,.4,0,.5],[-1.5,.42,.05,.46],[0,.38,-.04,.47],[1.5,.42,.03,.44],[3,.4,0,.42]],0x6b4d2e,30,9,0);roughen(F,0,.13,2.4);tube(F,[[-3.03,.4,0,.4],[-2.98,.4,0,.4]],0x9a7a4e,24,1,0);tube(F,[[2.98,.4,0,.34],[3.03,.4,0,.34]],0x9a7a4e,24,1,0);tube(F,[[.8,.7,.1,.13],[1.1,1.05,.3,.09],[1.2,1.4,.35,.05]],0x6b4d2e,10,4,1);
   const sd=seed;for(let k=0;k<11;k++)F.add(new THREE.IcosahedronGeometry(.4,3),mc,[k*.52-2.6,.79+(k%3)*.02,(k%2-.5)*.22],[0,k,0],[1.1,.24,.7],.2);seed=sd;lh=[[F.geo(),nature,0,true]]}
 scatterLod([[lg.geo(),nature,true]],lh,place(45,()=>({s:rr(.7,1.1)}),4,34),36);
 const pad=new Build();{const c=C(0x5aa63c),e=C(0xa8433f);for(let k=0;k<13;k++){const a=k*.457+.2,b=a+.457,p=(t,r,y)=>[Math.cos(t)*r,y,Math.sin(t)*r];pad.tri([0,.04,0],p(b,1,.04),p(a,1,.04),c);pad.quad(p(a,1,.04),p(b,1,.04),p(b,1.07,.2),p(a,1.07,.2),e)}}
 const pads=[];for(let i=0;i<900&&pads.length<(MAP=='snow'||MAP=='desert'?0:110);i++){const lk=rnd()<.4,z=lk?LAKE.z+rr(-24,24):rr(-150,185),x=lk?LAKE.x+rr(-24,24):riverX(z)+rr(-9,9),h=height(x,z);if(h<-.7&&noise(x*.08,z*.08)>.45)pads.push({x,z,y:.03,r:rr(0,6),s:rr(.5,1.5)})}scatter(pad.geo(),leafy,pads);
}
// shafts of sunlight between the trees
const shaftMat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{...U,uA:{value:1}},
 vertexShader:'varying float y;varying float d;void main(){y=uv.y;vec4 p=modelViewMatrix*instanceMatrix*vec4(position,1.);d=-p.z;gl_Position=projectionMatrix*p;}',
 fragmentShader:'varying float y;varying float d;uniform float uA;void main(){gl_FragColor=vec4(vec3(1.,.86,.5),.055*uA*smoothstep(0.,.3,y)*smoothstep(1.,.6,y)*smoothstep(4.,16.,d)*smoothstep(90.,40.,d));}'});
{const l=B.shaft?trees.filter((t,i)=>i%6==0):[],m=new THREE.InstancedMesh(new THREE.CylinderGeometry(.8,2.4,20,10,1,true),shaftMat,l.length),d=new THREE.Object3D();
 l.forEach((t,i)=>{d.position.set(t.x+5,t.y+9,t.z+3);d.rotation.set(.2,0,.35);d.updateMatrix();m.setMatrixAt(i,d.matrix)});m.frustumCulled=false;scene.add(m)}

// fruit bushes, nests, birds, butterflies, fireflies
const bushes=[],eggs=[];
{
 LOW=true;const b=new Build();for(let k=0;k<6;k++)b.add(ico(.55,1),[0x3c8a2f,0x4f9d38][k%2],[Math.cos(k)*.45,.5+(k%3)*.25,Math.sin(k)*.45],[k,k,0],1,.3);LOW=!HP;let bg=b.geo(),bl;if(HP){const I=[];for(let k=0;k<6;k++)I.push({p:[Math.cos(k)*.45,.5+(k%3)*.25,Math.sin(k)*.45],s:[.58,.55,.58],c:C([0x3c8a2f,0x4f9d38][k%2])});const q=new Build(),sd=seed;for(const o of I)q.add(new THREE.IcosahedronGeometry(1,3),o.c.clone().multiplyScalar(.5).getHex(),o.p,[0,0,0],o.s.map(x=>x*.86));seed=sd;bg=roughen(q,0,.12,4).geo();bl=new Cards().crown(I,40,.27,0).geo()}
 const f=new Build();for(let k=0;k<11;k++){const a=k*2.4,y=-.6+k*.14,r=Math.sqrt(1-y*y);f.add(ico(.1,1),[0xff5a1f,0xffc02e][k%2],[Math.cos(a)*r*.95,.75+y*.6,Math.sin(a)*r*.95])}const fg=f.geo();
 const spots=[[13,8],[-6,17],[10,-18]].map(([x,z])=>[CAMP.x+x,CAMP.z+z]);for(let i=0;i<400&&spots.length<22;i++){const x=rr(-160,160),z=rr(-155,165);if(dry(x,z,5)&&camp(x,z)>34&&clearOf(x,z,5))spots.push([x,z])}
 for(const[x,z]of spots){const g=new THREE.Group(),m=new THREE.Mesh(bg,nature),fr=new THREE.Mesh(fg,flat);m.castShadow=true;g.add(m,fr);if(bl){const l=new THREE.Mesh(bl,cardM);l.receiveShadow=l.castShadow=true;g.add(l)}g.position.set(x,height(x,z),z);scene.add(g);addSolid(x,z,.6,g.position.y+1);bushes.push({type:'bush',pos:g.position,fruit:fr,ripe:1})}
 const n=new Build();for(let k=0;k<26;k++){const a=k*.483;n.add(cyl(.04,.05,1,4),k%2?0x8a6a3c:0x6b4f2b,[Math.cos(a)*.62,.12+(k%3)*.09,Math.sin(a)*.62],[1.35,-a+(k%2?.3:-.3),0])}const ng=n.geo();
 for(const s of eggSpots){const g=new THREE.Group(),c=SPECIES_COL(s.kind),e=new Build();e.add(new THREE.SphereGeometry(.34,HP?28:12,HP?20:9),0xfff1cf,[0,0,0],[0,0,0],[1,1.35,1]);
  for(let k=0;k<12;k++){const a=k*2.4,y=-.8+k*.145,r=Math.sqrt(1-y*y);e.add(ico(.08,1),c,[Math.cos(a)*r*.31,y*.43,Math.sin(a)*r*.31],[0,0,0],[1,1.2,1])}
  const egg=new THREE.Mesh(e.geo(),flat);egg.position.y=.5;egg.castShadow=true;g.add(new THREE.Mesh(ng,flat),egg);g.position.set(s.x,height(s.x,s.z),s.z);scene.add(g);eggs.push({type:'egg',pos:g.position,mesh:egg,warm:0,...s})}
}
function SPECIES_COL(k){return{trike:0xd9722e,brachio:0x4f8fa8,rex:0xa8442a,para:0x3f9d84,stego:0x8a9a35}[k]||[0xd9722e,0x4f8fa8,0xc23b52,0x3f9d84,0x8a5ab0][k.length%5]}
const birds=[],bugs=[];
{
 const mk=(c1,c2,w,l,body)=>{const g=new THREE.Group(),b=new Build();if(body){b.add(ico(.14,1),c1,[0,0,0],[0,0,0],[1,1,2.1]);b.add(cone(.07,.2,5),0x2a2620,[0,0,.38],[1.7,0,0]);b.add(box(.1,.02,.8),c2,[0,0,-.6])}else b.add(box(.02,.02,.14),0x222222);
  g.add(new THREE.Mesh(b.geo(),leafy));g.w=[1,-1].map(s=>{const q=new Build(),c=C(c1),d=C(c2);q.quad([0,0,l*.5],[s*w*.55,0,l*.55],[s*w*.5,0,-l*.4],[0,0,-l*.4],c).tri([s*w*.55,0,l*.55],[s*w,0,-l*.1],[s*w*.5,0,-l*.4],d);const m=new THREE.Mesh(q.geo(),leafy);g.add(m);return m});scene.add(g);return g};
 if(MAP!='snow')for(let i=0;i<9;i++)birds.push({g:mk(i%3==1?0x1f6fd0:0xe2371d,i%3==1?0xffc62e:0x1f6fd0,.85,.42,true),o:i*.35,R:28+(i%3)*24,h:15+(i%3)*5,s:.17-(i%3)*.03,cx:20-(i%3)*30,cz:(i%3)*25-20});
 if(MAP!='snow'&&MAP!='desert')for(let i=0;i<16;i++)bugs.push({g:mk(0x2f8dff,0x123a9a,.16,.16,false),o:i*7.3,home:new V3(CAMP.x+rr(-30,30),0,CAMP.z+rr(-30,30))});
}
const flies=(()=>{const n=160,p=new Float32Array(n*3);for(let i=0;i<n;i++)p.set([rr(-28,28),rr(.4,4),rr(-28,28)],i*3);const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));
 const m=new THREE.Points(g,new THREE.PointsMaterial({color:0xd8ff66,size:.13,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false}));m.frustumCulled=false;scene.add(m);return m})();
function updateCritters(t,focus){
 for(const b of birds){const a=t*b.s+b.o*.35,x=b.cx+Math.cos(a)*b.R,z=b.cz+Math.sin(a)*b.R;b.g.position.set(x,b.h+5+Math.sin(t*.5+b.o*4)*1.5,z);b.g.rotation.set(0,-a,-.25);const f=Math.sin(t*9+b.o*9)*.7;b.g.w[0].rotation.z=f;b.g.w[1].rotation.z=-f}
 for(const b of bugs){const q=t*.35+b.o,x=b.home.x+Math.sin(q)*5+Math.sin(q*2.7)*2,z=b.home.z+Math.cos(q*.8)*5;b.g.position.set(x,Math.max(height(x,z),0)+1.2+Math.sin(t*2+b.o)*.4,z);b.g.rotation.y=q*2;const f=Math.sin(t*16+b.o)*1.1;b.g.w[0].rotation.z=f;b.g.w[1].rotation.z=-f}
 flies.position.set(focus.x+Math.sin(t*.2),Math.max(height(focus.x,focus.z),0),focus.z+Math.cos(t*.17));flies.material.opacity=nightAmt*(.6+.4*Math.sin(t*2));shaftMat.uniforms.uA.value=1-nightAmt;
}

// ---------- per-map set pieces ----------
let volcano=null,flakes=null;
if(B.volcano){const b=new Build(),N=26,L=9;const P=(i,j)=>{const a=i/N*Math.PI*2,t=j/(L-1),R=lerp(105,15,Math.pow(t,.62))*(1+.09*Math.sin(a*7+j)*(1-t));return[Math.cos(a)*R,t*105,Math.sin(a)*R]};
 for(let j=0;j<L-1;j++)for(let i=0;i<N;i++)b.quad(P(i,j),P(i,j+1),P(i+1,j+1),P(i+1,j),C(j>5?0x4a3434:0x2f2a2d).multiplyScalar(.85+rnd()*.35));
 const g=new THREE.Group(),cone=new THREE.Mesh(b.geo(),new THREE.MeshLambertMaterial({vertexColors:true,flatShading:true,fog:false,side:THREE.DoubleSide})),lm=new THREE.MeshBasicMaterial({color:0xff5a14,fog:false});g.add(cone);
 const pool=new THREE.Mesh(new THREE.CircleGeometry(15,20),lm);pool.rotation.x=-Math.PI/2;pool.position.y=102;g.add(pool);
 for(const a0 of[1.35,1.75,2.2]){const f=new Build();let a=a0;for(let k=0;k<14;k++){const q=t=>{const R=lerp(105,15,Math.pow(t,.62))*1.02+1.5,A=a0+Math.sin(t*9+a0*5)*.07;return[A,R,t*105]},[A,R,Y]=q(1-k/15),[E,S,Z]=q(1-(k+1)/15),w=1.6-k*.06,e=(A,R,Y,s)=>[Math.cos(A)*R-Math.sin(A)*w*s,Y,Math.sin(A)*R+Math.cos(A)*w*s];f.quad(e(A,R,Y,-1),e(A,R,Y,1),e(E,S,Z,1),e(E,S,Z,-1),C(0xffffff))}const m=new THREE.Mesh(f.geo(),new THREE.MeshBasicMaterial({color:0xff5a14,fog:false,side:THREE.DoubleSide}));g.add(m)}
 g.position.set(70,-6,-300);scene.add(g);volcano={g,lm,smoke:[]};
 const sm=new THREE.MeshBasicMaterial({color:0x5a5054,transparent:true,opacity:.55,fog:false,depthWrite:false});let st=null;if(HP){const n=128,c=document.createElement('canvas');c.width=c.height=n;const x=c.getContext('2d');for(let i=0;i<70;i++){const a=Math.random()*6.28,d=Math.sqrt(Math.random())*34,r=12+Math.random()*16,X=64+Math.cos(a)*d,Y=64+Math.sin(a)*d,v=150+(64-Y)*1.1+Math.random()*30|0,q=x.createRadialGradient(X,Y,0,X,Y,r);q.addColorStop(0,`rgba(${v},${v-4},${v-6},.3)`);q.addColorStop(1,`rgba(${v},${v-4},${v-6},0)`);x.fillStyle=q;x.fillRect(0,0,n,n)}st=new THREE.CanvasTexture(c);st.colorSpace=THREE.SRGBColorSpace}
 for(let i=0;i<(HP?26:12);i++){const m=HP?new THREE.Sprite(new THREE.SpriteMaterial({map:st,color:0xa89a98,transparent:true,opacity:.7,rotation:i*1.7,fog:false,depthWrite:false})):new THREE.Mesh(ico(1,1),sm);scene.add(m);volcano.smoke.push(m)}
}
if(B.snow||B.volcano){const n=900,p=new Float32Array(n*3);for(let i=0;i<n;i++)p.set([rr(-22,22),rr(0,16),rr(-22,22)],i*3);const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));
 flakes=new THREE.Points(g,new THREE.PointsMaterial({color:B.snow?0xffffff:0x6a6062,size:B.snow?.085:.06,transparent:true,opacity:.85}));flakes.frustumCulled=false;scene.add(flakes)}
function updateSetPieces(dt,t,f){
 if(flakes){const p=flakes.geometry.attributes.position.array;for(let i=0;i<p.length;i+=3){p[i+1]-=dt*(1.1+(i%7)*.12);p[i]+=Math.sin(t+i)*dt*.4;if(p[i+1]<0)p[i+1]+=16;for(const[o,c]of[[0,f.x],[2,f.z]]){const d=p[i+o]-c;if(d>22)p[i+o]-=44;else if(d<-22)p[i+o]+=44}}flakes.position.y=f.y-6;flakes.geometry.attributes.position.needsUpdate=true}
 if(volcano){volcano.lm.color.setRGB(1.6+Math.sin(t*2)*.3,.33+Math.sin(t*3)*.06,.05);volcano.smoke.forEach((m,i)=>{const k=((t*.02+i/volcano.smoke.length)%1);m.position.set(70+k*60+Math.sin(i*3)*6,96+k*75,-300);m.scale.setScalar((9+k*30)*(HP?2:1));if(HP)m.material.opacity=.75*Math.min(1,k*8)*(1-k)})}
}

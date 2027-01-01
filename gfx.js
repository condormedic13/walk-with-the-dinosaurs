// Sky lighting, grass and pebbles grown on the graphics card, volumetric fog, motion blur and colour grading.
// ---------- light from the sky (for physically based materials) ----------
const envScene=new THREE.Scene();if(AIR)envScene.add(new THREE.Mesh(sky.geometry,AIR.mat(false)));
let pmrem=null,envRT=null,envPhase=-1;
function updateEnv(){if(!PBR||Math.abs(dayPhase-envPhase)<.02)return;envPhase=dayPhase;pmrem??=new THREE.PMREMGenerator(renderer);const n=pmrem.fromScene(envScene,0,1,1000);scene.environment=n.texture;envRT?.dispose();envRT=n}

// ---------- procedural instancing ----------
// Every blade has one fixed random number. The vertex shader wraps it around the camera, reads the ground height there and
// decides whether anything grows, so the grass never runs out and costs no memory or work on the main processor.
const GROW=[],PUSH=Array.from({length:8},()=>new THREE.Vector4(0,-99,0,1));
if(PBR){
 const hx=new THREE.DataTexture(HG,CELLS+1,CELLS+1,THREE.RedFormat,THREE.FloatType);hx.needsUpdate=true;
 const cover={amazon:1,desert:.16,snow:.1,redwood:.62,plains:1,volcano:.34}[MAP],tint=B.tint?C(B.tint):C(0xffffff),mixc=h=>C(h).multiply(tint).lerp(C(B.ground.grass),MAP=='volcano'?.55:.25);
 const NC=8,layer=(geo,n,tile,inner,o)=>{const cs=tile/NC;n=Math.round(n/NC/NC);const g=new THREE.InstancedBufferGeometry();for(const k in geo.attributes)g.setAttribute(k,geo.attributes[k]);if(geo.index)g.setIndex(geo.index);const a=new Float32Array(n*4);for(let i=0;i<n*4;i++)a[i]=Math.random();g.setAttribute('aO',new THREE.InstancedBufferAttribute(a,4));g.instanceCount=n;
  const m=new THREE.MeshStandardMaterial({side:THREE.DoubleSide,roughness:o.rough,flatShading:!!o.stone}),u={uT:U.uT,uSunW:U.uSun,uSunC:U.uSunC,uH:{value:hx},uTile:{value:tile},uIn:{value:inner},uCov:{value:o.cover},uSize:{value:new THREE.Vector2(...o.size)},uA:{value:o.a},uB:{value:o.b},uPush:{value:PUSH},uCamp:{value:new THREE.Vector2(CAMP.x,CAMP.z)}};
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,u);s.vertexShader=`#define CS ${cs.toFixed(6)}
attribute vec4 aO;uniform sampler2D uH;uniform float uT,uTile,uIn,uCov;uniform vec2 uSize,uCamp;uniform vec3 uA,uB;uniform vec4 uPush[8];varying vec3 vTint;varying float vUp;
float hg(vec2 w){vec2 f=clamp((w+${HALF}.)/${STEP.toFixed(6)},0.,${CELLS-.001});ivec2 i=ivec2(f);f-=vec2(i);float a=texelFetch(uH,i,0).r,b=texelFetch(uH,i+ivec2(1,0),0).r,c=texelFetch(uH,i+ivec2(0,1),0).r,d=texelFetch(uH,i+ivec2(1,1),0).r;return f.x+f.y<1.?a+(b-a)*f.x+(c-a)*f.y:d+(c-d)*(1.-f.x)+(b-d)*(1.-f.y);}
float hh(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}float vv(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);}
`+s.vertexShader.replace('#include <beginnormal_vertex>',`vec2 base=modelMatrix[3].xz,cell=floor(base/CS+.5);vec4 aR=fract(aO+vec4(hh(cell+3.7),hh(cell+11.3),hh(cell+29.1),hh(cell+47.9)));vec2 w=base+aR.xy*CS;float gy=hg(w),dist=distance(w,cameraPosition.xz)/uTile;
vec2 sl=vec2(hg(w+vec2(.7,0.))-gy,hg(w+vec2(0.,.7))-gy)/.7;vec3 up=normalize(vec3(-sl.x,1.,-sl.y));
float patch_=vv(w*.13)*.7+vv(w*.5)*.3,grow=step(aO.z,uCov*smoothstep(.18,.5,patch_))*smoothstep(.55,1.1,gy+aO.w*.3)*(1.-smoothstep(.9,1.5,length(sl)))*(1.-smoothstep(.31,.43,dist))*smoothstep(uIn-.06,uIn+.02,dist)*step(max(abs(w.x),abs(w.y)),${HALF-4}.);
float sz=mix(uSize.x,uSize.y,aO.w*aO.w*.6+patch_*.4)*grow,ya=aO.z*97.;mat2 ro=mat2(cos(ya),sin(ya),-sin(ya),cos(ya));
vec3 objectNormal=${o.stone?'normal;objectNormal.xz=ro*objectNormal.xz':'normalize(up+vec3(ro*vec2(position.x*3.,.35),0.).xzy*.8)'};`)
   .replace('#include <begin_vertex>',`vec3 transformed=position*sz;transformed.xz=ro*transformed.xz;float hy=position.y;vUp=clamp(hy,0.,1.);
${o.stone?'transformed.y-=sz*.12;':`float gust=vv(w*.09+uT*.55)*1.5-.35;vec2 bend=vec2(.8,.55)*(gust*.3+sin(uT*2.6+w.x*1.7+w.y)*.05)*hy*hy*sz;
for(int i=0;i<8;i++){vec2 e=w-uPush[i].xz;float q=length(e),r=uPush[i].w;if(q<r&&abs(gy-uPush[i].y)<3.)bend+=e/(q+.05)*(1.-q/r)*hy*sz*.9;}
transformed.xz+=bend;transformed.y-=min(dot(bend,bend)/(sz+.001),hy*sz*.7);`}
transformed+=vec3(w.x-base.x,gy,w.y-base.y);vTint=mix(uA,uB,clamp(aO.w*.6+patch_*.6-.1,0.,1.))*(.8+.4*aO.z/max(uCov,.05));`);
   s.fragmentShader=NAT+'uniform vec3 uSunW,uSunC;varying vec3 vTint;varying float vUp;\n'+s.fragmentShader.replace('#include <color_fragment>',`diffuseColor.rgb=nat(vTint)*${o.stone?'1.':'mix(.38,1.12,vUp)'};`)
   .replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\n'+(o.stone?'':'normal*=faceDirection;')) // blades are lit from above on both sides
   .replace('#include <lights_fragment_end>','#include <lights_fragment_end>\n'+(o.stone?'':`vec3 Lv=normalize((viewMatrix*vec4(uSunW,0.)).xyz);reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(1.05,1.15,.5)*uSunC*pow(max(dot(-normalize(vViewPosition),Lv),0.),4.)*vUp*.2;`))};
  m.customProgramCacheKey=()=>'grow'+(o.stone?1:0);g.boundingSphere=new THREE.Sphere(new V3(cs/2,8,cs/2),cs*.75+18);const cells=[];for(let i=0;i<NC*NC;i++){const q=new THREE.Mesh(g,m);q.receiveShadow=true;q.matrixAutoUpdate=false;scene.add(q);cells.push(q)}GROW.push({g,n,cs,tile,cells,inner:inner<0?0:(inner-.06)*tile});return cells};
 const tuft=(blades,seg,w)=>{const v=[],ix=[];for(let b=0;b<blades;b++){const a=b*2.4,r=.1*Math.sqrt(b),cx=Math.cos(a)*r,cz=Math.sin(a)*r,h=1-.16*(b%3),lx=Math.cos(a+.6)*.34,lz=Math.sin(a+.6)*.34,px=Math.cos(a+2.1),pz=Math.sin(a+2.1),o=v.length/3;for(let i=0;i<=seg;i++){const t=i/seg,k=w*(1-t*t)*(i==seg?0:1);for(const s of i==seg?[0]:[-1,1])v.push(cx+lx*t*t+px*k*s,h*t,cz+lz*t*t+pz*k*s)}for(let i=0;i<seg;i++){const p=o+i*2;i==seg-1?ix.push(p,p+1,p+2):ix.push(p,p+1,p+2,p+1,p+3,p+2)}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(v.map((_,i)=>i%3==1?1:0),3));g.setIndex(ix);return g};
 const tall=MAP=='plains'?1.9:1,ga=mixc(0x47741f),gb=mixc(0x86a838);
 layer(tuft(5,3,.045),30000,46,-1,{cover,size:[.16*tall,.46*tall],a:ga,b:gb,rough:.85});
 layer(tuft(4,2,.075),26000,130,.13,{cover:cover*.9,size:[.24*tall,.6*tall],a:ga,b:gb,rough:.9});
 const st=new THREE.IcosahedronGeometry(1,0);st.scale(1,.55,.8);layer(st,2600,60,-1,{cover:.5,size:[.02,.13],a:C(B.ground.rock).multiplyScalar(.8),b:C(B.ground.sand),rough:.85,stone:1});
}
// each layer is an 8 x 8 board of cells that leapfrogs along with the camera; cells out of view are never drawn
function placeGrow(){const cx=camera.position.x,cz=camera.position.z;for(const l of GROW){const s=l.cs,n=Math.sqrt(l.cells.length),bx=Math.round(cx/s)-n/2,bz=Math.round(cz/s)-n/2;l.cells.forEach((q,k)=>{const X=(bx+k%n)*s,Z=(bz+(k/n|0))*s,dx=Math.max(X-cx,0,cx-X-s),dz=Math.max(Z-cz,0,cz-Z-s),near=Math.hypot(dx,dz),far=Math.hypot(Math.max(Math.abs(X-cx),Math.abs(X+s-cx)),Math.max(Math.abs(Z-cz),Math.abs(Z+s-cz)));
 q.visible=near<l.tile*.43&&far>l.inner;if(q.userData.X!==X||q.userData.Z!==Z){q.userData.X=X;q.userData.Z=Z;q.matrix.makeTranslation(X,0,Z);q.matrixWorldNeedsUpdate=true;q.geometry.boundingSphere.center.y=8}const c=height(clamp(X+s/2,-HALF+1,HALF-1),clamp(Z+s/2,-HALF+1,HALF-1));if(Math.abs(c-8)>16+s*.4)q.frustumCulled=false;else q.frustumCulled=true})}}
function updateGrow(){if(!PBR)return;placeGrow();if(!GFX.tier)return;let i=0;PUSH[i++].set(player.pos.x,player.pos.y,player.pos.z,ride?.01:.75);const near=dinos.filter(d=>d.alt<=0&&d.root.visible).sort((a,b)=>a.distTo(camera.position.x,camera.position.z)-b.distTo(camera.position.x,camera.position.z));for(const d of near){if(i>7)break;PUSH[i++].set(d.pos.x,d.pos.y,d.pos.z,Math.max(.5,d.r*1.35))}while(i<8)PUSH[i++].y=-99}

// ---------- effects after the scene is drawn ----------
// colour grade per map: g = overall tint, s = shadow tint, h = highlight tint, sat, con
const GRADE={amazon:{g:[1.02,1.03,.95],s:[-.012,.006,.004],h:[.03,.015,-.02],sat:1.1,con:1.08,fog:1.25},desert:{g:[1.06,1,.92],s:[.004,-.004,.016],h:[.04,.012,-.03],sat:1.08,con:1.1,fog:.6},snow:{g:[.97,1.0,1.05],s:[-.008,.002,.022],h:[.012,.01,.0],sat:.98,con:1.05,fog:1},redwood:{g:[1.03,1.0,.95],s:[-.006,.008,.008],h:[.045,.02,-.025],sat:1.04,con:1.12,fog:1.5},plains:{g:[1.03,1.01,.95],s:[-.004,.002,.012],h:[.035,.02,-.02],sat:1.02,con:1.07,fog:.7},volcano:{g:[1.04,.98,.96],s:[.012,-.004,.008],h:[.045,.01,-.02],sat:.95,con:1.14,fog:1.3}}[MAP];
const quad=new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3))),quadCam=new THREE.Camera();quad.frustumCulled=false;
const P0={tCol:{value:null},tDep:{value:null},tFog:{value:null},tSh:{value:null},uInv:{value:new THREE.Matrix4()},uPrev:{value:new THREE.Matrix4()},uShM:{value:new THREE.Matrix4()},uCam:{value:new V3()},uPx:{value:new THREE.Vector2()},uHasSh:{value:0},uSteps:{value:20},uMist:{value:0},uNF:{value:new THREE.Vector2(camera.near,camera.far)},uBlur:{value:0},uNearZ:{value:1.4},uTaps:{value:8},uG:{value:new V3(...GRADE.g)},uS:{value:new V3(...GRADE.s)},uHi:{value:new V3(...GRADE.h)},uSC2:{value:new THREE.Vector2(GRADE.sat,GRADE.con)},uDusk:{value:0},tBl:{value:null},uB:{value:new THREE.Vector2()},uFirst:{value:0},uEx:{value:3},uSeed:{value:0},uAsp:{value:1},uTan:{value:1},uHaze:{value:0},uCap:{value:B.volcano?.62:.96}};
const PU={...U,...P0},PV='varying vec2 v;void main(){v=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}',DEP='uniform sampler2D tDep;uniform vec2 uNF;float lin(float z){return uNF.x*uNF.y/(uNF.y-z*(uNF.y-uNF.x));}\n';
const pass=f=>new THREE.ShaderMaterial({uniforms:PU,vertexShader:PV,fragmentShader:f,depthTest:false,depthWrite:false});
// Fog is a real volume: walk along each view ray, and at every step ask how thick the mist is and whether the sun reaches it.
// The same pass darkens corners and creases (ambient occlusion); it travels in the alpha channel, together with what the fog lets through.
const SKYF=AIR?AIR.SKYFN:'vec3 skyAt(vec3 d){return vec3(0.);}\n',JIT='float jit(){return fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));}\n';if(AIR)Object.assign(PU,AIR.S);
const fogM=pass('precision highp sampler3D;uniform sampler3D tN;'+DEP+SKYF+JIT+`#include <packing>
varying vec2 v;uniform sampler2D tSh;uniform mat4 uInv,uShM;uniform vec3 uCam,uSun,uSC;uniform vec2 uPx;uniform float uHasSh,uSteps,uMist,uT,uTan;
vec3 at(vec2 u){vec4 q=uInv*vec4(u*2.-1.,texture2D(tDep,u).r*2.-1.,1.);return q.xyz/q.w-uCam;}
void main(){float z=texture2D(tDep,v).r,j=jit();vec3 r=at(v);float L=length(r);vec3 d=r/L;
float ao=1.;if(z<1.&&L<90.){vec2 e=uPx*1.5;vec3 X=at(v+vec2(e.x,0.))-r,X2=r-at(v-vec2(e.x,0.)),Y=at(v+vec2(0.,e.y))-r,Y2=r-at(v-vec2(0.,e.y));if(dot(X2,X2)<dot(X,X))X=X2;if(dot(Y2,Y2)<dot(Y,Y))Y=Y2;vec3 N=normalize(cross(X,Y));
 float R=min(.9,.12+L*.16),s=min(R/(L*uTan)*.5,.16),o=0.;for(int i=0;i<AOT;i++){float f=(float(i)+j)/float(AOT),a=f*14.+j*6.2831;vec3 k=at(v+vec2(cos(a)*uPx.x/uPx.y,sin(a))*s*mix(.12,1.,f))-r;float l=dot(k,k);o+=max(dot(k,N)-.02*L*.3,0.)/(l+.015*R)*clamp(1.-l/(R*R),0.,1.)*sqrt(l+.0001);}ao=clamp(1.-o*2.3/float(AOT),.22,1.);ao=mix(ao,1.,smoothstep(50.,90.,L));}
L=min(L,95.);float c=dot(d,uSun),g=.6,ph=(1.-g*g)/pow(1.+g*g-2.*g*c,1.5)*.0796*.6+.03;vec3 amb=(skyAt(vec3(d.x,.22,d.z))+skyAt(vec3(-d.x,.5,-d.z))+skyAt(vec3(0.,1.,0.)))*.3;
vec3 sum=vec3(0.);float tr=1.,prev=0.;for(int i=0;i<24;i++){if(float(i)>=uSteps)break;float t=(float(i)+j)/uSteps;t=L*t*mix(t,1.,.45);float dt=t-prev;prev=t;vec3 p=uCam+d*t;
float h=max(p.y,-.5),m=exp(-h*.17)+.1*exp(-h*.03);float n=texture(tN,p*vec3(.012,.03,.012)+vec3(uT*.006,0.,uT*.004)).r;float s=uMist*m*(.15+2.2*n*n);
float lit=1.;if(uHasSh>.5){vec4 e=uShM*vec4(p,1.);vec3 k=e.xyz/e.w;float b=smoothstep(.5,.42,max(abs(k.x-.5),abs(k.y-.5)));if(b>0.&&k.z<1.)lit=mix(.75,step(k.z-.002,unpackRGBAToDepth(texture2D(tSh,k.xy))),b);else lit=.75;}
float a=exp(-s*dt);sum+=tr*(1.-a)*(uSC*ph*lit*1.5+amb);tr*=a;}gl_FragColor=vec4(sum,tr*ao);}`);fogM.defines={AOT:8};
// put the half-size fog back over the full-size picture without bleeding across edges, and let far land dissolve into the sky behind it.
// The distance is kept in alpha: the water uses this picture for next frame's reflections.
const mixM=pass(DEP+SKYF+`varying vec2 v;uniform sampler2D tCol,tFog;uniform mat4 uInv;uniform vec3 uCam;uniform vec2 uPx;uniform float uHaze,uCap;void main(){vec3 c=min(texture2D(tCol,v).rgb,vec3(60.));float d0=texture2D(tDep,v).r,z=lin(d0);
if(d0<1.){vec4 q=uInv*vec4(v*2.-1.,d0*2.-1.,1.);vec3 r=q.xyz/q.w-uCam;float D=length(r),k=D*uHaze;c=mix(c,skyAt(vec3(r.x,max(r.y,0.)+D*.05,r.z)),(1.-exp(-k*k))*uCap);}
vec4 f=vec4(0.);float w=0.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 u=v+vec2(x,y)*uPx*2.;float k=1./(.02+abs(lin(texture2D(tDep,u).r)-z)/z);f+=texture2D(tFog,u)*k;w+=k;}f/=w;gl_FragColor=vec4(c*f.a+f.rgb,z);}`);
// bloom: keep only light far brighter than the sky, then spread it over ever smaller copies
const downM=pass(`uniform sampler2D tCol;uniform vec2 uB;uniform float uFirst;varying vec2 v;vec4 g(vec2 o){vec3 c=min(texture2D(tCol,v+o*uB).rgb,vec3(20.));float k=1.;if(uFirst>.5){float l=max(c.r,max(c.g,c.b));c*=max(0.,l-1.5)/max(l,.001);k=1./(1.+max(c.r,max(c.g,c.b))*.6);}return vec4(c*k,k);}
void main(){vec4 a=g(vec2(0.))*4.+(g(vec2(1.,1.))+g(vec2(-1.,1.))+g(vec2(1.,-1.))+g(vec2(-1.,-1.)))*2.+g(vec2(2.,0.))+g(vec2(-2.,0.))+g(vec2(0.,2.))+g(vec2(0.,-2.));gl_FragColor=vec4(a.rgb/a.a,1.);}`);
const upM=pass(`uniform sampler2D tCol,tFog;uniform vec2 uB;varying vec2 v;void main(){vec3 c=texture2D(tFog,v).rgb*4.;for(int i=-1;i<2;i++)for(int j=-1;j<2;j++)if(i!=0||j!=0)c+=texture2D(tFog,v+vec2(i,j)*uB).rgb*(i==0||j==0?2.:1.);gl_FragColor=vec4(texture2D(tCol,v).rgb*.55+c/16.*.8,1.);}`);
// filmic curve (after T. Lottes), the one Valley flight uses: contrast in the middle and a long, soft shoulder
const CURVE=(()=>{const a=1.42,d=.96,M=60,mi=.2,mo=.2,x=mi**a,y=mi**(a*d),X=M**a,Y=M**(a*d);return{a,d,b:(-x+X*mo)/((Y-y)*mo),c:(Y*x-X*y*mo)/((Y-y)*mo)}})();
// motion blur: where was this point on the last frame? smear along that path. Hands and your mount stay sharp. Then lens, film curve, colour and grain.
const endM=pass(DEP+JIT+`varying vec2 v;uniform sampler2D tCol,tBl;uniform mat4 uInv,uPrev;uniform vec3 uG,uS,uHi;uniform vec2 uSC2,uPx;uniform float uBlur,uNearZ,uNight,uDusk,uTaps,uEx,uSeed,uAsp;
float curve(float x){float z=pow(max(x,0.),${CURVE.a});return z/(pow(z,${CURVE.d})*${CURVE.b.toFixed(6)}+${CURVE.c.toFixed(6)});}
float rnd(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
void main(){float z=texture2D(tDep,v).r;vec3 c=texture2D(tCol,v).rgb;vec2 q0=v-.5;float e=dot(q0*vec2(uAsp,1.),q0*vec2(uAsp,1.))/(uAsp*uAsp*.25+.25);bool sharp=true;
if(uBlur>0.&&lin(z)>uNearZ){vec4 q=uInv*vec4(v*2.-1.,z*2.-1.,1.);q=uPrev*vec4(q.xyz/q.w,1.);vec2 m=(v-(q.xy/q.w*.5+.5))*uBlur;float l=length(m);m*=min(1.,.035/max(l,1e-5));
if(l>uPx.x*.6){sharp=false;float w=1.,j=jit();for(int i=0;i<12;i++){if(float(i)>=uTaps)break;vec2 u=v+m*((float(i)+j)/uTaps-.5);float k=step(uNearZ,lin(texture2D(tDep,u).r));c+=texture2D(tCol,u).rgb*k;w+=k;}c/=w;}}
if(sharp){vec2 f=q0*e*.0035;c.r=texture2D(tCol,v+f).r;c.b=texture2D(tCol,v-f).b;vec3 a=texture2D(tCol,v+vec2(uPx.x,0.)).rgb,b=texture2D(tCol,v-vec2(uPx.x,0.)).rgb,g=texture2D(tCol,v+vec2(0.,uPx.y)).rgb,h=texture2D(tCol,v-vec2(0.,uPx.y)).rgb;c=clamp(c+(c-(a+b+g+h)*.25)*.45,min(c,min(min(a,b),min(g,h))),max(c,max(max(a,b),max(g,h))));}
c=(c+texture2D(tBl,v).rgb*.16)*uEx*mix(1.,.74,smoothstep(.15,1.15,e))*uG;
float L=dot(c,vec3(.2126,.7152,.0722)),t=curve(L);vec3 a=c*(t/max(L,1e-4)),b=vec3(curve(c.r),curve(c.g),curve(c.b));a=mix(a,vec3(t),smoothstep(.75,1.,max(a.r,max(a.g,a.b)))*.35);c=mix(a,b,.6);
c*=mix(mix(vec3(.82,.96,1.24),vec3(.7,.92,1.45),uNight),vec3(1.),smoothstep(.0,.26,t));c*=mix(vec3(1.),vec3(1.035,1.,.955),smoothstep(.25,.85,t));c=mix(vec3(dot(c,vec3(.2126,.7152,.0722))),c,uSC2.x*(1.-uNight*.25));
c=min(max(c,0.),vec3(1.));c=c/(1.+.035*c*c*c*c);c=mix(1.055*pow(c,vec3(1./2.4))-.055,c*12.92,step(c,vec3(.0031308)));
float g=rnd(gl_FragCoord.xy+uSeed*vec2(17.13,9.71))+rnd(gl_FragCoord.xy*1.01+uSeed*vec2(5.3,23.9)+91.)-1.;c+=g*.014*(1.-.65*dot(c,vec3(.333)))+(rnd(gl_FragCoord.yx+uSeed)-.5)/255.;gl_FragColor=vec4(clamp(c,0.,1.),1.);}`);
let rtS=null,rtF=null,rtM=null,rtB=[];const lastVP=new THREE.Matrix4(),nowVP=new THREE.Matrix4(),lastCam=new V3(),bufSize=new THREE.Vector2();let lastOK=false;
function freeTargets(){for(const r of[rtS,rtF,rtM,...rtB.flat()])if(r){r.depthTexture?.dispose();r.dispose()}rtS=rtF=rtM=null;rtB=[];if(AIR){const u=waterMesh.material.uniforms;u.uHasP.value=u.uMir.value=0}}
function targets(){renderer.getDrawingBufferSize(bufSize);const k=Math.min(GFX.scale,Math.sqrt((GFX.tier>1?2.3e6:1.5e6)/(bufSize.x*bufSize.y))),w=Math.max(2,Math.round(bufSize.x*k)),h=Math.max(2,Math.round(bufSize.y*k));if(rtS&&rtS.width==w&&rtS.height==h)return;freeTargets();const o={type:THREE.HalfFloatType,generateMipmaps:false};
 rtS=new THREE.WebGLRenderTarget(w,h,{...o,samples:GFX.tier>1?4:2,depthTexture:new THREE.DepthTexture(w,h,THREE.UnsignedIntType)});rtM=new THREE.WebGLRenderTarget(w,h,{...o,depthBuffer:false});rtF=new THREE.WebGLRenderTarget(Math.ceil(w/2),Math.ceil(h/2),{...o,depthBuffer:false,minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter});
 for(let i=2;i<7;i++){const a=Math.max(2,Math.ceil(w/2**i)),b=Math.max(2,Math.ceil(h/2**i));rtB.push([0,1].map(()=>new THREE.WebGLRenderTarget(a,b,{...o,depthBuffer:false})))}
 P0.tDep.value=rtS.depthTexture;P0.uPx.value.set(1/w,1/h)}
const draw=(m,t)=>{quad.material=m;renderer.setRenderTarget(t);renderer.render(quad,quadCam)};
function applyTier(){const t=GFX.tier;GFX.scale=LADDER[GFX.rung][1];const pr=fullRatio*(t?1:GFX.scale);if(pr!=pixelRatio){pixelRatio=pr;renderer.setPixelRatio(pr);resize()}const sm=t>1?2048:1024;if(sun.shadow.mapSize.x!=sm){sun.shadow.mapSize.set(sm,sm);sun.shadow.map?.dispose();sun.shadow.map=null}shaftMat.visible=!t;scene.fog.density=t?0:B.den;U.uDen.value=scene.fog.density;P0.uHaze.value=B.den*.45;if(AIR)waterMesh.material.uniforms.uSS.value=t>1?16:9;const ao=t>1?8:5;if(fogM.defines.AOT!=ao){fogM.defines.AOT=ao;fogM.needsUpdate=true}for(const l of GROW)l.g.instanceCount=t>1?l.n:t?l.n*.4|0:l.n*.15|0;P0.uSteps.value=t>1?12:8;P0.uTaps.value=t>1?10:6;lastOK=false;freeTargets();if(!t){renderer.setRenderTarget(null);for(const p of PUSH)p.y=-99}}
// dinosaurs behind you, and shadows of far ones, are not worth drawing
const lookV=new V3();let lodT=9;
function cullDinos(){camera.getWorldDirection(lookV);const cp=camera.position;let made=false;const dq=[0,20,34][GFX.tier];for(const d of dinos){if(HP&&(d.bodyHi||!made)){const q=d.distTo(cp.x,cp.z)-(d.body.geometry===d.bodyHi?3:0);if(d.detail(q<dq))made=true}if(d===ride)continue;const x=d.pos.x-cp.x,z=d.pos.z-cp.z,q=Math.hypot(x,z),R=d.len*1.2+4;if(x*lookV.x+z*lookV.z<-R&&q>24+R)d.root.visible=false;
 const s=q<46+R;if(d.casts!==s){d.casts=s;d.root.traverse(o=>{if(o.isMesh){o.userData.cs??=o.castShadow;o.castShadow=s&&o.userData.cs}})}}}
// ---------- keep the frame rate steady ----------
// Watches real frame times. When they run over 60 fps' budget it moves one rung down LADDER; if even the last rung does not help (a screen
// locked to 30 fps, a busy processor) it goes back, because the picture was not the problem. After a long calm spell it tries one rung up.
// The graphics card's own stopwatch, where the browser has one: step up only if the card is idle for a good part of each frame.
const GPU=(()=>{const gl=renderer.getContext(),x=GFX.want=='auto'&&gl.getExtension('EXT_disjoint_timer_query_webgl2');let q=null,open=false,n=0,ms=-1,at=-1;return{
 begin(){if(!x||q||++n%20)return;q=gl.createQuery();gl.beginQuery(x.TIME_ELAPSED_EXT,q);open=true},end(){if(open){gl.endQuery(x.TIME_ELAPSED_EXT);open=false}else if(q&&gl.getQueryParameter(q,gl.QUERY_RESULT_AVAILABLE)){if(!gl.getParameter(x.GPU_DISJOINT_EXT)){const v=gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6;ms=at==GFX.rung?ms*.5+v*.5:v;at=GFX.rung}gl.deleteQuery(q);q=null}},
 spare:()=>!x||ms<0||at==GFX.rung&&ms<9.5}})();
const GOV={a:[],wait:2,calm:0,tries:0,base:0,from:-1,off:false,fresh(){this.a.length=0;this.wait=2;this.calm=0;this.tries=0;this.from=-1;this.off=false}};
const rungOK=r=>r>=0&&r<LADDER.length&&(GFX.want=='auto'?PBR||LADDER[r][0]==0:LADDER[r][0]==GFX.tier);
function setRung(r){GFX.rung=r;GFX.tier=LADDER[r][0];applyTier();GOV.a.length=0;GOV.wait=.5;GOV.calm=0;if(GFX.want=='auto')try{localStorage.setItem('walkdino.rung2',r)}catch(e){}}
function govern(raw){const G=GOV;if(raw>.25||document.hidden){G.a.length=0;G.wait=Math.max(G.wait,.6);return}if((G.wait-=raw)>0||G.off)return;G.a.push(raw);if(G.a.length<24)return;
 const s=G.a.sort((x,y)=>x-y),t=s.slice(3,21).reduce((x,y)=>x+y)/18;G.a=[]; // ignore the odd hiccup
 if(t>.0185){G.calm=0;
  if(G.from<0){G.from=GFX.rung;G.base=t}
  else if(!rungOK(GFX.rung+1)&&t>G.base*.93){const r=G.from;G.off=true;setRung(r);return}
  if(G.up){G.up=false;G.tries=9}
  if(rungOK(GFX.rung+1))setRung(GFX.rung+(t>.03&&rungOK(GFX.rung+2)?2:1));
 }else{G.from=-1;G.up=false;G.calm+=t*24;if(G.calm>12&&G.tries<4&&GPU.spare()&&rungOK(GFX.rung-1)){G.tries++;setRung(GFX.rung-1);G.up=true}}}
// ---------- the mirror in the water ----------
// The scene is drawn a second time as seen from under the surface, at half size, without grass and new shadows, and only while water is in view.
const WET=[];if(AIR)for(let x=-184;x<190;x+=9)for(let z=-184;z<190;z+=9)if(height(x,z)<-.05)WET.push(new V3(x,0,z));
let rtR=null;const mcam=new THREE.PerspectiveCamera(),frus=new THREE.Frustum(),eC=new THREE.Vector4(),eq=new THREE.Vector4(),eP=new THREE.Plane(),UPV=new V3(0,1,0),wetS=new THREE.Sphere(new V3(),7);
function mirror(){const u=waterMesh.material.uniforms,mode=GFX.tier>1?LADDER[GFX.rung][2]:0;camera.updateMatrixWorld();nowVP.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);frus.setFromProjectionMatrix(nowVP);const p=camera.position;wetInView=WET.some(q=>{wetS.center.copy(q);return (q.x-p.x)**2+(q.z-p.z)**2<22500&&frus.intersectsSphere(wetS)});
 if(!mode||!wetInView||p.y<.05){u.uMir.value=0;return}const k=mode>1?.5:.36,w=Math.ceil(rtS.width*k),h=Math.ceil(rtS.height*k);
 if(!rtR||rtR.width!=w||rtR.height!=h){rtR?.dispose();rtR=new THREE.WebGLRenderTarget(w,h,{type:THREE.HalfFloatType});u.uMir.value=0}
 if(mode==1&&u.uMir.value&&!shOdd)return;
 camera.getWorldDirection(lookV);mcam.position.set(p.x,-p.y,p.z);mcam.up.set(0,1,0).applyQuaternion(camera.quaternion);mcam.up.y*=-1;mcam.lookAt(p.x+lookV.x,-p.y-lookV.y,p.z+lookV.z);mcam.updateMatrixWorld();const e=mcam.projectionMatrix.copy(camera.projectionMatrix).elements;u.uMM.value.multiplyMatrices(mcam.projectionMatrix,mcam.matrixWorldInverse);
 // cut away everything below the surface
 eP.set(UPV,.06).applyMatrix4(mcam.matrixWorldInverse);eC.set(eP.normal.x,eP.normal.y,eP.normal.z,eP.constant);eq.set((Math.sign(eC.x)+e[8])/e[0],(Math.sign(eC.y)+e[9])/e[5],-1,(1+e[10])/e[14]);eC.multiplyScalar(2/eC.dot(eq));e[2]=eC.x;e[6]=eC.y;e[10]=eC.z+1;e[14]=eC.w;mcam.projectionMatrixInverse.copy(mcam.projectionMatrix).invert();
 const hid=[waterMesh,camera];for(const l of GROW)for(const q of l.cells)if(q.visible)hid.push(q);const was=hid.map(o=>o.visible);for(const o of hid)o.visible=false;const au=renderer.shadowMap.autoUpdate;renderer.shadowMap.autoUpdate=!sun.shadow.map;
 renderer.setRenderTarget(rtR);renderer.render(scene,mcam);renderer.shadowMap.autoUpdate=au;hid.forEach((o,i)=>o.visible=was[i]);u.tMir.value=rtR.texture;u.uMir.value=1}
let shOdd=0;
function renderFrame(dt){
 cullDinos();if(HP&&!(lodT=(lodT+1)%10))updateLods(camera.position.x,camera.position.z,[0,.62,1][GFX.tier]);AIR?.step();updateEnv();updateGrow();if(!GFX.tier){if(AIR)scene.fog.color.setRGB(.2,.3,.44).multiplyScalar(.12+AIR.S.uDay.value*1.05).lerp(AIR.S.uSC.value,.05);renderer.shadowMap.autoUpdate=true;return renderer.render(scene,camera)}
 GPU.begin();targets();shOdd^=1;renderer.shadowMap.autoUpdate=!sun.shadow.map||!shOdd;if(AIR)mirror();renderer.setRenderTarget(rtS);renderer.render(scene,camera);
 const inv=P0.uInv.value;nowVP.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);inv.copy(nowVP).invert();P0.uCam.value.setFromMatrixPosition(camera.matrixWorld);
 const sh=sun.shadow.map;P0.uHasSh.value=sh?1:0;P0.tSh.value=sh?sh.texture:null;P0.uShM.value.copy(sun.shadow.matrix);
 const a=dayPhase*Math.PI*2,el=Math.sin(a)*.72+.26,dusk=Math.exp(-((el/.24)**2));P0.uDusk.value=dusk;P0.uMist.value=.0045*GRADE.fog*(1+dusk*.9+nightAmt*.3);
 const jump=!lastOK||lastCam.distanceToSquared(P0.uCam.value)>9;P0.uPrev.value.copy(jump?nowVP:lastVP);P0.uBlur.value=GFX.blur&&!jump&&dt>0?Math.min(.55,.55*.0167/dt+.12):0;P0.uNearZ.value=ride?3+ride.r*1.6:1.4;lastVP.copy(nowVP);lastCam.copy(P0.uCam.value);lastOK=true;
 draw(fogM,rtF);P0.tCol.value=rtS.texture;P0.tFog.value=rtF.texture;draw(mixM,rtM);P0.tCol.value=rtM.texture;P0.uTan.value=Math.tan(camera.fov*Math.PI/360);
 if(AIR){const u=waterMesh.material.uniforms;u.tPrev.value=rtM.texture;u.uPVP.value.copy(nowVP);u.uHasP.value=1}
 let src=rtM;rtB.forEach(([d],i)=>{P0.tCol.value=src.texture;P0.uFirst.value=i?0:1;const k=i?1:2;P0.uB.value.set(k/src.width,k/src.height);draw(downM,d);src=d});
 let up=rtB[4][0];for(let i=3;i>=0;i--){P0.tCol.value=rtB[i][0].texture;P0.tFog.value=up.texture;P0.uB.value.set(1/up.width,1/up.height);draw(upM,rtB[i][1]);up=rtB[i][1]}
 P0.tBl.value=up.texture;P0.tCol.value=rtM.texture;P0.uSeed.value=(P0.uSeed.value+1)%97;P0.uAsp.value=camera.aspect;P0.uEx.value=3.1+nightAmt*3.2+dusk*.6;draw(endM,null);GPU.end()}
if(GFX.want!='auto')GFX.rung=LADDER.findIndex(l=>l[0]==GFX.tier);
{const q=$('gq'),b=$('gblur');q.value=GFX.want;b.checked=GFX.blur;b.onchange=()=>{GFX.blur=b.checked;try{localStorage.setItem('walkdino.blur',b.checked?1:0)}catch(e){}};
 q.onchange=()=>{const v=q.value;try{localStorage.setItem('walkdino.gfx',v);localStorage.removeItem('walkdino.rung2')}catch(e){}GFX.want=v;if(v=='auto'||PBR!=(+v>0)){save();location.reload();return}GFX.tier=+v;GFX.rung=LADDER.findIndex(l=>l[0]==+v);GOV.fresh();applyTier()}}
applyTier();

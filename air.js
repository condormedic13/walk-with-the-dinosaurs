// Sky, clouds and water in the same style as Valley flight: sunlight scattered through real air, clouds lit from inside, mirrored water.
// Everything here is spread out so that each frame costs the same: the sky is a small picture, and the clouds are redrawn a tile at a time.
const AIR=(()=>{if(!PBR)return null;
 const look={amazon:[1.5,.5,[1,1.02,.98]],desert:[2.2,.3,[1.05,1,.92]],snow:[.9,.56,[.98,1,1.03]],redwood:[1.6,.46,[1.02,1,.96]],plains:[1,.5,[1,1,1]],volcano:[4.5,.6,[1.08,.97,.9]]}[MAP]; // haze, cloud cover, tint
 const FULL=new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3)),cam=new THREE.Camera();
 const pass=(uniforms,fragmentShader)=>{const c=new THREE.Scene(),q=new THREE.Mesh(FULL,new THREE.ShaderMaterial({uniforms,vertexShader:'varying vec2 v;void main(){v=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader,depthTest:false,depthWrite:false,toneMapped:false}));q.frustumCulled=false;c.add(q);return{u:uniforms,c,to(rt,layer){const o=renderer.getRenderTarget();renderer.setRenderTarget(rt,layer);renderer.render(c,cam);renderer.setRenderTarget(o)}}};
 const ray=[5.8e-6,13.5e-6,33.1e-6],oz=[.65e-6,1.881e-6,.085e-6],mie=4.5e-6*look[0],E=3.7,vec=a=>`vec3(${a.map(x=>x.toExponential(4)).join(',')})`;
 // colour of sunlight after crossing the air at this height of the sun
 const through=(y,out)=>{let a=0,m=0,o=0;const R=6371e3,n=60,c=Math.sqrt(1-y*y);let t0=0;for(let i=0;i<n;i++){const f=(i+1)/n,t1=9e5*f*f,L=t1-t0,t=(t0+t1)/2,h=Math.hypot(R+t*y,t*c)-R;t0=t1;a+=Math.exp(-h/8000)*L;m+=Math.exp(-h/1200)*L;o+=Math.max(0,1-Math.abs(h-25000)/15000)*L}const q=ray.map((b,i)=>Math.exp(-b*a-mie*1.1*m-oz[i]*o));return out.setRGB(q[0],q[1],q[2])};
 const sky=new THREE.WebGLRenderTarget(192,96,{type:THREE.HalfFloatType,wrapS:THREE.RepeatWrapping,depthBuffer:false});
 const S={tSky:{value:sky.texture},tN:{value:null},tCA:{value:null},tCB:{value:null},uCF:{value:0},uDay:{value:1},uSC:{value:C(0)}};
 const SKYFN=`uniform sampler2D tSky;vec3 skyAt(vec3 d){d.y=max(d.y,0.);d=normalize(d);return texture2D(tSky,vec2(atan(d.x,-d.z)/6.2831853+.5,sqrt(asin(min(d.y,1.))/1.5707963))).rgb;}
`,CLOUDS=`uniform sampler2D tCA,tCB;uniform float uCF;vec4 cloudAt(vec3 d){d.y=max(d.y,0.);d=normalize(d);vec2 u=d.xz/(1.+d.y)*.49+.5;return mix(texture2D(tCA,u),texture2D(tCB,u),uCF);}
vec4 cloudSoft(vec3 d){d.y=max(d.y,0.);d=normalize(d);vec2 u=d.xz/(1.+d.y)*.49+.5,e=vec2(1.3,.55)/1024.,f=vec2(-e.y,e.x);return mix(texture2D(tCA,u+e)+texture2D(tCA,u-e)+texture2D(tCA,u+f)+texture2D(tCA,u-f),texture2D(tCB,u+e)+texture2D(tCB,u-e)+texture2D(tCB,u+f)+texture2D(tCB,u-f),uCF)*.25;}
`;
 const skyP=pass({...U,uDay:S.uDay,uTint:{value:C(0).setRGB(...look[2])}},`uniform vec3 uSun,uTop,uHor,uGlow,uTint;uniform float uDay;varying vec2 v;const float R0=6371e3,RT=6451e3;const vec3 BR=${vec(ray)},BO=${vec(oz)};const float BM=${mie.toExponential(3)};
  float top(vec3 p,vec3 d){float b=dot(p,d);return-b+sqrt(max(0.,b*b-dot(p,p)+RT*RT));}
  vec3 dens(float h){return vec3(exp(-h/8000.),exp(-h/1200.),max(0.,1.-abs(h-25000.)/15000.));}vec3 ext(vec3 o){return exp(-(BR*o.x+vec3(BM*1.1*o.y)+BO*o.z));}
  void main(){float az=(v.x-.5)*6.2831853,el=v.y*v.y*1.5707963;vec3 d=vec3(sin(az)*cos(el),sin(el),-cos(az)*cos(el)),p=vec3(0.,R0+300.,0.),od=vec3(0.),r=vec3(0.),m=vec3(0.),ms=vec3(0.);
   float L=top(p,d),t0=0.;for(int i=0;i<20;i++){float f=float(i+1)/20.,t1=L*f*f,dt=t1-t0;vec3 q=p+d*(t0+t1)*.5;t0=t1;vec3 k=dens(max(0.,length(q)-R0))*dt;od+=k*.5;
    vec3 o=vec3(0.);float l=top(q,uSun),a0=0.;for(int j=0;j<7;j++){float g=float(j+1)/7.,a1=l*g*g;o+=dens(max(0.,length(q+uSun*(a0+a1)*.5)-R0))*(a1-a0);a0=a1;}
    vec3 T=ext(od+o);r+=T*k.x;m+=T*k.y;ms+=ext(od)*ext(o*.6)*(BR*k.x+BM*k.y);od+=k*.5;}
   float c=dot(d,uSun),g=.78,pr=.0596831*(1.+c*c),pm=.1193662*(1.-g*g)*(1.+c*c)/((2.+g*g)*pow(1.+g*g-2.*g*c,1.5));
   vec3 day=${E.toFixed(2)}*(r*BR*pr+m*BM*pm+ms*.03)*uTint,old=(mix(uHor,uTop,pow(max(d.y,0.),.5))+uGlow*pow(max(c,0.),6.)*.3)*.32;gl_FragColor=vec4(mix(old,day,uDay),1.);}`);
 // one tiling block of 3D noise. r: billowy lumps joined by wisps, gba: finer and finer cells that eat into the edges
 const NOI=64,noise3=new THREE.WebGL3DRenderTarget(NOI,NOI,NOI);{noise3.depthBuffer=false;const t=noise3.texture;t.format=THREE.RGBAFormat;t.type=THREE.UnsignedByteType;t.minFilter=t.magFilter=THREE.LinearFilter;t.wrapS=t.wrapT=t.wrapR=THREE.RepeatWrapping;S.tN.value=t;
  const g=pass({z:{value:0}},`uniform float z;varying vec2 v;
   vec3 h3(vec3 c,float n){uvec3 q=uvec3(ivec3(mod(c,n)))*uvec3(1664525u,22695477u,1103515245u)+uvec3(1013904223u,uint(n)*7919u,12345u);q.x+=q.y*q.z;q.y+=q.z*q.x;q.z+=q.x*q.y;q^=q>>16u;q.x+=q.y*q.z;q.y+=q.z*q.x;q.z+=q.x*q.y;return vec3(q&65535u)/65535.;}
   float worley(vec3 p,float n){p*=n;vec3 c=floor(p),f=p-c;float m=1.;for(int i=-1;i<2;i++)for(int j=-1;j<2;j++)for(int k=-1;k<2;k++){vec3 o=vec3(i,j,k),d=o+h3(c+o,n)-f;m=min(m,dot(d,d));}return 1.-sqrt(m);}
   float gr(vec3 c,vec3 f,vec3 o,float n){return dot(normalize(h3(c+o,n)*2.-1.+1e-4),f-o);}
   float perlin(vec3 p,float n){p*=n;vec3 c=floor(p),f=p-c,u=f*f*f*(f*(f*6.-15.)+10.);vec2 e=vec2(0.,1.);return mix(mix(mix(gr(c,f,e.xxx,n),gr(c,f,e.yxx,n),u.x),mix(gr(c,f,e.xyx,n),gr(c,f,e.yyx,n),u.x),u.y),mix(mix(gr(c,f,e.xxy,n),gr(c,f,e.yxy,n),u.x),mix(gr(c,f,e.xyy,n),gr(c,f,e.yyy,n),u.x),u.y),u.z);}
   void main(){vec3 p=vec3(v,z);float pe=0.,a=.6;for(float n=4.;n<17.;n*=2.){pe+=a*perlin(p,n);a*=.5;}pe=clamp(.5+pe*.8,0.,1.);float w=worley(p,4.)*.65+worley(p,8.)*.35;gl_FragColor=vec4(clamp((pe-(w-1.))/(2.-w),0.,1.)*.45+w*.55,worley(p,5.),worley(p,10.),worley(p,18.));}`);
  for(let i=0;i<NOI;i++){g.u.z.value=(i+.5)/NOI;g.to(noise3,i)}}
 // clouds: the whole dome of the sky as one picture, filled in tile by tile. Two finished pictures are faded into each other while the next is drawn.
 const CS=1024,GRID=8,rts=[0,1,2].map(()=>new THREE.WebGLRenderTarget(CS,CS,{type:THREE.HalfFloatType,depthBuffer:false})),tiles=[];
 for(let i=0;i<GRID*GRID;i++){const x=i%GRID,y=i/GRID|0,c=GRID/2,dx=Math.max(x-c,0,c-x-1),dy=Math.max(y-c,0,c-y-1);if(Math.hypot(dx,dy)<c)tiles.push([x,y])}
 const puff=pass({...S,uSun:U.uSun,uNow:{value:0},uCov:{value:look[1]}},`precision highp sampler3D;uniform sampler3D tN;uniform vec3 uSun,uSC;uniform float uNow,uCov;varying vec2 v;${SKYFN}
  const float LO=700.,HI=1900.;
  float den(vec3 p,bool fine){float h=(p.y-LO)/(HI-LO);if(h<0.||h>1.)return 0.;p.xz+=uNow*vec2(9.,5.);float cov=texture(tN,vec3(p.xz/9500.,.31)).r,b=texture(tN,p/vec3(2300.,1700.,2300.)).r,k=smoothstep(0.,.1,h)*smoothstep(1.,.25,h);
   float d=b*.8+cov*.8-1.13+uCov*.5-(1.-k)*.4;if(d<=0.)return 0.;if(fine){vec3 w=texture(tN,p/620.).gba;d-=(1.-dot(w,vec3(.55,.3,.15)))*.24*(1.-min(d*2.,.8));}return clamp(d*4.5,0.,1.);}
  float hg(float c,float g){return .0795775*(1.-g*g)/pow(1.+g*g-2.*g*c,1.5);}
  void main(){vec2 q=(v-.5)/.49;float r2=dot(q,q);if(r2>1.06){gl_FragColor=vec4(0.,0.,0.,1.);return;}r2=min(r2,.9999);vec3 d=vec3(2.*q.x,1.-r2,2.*q.y)/(1.+r2);float dy=sqrt(d.y*d.y+.006);
   float c=dot(d,uSun),n=fract(52.9829189*fract(dot(gl_FragCoord.xy+uNow*5.588,vec2(.06711056,.00583715))))*.7,T=1.,a=LO/dy,b=HI/dy;b=min(b,a+3800.);float h=(b-a)/32.,hz=exp(-a*1.15e-4)*smoothstep(0.,.05,d.y);vec3 S=vec3(0.);
   float ph=hg(c,.8)*.34+hg(c,.15)*.6+.03;vec3 top=skyAt(vec3(0.,1.,.2))*.8+skyAt(vec3(d.x,.45,d.z))*.35,low=skyAt(vec3(-d.x,.4,-d.z))*.5;
   for(int i=0;i<32;i++){float t=a+h*(float(i)+n);vec3 p=vec3(d.x*t,dy*t,d.z*t);float r=den(p,true);if(r<=.003)continue;float od=0.,st=45.;vec3 l=p;for(int m=0;m<4;m++){l+=uSun*st;od+=den(l,false)*st;st*=1.9;}
    float e=exp(-r*.013*h),up=clamp((p.y-LO)/(HI-LO),0.,1.);S+=T*(1.-e)*(uSC*ph*3.*(exp(-od*.013)*.78+exp(-od*.004)*.2+.02)+mix(low,top,up));T*=e;if(T<.02)break;}
   float g=1.-T;gl_FragColor=vec4(S*hz+skyAt(d)*g*(1.-hz),T);}`);
 const box=new THREE.Vector4();let ci=0,ti=0,now=0,phase=-9;
 const tile=(rt,[x,y])=>{const s=CS/GRID;rt.scissorTest=true;rt.scissor.set(x*s,y*s,s,s);puff.to(rt);rt.scissorTest=false};
 const swap=()=>{S.tCA.value=rts[(ci+2)%3].texture;S.tCB.value=rts[ci].texture;S.uCF.value=0;ci=(ci+1)%3;ti=0;now+=tiles.length/60;puff.u.uNow.value=now};
 // at the start draw one whole picture, so the sky is complete on the first frame
 const fill=()=>{puff.to(rts[0]);S.tCA.value=S.tCB.value=rts[0].texture;ci=1;now=1;puff.u.uNow.value=now};
 const mat=(disc)=>new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:{...U,...S,uGnd:{value:C(B.ground.grass).lerp(C(B.ground.litter),.5)}},vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:NOISE+SKYFN+CLOUDS+`varying vec3 d;uniform vec3 uSun,uSC,uGnd;uniform float uNight,uDay;void main(){vec3 v=normalize(d),c=skyAt(v);vec4 k=cloudSoft(v);
  ${disc?`float a=acos(clamp(dot(v,uSun),-1.,1.)),y=max(v.y,0.);c+=uSC*(6.*smoothstep(.0125,.0105,a)*(1.-uNight)+smoothstep(.022,.019,a)*uNight*3.+.1*exp(-a*26.));
  vec2 q=floor(v.xz/(y+.3)*170.);c+=step(.9975,h2(q))*uNight*smoothstep(.1,.4,y)*.5*(.4+h2(q+3.));`:''}
  c=c*k.a+k.rgb;${disc?'':'c=mix(uGnd*(uSC*max(uSun.y,0.)*.22+skyAt(vec3(0.,1.,0.))*.5),c,smoothstep(-.1,.05,v.y));'}gl_FragColor=vec4(c,1.);${disc?TAIL:''}}`});
 let first=true;
 return{S,SKYFN,CLOUDS,mat,through,pass,
  // called every frame
  step(){if(Math.abs(dayPhase-phase)>.0022){phase=dayPhase;skyP.to(sky)}if(first){first=false;fill()}if(!GFX.tier)return;const wt=U.uT.value;if(wetInView)for(const q of this.waves){q.w.forEach((x,i)=>{x.w=(q.om[i][0]*wt+q.om[i][1])%6.283185307});q.p.to(q.rt)}for(let k=GFX.tier>1?1:(stepN=!stepN)?1:0;k>0;k--){tile(rts[ci],tiles[ti++]);S.uCF.value=ti/tiles.length;if(ti==tiles.length)swap()}}}})();
let stepN=false,wetInView=true;
if(AIR){sky.material=AIR.mat(true);

 // ---------- Water: 72 waves summed on the graphics card ----------
 // Every wave has its own length, direction and height, and moves at the true speed for its length in water this deep
 // (w^2 = (g k + surface tension) tanh(k depth)). 36 long and 36 short ones are drawn into two repeating tiles
 // (r height, gb slope, a crest sharpness), so each pixel of water needs only two lookups.
 const hr=(i,k)=>{const x=Math.sin(i*127.1+k*311.7)*43758.5453;return x-Math.floor(x)};
 const waves=[[37,2.1,15,11,.016],[7.7,.26,1.9,23,.022]].map(([L,lo,hi,sd,steep])=>{const n=36,w=[],om=[],seen=new Set();
  for(let i=0,t=0;i<n&&t<6000;t++){const len=lo*Math.pow(hi/lo,(i+hr(t,sd))/n),a=.9+(hr(t,sd+1)+hr(t,sd+2)-1)*2.1+(hr(t,sd+3)<.14?Math.PI:0),x=Math.round(Math.cos(a)*L/len),z=Math.round(Math.sin(a)*L/len);if(!(x||z)||seen.has(x+','+z)||seen.has(-x+','+-z))continue;seen.add(x+','+z);
   const kx=x*2*Math.PI/L,kz=z*2*Math.PI/L,k=Math.hypot(kx,kz);w.push(new THREE.Vector4(kx,kz,steep*(.7+.6*hr(t,sd+4))/k,0));om.push([Math.sqrt((9.81*k+7.4e-5*k**3)*Math.tanh(k*2.7)),hr(t,sd+5)*6.283]);i++}
  const rt=new THREE.WebGLRenderTarget(192,192,{type:THREE.HalfFloatType,wrapS:THREE.RepeatWrapping,wrapT:THREE.RepeatWrapping,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,magFilter:THREE.LinearFilter,depthBuffer:false,anisotropy:4});
  return{w,om,rt,p:AIR.pass({w:{value:w}},`uniform vec4 w[${w.length}];varying vec2 v;void main(){vec2 p=v*${L.toFixed(1)};vec4 o=vec4(0.);for(int i=0;i<${w.length};i++){vec4 q=w[i];float f=dot(q.xy,p)-q.w,c=cos(f),k=length(q.xy);o+=q.z*vec4(c,-sin(f)*q.xy,k*c);}gl_FragColor=o;}`)}});
 AIR.waves=waves;
 // a finer sheet, kept only where there is water
 {const n=300,g=new THREE.PlaneGeometry(SIZE,SIZE,n,n).rotateX(-Math.PI/2),p=g.attributes.position,d=new Float32Array(p.count),ix=[];for(let i=0;i<p.count;i++)d[i]=-height(p.getX(i),p.getZ(i));const I=g.index.array;for(let i=0;i<I.length;i+=6)if(Math.max(d[I[i]],d[I[i+1]],d[I[i+2]],d[I[i+4]])>-.6)for(let j=0;j<6;j++)ix.push(I[i+j]);g.setIndex(ix);g.setAttribute('dep',new THREE.BufferAttribute(d,1));waterMesh.geometry.dispose();waterMesh.geometry=g}
 waterMesh.material=new THREE.ShaderMaterial({transparent:true,uniforms:{...U,...AIR.S,tA:{value:waves[0].rt.texture},tB:{value:waves[1].rt.texture},tPrev:{value:null},uPVP:{value:new THREE.Matrix4()},uHasP:{value:0},uSS:{value:16},tMir:{value:null},uMM:{value:new THREE.Matrix4()},uMir:{value:0},uHz:{value:B.den*.45},uGnd:{value:C(B.ground.grass).lerp(C(B.ground.litter),.5).multiplyScalar(.25)}},
 vertexShader:`attribute float dep;varying float vd,vH;varying vec3 w;uniform sampler2D tA;void main(){vec4 p=modelMatrix*vec4(position,1.);vH=texture2D(tA,p.xz/37.).r*mix(.15,1.,smoothstep(.1,2.,dep));p.y+=vH;vd=dep+vH;w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
 fragmentShader:'precision highp sampler3D;uniform sampler3D tN;'+AIR.SKYFN+AIR.CLOUDS+`varying float vd,vH;varying vec3 w;uniform vec3 uSun,uFog,uSC,uGnd;uniform float uT,uDen,uHasP,uSS,uMir,uHz;uniform sampler2D tPrev,tMir,tA,tB;uniform mat4 uPVP,uMM;
 void main(){vec3 E=cameraPosition-w;float D=length(E);vec3 V=E/D;float dep=max(vd,0.),open=mix(.35,1.,smoothstep(.1,1.6,dep));
 vec4 A=texture2D(tA,w.xz/37.),B=texture2D(tB,w.xz/7.7);vec2 s=(A.gb+B.gb)*open;vec3 N=normalize(vec3(-s.x,1.,-s.y));
 float nv=max(dot(N,V),.04),F=.02+.98*pow(1.-nv,5.);
 // the mirrored ray each wave really sends out, a little calmer than the surface so that the picture holds together far away
 vec2 sm=(texture2D(tA,w.xz/37.,1.).gb+texture2D(tB,w.xz/7.7,2.).gb)*open/(1.+D/45.);vec3 Q=reflect(-V,normalize(vec3(-sm.x,1.,-sm.y)));Q.y=abs(Q.y)+.004;
 vec4 k=cloudAt(Q);vec3 sk=skyAt(Q),R=mix(uGnd*(skyAt(vec3(0.,1.,0.))+uSC*.15),sk*k.a+k.rgb,smoothstep(.03,.3,Q.y));
 if(uMir>.5){vec4 m=uMM*vec4(vec3(w.x,0.,w.z)+Q*14.,1.);float h=(D+14.)*uHz;R=mix(min(texture2D(tMir,clamp(m.xy/m.w*.5+.5,.003,.997)).rgb,vec3(20.)),sk,(1.-exp(-h*h))*.8);}
 else if(uHasP>.5){float t=.35,was=0.;for(int i=0;i<18;i++){if(float(i)>=uSS)break;vec4 c=uPVP*vec4(w+Q*t,1.);if(c.w<=0.)break;vec2 u=c.xy/c.w*.5+.5;if(u.x<0.||u.x>1.||u.y>1.||u.y<0.)break;float z=texture2D(tPrev,u).a,o=c.w-z;
  if(o>0.&&o<(t-was)*1.6+.4){float lo=was,hi=t;for(int j=0;j<4;j++){float m=(lo+hi)*.5;c=uPVP*vec4(w+Q*m,1.);u=c.xy/c.w*.5+.5;if(c.w>texture2D(tPrev,u).a)hi=m;else lo=m;}vec2 g=smoothstep(vec2(0.),vec2(.07),u)*smoothstep(vec2(0.),vec2(.07),1.-u);R=mix(R,min(texture2D(tPrev,u).rgb,vec3(8.)),g.x*g.y);break;}was=t;t*=1.42;}}
 // the water itself: turquoise over a shallow bed, deep blue-green further out, and glowing where the sun shines through a wave
 vec3 up=skyAt(vec3(.2,1.,.1))+skyAt(vec3(0.,.4,1.))*.6,turq=vec3(.07,.47,.36),body=mix(vec3(.005,.045,.062),turq,exp(-dep*.85)),light=up*.75+uSC*max(dot(N,uSun),0.)*.3;
 vec3 col=body*light+turq*uSC*max(vH,0.)*.5*(.3+max(dot(-V,uSun),0.));
 float e=mix(420.,70.,smoothstep(8.,160.,D));col=mix(col,R,F)+uSC*.16*pow(max(dot(normalize(V+uSun),N),0.),e)*(.12+F)*e*.05;
 // foam: lace pulled along by the waves, in bands that run up the shore and on the sharpest crests
 vec2 f=w.xz+s*1.2;vec3 f1=texture(tN,vec3(f/3.1+vec2(uT*.02,-uT*.03),.3)).gba,f2=texture(tN,vec3(f.yx/1.3-vec2(uT*.04,uT*.02),.7)).gba;float lace=1.-(f1.x*.45+f1.y*.25+f2.x*.3);
 float shore=(1.-smoothstep(0.,.5,dep+(f1.x-.5)*.35))*(.66+.34*sin(dep*13.+uT*1.5+f1.x*7.)),crest=smoothstep(.17,.42,A.a+B.a)*smoothstep(.25,1.4,dep);
 float amt=clamp(max(shore,crest*.8),0.,1.),foam=smoothstep(1.-amt,1.3-amt*.75,lace+.22)*smoothstep(0.,.12,amt);col=mix(col,vec3(.8,.84,.86)*(light*.62+.02),foam);
 float al=mix(1.-exp(-dep*1.6),1.,max(F,foam*.95)),fo=1.-exp(-D*D*uDen*uDen);gl_FragColor=vec4(mix(col,uFog,fo),max(al,fo));${TAIL}}`})}

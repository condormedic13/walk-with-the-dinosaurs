// Physically based materials with procedural surface detail (scales, bark, rock, leaves). No texture downloads.
// Graphics level: 0 low (old matte look, no effects), 1 medium, 2 high. "auto" (the default) is the full look, and govern() in gfx.js keeps it at 60 fps.
const GFX={want:'auto',tier:2,blur:true,rung:0};
// what govern() gives up, in order: the mirror in the water, sharpness, then effects. [graphics level, share of full resolution, mirror: 2 full, 1 half as often, 0 from the last frame]
const LADDER=[[2,1,2],[2,1,1],[2,.85,1],[2,.85,0],[2,.7,0],[2,.58,0],[1,.7,0],[1,.55,0],[0,.8,0],[0,.6,0]];
{const get=k=>{try{return localStorage.getItem(k)}catch(e){return null}};GFX.want=['0','1','2'].includes(get('walkdino.gfx'))?get('walkdino.gfx'):'auto';
 GFX.blur=get('walkdino.blur')?get('walkdino.blur')=='1':!matchMedia('(prefers-reduced-motion:reduce)').matches;
 if(GFX.want!='auto')GFX.tier=+GFX.want;else{const c=document.createElement('canvas').getContext('webgl2');let n='';if(c){const x=c.getExtension('WEBGL_debug_renderer_info');n=x?String(c.getParameter(x.UNMASKED_RENDERER_WEBGL)):'';if(!c.getExtension('EXT_color_buffer_float')&&!c.getExtension('EXT_color_buffer_half_float'))n='software';c.getExtension('WEBGL_lose_context')?.loseContext()}
  const m=parseInt(get('walkdino.rung2'));GFX.rung=!c||/swiftshader|llvmpipe|software|basic render/i.test(n)?8:m>=0&&m<LADDER.length?m:matchMedia('(pointer:coarse)').matches&&!matchMedia('(pointer:fine)').matches?2:/intel|uhd|iris|mali|adreno|powervr/i.test(n)?3:1;GFX.tier=LADDER[GFX.rung][0]}}
const PBR=GFX.tier>0;
// real plants are much less neon than paint
const NAT=`vec3 nat(vec3 c){float l=dot(c,vec3(.3,.6,.1)),g=smoothstep(.78,.96,c.g/max(c.r,.001))*smoothstep(.12,.4,(c.g-c.b)/max(c.g,.001));return mix(vec3(l),c,mix(1.,.78,g))*mix(vec3(1.),vec3(.6,.54,.46),g);}
`;
const HASH=NAT+`float h13(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
vec3 h33(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h13(i),h13(i+vec3(1,0,0)),f.x),mix(h13(i+vec3(0,1,0)),h13(i+vec3(1,1,0)),f.x),f.y),mix(mix(h13(i+vec3(0,0,1)),h13(i+vec3(1,0,1)),f.x),mix(h13(i+vec3(0,1,1)),h13(i+vec3(1,1,1)),f.x),f.y),f.z);}
`;
// h = surface height in metres, ro = roughness, ao = darkening in the cracks. vP is the point on the resting shape, in metres.
const SURF={
 plain:'float n=n3(vP*38.);h=n*.0012;ro+=(n-.5)*.18;fine=38.;',
 skin:`vec3 q=vP*uScale,b=floor(q-.5);float d1=9.,d2=9.;for(int i=0;i<8;i++){vec3 c=b+vec3(i&1,(i>>1)&1,(i>>2)&1);vec3 e=c+.5+(h33(c)-.5)*.55-q;float d=dot(e,e);if(d<d1){d2=d1;d1=d;}else if(d<d2)d2=d;}
 float edge=smoothstep(.0,.55,sqrt(d2)-sqrt(d1)),w=n3(vP*5.);h=(edge*.075+w*.2)/uScale;ro=mix(.8,.56,edge)+(w-.5)*.25;ao=mix(.86,1.03,edge)*(.88+.24*w);fine=uScale*2.2;`,
 nature:`float g=smoothstep(-.02,.06,vColor.g-max(vColor.r,vColor.b)),sat=max(vColor.r,max(vColor.g,vColor.b))-min(vColor.r,min(vColor.g,vColor.b)),rk=(1.-g)*(1.-smoothstep(.02,.09,sat));
 float a=n3(vP*vec3(9.,1.3,9.)),b2=n3(vP*vec3(26.,4.,26.)),r1=n3(vP*3.),r2=n3(vP*14.),lf=n3(vP*11.);float bark=abs(a-.5)*2.*.7+b2*.3;
 h=mix(mix(bark*.05,(r1*.6+r2*.2)*.09,rk),lf*.018,g);ro=mix(mix(.95,.78+.2*r2,rk),.62+lf*.2,g);ao=mix(mix(.72+bark*.5,.72+.5*r2,rk),.74+.5*lf,g);leaf=g;fine=14.;`,
 leaf:'float n=n3(vP*vec3(30.));h=n*.002;ro=.5+n*.25;ao=.85+.3*n;leaf=smoothstep(0.,.05,vColor.g-vColor.r);fine=30.;',
 cloth:'float n=n3(vP*60.);h=n*.001;ro+=(n-.5)*.1;fine=60.;'};
let pbrN=0;
function pbr(kind,o={},x={}){ // x: wind, rest (deforming body with its own resting positions), scale (skin scales per metre)
 if(!PBR){const{roughness,metalness,...q}=o;const m=new THREE.MeshLambertMaterial(q);if(x.wind)m.onBeforeCompile=s=>{s.uniforms.uT=U.uT;s.vertexShader='uniform float uT;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+WIND)};return m}
 const m=new THREE.MeshStandardMaterial({roughness:.8,metalness:0,...o}),vc=!!o.vertexColors,key='pbr'+kind+(x.wind?'w':'')+(x.rest?'r':'');m.userData.sc={value:x.scale||42};
 m.onBeforeCompile=s=>{s.uniforms.uT=U.uT;s.uniforms.uSunW=U.uSun;s.uniforms.uSunC=U.uSunC;s.uniforms.uScale=m.userData.sc;
  s.vertexShader=(x.rest?'attribute vec3 aRest;\n':'')+'uniform float uT;varying vec3 vP;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
vP=${x.rest?'aRest':'position'}*length(modelMatrix[0].xyz);
#ifdef USE_INSTANCING
vP=vP*length(instanceMatrix[0].xyz)+instanceMatrix[3].xyz*.37;
#endif
`+(x.wind?WIND:''));
  s.fragmentShader='uniform float uT,uScale;uniform vec3 uSunW,uSunC;varying vec3 vP;\n'+HASH+`vec3 bumpN(vec3 p,vec3 N,float h,float fd){vec3 sx=dFdx(p),sy=dFdy(p),a=cross(sy,N),b=cross(N,sx);float t=dot(sx,a)*fd;vec3 g=sign(t)*(dFdx(h)*a+dFdy(h)*b);return normalize(abs(t)*N-g);}\n`+(vc?s.fragmentShader:s.fragmentShader)
   .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
float leaf=0.;{float h=0.,ao=1.,ro=roughnessFactor,fine=20.;${SURF[kind]}
float wide=length(fwidth(vP)),k=1.-smoothstep(.25,.9,wide*fine);roughnessFactor=clamp(mix(roughnessFactor,ro,.35+.65*k),.06,1.);normal=bumpN(-vViewPosition,normal,h*k,faceDirection);diffuseColor.rgb*=mix(1.,ao,k);${kind=='nature'||kind=='leaf'?'diffuseColor.rgb=nat(diffuseColor.rgb);':''}}`)
   .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
if(leaf>.01){vec3 L=normalize((viewMatrix*vec4(uSunW,0.)).xyz),Vd=normalize(vViewPosition);float b=pow(max(dot(-Vd,L),0.),3.)*.8+max(dot(-normal,L),0.)*.2;reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(1.05,1.15,.55)*uSunC*b*leaf*.22;}`)};
 m.customProgramCacheKey=()=>key;return m}
const WIND=`#ifdef USE_INSTANCING
vec2 ip=instanceMatrix[3].xz;float sw=min(position.y,3.)*.05;transformed.x+=sin(uT*1.5+ip.x*.4+position.z)*sw;transformed.z+=cos(uT*1.2+ip.y*.4+position.x)*sw;
#endif`;
// tiling ground detail: colour speckle, bumps and roughness made from noise at load time
function groundMaps(){const n=512,H=new Float32Array(n*n),lat=(f)=>{const g=Array.from({length:f*f},Math.random);return(x,y)=>{const u=x*f/n,v=y*f/n,i=u|0,j=v|0,a=u-i,b=v-j,s=a*a*(3-2*a),t=b*b*(3-2*b),q=(i,j)=>g[(j%f)*f+i%f];return(q(i,j)*(1-s)+q(i+1,j)*s)*(1-t)+(q(i,j+1)*(1-s)+q(i+1,j+1)*s)*t}},L=[[8,.35],[24,.3],[64,.22],[160,.2]].map(([f,w])=>[lat(f),w]);
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){let h=0;for(const[f,w]of L)h+=f(x,y)*w;H[y*n+x]=h}
 for(let k=0;k<900;k++){const r=2+Math.random()**3*9,cx=Math.random()*n,cy=Math.random()*n,a=.05+r*.022;for(let y=-r|0;y<=r;y++)for(let x=-r|0;x<=r;x++){const d=(x*x+y*y)/(r*r);if(d<1){const i=((cy+y+n|0)%n)*n+(cx+x+n|0)%n;H[i]=Math.max(H[i],.42+a*Math.sqrt(1-d))}}}
 const mk=f=>{const c=document.createElement('canvas');c.width=c.height=n;const q=c.getContext('2d'),d=q.createImageData(n,n);for(let y=0;y<n;y++)for(let x=0;x<n;x++){const o=(y*n+x)*4;f(x,y,H[y*n+x],d.data,o);d.data[o+3]=255}q.putImageData(d,0,0);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;return t};
 const at=(x,y)=>H[((y+n)%n)*n+(x+n)%n];
 const normalMap=mk((x,y,h,d,o)=>{const a=(at(x-1,y)-at(x+1,y))*5,b=(at(x,y+1)-at(x,y-1))*5,l=Math.hypot(a,b,1);d[o]=127+a/l*127;d[o+1]=127+b/l*127;d[o+2]=(150+h*125)**2.2/255**1.2});normalMap.anisotropy=4; // blue holds the height, so one look gives both
 const map=mk((x,y,h,d,o)=>{const v=150+h*125;d[o]=d[o+1]=d[o+2]=v});map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=1;
 return{map,normalMap}}
// The terrain: bare layered rock where it is steep, patches of earth, and wet, dark ground near the water line.
function groundMat(old){if(!PBR)return new THREE.MeshLambertMaterial({vertexColors:true,map:old});const m=new THREE.MeshStandardMaterial({vertexColors:true,...groundMaps(),normalScale:new THREE.Vector2(.5,.5),roughness:1,metalness:0}),v3=h=>{const c=C(h);return`vec3(${c.r.toFixed(4)},${c.g.toFixed(4)},${c.b.toFixed(4)})`};
 m.onBeforeCompile=s=>{s.vertexShader='varying vec3 vP,vG;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvP=position;vG=normal;');
  s.fragmentShader='varying vec3 vP,vG;float gRough=1.;\n'+HASH+s.fragmentShader.replace('#include <map_fragment>',`vec3 gN=texture2D(normalMap,vNormalMapUv).xyz;float h1=gN.z;gN=vec3(gN.xy*2.-1.,0.);gN.z=sqrt(max(0.,1.-dot(gN.xy,gN.xy)));float h2=texture2D(map,vMapUv*.27).r,h3=texture2D(map,vMapUv*.061).r,hs=texture2D(map,vMapUv*3.1).r;vec3 W=abs(normalize(vG));
float mixd=(h3-.6)*1.6+(h2-.6)*.9;vec3 soilc=nat(diffuseColor.rgb)*mix(.55,1.1,h1)*mix(.72,1.08,h2)*mix(.65,1.2,hs)*.8;soilc=mix(soilc,${v3(B.ground.litter)}*.62*mix(.5,1.3,h1)*mix(.7,1.2,hs),smoothstep(.05,.3,mixd)*${B.snow?'.12':'.6'});
float steep=1.-smoothstep(.66,.9,W.y),r1=.6,r2=.6,bed=.6;vec3 gx=dFdx(vP),gy=dFdy(vP);diffuseColor.rgb=soilc;
if(steep>.004){float k=W.x/(W.x+W.z+1e-4);r1=mix(textureGrad(map,vP.xy*.11,gx.xy*.11,gy.xy*.11).r,textureGrad(map,vP.zy*.11,gx.zy*.11,gy.zy*.11).r,k);r2=mix(textureGrad(map,vP.xy*.43,gx.xy*.43,gy.xy*.43).r,textureGrad(map,vP.zy*.43,gx.zy*.43,gy.zy*.43).r,k);
bed=textureGrad(map,vec2(.31,(vP.y+sin(vP.x*.05+vP.z*.04)*2.+(r1-.6)*2.)*.071),vec2(0.,gx.y*.071),vec2(0.,gy.y*.071)).r;steep=smoothstep(0.,1.,clamp(steep*1.25+(r1-.6)*.8*steep,0.,1.));
vec3 rockc=${v3(B.ground.rock)}*mix(.3,1.45,r1)*mix(.55,1.3,r2)*mix(.5,1.5,bed);diffuseColor.rgb=mix(soilc,rockc,steep);}gRough=mix(mix(.82,1.,h1),mix(.95,.7,r2),steep);`)
  .replace('#include <normal_fragment_maps>',THREE.ShaderChunk.normal_fragment_maps.replace('texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0','gN')+`
{float fd=length(fwidth(vP));normal=bumpG(-vViewPosition,normal,(r1*.4+r2*.13+bed*.16)*steep*(1.-smoothstep(.015,.07,fd)),faceDirection);}`).replace('void main() {',`vec3 bumpG(vec3 p,vec3 N,float h,float fd){vec3 sx=dFdx(p),sy=dFdy(p),a=cross(sy,N),b=cross(N,sx);float t=dot(sx,a)*fd;vec3 g=sign(t)*(dFdx(h)*a+dFdy(h)*b);return normalize(abs(t)*N-g);}
void main() {`)
  .replace('#include <roughnessmap_fragment>',`float roughnessFactor=roughness*gRough;
float wet=1.-smoothstep(.12,.8,vP.y+(h2-.6)*.9);roughnessFactor=mix(roughnessFactor,.2,wet*.85);diffuseColor.rgb*=1.-wet*.55;`)};
 m.customProgramCacheKey=()=>'ground2';return m}
// ---------- leaves: pictures of whole leaf clusters and branches on small cards, like the trees in Valley flight ----------
const CARD={leaf:[0,.5,.5,1],twig:[.5,.5,1,1],snow:[0,0,.5,.5],plain:[.8,.2,.8,.2]};
const leafTex=()=>{const n=1024,H=512,c=document.createElement('canvas');c.width=c.height=n;const g=c.getContext('2d',{willReadFrequently:true}),R=Math.random;g.lineCap='round';const ln=(x,y,X,Y,w,l)=>{g.strokeStyle=l;g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.stroke()},gy=(l,a=1)=>`rgb(${l*.96|0},${l|0},${l*.86|0})`;
 for(let i=0;i<11;i++){const a=i*.6+R();ln(256,256,256+Math.cos(a)*190,256+Math.sin(a)*190,5,'#4b4232')}
 for(let i=0;i<330;i++){const a=R()*6.283,d=Math.pow(R(),.6)*(165+55*Math.sin(a*5+1)),x=256+Math.cos(a)*d,y=256+Math.sin(a)*d,t=i/330,l=95+t*95+R()*60,s=15+R()*9;g.save();g.translate(x,y);g.rotate(a+(R()-.5)*2);g.fillStyle=gy(l);g.beginPath();g.moveTo(-s*1.5,0);g.quadraticCurveTo(0,-s,s*1.6,0);g.quadraticCurveTo(0,s,-s*1.5,0);g.fill();g.strokeStyle=gy(l*.72);g.lineWidth=1.6;g.beginPath();g.moveTo(-s*1.4,0);g.lineTo(s*1.4,0);g.stroke();g.restore()}
 const branch=(ox,oy,snow)=>{const twig=(x,y,a,L)=>{ln(x,y,x+Math.cos(a)*L,y+Math.sin(a)*L,4,'#4a3a28');for(let d=4;d<L;d+=4.2){const f=d/L,q=21*(1-f*.45);for(const s of[1,-1]){const b=a+s*(.75+R()*.35),px=x+Math.cos(a)*d,py=y+Math.sin(a)*d,l=snow&&R()<.62?215+R()*40:85+f*75+R()*60;g.strokeStyle=snow&&l>200?`rgb(${l|0},${l+4|0},255)`:gy(l);g.lineWidth=3.6;g.beginPath();g.moveTo(px,py);g.lineTo(px+Math.cos(b)*q,py+Math.sin(b)*q);g.stroke()}}};
  ln(ox+6,oy+256,ox+480,oy+256,9,'#4a3a28');for(let x=20;x<480;x+=23)for(const s of[1,-1]){const f=x/500,L=205*Math.min(1,.4+f*2.2)*Math.pow(1-f,.62)*(.8+.3*R())+16;twig(ox+x,oy+256,s*(.95-.25*f+R()*.2),L)}twig(ox+425,oy+256,0,72)};
 branch(H,0,false);branch(0,H,true);g.fillStyle='#fff';g.fillRect(H+40,H+40,H-80,H-80);
 // give see-through texels the average colour, so that edges do not turn black when small
 const im=g.getImageData(0,0,n,n),d=im.data;for(let i=0;i<d.length;i+=4)if(d[i+3]<128){const a=d[i+3]/255;d[i]=150*(1-a)+d[i]*a;d[i+1]=156*(1-a)+d[i+1]*a;d[i+2]=135*(1-a)+d[i+2]*a}
 const t=new THREE.DataTexture(new Uint8Array(d.buffer),n,n,THREE.RGBAFormat);t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.anisotropy=4;t.colorSpace=THREE.SRGBColorSpace;t.flipY=true;t.needsUpdate=true;return t};
function cardMat(){const m=new THREE.MeshStandardMaterial({map:leafTex(),vertexColors:true,side:THREE.DoubleSide,alphaTest:.4,roughness:.75});m.alphaToCoverage=true;
 m.onBeforeCompile=s=>{s.uniforms.uT=U.uT;s.uniforms.uSunW=U.uSun;s.uniforms.uSunC=U.uSunC;s.vertexShader='uniform float uT;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+WIND);
  s.fragmentShader=NAT+'uniform vec3 uSunW,uSunC;float cover=1.;\n'+s.fragmentShader.replace('#include <alphatest_fragment>',`vec2 tw=fwidth(vMapUv)*1024.;float ta=diffuseColor.a*(1.+.14*clamp(log2(max(tw.x,tw.y)+1e-4),0.,8.));cover=clamp((ta-.4)/max(fwidth(ta),.02)+.5,0.,1.);if(cover<.3)discard;diffuseColor.rgb=nat(diffuseColor.rgb);`)
  .replace('#include <normal_fragment_begin>','float faceDirection=1.;vec3 normal=normalize(vNormal),nonPerturbedNormal=normal;')
  .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
{vec3 L=normalize((viewMatrix*vec4(uSunW,0.)).xyz);float b=pow(max(dot(-normalize(vViewPosition),L),0.),3.);reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(1.1,1.15,.5)*uSunC*(.04+.2*b);}`)
  .replace('#include <dithering_fragment>','#include <dithering_fragment>\ngl_FragColor.a=cover;')};m.customProgramCacheKey=()=>'card';return m}

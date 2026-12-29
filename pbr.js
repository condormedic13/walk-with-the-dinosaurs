// Physically based materials with procedural surface detail (scales, bark, rock, leaves). No texture downloads.
// Graphics level: 0 low (old matte look, no effects), 1 medium, 2 high. "auto" (the default) is the full look, and govern() in gfx.js keeps it at 60 fps.
const GFX={want:'auto',tier:2,blur:true,rung:0};
// what govern() gives up, in order: sharpness first, then effects. [graphics level, share of full resolution]
const LADDER=[[2,1],[2,.85],[2,.7],[2,.58],[1,.7],[1,.55],[0,.8],[0,.6]];
{const get=k=>{try{return localStorage.getItem(k)}catch(e){return null}};GFX.want=['0','1','2'].includes(get('walkdino.gfx'))?get('walkdino.gfx'):'auto';
 GFX.blur=get('walkdino.blur')?get('walkdino.blur')=='1':!matchMedia('(prefers-reduced-motion:reduce)').matches;
 if(GFX.want!='auto')GFX.tier=+GFX.want;else{const c=document.createElement('canvas').getContext('webgl2');let n='';if(c){const x=c.getExtension('WEBGL_debug_renderer_info');n=x?String(c.getParameter(x.UNMASKED_RENDERER_WEBGL)):'';if(!c.getExtension('EXT_color_buffer_float')&&!c.getExtension('EXT_color_buffer_half_float'))n='software';c.getExtension('WEBGL_lose_context')?.loseContext()}
  const m=parseInt(get('walkdino.rung'));GFX.rung=!c||/swiftshader|llvmpipe|software|basic render/i.test(n)?6:m>=0&&m<LADDER.length?m:matchMedia('(pointer:coarse)').matches&&!matchMedia('(pointer:fine)').matches?1:0;GFX.tier=LADDER[GFX.rung][0]}}
const PBR=GFX.tier>0;
const HASH=`float h13(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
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
float wide=length(fwidth(vP)),k=1.-smoothstep(.25,.9,wide*fine);roughnessFactor=clamp(mix(roughnessFactor,ro,.35+.65*k),.06,1.);normal=bumpN(-vViewPosition,normal,h*k,faceDirection);diffuseColor.rgb*=mix(1.,ao,k);}`)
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
 const normalMap=mk((x,y,h,d,o)=>{const a=(at(x-1,y)-at(x+1,y))*5,b=(at(x,y+1)-at(x,y-1))*5,l=Math.hypot(a,b,1);d[o]=127+a/l*127;d[o+1]=127+b/l*127;d[o+2]=127+127/l});
 const roughnessMap=mk((x,y,h,d,o)=>{d[o]=0;d[o+1]=205+(.6-h)*120;d[o+2]=0}),map=mk((x,y,h,d,o)=>{const v=150+h*125;d[o]=d[o+1]=d[o+2]=v});map.colorSpace=THREE.SRGBColorSpace;
 return{map,normalMap,roughnessMap}}
// the terrain gets wet and shiny near the water line
function groundMat(old){if(!PBR)return new THREE.MeshLambertMaterial({vertexColors:true,map:old});const m=new THREE.MeshStandardMaterial({vertexColors:true,...groundMaps(),normalScale:new THREE.Vector2(.9,.9),roughness:1,metalness:0});
 m.onBeforeCompile=s=>{s.vertexShader='varying vec3 vP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvP=position;');
  s.fragmentShader='varying vec3 vP;\n'+HASH+s.fragmentShader.replace('#include <map_fragment>',`vec3 big=texture2D(map,vMapUv*.13).rgb;diffuseColor*=texture2D(map,vMapUv);diffuseColor.rgb*=.55+big*.75;`)
  .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
float wet=1.-smoothstep(.12,.75,vP.y+n3(vP*.9)*.35);roughnessFactor=mix(roughnessFactor,.22,wet*.85);diffuseColor.rgb*=1.-wet*.42;`)};
 m.customProgramCacheKey=()=>'ground';return m}

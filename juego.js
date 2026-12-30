'use strict';{
const $=i=>document.getElementById(i), VUELTAS=3, PTS=[10,7,5,3,1];
// Los nombres y las fotos llegan aparte (caras.js o fotos.bin cifrado)
let CARAS={};const COL={a:'#a62b4e',b:'#e8862e',c:'#1a9fc0',d:'#4b7d45',e:'#6a4bc4'},IDS=Object.keys(COL),PERS=Object.fromEntries(IDS.map(i=>[i,{n:'',c:COL[i]}]));
const celu=matchMedia('(pointer:coarse)').matches;
const NOMOBJ={alfajor:'Alfajor: ¡turbo!',mate:'Mate: ¡imparable!',pelota:'Pelota playera: ¡tirala!',aguaviva:'Aguaviva: dejala atrás',sudestada:'Sudestada: ¡frena a todos!'};
const SVG={
  alfajor:'<svg viewBox="0 0 64 64"><ellipse cx="32" cy="46" rx="26" ry="10" fill="#4a2a18"/><rect x="6" y="34" width="52" height="12" fill="#5d3620"/><rect x="5" y="28" width="54" height="8" rx="4" fill="#e0a052"/><ellipse cx="32" cy="24" rx="26" ry="11" fill="#6f4228"/><path d="M14 22q18-10 36 0" stroke="#a5704a" stroke-width="3" fill="none"/></svg>',
  mate:'<svg viewBox="0 0 64 64"><path d="M38 22 52 4" stroke="#cfd6da" stroke-width="5" stroke-linecap="round"/><path d="M12 24q-4 34 20 34t20-34z" fill="#8c4a26"/><ellipse cx="32" cy="23" rx="20" ry="7" fill="#d5dbde"/><ellipse cx="32" cy="22" rx="15" ry="5" fill="#6f9b34"/><path d="M18 34q2 14 9 18" stroke="#c07a4c" stroke-width="4" fill="none" stroke-linecap="round"/></svg>',
  pelota:'<svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="26" fill="#fff"/><path d="M32 6a26 26 0 0 1 26 26q-14-4-26 0z" fill="#e4573d"/><path d="M32 58A26 26 0 0 1 6 32q14 4 26 0z" fill="#ffcb2e"/><path d="M6 32A26 26 0 0 1 32 6q-6 14 0 26-12 4-26 0z" fill="#2f86c1"/><circle cx="32" cy="32" r="5" fill="#fff"/></svg>',
  aguaviva:'<svg viewBox="0 0 64 64"><path d="M16 34q-5 12 1 24M26 36q-3 12 1 22M38 36q4 12 0 22M48 34q5 12-1 24" stroke="#f3a6d2" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M6 36Q8 8 32 8t26 28q-6 5-13 0-6 5-13 0-7 5-13 0-7 5-13 0z" fill="#d46bb0"/><path d="M16 26q4-10 13-11" stroke="#ffd9ef" stroke-width="4" fill="none" stroke-linecap="round"/></svg>',
  sudestada:'<svg viewBox="0 0 64 64"><path d="M16 36a11 11 0 0 1 1-22 15 15 0 0 1 28 0 11 11 0 0 1 3 22z" fill="#8fa3b3"/><path d="m34 28-12 18h9l-5 15 17-21h-9l6-12z" fill="#ffcb2e"/></svg>'};
const son=()=>{const on=Son.on;document.querySelectorAll('[data-son]').forEach(b=>b.innerHTML=`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/>${on?'<path d="M17 9q2 3 0 6M20 6q4 6 0 12"/>':'<path d="m17 9 5 6m0-6-5 6"/>'}</svg>`)};
document.querySelectorAll('[data-son]').forEach(b=>b.onclick=()=>{Son.iniciar();Son.silencio(Son.on);son()});son();

// ---------- Render ----------
const R=new THREE.WebGLRenderer({canvas:$('gl'),antialias:true,stencil:true,powerPreference:'high-performance'});
let calidad=Math.min(devicePixelRatio,celu?1.75:2);R.setPixelRatio(calidad);R.toneMapping=THREE.ACESFilmicToneMapping;R.toneMappingExposure=1.05;R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;
const cam=new THREE.PerspectiveCamera(65,1,.2,1300);let fovB=65;
const medir=()=>{const w=innerWidth,h=innerHeight;R.setSize(w,h,false);cam.aspect=w/h;fovB=w<h?82:62;cam.updateProjectionMatrix()};addEventListener('resize',medir);medir();

// ---------- Karts ----------
const texCara={};
function cargarCaras(){return Promise.all(IDS.map(k=>new Promise(ok=>{const im=new Image();im.onload=()=>{const t=new THREE.Texture(im);t.colorSpace=THREE.SRGBColorSpace;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;texCara[k]=t;ok()};im.onerror=ok;im.src=CARAS[k].src})))}
const sombraT=lienzo(64,64,(c,w)=>{const g=c.createRadialGradient(32,32,4,32,32,32);g.addColorStop(0,'rgba(0,0,0,.55)');g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(0,0,w,w)});
const matVC=new THREE.MeshLambertMaterial({vertexColors:true}),
  mPint=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.26,metalness:.1,envMapIntensity:.42}),mOsc=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.68,metalness:.05,envMapIntensity:.3}),mCro=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.16,metalness:1,envMapIntensity:1.5}),mLuz=new THREE.MeshBasicMaterial({vertexColors:true,toneMapped:false}),
  mSom=new THREE.MeshBasicMaterial({color:'#05070c',transparent:true,opacity:.42,depthWrite:false,fog:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3,stencilWrite:true,stencilRef:1,stencilFunc:THREE.NotEqualStencilFunc,stencilZPass:THREE.ReplaceStencilOp});
const torno=(pts,n)=>new THREE.LatheGeometry(pts.map(p=>new THREE.Vector2(p[0],p[1])),n).toNonIndexed();
const gGoma=torno([[.2,-.17],[.3,-.185],[.355,-.15],[.37,-.07],[.37,.07],[.355,.15],[.3,.185],[.2,.17]],22),gLlanta=torno([[.0,.12],[.07,.13],[.09,.1],[.2,.12],[.225,.175],[.24,.175],[.24,.1]],18),gVol=new THREE.TorusGeometry(.27,.04,8,20).toNonIndexed(),gCap=new THREE.CapsuleGeometry(1,1.6,4,10).toNonIndexed();
function modeloKart(id){
  const c=PERS[id].c,k=(f)=>'#'+new THREE.Color(c).offsetHSL(0,.12,0).multiplyScalar(f*.8).getHexString(),B='#fff8ea',G=new THREE.Group(),b=new THREE.Group(),p=new Geo(),o=new Geo(),q=new Geo(),l=new Geo();p.ao=o.ao=.18;p.sg=o.sg=q.sg=l.sg=celu?2:3;q.ao=l.ao=0;
  // carrocería
  p.rb(0,.5,1.0,.98,.42,1.75,.17,k(1),.42).rb(0,.655,1.0,.3,.2,1.6,.09,B,.5).rb(0,.3,1.78,1.95,.17,.42,.08,B).rb(0,.36,1.8,1.5,.1,.46,.05,k(1));
  for(const s of[-1,1]){p.rb(s*.8,.46,.02,.46,.42,1.35,.17,k(1),.12).rb(s*.8,.66,.0,.16,.1,1.15,.045,B).rb(s*.94,.45,1.72,.1,.34,.5,.045,k(.7)).rb(s*.86,.83,-1.02,.5,.13,.85,.06,k(1),0,0,.12)}
  p.rb(0,.86,-.72,.98,1.02,.24,.12,k(1),0,0,-.2).rb(0,1.04,-1.62,1.75,.09,.42,.04,k(1),0,0,.18).rb(0,1.1,-1.8,1.75,.16,.06,.03,B);for(const s of[-1,1])p.rb(s*.62,.82,-1.55,.07,.5,.3,.03,k(.6));
  // piso, asiento, motor, paragolpes
  o.rb(0,.27,.05,1.3,.13,3.05,.06,'#23272c').rb(0,.84,-.6,.78,.84,.16,.08,'#1d2024',0,0,-.2).rb(0,.42,-.32,.8,.16,.62,.07,'#1d2024').rb(0,.62,-1.12,.86,.42,.56,.09,'#33393f').rb(0,.4,-1.55,1.55,.15,.18,.07,'#23272c');
  for(let i=-2;i<=2;i++)q.rb(i*.15,.86,-1.12,.06,.16,.5,.02,'#cfd6da');
  for(const s of[-1,1]){q.add(cylG(1,12),s*.52,.5,-1.62,.085,.62,.085,'#e6ebee',0,Math.PI/2-.2).add(cylG(1,12),s*.52,.565,-1.925,.115,.1,.115,'#ffffff',0,Math.PI/2-.2);o.add(cylG(1,10),s*.52,.572,-1.965,.08,.05,.08,'#0c0d0f',0,Math.PI/2-.2);
    l.bola(s*.34,.52,1.8,.12,.09,.07,'#fffbe0').rb(s*.74,.5,-1.63,.2,.1,.06,.03,'#ff3b2a')}
  // piloto
  const RM='#e8b990';p.rb(0,.92,-.2,.72,.78,.46,.2,k(.92)).rb(0,1.22,-.2,.84,.24,.42,.11,k(.92));
  for(const s of[-1,1]){p.add(gCap,s*.36,.98,.12,.095,.155,.095,k(.92),-s*.42,1.25);o.bola(s*.235,.88,.42,.105,.105,.12,'#22262b');o.rb(s*.2,.55,.15,.24,.24,.75,.1,'#2c3a50')}
  o.add(gVol,0,.86,.5,1,1,1,'#17191d',0,-.62).add(cylG(1,8),0,.74,.66,.04,.4,.04,'#555c63',0,1.0);
  for(const[g,m]of[[p,mPint],[o,mOsc],[q,mCro],[l,mLuz]])b.add(g.mesh(m));
  const ru=[],rg=new Geo(),rl=new Geo();rg.ao=rl.ao=0;rg.add(gGoma,0,0,0,1,1,1,'#17191c');for(let i=0;i<22;i++){const a=i/22*TAU;rg.box(Math.cos(a)*.366,-.13,Math.sin(a)*.366,.022,.26,.05,'#0d0e10',-a)}
  rl.add(gLlanta,0,0,0,1,1,1,'#dfe5e9').add(gLlanta,0,0,0,1,-1,1,'#dfe5e9');for(const s of[-1,1])for(let i=0;i<5;i++){const a=i/5*TAU;rl.box(Math.cos(a)*.13,s*.13-.02,Math.sin(a)*.13,.17,.05,.055,c,-a)}
  const ga=rg.mesh(mOsc).geometry,gb=rl.mesh(mCro).geometry;ga.rotateZ(Math.PI/2);gb.rotateZ(Math.PI/2);
  const som=new Geo();for(const g of[p,o]){for(let i=0;i<g.p.length;i++)som.p.push(g.p[i]);som.n.push(...new Array(g.p.length).fill(0));som.c.push(...new Array(g.p.length).fill(0))}
  for(const[x,z,e]of[[-.93,1.06,.94],[.93,1.06,.94],[-.95,-1.04,1.08],[.95,-1.04,1.08]]){const w=new THREE.Group(),m=new THREE.Group();m.add(new THREE.Mesh(ga,mOsc),new THREE.Mesh(gb,mCro));w.scale.set(e*1.12,e,e);w.position.set(x,.37*e,z);w.add(m);b.add(w);ru.push(w);som.add(cylG(1,12),x,.37*e,z,.37*e,.34,.37*e,'#000',0,0,Math.PI/2)}
  som.bola(0,1.95,-.12,.5,.68,.2,'#000');
  const sg=som.mesh(mSom);sg.matrixAutoUpdate=false;sg.frustumCulled=false;sg.renderOrder=2;
  const pl=new THREE.Mesh(new THREE.PlaneGeometry(.98,.3),new THREE.MeshBasicMaterial({map:lienzo(256,80,(x,w,h)=>{x.fillStyle='#fff';x.fillRect(0,0,w,h);x.fillStyle=c;x.fillRect(0,0,w,12);x.font='58px Lilita, sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(PERS[id].n.toUpperCase(),w/2,49,w-18)}),toneMapped:false}));pl.position.set(0,.66,-1.72);pl.rotation.y=Math.PI;b.add(pl);
  // La cara es la foto tal cual: sin luces, sin niebla, sin tono
  const C=CARAS[id],f=1.42/C.chin,sp=new THREE.Sprite(new THREE.SpriteMaterial({map:texCara[id],transparent:true,alphaTest:.35,fog:false,toneMapped:false}));sp.scale.set(C.w*f,C.h*f,1);sp.center.set(.5,(C.h-C.chin)/C.h);sp.position.set(0,1.34,-.12);sp.renderOrder=5;b.add(sp);
  const es=new THREE.Mesh(new THREE.SphereGeometry(2.15,28,18),new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{t:{value:0}},vertexShader:'varying vec3 n,v;varying float y;void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;v=-p.xyz;y=position.y;gl_Position=projectionMatrix*p;}',fragmentShader:'varying vec3 n,v;varying float y;uniform float t;void main(){float f=pow(1.-abs(dot(normalize(n),normalize(v))),2.6);gl_FragColor=vec4(vec3(.5,1.,.3)*(f*1.3+smoothstep(.85,1.,sin(y*5.-t*7.))*.10),1.);}'}));es.position.y=1.15;es.visible=false;G.add(es);
  const so=new THREE.Mesh(new THREE.PlaneGeometry(3,4.4),new THREE.MeshBasicMaterial({map:sombraT,transparent:true,opacity:.75,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4}));so.rotation.x=-Math.PI/2;G.add(so);
  const fa=new THREE.Mesh(new THREE.PlaneGeometry(7,15),new THREE.MeshBasicMaterial({map:faroT,color:'#ffe9b0',transparent:true,opacity:.85,depthWrite:false,blending:THREE.AdditiveBlending,polygonOffset:true,polygonOffsetFactor:-5}));fa.geometry.rotateX(-Math.PI/2);fa.position.set(0,.12,9);fa.visible=false;b.add(fa);
  G.add(b);G.traverse(m=>m.userData.comun=true);sg.userData.comun=true;return{G,b,ru,rueda:0,sp,es,so,sg,fa};
}
const faroT=lienzo(64,128,(c,w,h)=>{const d=c.createImageData(w,h);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const v=1-y/h,an=.14+v*.36,u=Math.abs(x/w-.5)/an,a=Math.max(0,1-u*u)*Math.min(1,v*9)*Math.pow(1-v,1.5);const i=(y*w+x)*4;d.data[i]=d.data[i+1]=d.data[i+2]=255;d.data[i+3]=a*255}c.putImageData(d,0,0)});
// Sombra real del kart, proyectada sobre la calle según el sol
const MP=new THREE.Matrix4();function sombraKart(k){const P=N.P,m=k.m,sl=-(P.y[(k.i+2)%P.N]-P.y[(k.i-2+P.N)%P.N])/(4*P.ds);v1.set(P.tx[k.i]*sl,1,P.tz[k.i]*sl).normalize();v2.copy(N.sol).negate();v2.y=Math.min(v2.y,-.62);
  const n=v1,L=v2,d=n.dot(n),nl=n.dot(L),q=n.x*k.x+n.y*(k.suelo+.07)+n.z*k.z;
  MP.set(1-L.x*n.x/nl,-L.x*n.y/nl,-L.x*n.z/nl,L.x*q/nl,-L.y*n.x/nl,1-L.y*n.y/nl,-L.y*n.z/nl,L.y*q/nl,-L.z*n.x/nl,-L.z*n.y/nl,1-L.z*n.z/nl,L.z*q/nl,0,0,0,1);
  m.b.updateWorldMatrix(true,false);m.sg.matrix.multiplyMatrices(MP,m.b.matrixWorld);m.sg.matrixWorldNeedsUpdate=true}
const karts={};
function nuevoKart(id){return{id,x:0,z:0,y:0,vy:0,ang:0,spd:0,st:0,prog:0,s:0,lat:0,i:0,suelo:0,der:0,carga:0,boost:0,spin:0,mate:0,lento:0,obj:null,rul:0,fin:0,aire:false,salta:0,net:null,netT:0,local:true,ia:{lat:0,t:0,usa:2,hab:.95+Math.random()*.05},m:karts[id]?.m||modeloKart(id)}}

// Partículas
const PN=celu?170:340,ps=[],PG=new THREE.BufferGeometry(),aP=new Float32Array(PN*3),aC=new Float32Array(PN*4),aT=new Float32Array(PN);for(let i=0;i<PN;i++)ps.push({v:0});
PG.setAttribute('position',new THREE.BufferAttribute(aP,3));PG.setAttribute('co',new THREE.BufferAttribute(aC,4));PG.setAttribute('ta',new THREE.BufferAttribute(aT,1));
const PM=new THREE.Points(PG,new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{e:{value:500}},vertexShader:'attribute vec4 co;attribute float ta;uniform float e;varying vec4 c;void main(){c=co;vec4 p=modelViewMatrix*vec4(position,1.);gl_PointSize=min(ta*e/-p.z,220.);gl_Position=projectionMatrix*p;}',fragmentShader:'varying vec4 c;void main(){float d=length(gl_PointCoord-.5)*2.;if(d>1.)discard;float a=pow(1.-d,1.25);gl_FragColor=vec4(c.rgb+pow(max(1.-d*1.9,0.),2.)*.5*step(.5,c.a),c.a*a);}'}));PM.frustumCulled=false;PM.renderOrder=4;PM.userData.comun=true;
let pi=0;const pc=new THREE.Color();
// humo=1: bocanada que crece y se disuelve; humo=0: chispa que cae
function chispa(x,y,z,vx,vy,vz,v,t,col,humo=0,al=1){const p=ps[pi];pc.set(col);pc.convertLinearToSRGB();Object.assign(p,{x,y,z,vx,vy,vz,v,V:v,t,humo,al,r:pc.r,g:pc.g,b:pc.b});pi=(pi+1)%PN}
function particulas(dt){for(let i=0;i<PN;i++){const p=ps[i],j=i*3,q=i*4;if(p.v>0){p.v-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;if(p.humo){p.vx*=.95;p.vz*=.95}else p.vy-=9*dt;const f=Math.max(0,p.v/p.V);aP[j]=p.x;aP[j+1]=p.y;aP[j+2]=p.z;aC[q]=p.r;aC[q+1]=p.g;aC[q+2]=p.b;aC[q+3]=p.al*(p.humo?f:Math.min(1,f*2));aT[i]=p.t*(p.humo?2.2-f*1.4:.5+f*.5)}else{aT[i]=0;aC[q+3]=0;aP[j+1]=-99}}
  for(const a of['position','co','ta'])PG.attributes[a].needsUpdate=true;PM.material.uniforms.e.value=innerHeight*calidad/(2*Math.tan(cam.fov*Math.PI/360))}

// ---------- Estado ----------
let N=null,nivelId=-1; // nivel cargado
const G={fase:'carga',n:0,t:0,pelotas:[],medusas:[],lv:0};
let yoCh='a',rs=null,miRs=null,ultRs=null,evL=[],evS=0,vistos={},orden=[],anfi=true;
try{const g=localStorage.getItem('mdk-ch');if(PERS[g])yoCh=g}catch(e){}

function cargarNivel(i){if(nivelId===i&&N)return;if(N){for(const k in karts)N.S.remove(karts[k].m.G,karts[k].m.sg);N.S.remove(PM);N.tirar()}N=construirNivel(NIVELES[i],celu,R);nivelId=i;N.S.add(PM);R.compile(N.S,cam);mapa()}
function grilla(ord){for(const p of [...G.pelotas,...G.medusas])N.S.remove(p.m);G.pelotas=[];G.medusas=[];
  ord.forEach((id,i)=>{const k=karts[id]=nuevoKart(id);const o=N.P.pos(-6-i*4.6,(i%2?1:-1)*2.9);k.x=o.x;k.z=o.z;k.y=o.y;k.ang=o.a;k.prog=-6-i*4.6;k.i=o.i;k.s=((k.prog%N.P.len)+N.P.len)%N.P.len;k.ia.lat=(i%2?1:-1)*2.5;k.m.fa.visible=!!N.L.noche;N.S.add(k.m.G,k.m.sg)});orden=ord.slice()}

// ---------- Entrada ----------
const T={},toc={};
addEventListener('keydown',e=>{if(e.target.tagName==='SELECT')return;if(!e.repeat){T[e.code]=1;if(['ShiftLeft','ShiftRight','KeyE','Enter'].includes(e.code))G.usar=true;if(e.code==='Escape'&&corriendo())$('pausa').click()}if(corriendo()&&/Arrow|Space/.test(e.code))e.preventDefault()});
addEventListener('keyup',e=>{T[e.code]=0});addEventListener('blur',()=>{for(const k in T)T[k]=0;for(const k in toc)toc[k]=0});addEventListener('contextmenu',e=>e.preventDefault());
for(const id of['bi','bd','bf','bo','bk']){const b=$(id),f=v=>e=>{e.preventDefault();toc[id]=v;b.classList.toggle('on',!!v);if(v&&id==='bo')G.usar=true};b.addEventListener('pointerdown',f(1));for(const x of['pointerup','pointercancel','lostpointercapture'])b.addEventListener(x,f(0));
  // deslizar el pulgar de una flecha a la otra
  if(id==='bi'||id==='bd'){b.addEventListener('pointerdown',e=>b.setPointerCapture(e.pointerId));b.addEventListener('pointermove',e=>{if(!toc.bi&&!toc.bd)return;const m=($('bi').getBoundingClientRect().right+$('bd').getBoundingClientRect().left)/2,d=e.clientX>m;toc.bd=+d;toc.bi=+!d;$('bd').classList.toggle('on',d);$('bi').classList.toggle('on',!d)});b.addEventListener('pointerup',()=>{toc.bi=toc.bd=0;$('bi').classList.remove('on');$('bd').classList.remove('on')})}}
let tactil=celu,padU=0;
function leer(){const i={st:0,ac:0,br:0,dr:0};if(T.ArrowLeft||T.KeyA||toc.bi)i.st-=1;if(T.ArrowRight||T.KeyD||toc.bd)i.st+=1;i.ac=T.ArrowUp||T.KeyW||tactil?1:0;i.br=T.ArrowDown||T.KeyS||toc.bf?1:0;i.dr=T.Space||toc.bk?1:0;
  let pads=[];try{pads=navigator.getGamepads?.()||[]}catch(e){}for(const g of pads){if(!g)continue;const b=n=>g.buttons[n]?.pressed;if(Math.abs(g.axes[0])>.15)i.st=g.axes[0];if(b(14))i.st=-1;if(b(15))i.st=1;if(b(0)||b(7))i.ac=1;if(b(1)||b(6))i.br=1;if(b(5)||b(4))i.dr=1;const u=b(2)||b(3);if(u&&!padU)G.usar=true;padU=u}
  if(i.br)i.ac=0;return i}

// ---------- Física ----------
const pr={};
function golpear(k){if(k.spin>0||k.mate>0)return false;k.spin=1.15;k.der=0;k.carga=0;k.boost=0;if(k.id===yoCh){Son.fx('golpe');navigator.vibrate?.(180)}return true}
function mover(k,inp,dt,tope){
  const P=N.P;k.boost=Math.max(0,k.boost-dt);k.mate=Math.max(0,k.mate-dt);k.lento=Math.max(0,k.lento-dt);
  let max=30*tope;const fuera=Math.abs(k.lat)>P.hw+.7&&!k.aire;
  if(k.lento>0&&k.mate<=0)max*=.6;if(fuera&&k.boost<=0&&k.mate<=0)max=Math.min(max,15);if(k.mate>0)max*=1.2;if(k.boost>0)max=42;
  k.fuera=fuera;k.st=lerp(k.st,inp.st,1-Math.exp(-dt*(Math.abs(inp.st)>Math.abs(k.st)?9:14)));
  if(k.spin>0){k.spin-=dt;k.spd*=Math.exp(-dt*2.6)}
  else if(inp.ac||k.boost>0)k.spd+=(max-k.spd)*(k.spd>max?2.2:k.boost>0?4:.95)*dt;
  else if(inp.br)k.spd=k.spd>0?Math.max(0,k.spd-34*dt)-.01:Math.max(-8,k.spd-12*dt);
  else k.spd*=Math.exp(-dt*.9);
  // derrape con mini-turbo
  if(k.spin<=0&&inp.dr&&!k.der&&Math.abs(k.st)>.35&&k.spd>14&&!k.aire){k.der=Math.sign(k.st);k.carga=0;k.salta=.2}
  if(k.der){const a=k.st*k.der;k.carga+=dt*(a>0?1.15:.55);if(!inp.dr||k.spd<10||k.spin>0){if(k.carga>.8&&k.spin<=0){k.boost=Math.max(k.boost,k.carga>1.9?1.3:.65);if(k.id===yoCh)Son.fx('mini')}k.der=0;k.carga=0}}
  const v=Math.abs(k.spd),gr=clamp(v/9,0,1)*(1-.22*clamp((v-20)/22,0,1));
  let w=k.der?k.der*(1.32+k.st*k.der*.78):k.st*1.55;if(k.spin>0)w=0;k.ang-=w*gr*dt*(k.spd<0?-1:1);
  if(k.der){k.x+=Math.cos(k.ang)*k.der*v*.13*dt;k.z-=Math.sin(k.ang)*k.der*v*.13*dt}
  k.x+=Math.sin(k.ang)*k.spd*dt;k.z+=Math.cos(k.ang)*k.spd*dt;
  P.proj(k.x,k.z,k.i,pr);k.i=pr.i;let d=pr.s-k.s;if(d>P.len/2)d-=P.len;if(d<-P.len/2)d+=P.len;k.prog+=d;k.s=pr.s;k.lat=pr.lat;
  // muros
  const lim=P.wall-.95;if(Math.abs(k.lat)>lim){const s=Math.sign(k.lat),ex=Math.abs(k.lat)-lim,i=k.i;k.x+=P.tz[i]*s*ex;k.z-=P.tx[i]*s*ex;k.lat=s*lim;
    const ta=Math.atan2(P.tx[i],P.tz[i]),df=wrapA(k.ang-ta),hacia=-df*s; // >0: va contra el muro
    if(hacia>.02&&Math.abs(df)<Math.PI/2){if(k.spd>14&&hacia>.25){if(k.id===yoCh)Son.fx('choque');k.der=0}k.spd*=1-Math.min(.6,hacia*.55)*dt*10*.5;k.ang-=df*Math.min(1,dt*7)}else if(Math.abs(df)>=Math.PI/2)k.spd*=Math.exp(-dt*3)}
  k.suelo=pr.y;altura(k,dt);
  for(const z of N.zonas){let a=k.s-z.s;if(a>P.len/2)a-=P.len;if(a<-P.len/2)a+=P.len;if(Math.abs(a)<z.hl&&Math.abs(k.lat-z.lat)<z.hw&&k.spd>8&&!k.aire){if(z.t==='turbo'){if(k.boost<.6&&k.id===yoCh)Son.fx('turbo');k.boost=Math.max(k.boost,1)}else if(a>.3){k.vy=5+k.spd*.13;k.aire=true;k.y+=.9;k.boost=Math.max(k.boost,.5);if(k.id===yoCh)Son.fx('salto')}}}
}
function altura(k,dt){if(k.aire){k.vy-=21*dt;k.y+=k.vy*dt;if(k.y<=k.suelo){k.y=k.suelo;k.aire=false;k.vy=0}}else k.y=k.suelo;k.salta=Math.max(0,k.salta-dt)}
function chocar(){const L=orden.map(i=>karts[i]);for(let a=0;a<L.length;a++)for(let b=a+1;b<L.length;b++){const p=L[a],q=L[b],dx=q.x-p.x,dz=q.z-p.z,d=Math.hypot(dx,dz)||.01;if(d>2.1||Math.abs(p.y-q.y)>1.6)continue;const e=(2.1-d)/2,ux=dx/d,uz=dz/d;
  for(const[k,o,s]of[[p,q,-1],[q,p,1]])if(k.local){const m=o.local?1:1.6;k.x+=ux*e*s*m;k.z+=uz*e*s*m;if(o.mate>0&&k.mate<=0&&golpear(k))evento('h','',k.id)}}}

// ---------- IA ----------
function pilotar(k,dt,fin){const P=N.P,a=k.ia,o=P.pos(k.s+7+k.spd*.42,a.lat);a.t-=dt;if(a.t<0){a.t=1.2+Math.random()*2;a.lat=clamp(a.lat+(Math.random()-.5)*5,-P.hw+2,P.hw-2);
    const cj=N.cajas.find(c=>{const d=((c.s-k.s)%P.len+P.len)%P.len;return d>12&&d<60&&c.t<=0&&Math.random()<.5});if(cj&&!k.obj)a.lat=cj.lat}
  for(const m of G.medusas){const d=((m.s-k.s)%P.len+P.len)%P.len;if(d<16&&Math.abs(m.lat-a.lat)<2&&Math.random()<.2)a.lat=clamp(m.lat+(m.lat>0?-3.6:3.6),-P.hw+1.5,P.hw-1.5)}
  const df=wrapA(Math.atan2(o.x-k.x,o.z-k.z)-k.ang),st=clamp(-df*3,-1,1);
  if(!fin&&k.obj&&k.rul<=0){a.usa-=dt;if(a.usa<0){a.usa=1.5+Math.random()*4;usar(k)}}
  return{st,ac:1,br:0,dr:0,lento:Math.abs(df)>.55}}
function topeIA(k){const dif=[.88,.955,1.01][rs?.dif??1];let ref=-1e9;for(const i of orden){const o=karts[i];if(rs?.own&&rs.own[i]!=='bot')ref=Math.max(ref,o.prog)}const g=ref>-1e8?clamp((ref-k.prog)/160,-.09,.07):0;return k.ia.hab*dif+g}

// ---------- Objetos ----------
function sorteo(k){const p=orden.indexOf(k.id),r=Math.random();const t=p===0?[['aguaviva',.5],['alfajor',.9],['pelota',1]]:p<3?[['alfajor',.34],['pelota',.68],['aguaviva',.84],['mate',.96],['sudestada',1]]:[['alfajor',.34],['pelota',.58],['mate',.82],['sudestada',1]];return t.find(x=>r<x[1])[0]}
function usar(k){const o=k.obj;if(!o||k.rul>0||k.spin>0)return;k.obj=null;const mio=k.id===yoCh,id=k.id+(evS+1);
  if(o==='alfajor'){k.boost=1.7;if(mio)Son.fx('turbo')}
  if(o==='mate'){k.mate=6;if(mio)Son.fx('mate')}
  if(o==='pelota'){evento('p',id,k.id,+(k.s+3).toFixed(1),+k.lat.toFixed(1))}
  if(o==='aguaviva'){evento('a',id,k.id,+(((k.s-3.4)%N.P.len+N.P.len)%N.P.len).toFixed(1),+k.lat.toFixed(1))}
  if(o==='sudestada')evento('s','',k.id)}
function evento(...e){evL.push([++evS,...e]);evL=evL.slice(-14);Red.poner({ev:{n:G.n,l:evL}});aplicar(e)}
const geoP=(()=>{const g=new THREE.SphereGeometry(.85,12,8).toNonIndexed(),c=[],C=['#fff','#e4573d','#ffcb2e','#2f86c1'].map(x=>new THREE.Color(x)),p=g.attributes.position;for(let i=0;i<p.count;i+=3){const a=Math.atan2(p.getZ(i)+p.getZ(i+1)+p.getZ(i+2),p.getX(i)+p.getX(i+1)+p.getX(i+2)),k=C[Math.floor((a/TAU+.5)*7.99)%4];for(let j=0;j<3;j++)c.push(k.r,k.g,k.b)}g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));return g})();
const geoA=(()=>{const g=new Geo();g.add(new THREE.SphereGeometry(1,12,6,0,TAU,0,Math.PI/2).toNonIndexed(),0,.45,0,1,.85,1,'#e07abf');for(let i=0;i<7;i++){const a=i/7*TAU;g.box(Math.cos(a)*.7,0,Math.sin(a)*.7,.16,.5,.16,'#f7b9dd')}return g.mesh(matVC).geometry})(),matA=new THREE.MeshLambertMaterial({vertexColors:true,transparent:true,opacity:.85,emissive:'#702050',emissiveIntensity:.5});
function aplicar(e){const[t,id,ch,a,b]=e;if(!N)return;
  if(t==='b'){const c=N.cajas[id];if(c){c.t=4;for(let i=0;i<8;i++)chispa(c.m.position.x,c.y,c.m.position.z,(Math.random()-.5)*8,Math.random()*5,(Math.random()-.5)*8,.7,.42,['#ffcf3f','#ff7a4d','#2fb5e0'][i%3])}}
  if(t==='p'&&PERS[ch]&&isFinite(a)&&isFinite(b)){const m=new THREE.Mesh(geoP,mPint);m.userData.comun=true;N.S.add(m);G.pelotas.push({id,ch,s:a,lat:b,t:0,m,pr:karts[ch].prog});if(ch===yoCh)Son.fx('tirar')}
  if(t==='a'&&PERS[ch]&&isFinite(a)&&isFinite(b)){const o=N.P.pos(a,b),m=new THREE.Mesh(geoA,matA);m.userData.comun=true;m.position.set(o.x,o.y,o.z);N.S.add(m);G.medusas.push({id,ch,s:a,lat:b,t:0,m});if(G.medusas.length>16)N.S.remove(G.medusas.shift().m)}
  if(t==='h'){for(const l of[G.pelotas,G.medusas]){const i=l.findIndex(o=>o.id===id);if(i>=0){N.S.remove(l[i].m);l.splice(i,1)}}const k=karts[ch];if(k)for(let i=0;i<12;i++)chispa(k.x,k.y+1,k.z,(Math.random()-.5)*10,3+Math.random()*4,(Math.random()-.5)*10,.8,.45,['#fff','#ffd23f','#ff7a4d'][i%3])}
  if(t==='s'){for(const i of orden){const k=karts[i];if(i!==ch&&k.local&&k.mate<=0&&!k.fin)k.lento=3.2}Son.fx('tormenta');G.rayo=.5;if(PERS[ch])aviso(ch===yoCh?'¡Mandaste la sudestada!':'¡Sudestada de '+PERS[ch].n+'!')}}
const dS=(a,b)=>{const l=N.P.len;let d=(a-b)%l;if(d>l/2)d-=l;if(d<-l/2)d+=l;return d};
function objetos(dt){
  for(let j=G.pelotas.length-1;j>=0;j--){const o=G.pelotas[j];o.t+=dt;o.s+=50*dt;let b=null,bd=55;for(const i of orden){if(i===o.ch)continue;const k=karts[i],d=dS(k.s,o.s);if(d>-1&&d<bd&&!k.fin){bd=d;b=k}}
    if(b)o.lat+=clamp(b.lat-o.lat,-9*dt,9*dt);const q=N.P.pos(o.s,o.lat);o.m.position.set(q.x,q.y+.85+Math.abs(Math.sin(o.t*9))*.5,q.z);o.m.rotation.set(o.t*12,q.a,0,'YXZ');
    let fuera=o.t>4.2;for(const i of orden){const k=karts[i];if(i!==o.ch&&k.local&&!k.fin&&Math.abs(dS(k.s,o.s))<2&&Math.abs(k.lat-o.lat)<1.7&&k.y-q.y<2){golpear(k);evento('h',o.id,i);fuera=false;break}}
    if(fuera){N.S.remove(o.m);G.pelotas.splice(j,1)}}
  for(const o of G.medusas.slice()){o.t+=dt;o.m.scale.set(1+Math.sin(o.t*4)*.08,1-Math.sin(o.t*4)*.12,1+Math.sin(o.t*4)*.08);for(const i of orden){const k=karts[i];if(!k.local||k.aire||(i===o.ch&&o.t<1.2))continue;if(Math.abs(dS(k.s,o.s))<1.6&&Math.abs(k.lat-o.lat)<1.6){golpear(k);evento('h',o.id,i);break}}}
  for(let c=0;c<N.cajas.length;c++){const q=N.cajas[c];if(q.t>0)continue;for(const i of orden){const k=karts[i];if(k.local&&Math.abs(dS(k.s,q.s))<1.8&&Math.abs(k.lat-q.lat)<1.7&&k.y-q.y<1.4){evento('b',c);if(!k.obj&&!k.fin){k.obj=sorteo(k);k.rul=1.1;k.ia.usa=1.5+Math.random()*4;if(i===yoCh)Son.fx('caja')}break}}}}

// ---------- Red ⇄ karts ----------
const esperando=()=>G.fase==='espera'||G.fase==='cuenta', corriendo=()=>['cuenta','carrera','llegue'].includes(G.fase);
function anfitrion(){let b=null;for(const[i,p]of Red.todos())if(typeof p.t==='number'&&(!b||p.t<b[1]||(p.t===b[1]&&i<b[0])))b=[i,p.t];return b?b[0]:Red.yo}
const num=a=>Array.isArray(a)&&a.length>=9&&a.every(Number.isFinite);
function empacar(){const k={};for(const i of orden){const q=karts[i];if(q.local)k[i]=[q.x.toFixed(2),q.z.toFixed(2),wrapA(q.ang).toFixed(3),q.spd.toFixed(1),q.prog.toFixed(1),(q.der?(q.der>0?1:32):0)|(q.boost>0?2:0)|(q.spin>0?4:0)|(q.mate>0?8:0)|(q.lento>0?16:0),q.fin.toFixed(2),(q.y-q.suelo).toFixed(2),q.st.toFixed(2)].map(Number)}Red.poner({st:{n:G.n,k}})}
function recibir(){for(const[i,p]of Red.otros){
    if(p.st?.n===G.n&&p.st.k&&rs?.own)for(const ch in p.st.k){const k=karts[ch],a=p.st.k[ch];if(!k||k.local||k.net===a||!num(a))continue;if(rs.own[ch]!==i&&rs.own[ch]!=='bot')continue;k.net=a;k.netT=performance.now()}
    if(p.ev?.n===G.n&&Array.isArray(p.ev.l)&&orden.length&&G.fase!=='menu')for(const e of p.ev.l)if(Array.isArray(e)&&e[0]>(vistos[i]||0)){vistos[i]=e[0];aplicar(e.slice(1))}}}
function remoto(k,dt){const a=k.net;if(!a)return;const e=Math.min((performance.now()-k.netT)/1000,.8);const[x,z,g,v,pg,f,fin,al,st]=a;const tx=x+Math.sin(g)*v*e,tz=z+Math.cos(g)*v*e,q=1-Math.exp(-dt*11);
  if(Math.hypot(tx-k.x,tz-k.z)>18){k.x=tx;k.z=tz;N.P.proj(k.x,k.z,N.P.near(k.x,k.z)[0],pr);k.i=pr.i}
  k.x+=(tx-k.x)*q;k.z+=(tz-k.z)*q;k.ang+=wrapA(g-k.ang)*q;k.spd=v;k.prog=pg+v*e;k.st=st;k.der=f&1?1:f&32?-1:0;k.boost=f&2?.2:0;k.spin=f&4?Math.max(.01,k.spin>0?k.spin-dt:1.15):0;k.mate=f&8?.2:0;k.lento=f&16?.2:0;if(fin>0)k.fin=fin;
  N.P.proj(k.x,k.z,k.i,pr);k.i=pr.i;k.s=pr.s;k.lat=pr.lat;k.suelo=pr.y;k.y=pr.y+al}
function posiciones(){orden.sort((a,b)=>{const p=karts[a],q=karts[b];return p.fin&&q.fin?p.fin-q.fin:p.fin?-1:q.fin?1:q.prog-p.prog})}
const pubRs=()=>Red.poner({rs:miRs});
function largar(copa,dif,sigue){ // solo anfitrión
  const own={},pts=sigue?miRs.pts:{};for(const i of IDS){own[i]='bot';pts[i]=pts[i]||0}for(const[i,p]of Red.todos())if(PERS[p.ch]&&own[p.ch]==='bot')own[p.ch]=i;
  let gr=IDS.slice();if(sigue)gr.sort((a,b)=>pts[a]-pts[b]);else{gr.sort(()=>Math.random()-.5);gr.sort((a,b)=>(own[a]!=='bot')-(own[b]!=='bot'))}
  const ca=sigue?miRs.copa:copa,ix=sigue?miRs.ix+1:0;miRs={n:Date.now()%1e9,ph:'race',copa:ca,ix,lv:ca[ix],own,pts,gr,dif:sigue?miRs.dif:dif,t0:0};pubRs()}
const ordenar5=l=>Array.isArray(l)&&l.length===5&&IDS.every(i=>l.includes(i));
let esperaD=0,cierre=0,ticU=performance.now();
function tic(){ // 10 veces por segundo
  if(G.fase==='menu'||G.fase==='carga')return;
  const ah=performance.now();if(ah-ticU>6000&&Red.modo!=='solo'){let t=Date.now();for(const p of Red.otros.values())if(typeof p.t==='number')t=Math.max(t,p.t+1);ultRs=miRs||ultRs;miRs=null;Red.poner({t,rs:null})}ticU=ah;
  const h=anfitrion();anfi=h===Red.yo;
  if(anfi){if(!miRs){miRs=ultRs?JSON.parse(JSON.stringify(ultRs)):{n:0,ph:'lobby',pts:{}};pubRs()}rs=miRs}
  else{if(miRs){miRs=null;Red.poner({rs:null})}const q=Red.otros.get(h)?.rs;if(q&&typeof q==='object'){rs=ultRs=q}}
  if(!rs)return;
  if(anfi&&rs.own&&rs.ph==='race'){for(const i of IDS)if(rs.own[i]!=='bot'&&rs.own[i]!==Red.yo&&!Red.otros.has(rs.own[i])){rs.own[i]='bot';pubRs()}else if(rs.own[i]==='bot'&&!karts[i]?.fin)for(const[q,p]of Red.otros)if(p.ch===i&&p.st?.n===rs.n){rs.own[i]=q;pubRs()}}
  if(rs.ph==='race'&&rs.n!==G.n&&rs.own&&NIVELES[rs.lv]&&ordenar5(rs.gr)&&Object.values(rs.own).includes(Red.yo)&&G.fase!=='cargando'){empezar();return}
  if(rs.ph==='race'&&rs.n===G.n)for(const i of orden){const d=rs.own[i],l=d===Red.yo||(d==='bot'&&anfi);karts[i].local=l}
  if(G.fase==='espera'){if(anfi&&!rs.go){const f=Object.values(rs.own).filter(o=>o!=='bot'&&o!==Red.yo&&Red.otros.get(o)?.rd!==rs.n);if(!f.length||performance.now()-esperaD>15000){rs.go=1;pubRs()}}
    if(rs.go){G.fase='cuenta';G.t=-3.6;G.ult=4;msj('');$('carga').hidden=true}}
  if(anfi&&rs.ph==='race'&&rs.n===G.n&&(G.fase==='carrera'||G.fase==='llegue')){
    const hum=IDS.filter(i=>rs.own[i]!=='bot'),L=IDS.map(i=>karts[i]),f=hum.filter(i=>karts[i].fin);if(f.length&&!cierre)cierre=G.t;
    if(L.every(k=>k.fin)||(cierre&&(G.t-cierre>45||(f.length===hum.length&&G.t-Math.max(...f.map(i=>karts[i].fin))>9)))){posiciones();const ord=orden.map((i,j)=>{rs.pts[i]+=PTS[j];return[i,karts[i].fin]});rs.ord=ord;rs.ph='res';pubRs()}}
  if(rs.ph==='res'&&rs.n===G.n&&G.fase!=='res'&&G.fase!=='podio')resultados();
  if(rs.ph==='fin'&&G.fase!=='podio')podio();
  if(rs.ph==='lobby'&&G.fase!=='lobby'&&Red.modo!=='solo')irLobby();
  if(G.fase==='lobby')pintarLobby();
}
function empezar(){G.fase='cargando';G.n=rs.n;G.lv=rs.lv;const L=NIVELES[rs.lv];ver('carga');$('cn').textContent=L.n;$('cs').textContent=L.sub;Son.motor(0,false);
  setTimeout(()=>{cargarNivel(rs.lv);evL=[];evS=0;vistos={};cierre=0;grilla(rs.gr);for(const i of orden)karts[i].local=rs.own[i]===Red.yo||(rs.own[i]==='bot'&&anfi);Red.poner({rd:G.n,ev:null,st:null});
    camI=true;Son.tema=L.musica;Son.paso=0;Son.rapido=false;G.usar=false;ver('hud');$('carga').hidden=false;$('cs').textContent='Esperando al resto de la familia…';if(Red.modo==='solo')$('carga').hidden=true;$('tac').hidden=!tactil;aviso('');esperaD=performance.now();G.fase='espera'},90)}

// ---------- Pantallas ----------
function ver(...l){for(const s of['menu','lobby','info','res','carga','hud'])$(s).hidden=!l.includes(s);document.body.classList.toggle('jugando',l.includes('hud'))}
let avT=0;function aviso(t,d=2.2){$('avi').textContent=t;avT=d}function msj(t){$('msj').textContent=t}
const opc=()=>'<option value="copa">Copa Mar del Plata (5 circuitos)</option>'+NIVELES.map((l,i)=>`<option value="${i}">${i+1}. ${l.n}</option>`).join('');$('copa').innerHTML=$('lcopa').innerHTML=opc();
const listaCopa=v=>v==='copa'?NIVELES.map((_,i)=>i):[+v];
function tarjetas(el,sel,quien,fn){if(!el.children.length){el.innerHTML=IDS.map(i=>`<button class="p" data-i="${i}" style="--c:${PERS[i].c}"><img alt="" src="${CARAS[i].src}"><i hidden></i><b>${PERS[i].n}</b></button>`).join('');el.onclick=e=>{const b=e.target.closest('.p');if(b)fn(b.dataset.i)}}
  for(const b of el.children){const i=b.dataset.i,q=quien(i);b.setAttribute('aria-pressed',i===sel);b.classList.toggle('oc',!!q);const t=b.querySelector('i');t.hidden=!q;if(t.textContent!==q)t.textContent=q||''}}
function elegir(i){yoCh=i;try{localStorage.setItem('mdk-ch',i)}catch(e){}Son.fx('ui')}
function pintarMenu(){tarjetas($('elige'),yoCh,()=>'',i=>{Son.iniciar();elegir(i);pintarMenu()})}
function menu(){Red.salir();rs=miRs=ultRs=null;G.n=0;msj('');aviso('');Son.motor(0,false);ver('menu');pintarMenu();G.fase='menu';grilla(IDS.slice().sort(()=>Math.random()-.5));G.t=0;camI=true}
async function pantalla(){tactil=tactil||celu;if(!celu)return;try{await document.documentElement.requestFullscreen?.()}catch(e){}try{await screen.orientation?.lock?.('landscape')}catch(e){}try{G.wl=await navigator.wakeLock?.request('screen')}catch(e){}}
addEventListener('pointerdown',e=>{if(e.pointerType==='touch'&&!tactil){tactil=true;if(corriendo())$('tac').hidden=false}});
$('solo').onclick=async()=>{Son.iniciar();Son.fx('ui');pantalla();await Red.entrar('solo');Red.poner({g:1,t:1,ch:yoCh});miRs={n:0,ph:'lobby',pts:{}};G.fase='previa';largar(listaCopa($('copa').value),+$('dif').value);tic()};
let medio;
$('familia').onclick=async()=>{Son.iniciar();Son.fx('ui');const b=$('familia');b.disabled=true;b.textContent='Conectando…';
  try{medio=await deteccion||await(deteccion=Red.detectar());if(!medio)return info('red');pantalla();await Red.entrar(medio,IDS.indexOf(yoCh)+1);
    // Quien se acaba de desconectar tarda unos segundos en desaparecer
    for(let i=0;i<20&&Red.otros.size>=5;i++)await new Promise(r=>setTimeout(r,500));let t=Date.now();for(const p of Red.otros.values())if(p.t>=t||typeof p.t==='number')t=Math.max(t,p.t+1);if(Red.otros.size>=5){Red.salir();return info('llena')}
    const oc=[...Red.otros.values()].map(p=>p.ch);Red.poner({g:1,t,ch:oc.includes(yoCh)?IDS.find(i=>!oc.includes(i))||null:yoCh});yoCh=Red.mio.ch||yoCh;irLobby()}
  catch(e){console.warn(e);Red.salir();info(e.message==='llena'?'llena':'fallo')}finally{b.disabled=false;b.textContent='Jugar en familia'}};
Red.alCaer=()=>{if(G.fase==='menu')return;menu();info('corte')};
function irLobby(){G.fase='lobby';G.n=0;msj('');aviso('');Son.motor(0,false);ver('lobby');pintarLobby()}
function pintarLobby(){const mio=Red.mio;for(const p of Red.otros.values())if(p.ch&&p.ch===mio.ch&&p.t<mio.t){Red.poner({ch:null});break}
  const de=i=>{if(mio.ch===i)return'Vos';for(const p of Red.otros.values())if(p.ch===i)return'Listo';return''};
  tarjetas($('lpers'),mio.ch,de,i=>{if([...Red.otros.values()].some(p=>p.ch===i))return;elegir(i);Red.poner({ch:i});pintarLobby()});
  const n=Red.otros.size+1,cur=rs?.ph==='race'||rs?.ph==='res';
  const tx=cur&&!anfi?'Hay una carrera en curso: entrás en la próxima.':(n===1?'Estás en la sala. Esperando que se sume la familia; los lugares libres los corre la computadora.':`Hay ${n} jugadores en la sala. Los lugares libres los corre la computadora.`)+(anfi?'':' Larga quien abrió la sala.');
  if($('linfo').textContent!==tx)$('linfo').textContent=tx;
  $('compartir').hidden=Red.modo!=='link';
  for(const i of['lcopa','ldif','largar'])$(i).hidden=!anfi;$('largar').disabled=!mio.ch}
$('largar').onclick=()=>{Son.fx('ui');if(!anfi)return;largar(listaCopa($('lcopa').value),+$('ldif').value);tic()};
document.querySelectorAll('[data-salir]').forEach(b=>b.onclick=()=>{Son.fx('ui');menu()});
$('pausa').onclick=()=>{info('pausa')};
let volver='menu';
function info(k){const ctl=`<p><b>Computadora:</b> flechas o WASD para manejar, barra espaciadora para derrapar, Shift o E para usar el objeto. También funciona con joystick.</p><p><b>Celular:</b> el kart acelera solo. Flechas a la izquierda, Derrape y Objeto a la derecha.</p><p><b>Truco:</b> mantené el derrape en la curva hasta que salten chispas y soltalo: te da un mini-turbo. Naranja rinde más que celeste.</p>`;
  $('itxt').innerHTML={ayuda:'<h2>Cómo se juega</h2>'+ctl+`<p>${Object.keys(SVG).map(o=>`<span style="display:inline-flex;align-items:center;gap:6px;margin:0 14px 6px 0"><span style="width:34px;height:34px">${SVG[o]}</span>${NOMOBJ[o]}</span>`).join('')}</p><p>Puntos por carrera: 10, 7, 5, 3 y 1.</p>`,
    pausa:'<h2>Carrera en curso</h2>'+ctl,red:'<h2>No se puede conectar</h2><p>Desde acá podés correr solo. Para jugar en familia, abrí el link familiar completo en el navegador del celular.</p>',copiado:'<h2>Link copiado</h2><p>Pegalo en el grupo de la familia. Quien lo abra entra al mismo juego y a la misma sala.</p><p>Compartilo solo con la familia: el link trae la clave de las fotos.</p>',app:'<h2>Instalar como app</h2><p><b>iPhone:</b> abrí el link en Safari, tocá Compartir y después “Agregar a inicio”.</p><p><b>Android:</b> abrí el link en Chrome, tocá los tres puntitos y después “Agregar a la pantalla principal” o “Instalar app”.</p>',
    llena:'<h2>Sala llena</h2><p>Ya hay cinco corredores conectados.</p>',fallo:'<h2>No se pudo conectar</h2><p>Revisá que haya internet y probá de nuevo. Si alguien no aparece en la sala, conéctense todos al mismo WiFi.</p>',corte:'<h2>Se cortó la conexión</h2><p>Volvé a tocar “Jugar en familia” para entrar otra vez a la sala.</p>'}[k];
  const p=k==='pausa';volver=p;$('info').hidden=false;$('icerrar').textContent=p?'Seguir corriendo':'Listo';let s=$('isalir');if(!s){s=document.createElement('button');s.id='isalir';s.className='txt';s.textContent='Abandonar y salir al menú';s.onclick=menu;$('icerrar').after(s)}s.hidden=!p;if(p&&Red.modo==='solo')G.pausa=true}
$('icerrar').onclick=()=>{$('info').hidden=true;G.pausa=false};$('ayuda').onclick=()=>{Son.iniciar();info('ayuda')};
const tie=t=>t?`${t/60|0}:${(t%60).toFixed(1).padStart(4,'0')}`:'sin llegar';
function resultados(){if(!Array.isArray(rs.ord))return;document.querySelector('#res [data-salir]').hidden=false;G.fase='res';Son.motor(0,false);ver('res');const u=rs.ix+1>=rs.copa.length;$('rtit').textContent=NIVELES[rs.lv].n;
  $('rcont').innerHTML='<ol class="tabla">'+rs.ord.filter(o=>PERS[o[0]]).map(([i,t],j)=>`<li class="${i===yoCh?'yo':''}"><span class="d">${j+1}</span><img alt="" src="${CARAS[i].src}"><span>${PERS[i].n}</span><span class="tie">${tie(+t)}</span><span class="d mas">+${PTS[j]}</span><span class="d">${+rs.pts[i]||0}</span></li>`).join('')+'</ol>';
  $('sig').textContent=u?(rs.copa.length>1?'Ver el podio':'Terminar'):'Siguiente: '+NIVELES[rs.copa[rs.ix+1]].n;$('sig').hidden=!anfi;$('resp').textContent=anfi?'':'Esperando a quien abrió la sala…'}
function podio(){G.fase='podio';ver('res');document.querySelector('#res [data-salir]').hidden=Red.modo==='solo';Son.fx('fin');const l=IDS.slice().sort((a,b)=>(+rs.pts[b]||0)-(+rs.pts[a]||0));$('rtit').textContent=`¡${PERS[l[0]].n} gana la Copa Mar del Plata!`;
  $('rcont').innerHTML='<div class="podio">'+[1,0,2].map(p=>`<div><img alt="" src="${CARAS[l[p]].src}"><span style="--c:${PERS[l[p]].c};height:${[104,82,64][p]}px">${p+1}.º ${PERS[l[p]].n}<br>${+rs.pts[l[p]]||0} puntos</span></div>`).join('')+'</div><p style="text-align:center">'+l.slice(3).map((i,j)=>`${j+4}.º ${PERS[i].n}, ${+rs.pts[i]||0} puntos`).join(' · ')+'</p>';
  $('sig').textContent=Red.modo==='solo'?'Volver al menú':'Volver a la sala';$('sig').hidden=!anfi;$('resp').textContent=anfi?'':'Esperando a quien abrió la sala…'}
$('sig').onclick=()=>{Son.fx('ui');if(!anfi||!miRs)return;const fin=()=>{if(Red.modo==='solo')return menu();miRs={n:0,ph:'lobby',pts:{}};pubRs()};
  if(G.fase==='podio')return fin(),tic();if(rs.ix+1<rs.copa.length){largar(null,0,true)}else if(rs.copa.length>1){miRs.ph='fin';pubRs()}else fin();tic()};

// ---------- HUD ----------
let mapT;function mapa(){const P=N.P;let a=1e9,b=-1e9,c=1e9,d=-1e9;for(let i=0;i<P.N;i++){a=Math.min(a,P.x[i]);b=Math.max(b,P.x[i]);c=Math.min(c,P.z[i]);d=Math.max(d,P.z[i])}const e=Math.min(340/(b-a),260/(d-c));mapT={f:(x,z)=>[380-(20+(x-a)*e+(340-(b-a)*e)/2),280-(z-c)*e-(260-(d-c)*e)/2]}
  mapT.p=new Path2D();for(let i=0;i<P.N;i+=2)mapT.p[i?'lineTo':'moveTo'](...mapT.f(P.x[i],P.z[i]));mapT.p.closePath()}
const imgs={};function pintarMapa(){const c=$('mapa').getContext('2d');c.clearRect(0,0,380,300);c.lineJoin='round';c.strokeStyle='#0a2c40cc';c.lineWidth=20;c.stroke(mapT.p);c.strokeStyle='#fff';c.lineWidth=10;c.stroke(mapT.p);const o=mapT.f(N.P.x[0],N.P.z[0]);c.fillStyle='#e4573d';c.fillRect(o[0]-5,o[1]-11,10,22);
  for(const i of orden.slice().reverse().sort((a,b)=>(a===yoCh)-(b===yoCh))){const k=karts[i],[x,y]=mapT.f(k.x,k.z),r=i===yoCh?17:12;c.beginPath();c.arc(x,y,r,0,TAU);c.fillStyle=PERS[i].c;c.fill();c.lineWidth=i===yoCh?6:4;c.strokeStyle=i===yoCh?'#ffcb2e':'#fff';c.stroke()}}
let lisA='',objA='';
function hud(){const k=karts[yoCh];posiciones();const p=orden.indexOf(yoCh)+1;$('pos').innerHTML=`${p}<small>.º</small>`;$('vta').textContent=`Vuelta ${clamp(Math.floor(k.prog/N.P.len)+1,1,VUELTAS)} de ${VUELTAS}`;$('tpo').textContent=tie(Math.max(k.fin||G.t,.01));
  const l=orden.join();if(l!==lisA){lisA=l;$('lista').innerHTML=orden.map((i,j)=>`<span class="${i===yoCh?'yo':''}">${j+1}<img alt="" src="${CARAS[i].src}"><b>${PERS[i].n}</b></span>`).join('')}
  const o=k.obj?(k.rul>0?Object.keys(SVG)[(k.rul*14|0)%5]:k.obj):'';if(o!==objA){objA=o;$('obj').hidden=!o;$('obj').innerHTML=SVG[o]||''}pintarMapa()}

// ---------- Bucle ----------
let camI=true;const cP=new V3(),cL=new V3(),v1=new V3(),v2=new V3();let camA=0;
function camara(dt,t){
  if(G.fase==='menu'||G.fase==='lobby'||G.fase==='carga'||G.fase==='res'||G.fase==='podio'){const k=karts[orden[1]]||karts[yoCh];if(!k)return;const a=t*.16;v1.set(k.x+Math.sin(a)*11,k.y+4.2,k.z+Math.cos(a)*11);v2.set(k.x,k.y+(G.fase==='menu'?.6:1.4),k.z);const q=camI?1:1-Math.exp(-dt*3);cP.lerp(v1,q);cL.lerp(v2,camI?1:1-Math.exp(-dt*6));camI=false;cam.fov=lerp(cam.fov,fovB-8,.1)}
  else{const k=karts[yoCh];if(k.fin&&G.t-k.fin>1){const a=t*.5;v1.set(k.x+Math.sin(a)*8,k.y+3,k.z+Math.cos(a)*8)}
    else{const ob=k.ang-(k.der?k.der*.2:0);camA=camI?ob:camA+wrapA(ob-camA)*(1-Math.exp(-dt*6.5));let D=7.4,Hh=4.15;if(G.t<-1.6){const e=smooth((-1.6-G.t)/2);D+=e*9;Hh+=e*5}const at=T.KeyC?-1:1;v1.set(k.x-Math.sin(camA)*D*at,k.y+Hh,k.z-Math.cos(camA)*D*at)}
    v2.set(k.x+Math.sin(k.ang)*4.5*(k.fin||T.KeyC?0:1),k.y+1.75,k.z+Math.cos(k.ang)*4.5*(k.fin||T.KeyC?0:1));
    if(camI){cP.copy(v1);cL.copy(v2);camI=false}else{cP.x=lerp(cP.x,v1.x,1-Math.exp(-dt*16));cP.z=lerp(cP.z,v1.z,1-Math.exp(-dt*16));cP.y=lerp(cP.y,v1.y,1-Math.exp(-dt*7));cL.lerp(v2,1-Math.exp(-dt*16))}
    cam.fov=lerp(cam.fov,fovB+(k.boost>0?13:0)+clamp(k.spd,0,30)*.12,1-Math.exp(-dt*6))}
  cam.position.copy(cP);cam.lookAt(cL);cam.updateProjectionMatrix()}
function dibujarKarts(dt,t){for(const i of orden){const k=karts[i],m=k.m,P=N.P;m.G.position.set(k.x,k.y,k.z);const a=(P.i,(P.y[(k.i+2)%P.N]-P.y[(k.i-2+P.N)%P.N])/(4*P.ds)),rel=Math.cos(k.ang-Math.atan2(P.tx[k.i],P.tz[k.i]));
    m.b.rotation.set(-Math.atan(a*rel)+(k.aire?-.12:0),k.ang-k.der*.42+(k.spin>0?k.spin*11:0),k.st*(k.der?.09:.04),'YXZ');m.b.position.y=(k.salta>0?Math.sin(k.salta/.2*Math.PI)*.35:0)+Math.sin(t*38+k.x)*.012*Math.min(1,k.spd/9);
    m.rueda+=k.spd*dt/.36;m.ru.forEach((r,j)=>{r.rotation.y=j<2?-k.st*.42:0;r.children[0].rotation.x=m.rueda});m.sp.material.rotation=k.st*.1*(Math.abs(wrapA(k.ang-Math.atan2(k.x-cP.x,k.z-cP.z)))<1.5?-1:1);
    m.so.position.y=k.suelo-k.y+.06;m.so.rotation.z=k.ang;m.es.visible=k.mate>0;m.es.material.uniforms.t.value=t;const e=k.lento>0?.72:1;m.b.scale.setScalar(lerp(m.b.scale.x,e,.15));
    const sx=Math.sin(k.ang),cz=Math.cos(k.ang),J=Math.random;
    const ex=(d,w)=>[k.x-sx*d-cz*w,k.z-cz*d+sx*w];
    if(k.boost>0)for(const q of[-.52,.52]){const[x,z]=ex(2.05,q);chispa(x,k.y+.6,z,-sx*4+(J()-.5)*1.5,.4+J(),-cz*4+(J()-.5)*1.5,.24,.62,J()<.5?'#ffd23f':'#ff7a1f',1,.95);if(J()<.3)chispa(x,k.y+.6,z,-sx*2,1,-cz*2,.16,.4,'#8fe0ff',1,.9)}
    if(k.der&&k.spd>8&&!k.aire)for(const q of[-.95,.95]){const[x,z]=ex(1.1,q);if(J()<.4)chispa(x,k.y+.25,z,(J()-.5)*2,.7+J(),(J()-.5)*2,.65,.75,'#e9ecee',1,.38);if(k.carga>.8&&J()<.75)chispa(x,k.y+.15,z,(J()-.5)*6-sx*3,2.5+J()*3,(J()-.5)*6-cz*3,.38,.24,k.carga>1.9?'#ff9a2e':'#54d6ff')}
    if(k.fuera&&k.spd>8&&J()<.5){const[x,z]=ex(1.2,J()<.5?-.9:.9);chispa(x,k.y+.25,z,(J()-.5)*2,1+J(),(J()-.5)*2,.7,.9,N.L.borde,1,.5)}
    sombraKart(k)}}
// Baja o sube la resolución según lo que aguante el equipo
let qT=0,qN=0,qM=calidad;function ajustar(dt){if(document.hidden||dt>.099){qT=qN=0;return}qT+=dt;qN++;if(qT<2.5)return;const f=qN/qT;qT=qN=0;let c=calidad;if(f<42)c=Math.max(.75,calidad*.84);else if(f>57&&calidad<qM)c=Math.min(qM,calidad*1.08);if(Math.abs(c-calidad)>.02){if(c<calidad&&f<30)qM=Math.max(c,.75);calidad=c;R.setPixelRatio(c);medir()}}
let ac=0,ant=0,hT=0,tT=0,nT=0;const PASO=1/60;
function paso(dt){
  const demo=G.fase==='menu'||G.fase==='lobby'||G.fase==='res'||G.fase==='podio',anda=demo||G.fase==='carrera'||G.fase==='llegue';
  if(G.fase==='cuenta'){G.t+=dt;const s=Math.ceil(-G.t);if(s<G.ult&&s>0&&s<=3){G.ult=s;msj(s);Son.fx('tic')}if(G.t>=0){G.fase='carrera';msj('¡Dale!');Son.fx('ya');G.msT=.9}}
  else if(G.fase==='carrera'||G.fase==='llegue')G.t+=dt;
  if(!anda)return;
  for(const i of orden){const k=karts[i];if(!demo&&!k.local){remoto(k,dt);continue}
    k.rul=Math.max(0,k.rul-dt);let inp,tope=1;
    if(!demo&&i===yoCh&&!k.fin){inp=G.inp;if(G.usar)usar(k)}
    else{inp=pilotar(k,dt,demo||k.fin);tope=demo?.8:k.fin?.6:topeIA(k);if(inp.lento)tope*=.75}
    const v0=Math.floor(k.prog/N.P.len);mover(k,inp,dt,tope);const v1=Math.floor(k.prog/N.P.len);
    if(!demo&&!k.fin&&k.prog>=VUELTAS*N.P.len){k.fin=G.t;k.obj=null;if(i===yoCh){posiciones();G.fase='llegue';const p=orden.indexOf(i)+1;msj(p===1?'¡Ganaste!':`¡Llegaste ${p}.º!`);G.msT=9;aviso('Esperando que lleguen los demás…',30);Son.fx('fin')}}
    else if(!demo&&i===yoCh&&v1>v0&&v1>(k.vM||0)&&v1>0){k.vM=v1;Son.fx('vuelta');msj(v1===VUELTAS-1?'¡Última vuelta!':'Vuelta '+(v1+1));G.msT=1.5;Son.rapido=v1===VUELTAS-1}}
  G.usar=false;chocar();if(!demo)objetos(dt)}
function cuadro(ms){requestAnimationFrame(cuadro);const t=ms/1000,dt=Math.min(.1,t-ant||.016);ant=t;if(!N||G.fase==='carga'||G.fase==='cargando')return;
  if(!G.pausa){G.inp=leer();ac+=dt;while(ac>=PASO){paso(PASO);ac-=PASO}
    if((nT+=dt)>.045){nT=0;if(Red.modo!=='solo'){recibir();if(corriendo()||G.fase==='res')empacar()}}
    ajustar(dt);$('vel').style.opacity=corriendo()&&karts[yoCh]?.boost>0?.55:0;N.anima(t,dt);dibujarKarts(dt,t);particulas(dt);
    if(G.msT>0&&(G.msT-=dt)<=0)msj('');if(avT>0&&(avT-=dt)<=0)$('avi').textContent='';
    if(corriendo()){const k=karts[yoCh];Son.motor(Math.abs(k.spd),true,k.der||k.fuera&&k.spd>6);if((hT+=dt)>.09){hT=0;hud();const ta=Math.atan2(N.P.tx[k.i],N.P.tz[k.i]);if(G.fase==='carrera'&&k.spd>5&&Math.abs(wrapA(k.ang-ta))>2)aviso('¡Vas en contramano!',.4)}}}
  if((tT+=dt)>.1){tT=0;tic()}
  if(G.rayo>0)G.rayo-=dt;$('rayo').style.opacity=G.rayo>.38||(G.rayo<.25&&G.rayo>.18)?.6:0;
  camara(dt,t);R.render(N.S,cam)}

// ---------- Link familiar: la clave viaja después del # y no llega a ningún servidor ----------
let clave='';const b64=t=>Uint8Array.from(atob(t.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
const enlace=()=>location.origin+location.pathname+'#'+clave;
async function abrirFotos(){
  if(window.CARAS_LOCAL)return CARAS=window.CARAS_LOCAL;
  const h=location.hash.slice(1);try{clave=/^[\w-]{43}$/.test(h)?h:localStorage.getItem('mdk-clave')||''}catch(e){clave=h}
  if(!clave)throw new Error('clave');
  const k=b64(clave),d=new Uint8Array(await(await fetch('fotos.bin')).arrayBuffer());
  const kk=await crypto.subtle.importKey('raw',k,'AES-GCM',false,['decrypt']);let j;try{j=await crypto.subtle.decrypt({name:'AES-GCM',iv:d.slice(0,12)},kk,d.slice(12))}catch(e){try{localStorage.removeItem('mdk-clave')}catch(_){}throw new Error('clave')}
  CARAS=JSON.parse(new TextDecoder().decode(j));try{localStorage.setItem('mdk-clave',clave)}catch(e){}
  if(location.hash.slice(1)!==clave)history.replaceState(null,'','#'+clave);
  const s=new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode('sala:'+clave)));Red.sala=[...s.slice(0,10)].map(x=>x.toString(16).padStart(2,'0')).join('');
  // App instalable: el ícono abre directamente el link familiar
  const m={name:'Mardel Kart',short_name:'Mardel Kart',id:location.pathname,start_url:enlace(),scope:location.origin+location.pathname,display:'fullscreen',orientation:'landscape',background_color:'#0d5c86',theme_color:'#0d5c86',icons:[192,512].map(n=>({src:new URL(`icono-${n}.png`,location.href.split('#')[0]).href,sizes:`${n}x${n}`,type:'image/png',purpose:'any'}))};
  const l=document.createElement('link');l.rel='manifest';l.href='data:application/manifest+json,'+encodeURIComponent(JSON.stringify(m));document.head.append(l);
  navigator.serviceWorker?.register('sw.js').catch(()=>{});$('app').hidden=matchMedia('(display-mode: fullscreen),(display-mode: standalone)').matches||!!navigator.standalone}
let instala=null;addEventListener('beforeinstallprompt',e=>{e.preventDefault();instala=e});$('app').onclick=async()=>{if(instala){instala.prompt();instala=null}else info('app')};
$('compartir').onclick=async()=>{const url=enlace();try{if(navigator.share&&tactil)return await navigator.share({title:'Mardel Kart',text:'¡A correr por Mar del Plata!',url});}catch(e){if(e.name==='AbortError')return}try{await navigator.clipboard.writeText(url);info('copiado')}catch(e){}};
addEventListener('hashchange',()=>{const h=location.hash.slice(1);if(!window.CARAS_LOCAL&&/^[\w-]{43}$/.test(h)&&h!==clave)location.reload()});
let deteccion;
(async()=>{
  try{await abrirFotos()}catch(e){ver('carga');$('cn').textContent=e.message==='clave'?'Es un juego privado':'No se pudo cargar';$('cs').textContent=e.message==='clave'?'Para entrar hace falta el link familiar completo. Pedíselo a quien te lo pasó.':'Revisá la conexión y volvé a abrir el link.';return}
  for(const i of IDS)PERS[i].n=String(CARAS[i].n);
  deteccion=Red.detectar();await Promise.all([cargarCaras(),document.fonts.load('40px Lilita').catch(()=>{}),document.fonts.load('16px Barlow').catch(()=>{})]);await new Promise(r=>setTimeout(r,50));cargarNivel(0);menu();requestAnimationFrame(cuadro)})();
window.__mdk={G,karts,Red,PERS,get N(){return N},get rs(){return rs},get orden(){return orden},get calidad(){return calidad},cargarNivel,grilla,paso,tic,hud,cam,R,VUELTAS};
}

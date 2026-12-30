// Mundo: constructor de geometría, edificios de Mar del Plata y los 5 circuitos
const V3=THREE.Vector3, TAU=Math.PI*2;
const clamp=(v,a,b)=>v<a?a:v>b?b:v, lerp=(a,b,t)=>a+(b-a)*t, smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
const wrapA=a=>{a=(a+Math.PI)%TAU;return a<0?a+Math.PI:a-Math.PI};
function rng(s){return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}

// ---------- Geo: junta miles de piezas en una sola malla con color por vértice ----------
const PRIM={
  box:new THREE.BoxGeometry(1,1,1).toNonIndexed(),
  sph:new THREE.IcosahedronGeometry(1,1), sph2:new THREE.IcosahedronGeometry(1,2),
};
function prism(){ // techo a dos aguas, cumbrera sobre X, base en y=0
  const a=[-.5,0,-.5],b=[.5,0,-.5],c=[.5,0,.5],d=[-.5,0,.5],e=[-.5,1,0],f=[.5,1,0];
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute([d,c,f,d,f,e,b,a,e,b,e,f,a,d,e,c,b,f].flat(),3));
  g.computeVertexNormals();return g;
}
PRIM.roof=prism();
PRIM.proa=(()=>{const g=PRIM.roof.clone();for(const k of['position','normal']){const a=g.attributes[k];for(let i=0;i<a.count;i++)a.setXYZ(i,PRIM.roof.attributes[k].getZ(i),PRIM.roof.attributes[k].getX(i),PRIM.roof.attributes[k].getY(i))}return g})(); // cuña con la punta hacia +Z
const cylCache={};
function cylG(r,n){const k=r.toFixed(2)+'_'+n;return cylCache[k]||(cylCache[k]=new THREE.CylinderGeometry(r,1,1,n,1).toNonIndexed())}
// Caja redondeada con normales suaves; 'pico' angosta el frente (+Z)
const rbCache={};
function rbox(w,h,d,r,pico=0,sg=3){const k=[w,h,d,r,pico,sg].join();if(rbCache[k])return rbCache[k];
  const g=new THREE.BoxGeometry(w,h,d,sg*2,sg*2,sg*2).toNonIndexed(),P=g.attributes.position,N=g.attributes.normal,p=new V3(),q=new V3(),H=[w/2-r,h/2-r,d/2-r];
  const mp=(v,L)=>{const a=Math.abs(v)/L; // concentra los cortes en los bordes
    return Math.sign(v)*L*Math.pow(a,.45)};
  for(let i=0;i<P.count;i++){p.set(mp(P.getX(i),w/2),mp(P.getY(i),h/2),mp(P.getZ(i),d/2));q.set(clamp(p.x,-H[0],H[0]),clamp(p.y,-H[1],H[1]),clamp(p.z,-H[2],H[2]));p.sub(q);if(p.lengthSq()<1e-9)p.fromBufferAttribute(N,i);p.normalize();
    N.setXYZ(i,p.x,p.y,p.z);const z=q.z+p.z*r,f=1-pico*smooth((z/d+.5));P.setXYZ(i,(q.x+p.x*r)*f,(q.y+p.y*r)*(1-pico*.45*smooth(z/d+.5))-(pico?h*.2*pico*smooth(z/d+.5):0),z)}
  return rbCache[k]=g}
PRIM.bola=new THREE.SphereGeometry(1,10,7).toNonIndexed();
// Copa de árbol: esfera deformada
PRIM.copa=(()=>{const g=new THREE.IcosahedronGeometry(1,2),P=g.attributes.position;for(let i=0;i<P.count;i++){const x=P.getX(i),y=P.getY(i),z=P.getZ(i),k=1+.16*Math.sin(x*5.1+y*3.3)*Math.cos(z*4.7-y*2.1)+.09*Math.sin(x*11+z*9.3+y*7);P.setXYZ(i,x*k,y*k,z*k)}g.computeVertexNormals();return g})();
class Geo{
  constructor(){this.p=[];this.n=[];this.c=[];this.base=new THREE.Matrix4();this.m=new THREE.Matrix4();this.col=new THREE.Color();this.ao=.26}
  at(x,y,z,ry=0,s=1){this.base.makeRotationY(ry).scale(new V3(s,s,s)).setPosition(x,y,z);return this}
  add(g,x,y,z,sx,sy,sz,color,ry=0,rx=0,rz=0){
    const m=this.m.compose(new V3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz,'YXZ')),new V3(sx,sy,sz)).premultiply(this.base);
    if(g.y1===undefined){g.computeBoundingBox();const b=g.boundingBox;g.y0=b.min.y;g.y1=1/Math.max(.001,b.max.y-b.min.y)}const nm=new THREE.Matrix3().getNormalMatrix(m),v=new V3(),P=g.attributes.position,N=g.attributes.normal;this.col.set(color);
    for(let i=0;i<P.count;i++){
      v.fromBufferAttribute(P,i).applyMatrix4(m);this.p.push(v.x,v.y,v.z);
      v.fromBufferAttribute(N,i).applyMatrix3(nm).normalize();this.n.push(v.x,v.y,v.z);
      const o=this.ao?lerp(1-this.ao,1.06,clamp((P.getY(i)-g.y0)*g.y1,0,1)):1;
      this.c.push(this.col.r*o,this.col.g*o,this.col.b*o);
    }return this;
  }
  box(x,y,z,w,h,d,c,ry,rx,rz){return this.add(PRIM.box,x,y+h/2,z,w,h,d,c,ry,rx,rz)}       // y = base
  cyl(x,y,z,r,h,c,top=1,n=10,rx,rz){return this.add(cylG(top,n),x,y+h/2,z,r,h,r,c,0,rx,rz)}
  cone(x,y,z,r,h,c,n=8){return this.cyl(x,y,z,r,h,c,0.01,n)}
  roof(x,y,z,w,h,d,c,ry){return this.add(PRIM.roof,x,y,z,w,h,d,c,ry)}
  rb(x,y,z,w,h,d,r,c,pico,ry,rx,rz){return this.add(rbox(w,h,d,r,pico||0,this.sg||3),x,y,z,1,1,1,c,ry,rx,rz)}
  bola(x,y,z,rx,ry,rz,c,ay,ax){return this.add(PRIM.bola,x,y,z,rx,ry??rx,rz??rx,c,ay,ax)}
  copa(x,y,z,rx,ry,rz,c,ay){return this.add(PRIM.copa,x,y,z,rx,ry,rz,c,ay)}
  sph(x,y,z,rx,ry,rz,c,ay,ax){return this.add(PRIM.sph,x,y,z,rx,ry??rx,rz??rx,c,ay,ax)}
  mesh(mat){
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3));
    g.setAttribute('normal',new THREE.Float32BufferAttribute(this.n,3));
    g.setAttribute('color',new THREE.Float32BufferAttribute(this.c,3));
    return new THREE.Mesh(g,mat);
  }
}

// ---------- Edificios. W={g:sólido, l:luces (sin sombra), noche:bool, r:azar} ----------
const ventana=(W)=>W.noche?(W.r()<.55?'#ffd98a':'#26344a'):(W.r()<.5?'#5d83a0':'#7fa3bb');
function win(W,x,y,z,w,h,d){const c=ventana(W);(c==='#ffd98a'?W.l:W.g).box(x,y,z,w,h,d,c)}
const E={
  // Casino Central / Hotel Provincial: ladrillo, piedra blanca y mansarda de pizarra
  bristol(W,x,y,z,ry){
    for(const g of [W.g,W.l])g.at(x,y,z,ry);const g=W.g,L='#a5533c',P='#efe6d2',T='#46525f';
    g.box(0,0,0,62,5,22,P).box(0,5,0,60,10,20,L).box(0,15,0,62,1,22,P);
    g.box(0,16,0,57,2.2,17,T).box(0,18.2,0,53,2,13,T);
    for(const s of[-1,1]){g.box(s*25,0,0,13,19,24,P).box(s*25,5,0,12,13,24.4,L).box(s*25,19,0,14,1,25,P).box(s*25,20,0,11,4,20,T).box(s*25,24,0,7,2,13,T)}
    g.box(0,0,0,14,20,23.4,P).roof(0,20,0,15,4,24.4,T,Math.PI/2);
    for(let i=-9;i<=9;i++)for(const s of[-1,1]){
      const wx=i*3;if(Math.abs(i)>6){for(let f=0;f<3;f++){const X=wx+(i>0?1.5:-1.5);win(W,X,6+f*4,s*12.2,1.5,2.4,.4);g.box(X,5.7+f*4,s*12.3,2,.3,.6,P).box(X,8.4+f*4,s*12.3,2,.3,.5,P)}}
      else if(Math.abs(i)>2){for(let f=0;f<2;f++)win(W,wx,6.2+f*4.4,s*10.05,1.5,2.8,.4);g.box(wx,.2,s*11.1,1.9,3.7,.3,'#3d3a3a').box(wx,5.8,s*10.1,2,.3,.6,P).box(wx+1.5,0,s*11.25,.5,5,.5,'#fbf5e6')}
      else win(W,wx*.8,7,s*11.75,1.4,8,.3);
    }
  },
  lobo(W,x,y,z,ry,s=1,c='#c3b291',ped=true){
    const g=W.g.at(x,y,z,ry,s);let b=0;if(ped){g.box(0,0,0,4.6,2.2,8,'#d9cdb4').box(0,2.2,0,4,.5,7.2,'#c8bb9f');b=2.7}
    g.bola(0,b+1.1,-.6,1.35,1.15,2.6,c).bola(0,b+2,1,1.15,1.7,1.25,c).bola(0,b+3.5,1.7,.8,.85,1.05,c).bola(0,b+3.35,2.6,.42,.36,.45,'#8d7f66');
    g.bola(-1.4,b+.35,1.2,.9,.18,.5,c).bola(1.4,b+.35,1.2,.9,.18,.5,c).bola(0,b+.4,-3.2,1,.2,.7,c);
  },
  torreon(W,x,y,z,ry){
    for(const g of [W.g,W.l])g.at(x,y,z,ry);const g=W.g,S='#b79f7d',D='#9a8263',T='#a8452f';
    g.box(0,-10,0,34,12,22,D).box(0,2,0,32,1,20,'#d8c8a6').box(5,2,0,18,7,13,S).roof(5,9,0,19.5,5,15,T);
    g.cyl(-9,-2,0,5.2,20,S,.9,14).cyl(-9,18,0,5.9,2.4,D,1,14);
    for(let i=0;i<12;i++){const a=i/12*TAU;g.box(-9+Math.cos(a)*5.4,20.4,Math.sin(a)*5.4,1.3,1.5,1.3,S,-a)}
    g.cyl(-9,20,0,2.6,5,S,1,10).cone(-9,25,0,3.4,5,T,10);
    g.cyl(13,2,6,2.4,9,S,1,10).cone(13,11,6,3,4,T,10).cyl(13,2,-6,2.4,9,S,1,10).cone(13,11,-6,3,4,T,10);
    for(let i=0;i<4;i++)for(const s of[-1,1])win(W,0+i*3.4,4.2,s*6.6,1.4,2.6,.3);
    for(let f=0;f<3;f++)for(const s of[-1,1])win(W,-9,4+f*4.5,s*4.95,1,2,.7);
    g.cyl(-9,30,0,.12,5,'#eee').box(-7.6,33,0,2.6,1.6,.1,'#74acdf').box(-7.6,33.5,0,2.62,.55,.12,'#fff');
  },
  torreTanque(W,x,y,z){
    for(const g of [W.g,W.l])g.at(x,y,z,0);const g=W.g,S='#c9b592',M='#5b3d2a',B='#f0e6cf',T='#a8432c';
    g.box(0,-3,0,26,5,26,'#b9a37c').cyl(0,2,0,10.6,26,S,.78,8);
    for(let i=0;i<8;i++){const a=(i+.5)/8*TAU;g.box(Math.cos(a)*9.6,2,Math.sin(a)*9.6,2.2,20,2.2,'#ae9670',-a)}
    g.cyl(0,28,0,8.6,2,M,1.22,8).cyl(0,30,0,10.4,9,B,1,8);
    for(let i=0;i<16;i++){const a=i/16*TAU,R=i%2?9.75:10.45;g.box(Math.cos(a)*R,30,Math.sin(a)*R,.55,9,.55,M,-a)}
    g.cyl(0,34,0,10.5,.6,M,1,8).cyl(0,39,0,11.6,1,M,1,8).cone(0,40,0,11.6,13,T,8);
    for(let i=0;i<4;i++){const a=(i+.5)/4*TAU,X=Math.cos(a)*8.6,Z=Math.sin(a)*8.6;g.cyl(X,37,Z,2,6,B,1,8).cone(X,43,Z,2.6,5,T,8)}
    g.cyl(0,51,0,1.5,3,B,1,8).cone(0,54,0,2,4,T,8);
    for(let i=0;i<8;i++){const a=(i+.5)/8*TAU;for(const f of[8,15])W.g.box(Math.cos(a)*9,f,Math.sin(a)*9,1.1,2.8,1.1,'#5d83a0',-a);(W.noche?W.l:W.g).box(Math.cos(a)*9.7,35.4,Math.sin(a)*9.7,.5,2.4,1.7,W.noche?'#ffd98a':'#6f97b4',-a)}
    g.box(0,-1,12,7,8,6,S).roof(0,7,12,7.6,4,7,T,Math.PI/2);
  },
  faro(W,x,y,z){
    for(const g of [W.g,W.l])g.at(x,y,z,0);const g=W.g;
    g.cyl(0,-1,0,9,2,'#d8d2c4',1,16);let r=4.6;
    for(let i=0;i<9;i++){const r2=r-.26;g.cyl(0,1+i*3.7,0,r,3.7,i%2?'#d23a2e':'#f7f4ec',r2/r,18);r=r2}
    g.cyl(0,34.3,0,3.6,.7,'#333b44',1,18).cyl(0,35,0,1.9,3.2,'#2b3138',1,12).cone(0,38.2,0,2.4,2.4,'#d23a2e',12);
    W.l.cyl(0,35.4,0,2,2.2,'#fff2b8',1,12);
    g.box(12,0,4,14,4.5,8,'#f7f4ec').roof(12,4.5,4,15,3.2,9.4,'#b5452f');for(let i=-1;i<2;i++)win(W,12+i*4,1.6,8.05,1.5,1.7,.2);
  },
  chalet(W,x,y,z,ry,s=1){ // chalet marplatense: piedra, tejas y chimenea
    for(const g of [W.g,W.l])g.at(x,y,z,ry,s);const g=W.g,r=W.r,B=['#f4ecdc','#efe0c4','#e9e4da','#f2d9b8'][r()*4|0],T=['#b34a30','#9c3f2b','#c0583a'][r()*3|0],P='#a9977c';
    g.box(0,-3,0,12.4,4.6,9.4,P).box(0,1.6,0,12,3.4,9,B).roof(0,5,0,13.6,4.4,11,T);
    g.box(3.2,-3,3.4,5,8,5,P).roof(3.2,5,3.4,6.2,3.6,6.4,T,Math.PI/2).box(-4,3,-1.6,1.3,7.6,1.3,P);
    win(W,-3,1.6,4.55,2.4,1.8,.2);win(W,3.2,1.4,5.95,2,2,.2);g.box(-.3,0,4.6,1.4,2.7,.2,'#5b3d2a');win(W,-3,1.6,-4.55,2,1.7,.2);win(W,3,1.6,-4.55,2,1.7,.2);
  },
  edificio(W,x,y,z,ry,h,w=13,d=13){
    for(const g of [W.g,W.l])g.at(x,y,z,ry);const g=W.g,r=W.r,B=['#e8dfcf','#d9cbb4','#cfd6da','#e3d0b5','#d6b89a','#f0ebe1'][r()*6|0];
    g.box(0,-4,0,w,h+4,d,B).box(0,h,0,w*.45,3,d*.45,'#b9b2a5');
    const td=['#d8452a','#2f7f6b','#2f6ea3','#e0a030'][r()*4|0];for(const q of[-1,1]){g.box(0,.1,q*(d/2+.05),w*.86,2.2,.2,'#2f3c46').box(0,2.15,q*(d/2+.75),w*.9,.14,1.5,td,0,q*.18)}
    g.cyl(-w*.28,h,d*.2,1.1,2.2,'#8d979c',1,10).box(0,h,d/2-.2,w,.9,.25,B).box(0,h,-d/2+.2,w,.9,.25,B).box(w/2-.2,h,0,.25,.9,d,B).box(-w/2+.2,h,0,.25,.9,d,B);
    for(let f=3;f<h-2;f+=3.4){g.box(0,f-.55,0,w+1,.35,d+1,'#fbf8f0').box(0,f+.35,d/2+.48,w+.9,.1,.06,'#6d7a83').box(0,f+.35,-d/2-.48,w+.9,.1,.06,'#6d7a83');
      for(const s of[-1,1]){win(W,-w*.24,f,s*(d/2+.02),w*.36,1.9,.14);win(W,w*.24,f,s*(d/2+.02),w*.36,1.9,.14);win(W,s*(w/2+.02),f,0,.14,1.9,d*.6)}}
  },
  carpas(W,x,y,z,ry,n,c1){ // carpas de balneario
    const g=W.g.at(x,y,z,ry);for(let i=0;i<n;i++){const X=(i-(n-1)/2)*3.1;g.box(X,0,-1.2,2.7,2.1,.1,i%2?c1:'#fff').box(X-1.35,0,0,.1,2.1,2.5,'#fff').box(X+1.35,0,0,.1,2.1,2.5,'#fff').roof(X,2.1,0,2.9,1,2.8,i%2?c1:'#fff')}
  },
  sombrilla(W,x,y,z,c){W.g.at(x,y,z,0).cyl(0,0,0,.07,2.4,'#fff',1,5).cone(0,2,0,1.7,.8,c,8).box(1,.1,.6,.8,.12,2,'#fff')},
  pino(W,x,y,z,s=1){const g=W.g.at(x,y,z,W.r()*6,s),C=['#24553a','#2b6443','#33724c','#3d8257','#4a9464'];g.cyl(0,-1,0,.36,4,'#5f4129',.6,7);
    for(let i=0;i<5;i++){const R=2.75-i*.46;g.cone(0,1.5+i*1.45,0,R,2.9,C[i],9);for(let k=0;k<5;k++){const a=k/5*TAU+i;g.add(cylG(.01,4),Math.cos(a)*R*.72,1.75+i*1.45,Math.sin(a)*R*.72,.75,1.1,.75,C[i],-a,0,.5)}}},
  arbol(W,x,y,z,s=1,c){const g=W.g.at(x,y,z,W.r()*6,s),b=new THREE.Color(c||['#4f9440','#5aa348','#458a3e'][W.r()*3|0]),t=k=>'#'+b.clone().offsetHSL((W.r()-.5)*.02,0,k).getHexString();
    g.cyl(0,-1,0,.46,4.6,'#6e4d34',.6,8).cyl(.7,2.6,.2,.2,2,'#6e4d34',.6,6,0,-.6).cyl(-.6,2.5,-.3,.18,2,'#6e4d34',.6,6,.3,.6);
    g.copa(0,5.4,0,2.3,1.9,2.3,t(.02),W.r()*6).copa(1.5,4.5,.7,1.6,1.3,1.6,t(-.03),1).copa(-1.5,4.6,.4,1.5,1.25,1.5,t(-.02),2).copa(.2,4.4,-1.5,1.5,1.2,1.5,t(-.05),3).copa(-.5,6.5,.3,1.3,1,1.3,t(.06),4)},
  palmera(W,x,y,z,s=1){const g=W.g.at(x,y,z,W.r()*6,s);for(let i=0;i<7;i++)g.cyl(Math.sin(i*.22)*.35,-1+i*1.15,0,.4-i*.022,1.25,i%2?'#8f7050':'#7d5f42',.86,8);
    const T=[.35,7.15,0];g.bola(T[0],T[1]-.15,0,.5,.45,.5,'#7a5a2e');for(let i=0;i<11;i++){const a=i/11*TAU,e=i%2*.22,C=i%2?'#3c8a49':'#55a85b';let r=.2,h=T[1]+.1,d=.42-e;for(let k=0;k<4;k++){const L=1.02;const r2=r+Math.cos(d)*L,h2=h+Math.sin(d)*L,w=[.55,.85,.75,.4][k];
      for(const q of[-1,1])g.add(PRIM.box,T[0]+Math.cos(a)*(r+r2)/2-Math.sin(a)*q*w*.22,(h+h2)/2-.06,Math.sin(a)*(r+r2)/2+Math.cos(a)*q*w*.22,L*1.08,.05,w*.5,C,-a,q*.5,d);r=r2;h=h2;d-=.52}}},
  farol(W,x,y,z,ry){W.g.at(x,y,z,ry).cyl(0,-1,0,.14,6.6,'#39434d',.7,6).box(0,5.5,.7,.14,.14,1.6,'#39434d');W.l.at(x,y,z,ry).box(0,5.25,1.4,.5,.22,.8,W.noche?'#ffe9a8':'#fdf8e6')},
  gente(W,x,y,z,ry){const r=W.r,c=['#e4573d','#f2b134','#2f86c1','#ffffff','#49a078','#8d5fb0','#f08ab0','#74acdf'][r()*8|0],p=['#e8b48c','#c98d62','#f0c6a2','#a8714b'][r()*4|0],pe=['#2b1d14','#5b3a1f','#c99a4a','#1a1a1c'][r()*4|0],h=.85+r()*.25,g=W.p.at(x,y,z,ry,h),n0=g.p.length/3;
    g.rb(-.16,.42,0,.24,.9,.28,.1,'#34435c').rb(.16,.42,0,.24,.9,.28,.1,'#34435c').rb(0,1.22,0,.68,.9,.42,.18,c).bola(0,1.95,0,.27,.3,.27,p).bola(0,2.06,-.06,.3,.26,.29,pe);
    const e=r();for(const q of[-1,1])g.rb(q*.44,e<.6?1.95:1.3,0,.17,.8,.18,.08,p,0,0,0,q*(e<.6?-.35:.25));if(e>.86)g.box(.6,2.2,0,.9,.55,.04,'#74acdf').box(.6,2.38,.0,.91,.19,.05,'#fff');
    const f=r()*6.28,sa=e<.6?.35+r()*.3:.06;for(let i=n0;i<g.p.length/3;i++)W.fase.push(f,sa)},
  auto(W,x,y,z,ry){const g=W.g.at(x,y,z,ry),c=['#c9463a','#e9e4d8','#3d6f9e','#8d979c','#2f3f4a','#d9a640','#5f8a6a'][W.r()*7|0];g.rb(0,.75,0,1.85,.75,4.2,.28,c).rb(0,1.35,-.2,1.6,.75,2.3,.3,'#26333d').rb(0,1.68,-.2,1.45,.16,1.9,.07,c);
    for(const a of[-1,1]){for(const b of[-1.35,1.35])g.add(cylG(1,14),a*.86,.38,b,.38,.26,.38,'#1b1d20',0,0,Math.PI/2).add(cylG(1,10),a*.98,.38,b,.2,.06,.2,'#c9d0d4',0,0,Math.PI/2);g.rb(a*.62,.85,2.05,.4,.2,.14,.06,'#fff6d8').rb(a*.62,.88,-2.06,.4,.18,.12,.05,'#c8281e')}},
  lancha(W,x,y,z,ry,s=1){ // las clásicas lanchas amarillas del puerto
    const g=W.g.at(x,y,z,ry,s),A='#f7b70a',R='#d8452a';
    g.box(0,-1,-.6,4.4,2.8,9.6,A).add(PRIM.proa,0,.4,4.2,4.4,2.8,3.6,A).add(PRIM.proa,0,1.98,4.2,4.7,.35,3.9,'#fbd04a').add(PRIM.proa,0,-.35,4.2,4.5,.5,3.7,R).box(0,1.8,-.6,4.7,.35,9.8,'#fbd04a').box(0,-.6,-.6,4.5,.5,9.7,R);
    g.box(0,2,-2.6,3,2.7,3.2,'#fbf6e6').box(0,4.7,-2.6,3.5,.3,3.8,A).box(0,3.2,-2.6,3.1,.9,2.4,'#3f6076').cyl(0,2,1.6,.13,6.5,'#6b4a31',1,5).box(0,6.4,.4,.12,.12,5,'#6b4a31',0,.45);
    g.sph(1.9,1.9,3,.45,.45,.45,'#ff6b3d').sph(-1.9,1.9,1,.45,.45,.45,'#ff6b3d');
  },
  contenedor(W,x,y,z,ry,n=1){const g=W.g.at(x,y,z,ry);for(let i=0;i<n;i++){const c=['#c8402f','#2d6ea3','#3d8a62','#d98a29','#e5e0d4'][W.r()*5|0];g.box(0,i*2.7,0,12,2.6,2.6,c);for(let k=-5;k<=5;k+=2)g.box(k,i*2.7+.2,0,.25,2.2,2.8,c)}},
  grua(W,x,y,z,ry){const g=W.g.at(x,y,z,ry),c='#e8642c';for(const a of[-4,4])for(const b of[-3,3])g.box(a,0,b,.8,15,.8,c);g.box(0,15,0,10,1.4,8,c).box(0,16,0,4,3.4,4,'#f3efe4').box(9,18,0,30,1,1.4,c,0,0,.18).cyl(20,9,0,.08,12,'#333',1,4).box(20,8,0,1.6,1,1.6,'#333')},
  silo(W,x,y,z){const g=W.g.at(x,y,z,0);for(let i=0;i<4;i++)g.cyl(i*7.4,-2,0,3.8,24,i%2?'#e7e1d2':'#d8d0bd',1,14).cyl(i*7.4,22,0,3.9,.8,'#a9a08d',1,14);g.box(11,22.8,0,28,3.4,4,'#cfc6b2')},
  galpon(W,x,y,z,ry,c){for(const g of [W.g,W.l])g.at(x,y,z,ry);W.g.box(0,-2,0,24,8,14,c).roof(0,6,0,25,3.6,15.4,'#8d979c').box(0,0,7.05,7,4.6,.2,'#4b5a66').box(-8.5,0,7.05,3,3,.2,'#4b5a66');for(let i=-1;i<2;i++)win(W,i*8,4.4,-7.05,3,1.2,.2)},
};

// ---------- Circuitos ----------
const sig=(v,k)=>1/(1+Math.exp(-v/k)), gau=(x,z,a,b,s)=>Math.exp(-((x-a)**2+(z-b)**2)/(s*s));
const costa=(H,z,c,playa=26)=>z<c-playa?H:lerp(H,-3.5,smooth((z-(c-playa))/(playa*1.35)));
const NIVELES=[
{ id:'rambla', n:'La Rambla y el Casino', sub:'Playa Bristol, a pleno sol', hw:7.5, musica:0,
  pts:[[-130,70],[-60,78],[20,78],[90,72],[135,45],[130,0],[95,-25],[45,-17],[12,-42],[-20,-80],[-75,-90],[-125,-62],[-148,-10],[-150,40]],
  H:(x,z)=>costa(3+3.5*gau(x,z,-40,-95,75),z,124,24), mar:true,
  autos:1, nubes:.46, aguaC:'#66d2cc', suelo:'#cfc4ae', arena:'#ecd6a0', arenaZ:96, borde:'#d9cbb0', muro:['#f5efe0','#e3d8bf'], asf:'#5a5e66',
  cielo:['#2f8fd6','#bfe6f5'], sol:['#fff3d6',2.3,[-90,130,90]], amb:['#cfe6ff','#b39f7d',1.35], niebla:['#cdeaf5',170,520], agua:'#1f8fb0',
  cajas:[.1,.36,.6,.84], turbos:[.03,.5,.74], rampas:[.66],
  deco(W){
    E.bristol(W,-52,W.y(-52,42),42,0);E.bristol(W,52,W.y(52,40),40,0);
    E.lobo(W,-9,W.y(-9,56),56,0,1.25);E.lobo(W,9,W.y(9,56),56,0,1.25);
    W.cartel('CASINO',-52,W.y(-52,42)+18.5,54.6,0,20,3.4,'#7a2230','#ffe9b0');W.cartel('PROVINCIAL',52,W.y(52,40)+18.5,52.6,0,20,3.4,'#24415c','#ffe9b0');
    for(let i=0;i<7;i++)E.carpas(W,-120+i*38,W.y(-120+i*38,101),101,Math.PI,9,['#2f86c1','#e4573d','#f2b134','#49a078'][i%4]);
    for(let i=0;i<60;i++){const x=-150+W.r()*300,z=106+W.r()*8;E.sombrilla(W,x,W.y(x,z),z,['#e4573d','#f2b134','#2f86c1','#49a078','#f08ab0'][i%5])}
    W.poner(26,'edificio',14,(x,y,z,r)=>E.edificio(W,x,y,z,W.r()<.5?0:Math.PI/2,18+W.r()*34),(x,z)=>z<5);
    W.poner(26,'palmera',3,(x,y,z)=>E.palmera(W,x,y,z,.9+W.r()*.4),(x,z)=>z<92&&z>-30);
    W.poner(30,'arbol',3.5,(x,y,z)=>E.arbol(W,x,y,z),(x,z)=>z<0);
  }},
{ id:'torreon', n:'Torreón del Monje', sub:'La costanera al atardecer', hw:7.5, musica:1,
  pts:[[-150,30],[-102,38],[-56,43],[-26,70],[14,78],[46,54],[90,34],[140,28],[162,-6],[130,-45],[82,-40],[40,-70],[-8,-60],[-50,-92],[-110,-86],[-155,-52],[-170,-10]],
  H:(x,z)=>costa(4+9*gau(x,z,40,-60,60)+6*gau(x,z,-110,-40,55)+3*gau(x,z,0,80,40),z,66+62*Math.exp(-((x/52)**2)),18), mar:true,
  autos:1, nubes:.55, nube:'#ffd9b8', nubeS:'#a3718f', aguaC:'#7fb3b0', pasto:['#54703a','#a8bd62'], suelo:'#7f9c52', arena:'#c9ad80', arenaZ:60, borde:'#c7b38c', muro:['#b79f7d','#a28a69'], asf:'#575560',
  cielo:['#46539c','#ffb27a'], sol:['#ffc890',2.4,[-150,62,60]], amb:['#ffd0b0','#7a6a80',1.25], niebla:['#ffc198',150,480], agua:'#3f6f9c',
  cajas:[.08,.33,.58,.82], turbos:[.2,.47,.7], rampas:[.4,.9],
  deco(W){
    E.torreon(W,-2,W.y(-2,98)+1,105,Math.PI);
    for(let i=0;i<90;i++){const x=-170+W.r()*345,c=66+62*Math.exp(-((x/52)**2)),z=c-6+W.r()*16;if(W.libre(x,z,4,true))W.g.at(x,W.H(x,z)-.6,z,W.r()*6).sph(0,0,0,1.5+W.r()*2.4,1+W.r()*1.6,1.4+W.r()*2,W.r()<.5?'#8d7a68':'#75665a')}
    W.poner(17,'edificio',14,(x,y,z)=>E.edificio(W,x,y,z,W.r()*3|0?0:Math.PI/2,24+W.r()*36),(x,z)=>z<20);
    W.poner(18,'chalet',11,(x,y,z,r)=>E.chalet(W,x,y,z,r),(x,z)=>z<40);
    W.poner(46,'arbol',3.5,(x,y,z)=>W.r()<.4?E.pino(W,x,y,z):E.arbol(W,x,y,z,1,['#7a9a45','#5f8c48','#93a24a'][W.r()*3|0]),(x,z)=>z<44);
  }},
{ id:'tanque', n:'Torre Tanque', sub:'Subidas y bajadas en Stella Maris', hw:6.8, musica:2,
  pts:[[-130,-90],[-50,-95],[10,-90],[29,-70],[30,-34],[50,-13],[108,-12],[136,10],[136,62],[112,90],[52,93],[20,84],[6,55],[-12,30],[-50,22],[-75,42],[-88,80],[-115,94],[-146,74],[-152,20],[-152,-52]],
  H:(x,z)=>4+15*gau(x,z,76,42,78)+10*gau(x,z,-140,-10,60)+5*gau(x,z,-20,-90,45),
  autos:1, nubes:.5, pasto:['#4f7a35','#a3cf62'], suelo:'#74a04a', borde:'#cbbf9f', muro:['#b9a37c','#8d7a5b'], asf:'#62605f',
  cielo:['#4aa0dd','#f6e7c4'], sol:['#ffeec2',2.3,[110,120,-80]], amb:['#dcecff','#a08a60',1.3], niebla:['#eee6cc',170,520],
  cajas:[.1,.34,.6,.86], turbos:[.05,.45,.76], rampas:[.24,.64],
  deco(W){
    E.torreTanque(W,76,W.y(76,42),42);
    W.poner(52,'chalet',11,(x,y,z,r)=>E.chalet(W,x,y,z,r,.9+W.r()*.2),null,34);
    W.poner(80,'arbol',3.2,(x,y,z)=>E.arbol(W,x,y,z,.8+W.r()*.5,['#d9812f','#c75a2a','#e0a838','#6b9a45','#b8862f'][W.r()*5|0]));
    W.poner(18,'pino',3.2,(x,y,z)=>E.pino(W,x,y,z,1.2));
  }},
{ id:'puerto', n:'El Puerto', sub:'Lanchas amarillas y lobos marinos', hw:7.5, musica:3,
  pts:[[-140,60],[-60,82],[16,74],[62,92],[120,85],[152,45],[140,-10],[106,-40],[102,-84],[50,-106],[0,-77],[-50,-62],[-82,-95],[-130,-86],[-157,-35],[-162,20]],
  H:(x,z)=>{const dx=Math.max(Math.abs(x+10)-78,0),dz=Math.max(Math.abs(z-4)-32,0),d=Math.hypot(dx,dz);const h=lerp(-4,2.6,smooth((d-3)/5));return z>108?lerp(h,-4,smooth((z-114)/8)):h}, mar:true,
  mojado:1, autos:1, nubes:.6, nube:'#ffe6cc', nubeS:'#8b8f9e', aguaC:'#2f7278', suelo:'#a7a294', borde:'#9b978c', muro:['#f0b71a','#2b3036'], asf:'#4e535a',
  cielo:['#5d7f9e','#f3d3b0'], sol:['#ffdcae',2.1,[130,70,110]], amb:['#d5e2ee','#80786c',1.35], niebla:['#ecc9a0',120,450], agua:'#2c6474',
  cajas:[.09,.34,.58,.83], turbos:[.28,.52,.94], rampas:[.7],
  deco(W){
    for(let i=0;i<9;i++)E.lancha(W,-78+i*17,.1,30-(i%2)*3,(i%3-1)*.12,1.15);
    for(let i=0;i<8;i++)E.lancha(W,-72+i*18,.1,-20+(i%2)*3,Math.PI+(i%3-1)*.15,1.15);
    E.lancha(W,-30,.1,5,1.3,1.6);E.lancha(W,34,.1,7,-1.5,1.6);
    for(let i=0;i<16;i++){const x=-40+W.r()*70,z=46+W.r()*8;if(W.libre(x,z,2,true))E.lobo(W,x,W.y(x,z),z,W.r()*6,.5+W.r()*.3,['#5b4636','#6d5442','#4a3a2e'][i%3],false)}
    W.poner(1,'silo',18,(x,y,z)=>E.silo(W,x-11,y,z),(x,z)=>x>118&&z<-20);
    W.poner(9,'galpon',15,(x,y,z,r)=>E.galpon(W,x,y,z,W.r()<.5?0:Math.PI/2,['#d8d2c2','#7fa3b0','#c9694a','#e0c27a'][W.r()*4|0]));
    W.poner(3,'grua',9,(x,y,z)=>E.grua(W,x,y,z,W.r()*6));
    W.poner(34,'contenedor',7.4,(x,y,z)=>E.contenedor(W,x,y,z,(W.r()*4|0)*Math.PI/2,1+(W.r()*3|0)));
    W.g.at(0,0,0);for(let i=0;i<70;i++){const x=-180+i*5.2;W.g.sph(x,-.4,122+W.r()*4,3,2.4,3,W.r()<.5?'#7b7871':'#8f8b82')}
  }},
{ id:'faro', n:'Faro de Punta Mogotes', sub:'Carrera nocturna entre los médanos', hw:7.2, musica:4, noche:true,
  pts:[[-150,50],[-100,76],[-40,60],[10,78],[70,70],[120,76],[156,40],[145,-10],[100,-20],[88,-56],[108,-84],[98,-114],[56,-124],[0,-96],[-20,-52],[-60,-35],[-90,-70],[-140,-76],[-166,-30],[-166,15]],
  H:(x,z)=>costa(4+7*gau(x,z,28,18,42)+5*gau(x,z,-100,-10,45)+1.6*Math.sin(x/23)*Math.cos(z/27),z,128,30), mar:true,
  nubes:.45, nube:'#5a6596', nubeS:'#1a2247', aguaC:'#2e6a8c', pasto:['#4d5a35','#a8a868'], suelo:'#7d8250', arena:'#c9b98d', arenaZ:92, borde:'#b3a67f', muro:['#e8e2d0','#d23a2e'], asf:'#4a4f5c',
  cielo:['#0b1438','#3b4a86'], sol:['#a9bcff',1.5,[-80,120,70]], amb:['#8da0e6','#5a5870',2], niebla:['#2c3a70',120,430], agua:'#18335f',
  cajas:[.07,.3,.55,.8], turbos:[.17,.48,.9], rampas:[.36,.72],
  deco(W){
    E.faro(W,28,W.y(28,18),18);
    W.poner(78,'pino',3.2,(x,y,z)=>E.pino(W,x,y,z,1+W.r()*.8),(x,z)=>z<60);
    W.poner(12,'chalet',11,(x,y,z,r)=>E.chalet(W,x,y,z,r),(x,z)=>z<20);
    for(let i=0;i<6;i++)E.carpas(W,-120+i*44,W.y(-120+i*44,101),101,Math.PI,8,['#2f86c1','#e4573d','#f2b134'][i%3]);
    W.poner(70,'pasto',2,(x,y,z)=>{const g=W.g.at(x,y,z,0);for(let k=0;k<5;k++)g.cone((W.r()-.5)*1.6,-.2,(W.r()-.5)*1.6,.22,1.2+W.r(),'#9aa15c',4)});
  }},
];

// ---------- Pista: curva muestreada + consultas ----------
class Pista{
  constructor(L){
    this.L=L;this.hw=L.hw;this.wall=L.hw+4.5;
    const cv=new THREE.CatmullRomCurve3(L.pts.map(p=>new V3(p[0],0,p[1])),true,'centripetal');cv.arcLengthDivisions=800;
    this.len=cv.getLength();const N=this.N=Math.round(this.len/2);this.ds=this.len/N;
    this.x=new Float32Array(N);this.z=new Float32Array(N);this.y=new Float32Array(N);this.tx=new Float32Array(N);this.tz=new Float32Array(N);this.k=new Float32Array(N);
    const u=[];for(let i=0;i<N;i++){const p=cv.getPointAt(i/N),t=cv.getTangentAt(i/N);const m=Math.hypot(t.x,t.z);this.x[i]=p.x;this.z[i]=p.z;this.tx[i]=t.x/m;this.tz[i]=t.z/m;u.push(L.H(p.x,p.z))}
    for(let i=0;i<N;i++){let s=0;for(let k=-6;k<=6;k++)s+=u[(i+k+N)%N];this.y[i]=s/13}
    for(let i=0;i<N;i++){const a=(i+2)%N,b=(i-2+N)%N;this.k[i]=wrapA(Math.atan2(this.tx[a],this.tz[a])-Math.atan2(this.tx[b],this.tz[b]))/(4*this.ds)}
  }
  near(x,z){let b=1e9,j=0;for(let i=0;i<this.N;i++){const d=(x-this.x[i])**2+(z-this.z[i])**2;if(d<b){b=d;j=i}}return[j,Math.sqrt(b)]}
  // posición → [s, lateral(+derecha), y]; busca cerca del índice previo para no saltear tramos
  proj(x,z,hint,out){const N=this.N;let b=1e9,j=hint;for(let k=-14;k<=14;k++){const i=(hint+k+N)%N,d=(x-this.x[i])**2+(z-this.z[i])**2;if(d<b){b=d;j=i}}
    const dx=x-this.x[j],dz=z-this.z[j],f=dx*this.tx[j]+dz*this.tz[j];out.i=j;out.s=((j*this.ds+clamp(f,-1.5,1.5))%this.len+this.len)%this.len;out.lat=-dx*this.tz[j]+dz*this.tx[j];out.y=this.yS(out.s);return out}
  yS(s){const f=s/this.ds,i=Math.floor(f),t=f-i,N=this.N;return lerp(this.y[(i%N+N)%N],this.y[((i+1)%N+N)%N],t)}
  pos(s,lat,o={}){const N=this.N,f=((s%this.len+this.len)%this.len)/this.ds,i=Math.floor(f)%N,t=f-Math.floor(f),j=(i+1)%N;
    const tx=lerp(this.tx[i],this.tx[j],t),tz=lerp(this.tz[i],this.tz[j],t);
    o.x=lerp(this.x[i],this.x[j],t)-tz*lat;o.z=lerp(this.z[i],this.z[j],t)+tx*lat;o.y=lerp(this.y[i],this.y[j],t);o.a=Math.atan2(tx,tz);o.i=i;return o}
}

function lienzo(w,h,f){const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t}

// ---------- Sombreadores ----------
const RUIDO=`float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vn(p);p=p*2.03+17.;a*=.5;}return s;}`;
const col3=c=>new THREE.Color(c);
// El cielo (degradé, sol, nubes, estrellas) se dibuja una vez en un cubo: después sale gratis
function hornearCielo(R,L,sol,celu){
  const m=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,toneMapped:false,uniforms:{a:{value:col3(L.cielo[0])},b:{value:col3(L.niebla[0])},n:{value:col3(L.nube||'#ffffff')},nd:{value:col3(L.nubeS||'#a9bccb')},s:{value:sol},sc:{value:col3(L.sol[0])},no:{value:L.noche?1:0},cu:{value:L.nubes??.5}},
    vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec3 d;uniform vec3 a,b,n,nd,s,sc;uniform float no,cu;${RUIDO}
    void main(){vec3 v=normalize(d);float y=max(v.y,0.);vec3 c=mix(b,a,pow(smoothstep(0.,.55,y),.75));float m=max(dot(v,s),0.);
      c+=sc*(pow(m,6.)*.22+pow(m,60.)*.45)*(1.-no*.75);
      if(no>.5){vec2 q=v.xz/(abs(v.y)+.35)*70.;float st=h21(floor(q));vec2 f=fract(q)-.5;c+=step(.985,st)*smoothstep(.22,.0,length(f))*(.5+st*.8)*smoothstep(.02,.2,v.y);c+=vec3(.10,.10,.17)*fbm(v.xz*3.+v.y*2.)*smoothstep(.1,.6,v.y);}
      if(v.y>.0){vec2 q=v.xz/(v.y+.16)*1.25;float k=fbm(q+3.),k2=fbm(q+3.+normalize(s.xz+.001)*.14);float o=smoothstep(1.-cu,1.32-cu*.9,k)*smoothstep(.02,.16,v.y);float l=clamp((k-k2)*3.2+.62,0.,1.);vec3 nc=mix(nd,n,l)+sc*pow(m,10.)*.35;c=mix(c,nc,o*(no>.5?.35:.9));}
      float disco=smoothstep(no>.5?.9991:.9987,no>.5?.9994:.9993,dot(v,s));c+=mix(sc*5.,vec3(1.,.97,.86)*1.2,no)*disco;
      gl_FragColor=vec4(c,1.);}`});
  const e=new THREE.Scene(),b=new THREE.Mesh(new THREE.BoxGeometry(10,10,10),m);e.add(b);const rt=new THREE.WebGLCubeRenderTarget(celu?512:1024,{type:THREE.HalfFloatType,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter});
  const tm=R.toneMapping;R.toneMapping=THREE.NoToneMapping;new THREE.CubeCamera(.1,50,rt).update(R,e);R.toneMapping=tm;b.geometry.dispose();m.dispose();
  const pm=new THREE.PMREMGenerator(R),env=pm.fromCubemap(rt.texture);pm.dispose();return{fondo:rt,env}
}
function aguaMat(L,sol,alturas){
  return new THREE.ShaderMaterial({fog:true,uniforms:THREE.UniformsUtils.merge([THREE.UniformsLib.fog,{t:{value:0},p:{value:col3(L.agua)},q:{value:col3(L.aguaC||'#5fd0c8')},h:{value:col3(L.niebla[0])},z:{value:col3(L.cielo[0])},s:{value:sol.clone()},sc:{value:col3(L.sol[0])},br:{value:L.noche?.7:1.3},al:{value:null}}]),
    vertexShader:`varying vec3 w;uniform float t;
#include <fog_pars_vertex>
void main(){vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;vec4 mvPosition=viewMatrix*q;gl_Position=projectionMatrix*mvPosition;
#include <fog_vertex>
}`,
    fragmentShader:`varying vec3 w;uniform float t,br;uniform vec3 p,q,h,z,s,sc;uniform sampler2D al;${RUIDO}
#include <common>
#include <fog_pars_fragment>
void main(){vec3 V=normalize(cameraPosition-w);float ds=length(cameraPosition-w),de=1./(1.+ds*.03);
 vec2 u=w.xz;float e=.35;
 #define OL(P) (vn(P*.16+vec2(t*.22,t*.13))*1.5+vn(P*.45-vec2(t*.38,t*.2))*.7+vn(P*1.3+vec2(t*.6,-t*.5))*.28)
 float a=OL(u),b=OL(u+vec2(e,0)),c=OL(u+vec2(0,e));vec3 N=normalize(vec3((a-b)*.2*de/e,1.,(a-c)*.2*de/e));
 float H=0.;vec2 uv=(u+vec2(280.,230.))/vec2(560.,460.);if(uv.x>0.&&uv.x<1.&&uv.y>0.&&uv.y<1.)H=texture2D(al,uv).r*12.-6.;else H=-4.;
 float pr=max(-H,0.);vec3 base=mix(q,p,smoothstep(.1,2.8,pr));base*=.86+a*.1;
 float F=.03+.5*pow(1.-max(dot(N,V),0.),4.);vec3 Rf=reflect(-V,N);vec3 cie=mix(h,z,smoothstep(0.,.6,abs(Rf.y)));vec3 k=mix(base,cie,F);
 float sp=pow(max(dot(normalize(vec3(Rf.x,abs(Rf.y),Rf.z)),s),0.),160.);k+=sc*sp*br;
 float ol=sin(pr*5.2+t*1.25+vn(u*.12)*5.);float es=smoothstep(.62,.98,ol)*smoothstep(1.7,.25,pr)+smoothstep(.34,.0,pr+.12*sin(t*1.1+u.x*.1));es*=.45+.75*vn(u*1.7+t*.25);
 es+=smoothstep(1.98,2.25,a)*.35*de;k=mix(k,vec3(1.)*mix(.6,1.,min(br,1.)),clamp(es,0.,.9));
 gl_FragColor=vec4(k,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
#include <fog_fragment>
}`});
}
const BANDAS=['ALFAJORES','CHURROS CALENTITOS','LA FELIZ','RABAS','MEDIALUNAS','MATE LISTO','BALNEARIO','VIVA EL MAR'],BCOL=[['#7a3d1e','#ffe2a8'],['#ffcb2e','#7a2a12'],['#0d5c86','#ffffff'],['#e4573d','#fff6da'],['#fff6e4','#c2491d'],['#4b7d45','#fdf6d8'],['#1a9fc0','#ffffff'],['#6a4bc4','#ffe14d']];

function construirNivel(L,celu,R){
  const P=new Pista(L),S=new THREE.Scene(),r=rng(L.pts.length*977+L.id.length),N=P.N;
  const sol=new V3(...L.sol[2]).normalize(),cielo=hornearCielo(R,L,sol,celu);
  S.fog=new THREE.Fog(L.niebla[0],L.niebla[1],L.niebla[2]);S.background=cielo.fondo.texture;S.environment=cielo.env.texture;
  // Relieve: bajo la pista el terreno se hunde un poco para que no la atraviese
  const alto=(x,z)=>{const h=L.H(x,z),[j,d]=P.near(x,z),e=P.wall+7;if(d>e+14)return h;const y=Math.min(h,P.y[j])-.55;return lerp(y,h,smooth((d-e)/14))};
  const W={g:new Geo(),l:new Geo(),p:new Geo(),fase:[],noche:!!L.noche,r,H:L.H,y:alto,ocup:[]};W.l.ao=0;W.p.sg=1;W.g.sg=celu?1:2;
  W.libre=(x,z,rad,agua)=>P.near(x,z)[1]>P.wall+1.5+rad&&(agua||L.H(x,z)>1.6)&&W.ocup.every(o=>Math.hypot(o[0]-x,o[1]-z)>o[2]+rad);
  W.poner=(n,t,rad,f,cond,cerca)=>{let k=0;for(let i=0;i<n*40&&k<n;i++){
    const o=P.pos(r()*P.len,(r()<.5?-1:1)*(P.wall+2+rad+r()*(cerca||60)));
    if(Math.abs(o.x)>225||Math.abs(o.z)>175||(cond&&!cond(o.x,o.z))||!W.libre(o.x,o.z,rad))continue;
    W.ocup.push([o.x,o.z,rad]);const q=P.near(o.x,o.z)[0];f(o.x,alto(o.x,o.z),o.z,Math.atan2(P.x[q]-o.x,P.z[q]-o.z));k++}};
  W.cartel=(txt,x,y,z,ry,w,h,bg,fg)=>{const t=lienzo(512,Math.round(512*h/w),(c,a,b)=>{c.fillStyle=bg;c.fillRect(0,0,a,b);c.fillStyle=fg;let f=b*.72;do{c.font=`${f}px Lilita, sans-serif`;f-=2}while(c.measureText(txt).width>a*.9);c.textAlign='center';c.textBaseline='middle';c.fillText(txt,a/2,b*.54)});
    const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:t,side:THREE.DoubleSide,toneMapped:false}));m.position.set(x,y,z);m.rotation.y=ry;S.add(m);return m};
  ({rambla:[[-52,42,36],[52,40,36],[0,56,14]],torreon:[[-2,105,20]],tanque:[[76,42,26]],puerto:[],faro:[[32,20,24]]})[L.id].forEach(o=>W.ocup.push(o));
  L.deco(W);
  // Público, autos estacionados, faroles y arco de largada
  const nP=celu?110:190;for(let i=0;i<nP;i++){const cerca=i<nP*.45,s=cerca?(r()-.3)*80:r()*P.len,sd=r()<.5?-1:1,o=P.pos(s,sd*(P.wall+1.3+r()*2.2));if(L.H(o.x,o.z)<1.5||P.near(o.x,o.z)[1]<P.wall+.9)continue;E.gente(W,o.x,o.y-.25,o.z,o.a+(sd>0?Math.PI/2:-Math.PI/2))}
  if(L.autos)for(let s=40;s<P.len-20;s+=7.5){if(r()<.55)continue;const sd=r()<.5?1:-1,o=P.pos(s,sd*(P.wall+4.9));if(L.H(o.x,o.z)<2||P.near(o.x,o.z)[1]<P.wall+4.2||W.ocup.some(q=>Math.hypot(q[0]-o.x,q[1]-o.z)<q[2]*.8+2))continue;E.auto(W,o.x,alto(o.x,o.z)-.02,o.z,o.a+(r()<.5?Math.PI:0))}
  const luces=[];
  for(let s=14,k=0;s<P.len;s+=L.noche?26:44,k++){const sd=k%2?1:-1,o=P.pos(s,sd*(P.wall+.8));if(P.near(o.x,o.z)[1]<P.wall+.3)continue;const ry=o.a+(sd>0?Math.PI/2:-Math.PI/2);E.farol(W,o.x,o.y,o.z,ry);luces.push([o.x+Math.sin(ry)*1.4,o.y+5.3,o.z+Math.cos(ry)*1.4,s,sd])}
  {const o=P.pos(0,0),w=P.wall+1,g=W.g.at(o.x,o.y,o.z,o.a);for(const s of[-1,1]){g.rb(s*w,4,0,1.5,10,1.5,.3,'#f7f2e4').rb(s*w,.4,0,2.3,1.6,2.3,.3,'#e4573d').rb(s*w,9.1,0,2,.7,2,.25,'#e4573d');for(let k=0;k<5;k++)g.box(s*w,1.6+k*1.5,0,1.56,.6,1.56,k%2?'#fff':'#1f2226')}
   g.rb(0,7.65,0,w*2,3,.7,.25,'#e4573d');for(let k=-12;k<=12;k++)W.l.at(o.x,o.y,o.z,o.a).box(k*w/13,9.2,0,.28,.28,.28,k%2?'#ffe38a':'#fff');
   for(const s of[-1,1])W.cartel('MARDEL KART',o.x+Math.sin(o.a)*.38*s,o.y+7.65,o.z+Math.cos(o.a)*.38*s,o.a+(s<0?Math.PI:0),w*1.7,2.3,'#e4573d','#fff6da');
   // guirnaldas de banderines sobre la largada
   for(let f=1;f<=4;f++){const a=P.pos(f*13,-P.wall-.6),b=P.pos(f*13,P.wall+.6);g.at(0,0,0);g.cyl(a.x,a.y,a.z,.09,7,'#f7f2e4',1,5).cyl(b.x,b.y,b.z,.09,7,'#f7f2e4',1,5);const n=22,an=Math.atan2(-(b.z-a.z),b.x-a.x);for(let k=0;k<n;k++){const t=(k+.5)/n,y=6.9-Math.sin(t*Math.PI)*1.2;g.at(lerp(a.x,b.x,t),lerp(a.y,b.y,t)+y,lerp(a.z,b.z,t),an).box(0,0,0,1.15,.04,.04,'#fff').add(PRIM.roof,0,0,0,.05,-.62,.62,['#e4573d','#ffcb2e','#1a9fc0','#fff6e4'][k%4],Math.PI/2)}}}
  // Terreno con textura
  const aW=280,aH=230,datos=new Uint8Array(aW*aH*4);for(let j=0;j<aH;j++)for(let i=0;i<aW;i++){const v=clamp((L.H((i+.5)*2-280,(j+.5)*2-230)+6)/12,0,1)*255;datos.set([v,v,v,255],(j*aW+i)*4)}
  const alT=new THREE.DataTexture(datos,aW,aH);alT.magFilter=alT.minFilter=THREE.LinearFilter;alT.needsUpdate=true;
  const manchas=(w,f)=>{const t=lienzo(w,w,(c)=>{c.fillStyle='#e6e6e6';c.fillRect(0,0,w,w);f(c,w)});t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;return t};
  const texSuelo=manchas(512,(c,w)=>{for(let i=0;i<60;i++){const x=r()*w,y=r()*w,R=30+r()*70,g=c.createRadialGradient(x,y,0,x,y,R),v=r()<.5?'255,255,255':'120,120,110';g.addColorStop(0,`rgba(${v},.22)`);g.addColorStop(1,`rgba(${v},0)`);for(const a of[-w,0,w])for(const b of[-w,0,w]){c.save();c.translate(a,b);c.fillStyle=g;c.fillRect(x-R,y-R,2*R,2*R);c.restore()}}
    for(let i=0;i<(L.pasto?9000:5000);i++){c.fillStyle=`rgba(${r()<.5?'255,255,255':'60,60,40'},${.08+r()*.16})`;L.pasto?c.fillRect(r()*w,r()*w,1.4,4+r()*7):c.fillRect(r()*w,r()*w,1+r()*2,1+r()*2)}});
  {const step=celu?5:4,nx=Math.round(560/step),nz=Math.round(460/step),pos=[],col=[],uv=[],idx=[],c1=col3(L.suelo),c2=col3(L.arena||L.suelo),c=new THREE.Color(),moj=col3('#a48f6c');
   for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){const x=-280+i*step,z=-230+j*step,h=alto(x,z);pos.push(x,h,z);uv.push(x/11,z/11);
     c.copy(c1).lerp(c2,L.arenaZ?smooth((z-L.arenaZ+8)/12):0);if(L.mar)c.lerp(moj,.75*smooth((1.1-h)/.9));c.offsetHSL((r()-.5)*.012,0,(Math.sin(x*.05)*Math.cos(z*.043))*.035+(r()-.5)*.02);col.push(c.r*1.12,c.g*1.12,c.b*1.12)}
   for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const a=j*(nx+1)+i,b=a+1,d=a+nx+1,e=d+1;idx.push(a,d,b,b,d,e)}
   const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
   const m=new THREE.Mesh(g,new THREE.MeshLambertMaterial({vertexColors:true,map:texSuelo}));m.receiveShadow=true;S.add(m)}
  // Cintas que siguen la pista. Con color, cada tramo lleva su propio color (franjas nítidas)
  const cinta=(l1,l2,y1,y2,mat,colF,rep=16,ur=1)=>{const p=[],uv=[],co=[],nn=[],ix=[],c=new THREE.Color(),paso=1;
    const plano=Math.abs(y1-y2)<.12,V=Math.max(1,Math.round(P.len/rep));let q=0;
    const vert=(k,l,y,v,u)=>{const a=k%N,tx=P.tx[a],tz=P.tz[a];p.push(P.x[a]-tz*l,P.y[a]+y,P.z[a]+tx*l);uv.push(u,v);if(plano)nn.push(0,1,0);else{const s=l>0?-1:1,sg=y2>=y1?1:-1;nn.push(-tz*s*sg,.25,tx*s*sg)}if(colF)co.push(c.r,c.g,c.b);q++};
    for(let i=0;i<N;i+=paso){if(colF)c.set(colF(i));const v0=i/N*V,v1=(i+paso)/N*V;vert(i,l1,y1,v0,0);vert(i,l2,y2,v0,ur);vert(i+paso,l1,y1,v1,0);vert(i+paso,l2,y2,v1,ur);const a=q-4;ix.push(a,a+1,a+2,a+1,a+3,a+2)}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setAttribute('normal',new THREE.Float32BufferAttribute(nn,3));if(colF)g.setAttribute('color',new THREE.Float32BufferAttribute(co,3));g.setIndex(ix);
    const m=new THREE.Mesh(g,mat);m.receiveShadow=true;S.add(m);return m};
  const lam=o=>{const m=new THREE.MeshLambertMaterial({side:THREE.DoubleSide,...o});m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal=normalize(vNormal);')};return m}; // ambas caras con la misma luz
  const vereda=manchas(256,(c,w)=>{c.fillStyle='#f0f0f0';c.fillRect(0,0,w,w);const n=8,t=w/n;for(let i=0;i<n;i++)for(let j=0;j<n;j++){const v=205+r()*45|0;c.fillStyle=`rgb(${v},${v},${v})`;c.fillRect(i*t+1.5,j*t+1.5,t-3,t-3);if((i+j)%4===0){c.fillStyle='rgba(120,90,60,.16)';c.fillRect(i*t+1.5,j*t+1.5,t-3,t-3)}}c.fillStyle='rgba(60,50,40,.25)';for(let i=0;i<=n;i++){c.fillRect(i*t-1,0,2,w);c.fillRect(0,i*t-1,w,2)}});
  cinta(-P.wall-2.4,P.wall+2.4,-.06,-.06,lam({color:L.borde,map:vereda}),null,5,5.6);
  const AW=512,AH=1024,tr=[];const asf=lienzo(AW,AH,(c,w,h)=>{c.fillStyle=L.asf;c.fillRect(0,0,w,h);
      for(let i=0;i<22000;i++){const v=r();c.fillStyle=`rgba(${v<.5?'255,255,255':'0,0,0'},${.03+r()*.07})`;const q=1+r()*2;c.fillRect(r()*w,r()*h,q,q)}
      for(const x of[.27,.36,.64,.73]){const g=c.createLinearGradient(w*(x-.05),0,w*(x+.05),0);g.addColorStop(0,'rgba(10,10,14,0)');g.addColorStop(.5,'rgba(10,10,14,.3)');g.addColorStop(1,'rgba(10,10,14,0)');c.fillStyle=g;c.fillRect(w*(x-.05),0,w*.1,h)}
      for(let i=0;i<4;i++){c.fillStyle='rgba(20,22,28,.28)';c.fillRect(40+r()*(w-180),60+r()*(h-240),50+r()*90,50+r()*130)}
      c.strokeStyle='rgba(12,12,16,.5)';c.lineWidth=1.6;for(let i=0;i<9;i++){let x=r()*w,y=60+r()*(h-300);c.beginPath();c.moveTo(x,y);for(let k=0;k<9;k++)c.lineTo(x+=(r()-.5)*34,y+=12+r()*16);c.stroke()}
      c.fillStyle='#f6f1e2';c.fillRect(16,0,11,h);c.fillRect(w-27,0,11,h);c.fillStyle='#ffd23f';for(const y of[60,572])c.fillRect(w/2-6,y,12,260);
      for(let i=0;i<1500;i++){c.fillStyle='rgba(60,60,66,.4)';const x=[21,w-21,w/2][i%3]+(r()-.5)*14;c.fillRect(x,r()*h,2,2)}});
  asf.wrapT=THREE.RepeatWrapping;asf.anisotropy=celu?4:12;
  const rug=L.mojado?lienzo(256,512,(c,w,h)=>{c.fillStyle='#a0a0a0';c.fillRect(0,0,w,h);for(let i=0;i<26;i++){const x=r()*w,y=r()*h,a=14+r()*34;for(const o of[-h,0,h]){const g=c.createRadialGradient(x,y+o,a*.35,x,y+o,a);g.addColorStop(0,'rgba(28,28,28,1)');g.addColorStop(1,'rgba(28,28,28,0)');c.fillStyle=g;c.fillRect(x-a,y+o-a,2*a,2*a)}}}):null;if(rug){rug.colorSpace=THREE.NoColorSpace;rug.wrapT=THREE.RepeatWrapping}
  cinta(-P.hw,P.hw,0,0,new THREE.MeshStandardMaterial({map:asf,side:THREE.DoubleSide,roughness:L.mojado?1:.86,roughnessMap:rug,metalness:0,envMapIntensity:L.mojado?1.5:.45}),null,28);
  const vc=lam({vertexColors:true}),pia=i=>(i>>1)%2?'#fbf7ec':'#d8392a';
  cinta(-P.hw-.9,-P.hw,.12,.02,vc,pia);cinta(P.hw,P.hw+.9,.02,.12,vc,pia);
  const mu=i=>L.muro[(i>>2)%2],mu2=i=>'#'+col3(mu(i)).multiplyScalar(1.12).getHexString(),mu3=i=>'#'+col3(mu(i)).multiplyScalar(.62).getHexString();
  for(const s of[-1,1]){cinta(s*P.wall,s*P.wall,-.3,.18,vc,mu3);cinta(s*P.wall,s*P.wall,.18,.95,vc,mu);cinta(s*(P.wall-.12),s*(P.wall+.62),1.06,1.06,vc,mu2);cinta(s*(P.wall-.12),s*(P.wall-.12),.9,1.06,vc,mu3);cinta(s*(P.wall+.62),s*(P.wall+.62),1.06,-1.8,vc,mu)}
  // Carteles sobre los muros
  {const at=lienzo(1024,1024,(c,w)=>{BANDAS.forEach((t,i)=>{const y=i*128,[a,b]=BCOL[i];c.fillStyle=a;c.fillRect(0,y,w,128);c.fillStyle=b;c.fillRect(0,y+8,w,5);c.fillRect(0,y+115,w,5);c.font='84px Lilita, sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(t,w/2,y+69);for(const x of[60,w-60]){c.beginPath();c.arc(x,y+64,22,0,TAU);c.fill()}})}),p=[],uv=[],ix=[];at.anisotropy=8;
    for(let s=30,k=0;s<P.len-14;s+=celu?34:23,k++)for(const sd of[-1,1]){const b=(k*3+(sd>0?4:0))%8,n=6;for(let i=0;i<=n;i++){const u=i/n,o=P.pos(s+u*9.5,sd*(P.wall-.03));for(const y of[.2,.9]){p.push(o.x,o.y+y,o.z);uv.push(sd>0?1-u:u,1-(b+(y<.5?.99:.01))/8)}if(i<n){const a=p.length/3-2;ix.push(a,a+1,a+2,a+1,a+3,a+2)}}}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(ix);S.add(new THREE.Mesh(g,new THREE.MeshBasicMaterial({map:at,side:THREE.DoubleSide,color:L.noche?'#b8bfe0':'#ffffff',toneMapped:false})))}
  const calco=(s,w,l,tex,y=.05)=>{const seg=4,p=[],uv=[],ix=[];for(let i=0;i<=seg;i++){for(const e of[-1,1]){const t=P.pos(s-l/2+l*i/seg,e*w/2);p.push(t.x,t.y+y,t.z);uv.push(e>0?1:0,i/seg)}if(i<seg){const a=i*2;ix.push(a,a+1,a+2,a+1,a+3,a+2)}}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(ix);const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({map:tex,side:THREE.DoubleSide,transparent:true,polygonOffset:true,polygonOffsetFactor:-2}));S.add(m)};
  calco(0,P.hw*2,3,lienzo(256,48,(c)=>{for(let i=0;i<16;i++)for(let j=0;j<3;j++){c.fillStyle=(i+j)%2?'#1c1f24':'#fff';c.fillRect(i*16,j*16,16,16)}}));
  const turTex=lienzo(256,256,(c,w,h)=>{const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#24d0ff');g.addColorStop(1,'#0b6fc0');c.fillStyle=g;c.fillRect(0,0,w,h);c.strokeStyle='#fff';c.lineWidth=9;c.strokeRect(8,8,w-16,h-16);c.lineJoin='round';for(const y of[92,160,228]){for(const[lw,co]of[[38,'#ff8a1f'],[24,'#ffe95a']]){c.strokeStyle=co;c.lineWidth=lw;c.beginPath();c.moveTo(48,y);c.lineTo(128,y-56);c.lineTo(208,y);c.stroke()}}}),turM=[];
  const zonas=[];
  L.turbos.forEach((f,i)=>{const lat=[-3,3,0][i%3],s=f*P.len,o=P.pos(s,lat),g=new THREE.PlaneGeometry(4.6,5.2),mt=new THREE.MeshBasicMaterial({map:turTex,toneMapped:false}),m=new THREE.Mesh(g,mt);g.rotateX(-Math.PI/2);g.rotateY(Math.PI);turM.push(mt);
    m.position.set(o.x,o.y+.07,o.z);const dy=P.yS(s+3)-P.yS(s-3);m.rotation.set(-Math.atan2(dy,6),o.a,0,'YXZ');S.add(m);zonas.push({t:'turbo',s,lat,hw:2.4,hl:2.8})});
  L.rampas.forEach((f,i)=>{const s=f*P.len,lat=i%2?-2.6:2.6,o=P.pos(s,lat),g=W.g.at(o.x,o.y,o.z,o.a);
    g.add(PRIM.box,0,.35,0,5.4,.35,5.6,'#f2b134',0,-.26);for(const[y,z]of[[.17,-1.9],[.56,-.6],[.95,.75],[1.3,2.05]])g.add(PRIM.box,0,y+.03,z,4.6,.08,.55,'#e4573d',0,-.26);for(const q of[-1,1])g.add(PRIM.box,q*2.75,.5,0,.2,.5,5.7,'#fff6e4',0,-.26);
    zonas.push({t:'rampa',s,lat,hw:2.8,hl:2.6})});
  // Mallas unidas
  const mS=new THREE.MeshLambertMaterial({vertexColors:true}),solM=W.g.mesh(mS);solM.castShadow=solM.receiveShadow=true;S.add(solM);
  if(W.l.p.length)S.add(W.l.mesh(new THREE.MeshBasicMaterial({vertexColors:true,toneMapped:false})));
  // Público que salta (en la placa de video)
  const tP={value:0};{const m=W.p.mesh(new THREE.MeshLambertMaterial({vertexColors:true}));m.geometry.setAttribute('fase',new THREE.Float32BufferAttribute(W.fase,2));m.material.onBeforeCompile=s=>{s.uniforms.tP=tP;s.vertexShader='uniform float tP;attribute vec2 fase;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed.y+=abs(sin(tP*5.+fase.x))*fase.y;transformed.x+=sin(tP*2.5+fase.x)*.05;')};m.receiveShadow=true;S.add(m)}
  // Matas de pasto
  if(L.pasto){const n=celu?1300:3600,g=new THREE.BufferGeometry(),p=[],co=[],a=col3(L.pasto[0]),b=col3(L.pasto[1]);for(let k=0;k<6;k++){const q=k/6*TAU+k,x=Math.cos(q)*.22,z=Math.sin(q)*.22,w=.075,lx=Math.cos(q)*.28,lz=Math.sin(q)*.28;p.push(x-w*Math.sin(q),0,z+w*Math.cos(q),x+w*Math.sin(q),0,z-w*Math.cos(q),x+lx,.75+k%3*.2,z+lz);co.push(a.r,a.g,a.b,a.r,a.g,a.b,b.r,b.g,b.b)}
    g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('color',new THREE.Float32BufferAttribute(co,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(p.map((_,i)=>i%3===1?1:0),3));
    const m=new THREE.InstancedMesh(g,new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide}),n),d=new THREE.Object3D();let k=0;m.material.onBeforeCompile=s=>{s.uniforms.tP=tP;s.vertexShader='uniform float tP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed.x+=sin(tP*1.8+instanceMatrix[3].x*.3+instanceMatrix[3].z*.2)*.16*position.y;')};
    for(let i=0;i<n*3&&k<n;i++){const o=P.pos(r()*P.len,(r()<.5?-1:1)*(P.wall+2.6+r()*r()*22));if(L.H(o.x,o.z)<1.8||P.near(o.x,o.z)[1]<P.wall+2.4)continue;d.position.set(o.x,alto(o.x,o.z)-.05,o.z);d.rotation.y=r()*6;const e=.8+r()*.9;d.scale.set(e,e*(.7+r()*.6),e);d.updateMatrix();m.setMatrixAt(k++,d.matrix)}m.count=k;m.receiveShadow=true;S.add(m)}
  // Mar, veleros y gaviotas
  let agua=null;const barcos=[];
  if(L.mar){agua=new THREE.Mesh(new THREE.PlaneGeometry(1500,1300),aguaMat(L,sol,alT));agua.material.uniforms.al.value=alT;agua.rotation.x=-Math.PI/2;S.add(agua);
    for(let i=0;i<5;i++){const g=new Geo();g.at(0,0,0).add(PRIM.proa,0,.3,1.5,2,1.2,3,'#fbf7ec').box(0,-.3,-.6,2,1.2,4.2,'#fbf7ec').box(0,.55,-.6,2.1,.12,4.3,['#e4573d','#1a9fc0','#ffcb2e'][i%3]).cyl(0,.8,.4,.08,9,'#e9e4d8',1,5);g.add(PRIM.roof,0,1.4,-1.3,.08,8,3.4,'#ffffff').add(PRIM.roof,0,1.4,1.9,.08,6,2.6,['#e4573d','#74acdf','#ffcb2e'][i%3]);const m=g.mesh(mS);m.scale.setScalar(1.7);m.position.set(-200+i*95+r()*40,0,190+r()*70);m.userData.x=m.position.x;S.add(m);barcos.push(m)}}
  const gav=[];const gg=new THREE.BufferGeometry();gg.setAttribute('position',new THREE.Float32BufferAttribute([0,0,.35,1.7,0,-.25,0,0,-.35, 0,0,.35,0,0,-.35,-1.7,0,-.25],3));
  for(let i=0;i<12;i++){const m=new THREE.Mesh(gg.clone(),new THREE.MeshBasicMaterial({color:L.noche?'#8890b8':'#fff',side:THREE.DoubleSide}));m.userData={R:30+r()*90,h:18+r()*16,v:.12+r()*.16,f:r()*6,cx:(r()-.5)*160,cz:40+r()*50};S.add(m);gav.push(m)}
  // Halos y charcos de luz
  const halo=lienzo(128,128,(c)=>{const g=c.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.18,'rgba(255,255,255,.55)');g.addColorStop(.5,'rgba(255,255,255,.13)');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(0,0,128,128)});
  if(L.noche){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(luces.flatMap(l=>l.slice(0,3)),3));S.add(new THREE.Points(g,new THREE.PointsMaterial({map:halo,size:6.5,color:'#ffd98a',transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fog:false})));
    const p=[],uv=[],ix=[];for(const l of luces){const n=5;for(let i=0;i<=n;i++)for(let j=0;j<=n;j++){const o=P.pos(l[3]+(i/n-.5)*20,l[4]*(P.wall-3.6)+(j/n-.5)*15);p.push(o.x,o.y+.06,o.z);uv.push(i/n,j/n);if(i<n&&j<n){const a=p.length/3-1,b=n+1;ix.push(a,a+1,a+b,a+1,a+b+1,a+b)}}}
    const q=new THREE.BufferGeometry();q.setAttribute('position',new THREE.Float32BufferAttribute(p,3));q.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));q.setIndex(ix);S.add(new THREE.Mesh(q,new THREE.MeshBasicMaterial({map:halo,color:'#c98f3c',transparent:true,opacity:.75,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-3})))}
  {const s=new THREE.Sprite(new THREE.SpriteMaterial({map:halo,color:L.sol[0],transparent:true,opacity:L.noche?.35:.6,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));s.scale.setScalar(L.noche?150:330);s.position.copy(sol).multiplyScalar(640);S.add(s)}
  let haz=null;
  if(L.id==='faro'){const g=new THREE.CylinderGeometry(.8,14,190,20,8,true);g.translate(0,-95,0);g.rotateX(-Math.PI/2);const p=g.attributes.position,co=[];for(let i=0;i<p.count;i++){const k=Math.pow(1-Math.min(1,Math.abs(p.getZ(i))/190),1.6);co.push(k,k*.93,k*.68)}g.setAttribute('color',new THREE.Float32BufferAttribute(co,3));
    haz=new THREE.Group();for(const a of[0,Math.PI]){const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.42,depthWrite:false,side:THREE.DoubleSide,fog:false,blending:THREE.AdditiveBlending}));m.rotation.y=a;haz.add(m)}const s=new THREE.Sprite(new THREE.SpriteMaterial({map:halo,color:'#fff0b8',transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));s.scale.setScalar(26);haz.add(s);haz.position.set(28,alto(28,18)+36.5,18);S.add(haz)}
  // Luces: la sombra de la ciudad se calcula una sola vez (rápido en celulares)
  S.add(new THREE.HemisphereLight(L.amb[0],L.amb[1],L.amb[2]));
  const sun=new THREE.DirectionalLight(L.sol[0],L.sol[1]);sun.position.copy(sol).multiplyScalar(330);sun.castShadow=true;const sc=sun.shadow.camera;sc.left=sc.bottom=-235;sc.right=sc.top=235;sc.near=10;sc.far=640;sun.shadow.mapSize.setScalar(celu?2048:4096);sun.shadow.bias=-.0012;sun.shadow.normalBias=.5;sun.shadow.autoUpdate=false;sun.shadow.needsUpdate=true;S.add(sun);
  // Cajas de objetos
  const cajas=[],cg=rbox(1.75,1.75,1.75,.22),ct=lienzo(256,256,(c,w)=>{const g=c.createLinearGradient(0,0,w,w);g.addColorStop(0,'#ffd84a');g.addColorStop(.5,'#ff7a4d');g.addColorStop(1,'#2fb5e0');c.fillStyle=g;c.fillRect(0,0,w,w);c.strokeStyle='#fff';c.lineWidth=16;c.strokeRect(20,20,w-40,w-40);c.fillStyle='#fff';c.font='170px Lilita, sans-serif';c.textAlign='center';c.textBaseline='middle';c.lineWidth=12;c.strokeStyle='#0003';c.strokeText('?',w/2,w*.55);c.fillText('?',w/2,w*.55)}),cm=new THREE.MeshStandardMaterial({map:ct,emissiveMap:ct,emissive:'#fff',emissiveIntensity:.55,roughness:.15,metalness:.1,envMapIntensity:1.4,transparent:true,opacity:.93});
  L.cajas.forEach(f=>{for(let k=0;k<4;k++){const s=f*P.len,lat=(k-1.5)*P.hw*.48,o=P.pos(s,lat),m=new THREE.Mesh(cg,cm);m.position.set(o.x,o.y+1.35,o.z);S.add(m);cajas.push({s,lat,m,t:0,y:o.y+1.35})}});
  return{L,P,S,W,zonas,cajas,sol,halo,
    anima(t,dt){tP.value=t;if(agua){agua.material.uniforms.t.value=t;agua.position.y=Math.sin(t*.7)*.1}
      if(haz)haz.rotation.y=t*.7;turM.forEach((m,i)=>m.color.setScalar(.88+.22*Math.sin(t*7+i)));
      barcos.forEach((b,i)=>{b.position.x=b.userData.x+Math.sin(t*.03+i)*40;b.rotation.set(Math.sin(t*.9+i)*.04,Math.PI/2*(Math.cos(t*.03+i)>0?1:-1),Math.sin(t*.7+i)*.06)});
      for(const m of gav){const u=m.userData,a=u.f+t*u.v;m.position.set(u.cx+Math.cos(a)*u.R,u.h+Math.sin(t+u.f)*2,u.cz+Math.sin(a)*u.R);m.rotation.y=-a;const w=Math.sin(t*6+u.f)*.6,p=m.geometry.attributes.position;p.setY(1,w);p.setY(5,w);p.needsUpdate=true}
      for(const c of cajas){c.t=Math.max(0,c.t-dt);c.m.visible=c.t<=0;c.m.rotation.set(.5,t*1.6+c.lat,.3);c.m.position.y=c.y+Math.sin(t*2.5+c.lat)*.15}},
    tirar(){S.traverse(o=>{if(o.isSprite||o.userData.comun)return;if(o.geometry!==cg)o.geometry?.dispose();if(o.material){o.material.map?.dispose();o.material.roughnessMap?.dispose();o.material.dispose()}});halo.dispose();alT.dispose();cielo.fondo.dispose();cielo.env.dispose();sun.shadow.map?.dispose()}};
}

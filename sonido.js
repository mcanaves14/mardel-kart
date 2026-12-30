// Sonido 100% sintetizado
const Son={on:true,mus:true,
  iniciar(){if(this.c){this.c.resume();return}try{const c=this.c=new(window.AudioContext||window.webkitAudioContext)();this.m=c.createGain();this.m.gain.value=.5;this.m.connect(c.destination);
    this.gm=c.createGain();this.gm.gain.value=.16;this.gm.connect(this.m);
    const o=this.o=c.createOscillator(),o2=this.o2=c.createOscillator(),f=this.f=c.createBiquadFilter(),g=this.ge=c.createGain();o.type='sawtooth';o2.type='square';f.type='lowpass';f.frequency.value=400;g.gain.value=0;o.connect(f);o2.connect(f);f.connect(g);g.connect(this.m);o.start();o2.start();
    const n=c.createBuffer(1,c.sampleRate,c.sampleRate),d=n.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;this.r=n;
    const s=c.createBufferSource();s.buffer=n;s.loop=true;const bf=c.createBiquadFilter();bf.type='bandpass';bf.frequency.value=1500;this.gd=c.createGain();this.gd.gain.value=0;s.connect(bf);bf.connect(this.gd);this.gd.connect(this.m);s.start();this.paso=0;this.prox=c.currentTime+.1;setInterval(()=>this.musica(),60)}catch(e){this.c=null}},
  silencio(v){this.on=!v;if(this.m)this.m.gain.value=v?0:.5},
  motor(v,act,derr){if(!this.c)return;const t=this.c.currentTime,f=48+v*4.6;this.o.frequency.setTargetAtTime(f,t,.05);this.o2.frequency.setTargetAtTime(f*.502,t,.05);this.f.frequency.setTargetAtTime(260+v*26,t,.05);this.ge.gain.setTargetAtTime(act?.085:0,t,.08);this.gd.gain.setTargetAtTime(act&&derr?.07:0,t,.04)},
  n(f,t0,d,v,tipo='square',dst,f2){const c=this.c,o=c.createOscillator(),g=c.createGain();o.type=tipo;o.frequency.setValueAtTime(f,t0);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t0+d);g.gain.setValueAtTime(v,t0);g.gain.exponentialRampToValueAtTime(.001,t0+d);o.connect(g);g.connect(dst||this.m);o.start(t0);o.stop(t0+d+.02)},
  ruido(t0,d,v,fr,dst){const c=this.c,s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();s.buffer=this.r;f.type='highpass';f.frequency.value=fr;g.gain.setValueAtTime(v,t0);g.gain.exponentialRampToValueAtTime(.001,t0+d);s.connect(f);f.connect(g);g.connect(dst||this.m);s.start(t0,Math.random()*.5,d+.05)},
  fx(k){if(!this.c||!this.on)return;const t=this.c.currentTime,n=(...a)=>this.n(...a);({
    caja(){[660,880,1175,1568].forEach((f,i)=>n(f,t+i*.05,.12,.16))},turbo(){n(180,t,.5,.25,'sawtooth',null,900)},mini(){n(400,t,.22,.18,'sawtooth',null,1100)},
    golpe:()=>{n(420,t,.5,.3,'square',null,60);this.ruido(t,.3,.3,500)},tirar(){n(900,t,.18,.2,'triangle',null,300)},salto(){n(300,t,.3,.2,'triangle',null,900)},choque:()=>{this.ruido(t,.1,.22,300)},
    tormenta:()=>{this.ruido(t,1.4,.45,120);n(90,t,1.2,.3,'sawtooth',null,40)},mate(){[523,659,784,1047,1319].forEach((f,i)=>n(f,t+i*.07,.18,.16,'triangle'))},
    tic(){n(440,t,.18,.28)},ya(){n(880,t,.6,.3)},vuelta(){[784,1047].forEach((f,i)=>n(f,t+i*.1,.2,.18))},fin(){[523,659,784,1047,784,1047].forEach((f,i)=>n(f,t+i*.13,.25,.2))},ui(){n(620,t,.07,.12,'triangle')}})[k]?.()},
  // Melodías originales (semitonos sobre la tónica; null = silencio)
  temas:[{b:150,r:57,a:[0,5,7,0],m:[12,16,19,16,17,16,14,12,17,21,24,21,19,17,16,14,19,23,26,23,24,23,19,17,16,14,12,14,16,12,null,null]},
    {b:132,r:52,a:[0,-4,3,-2],k:1,m:[12,null,15,19,17,15,14,null,12,15,20,19,17,null,15,14,15,19,22,24,22,19,17,15,14,17,22,20,19,17,14,null]},
    {b:158,r:55,a:[0,9,5,7],m:[19,null,16,12,14,16,19,21,24,21,19,16,12,14,16,null,17,21,24,21,17,16,14,12,14,19,23,21,19,17,16,14]},
    {b:140,r:50,a:[0,3,5,7],k:1,m:[12,12,15,12,17,15,12,10,15,15,19,15,22,19,17,15,17,17,20,17,24,20,19,17,19,23,26,23,22,19,17,14]},
    {b:146,r:54,a:[0,-4,-7,-5],k:1,m:[24,null,19,15,null,19,22,20,20,null,15,12,null,15,19,17,17,null,12,8,null,12,15,19,19,17,14,11,14,17,19,null]}],
  tema:0,musica(){const c=this.c;if(!c||!this.mus||!this.on||document.hidden){if(c)this.prox=c.currentTime+.1;return}const T=this.temas[this.tema],d=60/T.b/2*(this.rapido?.86:1);if(this.prox<c.currentTime-.3)this.prox=c.currentTime;
    while(this.prox<c.currentTime+.2){const p=this.paso++%64,i=p%32,t=this.prox,h=s=>440*2**((T.r+s-69)/12),ac=T.a[i>>3],G=this.gm;
      const m=T.m[i];if(m!=null)this.n(h(m+(p>=32&&i%4===3?0:0)),t,d*1.3,.34,p<32?'square':'sawtooth',G);
      this.n(h(ac-12+(i%4===2?7:0)),t,d*.9,i%2?.25:.55,'triangle',G);if(i%2)for(const x of[0,T.k?3:4,7])this.n(h(ac+x+(T.k&&(ac===3||ac===-4||ac===-2)?(x===3?1:0):0)),t,d*.4,.1,'square',G);
      if(i%4===0)this.n(130,t,.12,.9,'sine',G,45);if(i%4===2)this.ruido(t,.1,.35,1400,G);this.ruido(t,.03,.13,6000,G);this.prox+=d}}
};

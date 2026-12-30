// Red: cada jugador publica su estado completo y ve el de los demás.
// 'link': conexión directa entre celulares (WebRTC); la nube solo los presenta.
// 'claude': sala de claude.ai cuando el juego se abre ahí. 'solo': sin red.
const Red={
  modo:'solo',yo:'yo',mio:{},otros:new Map(),visto:new Map(),con:new Map(),alCaer:null,sala:'',LUG:9,
  poner(p){for(const k in p)p[k]===null?delete this.mio[k]:this.mio[k]=p[k];this.sucio=true},
  todos(){const l=[[this.yo,this.mio]];for(const e of this.otros)l.push(e);return l},
  async detectar(){
    if(window.claude?.use){try{const r=await Promise.race([window.claude.use('room'),new Promise(f=>setTimeout(()=>f(null),15000))]);if(r){this.room=r;return'claude'}}catch(e){}return null}
    return this.sala&&window.Peer&&window.RTCPeerConnection?'link':null},
  // Se ocupa el primer lugar libre de la sala; el nombre sale del link familiar
  lugar(n){return new Promise((ok,mal)=>{const p=new Peer(`mdk-${this.sala}-${n}`,window.MDK_PEER||{});let f=false;const fin=(g,v)=>{if(!f){f=true;clearTimeout(r);g(v)}},r=setTimeout(()=>{p.destroy();fin(mal,new Error('tiempo'))},12000);
    p.on('open',()=>fin(ok,p));p.on('error',e=>{if(f)return;if(e.type==='unavailable-id'){p.destroy();fin(ok,null)}else{p.destroy();fin(mal,e)}})})},
  enchufar(c){const P=this.peer;if(!P){c.close();return}const n=+c.peer.split('-').pop();if(!c.peer.startsWith(`mdk-${this.sala}-`)||!(n>=1&&n<=this.LUG)||n===this.n){c.close();return}
    // Lo que llega tarde, después de salir de la sala, se descarta
    c.on('open',()=>{if(this.peer!==P){c.close();return}const v=this.con.get(n);this.con.set(n,c);if(v&&v!==c)v.close();this.sucio=true});
    c.on('data',d=>{if(this.peer!==P)return;if(this.con.get(n)!==c)this.con.set(n,c);if(d&&typeof d==='object'&&d.g){this.otros.set('j'+n,d);this.visto.set(n,performance.now())}});
    c.on('close',()=>{if(this.con.get(n)===c)this.baja1(n)});c.on('error',()=>{})},
  baja1(n){this.con.delete(n);this.otros.delete('j'+n);this.visto.delete(n)},
  llamar(n){if(n===this.n||this.con.has(n)||!this.peer||this.peer.disconnected)return;try{const c=this.peer.connect(`mdk-${this.sala}-${n}`,{serialization:'json',reliable:false});if(c)this.enchufar(c)}catch(e){}},
  async entrar(m,pref=1){this.salir();this.modo=m;this.mio={};
    if(m==='link'){
      // Primero el lugar del propio personaje: así casi siempre alcanza con una sola conexión.
      // Si el servicio rechaza (varios entrando a la vez desde la misma casa), espera y reintenta.
      const cola=[pref,1,2,3,4,5,6,7,8,9].filter((n,i,l)=>n>=1&&n<=this.LUG&&l.indexOf(n)===i);let fallas=0;
      while(cola.length&&!this.peer){let p;try{p=await this.lugar(cola[0])}catch(e){if(++fallas>6)throw e;await new Promise(r=>setTimeout(r,700*fallas+Math.random()*1500));continue}
        if(this.modo!==m){p?.destroy();throw new Error('cancelado')}
        if(p){this.peer=p;this.n=cola[0];this.yo='j'+this.n}else cola.shift()}
      if(!this.peer)throw new Error('llena');const p=this.peer;
      p.on('connection',c=>this.enchufar(c));p.on('error',e=>{if(!['peer-unavailable','webrtc','network'].includes(e.type))console.warn('red',e.type)});
      p.on('disconnected',()=>{setTimeout(()=>{if(this.peer===p&&!p.destroyed)try{p.reconnect()}catch(e){}},2500)});
      for(let n=1;n<=this.LUG;n++)this.llamar(n);
      this.conocidos=new Map();
    }
    if(m==='claude'){const r=this.cuarto=await this.room.join('mardel');
      this.baja=r.onPeers(c=>{this.otros.clear();for(const p of c.peers){if(p.sameTab)this.yo=p.peer;else if(p.kind==='viewer'&&p.presence.g)this.otros.set(p.peer,p.presence)}},()=>{this.otros.clear();this.alCaer?.()});
    }
    if(m!=='solo'){let u=0,q=0;this.reloj=setInterval(()=>{const t=performance.now();
      if(m==='link'&&t-q>1000){q=t;for(const[n,v]of this.visto){this.conocidos.set(n,t);if(t-v>7000)this.baja1Cerrar(n)}
        // si alguien conocido se cortó, se lo vuelve a buscar durante un par de minutos
        for(const[n,v]of this.conocidos)if(!this.con.has(n)){if(t-v>150000)this.conocidos.delete(n);else if((t/1000|0)%5===this.n%5)this.llamar(n)}}
      if(!this.sucio&&t-u<1500)return;this.sucio=false;u=t;
      if(m==='link'){if(this.mio.g)for(const c of this.con.values())if(c.open&&(c.dataChannel?.bufferedAmount||0)<30000)try{c.send(this.mio)}catch(e){}}
      else if(this.cuarto){const p={...this.mio};for(const k of this.pub||[])if(!(k in p))p[k]=null;this.pub=Object.keys(this.mio);this.cuarto.presence(p).catch(()=>{})}
    },m==='link'?45:60);await new Promise(r=>setTimeout(r,m==='link'?2200:1300))}
  },
  baja1Cerrar(n){const c=this.con.get(n);this.baja1(n);try{c?.close()}catch(e){}},
  salir(){clearInterval(this.reloj);const p=this.peer;this.peer=null;for(const c of this.con.values())try{c.close()}catch(e){}this.con.clear();this.visto.clear();p?.destroy();
    this.baja?.();this.baja=null;this.cuarto?.leave?.().catch(()=>{});this.cuarto=null;this.pub=null;this.otros.clear();this.yo='yo';this.modo='solo';this.mio={}}
};
// Al cerrar o recargar, el lugar se libera en el momento
addEventListener('pagehide',()=>{if(Red.modo!=='solo')Red.salir()});
addEventListener('pageshow',e=>{if(e.persisted)location.reload()});

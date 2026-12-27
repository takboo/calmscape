import {gain,filter,pan,route,target} from '../nodes.js';
// Thunder: each storm event = optional near "crack" + a rolling rumble made of several bumps.
// Energy sits at 80-900 Hz (audible on laptop speakers), not only in the sub-bass.
// The first roll arrives 6-16 s after the layer is enabled so it is clear the layer works.
const waits={rare:[60,120],occasional:[28,70],frequent:[14,35]};
export function thunder(c,noise,dest,r,onThunder=()=>{}) {
  let next,frequency;
  const pending=[];
  function attack(param,level,at,tau){
    target(param,level,at,tau);
    pending.push({param,at});
  }
  function tap(color,node,t0,t1){
    route(noise[color],node);
    // A fast offline render can pass the cleanup time before onended runs.
    // Let its scheduled envelopes finish and release the graph with the context.
    if(typeof c.startRendering==='function')return;
    const clock=new ConstantSourceNode(c,{offset:0});clock.connect(node);clock.start(t0);clock.stop(t1);
    clock.onended=()=>{try{noise[color].disconnect(node);}catch{}node.disconnect();clock.disconnect();};
  }
  function storm(t0){
    const dist=r(),side=r.range(-.7,.7),out=pan(c,side,dest);
    const delay=Math.min(2.5,dist*2.5);
    const soundAt=t0+delay;
    const len=r.range(6,11);
    // Rumble: brown + pink, low-passed by distance, shaped by 3-6 decaying rolls.
    const lp=filter(c,'lowpass',900-550*dist,.5),hp=filter(c,'highpass',55,.6),env=gain(c,0,out);
    const pinkMix=gain(c,.35,lp);
    lp.connect(hp).connect(env);
    tap('brown',lp,soundAt,soundAt+len+3);tap('pink',pinkMix,soundAt,soundAt+len+3);
    const peak=r.range(.5,.8)*(1.15-.5*dist);
    attack(env.gain,peak*.55,soundAt,r.range(.08,.3));
    let t=soundAt+r.range(.25,.7);
    for(let i=0,n=r.int(3,6);i<n;i++){
      const p=peak*(1-i/(n+1.5))*r.range(.75,1.1);
      target(env.gain,p,t,r.range(.05,.18));
      t+=r.range(.5,1.6);
      target(env.gain,p*.45,t-.3,r.range(.25,.5));
    }
    target(env.gain,0,t,r.range(1.2,2.2));
    // Crack: only when the strike is near.
    if(dist<.45){
      const bp=filter(c,'bandpass',r.range(1200,2600),.7),crack=gain(c,0,out);
      bp.connect(crack);tap('pink',bp,soundAt,soundAt+2);
      const lvl=.55*(1-dist/.45);
      attack(crack.gain,lvl,soundAt+.01,.004);target(crack.gain,0,soundAt+.03,r.range(.12,.3));
    }
    return {t0,soundAt,delay,dist,side,peak};
  }
  return {
    update(s,t=c.currentTime){
      if(s.on!==false)return;
      next=undefined;
      // Each envelope starts at zero. Leave its whole decay intact once it sounds.
      for(const {param,at} of pending)if(at>=t)param.cancelScheduledValues(at);
      pending.length=0;
    },
    schedule(a,b,s){
      // The lookahead window can advance past an attack before playback reaches it.
      while(pending.length&&pending[0].at<c.currentTime)pending.shift();
      if(next===undefined||frequency!==s.frequency||next<a-1){next=a+r.range(6,16);frequency=s.frequency;}
      while(next<b){
        const ev=storm(next);
        next+=r.range(...waits[s.frequency]);
        try{onThunder(ev);}catch{}
      }
    }
  };
}

import {gain,filter,pan,target} from '../nodes.js';
export function thunder(c,noise,dest,r) {
  let next,frequency;
  return {schedule(a,b,s){
    const wait=()=>r.range(...({rare:[95,150],occasional:[65,120],frequent:[45,75]}[s.frequency]));
    if(next===undefined || next<a || frequency!==s.frequency) {next=a+wait();frequency=s.frequency;}
    while(next<b) {
      for(let i=0,n=r.int(3,5);i<n;i++) {
        const t=next+(i?r.range(.5,3):0),rise=r.range(.3,1.5),fall=r.range(4,9);
        const env=gain(c,0,pan(c,r.range(-.75,.75),dest)),lp=filter(c,'lowpass',r.range(150,450));
        noise.brown.connect(lp).connect(env);target(env.gain,r.range(.18,.5),t,rise/3);
        target(env.gain,0,t+rise,fall/5);
        // Disconnect continuous noise taps once the rumble has decayed.
        const clock=new ConstantSourceNode(c,{offset:0});clock.connect(env);clock.start(t);clock.stop(t+rise+fall*2);
        clock.onended=()=>{noise.brown.disconnect(lp);lp.disconnect();env.disconnect();};
      }
      next+=wait();
    }
  }};
}

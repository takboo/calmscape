import {rng} from '../../src/audio/rng.js';
import {firelight,seaBreeze} from '../letters/weather.js';
import {voyage} from '../letters/tide.js';

// The bell must actually swing past the striker. Use the porch clock
// rather than the first audio callback, even for a late listener.
export function chimes(from,to){
  const calls=[];
  for(let i=Math.max(0,Math.floor((from+6)/22));22*i-6<to;i++){
    // Wind pulses have compact support with a quiet gap at each end.
    const start=22*i-6;
    let prev=0,last=-Infinity;
    for(let t=start;t<Math.min(to,start+22);t+=.125){
      const a=seaBreeze(t);
      if(a.sail>.27&&prev<=.27&&t-last>5.3){
        last=t;
        if(t>=from)calls.push({t,weight:a.paper});
      }
      prev=a.sail;
    }
  }
  return calls;
}

export function crossings(seed,from,to){
  const out=[];
  for(let i=Math.max(0,Math.floor((from-41)/193));193*i-2<to;i++){
    const p=voyage(193*i,seed);
    if(p.calls&&p.centre>=from&&p.centre<to)out.push(p.centre);
  }
  return out;
}

// A knot in a log opens at a local maximum of the light already falling on
// the wall. Heat scales that light without moving the instant of the peak.
export function sparks(seed,from,to){
  const out=[];
  for(let i=Math.max(0,Math.floor(from/27));27*i<to;i++){
    const r=rng(seed+387713+2719*i);
    const start=27*i+(i?r.range(1.4,20):3.1);
    let t=start,high=0;
    for(let j=0;j<112;j++){
      const u=start+j/40,f=firelight(u,1);
      if(f>high){t=u;high=f}
    }
    if(t>=from&&t<to)out.push({t,x:r.range(-.56,-.11),weight:high,index:i});
  }
  return out;
}

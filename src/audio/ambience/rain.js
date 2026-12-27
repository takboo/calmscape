import {filter,gain,target} from '../nodes.js';
import {coloured,events,pulses} from './common.js';
export function rain(c,noise,dest,r) {
  const distance=filter(c,'lowpass',4800);distance.connect(dest);
  const bed=gain(c,.6,distance),hp=filter(c,'highpass',500);
  noise.pink.connect(hp).connect(filter(c,'lowpass',7000)).connect(bed);
  coloured(c,noise,'brown','lowpass',350,.707,bed,.22);
  const dropLevel=gain(c,1,distance),drops=pulses(c,dropLevel,r);
  const scatter=events(r,s=>r.wait(40+180*s.intensity),(t)=>{
    // Skewed level: mostly faint patter, an occasional close drop that reads as a distinct 'tik'.
    drops.push(t,r.range(1400,5500),r.range(3,8),r.range(-.85,.85),10**((-20+24*r()**3)/20),r.range(.0008,.003),r.range(.002,.006));
  });
  return {
    update(s,t,tau){
      const near=Math.max(0,Math.min(1,(s.proximity-.09)/(.3-.09)));
      target(dropLevel.gain,.2+.8*near,t,tau);
      target(bed.gain,.2+1.3*s.intensity,t,tau);
      target(distance.frequency,3000+6000*s.proximity,t,tau??.15);
    },
    schedule(a,b,s){scatter(a,b,s);drops.flush();}
  };
}

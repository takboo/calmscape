import {filter,gain,target} from '../nodes.js';
import {coloured,events,pulses} from './common.js';
export function rain(c,noise,dest,r) {
  const distance=filter(c,'lowpass',4800);distance.connect(dest);
  const bed=gain(c,.6,distance),hp=filter(c,'highpass',500);
  noise.pink.connect(hp).connect(filter(c,'lowpass',7000)).connect(bed);
  coloured(c,noise,'brown','lowpass',350,.707,bed,.22);
  const drops=pulses(c,distance,r);
  const scatter=events(r,s=>r.wait(40+180*s.intensity),(t)=>{
    drops.push(t,r.range(1500,6000),r.range(2,6),r.range(-.8,.8),10**(r.range(-30,-12)/20),r.range(.003,.015),.001);
  });
  return {update(s,t){target(bed.gain,.2+1.3*s.intensity,t);target(distance.frequency,3000+6000*s.proximity,t,.15);},
    schedule(a,b,s){scatter(a,b,s);drops.flush();}};
}

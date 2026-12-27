import {filter,gain,osc,target} from '../nodes.js';
import {coloured,events,pulses} from './common.js';
export function fire(c,noise,dest,r,flame=dest) {
  const bed=gain(c,.45,flame),breath=gain(c,.8,bed);
  osc(c,'sine',.3,gain(c,.2,breath.gain));
  // Body of the flame sits at 80-650 Hz; below that brown noise is just headphone pressure.
  const roar=filter(c,'lowpass',650,.6);noise.brown.connect(roar).connect(filter(c,'highpass',80,.6)).connect(gain(c,1.1,breath));
  const sparks=pulses(c,dest,r);
  const scatter=events(r,s=>r.wait(2+12*s.crackle),(t,s)=>{
    const count=r()<.09?r.int(3,8):1;
    for(let i=0;i<count;i++) {
      sparks.push(t,r.range(1000,5000),r.range(1.2,4),r.range(-.8,.8),r.range(.06,.32)*(.4+s.intensity),r.range(.001,.004),r.range(.005,.025));
      t+=r.range(.01,.04);
    }
    if(r()<.024) {
      const env=gain(c,0,dest);target(env.gain,.1,t,.002);target(env.gain,0,t+.005,.06);
      osc(c,'sine',150,env,t,t+.5);
    }
  });
  return {update(s,t,tau){target(bed.gain,.15+.75*s.intensity,t,tau);},schedule(a,b,s){scatter(a,b,s);sparks.flush();}};
}

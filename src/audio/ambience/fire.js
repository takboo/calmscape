import {gain,osc,target} from '../nodes.js';
import {coloured,events,pulses} from './common.js';
export function fire(c,noise,dest,r) {
  const bed=gain(c,.45,dest),breath=gain(c,.8,bed);
  osc(c,'sine',.3,gain(c,.2,breath.gain));
  coloured(c,noise,'brown','lowpass',450,.707,breath);
  const sparks=pulses(c,dest,r);
  const scatter=events(r,s=>r.wait(2+12*s.crackle),(t,s)=>{
    const count=r()<.09?r.int(3,8):1;
    for(let i=0;i<count;i++) {
      sparks.push(t,r.range(1000,5000),r.range(1.2,4),r.range(-.8,.8),r.range(.08,.45)*(.4+s.intensity),r.range(.001,.004),r.range(.005,.025));
      t+=r.range(.01,.04);
    }
    if(r()<.024) {
      const env=gain(c,0,dest);target(env.gain,.1,t,.002);target(env.gain,0,t+.005,.06);
      osc(c,'sine',150,env,t,t+.5);
    }
  });
  return {update(s,t){target(bed.gain,.15+.75*s.intensity,t);},schedule(a,b,s){scatter(a,b,s);sparks.flush();}};
}

import {gain,hz,osc,target} from '../../nodes.js';
export function melody(c,dest) {
  return (note,t,vel)=>{
    const env=gain(c,0,dest);
    target(env.gain,vel,t,.001);target(env.gain,0,t+.003,.8);
    osc(c,'sine',hz(note),env,t,t+5);
    osc(c,'sine',2*hz(note),gain(c,.126,env),t,t+5);
  };
}

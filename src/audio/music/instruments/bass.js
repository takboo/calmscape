import {filter,gain,hz,osc,target} from '../../nodes.js';
export function bass(c,dest) {
  const lp=filter(c,'lowpass',220);lp.connect(dest);
  return (note,t,vel) => {
    const env=gain(c,0,lp);
    target(env.gain,vel,t,.008/3);target(env.gain,0,t+.008,.9);
    osc(c,'sine',hz(note),env,t,t+6);
    osc(c,'triangle',hz(note),gain(c,.251,env),t,t+6);
  };
}

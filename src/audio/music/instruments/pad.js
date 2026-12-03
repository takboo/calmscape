import {filter,gain,hz,osc,pan,target} from '../../nodes.js';
export function pad(c,dest) {
  const sides=[-.75,.75].map(p=>{
    // Two poles more of low-pass smooth the saw buzz; the high-pass keeps the bed out of the bass.
    const lp=filter(c,'lowpass',900,.5);
    lp.connect(filter(c,'lowpass',1600,.5)).connect(filter(c,'highpass',90,.6)).connect(pan(c,p,dest));return lp;
  });
  const lfo=osc(c,'sine',.07,gain(c,250,sides[0].frequency));
  lfo.connect(gain(c,250,sides[1].frequency));
  return (note,t,vel,hold) => sides.forEach((side,i)=>{
    const env=gain(c,0,side);
    target(env.gain,vel/4,t,2.5/3);target(env.gain,0,t+hold,4/5);
    for (const cents of [-7,0,7]) osc(c,'sawtooth',hz(note),env,t,t+hold+6,cents+(i?1:-1)*1.5);
    osc(c,'triangle',hz(note)/2,gain(c,.5,env),t,t+hold+6);
  });
}

import {filter,gain,target} from '../nodes.js';
export function noise(c,sources,dest) {
  const lp=filter(c,'lowpass',4000);lp.connect(dest);
  const colors=Object.fromEntries(Object.entries(sources).map(([name,src])=>{
    const g=gain(c,0,lp);src.connect(g);return [name,g];
  }));
  return {update(s,t,tau){for(const [name,g] of Object.entries(colors)) target(g.gain,+(name===s.color),t,tau);
    target(lp.frequency,300*(16000/300)**s.brightness,t,tau??.15);}};
}

import {filter,gain,target} from '../nodes.js';
import {coloured} from './common.js';
export function ocean(c,noise,dest,r) {
  const lp=filter(c,'lowpass',700),swell=gain(c,.22,dest),foam=gain(c,.04,dest);
  noise.brown.connect(lp);noise.pink.connect(gain(c,.55,lp));lp.connect(swell);
  coloured(c,noise,'pink','highpass',2000,.707,foam);
  let next=0;
  return {schedule(a,b,s){next=Math.max(next,a);while(next<b) {
    const rise=r.range(3,5),fall=r.range(5,8),crest=.6+s.size;
    target(swell.gain,crest,next,rise*.45);target(lp.frequency,1200+3800*(1-s.distance),next,rise*.5);
    target(swell.gain,.14,next+rise,fall*.32);target(lp.frequency,350,next+rise,fall*.3);
    target(foam.gain,.18*(1-s.distance*.75),next+rise,.35);target(foam.gain,.008,next+rise+.9,fall*.28);
    next+=rise+fall;
  }}};
}

import {gain,pan,target} from '../nodes.js';
import {coloured} from './common.js';
export function stream(c,noise,dest,r) {
  const water=gain(c,.8,dest);
  const bands=[-.8,-.25,.25,.8].map(p=>({bp:coloured(c,noise,'pink','bandpass',1200,r.range(6,12),pan(c,p,water),2),next:0}));
  coloured(c,noise,'brown','lowpass',360,.707,water,.28);
  return {update(s,t){target(water.gain,.25+s.flow,t);},schedule(a,b,s){for(const band of bands) {
    band.next=Math.max(a,band.next);while(band.next<b){
      target(band.bp.frequency,r.range(600,3000),band.next,.012);
      band.next+=r.range(.03,.12)/(s.flow+.5);
    }
  }}};
}

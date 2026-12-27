import {filter,gain,osc,shape,target} from '../nodes.js';
export function tape(c,dest) {
  const delay = new DelayNode(c,{maxDelayTime:.05,delayTime:.012});
  const wow = gain(c,.0012*.4,delay.delayTime), flutter = gain(c,.00008*.4,delay.delayTime);
  osc(c,'sine',.45,wow);
  osc(c,'sine',6.3,flutter);
  const warm = filter(c,'lowpass',14000*(4500/14000)**.6);
  delay.connect(shape(c)).connect(gain(c,Math.tanh(1.6)/1.6))
    .connect(filter(c,'highshelf',7000,.707,-5)).connect(filter(c,'lowshelf',150,.707,1.5))
    .connect(filter(c,'peaking',360,.85,-1.6)).connect(filter(c,'peaking',1650,.8,1.25))
    .connect(warm).connect(filter(c,'highpass',35)).connect(dest);
  return {input:delay,update:(s,t) => {
    target(wow.gain,.0012*s.tape,t,.15); target(flutter.gain,.00008*s.tape,t,.15);
    target(warm.frequency,14000*(4500/14000)**s.warmth,t,.15);
  }};
}

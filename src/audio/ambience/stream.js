import {filter,gain,route,target} from '../nodes.js';
import {coloured} from './common.js';
// Brook = Minnaert bubbles (AudioWorklet) over a soft broadband rush and a little low body.
// The previous resonant-band sweep is gone: it read as whistling rather than water.
export function stream(c,noise,dest,r) {
  const water=gain(c,.8,dest);
  const bubbles=new AudioWorkletNode(c,'calmscape-bubbles',{numberOfInputs:0,outputChannelCount:[2],processorOptions:{seed:r.seed()}});
  // Gentle band-limit so the smallest bubbles never get glassy.
  const tame=filter(c,'lowpass',3800,.6);route(bubbles,tame);tame.connect(gain(c,.9,water));
  const rush=coloured(c,noise,'pink','bandpass',1100,.4,water,.42);
  coloured(c,noise,'brown','lowpass',300,.707,water,.3);
  const rate=bubbles.parameters.get('rate');
  return {update(s,t){
    target(water.gain,.3+.9*s.flow,t);
    target(rate,s.on===false?0:60+340*s.flow,t,.2); // stop spawning (and spending CPU) while the layer is off
    target(rush.frequency,900+500*s.flow,t,.2);
  }};
}

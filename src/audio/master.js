import {gain,target} from './nodes.js';
import {level} from '../state.js';
export function master(c) {
  const glue = new DynamicsCompressorNode(c,{threshold:-20,knee:12,ratio:2.5,attack:.02,release:.25});
  const limiter = new DynamicsCompressorNode(c,{threshold:-3,knee:0,ratio:20,attack:.002,release:.1});
  const volume = gain(c,0);
  const transport = gain(c,0);
  const analyser = new AnalyserNode(c,{fftSize:512});
  glue.connect(limiter).connect(volume).connect(transport).connect(analyser).connect(c.destination);
  return { input:glue,analyser,
    volume:(v,mute) => target(volume.gain,mute ? 0 : level(v),c.currentTime),
    fade:(on,seconds=1.5) => {
      transport.gain.cancelScheduledValues(c.currentTime);
      target(transport.gain,on ? 1 : 0,c.currentTime,seconds/6);
    } };
}

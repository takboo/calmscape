import {gain,target} from './nodes.js';
import {level} from '../state.js';
export function master(c) {
  const glue = new DynamicsCompressorNode(c,{threshold:-20,knee:12,ratio:2.5,attack:.02,release:.25});
  const limiter = new DynamicsCompressorNode(c,{threshold:-3,knee:0,ratio:20,attack:.002,release:.1});
  const volume = gain(c,0);
  let transport = gain(c,0);
  const analyser = new AnalyserNode(c,{fftSize:512});
  glue.connect(limiter).connect(volume).connect(transport).connect(analyser).connect(c.destination);
  return { input:glue,analyser,
    // An OS interruption can freeze an open gate without a pause fade.
    // Swap it only while the clock is frozen so even the first sample is quiet.
    interrupted(){
      volume.disconnect(transport);
      transport.disconnect();
      transport=gain(c,0);
      volume.connect(transport).connect(analyser);
    },
    volume:(v,mute) => target(volume.gain,mute ? 0 : level(v),c.currentTime),
    fade:(on,seconds=1.5,afterStop=false) => {
      const t=c.currentTime, gate=transport.gain;
      gate.cancelScheduledValues(t);
      // Drain the frozen tape, reflections and compressor buffers before fading back in.
      if(afterStop)target(gate,0,t,.001);
      target(gate,on ? 1 : 0,t+(afterStop ? .072 : 0),seconds/6);
      if(!on)target(gate,0,t+seconds*2/3,seconds/30);
    } };
}

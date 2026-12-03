import {filter,gain,osc,shape,target} from '../../nodes.js';
export function drums(c,dest,r) {
  // Soft lofi kick: no sub tail below ~45 Hz; the low-pass is opened a little so hats register at low level.
  const bus=filter(c,'lowpass',7000);bus.connect(shape(c,1.15)).connect(filter(c,'highpass',45,.6)).connect(dest);
  const noise=c.createBuffer(1,c.sampleRate,c.sampleRate);
  const samples=noise.getChannelData(0);
  for (let i=0;i<samples.length;i++) samples[i]=r.range(-1,1);
  return (kind,t,vel)=>{
    const env=gain(c,0,bus);
    target(env.gain,vel,t,.0007);
    target(env.gain,0,t+.002,kind==='kick'?.11:kind==='hat'?.03:.07);
    if (kind==='kick') {
      const o=osc(c,'sine',120,env,t,t+1);target(o.frequency,56,t,.03);
    } else {
      const src=new AudioBufferSourceNode(c,{buffer:noise});
      const lp=kind==='hat'?filter(c,'highpass',7000):filter(c,'bandpass',1600,.8);
      src.connect(lp).connect(env);src.start(t,r.range(0,.4),.55);
      if (kind==='rim') {
        const body=gain(c,0,bus);target(body.gain,.55*vel,t,.0007);target(body.gain,0,t+.002,.05);
        osc(c,'sine',185,body,t,t+.5);
      }
    }
  };
}

import {filter,gain,osc,shape,target} from '../../nodes.js';
export function drums(c,dest,r) {
  const bus=filter(c,'lowpass',5500);bus.connect(shape(c,1.15)).connect(dest);
  const noise=c.createBuffer(1,c.sampleRate,c.sampleRate);
  const samples=noise.getChannelData(0);
  for (let i=0;i<samples.length;i++) samples[i]=r.range(-1,1);
  return (kind,t,vel)=>{
    const env=gain(c,0,bus);
    target(env.gain,vel,t,.0007);
    target(env.gain,0,t+.002,kind==='kick'?.18:kind==='hat'?.03:.07);
    if (kind==='kick') {
      const o=osc(c,'sine',110,env,t,t+1.5);target(o.frequency,48,t,.04);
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

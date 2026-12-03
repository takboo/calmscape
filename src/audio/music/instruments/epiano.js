import {filter,gain,hz,osc,pan,target,route} from '../../nodes.js';
export function epiano(c,dest) {
  const stereo=pan(c,0,dest), trem=gain(c,.92,stereo), lfo=osc(c,'sine',4.5,gain(c,.08,trem.gain));
  lfo.connect(gain(c,.25,stereo.pan));
  // 1:1 FM puts a sideband at 0 Hz and the +3 cent chorus beats against the shared
  // modulator, so strip the subsonic smear and keep the chord out of the bass register.
  const lowCut=filter(c,'highpass',110,.6);lowCut.connect(trem);
  return (note,t,vel,hold) => {
    const f=hz(note),off=t+hold+2;
    const tone=filter(c,'lowpass',1800+2600*vel);route(tone,lowCut);
    const env=gain(c,0,tone);
    target(env.gain,vel,t,.004/3);target(env.gain,0,t+.004,1.6*2**((60-note)/48));
    target(env.gain,0,t+hold,.4);
    const main=osc(c,'sine',f,gain(c,.64,env),t,off);
    const chorus=osc(c,'sine',f,gain(c,.36,env),t,off,3);
    for (const [ratio,index,tail,tau] of [[1,1.8,.4,.35],[14,.6,0,.04]]) {
      const mod=gain(c,f*ratio*index);route(mod,main.frequency);route(mod,chorus.frequency);
      target(mod.gain,f*ratio*tail,t,tau);
      osc(c,'sine',f*ratio,mod,t,off);
    }
  };
}

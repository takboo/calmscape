import {scene,level} from '../state.js';
import {rng} from './rng.js';
import {gain,filter,target,finishRoutes} from './nodes.js';
import {master} from './master.js';
import {reverb} from './reverb.js';
import {scheduler} from './scheduler.js';
import {tape} from './music/tape.js';
import {generator} from './music/generator.js';
import {rain} from './ambience/rain.js';
import {thunder} from './ambience/thunder.js';
import {wind} from './ambience/wind.js';
import {ocean} from './ambience/ocean.js';
import {fire} from './ambience/fire.js';
import {stream} from './ambience/stream.js';
import {night} from './ambience/night.js';
import {noise} from './ambience/noise.js';
import {customLayer} from './ambience/custom.js';

// Fixed source calibration precedes the master dynamics. Faders retain their dB law.
const trims={rain:6.35,thunder:20,wind:9,ocean:7.5,fire:8.2,stream:7,night:32,noise:6.8};
// Per-mode makeup so switching modes does not jump in loudness (Ambient Focus is sparse by design).
const modeTrim={'ambient-focus':1.75,'lofi-chill':1,'piano-night':1.1,off:1};
export async function createEngine(ctx,{seed=1,onChord=()=>{},onThunder=()=>{}}={}) {
  await ctx.audioWorklet.addModule(new URL('./worklets/noise-processor.js',import.meta.url));
  const r=rng(seed),out=master(ctx),ambient=filter(ctx,'highpass',40,.6);
  // 4th-order sub cut: brown-noise beds otherwise put most of their energy below 40 Hz (headphone pressure).
  ambient.connect(filter(ctx,'highpass',40,.6)).connect(out.input);
  const musicFader=gain(ctx,0,gain(ctx,15,out.input));
  const tapeFX=tape(ctx,musicFader),ir=reverb(ctx,r),wet=gain(ctx,.55,musicFader);
  ir.connect(wet);
  const music=generator(ctx,tapeFX.input,ir,rng(r.seed()));
  const noiseNode=new AudioWorkletNode(ctx,'calmscape-noise',{numberOfInputs:0,numberOfOutputs:3,
    outputChannelCount:[2,2,2],processorOptions:{seed:r.seed()}});
  const sources=Object.fromEntries(['white','pink','brown'].map((color,i)=>{
    const bus=gain(ctx);noiseNode.connect(bus,i);return [color,bus];
  }));
  const built={},custom=new Map();
  for(const [id,make] of Object.entries({rain,thunder,wind,ocean,fire,stream,night,noise})) {
    const volume=gain(ctx,0,gain(ctx,trims[id],ambient)),gate=gain(ctx,0,volume);
    built[id]={volume,gate,source:id==='thunder'?make(ctx,sources,gate,rng(r.seed()),onThunder):make(ctx,sources,gate,rng(r.seed()))};
  }
  let state=scene(),step=0,next=0,reported='';
  function syncCustom(id,entry,t) {
    const s=state.custom.find(x=>x.id===id),asMusic=state.music.customId===id;
    target(entry.amb.gain,s?.on && !asMusic ? 1 : 0,t,1.2);
    target(entry.vol.gain,s?level(s.volume):0,t);
    target(entry.fx.gain,s?.on && asMusic && state.music.customTape?1:0,t,1.2);
    target(entry.clean.gain,s?.on && asMusic && !state.music.customTape?1:0,t,1.2);
    if(s) entry.source.update(s,t);
  }
  function apply(s) {
    state=s;
    const t=ctx.currentTime,m=s.music;
    out.volume(s.master,s.muted);tapeFX.update(m,t);music.update(m,t);
    target(musicFader.gain,level(m.volume)*(m.customId?1:modeTrim[m.mode]??1),t);target(wet.gain,m.reverb,t);
    for(const [id,entry] of Object.entries(built)) {
      const p=s.layers[id];
      target(entry.volume.gain,level(p.volume),t);target(entry.gate.gain,+p.on,t,1.2);entry.source.update?.(p,t);
    }
    for(const [id,e] of custom) syncCustom(id,e,t);
  }
  const clock=scheduler(ctx,(a,b)=>{
    next=Math.max(a,next);
    while(next<b) {
      const duration=60/state.music.bpm/4;
      const t=next+(step%2?duration*(2*state.music.swing-1):0);
      const label=music.step(step,t,state.music);
      if(label!==reported) {reported=label;onChord(label);}
      step++;next+=duration;
    }
    for(const [id,entry] of Object.entries(built)) {
      if(state.layers[id].on) entry.source.schedule?.(a,b,state.layers[id]);
    }
    for(const [id,e] of custom) if(state.music.customId===id || state.custom.some(v=>v.id===id && v.on)) e.source.schedule(a,b);
  });
  apply(state);
  return {apply,analyser:out.analyser,hidden:clock.hidden,fade:out.fade,
    start(){clock.start();out.fade(true);},stop:clock.stop,
    offline(seconds){out.fade(true);clock.offline(seconds);finishRoutes(ctx);},
    addFile(id,buffer){
      if(custom.has(id)) return;
      const vol=gain(ctx,0,ambient),amb=gain(ctx,0,vol),fx=gain(ctx,0,tapeFX.input),clean=gain(ctx,0,musicFader);
      const split=gain(ctx,1,amb);split.connect(fx);split.connect(clean);
      const entry={source:customLayer(ctx,buffer,split),amb,vol,fx,clean};custom.set(id,entry);syncCustom(id,entry,ctx.currentTime);
    },
    removeFile(id){
      const e=custom.get(id);if(!e)return;
      custom.delete(id);
      const cleanup=()=>{e.source.stop();for(const n of [e.vol,e.amb,e.fx,e.clean])n.disconnect();};
      if(ctx.state!=='running'){cleanup();return;}
      const t=ctx.currentTime;
      for(const n of [e.amb,e.fx,e.clean])target(n.gain,0,t,.08);
      const tail=new ConstantSourceNode(ctx,{offset:0});tail.connect(e.vol);
      tail.onended=()=>{tail.disconnect();cleanup();};tail.start(t);tail.stop(t+.8);
    },
    bell(){
      const t=ctx.currentTime;
      for(const [f,v] of [[523.25,.085],[783.99,.032],[1046.5,.015]]) {
        const g=gain(ctx,0,out.input),o=new OscillatorNode(ctx,{frequency:f});
        o.connect(g);target(g.gain,v,t,.025);target(g.gain,0,t+.12,.5);o.start(t);o.stop(t+4);
      }
    }
  };
}

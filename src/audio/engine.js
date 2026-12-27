import {acoustics} from './acoustics.js';
import {scene,level,musicMode} from '../state.js';
import {rng} from './rng.js';
import {gain,filter,route,target,finishRoutes} from './nodes.js';
import {spatial} from './spatial.js';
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
const retuneTau=.002,resumeTau=.001,muteTau=.012;
// Per-mode makeup so switching modes does not jump in loudness (Ambient Focus is sparse by design).
const modeTrim={'ambient-focus':1.75,'lofi-chill':1,'piano-night':1.1,off:1};
export async function createEngine(ctx,{seed=1,onChord=()=>{},onThunder=()=>{},onSpatialUnavailable}={}) {
  await ctx.audioWorklet.addModule(new URL('./worklets/noise-processor.js',import.meta.url));
  const r=rng(seed),out=master(ctx),ambient=filter(ctx,'highpass',40,.6);
  // 4th-order sub cut: brown-noise beds otherwise put most of their energy below 40 Hz (headphone pressure).
  ambient.connect(filter(ctx,'highpass',40,.6)).connect(out.input);
  const room=acoustics(ctx,ambient,out.input,rng(seed^0x65ad91));
  // Keep makeup gain after tape saturation, on the performance alone.
  const bus=gain(ctx,15,room.music),liveFader=gain(ctx,0,bus),recordFader=gain(ctx,0,bus);
  const liveTape=tape(ctx,liveFader),recordTape=tape(ctx,recordFader);
  const ir=reverb(ctx,r),wet=gain(ctx,.55,liveFader);
  ir.connect(wet);
  const music=generator(ctx,liveTape.input,ir,rng(r.seed()));
  const noiseNode=new AudioWorkletNode(ctx,'calmscape-noise',{numberOfInputs:0,numberOfOutputs:3,
    outputChannelCount:[2,2,2],processorOptions:{seed:r.seed()}});
  const sources=Object.fromEntries(['white','pink','brown'].map((color,i)=>{
    const bus=gain(ctx);noiseNode.connect(bus,i);return [color,bus];
  }));
  const built={},custom=new Map(),parts=new Map();
  let field;
  for(const [id,make] of Object.entries({rain,thunder,wind,ocean,fire,stream,night,noise})) {
    const faders=[];
    function fader(part) {
      const node=gain(ctx,0);
      parts.set(part,room.weather(part,node));
      faders.push(node.gain);
      return node;
    }
    const output=fader(id),extra=id==='fire'?fader('flame'):id==='thunder'?onThunder:undefined;
    built[id]={faders,amount:null,targetGain:0,settledAt:0,source:make(ctx,sources,output,rng(r.seed()),extra)};
  }
  let state=scene(),step=0,next=0,reported='',offlineEnd=0,offVoices;
  // Only close routes that the listener dropped while paused. During the
  // audible fade use 12 ms, and once frozen drain quietly before reopening.
  let release=0,performanceRelease=1.2,liveTrim=1;
  function gate(node,on,t,trim=1,tau=1.2) {
    target(node.gain,on?trim:0,t,release&&!on ? release : tau);
  }
  function syncCustom(id,entry,t) {
    const s=state.custom.find(x=>x.id===id),asMusic=state.music.customId===id;
    // Only uncalibrated library files can also be used as independent ambience.
    // A cached radio side can never bypass the selector and music dial.
    const background=s?.on && !asMusic && s.trim===undefined;
    const selected=s?.on && asMusic;
    entry.active=background || selected;
    gate(entry.amb,background,t);
    // Closing a muted side before the tape keeps its tail out of the next
    // selection, even if the next decoder is slow and the dial has risen.
    const dial=state.music.volume;
    const closing=!dial||(!selected&&(release||dial>entry.dial));
    const tau=closing ? muteTau : entry.dial===0 ? .08 : 1.2;
    // An unrelated edit must not lengthen a fast release already in progress.
    entry.dial=closing?0:dial;
    target(entry.vol.gain,s?level(s.volume??.5):0,t);
    gate(entry.fx,selected && state.music.customTape,t,dial?s?.trim:0,tau);
    gate(entry.clean,selected && !state.music.customTape,t,dial?s?.trim:0,tau);
    if(s) entry.source.update(s,t);
    const end=offlineEnd||clock.horizon;
    if(entry.active && t<end)entry.source.schedule(t,end);
  }
  function apply(s) {
    const prepared=room.prepare(s);
    if(!field){
      // Keep the offline fan-in order: objects (when present), nature, files.
      field=spatial(ctx,ambient,onSpatialUnavailable);
      for(const [part,node] of parts)field.connect(part,node);
      for(const {vol} of custom.values())route(vol,ambient);
      // Legacy offline presets start from the default fader targets at t=0.
      // Never prime a live device or the rooms with an audible default mix.
      if(!s.coast && typeof ctx.startRendering==='function')applyMix(state);
    }
    applyMix(prepared);
  }
  function applyMix(s) {
    const muting=s.ambience===0&&state.ambience!==0;
    const t=ctx.currentTime;
    let m=s.music;
    // A radio may switch only mode on a preset whose instrument bank was off.
    // Honour explicit voice edits and never write defaults back into a save.
    if(s.coast){
      if(m.mode==='off')offVoices=m.voices;
      else if(m.voices===offVoices){
        if(Object.values(m.voices).some(v=>v.on))offVoices=undefined;
        else m={...m,voices:musicMode(m.mode).voices};
      }
    }
    // Edits made during a pause fade take effect only on the next apply().
    state={...s,music:{...m}};
    out.volume(s.master,s.muted);
    if(m.customId)recordTape.update(m,t);
    else if(m.mode!=='off')liveTape.update(m,t);
    // The shared dial may reopen before a recording arrives. Keep both the
    // instruments and their reverb closed after a mute, even on later edits.
    const performing=m.volume>0&&!m.customId&&m.mode!=='off';
    if(performing){
      performanceRelease=1.2;
      liveTrim=modeTrim[m.mode]??1;
    }
    else if(release||!m.volume)performanceRelease=release||muteTau;
    music.update(m,t,performanceRelease);
    const cutMusic=release && (!m.volume || (!m.customId && m.mode==='off'));
    const dial=cutMusic ? 0 : level(m.volume),tau=cutMusic ? release : .08;
    target(liveFader.gain,dial*liveTrim,t,tau);
    target(recordFader.gain,dial,t,tau);
    target(wet.gain,performing?m.reverb:0,t,performing ? .08 : performanceRelease);
    const ambience=level(s.ambience??1),fullBed=level(.36);
    let beds=0,hasNature=false;
    for(const id of Object.keys(built)) {
      const p=s.layers[id];
      if(!p.on||p.volume===0)continue;
      if(id!=='noise')hasNature=true;
      // Below the quietest preset fader, count each continuous layer by relative power.
      if(id!=='thunder')beds+=Math.min(1,(level(p.volume)/fullBed)**2);
    }
    const headroom=1/Math.sqrt(1+.34*Math.max(0,beds-1));
    // Defer an unused room without switching fading tails back to stereo.
    const surround=s.spatial===true;
    if(!surround || (hasNature && ambience>0))field.apply(surround,t);
    for(const [id,entry] of Object.entries(built)) {
      // Smooth the product once. A rising fader must never amplify a closing gate.
      const p=s.layers[id],amount=p.on?level(p.volume)*ambience:null;
      const value=(amount??0)*headroom*trims[id];
      const closing=release && value===0;
      if(muting || closing || value!==entry.targetGain) {
        // null means off, distinct from an active fader at zero.
        const sliding=muting || amount!==null && entry.amount!==null && amount!==entry.amount;
        const tau=closing ? release : sliding ? .08 : 1.2;
        for(const param of entry.faders)target(param,value,t,tau);
        // Seven time constants leave <0.1% of the tail. Only then retune ahead
        // of the fade-in, keeping the short ramp across successive slider events.
        if(!value)entry.settledAt=t+7*tau;
        else if(!entry.amount){
          // A layer enabled at zero can start silent without a previous fade.
          const quiet=entry.settledAt ? t>=entry.settledAt : entry.amount===0;
          entry.settledAt=quiet ? t+7*retuneTau : 0;
        }
        entry.targetGain=value;
      }
      // Leave the fading source at its last audible settings, even on later edits.
      if(amount>0) {
        entry.source.update?.(p,t,t<entry.settledAt ? retuneTau : undefined);
        // A newly enabled bed (or restarted storm) has no next offline tick.
        if(!entry.amount && t<offlineEnd)entry.source.schedule?.(t,offlineEnd,p);
      } else if(entry.amount>0 && (id==='stream'||id==='thunder'))entry.source.update({on:false},t);
      entry.amount=amount;
    }
    for(const [id,e] of custom) syncCustom(id,e,t);
    if(offlineEnd){
      scheduleMusic(t,offlineEnd);
      finishRoutes(ctx);
    }
  }
  function scheduleMusic(a,b) {
    if(state.music.mode==='off'||state.music.customId)return;
    next=Math.max(a,next);
    while(next<b) {
      const duration=60/state.music.bpm/4;
      const t=next+(step%2?duration*(2*state.music.swing-1):0);
      const label=music.step(step,t,state.music);
      if(label!==reported) {reported=label;onChord(label);}
      step++;next+=duration;
    }
  }
  function scheduleFiles(a,b){
    for(const e of custom.values())if(e.active)e.source.schedule(a,b);
  }
  const clock=scheduler(ctx,(a,b)=>{
    scheduleMusic(a,b);
    for(const [id,entry] of Object.entries(built)) {
      // Keep the one offline pass for enabled beds that start with the fader down.
      if(entry.amount>0 || (offlineEnd && id!=='thunder' && state.layers[id].on))
        entry.source.schedule?.(a,b,state.layers[id]);
    }
    scheduleFiles(a,b);
  });

  let playing=false;
  return {apply,analyser:out.analyser,
    hidden(value){room.hidden(value);clock.hidden(value);},
    cue(kind,strength=1){
      if(!playing||release||ctx.state==='closed'||(!offlineEnd&&ctx.state!=='running'))return false;
      const fired=room.cue(kind,strength);
      if(offlineEnd&&fired)finishRoutes(ctx);
      return fired;
    },
    fade(on,seconds){release=on?0:muteTau;out.fade(on,seconds);},
    start(){
      clock.start(scheduleFiles);
      playing=true;out.fade(true,undefined,release===resumeTau);release=0;
    },
    stop(){
      playing=false;
      if(ctx.state==='closed'){clock.close();return;}
      clock.stop();
      room.leave();
      if(!offlineEnd&&(ctx.state==='suspended'||ctx.state==='interrupted'))out.interrupted();
      else if(!release)out.fade(false,.072);
      release=resumeTau;
    },
    offline(seconds){playing=true;out.fade(true);offlineEnd=seconds;clock.offline(seconds);finishRoutes(ctx);},
    addFile(id,buffer){
      if(custom.has(id)) return;
      const vol=gain(ctx,0,field&&ambient),amb=gain(ctx,0,vol),fx=gain(ctx,0,recordTape.input),clean=gain(ctx,0,recordFader);
      const split=gain(ctx,1,amb);split.connect(fx);split.connect(clean);
      const entry={source:customLayer(ctx,buffer,split),amb,vol,fx,clean};custom.set(id,entry);syncCustom(id,entry,ctx.currentTime);
      if(offlineEnd)finishRoutes(ctx);
    },
    removeFile(id){
      const e=custom.get(id);if(!e)return;
      custom.delete(id);
      const cleanup=()=>{e.source.stop();for(const n of [e.vol,e.amb,e.fx,e.clean])n.disconnect();};
      if(!offlineEnd&&ctx.state!=='running'){cleanup();return;}
      const t=ctx.currentTime;
      for(const n of [e.amb,e.fx,e.clean])target(n.gain,0,t,.08);
      // Offline renders edit while suspended. Schedule the tail on the audio clock.
      if(offlineEnd){e.source.stop(t+.8);return;}
      const tail=new ConstantSourceNode(ctx,{offset:0});tail.connect(e.vol);
      tail.onended=()=>{tail.disconnect();cleanup();};tail.start(t);tail.stop(t+.8);
    },
    bell(){
      const t=ctx.currentTime;
      for(const [f,v] of [[523.25,.085],[783.99,.032],[1046.5,.015]]) {
        const g=gain(ctx,0,out.input),o=new OscillatorNode(ctx,{frequency:f});
        o.connect(g);target(g.gain,v,t,.025);target(g.gain,0,t+.12,.5);o.start(t);o.stop(t+4);
      }
      if(offlineEnd)finishRoutes(ctx);
    }
  };
}

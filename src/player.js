import {createEngine} from './audio/engine.js';

const fadeSeconds=1.5;

export function createPlayer(mix,{onState=()=>{},onThunder,onSpatialUnavailable}={},
  {AudioContext:Context=globalThis.AudioContext,createEngine:build=createEngine}={}) {
  let ctx,engine,initializing,suspending,pauseTimer,starting;
  let phase='idle',transition=0,background=false;
  const active=()=>phase==='starting'||phase==='playing';

  function report(next,error) {
    phase=next;
    onState(next==='interrupted'?'paused':next,error);
  }
  function thunder(event) {
    const storm=mix.layers.thunder;
    if(!active()||background||mix.muted||!mix.master||!mix.ambience||!storm.on||!storm.volume)return;
    const now=ctx.currentTime;
    if(now>=event.soundAt||event.t0<now-.25)return;
    onThunder?.(event,Math.max(0,(event.t0-now)*1000));
  }
  function contextChanged() {
    if(ctx.state==='closed'){
      ++transition;
      clearTimeout(pauseTimer);
      pauseTimer=undefined;
      ctx.onstatechange=null;
      engine?.stop();
      ctx=engine=initializing=suspending=undefined;
      report('error',new Error('AudioContext closed'));
    } else if(ctx.state!=='running'&&pauseTimer!==undefined){
      // The audio clock froze mid-fade. Retire its open gate before a replay.
      clearTimeout(pauseTimer);
      void stop();
    } else if((phase==='playing'&&ctx.state!=='running')||(phase==='starting'&&ctx.state==='interrupted')){
      ++transition;
      engine?.stop();
      report('interrupted');
    } else if(ctx.state==='running'&&!active()&&pauseTimer===undefined){
      if(phase==='interrupted')void play();
      else void stop();
    }
  }
  function stop() {
    pauseTimer=undefined;
    engine?.stop();
    if(suspending||!ctx||ctx.state==='suspended'||ctx.state==='closed')return suspending;
    const token=transition;
    const pending=ctx.suspend().catch(error=>{
      if(token===transition)report('error',error);
    }).finally(()=>{if(suspending===pending)suspending=undefined;});
    return suspending=pending;
  }
  function fail(error) {
    ++transition;
    clearTimeout(pauseTimer);
    report('error',error);
    return stop();
  }
  function play() {
    if(phase==='playing')return;
    if(phase==='starting')return starting;
    return starting=start();
  }
  async function start() {
    const token=++transition;
    clearTimeout(pauseTimer);
    pauseTimer=undefined;
    report('starting');
    try {
      if(token!==transition)return;
      if(!ctx){
        ctx=new Context({latencyHint:'playback'});
        ctx.onstatechange=contextChanged;
      }
      // Unlock in the gesture itself. A previous suspend must finish before a replay.
      if(suspending)await suspending;
      if(token!==transition)return;
      if(ctx.state!=='running')await ctx.resume();
      if(token!==transition){
        if(phase==='paused'&&!pauseTimer&&!suspending&&ctx?.state==='running')return stop();
        return;
      }
      if(!engine){
        const source=ctx;
        const current=()=>source===ctx&&source.state!=='closed';
        const ready=initializing??=build(source,{
          seed:crypto.getRandomValues(new Uint32Array(1))[0],
          onThunder(event){if(current())thunder(event);},
          onSpatialUnavailable(...args){if(current())onSpatialUnavailable?.(...args);}
        });
        try {
          const built=await ready;
          if(initializing===ready)engine=built;
        } finally {
          if(initializing===ready)initializing=undefined;
        }
      }
      if(token!==transition)return;
      if(ctx.state==='interrupted')return report('interrupted');
      if(ctx.state!=='running')throw new Error('AudioContext unavailable');
      engine.apply(mix);
      engine.start();
      engine.hidden(background);
      report('playing');
    } catch(error) {
      if(token===transition)return fail(error);
    }
  }
  function pause() {
    if(!active()&&phase!=='interrupted')return suspending;
    const playing=phase==='playing';
    ++transition;
    if(phase==='interrupted')phase='paused'; // Already reported as paused. Cancel auto-resume.
    else report('paused');
    if(suspending)return suspending;
    if(!playing||ctx.state!=='running')return stop();
    engine.fade(false,fadeSeconds);
    pauseTimer=setTimeout(stop,fadeSeconds*1000);
  }

  report('idle');
  return {
    play,pause,
    toggle(){return active()?pause():play();},
    apply(){
      // The mix stays editable while paused. Commit it before opening the next fade.
      if(phase!=='playing')return;
      try{engine.apply(mix);}catch(error){return fail(error);}
    },
    hidden(value){
      background=value;
      engine?.hidden(value);
      if(value||phase!=='interrupted')return;
      if(ctx.state==='running')return play();
      // Let contextChanged start playback. A blocked resume must leave Play
      // available to unlock the device in the next user gesture.
      return ctx.resume().catch(()=>{});
    }
  };
}

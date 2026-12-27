import test from 'node:test';
import assert from 'node:assert/strict';
import {createPlayer} from '../src/player.js';
import {scene} from '../src/state.js';
import {scheduler} from '../src/audio/scheduler.js';

function transport(t,{build,resume,suspend}={}) {
  t.mock.timers.enable({apis:['setTimeout']});
  const mix=scene(),states=[],contexts=[],engines=[],events=[];
  class AudioContext {
    currentTime=0;
    state='suspended';
    constructor(){contexts.push(this);}
    change(state){this.state=state;this.onstatechange?.();}
    async resume(){
      events.push('resume');
      if(resume)await resume();
      this.change('running');
    }
    async suspend(){
      events.push('suspend');
      if(suspend)await suspend();
      this.change('suspended');
    }
  }
  const player=createPlayer(mix,{
    onState(phase){states.push(phase);},
    onSpatialUnavailable(){events.push('stereo');},
    onThunder(event,delay){events.push(['flash',delay]);}
  },{
    AudioContext,
    async createEngine(ctx,options){
      const engine={
        ctx,options,
        apply(s){events.push(['apply',s.ambience,s.music.customId]);},
        hidden(value){events.push(['hidden',value]);},
        fade(on,seconds){events.push(['fade',on,seconds]);},
        start(){events.push('start');},
        stop(){events.push('stop');}
      };
      engines.push(engine);
      if(build)await build(engine);
      return engine;
    }
  });
  return {player,mix,states,contexts,engines,events};
}

test('explicit media commands are idempotent and edits during the pause fade wait for replay',async t=>{
  const {player,mix,states,contexts,events}=transport(t);
  player.pause();
  player.hidden(true);
  assert.deepEqual(states,['idle']);
  assert.equal(contexts.length,0);
  mix.ambience=0;
  const start=player.play();
  assert.deepEqual(events,['resume'],'unlock in the initial user gesture');
  await Promise.all([start,player.play()]);
  await player.play();
  assert.deepEqual(states,['idle','starting','playing']);
  assert.deepEqual(events,['resume',['apply',0,''],'start',['hidden',true]]);

  events.length=0;
  player.pause();
  t.mock.timers.tick(320);
  player.pause();
  mix.ambience=1;
  mix.music.customId='record';
  player.apply();
  t.mock.timers.tick(1179);
  assert.deepEqual(events,[['fade',false,1.5]]);
  t.mock.timers.tick(1);
  assert.deepEqual(events,[['fade',false,1.5],'stop','suspend']);
  assert.equal(contexts[0].state,'suspended');
  await player.toggle();
  assert.deepEqual(events.slice(-4),['resume',['apply',1,'record'],'start',['hidden',true]]);
  assert.equal(contexts.length,1);
  assert.deepEqual(states,['idle','starting','playing','paused','starting','playing']);
});

test('replay cancels a pending fade and waits for an already issued suspend',async t=>{
  const frozen=Promise.withResolvers();
  const {player,events,contexts}=transport(t,{suspend:()=>frozen.promise});
  await player.play();
  player.pause();
  t.mock.timers.tick(850);
  await player.play();
  t.mock.timers.tick(2000);
  assert.ok(!events.includes('stop'));
  player.pause();
  t.mock.timers.tick(1500);
  const again=player.play();
  assert.equal(events.at(-1),'suspend');
  frozen.resolve();
  await again;
  assert.deepEqual(events.slice(-4),['resume',['apply',.55,''],'start',['hidden',false]]);
  assert.equal(contexts[0].state,'running');
});

test('pause wins over a delayed resume, even if the device later starts itself',async t=>{
  const unlock=Promise.withResolvers();
  const {player,contexts,engines,states}=transport(t,{resume:()=>unlock.promise});
  const first=player.play();
  await player.pause();
  unlock.resolve();
  await first;
  assert.equal(engines.length,0);
  assert.equal(contexts[0].state,'suspended');
  assert.deepEqual(states,['idle','starting','paused']);
  await player.play();
  assert.equal(engines.length,1);
  assert.equal(states.at(-1),'playing');
});

test('a shared asynchronous engine starts exactly once with the latest mix',async t=>{
  const pending=Promise.withResolvers(),building=Promise.withResolvers();
  const {player,mix,engines,events,states}=transport(t,{build:()=>{
    building.resolve();
    return pending.promise;
  }});
  const first=player.toggle();
  await building.promise;
  await player.toggle();
  mix.music.customId='latest';
  const second=player.play();
  pending.resolve();
  await Promise.all([first,second]);
  assert.equal(engines.length,1);
  assert.deepEqual(events.filter(x=>x==='start'||x[0]==='apply'),[['apply',.55,'latest'],'start']);
  assert.deepEqual(states,['idle','starting','paused','starting','playing']);
});

test('an interruption resumes once, but an explicit pause cancels automatic recovery',async t=>{
  const {player,contexts,events,states}=transport(t);
  await player.play();
  const [ctx]=contexts;
  ctx.change('interrupted');
  assert.equal(states.at(-1),'paused');
  assert.equal(events.at(-1),'stop');
  ctx.change('running');
  await player.hidden(false);
  assert.equal(states.at(-1),'playing');
  ctx.change('interrupted');
  await player.pause();
  ctx.change('running');
  await player.hidden(false);
  assert.equal(ctx.state,'suspended');
  assert.equal(states.at(-1),'paused');
  assert.equal(events.filter(e=>e==='start').length,2);
});

test('a blocked foreground resume leaves the first play gesture available',async t=>{
  const blocked=Promise.withResolvers();
  let calls=0;
  const {player,contexts,states,events}=transport(t,{resume:()=>++calls===2?blocked.promise:undefined});
  await player.play();
  player.hidden(true);
  contexts[0].change('interrupted');
  const automatic=player.hidden(false);
  assert.equal(calls,2);
  assert.equal(states.at(-1),'paused');
  const manual=player.toggle();
  assert.equal(calls,3,'resume inside the gesture, without waiting for the blocked call');
  await manual;
  assert.equal(states.at(-1),'playing');
  blocked.resolve();
  await automatic;
  assert.equal(events.filter(e=>e==='start').length,2);
  assert.deepEqual(states,['idle','starting','playing','paused','starting','playing']);
});

test('a pause cancels a pending foreground resume even if the device unlocks later',async t=>{
  const blocked=Promise.withResolvers();
  let calls=0;
  const {player,contexts,states,events}=transport(t,{resume:()=>++calls===2?blocked.promise:undefined});
  await player.play();
  contexts[0].change('suspended');
  const automatic=player.hidden(false);
  await player.pause();
  blocked.resolve();
  await automatic;
  assert.equal(contexts[0].state,'suspended');
  assert.equal(events.filter(e=>e==='start').length,1);
  assert.deepEqual(states,['idle','starting','playing','paused']);
});

test('a device interruption during a pause fade retires the old gate before replay',async t=>{
  const {player,contexts,events}=transport(t);
  await player.play();
  player.pause();
  contexts[0].change('suspended');
  assert.equal(events.at(-1),'stop');
  await player.play();
  t.mock.timers.tick(1600);
  assert.equal(contexts[0].state,'running');
  assert.equal(events.filter(e=>e==='stop').length,1);
});

test('a device interruption during initialization can recover without a second graph',async t=>{
  const pending=Promise.withResolvers(),building=Promise.withResolvers();
  const {player,engines,states,events}=transport(t,{build(engine){
    building.resolve(engine.ctx);
    return pending.promise;
  }});
  const first=player.play();
  const ctx=await building.promise;
  ctx.change('interrupted');
  pending.resolve();
  await first;
  assert.equal(states.at(-1),'paused');
  assert.ok(!events.includes('start'));
  await player.hidden(false);
  assert.equal(engines.length,1);
  assert.equal(states.at(-1),'playing');
  assert.equal(events.filter(e=>e==='start').length,1);
});

test('a closed device and its late engine callbacks cannot replace the new player',async t=>{
  const slow=Promise.withResolvers(),firstDevice=Promise.withResolvers();
  const {player,contexts,states,events}=transport(t,{build(engine){
    if(contexts.length===1){firstDevice.resolve(engine);return slow.promise;}
  }});
  const first=player.play(),old=await firstDevice.promise;
  old.ctx.change('closed');
  assert.equal(states.at(-1),'error');
  await player.play();
  assert.equal(contexts.length,2);
  old.options.onSpatialUnavailable();
  old.options.onThunder({t0:0,soundAt:1});
  slow.resolve();
  await first;
  assert.equal(states.at(-1),'playing');
  assert.equal(events.filter(e=>e==='start').length,1);
  assert.ok(!events.some(e=>e==='stereo'||e[0]==='flash'));
});

test('failed initialization is retryable and only current, audible thunder gets a flash',async t=>{
  let attempt=0;
  const {player,states,events,engines,mix}=transport(t,{build(){
    if(++attempt===1)throw Error('worklet unavailable');
  }});
  await player.play();
  assert.equal(states.at(-1),'error');
  await player.play();
  assert.equal(states.at(-1),'playing');
  const {options,ctx}=engines.at(-1);
  options.onSpatialUnavailable();
  ctx.currentTime=4;
  const strike=()=>options.onThunder({t0:4.125,soundAt:5});
  strike();
  player.hidden(true);strike();
  player.hidden(false);
  mix.ambience=0;strike();
  mix.ambience=1;
  options.onThunder({t0:3,soundAt:4.25});
  player.pause();strike();
  assert.deepEqual(events.filter(e=>e==='stereo'||e[0]==='flash'),['stereo',['flash',125]]);
});

test('worker lookahead expands in the background and cannot schedule after stop',t=>{
  const prior=Object.getOwnPropertyDescriptor(globalThis,'Worker');
  t.after(()=>{if(prior)Object.defineProperty(globalThis,'Worker',prior);else delete globalThis.Worker;});
  const ticks=[],threads=[];
  globalThis.Worker=class {
    constructor(){threads.push(this);}
    postMessage(){}
    terminate(){this.closed=true;}
  };
  const ctx={currentTime:0};
  const clock=scheduler(ctx,(from,to)=>ticks.push([from,to]));
  clock.start();clock.start();
  clock.hidden(true);
  assert.equal(threads.length,1);
  assert.deepEqual(ticks,[[0,.25],[.25,2]]);
  clock.stop();
  ctx.currentTime=3;
  threads[0].onmessage();
  clock.hidden(false);
  assert.equal(ticks.length,2);
  clock.start();
  assert.deepEqual(ticks.at(-1),[3,3.25]);
  clock.close();
  assert.equal(threads[0].closed,true);
});

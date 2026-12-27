import assert from 'node:assert/strict';
import test from 'node:test';
import {acoustics} from '../src/audio/acoustics.js';
import {rng} from '../src/audio/rng.js';
import {scene} from '../src/state.js';

// Only the graph interface is stubbed here. The browser tests measure its output.
function room(t){
  const c={currentTime:0,sampleRate:48000,createBuffer:()=>({getChannelData:()=>new Float32Array(48000)})};
  class Param {
    setTargetAtTime(value,at,tau){
      assert.ok(Number.isFinite(value)&&Number.isFinite(at)&&tau>0);
    }
  }
  class Node {
    constructor(context){this.context=context;}
    gain=new Param();
    frequency=new Param();
    connect(dest){return dest;}
    start(){}
    stop(){}
  }
  for(const id of ['GainNode','BiquadFilterNode','DelayNode','StereoPannerNode','OscillatorNode','AudioBufferSourceNode']){
    const prior=Object.getOwnPropertyDescriptor(globalThis,id);
    globalThis[id]=Node;
    t.after(()=>{if(prior)Object.defineProperty(globalThis,id,prior);else delete globalThis[id];});
  }
  return {c,...acoustics(c,new Node(c),new Node(c),rng(300))};
}

test('the eight rooms voice only their own layers and objects, leaving the editable mix intact',t=>{
  const r=room(t);
  const legacy=scene();
  assert.deepEqual(r.prepare(legacy),legacy);
  assert.equal(r.cue('lamp'),false);
  const places=[
    ['home','ocean-night',['wind','ocean','night'],['slide','shut','lamp','horn']],
    ['tide','ocean-night',['wind','ocean'],[]],
    ['summer','ocean-night',['wind','ocean'],['bell','paper','cloth']],
    ['maple','rain-desk',['rain','thunder'],['tea']],
    ['stream','forest-stream',['wind','stream'],['drop']],
    ['snow','fire-cabin',['wind','fire'],['stoke']],
    ['still','deep-focus',['noise'],['sand']],
    ['alley','classic-lofi',['rain'],['slats']]
  ];
  for(const [id,preset,layers,kinds] of places){
    const mix={...scene(preset),coast:{id,opening:.58,wind:.44}};
    const original=structuredClone(mix),prepared=r.prepare(mix);
    assert.deepEqual(Object.keys(prepared.layers).filter(k=>prepared.layers[k].on),layers,id);
    assert.deepEqual(mix,original);
    for(const kind of [...places.flatMap(p=>p[3]),'constructor','missing']){
      assert.equal(r.cue(kind,0),false);
      assert.equal(r.cue(kind),kinds.includes(kind),id+' '+kind);
      assert.equal(r.cue(kind),false,'no immediate repeat');
    }
    r.c.currentTime+=20;
  }
  r.prepare(legacy);
  assert.equal(r.cue('slats'),false);
  for(const id of ['unknown','constructor']){
    const unrecognised={...legacy,coast:{id}};
    assert.deepEqual(r.prepare(unrecognised),unrecognised);
    assert.equal(r.cue('lamp'),false);
  }
});

test('stoking the fire strengthens the crackle and draws the wind back',t=>{
  const r=room(t);
  const levels=touch=>r.prepare({...scene('fire-cabin'),coast:{id:'snow',touch}}).layers;
  const low=levels(0),high=levels(1);
  assert.ok(high.fire.volume>low.fire.volume&&high.fire.intensity>low.fire.intensity);
  assert.ok(high.fire.crackle>low.fire.crackle&&high.wind.volume<low.wind.volume);
});

test('a breeze does not block the hand bell, but mute, hiding and a room change retire the strike',t=>{
  const r=room(t),s={...scene('ocean-night'),coast:{id:'summer'}};
  r.prepare(s);
  assert.equal(r.cue('bell',.16),true);
  r.c.currentTime=.25;
  assert.equal(r.cue('bell'),false);
  r.c.currentTime=.31;
  assert.equal(r.cue('bell'),true);
  for(const patch of [{muted:true},{ambience:0},{master:0},{coast:{id:'home'}},null]){
    const last=r.c.currentTime;
    if(patch)r.prepare({...s,...patch});
    else r.hidden(true);
    assert.equal(r.cue('paper'),false);
    r.hidden(false);
    r.prepare(s);
    r.c.currentTime=last+.25;
    assert.equal(r.cue('bell'),false);
    r.c.currentTime=last+.31;
    assert.equal(r.cue('bell'),true);
  }
});

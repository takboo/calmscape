import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {withChrome} from './chrome.mjs';
test('independent offline graphs produce identical PCM for a seed',async()=>{
  await withChrome(async({navigate,evaluate})=>{
    async function hash(seed){
      await navigate('tools/render.html?scene=classic-lofi&seconds=5&seed='+seed);
      const wav=Buffer.from(await evaluate('renderResult'),'base64');
      return createHash('sha256').update(wav).digest('hex');
    }
    const first=await hash(1);
    assert.equal(await hash(1),first);
    assert.notEqual(await hash(2),first);
  });
});

test('spatial changes seeded stereo rain without changing noise',async()=>{
  await withChrome(async({navigate,evaluate})=>{
    async function render(layer,spatial){
      const overrides=JSON.stringify({music:{mode:'off'},spatial});
      await navigate('tools/render.html?'+new URLSearchParams({layer,seconds:5,seed:17,overrides}));
      const wav=Buffer.from(await evaluate('renderResult'),'base64');
      assert.equal(wav.readUInt16LE(22),2);
      let left=0,right=0;
      for(let i=44;i<wav.length;i+=4){
        left+=wav.readInt16LE(i)**2;
        right+=wav.readInt16LE(i+2)**2;
      }
      assert.ok(Math.min(left,right)>0,`${layer} has a silent channel`);
      return {wav,energy:left+right};
    }
    const off=await render('rain',false),on=await render('rain',true);
    assert.ok(off.wav.equals((await render('rain')).wav),'spatial must default to off');
    assert.ok(on.wav.equals((await render('rain',true)).wav),'spatial rain must repeat byte for byte');
    const noise=await render('noise',false);
    assert.ok(noise.wav.equals((await render('noise',true)).wav),'spatial must leave noise unchanged');

    const gain=Math.sqrt(on.energy/off.energy),db=20*Math.log10(gain);
    assert.ok(Math.abs(db)<2,`spatial changed rain level by ${db} dB`);
    // Compare L−R at matched levels so a volume change alone cannot pass.
    const side=(wav,i)=>wav.readInt16LE(i)-wav.readInt16LE(i+2);
    let stereo=0,change=0;
    for(let i=44;i<on.wav.length;i+=4){
      const s=side(on.wav,i);
      stereo+=s*s;
      change+=(s-gain*side(off.wav,i))**2;
    }
    assert.ok(Math.sqrt(stereo/on.energy)>.01,'spatial rain must not collapse to mono');
    const relativeChange=Math.sqrt(change/on.energy);
    assert.ok(relativeChange>.01,`spatial must change the stereo image of rain (relative L−R change ${relativeChange})`);
  });
});

test('offline ambience transitions and spatial routing',async t=>{
  async function measure(){
    const {scene}=await import('/src/state.js');
    const {createEngine}=await import('/src/audio/engine.js');
    async function render(s,changes=[],rate=48000,seconds=5){
      const c=new OfflineAudioContext(2,seconds*rate,rate);
      let fallback=false;
      const engine=await createEngine(c,{seed:17,onSpatialUnavailable(){fallback=true;}});
      function apply(){
        s.music.mode='off';
        engine.apply(s);
      }
      apply();
      engine.offline(seconds);
      const stops=changes.map(([time,change])=>c.suspend(time).then(()=>{
        s=change(s)??s;
        apply();
        return c.resume();
      }));
      const [audio]=await Promise.all([c.startRendering(),...stops]);
      if(fallback)throw Error('HRTF unavailable');
      return audio;
    }
    function energy(audio,start,end,reference,gain=1){
      const from=Math.round(start*audio.sampleRate),to=Math.round(end*audio.sampleRate);
      let sum=0;
      for(let ch=0;ch<2;ch++){
        const x=audio.getChannelData(ch),y=reference?.getChannelData(ch);
        for(let i=from;i<to;i++)sum+=(x[i]-(y?gain*y[i]:0))**2;
      }
      return sum;
    }
    const ratio=(audio,ref,start,end)=>Math.sqrt(energy(audio,start,end)/energy(ref,start,end));
    const a=scene('deep-focus'),b=scene('deep-focus');
    a.ambience=0;b.layers.noise.on=false;
    const silent=await render(a,[[2,()=>b],[3.5,()=>a]]);
    const noise=await render(scene('deep-focus'));
    // Edit in place, then replace the mix. An unrelated edit must not speed up either fade.
    const fading=await render(scene('deep-focus'),[
      [2,s=>{s.layers.noise.on=false;s.layers.noise.volume=1;}],
      [2.1,s=>{s.layers.wind.pitch=.2;}],
      [3.5,()=>scene('deep-focus')],
      [3.6,s=>{s.layers.wind.pitch=.2;}]
    ]);
    const moved=await render(scene('deep-focus'),[
      [2,s=>{s.ambience=0;}],[2.6,s=>{s.ambience=1;}],[3.5,s=>{s.layers.noise.volume=0;}]
    ]);
    const rain=await render(scene('rain-desk'));
    const exiting=await render(scene('rain-desk'),[[2,()=>b]]);
    const drizzle=scene('rain-desk');
    drizzle.layers.thunder.on=false;
    Object.assign(drizzle.layers.rain,{volume:.8,intensity:0,proximity:.09});
    const quiet=await render(drizzle);
    const leaving=await render(drizzle,[[2,()=>b],[2.1,s=>{s.layers.rain.intensity=1;}]]);
    const lowered=await render(drizzle,[[2,s=>{s.ambience=0;s.layers.rain.intensity=1;}]]);
    // Schedule identical rain in all runs. Change only when the user selects drizzle.
    async function regain(edit){
      const s=scene('rain-desk'),volume=s.ambience;
      s.layers.thunder.on=false;s.layers.rain.intensity=1;
      return render(s,[1,2,3,4].map(t=>[t,()=>{
        if(t===edit)s.layers.rain.intensity=0;
        if(t===2)s.ambience=0;
        if(t===4)s.ambience=volume;
      }]));
    }
    const soft=await regain(1),regainDb=[];
    for(const edit of [2,3,4])regainDb.push(20*Math.log10(ratio(await regain(edit),soft,4.04,4.11)));
    const storm=scene('rain-desk');
    storm.layers.rain.on=false;storm.layers.thunder.frequency='frequent';
    const restarted=await render(storm,[
      [4,s=>{s.layers.thunder.on=false;}],[5,s=>{s.layers.thunder.on=true;}]
    ],48000,25);
    // Thunder opens the room but its first roll cannot start before 6 s.
    const room=scene('deep-focus');
    room.layers.thunder.on=true;room.spatial=true;
    const inRoom=await render(room);
    const rates=[];
    for(const rate of [44100,96000]){
      const dry=await render(scene('rain-desk'),[],rate);
      const on=await render(scene('rain-desk'),[[1,s=>{s.spatial=true;}]],rate);
      const gain=ratio(on,dry,3,5);
      rates.push({rate,db:20*Math.log10(gain),change:energy(on,3,5,dry,gain)/energy(on,3,5)});
    }
    return {
      silence:[energy(silent,0,2),energy(silent,2,3.5),energy(silent,3.5,5)],
      noiseFade:ratio(fading,noise,2.2,2.3),tail:ratio(fading,noise,3.1,3.3),rise:ratio(fading,noise,3.7,3.8),
      rainFade:ratio(exiting,rain,2.2,2.3),
      drizzleFade:ratio(leaving,quiet,2.2,2.3),drizzleMute:ratio(lowered,quiet,2.2,2.3),
      regainDb,
      thunder:[energy(restarted,0,11),energy(restarted,11,25)],
      faders:[ratio(moved,noise,2.2,2.3),ratio(moved,noise,2.9,3.1),ratio(moved,noise,3.7,3.8)],
      noiseDifference:energy(inRoom,0,5,noise),rates
    };
  }
  const result=await withChrome(async({navigate,evaluate})=>{
    await navigate('src/state.js'); // Local origin without starting a second render.
    return evaluate(`(${measure})()`);
  });
  t.diagnostic(JSON.stringify(result));
  assert.deepEqual(result.silence,[0,0,0],'initial silence and both silent transitions must stay silent');
  assert.ok(result.noiseFade>.5&&result.noiseFade<1&&result.tail>.2&&result.tail<.5,'noise must fade gradually');
  assert.ok(result.rise>.3&&result.rise<.6,'re-enabled noise must fade in gradually');
  assert.ok(result.rainFade>.5&&result.rainFade<1,'outgoing rain must fade without a boost');
  assert.ok(result.drizzleFade>.5&&result.drizzleFade<1,'new rain settings must not amplify fading drizzle');
  assert.ok(result.drizzleMute<.2,'muting active drizzle must ignore a simultaneous intensity increase');
  for(const db of result.regainDb)assert.ok(Number.isFinite(db)&&Math.abs(db)<1,`restoring drizzle after muting heavy rain changed its onset by ${db} dB`);
  assert.equal(result.thunder[0],0,'restarting thunder must discard the old strike and wait at least 6 s');
  assert.ok(result.thunder[1]>0,'restarted thunder must sound during the remaining render');
  const [down,up,layer]=result.faders;
  assert.ok(down<.2&&up>.85&&layer<.2,'active ambience and layer faders must respond quickly');
  assert.equal(result.noiseDifference,0,'an active room must leave noise unchanged');
  for(const {rate,db,change} of result.rates){
    assert.ok(Number.isFinite(db)&&Math.abs(db)<2&&change>.01,`first spatial enable at ${rate} Hz must change rain without a level jump`);
  }
});

test('room acoustics, gesture tails and delayed ocean scheduling in a real graph',async t=>{
  async function measure(){
    const {scene}=await import('/src/state.js');
    const {createEngine}=await import('/src/audio/engine.js');
    const {ocean}=await import('/src/audio/ambience/ocean.js');
    const {rng}=await import('/src/audio/rng.js');
    const rate=48000;
    // Chrome clamps a late curve to the current clock. The next wave must
    // clear all three actual tails, even when the first tick was late.
    const late=new OfflineAudioContext(1,4800,rate);
    const waves=ocean(late,{pink:late.createGain(),brown:late.createGain()},late.destination,rng(300));
    const pause=late.suspend(.04),done=late.startRendering();
    await pause;
    waves.schedule(0,15);
    await late.resume();await done;

    const calls=[];
    async function render(id,opening,strike=false,seed=300){
      const s=scene('ocean-night');
      s.coast={id,opening,wind:.5};s.ambience=.6;
      s.music.mode='off';
      const seconds=6,c=new OfflineAudioContext(2,seconds*rate,rate);
      const e=await createEngine(c,{seed});
      e.apply(s);
      if(e.cue('bell'))throw Error('accepted a gesture before playback');
      e.offline(seconds);
      const stops=[];
      if(id==='summer'){
        stops.push(c.suspend(1).then(()=>{
          if(strike)calls.push(e.cue('bell'),e.cue('bell'),e.cue('horn'));
          return c.resume();
        }),c.suspend(1.25).then(()=>{
          e.hidden(true);calls.push(e.cue('paper'));e.hidden(false);
          return c.resume();
        }));
      }
      const [audio]=await Promise.all([c.startRendering(),...stops]);
      return audio;
    }
    function energy(audio,from,to,reference){
      let total=0;
      for(let channel=0;channel<2;channel++){
        const x=audio.getChannelData(channel),y=reference?.getChannelData(channel);
        for(let i=Math.round(from*rate);i<Math.round(to*rate);i++)total+=(x[i]-(y?.[i]??0))**2;
      }
      return total;
    }
    const open=await render('home',1),closed=await render('home',0);
    const tide=await render('tide',1),fixed=await render('tide',0);
    const quiet=await render('summer',0),bell=await render('summer',0,true);
    const same=await render('summer',0,true),other=await render('summer',0,true,301);
    return {
      contrast:10*Math.log10(energy(open,3,6)/energy(closed,3,6)),
      glass:energy(tide,0,6,fixed),calls,
      before:energy(bell,0,1,quiet),strike:energy(bell,1,1.25,quiet),tail:energy(bell,3,6,quiet),
      same:energy(bell,0,6,same),different:energy(bell,0,6,other)
    };
  }
  const result=await withChrome(async({navigate,evaluate})=>{
    await navigate('src/state.js');
    return evaluate(`(${measure})()`);
  });
  t.diagnostic(JSON.stringify(result));
  assert.ok(result.contrast>=14,'closing the home window must attenuate the sea');
  assert.equal(result.glass,0,'wiping the fixed glass cannot change the sea');
  assert.deepEqual(result.calls,[false,...Array.from({length:3},()=>[true,false,false,false]).flat()]);
  assert.equal(result.before,0);
  assert.ok(result.strike>0&&result.tail<result.strike*1e-6,'a hidden bell must not return');
  assert.equal(result.same,0);
  assert.ok(result.different>0);
});

test('one calibrated recording, delayed decode, live music and silent transport',async t=>{
  async function measure(){
    const {scene,musicMode}=await import('/src/state.js');
    const {createEngine}=await import('/src/audio/engine.js');
    const rate=48000;
    async function render({preset='ocean-night',trim=1,tape=false,extra=false,muted=false,live=false,edits=[],seconds=4}={}){
      const c=new OfflineAudioContext(2,seconds*rate,rate);
      const e=await createEngine(c,{seed:300});
      const s=scene(preset);
      s.coast={id:'summer'};s.ambience=0;
      Object.assign(s.music,{mode:'off',customTape:tape,customId:live?'':'a',volume:muted?0:.46});
      const add=(id,hz)=>{
        const b=c.createBuffer(1,rate,rate),data=b.getChannelData(0);
        for(let i=0;i<data.length;i++)data[i]=.02*Math.sin(2*Math.PI*i*hz/rate);
        e.addFile(id,b);
      };
      if(!live){
        s.custom=[{id:'a',on:true,volume:.5,distance:0,trim}];
        add('a',431);
        if(extra){
          // A stale flag must never turn a second recording into an ambient file.
          s.custom.push({id:'b',on:true,volume:.5,distance:0,trim:.8});
          add('b',833);add('a',833);
        }
      }
      e.apply(s);e.offline(seconds);
      if(e.cue('bell'))throw Error('silent ambience admitted a gesture');
      const stops=edits.map(([time,change])=>c.suspend(time).then(()=>{
        change(s,e,add);
        return c.resume();
      }));
      const [audio]=await Promise.all([c.startRendering(),...stops]);
      return audio.getChannelData(0);
    }
    function rms(data,a,b,ref){
      const from=Math.round(a*rate),to=Math.round(b*rate);
      let sum=0;
      for(let i=from;i<to;i++)sum+=(data[i]-(ref?.[i]??0))**2;
      return Math.sqrt(sum/(to-from));
    }
    const ref=await render(),trimmed=await render({trim:.5}),cached=await render({extra:true});
    // Isolate the outgoing sound. Neither the incoming mode's makeup gain
    // nor its default instrument levels should change a fading tail.
    const tails=[];
    for(const tape of [false,true]){
      const old=await render({tape,seconds:6,edits:[[5,(s,e)=>{
        s.music={...musicMode('ambient-focus'),volume:.46};
        for(const v of Object.values(s.music.voices))v.volume=0;
        s.custom=[];e.apply(s);
      }]]});
      tails.push(rms(old,5.13,5.21)/rms(old,4.9,4.98));
    }
    const soft=[.5,(s,e)=>{
      s.music={...musicMode('ambient-focus'),volume:.46};
      for(const v of Object.values(s.music.voices))v.volume-=.2;
      e.apply(s);
    }];
    const solo=await render({live:true,seconds:6,edits:[soft]});
    const outgoing=await render({live:true,seconds:6,edits:[soft,[5,(s,e)=>{
      s.music={...musicMode('off'),volume:.46,customId:'loading'};e.apply(s);
    }]]});
    tails.push(rms(outgoing,5.13,5.21)/rms(solo,5.13,5.21));
    const silent=await render({muted:true,edits:[
      [1,(s,e)=>{s.custom[0].on=false;s.music.customId='';e.apply(s);}],
      [1.5,(s,e)=>{s.music.volume=.46;e.apply(s);}],
      [2,(s,e)=>{s.music.customId='b';s.custom.push({id:'b',on:true,volume:.5,distance:0});e.apply(s);}],
      [3,(s,e,add)=>add('b',833)]
    ]});
    const playing=await render({live:true,seconds:10,edits:[
      [1,(s,e)=>{s.music.mode='ambient-focus';e.apply(s);}],
      [4,(s,e)=>{s.music.mode='off';e.apply(s);}]
    ]});
    const fromOff=await render({live:true,preset:'deep-focus',edits:[
      [1,(s,e)=>{s.music.mode='piano-night';e.apply(s);}],
      [1.5,(s,e)=>{s.coast={id:'still'};e.apply(s);}]
    ]});
    const waiting=await render({live:true,edits:[
      [.5,(s,e)=>{s.music.mode='ambient-focus';e.apply(s);}],
      [2,(s,e)=>{s.music.volume=0;e.apply(s);}],
      [2.08,(s,e)=>{s.music.mode='off';e.apply(s);}],
      [2.6,(s,e)=>{s.music.customId='loading';s.music.volume=.6;e.apply(s);}],
      [2.65,(s,e)=>{s.coast.wind=.7;e.apply(s);}]
    ]});
    const rapid=await render({edits:[
      [2,(s,e)=>{s.music.volume=0;e.apply(s);}],
      [2.005,(s,e)=>{s.music.customId='';s.custom[0].on=false;e.apply(s);}],
      [2.01,(s,e)=>{s.music.customId='loading';s.music.volume=.6;e.apply(s);}],
      [2.015,(s,e)=>{s.coast.wind=.6;e.apply(s);}]
    ]});
    const locked=await render({edits:[[1.7,(s,e)=>{s.coast.wind=.9;e.apply(s);}]]});
    const removed=await render({edits:[[2,(s,e)=>e.removeFile('a')]]});
    const stopped=await render({edits:[[2,(s,e)=>e.stop()]]});
    return {
      tails,music:rms(ref,2,4),trim:rms(trimmed,2,4)/rms(ref,2,4),extra:rms(cached,0,4,ref),
      muted:rms(silent,0,3),decoded:rms(silent,3.5,4),stopped:rms(stopped,3,4),
      quiet:rms(playing,0,1),live:rms(playing,2,4),off:rms(playing,9,10),fromOff:rms(fromOff,2,4),
      beforeMute:rms(waiting,1,2),waiting:rms(waiting,2.8,4),
      rapid:rms(rapid,2.5,4),
      lockError:rms(locked,2,4,ref),retiring:rms(removed,2.03,2.08)/rms(ref,2.03,2.08),removed:rms(removed,3.5,4)
    };
  }
  const result=await withChrome(async({navigate,evaluate})=>{
    await navigate('src/state.js');
    return evaluate(`(${measure})()`);
  });
  t.diagnostic(JSON.stringify(result));
  assert.ok(result.music>.001&&Math.abs(result.trim-.5)<.001,'each recording carries its own trim');
  for(const tail of result.tails)assert.ok(tail>.7&&tail<1,'a source change must fade gradually without boosting the old music');
  assert.equal(result.extra,0,'only the selected recording plays');
  assert.equal(result.muted,0,'no old recording while waiting for a decode');
  assert.ok(result.decoded>.001,'adding the selected imported file starts it without a second apply');
  assert.ok(result.stopped<1e-8,'stop silences the running source');
  assert.equal(result.quiet,0,'no music before activation');
  assert.ok(result.live>.001&&result.off<result.live*.05,'off → live → off on the same graph');
  assert.ok(result.fromOff>.001,'a radio that started with the off preset can start a performance');
  assert.ok(result.beforeMute>.001&&result.waiting<1e-6,'raising the dial must not restore the muted performance while a recording loads');
  assert.ok(result.rapid<1e-6,'a wind edit must not prolong the fast release of a muted recording');
  assert.ok(result.lockError<1e-5,'a weather update must not restart a locked record');
  assert.ok(result.retiring>.25&&result.retiring<.85&&result.removed<1e-8,'eviction fades the old source to silence');
});

test('a recording arriving inside the live lookahead starts promptly and smoothly',async t=>{
  async function measure(){
    const {scene}=await import('/src/state.js');
    const {createEngine}=await import('/src/audio/engine.js');
    async function attach(seconds,hidden,replay=''){
      const c=new AudioContext({sampleRate:48000});
      await c.resume();
      const e=await createEngine(c,{seed:300});
      try{
        const s=scene('ocean-night');
        s.coast={id:'summer'};s.ambience=0;
        Object.assign(s.music,{mode:'off',customTape:false,customId:'a',volume:.46});
        s.custom=[{id:'a',on:true,volume:.5,distance:0}];
        const b=c.createBuffer(1,seconds*c.sampleRate,c.sampleRate);
        b.getChannelData(0).fill(.1); // A nonzero first sample exposes an open gate.
        const meter=new AnalyserNode(c,{fftSize:32768});
        e.analyser.connect(meter);
        const until=time=>new Promise(resolve=>{
          const mark=new ConstantSourceNode(c,{offset:0});
          mark.connect(meter);
          mark.onended=resolve;mark.start();mark.stop(time);
        });
        if(replay==='cached')e.addFile('b',b);
        e.apply(s);e.start();e.hidden(hidden);
        // Stopping in the same audio quantum can hide a gap on the first resumed tick.
        const began=c.currentTime;
        if(replay && replay!=='immediate')await until(began+.012);
        if(replay)e.stop();
        const at=c.currentTime;
        if(replay==='cached'){
          s.music.customId=s.custom[0].id='b';
          e.apply(s);
        }else e.addFile('a',b);
        if(replay)e.start();
        // Capture the first 200 ms by audio time, independent of worker ticks.
        await until(at+.22);
        const x=new Float32Array(meter.fftSize);
        meter.getFloatTimeDomainData(x);
        const first=x.length-Math.round((c.currentTime-at)*c.sampleRate);
        let peak=0,jump=0;
        for(let i=first;i<first+.2*c.sampleRate;i++){
          peak=Math.max(peak,Math.abs(x[i]));
          jump=Math.max(jump,Math.abs(x[i]-x[i-1]));
        }
        return {seconds,hidden,replay,elapsed:at-began,peak,jump};
      }finally{e.stop();await c.close();}
    }
    return [await attach(12,true),await attach(1,false),await attach(12,true,'immediate'),
      await attach(12,true,'arriving'),await attach(12,false,'cached')];
  }
  const results=await withChrome(async({navigate,evaluate})=>{
    await navigate('src/state.js');
    return evaluate(`(${measure})()`);
  });
  for(const row of results){
    t.diagnostic(JSON.stringify(row));
    assert.ok(row.peak>.0001,'a newly attached recording must not wait for the end of the scheduling window');
    assert.ok(row.jump<row.peak*.01,'the first sample must fade in');
  }
});

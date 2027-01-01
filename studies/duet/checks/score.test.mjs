import assert from 'node:assert/strict';
import test from 'node:test';
import {newVisit,arrive,camera} from '../../letters/tide.js';
import {weather} from '../../letters/station/weather.js';
import {platform} from '../../letters/station/view.js';
import {overWater,passage} from '../../letters/station/timetable.js';
import {score,crossingBeats,listenForRoof} from '../score.js';
import {active,title} from '../dial.js';
import {advanceRoof,roofSeed,souvenir,wetSeason,validBeats} from '../roof.js';
import {mountainRain} from '../rain.js';
import {pitch,reeds} from '../timbre.js';

function station(seed,t=0){
  const s={...newVisit(null,seed),pin:null,live:true,volume:.82,sea:.82,music:.82,playing:true};
  arrive(s,3,t);return s;
}
const ticks=t=>Math.round(t*120);
const line=(a,tag)=>a.filter(n=>n.tag===tag);
const moments=a=>a.map(n=>n.t);
const spacing=a=>a.slice(1).map((t,i)=>ticks(t-a[i]));

test('all rooms have their own player, with pinned records taking priority on the dual receiver',()=>{
  const s=station(1);
  for(let i=0;i<9;i++){
    arrive(s,i,0);
    assert.equal(title(s),['灯影','隔雾','南风','半句','回音','鱼书','围炉','一笔','晚归'][i]);
    s.pin=0;assert(!active(s));s.pin=null;
    s.live=false;assert(!active(s));s.live=true;
  }
  assert.deepEqual([pitch(0),pitch(4)],reeds);
});

test('a painted drop is heard on the same tick in portrait, landscape, long gaps and irregular frames',()=>{
  for(const seed of [0,1,3,0xffffffff]){
    const a=wetSeason(seed)(0,120);
    for(const [width,height] of [[320,568],[728,455],[680,320]]){
      const times=[];
      const sky=weather(platform(camera(width,height)),(kind,x,v,t)=>{if(kind==='water')times.push(ticks(t))},roofSeed(seed));
      for(let j=0;j<600;j++)advanceRoof(sky,j*31/120);
      assert.deepEqual(times.filter(n=>n<120*120),a.map(d=>ticks(d.t)).filter(n=>n<120*120));
    }
    const s=station(seed,16.22);
    const melody=line(score(s,16,35),'roof');
    assert.equal(melody.length,3);
    for(const {t} of melody)assert(a.some(d=>Math.abs(t-s.hills-.34-d.t)<1e-8));
  }
});

test('the door and the tea share the timing of one shower without calling a second train',()=>{
  for(const seed of [0,1,3,4,11,0xffffffff]){
    const s=station(seed,513.59),at=s.hills;
    const a=score(s,at,at+210,wetSeason(seed));
    const pattern=souvenir(seed).beats;
    assert(validBeats(pattern));assert.deepEqual(spacing(moments(line(a,'roof'))),pattern);
    const times=crossingBeats(s);
    if(s.service.kind!=='train'){
      assert.deepEqual(times,[]);assert.deepEqual(line(a,'open'),[]);
      arrive(s,4,at+70);s.garden=s.arrived;
      assert.deepEqual(line(score(s,at,at+210),'bridge'),[]);
      continue;
    }
    const open=moments(line(a,'open'));
    assert(open.every(t=>passage(s.service,t-at)?.doors>.95));
    assert.deepEqual(spacing(open),pattern);
    for(const early of [true,false]){
      arrive(s,4,early?at+2:times[0]-.93);s.garden=s.arrived;
      const b=line(score(s,s.arrived,at+207),'bridge');
      assert.deepEqual(moments(b),times);
      assert(b.every(n=>n.part==='cup'&&overWater(s,n.t)));
      assert.deepEqual(spacing(times),pattern);
      assert.deepEqual(line(score(s,times.at(-1)+20,at+300),'bridge'),[]);
      arrive(s,3,times[0]+31);assert.equal(s.hills,at);assert.deepEqual(crossingBeats(s),times);
    }
  }
  const s=station(3);
  assert.deepEqual(souvenir(3).beats,[157,68]);
  s.hills=null;assert.deepEqual(crossingBeats(s),[]);
});

test('a letter remembers only an audible phrase, including a brief pause between its notes',()=>{
  for(const k of ['volume','music','playing','live','pin','scene']){
    const s=station(3);
    listenForRoof(s,.5);
    const original=s[k];
    s[k]=k==='scene'?4:0;
    listenForRoof(s,7.8);s[k]=original;listenForRoof(s,8.2);
    listenForRoof(s,12);assert.equal(s.heard,undefined,k);
  }
  const s=station(3);listenForRoof(s,2);listenForRoof(s,12);
  assert.deepEqual(s.heard,[157,68]);
  for(const beats of [[],{},null,[1,2],[80,80],[238,239],[109.1,77],[0,70],[400,35],[NaN,7]]){
    assert(!validBeats(beats));
  }
  for(const seed of [0,1,3]){
    const now=station(seed,18),kind=now.service.kind;
    now.remembered={since:20,beats:s.heard};
    const a=score(now,18,175);
    assert.deepEqual(spacing(moments(line(a,'letter'))),s.heard);
    assert.equal(now.service.kind,kind);
    if(kind!=='quiet')assert(line(a,'letter').every(n=>Math.abs(n.t-now.hills-now.service.call)>8));
    assert.equal(line(a,'open').length,kind==='train'?3:0);
  }
});

test('two hours in each room agree note for note across variable playback windows',()=>{
  for(const seed of [0,1,3]){
    const s=station(seed,0);
    s.firstPhrase=souvenir(seed);
    for(const n of [3,4]){
      if(n===4){arrive(s,n,55);s.garden=55}
      const first=s.garden??0,limit=first+7200;
      const all=score(s,first,limit,wetSeason(seed)),partial=[],rain=wetSeason(seed);
      const steps=[4,8.5,12,60,21.3,88];
      for(let start=first,i=0;start<limit;i++){
        const stop=Math.min(limit,start+steps[i%steps.length]);
        partial.push(...score(s,start,stop,rain));start=stop;
      }
      assert.equal(all.length,partial.length);
      assert(all.length>800);
      for(const [i,note] of all.entries())assert.deepEqual(partial[i],note);
      const hour=t=>all.filter(n=>n.t>=t&&n.t<t+3600).map(n=>[n.t-t,n.n]);
      assert.notDeepEqual(hour(first),hour(first+3600));
    }
  }
});

test('rain sounds identical across a split or a seek, without looping the first patch',()=>{
  const ctx={createBuffer(chans,len,sr){
    const data=Array.from({length:chans},()=>new Float32Array(len));
    return {data,copyToChannel(a,ch){data[ch].set(a)}};
  }};
  const rain=()=>mountainRain(ctx,3,wetSeason(3));
  const whole=rain()(0,31),by=rain(),split=[by(0,5),by(5,8),by(13,12),by(25,6)];
  const jump=rain()(23,5);
  for(const ch of [0,1]){
    const a=whole.data[ch];
    let pos=0;
    for(const piece of split){
      const b=piece.data[ch];
      assert(a.subarray(pos,pos+b.length).every((v,i)=>v===b[i]));pos+=b.length;
    }
    assert.equal(pos,a.length);
    assert(jump.data[ch].every((v,i)=>v===a[i+23*24000]));
    assert(a.subarray(0,24000).some((v,i)=>v!==a[i+16*24000]));
  }
});

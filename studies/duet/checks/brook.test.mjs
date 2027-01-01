import test from 'node:test';
import assert from 'node:assert/strict';
import {camera,arrive,newVisit} from '../../letters/tide.js';
import {fallTime,steam,disturb} from '../../letters/journey.js';
import {shoal} from '../../letters/carp.js';
import {pond,bearings} from '../reflections.js';
import {dew,enterBrook,readInk,validInk,waterTimes,writeWater,keepWater,mouth,leafPose,waterPan} from '../brook.js';
import {answer} from '../river-song.js';
import {crossingBeats,score} from '../score.js';
import {streambed} from '../streambed.js';

const letter={scene:3,beats:[157,68]},postPhrase=readInk(letter);
function creek(seed=3){
  const s={...newVisit(null,seed),pond,postPhrase,live:true,pin:null,playing:true,volume:.82,sea:.82,music:.82};
  arrive(s,5,0);enterBrook(s);return s;
}
function three(s){
  for(const [t,u,v] of [[1,.35,.625],[1.45,.41,.24],[3.025,.69,.436]]){
    writeWater(s,'down',t,u,v);writeWater(s,'up',t+.087);
  }
  return s.replying;
}
const spacing=a=>a.slice(1).map((t,i)=>Math.round((t-a[i])*120));

test('the former letter remains readable and its two intervals never become a train ticket',()=>{
  assert.deepEqual(postPhrase,{beats:[157,68],notes:[7,2,9]});
  for(const a of [null,{scene:4,beats:[157,68]},{scene:3,beats:[37,54]},{scene:3,beats:[126.3,48]},
    {scene:5,ink:{beats:[22,45],notes:[4,7,8]}},{scene:5,ink:{beats:[22],notes:[2,4,7]}}])
    assert.equal(readInk(a),null);
  for(const seed of [0,1,3,33,0xffffffff]){
    const s=creek(seed),plan=s.service;
    writeWater(s,'down',.2,.269,.488);
    const a=s.replying,reply=answer(s,a);
    assert.deepEqual(spacing(reply.map(n=>n.t)),letter.beats);
    assert.deepEqual(reply.map(n=>n.n),postPhrase.notes);
    assert(reply.every(n=>n.x<0));assert.equal(s.hills,null);
    assert.equal(s.service,plan);assert(!score(s,0,180).some(n=>n.tag==='arch'));
    assert(writeWater(s,'up',a.first-.01));assert.equal(s.replying,null);
    assert(!s.written);assert.deepEqual(letter,{scene:3,beats:[157,68]});
  }
});

test('three unquantised taps keep their contour and their two tick intervals after release',()=>{
  const s=creek(),a=three(s);
  assert.equal(a.kind,'your');assert.deepEqual(a.beats,[54,189]);assert.deepEqual(a.notes,[0,9,4]);
  const ns=answer(s,a);
  assert.deepEqual(spacing(ns.map(n=>n.t)),a.beats);assert(ns.every(n=>n.x>0));
  assert(!writeWater(s,'down',3.14,.45,.44));assert.equal(s.replying,a);
  assert(writeWater(s,'cancel',3.18));assert(!s.replying);
  writeWater(s,'down',4,.5,.35);
  assert(writeWater(s,'move',4.072,.725,.39));assert.equal(s.replying.u,.725);
  assert(writeWater(s,'move',4.143,.5,.35));assert.equal(s.replying.u,.5);
  assert(!writeWater(s,'move',4.4,.503,.351));
  assert(writeWater(s,'move',5.7,.22,.535));assert.equal(s.replying.first,5.7+4.39);
  assert(writeWater(s,'up',6));assert.equal(s.replying,null);
  for(let j=0;j<50;j++)writeWater(s,'down',9+j*.394,.56,.37);
  assert(s.touches.length<=3);
  writeWater(s,'down',35,.74,.38);assert.equal(s.replying.kind,'hold');
  assert(!writeWater(s,'up',40));assert(s.replying);
  arrive(s,0,47);assert(!writeWater(s,'down',47.5,.3,.3));
  arrive(s,5,48);enterBrook(s);assert.equal(s.brook,0);assert(!s.touches.length);
});

test('only a complete, audible answer to the hand can leave a drawing on a new letter',()=>{
  for(const stop of [{volume:0},{music:0},{live:false},{pin:0},{playing:false},{scene:4},null]){
    const s=creek(),a=three(s);
    keepWater(s,4);const [first,middle,end]=waterTimes(a);
    if(stop){
      Object.assign(s,stop);keepWater(s,middle);
      Object.assign(s,{scene:5,volume:1,music:.7,live:true,pin:null,playing:true});keepWater(s,middle+.14);
    }
    keepWater(s,end-.001);
    assert(!s.written);
    keepWater(s,end+.1);
    if(stop){assert(!s.written);continue}
    assert(validInk(s.written));
    assert.deepEqual(s.written,{beats:a.beats,notes:a.notes});
    const reopened=creek(712);reopened.postPhrase=readInk({scene:5,ink:s.written});
    writeWater(reopened,'down',first,.32,.4);
    assert.deepEqual(reopened.replying.beats,a.beats);
    assert.deepEqual(reopened.replying.notes,a.notes);
    keepWater(reopened,first+.1);keepWater(reopened,first+12);
    assert(!reopened.written);
  }
});

test('the chipped leaf has one journey, sharing three dates with the small fish and the strings',()=>{
  const s=creek();
  arrive(s,4,1);steam(s,2);arrive(s,5,3);enterBrook(s);
  assert.equal(s.leaf.stream,2+fallTime);assert.equal(s.brook,0);
  assert.equal(leafPose(s,6),null);
  const times=waterTimes(s.drifter),ns=score(s,0,90).filter(n=>n.tag==='leaf');
  assert.deepEqual(ns.map(n=>n.t),times);
  assert.deepEqual(spacing(times),letter.beats);
  for(const n of ns)assert.equal(n.x,waterPan(mouth(s,s.drifter,n.t).u));
  assert(leafPose(s,times[1]+.13).dip>.15);
  assert.equal(leafPose(s,40),null);
  arrive(s,4,70);steam(s,70.1);arrive(s,5,78);enterBrook(s);
  assert.deepEqual(waterTimes(s.drifter),times);
  assert(!score(s,70,900).some(n=>n.tag==='leaf'));
});

test('fish mouths meet their own rings on both screens, even during simultaneous answers',()=>{
  for(const [w,h] of [[390,826],[1450,905],[780,312]]){
    const L=camera(w,h),s=creek();
    steam(s,-fallTime);s.leaf.stream=0;enterBrook(s);three(s);
    for(const a of [s.replying,s.drifter]){
      const i=a.kind==='leaf'?6:0;
      for(const t of waterTimes(a)){
        const p=mouth(s,a,t),f=shoal(L,s,t)[i],angle=bearings(L,{...s,t})[i];
        assert(Math.hypot(f.x-84*f.s*Math.cos(angle)-L.W*p.u,f.y-84*f.s*Math.sin(angle)-L.H*p.v)<.001);
      }
    }
    const t=waterTimes(s.replying)[1];s.still=true;
    assert.deepEqual(pond.guides(s,t),[]);
  }
});

test('the fish can turn at a crossing without reversing in one frame',()=>{
  for(const [w,h,start,u,v] of [[1450,905,3,.21,.47],[390,826,0,.087,.47],[1400,905,0,.61,.18]]){
    const L=camera(w,h),m=creek();
    const fish=pond.positions(L,m,start);
    disturb(m,start,u,v);m.ripples.at(-1).shoal=fish;m.lure={t:start,u,v};
    writeWater(m,'down',start,u,v);
    let angle,p;
    for(let j=0;j<241;j++){
      const t=start+j/24,current=bearings(L,{...m,t})[0],f=shoal(L,m,t)[0];
      const diff=current-angle;
      if(j){
        assert(Math.abs(Math.atan2(Math.sin(diff),Math.cos(diff)))<.61);
        assert(Math.hypot((f.x-p.x)/L.W,(f.y-p.y)/L.H)<.044);
      }
      angle=current;p=f;
    }
  }
});

test('two hours of the score can be sought and split anywhere, with rests and only one actual crossing',()=>{
  for(const seed of [0,1,3]){
    const s=creek(seed);
    arrive(s,3,12);s.resonance=crossingBeats(s);arrive(s,5,14);enterBrook(s);
    const all=score(s,0,7200),chunks=[];
    for(let t=0;t<7200;t+=28.932)chunks.push(...score(s,t,Math.min(7200,t+28.932)));
    assert.deepEqual(chunks,all);
    assert.deepEqual(all.filter(n=>n.tag==='arch').map(n=>n.t),s.resonance);
    assert(all.length>800&&all.length<3000);
    const rests=all.slice(1).map((n,i)=>n.t-all[i].t);
    assert(Math.max(...rests)>23&&Math.max(...rests)<108);
    assert(all.every(n=>Number.isFinite(n.t)&&n.v>0&&Math.abs(n.x)<1));
    const drops=dew(seed,0,7200);
    for(const n of all.filter(n=>n.tag==='dew'))assert(drops.some(d=>Math.abs(n.t-d.t-.18)<1e-6));
  }
});

test('the stream is sample-identical across buffer sizes, seeks and changing banks',()=>{
  const c={createBuffer:(n,len,sr)=>{
    const data=Array.from({length:n},()=>new Float32Array(len));
    return {getChannelData:k=>data[k],sampleRate:sr};
  }};
  const stream=streambed(c,3),whole=stream(0,21),sr=whole.sampleRate;
  for(const [start,duration] of [[0,3],[3,5],[8,13],[6,6],[15,4],[2,8],[8.25,4.625]]){
    const piece=stream(start,duration);
    for(const k of [0,1]){
      const ear=whole.getChannelData(k);
      assert.deepEqual(piece.getChannelData(k),ear.subarray(start*sr,(start+duration)*sr));
    }
  }
  assert.notDeepEqual(whole.getChannelData(0),whole.getChannelData(1));
  assert.notDeepEqual(stream(0,1).getChannelData(0),stream(6600,1).getChannelData(0));
});

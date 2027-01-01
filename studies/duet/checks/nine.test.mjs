import test from 'node:test';
import assert from 'node:assert/strict';
import {rng} from '../../../src/audio/rng.js';
import {newVisit,voyage} from '../../letters/tide.js';
import {footfalls} from '../../letters/journey.js';
import {seaBreeze,firelight} from '../../letters/weather.js';
import {score} from '../score.js';
import {channel,here,title,tuning} from '../dial.js';
import {inscription} from '../writing.js';
import {chimes,crossings,sparks} from '../signals.js';
import {terrain} from '../terrain.js';
import {gesture} from '../journey-song.js';
import {timbre,voicing} from '../timbre.js';

const line=[.12,.62,.29,.23,.6,.31,.7,.54,.89,.39];
const fresh=(scene,seed=3)=>({...newVisit(null,seed),scene,pure:true,live:true,alley:0,start:0,pin:null,
  writing:inscription(line,0)});
const events=(a,tag)=>a.filter(n=>n.tag===tag);
const context={createBuffer(n,size,sampleRate){
  const bits=Array.from({length:n},()=>new Float32Array(size));
  return {bits,sampleRate,getChannelData:k=>bits[k],copyToChannel:(a,k)=>bits[k].set(a)};
}};

test('two hours at each of the other six places agree across irregular cuts and have no one-hour repeat',()=>{
  for(const scene of [0,1,2,6,7,8]){
    for(const seed of [0,9,0xffffffff]){
      const s=fresh(scene,seed),all=score(s,0,7200),partial=[],r=rng(seed);
      for(let t=0;t<7200;){
        const end=Math.min(7200,t+r.range(.03,31));
        partial.push(...score(s,t,end));t=end;
      }
      assert.deepEqual(all,partial);
      assert(all.length>590,scene+' only '+all.length);
      assert(all.every((p,i)=>p.t>=0&&p.t<7200&&(!i||p.t>=all[i-1].t)&&p.x>=-1&&p.x<=1&&
        Number.isInteger(p.n)&&p.v>0&&p.v<1&&p.duration>=3&&p.duration<18&&voicing(p)));
      const hour=t=>all.filter(n=>n.t>=t&&n.t<t+3600).map(n=>[n.t-t,n.n]);
      assert.notDeepEqual(hour(0),hour(3600));
      assert.notDeepEqual(score(fresh(scene,seed+1),0,300),all.filter(p=>p.t<300));
    }
  }
});

test('a silent ship stays silent, a sounding one can bring three notes from a stamp',()=>{
  const s=fresh(0);
  s.postPhrase={beats:[57,169],notes:[0,7,4]};
  const a=score(s,0,3600),passes=crossings(s.seed,0,3600);
  assert(passes.length>1&&passes.length<19);
  const b=events(a,'harbour');
  const bare=events(score(fresh(0),0,23),'harbour');
  assert.notDeepEqual(bare.map(n=>n.t),b.slice(0,3).map(n=>n.t));
  assert(score({...s,start:14},14,15).some(n=>n.part==='tine'),'a missed call cannot silence a late listener');
  assert(score({...s,start:6,scene:2},6,7).some(n=>n.part==='nylon'),'a missed bell cannot mute the dock');
  assert.equal(b.length,3*passes.length);
  for(const [i,t] of passes.entries()){
    assert.equal(voyage(t,s.seed).centre,t);
    assert(voyage(t,s.seed).calls);
    assert(!a.some(n=>n.t>=t-3.6&&n.t<t+2.16));
    assert.deepEqual(b.slice(i*3,i*3+3).map(n=>n.n),s.postPhrase.notes);
    assert.equal(b[i*3].t,t+3.46);
    assert.deepEqual(b.slice(i*3,i*3+3).map(n=>Math.round((n.t-b[i*3].t)*120)),[0,57,226]);
  }
  assert.deepEqual(gesture(s,{kind:'lamp'},5).map(n=>n.n),[4,7]);
  assert.deepEqual(gesture({...s,lamp:false},{kind:'lamp'},5).map(n=>n.n),[-8]);
  const fog=fresh(1);
  const wipe=(u,v)=>gesture(fog,{kind:'wipe',u,v},8)[0];
  assert(wipe(-.8,-.77).n>wipe(.6,.42).n&&wipe(-.8,-.77).x<0&&wipe(.6,.42).x>0);
});

test('wind, bright coals and a stranger have sole control of their answers',()=>{
  const bells=chimes(0,601),notes=score(fresh(2),0,610);
  assert(bells.length>13);
  assert.deepEqual(bells,[...chimes(0,5.875),...chimes(5.875,81.2),...chimes(81.2,601)]);
  for(const {t,weight} of bells){
    assert(seaBreeze(t-.125).sail<=.27&&seaBreeze(t).sail>.27);
    assert.equal(weight,seaBreeze(t).paper);
    assert(notes.some(n=>n.tag==='breeze'&&n.t===t+1.18));
    assert(!notes.some(n=>n.t>=t-1.41&&n.t<t+1.18));
  }
  const coals=sparks(3,0,360);
  assert(coals.length>10);
  const snow=score(fresh(6),0,370);
  for(const {t,weight} of coals){
    assert.equal(weight,firelight(t,1));
    assert(snow.some(n=>n.tag==='spark'&&n.t===t+.47));
  }
  const s=fresh(8,9),feet=footfalls(s),a=score(s,0,141);
  assert(feet.length===29);
  assert(!a.some(n=>n.t>=feet[0].time&&n.t<=feet.at(-1).time));
  const echo=events(a,'footprint');
  assert.equal(echo.length,4);
  for(const [j,k] of [0,2,3,6].entries()){
    assert(Math.abs(echo[j].t-echo[0].t-(feet[k+22].time-feet[22].time))<1e-8);
  }
  s.visitor=null;assert.equal(events(score(s,0,141),'footprint').length,0);
});

test('the last stroke can be read in either direction, finer sampling adds no notes, empty sand stays empty',()=>{
  const s=fresh(7),simple=[.1,.85,.9,.15],dense=[.1,.85,.3,.675,.5,.5,.7,.325,.9,.15];
  assert.deepEqual(inscription(simple,0),inscription(dense,0));
  const read=path=>events(score({...s,writing:inscription(path,0)},0,22),'stroke');
  const up=read(simple),down=read([.9,.15,.1,.85]);
  assert(up.length>4&&up[0].n<up.at(-1).n&&up[0].x<up.at(-1).x);
  assert.deepEqual(up.map(n=>n.n),down.reverse().map(n=>n.n));
  assert.equal(read([.5,.65]).length,1);
  assert.deepEqual(score({...s,writing:null},0,7200),[]);
  assert.equal(inscription([],0),null);
});

test('a dial can travel, old letters retain their record and no selection asks a pure receiver for one',()=>{
  const s=fresh(3);
  assert(here(s));
  for(let pin=0;pin<9;pin++){
    const held={...s,pin};
    assert.equal(channel(held),pin);
    assert.equal(title(held),title(fresh(pin)));
    assert.equal(here(held),pin===3);
    assert.equal(channel({...held,pure:false}),null);
  }
  for(let scene=0;scene<9;scene++){
    const old={scene,pin:null,live:true};
    const restore=(a,pure)=>channel({...a,...tuning(a,pure)});
    assert.equal(restore(old,false),[3,4,5].includes(scene)?scene:null);
    assert.equal(restore({...old,edition:9},false),scene);
    assert.equal(restore({...old,live:false},true),scene);
    assert.equal(restore({...old,live:false,pin:0},true),0);
  }
});

test('every voice is finite, seeded and made without loading audio',()=>{
  const byPart=new Map();
  for(const scene of [0,1,2,6,7,8])for(const n of score(fresh(scene),0,121))byPart.set(n.part,n);
  for(const part of ['reed','tine','nylon','glass','wood','bow','ash','stone','upright']){
    const {n}=byPart.get(part);
    const get=()=>timbre(context,n,part).bits[0];
    const pcm=get();
    assert(pcm.every(Number.isFinite)&&pcm.some(v=>Math.abs(v)>.06));
    assert.deepEqual(pcm,get());
  }
});

test('two ears agree sample by sample on all new beds across splits, revisits, and a cold seek',()=>{
  for(const scene of [0,4,6,7]){
    const read=terrain(context,3,scene);
    const a=read(0,26).bits;
    const pieces=[read(0,1),read(1,4),read(5,9),read(14,12)];
    const after=terrain(context,3,scene)(3,15).bits;
    for(const [k,ear] of a.entries()){
      let offset=0;
      for(const part of pieces){
        const b=part.bits[k];
        assert.deepEqual(ear.subarray(offset,offset+b.length),b);
        offset+=b.length;
      }
      assert.deepEqual(ear.subarray(3*24000,18*24000),after[k]);
      assert(!ear.subarray(0,24000).every((v,i)=>v===ear[24000*20+i]));
      assert(ear.every(Number.isFinite)&&ear.some(v=>Math.abs(v)>.01));
    }
    assert(!a[0].every((v,i)=>v===a[1][i]));
  }
});

import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {withChrome} from '../../../tools/chrome.mjs';
import {sample} from '../../letters/checks/acoustics.mjs';
import {output} from '../../letters/checks/output.mjs';
import {inscription} from '../writing.js';
import {footfalls} from '../../letters/journey.js';
import {chimes,sparks} from '../signals.js';

const line=[.09,.71,.2,.38,.29,.16,.41,.36,.56,.51,.69,.28,.78,.15,.92,.31];
const writing=inscription(line,1.2);
const moments=(r,id)=>r.events.filter(e=>e[0]===id).map(e=>e[1]);
const near=(x,y)=>assert(Math.abs(x-y)<1e-6,x+' vs '+y);
const effects=[
  [[6.2,{gap:.88},'slide',.54],[10.13,{lamp:false},{kind:'lamp'},.45],[14.72,{lamp:true},{kind:'lamp'},.59]],
  [[7.8,{},{kind:'wipe',u:-.52,v:.34},.27],[8.65,{},{kind:'wipe',u:.06,v:-.43},.29]],
  [[11.2,{tied:true},'cloth',.44],[14.16,{},{kind:'chime',u:-.32},.52]],
  [],[[9,{},'china',.45]],[[3.77,{},{phase:'down',u:.28,v:.41}],[11.1,{},{phase:'up'}]],
  [[6.74,{fire:1},'coal',.44],[15.12,{fire:.22},'coal',.4]],
  [[.86,{},'sand',.44],[1.2,{},{stroke:line}],[12.5,{},'sweep',.46]],
  [[12.8,{blind:.16},'reed',.4],[18.9,{blind:.9},'reed',.47]]
];

await withChrome(async c=>{
  const errors=[];
  c.events.addEventListener('Runtime.exceptionThrown',e=>errors.push(e.detail.exceptionDetails.exception?.description));
  await c.navigate('studies/duet/checks/empty.html');
  async function play(scene,steps,options={},name){
    const path=name?'duet/nine/'+name:null;
    const params={seconds:scene===8?56:24,seed:scene===8?9:3,...options,steps};
    const a=await sample(c,params,path);
    if(path)writeFileSync(output(path+'.json'),JSON.stringify(a,null,1));
    assert.deepEqual(errors,[]);
    return a;
  }
  const fast=process.argv.includes('fast');
  for(let scene=0;scene<9;scene++){
    const setup={scene,pure:true};
    const steps=[[0,setup],...effects[scene]];
    const a=await play(scene,steps,{},'room-'+scene);
    const tags=['harbour','wipe','breeze','roof','tea','dew','spark','stroke','footprint'];
    assert(moments(a,tags[scene]).length,scene+' missing '+tags[scene]);
    if(scene===0)near(moments(a,'harbour')[0],moments(a,'horn')[0]+3.46);
    if(scene===2){
      const bells=chimes(0,24);
      assert.deepEqual(moments(a,'bell'),bells.map(b=>b.t));
      near(moments(a,'breeze')[0],bells[0].t+1.18);
    }
    if(scene===6)near(moments(a,'spark')[0],sparks(3,0,24)[0].t+.47);
    if(scene===7)assert.deepEqual(a.events.filter(e=>e[0]==='stroke').map(e=>e[2]),writing.tones.map(n=>n.n));
    if(scene===8){
      const visitor=moments(a,'steps')[0]-footfalls({alley:0,visitor:0})[0].time;
      near(moments(a,'footprint')[0],footfalls({alley:0,visitor}).at(-1).time+1.21);
    }
    if(fast)continue;
    const b=await play(scene,steps);
    assert.equal(a.hash,b.hash,'stable offline mix at '+scene);
    const same=[[0,{...setup,writing,sea:0}]];
    const solo=await play(scene,same,{seconds:22});
    const field=await play(scene,[[0,{...setup,music:0}]],{seconds:22});
    assert.notEqual(field.hash,solo.hash);
    assert(field.blocks.slice(1,20).every(b=>b[1]>-72));
    assert(solo.blocks.some(b=>b[1]>-46));
  }
  if(fast)return;
  const mute=await play(7,[[0,{scene:7,pure:true,sea:0}],...effects[7]],{seconds:24});
  assert(mute.blocks[0][1]<-100);
  assert(mute.blocks.slice(2,7).some(b=>b[1]>-45));
  assert(mute.blocks.slice(15).every(b=>b[1]<-100));
  const carry=await play(0,[[0,{scene:0,pure:true}],[4,{pin:0}],[6,{scene:5}],[12,{pin:null}]],{seconds:30,sr:44100});
  assert(moments(carry,'tine').length&&moments(carry,'silk').length);
  const turn=await play(0,[[0,{scene:0,pin:3,pure:true}],[3,{pin:8}],[6,{scene:2,peek:true}],[12,{scene:8,pin:null}]],{seconds:29,seed:3});
  assert(!turn.events.some(([e])=>['train','steps','echo','footprint'].includes(e)));
  console.log('PASS · nine soundscapes, gestures, buses, silence, fixed live frequency and reproducible mixes');
});

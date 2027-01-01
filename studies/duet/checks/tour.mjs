// One possible walk. Render the same mixer as the instrument, with no
// microphone, input recordings, pre-rendered music or hand-edited joins.
import {withChrome} from '../../../tools/chrome.mjs';
import {sample} from '../../letters/checks/acoustics.mjs';
import {output} from '../../letters/checks/output.mjs';
import {writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {visit} from '../../letters/station/timetable.js';
import {passer} from '../../letters/journey.js';

const seed=1444,seconds=257;
const plan=visit(seed);
assert(plan.kind==='train'&&passer(seed)!=null);
const turn=(t,scene)=>[t,{scene},'paper',.37];
const tap=(t,u,v)=>[[t,{},{phase:'down',u,v}],[t+.09,{},{phase:'up'}]];
const steps=[
  [0,{scene:0,pure:true,postPhrase:{beats:[157,68],notes:[7,2,9]}}],
  [7.91,{gap:.82},'slide',.64],
  turn(22.68,1),[28.05,{},{kind:'wipe',u:-.48,v:.22},.26],[29.1,{},{kind:'wipe',u:.33,v:-.41},.22],
  turn(35.32,2),[42.73,{tied:true},'cloth',.41],[46.64,{tied:false},'cloth',.32],
  turn(54.8,3),[65.26,{},'drip',.47],
  turn(104.76,4),[120.09,{leaf:{t:120.09,side:1}},'china',.54],
  turn(134.73,5),...tap(149.05,.29,.46),...tap(149.69,.44,.24),...tap(151.12,.68,.54),
  turn(159.03,6),[168.22,{fire:.78},'coal',.39],
  turn(183.81,7),[186,{},'sand',.51],[186.15,{},'sand',.58],[186.3,{},'sand',.48],
  [186.43,{},{stroke:[.12,.47,.21,.19,.28,.23,.44,.67,.58,.41,.71,.38,.85,.61]}],
  [198.6,{},'sweep',.62],turn(201.41,8),
  [208.69,{blind:.22},'reed',.32],[219.71,{blind:.93},'reed',.39]
];

await withChrome(async c=>{
  await c.navigate('studies/duet/checks/empty.html');
  const path='duet/nine/tour';
  const a=await sample(c,{seed,seconds,sr:48000,steps},path);
  for(const id of ['harbour','wipe','breeze','roof','train','bridge','your','spark','stroke','steps','footprint'])
    assert(a.events.some(([tag])=>tag===id),id);
  writeFileSync(output(path+'.json'),JSON.stringify(a,null,1));
  console.log('PASS',seconds,'s',a.rms,'dB',a.peak,'peak');
});

import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {withChrome} from '../../../tools/chrome.mjs';
import {output} from './output.mjs';

export async function sample(c,params,file){
  const {hash,...result}=await c.evaluate("import('./listen.js').then(p=>p.listen("+JSON.stringify(params)+"))");
  const {seconds=24,sr=48000}=params;
  assert(result.peak>.0001&&result.peak<.8913&&result.tail<.0001&&result.width>0&&Math.abs(result.dc)<.001,JSON.stringify(result));
  if(file){
    const wav=Buffer.alloc(44+seconds*sr*4);
    wav.write('RIFF');wav.writeUInt32LE(wav.length-8,4);wav.write('WAVEfmt ',8);
    wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(2,22);
    wav.writeUInt32LE(sr,24);wav.writeUInt32LE(sr*4,28);wav.writeUInt16LE(4,32);wav.writeUInt16LE(16,34);
    wav.write('data',36);wav.writeUInt32LE(wav.length-44,40);
    for(let i=0;i<wav.length-44;i+=393216){
      const data=await c.evaluate("(()=>{let s='';for(let i="+i+";i<"+(i+393216)+";i+=16384)s+=String.fromCharCode(...raw.subarray(i,i+16384));return btoa(s)})()");
      Buffer.from(data,'base64').copy(wav,44+i);
    }
    await writeFile(output(file+'.wav'),wav);
  }
  console.log(file??'repeat',result.rms.toFixed(2),'dB RMS',result.peak.toFixed(5),'peak',result.events);
  return {...result,hash};
}

async function compare(c){
  await c.navigate('studies/letters/checks/empty.html');
  for(const scene of [0,1,2]){
    const params={steps:[[0,{scene}]]};
    const {hash,events}=await sample(c,params,'checks/mix'+scene);
    assert.equal(events.filter(([id])=>id==='horn').length,1);
    assert.equal(events.filter(([id])=>id==='bell').length,1);
    if(scene===0){
      assert.equal(hash,(await sample(c,params)).hash,'repeatability');
      assert.notEqual(hash,(await sample(c,{...params,seed:2})).hash);
    }
  }
  for(const scene of [0,1,2])await sample(c,{steps:[[0,{scene,music:0}]]},'checks/sea'+scene);
  for(const scene of [3,4,5,6,7,8]){
    const steps=[[0,{scene}]];
    const effects=['knock','china','pool','coal','sand','reed'];
    const action=scene===7?{furrows:[[.34,.28,.41,.46]]}:{};
    steps.push([3,action,effects[scene-3],.66]);
    if(scene===6)steps.push([7,{fire:1}],[17,{fire:0}]);
    if(scene===7)steps.push([17,{furrows:[]},'sweep']);
    if(scene===8)steps.push([6,{blind:0}],[15,{blind:1}]);
    const here=await sample(c,{steps},'checks/mix'+scene);
    assert.equal(here.hash,(await sample(c,{steps})).hash,'repeatability of '+scene);
    const empty=await sample(c,{steps:[[0,{scene,music:0}]]},'checks/sea'+scene);
    assert.notEqual(here.hash,empty.hash);
    if(scene===7){
      const untouched=await sample(c,{steps:[[0,{scene}]]});
      assert.equal(untouched.hash,empty.hash,'an untouched tray must not start a record');
      const pinned=await sample(c,{steps:[[0,{scene,pin:0}]]});
      assert.notEqual(pinned.hash,empty.hash);
    }
  }
  const stroke=distance=>{
    const steps=[[0,{scene:7,music:0}]];
    for(let i=0;i<=17;i++)steps.push([.62+.1*i,{trace:[.12+i*distance,.46,i===0]}]);
    return {steps,seconds:4};
  };
  const quick=await sample(c,stroke(.036),'checks/grains');
  assert.equal(quick.hash,(await sample(c,stroke(.036))).hash);
  assert(quick.rms>(await sample(c,stroke(.007))).rms,'a quicker stroke moves more grains');
  const train={seconds:65,seed:3,steps:[[0,{scene:3}],[7,{},'knock'],[12,{},'drip']]};
  const through=await sample(c,train,'checks/rail');
  assert(through.events.some(([id])=>id==='train'));
  assert.equal(through.hash,(await sample(c,train)).hash);
  const garden={seconds:23,seed:3,steps:[[0,{scene:4,music:0}]]};
  const pond=await sample(c,garden);
  const span={...garden,clock:68,steps:[[0,{scene:4,music:0,hills:0}]]};
  const bell=await sample(c,span,'checks/bridge');
  assert(bell.events.some(([id])=>id==='train'));
  assert.equal(bell.hash,(await sample(c,span)).hash);
  assert.notEqual(bell.hash,(await sample(c,{...garden,clock:68})).hash,'a train that left the station is audible across the pond');
  assert(!pond.events.some(([id])=>id==='train'),'a garden cannot order a train');
  const lane={seconds:23,seed:1444,clock:22,steps:[[0,{scene:8,alley:0,music:0}]]};
  const person=await sample(c,lane,'checks/steps');
  assert.equal(person.events.filter(([id])=>id==='steps').length,1);
  assert.equal(person.hash,(await sample(c,lane)).hash);
  assert.notEqual(person.hash,(await sample(c,{...lane,steps:[[0,{scene:8,alley:0,visitor:null,music:0}]]})).hash);
  const camp=(scene,changes)=>sample(c,{steps:[[0,{scene,music:0,...changes}]]});
  assert((await camp(6,{fire:1})).rms>(await camp(6,{fire:0})).rms+8);
  assert((await camp(8,{blind:1})).rms>(await camp(8,{blind:0})).rms+4);
  const rain={seconds:25,steps:[[0,{scene:2,music:0}],[5,{peek:true},'paper',.47],[19,{peek:false},'paper',.47]]};
  const card=await sample(c,rain,'checks/return');
  assert.equal(card.hash,(await sample(c,rain)).hash,'the rain on the ticket is seeded');
  assert.notEqual(card.hash,(await sample(c,{...rain,steps:[[0,{scene:2,music:0}]]})).hash);
  const room=(scene,gap)=>sample(c,{seconds:16,steps:[[0,{scene,gap,music:0}]]});
  assert((await room(0,1)).rms>(await room(0,0)).rms+8);
  assert.equal((await room(1,0)).hash,(await room(1,1)).hash,'airtight portlight');
  await sample(c,{seconds:32,steps:[[0,{scene:0,gap:1,sea:1,volume:1,music:1}],[4,{},'slide'],
    [6,{gap:0},'shut'],[7,{},'lamp'],[10,{scene:1},'paper'],[13,{},'wipe'],[19,{scene:2},'paper'],
    [22,{},'cloth'],[23,{},'bell'],[23.5,{},'bell'],[31,{scene:0}]]},'checks/hands');
}

if(process.argv[1]===import.meta.filename)await withChrome(compare);

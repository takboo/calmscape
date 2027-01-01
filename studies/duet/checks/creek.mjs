import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {withChrome} from '../../../tools/chrome.mjs';
import {sample} from '../../letters/checks/acoustics.mjs';
import {output} from '../../letters/checks/output.mjs';
import {visit} from '../../letters/station/timetable.js';
import {crossingBeats} from '../score.js';
import {readInk} from '../brook.js';

const hold=(t,u,v,len)=>[[t,{},{phase:'down',u,v}],[t+len,{},{phase:'up'}]];
const taps=(t=40)=>[...hold(t,.374,.569,.114),...hold(t+.475,.52,.192,.11),...hold(t+1.9,.712,.346,.12)];
const postPhrase=readInk({scene:3,beats:[157,68]});
const clock=55,resonance=crossingBeats({seed:3,hills:0,service:visit(3)});
const tale=[[0,{scene:4,hills:0,postPhrase,resonance}],[2.23,{leaf:{t:clock+2.23,side:1}},'china',.58],
  [7.03,{scene:5},'paper',.44],...hold(25.81,.302,.327,7.18),...taps()];
await withChrome(async c=>{
  await c.navigate('studies/duet/checks/empty.html');
  async function play(name,steps,seconds,extra={}){
    const opts={seed:3,steps,seconds,sr:48000,...extra};
    const out=name?'duet/nine/water/'+name:null;
    const result=await sample(c,opts,out);
    if(out)writeFileSync(output(out+'.json'),JSON.stringify(result,null,1));
    return result;
  }
  const story=await play('creek',tale,81,{clock});
  // This trace observes scheduling. Each short tap also schedules a hold
  // which is cancelled on release. Test those cancellations in PCM below.
  const phrase=tag=>story.events.filter(e=>e[0]===tag&&(tag!=='hold'||e[1]<clock+40));
  const gaps=a=>a.slice(1).map(([,t],i)=>Math.round((t-a[i][1])*120));
  assert.deepEqual(phrase('arch').map(e=>e[1]),resonance);
  for(const tag of ['leaf','hold','arch'])assert.deepEqual(gaps(phrase(tag)),[157,68]);
  assert.deepEqual(gaps(phrase('your')),[57,171]);
  assert.deepEqual(phrase('your').map(e=>e[2]),phrase('finger').slice(-3).map(e=>e[2]));
  assert.ok(phrase('your')[0][1]-phrase('finger').at(-1)[1]>3.8);
  const dry=await play('silk',[[0,{scene:5,sea:0}],...taps(19)],41);
  const wet=await play('stones',[[0,{scene:5,music:0}],...taps(19)],41);
  assert.notEqual(wet.hash,dry.hash);
  if(process.argv.includes('fast'))return;
  const switched=await play(null,[[0,{scene:5,music:0}],...taps(19),
    [24.71,{live:false}],[25.18,{live:true}],[26.51,{pin:0}],[26.73,{pin:null}]],41);
  assert.equal(switched.hash,wet.hash,'changing the record while the fish answers cannot move a bubble');
  assert.equal((await play(null,tale,81,{clock})).hash,story.hash);
  for(const state of [{pin:0},{live:false},{music:0,carrying:true}]){
    const r=await play(null,[[0,{scene:5,...state}],...taps(19)],41);
    assert.equal(r.hash,wet.hash,'only the water can reach the ears here');
  }
  // No reply can survive cancelling the hold. Compare the actual sound,
  // including the full decay of the string that was touched.
  const lift=phase=>[[0,{scene:5,postPhrase}],[1,{},{phase:'down',u:.24,v:.31}],[1.37,{},{phase}]];
  const a=await play(null,lift('up'),15);
  const b=await play(null,lift('cancel'),15);
  assert.equal(a.hash,b.hash);
  assert.notEqual((await play(null,lift('up').slice(0,2),15)).hash,a.hash);
  const mute=await play(null,[[0,{scene:5}],[8,{music:0,sea:0}],...taps(12),[21,{sea:1}]],32,{sr:44100});
  assert(mute.blocks.slice(11,21).every(b=>b[1]<-90)&&mute.blocks.slice(22).every(b=>b[1]>-56));
  const fast=[[0,{scene:5,volume:1,music:1,sea:1}]];
  for(let i=0;i<54;i++)fast.push(...hold(1+i*.196,.29+(i%5)*.101,i<25?.49:.21+(i%6)*.071,.083));
  const rapid=await play(null,fast,21);
  assert.equal(rapid.events.filter(e=>e[0]==='finger').length,54);
  // A lifted hand and an explicitly cancelled touch must leave zero
  // splashes at the three former due times. Listen on the water bus alone.
  const released=await play(null,[[0,{scene:5,music:0}],...hold(.48,.39,.24,.31)],13);
  const delayed=await play(null,[[0,{scene:5,music:0}],...hold(.48,.39,.24,4.16)],13);
  assert.equal(released.hash,delayed.hash);
  console.log('PASS · 来信、落叶、桥影、指尖和鱼。切换到唱片，水还是同一条水。');
});

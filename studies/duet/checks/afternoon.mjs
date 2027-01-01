// Check the actual Web Audio graph in bounded, overlapping listening windows.
// The service and all notes stay on the original clock. Trim the warm-up and
// the final fade of each window, so they don't masquerade as musical rests.
import {withChrome} from '../../../tools/chrome.mjs';
import {output} from '../../letters/checks/output.mjs';
import {writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {inscription} from '../writing.js';

const span=120,seconds=7200;
const selection=process.argv[2]??'station';
const scene=selection==='brook'?5:selection==='station'?3:Number(selection);
assert(Number.isInteger(scene)&&scene>=0&&scene<9);
const writing=inscription([.06,.32,.38,.17,.53,.51,.39,.67,.22,.52,.45,.22,.84,.34],0);
await withChrome(async c=>{
  const errors=[],report=[];
  c.events.addEventListener('Runtime.exceptionThrown',e=>errors.push(e.detail.exceptionDetails.exception?.description));
  await c.navigate('studies/duet/checks/empty.html');
  for(let t=0;t<seconds;t+=span){
    const lead=t?20:0;
    const opts={clock:t-lead,seed:3,seconds:span+lead+2,sr:48000,
      steps:[[0,{scene,hills:scene===3?0:null,brook:0,garden:0,alley:0,start:0,writing,pure:true,fire:1,
        blind:1,gap:1,sea:1,music:1,volume:1}]]};
    const a=await c.evaluate("import('./listen.js').then(m=>m.listen("+JSON.stringify(opts)+"))");
    assert.deepEqual(errors,[]);assert(a.width>0&&Math.abs(a.dc)<.001);
    assert(a.peak<.8913,'peak '+a.peak+' in window '+t);
    const levels=a.blocks.slice(lead,lead+span).map(b=>b[1]);
    const low=Math.min(...levels),high=Math.max(...levels);
    assert.equal(levels.length,span);assert(low>-65&&high<-3);
    const page={t,low,high,peak:a.peak,dc:a.dc,rms:a.rms,hash:a.hash};
    report.push(page);
    console.log(t/60+' min',low.toFixed(1),high.toFixed(1),'dB, peak',a.peak.toFixed(3));
  }
  assert.equal(new Set(report.map(x=>x.hash)).size,report.length);
  writeFileSync(output('duet/nine/afternoon-'+scene+'.json'),JSON.stringify(report,null,1));
  console.log('PASS',seconds,'seconds',Math.max(...report.map(x=>x.peak)),'peak');
});

// Let a real offline page play behind another tab through several loops.
// A background animation counter must stop, while the audio device advances.
import {withChrome} from '../../../tools/chrome.mjs';
import {setTimeout as wait} from 'node:timers/promises';
import assert from 'node:assert/strict';

function watch(){
  const p=window.p={ticks:0,frames:0,starts:0};
  const frame=requestAnimationFrame;
  window.requestAnimationFrame=fn=>frame(t=>{p.frames++;fn(t)});
  const start=AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start=function(...a){
    if(this.buffer?.duration>60)p.starts++;
    return start.apply(this,a);
  };
  const add=AudioNode.prototype.connect;
  AudioNode.prototype.connect=function(...a){
    if(a[0]===this.context.destination){
      p.ctx=this.context;
      p.meter=this.context.createAnalyser();add.call(this,p.meter);
    }
    return add.apply(this,a);
  };
  p.read=()=>{
    const buf=new Float32Array(2048);p.meter.getFloatTimeDomainData(buf);
    return {hidden:document.hidden,frames:p.frames,time:p.ctx.currentTime,starts:p.starts,
      rms:Math.sqrt(buf.reduce((sum,n)=>sum+n*n,0)/buf.length),state:p.ctx.state};
  };
}
const seconds=Number(process.argv[2]??610);
await withChrome(async({send,events,evaluate,navigate})=>{
  const errors=[],read=s=>evaluate(s,{userGesture:false});
  events.addEventListener('Runtime.exceptionThrown',e=>errors.push(e.detail.exceptionDetails.text));
  await send('Network.enable');
  await send('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0});
  await send('Page.addScriptToEvaluateOnNewDocument',{source:'('+watch+')()'});
  await navigate('renders/correspondence/沿途.html',{file:true});
  await evaluate("document.querySelector('#play').click()");await wait(1500);
  const a=await read('p.read()');
  assert.equal(a.state,'running');assert.equal(a.starts,1);assert(a.rms>0);
  console.log('Listening',a);
  const {targetId}=await send('Target.createTarget',{url:'about:blank',background:false});
  try{
    await send('Target.activateTarget',{targetId});await wait(1200);
    let prev=await read('p.read()');
    console.log('In background',prev);
    assert(prev.hidden,'Headless browser did not activate the other tab');
    const started=Date.now();
    while(Date.now()-started<seconds*1000){
      await wait(Math.min(28370,Math.max(1100,seconds*1000+150-Date.now()+started)));
      const s=await read('p.read()');
      assert.deepEqual(errors,[]);
      assert(s.hidden&&s.frames===prev.frames&&s.time>prev.time&&s.starts===1&&s.rms>.00005&&s.state==='running',JSON.stringify(s));
      console.log(s.time.toFixed(2),'s',s.frames,'frames',s.rms.toFixed(6),'RMS');prev=s;
    }
  }finally{await send('Target.closeTarget',{targetId})}
  await send('Page.bringToFront');await wait(800);
  const b=await read('p.read()');
  console.log('Back',b);assert(!b.hidden&&b.starts===1&&b.rms>0&&b.frames>a.frames);
  await evaluate("document.querySelector('#play').click()");await wait(820);
  assert.equal(await read('p.ctx.state'),'suspended');assert.deepEqual(errors,[]);
});

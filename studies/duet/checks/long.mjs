import {withChrome} from '../../../tools/chrome.mjs';
import {setTimeout as wait} from 'node:timers/promises';
import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {output} from '../../letters/checks/output.mjs';

function observe(){
  const p=window.probe={frames:0,events:[],rain:[],keys:[],rail:[],records:0};
  const fill=crypto.getRandomValues.bind(crypto);
  crypto.getRandomValues=a=>a instanceof Uint32Array&&a.length===1?a.fill(3):fill(a);
  const frame=requestAnimationFrame;
  window.requestAnimationFrame=fn=>frame(t=>{p.frames++;fn(t)});
  const move=AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start=function(...a){
    const b=this.buffer,now=this.context.currentTime,t=a[0]??now;
    if(b){
      if(this.loop)p.records++;
      if(!this.loop&&b.numberOfChannels===2&&b.duration<=4&&b.duration%1===0)p.rain.push([t,t+b.duration-(a[1]||0),now]);
      if(!this.loop&&b.numberOfChannels===1&&[9,11,12,15,22].includes(b.duration))p.keys.push([t,now]);
      if(!this.loop&&b.numberOfChannels===2&&b.duration===52)p.rail.push(t);
    }
    return move.apply(this,a);
  };
  const conn=AudioNode.prototype.connect;
  AudioNode.prototype.connect=function(...a){
    if(a[0]===this.context.destination){
      p.ctx=this.context;
      p.out=this.context.createAnalyser();conn.call(this,p.out);
    }
    return conn.apply(this,a);
  };
  p.read=()=>{
    const b=new Float32Array(2048);p.out.getFloatTimeDomainData(b);
    return {time:p.ctx.currentTime,hidden:document.hidden,frames:p.frames,state:p.ctx.state,
      sound:Math.sqrt(b.reduce((s,x)=>s+x*x,0)/b.length),rain:p.rain.at(-1)?.[1],keys:p.keys.length,
      rail:p.rail.length,records:p.records,canvas:document.getElementById('stage').ariaLabel};
  };
}
const seconds=Number(process.argv[2]??610);
const brook=process.argv[3]==='brook';
const home=process.argv[3]==='home';
await withChrome(async({send,events,navigate,evaluate})=>{
  const errors=[],logs=[];
  const read=expr=>evaluate(expr,{userGesture:false});
  events.addEventListener('Runtime.exceptionThrown',({detail:x})=>errors.push(x.exceptionDetails.exception?.description));
  await send('Page.addScriptToEvaluateOnNewDocument',{source:'('+observe+')()'});
  await send('Emulation.setDeviceMetricsOverride',{width:1080,height:680,mobile:false,deviceScaleFactor:1});
  await send('Network.enable');await send('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0});
  await navigate('renders/correspondence/duet/'+(home?'沿途':'半句')+'.html',{file:true});
  assert.deepEqual(errors,[]);
  const key=home?'1':brook?'6':'4';
  await send('Input.dispatchKeyEvent',{type:'keyDown',key,code:'Digit'+key});
  await evaluate("document.getElementById('power').click()");
  await wait(1500);
  assert.deepEqual(errors,[]);
  const a=await read('probe.read()');console.log('in view',a);assert.equal(a.canvas,home?'归航':brook?'青溪':'青岚');assert.equal(a.state,'running');
  assert.equal(a.records,0);assert(a.sound>.0001);assert(a.keys>0);
  const {targetId}=await send('Target.createTarget',{url:'about:blank',background:false});
  try{
    await send('Target.activateTarget',{targetId});await wait(1250);
    const start=Date.now();let prev=await read('probe.read()');
    assert(prev.hidden);console.log('out of sight',prev);
    while(Date.now()-start<seconds*1000){
      await wait(Math.min(25250,Math.max(1000,seconds*1000-(Date.now()-start)+250)));
      const b=await read('probe.read()');logs.push(b);assert.deepEqual(errors,[]);
      console.log(b.time.toFixed(1),'s',b.sound.toFixed(5),'rms',b.keys,'notes',b.rail,'rail',Math.round(b.rain-b.time),'s ahead');
      assert(b.hidden&&b.frames===prev.frames&&b.time>prev.time&&b.records===0&&b.state==='running'&&b.rain>b.time&&b.sound>.00001);
      prev=b;
    }
  }finally{await send('Target.closeTarget',{targetId})}
  await send('Page.bringToFront');await wait(1500);const b=await read('probe.read()');
  console.log('back',b);assert(!b.hidden&&b.frames>a.frames&&b.sound>0);
  assert.equal(b.rail,brook||home?0:2);assert.equal(b.records,0);assert(b.keys>a.keys);
  const detail=await read('({rain:probe.rain,notes:probe.keys,rail:probe.rail})');
  const gap=Math.max(...detail.rain.slice(1).map(([t],i)=>Math.abs(t-detail.rain[i][1])));
  console.log('largest gap or overlap in water',gap);
  assert(gap<.001);
  await evaluate("document.getElementById('power').click()");await wait(900);
  assert.equal(await read('probe.ctx.state'),'suspended');assert.deepEqual(errors,[]);
  writeFileSync(output('duet/nine/'+(home?'home':brook?'brook':'station')+'-long-'+seconds+'.json'),JSON.stringify({a,b,logs,detail},null,1));
  console.log('PASS',seconds);
});

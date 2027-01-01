import {withChrome} from '../../../tools/chrome.mjs';
import {setTimeout as wait} from 'node:timers/promises';
import {writeFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import assert from 'node:assert/strict';
import {output} from '../../letters/checks/output.mjs';
import {names,records} from '../../letters/tide.js';
import {title} from '../dial.js';

function observe(){
  const p=window.p={loops:0,decodes:0,fetches:0,rail:0,keys:0,blocks:0,storage:[]};
  const connect=AudioNode.prototype.connect,play=AudioBufferSourceNode.prototype.start;
  const roll=crypto.getRandomValues.bind(crypto);
  crypto.getRandomValues=a=>a instanceof Uint32Array&&a.length===1?a.fill(3):roll(a);
  window.fetch=()=>{p.fetches++;throw Error('tried to load a resource')};
  BaseAudioContext.prototype.decodeAudioData=()=>{p.decodes++;throw Error('tried to decode a recording')};
  AudioBufferSourceNode.prototype.start=function(...args){
    const b=this.buffer;
    if(this.loop)p.loops++;
    if(b?.duration===52)p.rail++;
    if(b?.numberOfChannels===1&&[9,11,12,15,22].includes(b.duration))p.keys++;
    if(b?.numberOfChannels===2&&b.duration<=4&&b.sampleRate===24000)p.blocks++;
    return play.apply(this,args);
  };
  for(const name of ['getItem','setItem','clear','removeItem']){
    const before=Storage.prototype[name];
    Storage.prototype[name]=function(...a){p.storage.push([name,a[0]]);return before.apply(this,a)};
  }
  AudioNode.prototype.connect=function(...args){
    if(args[0]===this.context.destination){
      p.ctx=this.context;
      const meter=p.ctx.createAnalyser();connect.call(this,meter);
      p.level=()=>{
        const a=new Float32Array(2048);meter.getFloatTimeDomainData(a);
        return Math.max(...a.map(Math.abs));
      };
    }
    return connect.apply(this,args);
  };
}

export async function walk({send,navigate,events,evaluate},mode,entry,out){
  const small=mode==='mini',web=mode==='web';
  const errors=[],requests=[];
  const path=entry??(web?'studies/duet/?pure':'renders/correspondence/duet/'+(small?'沿途·试演':'沿途')+'.html');
  const read=expr=>evaluate('((q)=>('+expr+'))(id=>document.getElementById(id))',{userGesture:false});
  const click=id=>evaluate('document.getElementById('+JSON.stringify(id)+').click()');
  const snap=async name=>{
    const file=mode+'-'+name+'.png';
    writeFileSync(out?join(out,'journey-'+file):output('duet/nine/'+file),
      Buffer.from((await send('Page.captureScreenshot',{format:'png'})).data,'base64'));
  };
  const key=async k=>{
    await send('Input.dispatchKeyEvent',{type:'keyDown',key:k,code:/\d/.test(k)?'Digit'+k:'Key'+k.toUpperCase()});
    await wait(130);
  };
  const ready=async expr=>{
    const until=Date.now()+9000;
    while(Date.now()<until){
      assert.deepEqual(errors,[]);
      if(await read(expr))return;
      await wait(80);
    }
    throw Error(mode+' timed out '+expr+JSON.stringify(await read("[q('stage').ariaLabel,q('error').textContent,p.loops,p.keys,p.rail,p.blocks]")));
  };
  const live=scene=>title({scene,pure:true});
  const verify=async()=>{
    assert.deepEqual(errors,[]);
    assert.deepEqual(await read("[p.loops,p.decodes,p.fetches,q('error').textContent]"),[0,0,0,'']);
    if(small)assert.deepEqual(await read('p.storage'),[]);
    else assert((await read('p.storage')).every(([fn,k])=>fn!=='clear'&&['calmscape.duet.room.1','calmscape.duet.letter.1'].includes(k)));
  };
  events.addEventListener('Runtime.exceptionThrown',e=>errors.push(e.detail.exceptionDetails.exception?.description));
  events.addEventListener('Network.requestWillBeSent',e=>{
    const url=e.detail.request.url;
    if(!url.startsWith('data:'))requests.push(url.slice(0,192));
  });
  await send('Page.addScriptToEvaluateOnNewDocument',{source:'('+observe+')()'});
  await send('Network.enable');
  if(!web)await send('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0});
  await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
  await send('Emulation.setDeviceMetricsOverride',{width:small?390:1040,height:small?532:670,deviceScaleFactor:1,mobile:small});
  const open=async()=>{
    await navigate(path,{file:!web});
    await ready("q('tuning')?.dataset.box&&q('song').textContent==='灯影'");
    assert(await read("!p.ctx&&!document.querySelector('script[id^=track]')"));
    if(entry!==undefined){
      assert(await read("document.querySelector('main').dataset.pure==='yes'"));
      assert.equal(await read("!!q('passage')"),web);
    }
  };
  await open();
  try{
    await snap('home');
    await click('power');await ready("p.ctx?.state==='running'&&p.keys>0&&p.blocks>0&&p.level()>.001");
    await click('tuning');await ready("!q('mixer').hidden");
    await click('swallow');
    assert.deepEqual(await read("[q('swallow').ariaPressed,q('frequency').dataset.fixed]"),['false','true']);
    await key('2');
    assert.deepEqual(await read("[q('stage').ariaLabel,q('song').textContent]"),['听潮','灯影']);
    await snap('carried');
    await click('pin');assert.equal(await read("q('song').textContent"),'隔雾');
    for(const i of [3,8,6,5,7,0,2,4,1]){
      await read("(()=>{const el=q('frequency');el.value="+records[i]+";el.dispatchEvent(new Event('input'));return true})()");
      assert.deepEqual(await read("[q('song').textContent,q('frequency').dataset.fixed,p.rail]"),[live(i),'true',0]);
      await wait(180);
    }
    await click('swallow');await click('lower');
    await ready("q('veil').hidden");
    await verify();
    for(let n=0;n<9;n++){
      await key(String(n+1));await ready("q('stage').ariaLabel==='"+names[n]+"'");
      assert.equal(await read("q('song').textContent"),live(n));
      if(n===0)await click('lamp');
      if(n===1)await click('glass');
      if(n===2){
        await click('chime');await click('curtain');await click('ticket');
        await ready("!q('put').hidden");await wait(420);await click('put');
      }
      if(n===3)await ready('p.rail===2');
      if(n===4)await click('tea');
      if(n===5)await click('stream');
      if(n===6)await click('flame');
      if(n===7){
        await wait(380);
        const keys=await read('p.keys');
        await click('sand');await ready('p.keys>'+keys);
        await snap('stroke');await click('stone');
      }
      if(n===8)await click('blind');
      await wait(610);await ready('p.level()>.00001');
      await verify();
    }
    await click('power');await ready("p.ctx.state==='suspended'");
    await key('1');await key('r');await click('swallow');await key('7');
    assert.deepEqual(await read("[p.ctx.state,q('song').textContent]"),['suspended','灯影']);
    await click('play');await ready("p.ctx.state==='running'&&p.level()>.001");
    await click('lower');await click('pen');await ready("!q('mail').hidden");
    await click('seal');await ready("q('veil').hidden");await verify();
    const summary=await read('[p.keys,p.blocks,p.decodes,p.loops,p.fetches]');
    if(!web)assert.equal(requests.length,1);
    else assert(requests.every(x=>x.startsWith('http://127.0.0.1:')&&!x.includes('/assets/')&&!x.includes('.opus')));
    if(!small){
      const letter="JSON.parse(localStorage.getItem('calmscape.duet.letter.1'))";
      assert.deepEqual(await read('((a)=>[a.scene,a.pin,a.pure,a.edition])('+letter+')'),[6,0,true,9]);
      await open();await ready("q('pen').ariaLabel.includes('雪舍')");
      await click('pen');await click('visit');
      assert.deepEqual(await read("[q('stage').ariaLabel,q('song').textContent,!!p.ctx]"),['雪舍','灯影',false]);
      await click('power');await ready("p.level?.()>.001");await verify();
    }
    console.log('PASS',mode,'notes, buffers, decodes, loops, fetches',summary);
  }catch(error){await snap('failure');throw error}
}
if(import.meta.filename===resolve(process.argv[1])){
  const args=process.argv.slice(2);
  for(const mode of args.length?args:['full','mini','web'])await withChrome(c=>walk(c,mode));
}

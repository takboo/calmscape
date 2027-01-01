import {withChrome} from '../../../tools/chrome.mjs';
import {output} from '../../letters/checks/output.mjs';
import {visit} from '../../letters/station/timetable.js';
import {crossingBeats} from '../score.js';
import {writeFileSync} from 'node:fs';
import {setTimeout as wait} from 'node:timers/promises';
import assert from 'node:assert/strict';

// Look at AudioBufferSource start and stop times. An invitation withdrawn
// with a lifted finger can still be in the queue but must never sound.
function watch(){
  const p=window.probe={bubbles:[],notes:[],tracks:[],rail:[],storage:[],fingers:[]};
  const rand=crypto.getRandomValues.bind(crypto);
  crypto.getRandomValues=a=>a instanceof Uint32Array&&a.length===1?a.fill(3):rand(a);
  const start=AudioBufferSourceNode.prototype.start,stop=AudioBufferSourceNode.prototype.stop;
  const schedule=new WeakMap();
  AudioBufferSourceNode.prototype.start=function(t,offset,length){
    p.ctx=this.context;
    const b=this.buffer,item={t,offset,end:t+length,length};
    if(b){
      if(b.numberOfChannels===1&&b.duration===.63)p.bubbles.push(item);
      if(!this.loop&&b.duration===11)p.notes.push(item);
      if(this.loop&&this.loopStart>0&&b.duration>60)p.tracks.push(b.duration);
      if(!this.loop&&b.duration===52)p.rail.push(item);
      schedule.set(this,item);
    }
    return start.apply(this,arguments);
  };
  AudioBufferSourceNode.prototype.stop=function(end){
    const event=schedule.get(this);
    if(event)event.end=end;
    return stop.apply(this,arguments);
  };
  for(const op of ['getItem','setItem','removeItem','clear']){
    const fn=Storage.prototype[op];
    Storage.prototype[op]=function(id){p.storage.push([op,id]);return fn.apply(this,arguments)};
  }
  window.addEventListener('pointerdown',e=>{
    if(e.target.id==='stream')p.fingers.push(performance.now()/1000);
  },true);
}
const gaps=a=>a.slice(1).map((v,i)=>Math.round((v-a[i])*120));
async function trial({navigate,send,events,evaluate},mode){
  const errors=[],requests=[],mini=mode==='mini',phone=mode==='post';
  const file='renders/correspondence/duet/'+(mini?'鱼书·试演':mode==='old'?'元日·半句':'半句')+'.html';
  events.addEventListener('Runtime.exceptionThrown',e=>errors.push(e.detail.exceptionDetails.exception?.description));
  events.addEventListener('Network.requestWillBeSent',e=>requests.push(e.detail.request.url.split(':')[0]));
  await send('Page.addScriptToEvaluateOnNewDocument',{source:'('+watch+')()'});
  await send('Network.enable');await send('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0});
  const dims=async(width,height,mobile=false)=>send('Emulation.setDeviceMetricsOverride',{width,height,mobile,deviceScaleFactor:1});
  if(phone){await dims(390,810,true);await send('Emulation.setTouchEmulationEnabled',{enabled:true})}
  else if(mini)await dims(728,455);
  else await dims(1120,704);
  const read=expr=>evaluate("((q,p,k)=>("+expr+"))(id=>document.getElementById(id),probe,'calmscape.duet.letter.1')",{userGesture:false});
  async function until(expr,timeout=8800){
    const end=Date.now()+timeout;
    while(Date.now()<end){
      assert.deepEqual(errors,[]);
      const a=await read(expr);if(a)return a;
      await wait(55);
    }
    throw Error(mode+' timed out on '+expr+' '+JSON.stringify(await read("[q('stage')?.ariaLabel,q('veil')?.ariaLabel,p.bubbles]")));
  }
  async function load(){
    await navigate(file,{file:true});await until("q('power')?.dataset.box");await wait(340);
  }
  const desk=async()=>{await until("q('veil').hidden&&!q('stage').inert");await wait(260)};
  const mail=async()=>{await until("!q('mail').hidden");await wait(535)};
  const shot=async id=>writeFileSync(output('duet/nine/water/'+mode+'-'+id+'.png'),Buffer.from((await send('Page.captureScreenshot',{format:'png'})).data,'base64'));
  const press=async(id,u=.5,v=.5)=>{
    const [x,y,ok]=await read("(()=>{const e=q('"+id+"'),b=e.getBoundingClientRect(),x=b.x+b.width*"+u+",y=b.y+b.height*"+v+";return [x,y,e.contains(document.elementFromPoint(x,y))]})()");
    assert(ok,id+' unreachable at '+[x,y]);
    if(phone){
      await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:1}]});
      return cancel=>send('Input.dispatchTouchEvent',{type:cancel?'touchCancel':'touchEnd',touchPoints:[]});
    }
    const click=type=>send('Input.dispatchMouseEvent',{type,x,y,button:'left',buttons:type==='mousePressed'?1:0,clickCount:1});
    await click('mousePressed');return ()=>click('mouseReleased');
  };
  async function tap(...args){const up=await press(...args);await wait(43);await up();await wait(92)}
  async function key(key){
    for(const type of ['keyDown','keyUp'])await send('Input.dispatchKeyEvent',{type,key,code:key==='Enter'?'Enter':'Digit'+key,
      text:type==='keyDown'&&key==='Enter'?'\r':'',windowsVirtualKeyCode:key==='Enter'?13:key.charCodeAt(0)});
    await wait(120);
  }
  const reload=async()=>{await navigate('studies/duet/checks/empty.html',{file:true});await load();await desk()};
  const hear=async()=>{await tap('power');await until("p.ctx?.state==='running'");await wait(650)};
  const answers=()=>read('p.bubbles.filter(n=>n.t<n.end).map(n=>n.t)');
  async function reply(beats){
    const times=(await answers()).slice(-3);
    assert.equal(times.length,3);assert.deepEqual(gaps(times),beats);
    const notes=await read('p.notes.filter(n=>n.end>n.t).map(n=>n.t)');
    for(const t of times)assert(notes.some(v=>Math.abs(v-t)<.001),'missing pitched answer at '+t);
    return times;
  }
  async function hold(beats){
    const up=await press('stream',.35,.53);
    const times=await reply(beats);
    await until('p.ctx.currentTime>'+times[0]+'+.31');await shot('hold');
    await until('p.ctx.currentTime>'+times.at(-1)+'+.25',10000);await up();
  }
  try{
    await load();
    if(mode==='old'){
      await mail();await tap('seal');await desk();
      const original=await read('localStorage.getItem(k)');assert.deepEqual(JSON.parse(original).beats,[157,68]);
      await reload();await until("q('pen').ariaLabel.includes('青岚')");
      await key('6');await hear();await hold([157,68]);
      assert.equal(await read('p.rail.length'),0);
      assert(original===await read('localStorage.getItem(k)'));
      assert(await read("p.storage.every(([op,id])=>op==='getItem'&&[k,'calmscape.duet.room.1'].includes(id))"));
    }else if(mode==='post'){
      await key('6');await hear();await shot('open');
      const lift=await press('stream',.67,.41);await wait(629);await lift(true);
      assert.equal((await answers()).length,1);
      await tap('stream',.34,.748);await wait(384);
      await tap('stream',.421,.16);await wait(1194);
      await tap('stream',.72,.37);
      const touched=await read('p.fingers.slice(-3)'),timing=gaps(touched),actual=gaps((await answers()).slice(-3));
      assert.deepEqual((await answers()).length,7);
      assert(timing.every((t,i)=>Math.abs(t-actual[i])<4));assert(actual[1]>actual[0]+39);
      const times=await reply(actual);
      await until('p.ctx.currentTime>'+times[0]+'+.28');await shot('answer');
      await until('p.ctx.currentTime>'+times.at(-1)+'+.4');await tap('pen');await mail();await shot('written');
      await tap('seal');await desk();
      const posted=await read("JSON.parse(localStorage.getItem(k)).ink");
      assert.deepEqual(posted,{beats:actual,notes:[0,9,7]});
      await reload();await until("q('pen').ariaLabel.includes('青溪')");
      await tap('pen');await mail();await shot('delivered');await tap('visit');await desk();
      assert(await read("q('song').textContent==='鱼书'&&!p.ctx"));
      await dims(811,390,true);await wait(580);
      await hear();await hold(actual);
      assert.deepEqual(await read("JSON.parse(localStorage.getItem(k)).ink"),posted);
      console.log('Fingers → paper → reopened → held over water',posted);
    }else if(mini){
      await desk();assert(await read("q('stage').ariaLabel==='青溪'&&!p.ctx"));
      await shot('opening');await hear();
      await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
      await evaluate("document.getElementById('stream').focus()");
      await key('Enter');await wait(386);await key('Enter');await wait(720);await key('Enter');
      const hits=await answers();assert.equal(hits.length,6);
      const intervals=gaps(hits.slice(-3));assert(intervals[0]<intervals[1]);
      await reply(intervals);await shot('keyboard');
      assert.equal(await read('p.storage.length'),0);
    }else{
      const service=visit(3),[beat]=crossingBeats({seed:3,service,hills:0});
      await key('4');await hear();await until('p.rail.length===2');
      async function reach(t){
        const age=await read('p.ctx.currentTime-p.rail[0].t+p.rail[0].offset+'+Math.floor(service.call-1));
        if(age<t)await wait(1000*(t-age));
        assert.deepEqual(errors,[]);
      }
      await reach(service.stop+1.9);await shot('arrive');
      await reach(service.leave+11.4);await tap('cards');await wait(1450);await tap('tea');
      await reach(beat-8.42);await shot('cup');await tap('cards');await wait(2200);await shot('lotus');
      await reach(beat+.37);await shot('near');
      await reach(beat+3.91);await shot('windows');await tap('stream',.516,.12);await wait(315);await shot('wave');
      await reach(beat+13.5);await shot('past');
      assert.equal(await read('p.rail.length'),2);
    }
    assert.equal(await read('p.tracks.length'),0);
    await tap('power');await until("p.ctx.state==='suspended'");
    assert.deepEqual(errors,[]);assert(requests.every(r=>r==='file'||r==='data'));
    console.log('PASS',mode);
  }catch(err){await shot('failure');console.error(mode,errors);throw err}
}
const modes=process.argv.slice(2);
for(const mode of modes.length?modes:['old','post','mini','bridge'])await withChrome(c=>trial(c,mode));

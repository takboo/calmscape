import {withChrome} from '../../../tools/chrome.mjs';
import {output} from '../../letters/checks/output.mjs';
import {setTimeout as wait} from 'node:timers/promises';
import {writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';

function observe(){
  const listen=AudioNode.prototype.connect,begin=AudioBufferSourceNode.prototype.start;
  const p=window.meter={tracks:[],buses:[],access:[]};
  for(const name of ['setItem','getItem','removeItem','clear']){
    const call=Storage.prototype[name];
    Storage.prototype[name]=function(...args){p.access.push([name,args[0]]);return call.apply(this,args)};
  }
  AudioBufferSourceNode.prototype.start=function(...args){
    if(this.loop&&this.loopStart>0&&(this.buffer.duration>60||Math.abs(this.buffer.duration-9.25)<.05)){
      p.tracks.push([this.buffer.duration,this.buffer.numberOfChannels]);
    }
    return begin.apply(this,args);
  };
  function level(src){
    const m=src.context.createAnalyser();m.fftSize=4096;
    listen.call(src,m);
    return ()=>{
      const samples=new Float32Array(m.fftSize);m.getFloatTimeDomainData(samples);
      return Math.max(...samples.map(Math.abs));
    };
  }
  AudioNode.prototype.connect=function(...args){
    const ret=listen.apply(this,args);
    if(args[0]===this.context.destination){p.out=this;p.final=level(this)}
    else if(args[0]===p.out)p.sum=this;
    else if(args[0]===p.sum)p.buses.push(level(this));
    return ret;
  };
}

async function check({send,navigate,evaluate,events},mode){
  const mini=mode==='inline',errors=[];
  events.addEventListener('Runtime.exceptionThrown',({detail:p})=>errors.push(p.exceptionDetails.exception?.description));
  await send('Emulation.setDeviceMetricsOverride',{width:820,height:532,deviceScaleFactor:1,mobile:false});
  await send('Page.addScriptToEvaluateOnNewDocument',{source:'('+observe+')()'});
  await send('Network.enable');await send('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0});
  await navigate('renders/correspondence/duet/'+(mini?'inline':'半句')+'.html',{file:true});
  const read=expr=>evaluate("((q,p)=>("+expr+"))(id=>document.getElementById(id),window.meter)",{userGesture:false});
  const box=id=>read("(()=>{const b=q('"+id+"').getBoundingClientRect();return [b.x+b.width*.5,b.y+b.height*.5,b.width]})()");
  const mouse=(type,x,y)=>send('Input.dispatchMouseEvent',{type,button:'left',buttons:type==='mouseReleased'?0:1,x,y,clickCount:1});
  const press=async(x,y)=>{await mouse('mousePressed',x,y);await mouse('mouseReleased',x,y);await wait(90)};
  const tap=async(id,f=.5)=>{const [x,y,w]=await box(id);await press(x+(f-.5)*w,y)};
  const value=id=>read("q('"+id+"').valueAsNumber");
  async function arc(id,dest){
    const [x,y,w]=await box(id),r=.33*w;
    const v=await value(id),a=v/100*4.54-2.27,b=dest/100*4.54-2.27;
    for(let i=0;i<=18;i++){
      const d=a+(b-a)*i/18;
      await mouse(!i?'mousePressed':i===18?'mouseReleased':'mouseMoved',x+Math.sin(d)*r,y-Math.cos(d)*r);
    }
    await wait(140);
  }
  const key=async function(key,code=key,vk=key.charCodeAt(0)){
    for(const type of ['keyDown','keyUp'])await send('Input.dispatchKeyEvent',{type,key,code,windowsVirtualKeyCode:vk});
    await wait(190);
  };
  const shot=async name=>writeFileSync(output('duet/'+mode+'-'+name+'.png'),Buffer.from((await send('Page.captureScreenshot',{format:'png'})).data,'base64'));
  const levels=async (name,expected)=>{
    await wait(1720);
    let peaks=[0,0,0];
    for(let i=0;i<6;i++){
      const a=await read("[...p.buses.map(m=>m()),p.final()]");
      assert.equal(a.length,3);
      peaks=peaks.map((v,j)=>Math.max(a[j],v));await wait(110);
    }
    console.log(mode,name,peaks.map(v=>+v.toPrecision(5)));
    for(const [i,v] of peaks.entries())assert(expected[i]?v>.00005:v<.000001,name+' level '+i+' '+v);
  };
  await wait(720);
  if(mini){await key('Escape','Escape',27);await wait(300)}
  await tap('tuning');await wait(590);
  await tap('play');await wait(890);
  await tap('frequency',.148);
  await key('4','Digit4',52);
  await levels('mountain rain and travelling tune',[1,1,1]);
  assert.equal(await read("q('song').textContent"),'归灯');
  assert.equal(await read("p.tracks.length"),1);
  await shot('travelling');
  await tap('pin');await wait(510);
  assert.equal(await read("q('song').textContent"),'半句');
  assert.equal(await read("p.tracks.length"),1);
  await tap('swallow');await wait(900);
  assert.equal(await read("q('song').textContent"),'未至');
  await tap('pin');await wait(950);
  assert.equal(await read("p.tracks.length"),2);
  await shot('returned');
  await arc('music',-9);
  assert.equal(await value('music'),0);
  await levels('rain alone',[1,0,1]);
  await shot('rain-only');
  await arc('sea',-9);
  assert.equal(await value('sea'),0);
  await levels('two silent layers',[0,0,0]);
  await arc('music',84);
  assert((await value('music'))>69);
  await levels('music alone',[0,1,1]);
  await arc('sea',85);
  const [x,y,w]=await box('volume');
  await press(x-.1,y+w*.36);assert.equal(await value('volume'),82);
  await press(x+.1,y+w*.36);assert.equal(await value('volume'),82);
  await arc('volume',-10);
  assert.equal(await value('volume'),0);
  await levels('master mute',[0,0,0]);
  await arc('volume',84);
  await levels('both restored',[1,1,1]);
  assert.equal(await read("p.tracks.length"),2);
  await tap('play');await wait(650);
  const before=await read("['music','sea','volume'].map(k=>q(k).value)");
  await tap('frequency',.148);
  await tap('pin');await tap('frequency',.735);
  await wait(470);
  assert.deepEqual(await read("[q('frequency').dataset.fixed,q('song').textContent,p.tracks.length,p.out.context.state]"),['true','留白',2,'suspended']);
  await tap('pin');await key('1','Digit1',49);await wait(630);
  assert.deepEqual(await read("[q('frequency').dataset.fixed,q('song').textContent,p.tracks.length,p.out.context.state]"),['false','归灯',2,'suspended']);
  assert.deepEqual(await read("['music','sea','volume'].map(k=>q(k).value)"),before);
  await key('Tab','Tab',9);assert.equal(await read('document.activeElement.id'),'frequency');
  await key('Enter','Enter',13);
  assert.equal(await read("q('frequency').dataset.fixed"),'true');
  await key('Tab','Tab',9);await key('ArrowLeft','ArrowLeft',37);
  assert.equal(await value('music'),Number(before[0])-5);
  await key('ArrowUp','ArrowUp',38);assert.equal(await value('music'),Number(before[0]));
  assert((await read('p.access')).every(([name,key])=>['calmscape.duet.room.1','calmscape.duet.letter.1'].includes(key)));
  assert.deepEqual(errors,[]);
  console.log(mode,'knobs, return, keyboard, offline, access and streams',await read('[p.access,p.tracks]'));
}
const args=process.argv.slice(2);
for(const mode of args.length?args:['full','inline'])await withChrome(c=>check(c,mode));

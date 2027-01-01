import {withChrome} from '../../../tools/chrome.mjs';
import {writeFileSync} from 'node:fs';
import {output} from '../../letters/checks/output.mjs';
import {setTimeout as wait} from 'node:timers/promises';
import assert from 'node:assert/strict';
import {songs} from '../../letters/tide.js';
import {title} from '../dial.js';

function observe(){
  const p=window.probe={tracks:[],calls:0};
  const start=AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start=function(...args){
    if(this.loop&&this.loopStart>0&&(this.buffer.duration>60||Math.abs(this.buffer.duration-9.25)<.05))p.tracks.push(Math.round(this.buffer.duration*100)/100);
    return start.apply(this,args);
  };
  const connect=AudioNode.prototype.connect;
  AudioNode.prototype.connect=function(...args){
    const result=connect.apply(this,args);
    if(args[0]===this.context.destination){
      const meter=this.context.createAnalyser();
      connect.call(this,meter);p.ctx=this.context;
      p.peak=()=>{
        const a=new Float32Array(meter.fftSize);meter.getFloatTimeDomainData(a);
        return a.reduce((v,x)=>Math.max(v,Math.abs(x)),0);
      };
    }
    return result;
  };
  const tick=requestAnimationFrame;
  window.requestAnimationFrame=function(f){return tick(t=>{p.calls++;f(t)})};
}
async function test({events,send,navigate,evaluate},mode){
  const mini=mode==='inline',web=mode==='web';
  const errors=[],resources=[];
  events.addEventListener('Runtime.exceptionThrown',({detail:p})=>errors.push(p.exceptionDetails.exception?.description));
  events.addEventListener('Runtime.consoleAPICalled',({detail:p})=>{if(p.type==='error'||p.type==='warning')errors.push(p.args[0]?.value)});
  events.addEventListener('Network.requestWillBeSent',({detail:{request:r}})=>{if(!r.url.startsWith('data:'))resources.push(r.url.slice(0,185))});
  await send('Network.enable');
  if(!web)await send('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0});
  await send('Page.addScriptToEvaluateOnNewDocument',{source:'('+observe+')()'});
  const size=async(width,height,mobile=false)=>{await send('Emulation.setDeviceMetricsOverride',{width,height,mobile,deviceScaleFactor:1});await wait(270)};
  const read=expr=>evaluate('((q,p)=>('+expr+'))(id=>document.getElementById(id),window.probe)',{userGesture:false});
  const summary=()=>read("[q('stage').ariaLabel,q('mixer').hidden,q('places').hidden,document.activeElement.id,q('error').textContent,p.tracks]");
  const until=async(expr,ms=10000)=>{
    const end=Date.now()+ms;
    while(Date.now()<end){assert.deepEqual(errors,[]);const a=await read(expr);if(a)return a;await wait(45)}
    throw Error(expr+' timed out. '+JSON.stringify(await summary()));
  };
  const snap=async title=>writeFileSync(output('duet/'+mode+'-'+title+'.png'),Buffer.from((await send('Page.captureScreenshot',{format:'png'})).data,'base64'));
  const box=async(id,f=.5,v=.5)=>{
    const el=id.startsWith('@')?"q('places').children["+id.slice(1)+"]":"q('"+id+"')";
    const b=await read("(()=>{const e="+el+",b=e.getBoundingClientRect(),x=b.x+b.width*"+f+",y=b.y+b.height*"+v+",h=document.elementFromPoint(x,y);return {x,y,w:b.width,h:b.height,hit:e.contains(h),actual:h?.id||h?.tagName}})()");
    assert(b.w>=43.9&&b.h>=43.9&&b.hit,id+' obstructed '+JSON.stringify(b)+' '+JSON.stringify(await summary()));
    return b;
  };
  const mouse=(type,x,y)=>send('Input.dispatchMouseEvent',{type,button:'left',buttons:type==='mouseReleased'?0:1,x,y,clickCount:1});
  async function tap(id,delay=15,f=.5,v=.5){
    const {x,y}=await box(id,f,v);
    await mouse('mousePressed',x,y);await wait(delay);await mouse('mouseReleased',x,y);await wait(65);
  }
  async function touch(id,dx=0,dy=0,how='touchEnd'){
    const {x,y}=await box(id);
    const act=(type,xx=x,yy=y)=>send('Input.dispatchTouchEvent',{type,touchPoints:/End|Cancel/.test(type)?[]:[{x:xx,y:yy,id:1}]});
    await act('touchStart');
    if(dx||dy)for(let i=1;i<=6;i++)await act('touchMove',x+dx*i/6,y+dy*i/6);
    await act(how);await wait(130);
  }
  async function key(k){
    const code=/^\d$/.test(k)?'Digit'+k:k.length===1?'Key'+k.toUpperCase():k;
    for(const type of ['keyDown','keyUp'])await send('Input.dispatchKeyEvent',{type,key:k,code,windowsVirtualKeyCode:k==='Escape'?27:k==='Enter'?13:k==='Tab'?9:k.charCodeAt(0)});
    await wait(80);
  }
  const ready=()=>until("q('power')?.dataset.box&&q('stamp')?.dataset.box");
  const radio=async()=>{await until("!q('mixer').hidden");await wait(460);for(const i of ['play','pin','frequency','music','sea','volume','lower'])await box(i)};
  const rest=async()=>{await until("q('veil').hidden&&!q('stage').inert");await wait(250);for(const i of ['power','tuning','cards','stamp'])await box(i)};
  const album=async()=>{await until("!q('places').hidden");await wait(640);for(let i=0;i<9;i++)await box('@'+i);await box('putAway')};
  const routes=['归航','听潮','夏渡','青岚','枫庭','青溪','雪舍','静室','雨巷'];
  const scene=async n=>{await until("q('stage').ariaLabel==='"+routes[n]+"'");await wait(970)};
  await size(mini?728:1060,mini?580:680);
  await navigate(web?'studies/duet/':'renders/correspondence/duet/'+(mini?'inline':'半句')+'.html',{file:!web});
  await ready();await wait(520);
  try{
    if(mini){await until("!q('mail').hidden");await key('Escape')}
    await rest();await snap('still');await tap('tuning');
    await radio();await snap('initial');
    if(mode==='portrait'){await size(375,812,true);await radio()}
    const faceNames=()=>read("['play','pin','music','sea','volume'].map(id=>[q(id).ariaLabel,q(id).textContent,q(id).title])");
    const labels=await faceNames();
    assert(labels.every(([name,txt,title])=>name&&!txt&&!title));
    assert.deepEqual(await read('p.tracks'),[]);
    await tap('pin');await tap('pin');
    assert.deepEqual(await read("[p.tracks,q('play').ariaPressed,q('frequency').dataset.fixed,q('pin').ariaPressed]"),[[],'false','false',null]);
    await tap('play');await until("p.peak?.()>.0001");
    assert.deepEqual(await read("[q('song').textContent,p.tracks]"),['灯影',[]]);
    await tap('swallow');await until("p.tracks.length===1&&p.peak?.()>.0001");
    await wait(440);await snap('playing');
    assert.deepEqual(await faceNames(),labels);
    await tap('frequency',10,.148);
    assert.equal(await read("q('frequency').dataset.fixed"),'true');
    await tap('lower');await rest();await tap('power',700);await radio();
    await key('Escape');await rest();await tap('cards',535);await rest();
    assert.equal(await read("q('stage').ariaLabel"),'归航');
    await tap('cards');await scene(1);await tap('reply');await scene(0);
    await tap('stamp');await album();await snap('album');await tap('@7');await scene(7);
    await rest();await tap('tuning');await radio();
    assert.equal(await read("q('song').textContent"),'归灯');
    assert.equal(await read('p.tracks.length'),1);await snap('7');
    await tap('frequency',10,.381);await until("q('song').textContent==='一盏'&&p.tracks.length===2");
    await tap('frequency',10,.969);await until("q('song').textContent==='未至'&&p.tracks.length===3");
    await tap('pin');assert.equal(await read("q('frequency').dataset.fixed"),'false');
    await wait(480);assert.equal(await read('p.tracks.length'),3);
    await key('Escape');await rest();await tap('sand');await until('p.tracks.length===4');
    await key('r');await radio();await tap('frequency',10,.852);await tap('play');await until("p.ctx.state==='suspended'");
    console.log(mode,'power, hold, reply, radio, album, frequency, fixed tune and first line OK');
    await send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:3});
    for(const [w,h,mobile] of [[390,844,true],[320,568,true],[680,320,true],[854,395,true],[1024,768,false]]){
      await size(w,h,mobile);await radio();if(w===390||w===680)await snap('near'+w);
      for(const id of ['music','sea','volume']){
        const a=await read("Number(q('"+id+"').value)");
        await touch(id,0,a>49?39:-39);
        const b=await read("Number(q('"+id+"').value)");
        assert(a>49?b<a:b>a,'drag '+id+' '+a+' to '+b);
      }
      await touch('lower');await rest();
      if(w===390||w===680)await snap('room'+w);
      await touch('cards',-38,0);await album();
      if(w===390||w===680)await snap('album'+w);
      await touch('@3');await scene(3);await rest();
      await touch('tuning');await radio();await box('swallow');
      await touch('swallow');assert.equal(await read("q('song').textContent"),'半句');
      await touch('swallow');assert.equal(await read("q('song').textContent"),'未至');
      await touch('swallow');assert.equal(await read("q('song').textContent"),'半句');
      await tap('frequency',15,.949);
    }
    console.log(mode,'touch controls, geometry and rotation OK');
    await send('Emulation.setTouchEmulationEnabled',{enabled:false});
    await size(mini?728:936,mini?580:604,false);
    await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
    await key('Escape');await rest();
    await key('p');await album();await key('Escape');await rest();
    await key('r');await radio();
    await tap('pin');await tap('play');
    for(let n=0;n<9;n++){
      await key(String(n+1));await scene(n);await radio();
      assert.deepEqual(await faceNames(),labels);
      assert.equal(await read("q('frequency').dataset.fixed"),'false');
      const live=title({scene:n,live:true});
      await until("q('song').textContent==='"+live+"'");
      await snap('place'+n);
      assert.equal(await read("q('swallow').hidden"),false);
      {
        const before=await read('p.tracks.length');
        await key('b');
        assert.equal(await read("q('song').textContent"),songs[n]);
        // Wait for the recording itself, including a cold decode.
        await until('p.tracks.length>'+before);
        const length=await read('p.tracks.at(-1)');
        assert.equal(mini?length:Math.round(length),mini?9.25:[93,93,99,86,83,88,90,84,93][n]);
        await key('b');
        assert.equal(await read("q('song').textContent"),live);
      }
      const mark=await read('p.calls');await wait(210);
      assert.equal(await read('p.calls'),mark);
    }
    await tap('play');await until("p.ctx.state==='suspended'");
    console.log(mode,'all nine atmospheres, reduced motion and keyboard OK',await summary());
    if(!mini)assert.deepEqual([...new Set(await read('p.tracks.map(n=>Math.round(n))'))].sort(),[83,84,86,88,90,93,99]);
    if(web){
      const origin=await read('location.origin');
      assert(resources.every(url=>new URL(url).origin===origin));
      assert(resources.some(url=>url.endsWith('/entry.js')));
      assert.equal(new Set(resources.filter(url=>url.endsWith('.opus'))).size,9);
    }else assert.equal(resources.length,1);
    assert.deepEqual(errors,[]);
  }catch(e){await snap('failure');console.error(mode,errors,await summary());throw e}
}
const args=process.argv.slice(2);
for(const mode of args.length?args:['web','full','inline'])await withChrome(c=>test(c,mode));

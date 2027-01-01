import {withChrome} from '../../../tools/chrome.mjs';
import {output} from '../../letters/checks/output.mjs';
import {visit} from '../../letters/station/timetable.js';
import {crossingBeats} from '../score.js';
import {writeFileSync} from 'node:fs';
import {setTimeout as wait} from 'node:timers/promises';
import assert from 'node:assert/strict';

function observe(){
  const p=window.test={rail:[],notes:[],storage:[],records:0};
  const rand=crypto.getRandomValues.bind(crypto);
  crypto.getRandomValues=a=>a instanceof Uint32Array&&a.length===1?a.fill(0):rand(a);
  const start=AudioBufferSourceNode.prototype.start;
  const stop=AudioBufferSourceNode.prototype.stop,scheduled=new WeakMap();
  AudioBufferSourceNode.prototype.stop=function(end){
    const note=scheduled.get(this);
    if(note)note.end=end;
    return stop.apply(this,arguments);
  };
  AudioBufferSourceNode.prototype.start=function(at,offset,duration){
    p.ctx=this.context;
    const b=this.buffer;
    if(b&&!this.loop&&b.duration===11){
      const note={at,end:at+duration};
      scheduled.set(this,note);p.notes.push(note);
    }
    if(b&&!this.loop&&b.duration===52)p.rail.push({at,offset,duration});
    if(b&&this.loop&&this.loopStart>0&&(b.duration===9.25||b.duration>60))p.records++;
    return start.apply(this,arguments);
  };
  for(const id of ['getItem','setItem','clear','removeItem']){
    const f=Storage.prototype[id];
    Storage.prototype[id]=function(k){
      p.storage.push([id,k]);return f.apply(this,arguments);
    };
  }
}
async function trial({send,navigate,events,evaluate},mini){
  const errors=[],urls=[];
  events.addEventListener('Runtime.exceptionThrown',e=>errors.push(e.detail.exceptionDetails.exception?.description));
  events.addEventListener('Network.requestWillBeSent',e=>urls.push(e.detail.request.url.split(':')[0]));
  await send('Page.addScriptToEvaluateOnNewDocument',{source:'('+observe+')()'});
  await send('Network.enable');
  await send('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0});
  await send('Emulation.setDeviceMetricsOverride',{width:mini?728:1120,height:mini?455:705,deviceScaleFactor:1,mobile:false});
  const read=expr=>evaluate("((q,p,k)=>("+expr+"))(id=>document.getElementById(id),test,'calmscape.duet.letter.1')",{userGesture:false});
  async function until(expr,ms=7000){
    const start=Date.now();
    do{
      assert.deepEqual(errors,[]);
      if(await read(expr))return;
      await wait(70);
    }while(Date.now()-start<ms);
    throw Error(expr+' '+JSON.stringify(await read("[q('stage')?.ariaLabel,q('veil')?.ariaLabel,document.activeElement.id,q('error')?.textContent]")));
  }
  const shot=async id=>writeFileSync(output('duet/'+(mini?'walk-':'post-')+id+'.png'),Buffer.from((await send('Page.captureScreenshot',{format:'png'})).data,'base64'));
  const path='renders/correspondence/duet/'+(mini?'inline':'元日·半句')+'.html';
  const press=async(id,dwell=26)=>{
    const b=await read("(()=>{const e=q('"+id+"'),r=e.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;return [x,y,e.contains(document.elementFromPoint(x,y))]})()");
    assert(b[2],id+' '+b);
    const click=type=>send('Input.dispatchMouseEvent',{type,x:b[0],y:b[1],button:'left',buttons:type==='mousePressed'?1:0,clickCount:1});
    await click('mousePressed');await wait(dwell);await click('mouseReleased');await wait(110);
  };
  const desk=async()=>{await until("q('veil').hidden&&!q('stage').inert");await wait(150)};
  const mail=async()=>{await until("!q('mail').hidden");await wait(520)};
  await navigate(path,{file:true});await mail();
  assert.deepEqual(await read("[q('ink').hidden,q('visit').hidden,q('play').ariaPressed,!!p.ctx,p.storage.some(([f])=>f==='setItem')]"),[true,false,'false',false,false]);
  await shot('unposted');await press('visit');await desk();
  assert.equal(await read("q('stage').ariaLabel"),'青岚');
  if(!mini){
    await wait(1000);await shot('under-pencil');
    assert(await read("q('pen').ariaDescription?.includes('青岚')&&!localStorage.getItem(k)"));
    await press('pen',590);await mail();
    assert(await read("!q('visit').hidden&&q('ink').hidden&&q('veil').ariaLabel.includes('2027.01.01')"));
    await press('seal');await wait(290);await shot('sealed');await desk();
    const a=await read("(()=>{const {image,...v}=JSON.parse(localStorage.getItem(k));return v})()");
    assert.deepEqual(a,{scene:3,pin:null,music:.82,sea:.82,date:'2027.01.01',live:true,beats:[157,68]});
    assert.deepEqual(await read("p.storage.filter(([id])=>id==='setItem')"),[['setItem','calmscape.duet.letter.1']]);
    await navigate('studies/duet/checks/empty.html',{file:true});
    await navigate(path,{file:true});await desk();
    await until("q('pen').ariaLabel.includes('青岚')");
    assert(await read("q('stage').ariaLabel==='归航'&&!p.ctx"));
    await press('pen');await mail();assert.equal(await read("q('ink').hidden"),false);
    await press('visit');await desk();await wait(3200);
    assert(await read("q('song').textContent==='半句'&&!p.ctx&&q('play').ariaPressed==='false'"));
    await press('power');
    await until("p.notes.some(n=>n.at>35)");
    const t=await read('p.notes.filter(n=>n.at>26&&n.at<32&&n.end>n.at).map(n=>n.at)');
    assert.equal(t.length,3);assert(Math.abs(t[0]-27.6)<.35);
    assert.deepEqual(t.map(n=>Math.round((n-t[0])*120)),[0,157,225]);
    assert.deepEqual(await read('[p.records,p.rail.length]'),[0,0]);
    assert(await read("p.storage.every(([id,key])=>id==='getItem'&&[k,'calmscape.duet.room.1'].includes(key))"));
    await press('power');await until("p.ctx.state==='suspended'");
    console.log('Full letter → loose sheet → stamp → reopen → quiet day, same intervals',t);
  }else{
    await press('power');await until("p.rail.length===2");
    const service=visit(3),origin=Math.floor(service.call-1);
    const [first]=crossingBeats({service,hills:0,seed:3});
    const elapsed=()=>read("p.ctx.currentTime-p.rail.at(-2).at+p.rail.at(-2).offset+"+origin);
    const reach=async t=>{
      const delay=t-await elapsed();
      if(delay>0)await wait(delay*1000);
      assert.deepEqual(errors,[]);
    };
    await reach(service.call+.48);await shot('heard');
    await press('power');await until("p.ctx.state==='suspended'");await wait(1400);
    await press('power');await until("p.rail.length===4");
    assert((await read('p.rail[2].offset'))>service.call-origin+1);
    await reach(service.stop+.9);await shot('arrival');await press('pen');await mail();
    assert(await read("q('visit').hidden&&q('ink').hidden"));
    await shot('new');await press('away');await desk();
    await reach(service.leave+11.5);await press('cards');await wait(1140);
    assert.equal(await read("q('stage').ariaLabel"),'枫庭');
    await reach(first+.44);await shot('tea');
    // Count audible starts, not notes that were cancelled on pause and
    // when folding the station page. Their stop precedes the attack.
    const times=await read('p.notes.filter(n=>n.end>n.at).map(n=>n.at)'),rail=await read('p.rail.at(-2)');
    const cup=times.map(t=>t-rail.at+rail.offset+origin).filter(t=>t>=first-.001&&t<first+2.2);
    assert.equal(cup.length,3);assert(Math.abs(cup[0]-first)<.001);
    assert.deepEqual(cup.map(t=>Math.round((t-first)*120)),[0,157,225]);
    await reach(first+14);await shot('gone');
    await press('pen',580);await mail();assert(await read("q('veil').ariaLabel.includes('青岚')"));
    await press('seal');await desk();assert(await read("q('pen').ariaLabel.includes('青岚')"));
    assert.deepEqual(await read('[p.records,p.rail.length,p.storage]'),[0,4,[]]);
    await press('power');await until("p.ctx.state==='suspended'");
    console.log('Miniature → whistle → pause → same service → loose sheet at the station → tea → post from the garden',cup);
  }
  assert.deepEqual(errors,[]);assert(urls.every(protocol=>['file','data'].includes(protocol)));
}
for(const mode of process.argv.length>2?process.argv.slice(2):['full','mini'])await withChrome(c=>trial(c,mode==='mini'));

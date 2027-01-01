import {withChrome} from '../../../tools/chrome.mjs';
import {output} from '../../letters/checks/output.mjs';
import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {setTimeout as wait} from 'node:timers/promises';

async function trial({events,send,evaluate,navigate},mode){
  const errors=[],traffic=[],path='renders/correspondence/duet/半句.html';
  const denied=mode==='refuse';
  events.addEventListener('Runtime.exceptionThrown',({detail:p})=>errors.push(p.exceptionDetails.exception?.description));
  events.addEventListener('Network.requestWillBeSent',({detail:{request:r}})=>{if(!r.url.startsWith('data:'))traffic.push(r.url.slice(0,160))});
  await send('Network.enable');
  await send('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0});
  await send('Page.addScriptToEvaluateOnNewDocument',{source:`
    window.logs=[];window.N=0;
    for(const id of ['getItem','setItem','clear','removeItem']){
      const fn=Storage.prototype[id];Storage.prototype[id]=function(...a){
        logs.push([id,a[0]]);
        if(${denied})throw Error('no local storage');
        return fn.apply(this,a);
      };
    }
    const start=AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start=function(...a){if(this.loop&&this.loopStart&&this.buffer.duration>60)N++;return start.apply(this,a)};
  `});
  const read=expr=>evaluate("((q,key)=>("+expr+"))(id=>document.getElementById(id),'calmscape.duet.letter.1')",{userGesture:false});
  const summary=()=>read("[q('stage')?.ariaLabel,q('pen')?.ariaLabel,document.activeElement.id,q('veil')?.dataset.show,q('mailnote')?.textContent]");
  const until=async expr=>{const end=Date.now()+6750;do{assert.deepEqual(errors,[]);const a=await read(expr);if(a)return a;await wait(77)}while(Date.now()<end);throw Error(expr+' '+JSON.stringify(await summary()))};
  const save=async name=>writeFileSync(output('duet/'+mode+'-'+name+'.png'),Buffer.from((await send('Page.captureScreenshot',{format:'png'})).data,'base64'));
  const dims=async (width,height,mobile=false)=>{await send('Emulation.setDeviceMetricsOverride',{width,height,mobile,deviceScaleFactor:1});await wait(580)};
  const load=async()=>{await navigate(path,{file:true});await until("q('pen')?.dataset.box");await wait(410)};
  const mouse=(type,x,y)=>send('Input.dispatchMouseEvent',{type,button:'left',buttons:type==='mouseReleased'?0:1,x,y,clickCount:1});
  const rect=async(id,u=.5,v=.5)=>{
    const res=await read("(()=>{const e=q('"+id+"'),b=e.getBoundingClientRect(),x=b.x+b.width*"+u+",y=b.y+b.height*"+v+",el=document.elementFromPoint(x,y);return [x,y,b.width,b.height,e.contains(el),el?.id]})()");
    assert(res[2]>=43.8&&res[3]>=43.8&&res[4],id+' geometry '+JSON.stringify(res)+' '+JSON.stringify(await summary()));
    return res;
  };
  const tap=async(id,ms=23,u=.5,v=.5)=>{
    const [x,y]=await rect(id,u,v);await mouse('mousePressed',x,y);await wait(ms);await mouse('mouseReleased',x,y);await wait(160);
  };
  const touch=async (id,delay=40,cancel=false)=>{
    const [x,y]=await rect(id);
    await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:1}]});
    await wait(delay);await send('Input.dispatchTouchEvent',{type:cancel?'touchCancel':'touchEnd',touchPoints:[]});await wait(210);
  };
  const key=async key=>{
    const code=/^\d$/.test(key)?'Digit'+key:key.length===1?'Key'+key.toUpperCase():key;
    for(const type of ['keyDown','keyUp'])await send('Input.dispatchKeyEvent',{type,key,code,text:type==='keyDown'&&key==='Enter'?'\r':'',windowsVirtualKeyCode:({Escape:27,Enter:13,Tab:9,ArrowLeft:37})[key]??key.toUpperCase().charCodeAt(0)});
    await wait(160);
  };
  const view=async n=>{await key(String(n));await wait(950)};
  const table=async()=>{await until("q('veil').hidden&&!q('stage').inert");await wait(150);for(const id of ['tuning','power','cards','stamp','pen'])await rect(id);if(await read("!q('reply').hidden"))await rect('reply')};
  const letter=async locked=>{await until("!q('mail').hidden");await wait(500);assert.equal(await read("q('visit').hidden"),!locked);await rect('seal');await rect('away');if(locked)await rect('visit')};
  const keysOnly=async()=>{
    await key('m');await letter(false);await key('Enter');await table();
    assert(await read('!!localStorage.getItem(key)'));
    await key('m');await letter(true);await key('Tab');
    assert.equal(await read('document.activeElement.id'),'seal');
    const input={key:'Enter',code:'Enter',windowsVirtualKeyCode:13};
    for(let i=0;i<5;i++){
      await send('Input.dispatchKeyEvent',{...input,type:'keyDown',autoRepeat:i>0,text:'\r'});
      await wait(87);
    }
    await send('Input.dispatchKeyEvent',{...input,type:'keyUp'});
    assert(await read("!!localStorage.getItem(key)&&!q('mail').hidden&&!q('mailnote').hidden"));
    await key('Enter');await table();
    assert.equal(await read('localStorage.getItem(key)'),null);
    assert(await read("q('mailnote').hidden"));
    console.log('deliberate second press erases, holding Enter cannot erase');
  };
  try{
    if(mode==='pencil'){
      await send('Page.addScriptToEvaluateOnNewDocument',{source:`
        const seed=crypto.getRandomValues.bind(crypto);
        crypto.getRandomValues=a=>a instanceof Uint32Array&&a.length===1?a.fill(3):seed(a);
      `});
      await dims(960,625);await load();await table();
      await view(4);await tap('power');await wait(8700);
      assert.equal(await read("q('song').textContent"),'半句');
      await tap('pen');await letter(false);await tap('away');await table();
      assert.equal(await read('localStorage.getItem(key)'),null);
      await view(5);
      await send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:3});
      await dims(390,844,true);await table();await touch('pen',630);await letter(false);
      assert(await read("q('veil').ariaLabel.includes('青岚')"));
      await touch('away');await table();
      for(const type of ['keyDown','keyUp'])await send('Input.dispatchKeyEvent',{type,key:'M',code:'KeyM',windowsVirtualKeyCode:77,modifiers:8});
      await letter(false);assert(await read("q('veil').ariaLabel.includes('青岚')"));
      await touch('seal');await table();
      assert.deepEqual(await read('((a)=>[a.scene,a.beats,a.live,a.pin])(JSON.parse(localStorage.getItem(key)))'),[3,[157,68],true,null]);
      assert.deepEqual(errors,[]);
      console.log('Live phrase saved in a new letter, found again by touch and keyboard after travelling');
      return;
    }
    if(mode==='keys'){
      await dims(840,580);await load();await table();await keysOnly();
      await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
      await keysOnly();assert.deepEqual(errors,[]);return;
    }
    await dims(1110,690);await load();await table();await tap('pen');await letter(false);await key('Escape');await table();
    if(!denied)assert.equal(await read("localStorage.getItem(key)"),null);
    await view(8);await table();
    const [x,y,w,h]=await rect('sand');
    for(let i=0;i<42;i++){
      const a=2*Math.PI*i/41;
      await mouse(i===0?'mousePressed':i===41?'mouseReleased':'mouseMoved',x-w*.1+w*.104*Math.pow(Math.sin(a),3),y-h*.046-h*.014*(13*Math.cos(a)-5*Math.cos(2*a)-2*Math.cos(3*a)-Math.cos(4*a)));
    }
    await wait(250);
    await key('r');await wait(480);await tap('frequency',30,.148);await tap('music',20,.25,.46);await tap('sea',20,.75,.46);await tap('volume',20,.30,.36);
    const adjust=await read("['music','sea','volume'].map(i=>+q(i).value)");
    assert(adjust[0]<40&&adjust[1]>60&&adjust[2]<45);
    await key('Escape');await table();await save('write');await tap('pen');await letter(false);await save('draft');
    await tap('seal');await wait(365);await save('stamped');await table();await save('desk');
    assert((await read("q('pen').ariaLabel")).includes('静室'));
    if(denied){
      assert(await read("q('mailnote').textContent.includes('关上窗前')"));
      await tap('pen');await letter(true);await tap('visit');await table();
      await load();await table();
      assert.equal(await read("q('pen').ariaLabel"),'写给明天的自己');
      console.log('refused storage stays in memory for one visit');return;
    }
    assert(await read("localStorage.getItem(key).length>10000"));
    assert.deepEqual(await read("Object.keys(JSON.parse(localStorage.getItem(key))).sort()"),['date','image','live','music','pin','scene','sea']);
    const nbytes=await read("localStorage.getItem(key).length");
    await tap('stone');await view(9);await tap('pen');await letter(true);
    assert.equal(await read("q('play').ariaPressed"),'false');
    await key('Escape');await table();
    assert(await read("logs.every(([fn,k])=>[key,'calmscape.duet.room.1'].includes(k)&&fn!=='clear')"));
    await navigate('studies/letters/checks/empty.html',{file:true});
    await load();await table();await until("q('pen').ariaLabel.includes('静室')");await save('next');
    assert.deepEqual(await read("[q('stage').ariaLabel,q('play').ariaPressed,N]"),['归航','false',0]);
    await tap('pen');await letter(true);await save('reopened');
    await tap('seal',360);await wait(950);assert(await read("!!localStorage.getItem(key)"));
    await tap('visit');await table();await wait(910);await save('clean');
    assert.deepEqual(await read("[q('stage').ariaLabel,q('play').ariaPressed,N]"),['静室','false',0]);
    await key('r');await wait(510);
    assert.deepEqual(await read("['music','sea','volume'].map(i=>+q(i).value)"),[adjust[0],adjust[1],82]);
    assert.equal(await read("q('song').textContent"),'归灯');
    await tap('play');await until('N===1');await key('Escape');await table();
    await view(5);await key('m');await letter(true);await tap('visit');await table();await wait(900);
    assert.deepEqual(await read("[q('play').ariaPressed,N]"),['true',1]);
    await tap('power');await wait(590);
    console.log('restored after reopening, no replay, master preserved, letter bytes',nbytes);
    await send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:3});
    for(const [w,h] of [[390,844],[320,568],[680,320],[844,390]]){
      await dims(w,h,true);await table();await save('desk-'+w);
      await touch('pen');await letter(true);await save('mail-'+w);
      await touch('seal',400,true);await wait(870);assert(await read("!!localStorage.getItem(key)"));
      await touch('away');await table();
    }
    await touch('pen');await letter(true);await touch('seal',1340);await table();
    assert.equal(await read('localStorage.getItem(key)'),null);
    await send('Emulation.setTouchEmulationEnabled',{enabled:false});
    await dims(870,585);await load();await table();await until("q('pen').ariaLabel==='写给明天的自己'");
    await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
    for(let i=1;i<=9;i++){
      await key(String(i));await table();await key('m');await letter(false);
      await save('scene'+i);
      await key('Escape');await table();
    }
    await keysOnly();
    assert.deepEqual(errors,[]);
    assert(traffic.every(s=>s.startsWith('file:')));
    console.log('all nine drafts, touch, cancel, rotations, erasing, keyboard, reduced motion and offline isolation passed');
  }catch(e){await save('failure');console.error(errors,await summary());throw e}
}
const args=process.argv.slice(2);
for(const mode of args.length?args:['reopen','refuse','keys','pencil'])await withChrome(c=>trial(c,mode));

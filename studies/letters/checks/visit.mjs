import {withChrome} from '../../../tools/chrome.mjs';
import {output} from './output.mjs';
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {setTimeout as wait} from 'node:timers/promises';

function observe(){
  const p=window.probe={starts:[],contexts:[],draw:0,denied:false,broken:false};
  const original=AudioContext;
  window.AudioContext=new Proxy(original,{construct(C,args){
    const c=new C(...args);
    p.contexts.push(c);return c;
  }});
  const start=AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start=function(...args){
    if(this.loop&&this.loopStart>0&&this.buffer?.duration>60)p.starts.push([Math.round(this.buffer.duration),this.loopStart,this.loop]);
    return start.apply(this,args);
  };
  const connect=AudioNode.prototype.connect;
  AudioNode.prototype.connect=function(...args){
    const result=connect.apply(this,args);
    if(args[0]===this.context.destination){
      p.scope=this.context.createAnalyser();connect.call(this,p.scope);
    }
    return result;
  };
  const decode=original.prototype.decodeAudioData;
  original.prototype.decodeAudioData=async function(...args){
    if(p.broken){p.broken=false;throw Error('intentional decode failure')}
    if(p.slow)await new Promise(done=>setTimeout(done,p.slow));
    return decode.apply(this,args);
  };
  p.peak=()=>{
    if(!p.scope)return 0;
    const a=new Float32Array(p.scope.fftSize);p.scope.getFloatTimeDomainData(a);
    return a.reduce((v,x)=>Math.max(Math.abs(x),v),0);
  };
  const frame=requestAnimationFrame;
  window.requestAnimationFrame=cb=>frame(t=>{p.draw++;cb(t)});
  if(window.name==='deny'){
    Object.defineProperty(window,'localStorage',{get(){p.denied=true;throw new Error('No storage')}});
  }
}

async function exercise({send,evaluate,navigate,events},version){
  const file=version!=='web',compact=version==='inline';
  const url=file?'renders/correspondence/'+(compact?'inline':'沿途')+'.html':'studies/letters/index.html';
  let problems=[],loads=[],origin,top;
  events.addEventListener('Runtime.exceptionThrown',({detail:p})=>problems.push(p.exceptionDetails.exception?.description));
  events.addEventListener('Runtime.consoleAPICalled',({detail:p})=>{
    if(['warning','error'].includes(p.type))problems.push(p.type+' '+p.args.map(a=>a.value??a.description).join());
  });
  events.addEventListener('Network.requestWillBeSent',({detail:{request:{url}}})=>{
    if(!url.startsWith('data:'))loads.push(url);
    if(url!==top&&!url.startsWith('data:')&&(file||!url.startsWith(origin+'/')))problems.push('External dependency '+url.slice(0,119));
  });
  await send('Network.enable');
  if(file)await send('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0});
  await send('Page.addScriptToEvaluateOnNewDocument',{source:'('+observe+')()'});
  const check=()=>assert.deepEqual(problems,[]);
  const read=expr=>evaluate('((q,p)=>('+expr+'))(id=>document.getElementById(id),window.probe)',{userGesture:false});
  const until=async expr=>{
    const end=Date.now()+9000;
    while(Date.now()<end){
      check();
      const v=await read(expr);
      if(v)return v;
      await wait(50);
    }
    throw Error(version+' timeout '+expr+' '+JSON.stringify(await read("[q('stage')?.ariaLabel,q('error')?.textContent,p?.contexts[0]?.state,p?.starts]")));
  };
  const size=async(width,height,mobile=false)=>{
    await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile});
    await wait(120);
  };
  async function open(){
    await navigate(url,{file,beforeLoad:u=>{top=u;origin=new URL(u).origin}});
    await until("q('painting')?.width>657&&q('power').dataset.box");
  }
  async function shot(name){
    const {data}=await send('Page.captureScreenshot',{format:'png'});
    await writeFile(output('captures/'+version+'-'+name+'.png'),Buffer.from(data,'base64'));
  }
  const box=id=>until(`(()=>{
    const el=q('${id}'),b=el.getBoundingClientRect();
    const x=b.x+b.width/2,y=b.y+b.height/2;
    if(b.width>=43.98&&b.height>=43.98&&b.x>=-.1&&b.y>=-.1&&b.right<=innerWidth+.1&&b.bottom<=innerHeight+.1&&el.contains(document.elementFromPoint(x,y)))return {x,y,w:b.width,h:b.height};
  })()`);
  const point=(type,x,y)=>send('Input.dispatchMouseEvent',{type,x,y,button:'left',buttons:type==='mouseReleased'?0:1,clickCount:1});
  const tap=async id=>{const {x,y}=await box(id);await point('mousePressed',x,y);await point('mouseReleased',x,y)};
  const key=async code=>{
    for(const type of ['keyDown','keyUp'])await send('Input.dispatchKeyEvent',{type,key:code,code:/^\d$/.test(code)?'Digit'+code:code,windowsVirtualKeyCode:code.charCodeAt(0)});
  };
  const reading=value=>until("q('cards').dataset.reading==='"+value+"'");
  async function inspect(placeName){
    const {x,y}=await box('cards');
    const starts=await read('p.starts.length');
    await point('mousePressed',x,y);await reading(true);
    await wait(610);await shot('hold-'+placeName);
    const h=await read("q('stage').clientHeight");
    await point('mouseMoved',x+12,y-h*.37);await wait(650);await shot('close-'+placeName);
    await point('mouseReleased',x+12,y-h*.37);await reading(false);await wait(620);
    assert.equal(await read("q('stage').ariaLabel"),placeName,'a held card navigated on release');
    assert.equal(await read('p.starts.length'),starts,'lifting paper changed the recording');
  }
  const mute=()=>until("p.contexts[0].state==='suspended'");
  const place=name=>until("q('stage').ariaLabel==='"+name+"'");
  const set=async(id,v)=>read(`(q('${id}').value='${v}',q('${id}').dispatchEvent(new Event('input')))`);
  const drag=async(id,dx,dy=0)=>{
    const {x,y}=await box(id);await point('mousePressed',x,y);
    for(let j=1;j<=5;j++)await point('mouseMoved',x+dx*j/5,y+dy*j/5);
    await point('mouseReleased',x,y);
  };
  const touch=async(id,end)=>{
    const {x,y}=await box(id);
    const dispatch=(type,xx=x,yy=y)=>send('Input.dispatchTouchEvent',{type,touchPoints:['touchEnd','touchCancel'].includes(type)?[]:[{x:xx,y:yy,id:1}]});
    await dispatch('touchStart');
    for(let i=0;i<6;i++)await dispatch('touchMove',x-9.8*i,y+3*i);
    await dispatch(end);
  };

  async function currentVisible(){
    await until(`(()=>{
      const list=q('places'),current=list.querySelector('[aria-pressed="true"]');
      if(!current)return false;
      const a=list.getBoundingClientRect(),b=current.getBoundingClientRect();
      return b.width>=43.98&&b.left>=a.left-1&&b.right<=a.right+1;
    })()`);
  }
  const route=['归航','听潮','夏渡','青岚','枫庭','青溪','雪舍','静室','雨巷'];
  async function circuit(n){
    const back=async()=>{
      const {x,y}=await box('reply');
      await point('mousePressed',x,y);await until("q('reply').dataset.reading==='true'");await wait(630);
      await shot('leaving-'+route[n]);
      await point('mouseReleased',x,y);
      await until("q('reply').dataset.reading==='false'");await place(route[n]);
    };
    await tap('power');await until('p.peak()>.0001 && p.starts.length===1');
    if(!compact){await tap('tuning');await tap('pin');await tap('tuning')}
    for(let j=0;j<9;j++){
      const here=n,to=(n+1)%9;
      await place(route[here]);await currentVisible();
      await until("q('cards').ariaLabel==='翻到"+route[to]+"'");
      assert.equal(await read("q('places').children["+n+"].ariaPressed"),'true');
      await wait(860);await shot('visit-'+route[n]);
      if(j===2||n===8)await back();
      if(n===0)await tap('lamp');
      if(n===1)await drag('glass',-68,15);
      if(n===2){
        if(await read("q('curtain').ariaPressed!=='true'"))await tap('curtain');
        await wait(740);await tap('ticket');await wait(810);await tap('board');
      }
      if(n===3){await drag('sign',-46,-18);await tap('puddle');await tap('sign')}
      if(n===4){await tap('tea');await wait(2320);await shot('drift')}
      if(n===5){
        const {x,y}=await box('stream');await point('mousePressed',x,y);await wait(430);await shot('scatter');
        await wait(3880);await shot('shoal');await point('mouseReleased',x,y);
      }
      if(n===6){
        await drag('flame',0,-66);assert(+await read("q('flame').ariaValueNow")>50);
        await wait(1030);await shot('warm');await tap('flame');
        assert(+await read("q('flame').ariaValueNow")<34);
      }
      if(n===7){
        const {x,y,w,h}=await box('sand');
        await point('mousePressed',x-w*.32,y);
        for(let i=0;i<=30;i++)await point('mouseMoved',x+w*(i/55-.32),y+h*(.18*Math.sin(i*.247)-.042));
        await point('mouseReleased',x+w*.22,y);await wait(310);await shot('script');
      }
      if(n===8){
        await drag('blind',0,-74);
        assert(+await read("q('blind').ariaValueNow")>=90);
        await wait(650);await shot('across');await tap('tassel');await tap('blind');
      }
      if(n!==2)await tap('cards');
      n=to;await place(route[n]);
      await until("q('reply').ariaLabel==='回到"+route[here]+"'");
      await box('reply');await box('cards');await box('power');check();
    }
    await wait(820);
    assert.equal(await read('p.starts.length'),1,'tuning followed a picture while pinned');
    await tap('reply');await place(route[(n+8)%9]);
    await key('5');await place('枫庭');await key('7');await place('雪舍');await tap('reply');await place('枫庭');
    await tap('play');await mute();assert(!await read('p.peak()>.0001'));
    console.log(version,'nine places, leaving prints, desk objects, salt water, sand, fire and fixed tune OK');
  }
  async function follow(){
    const titles=['归灯','雾汐','晴渡','未至','一盏','石上','余烬','留白','夜行'];
    const seconds=[93,93,99,86,83,88,90,84,93];
    await open();await tap('power');
    for(const [i,label] of route.entries()){
      if(i)await key(String(i+1));
      await place(label);
      assert.equal(await read("q('song').textContent"),titles[i]);
      if(i===7){
        await wait(720);
        assert.equal(await read('p.starts.length'),7,'empty sand should stay quiet');
        await tap('sand');
      }
      await until('p.starts.length==='+ (i+1)+'&&p.peak()>.0001');
      assert.deepEqual(await read('p.starts.at(-1)'),[seconds[i],3,true],titles[i]);
    }
    await key('8');await place('静室');await until('p.starts.length===10');
    await tap('stone');await wait(250);await tap('sand');await until('p.starts.length===11');
    await tap('play');await mute();
    assert.equal(await read('p.contexts.length'),1);
    console.log(version,'all nine recordings follow, including a drawing left behind, erased and begun again OK');
  }
  await size(compact?728:1280,compact?600:838);
  if(compact||version==='journey'){
    await open();
    assert.equal(await read('p.contexts.length'),0);
    if(compact){
      assert.equal(await read("q('song').textContent"),'未至');
      for(const width of [320,360,390,540,728]){
        await size(width,600);await wait(180);await currentVisible();
        await box('power');await box('cards');await shot('nav-'+width);
      }
    }
    await circuit(compact?3:0);
    if(!compact)await follow();
    assert.equal(new Set(loads).size,1,'offline copy requested a resource');
    check();return;
  }
  await open();check();
  assert.equal(await read('p.contexts.length'),0);
  assert(!loads.some(u=>u.endsWith('.opus')));
  await shot('arrival');await inspect('归航');
  {
    const {x,y}=await box('cards');
    await point('mousePressed',x,y);await key('Escape');
    await point('mouseReleased',x,y);await wait(420);await reading(false);
    assert.equal(await read("q('stage').ariaLabel"),'归航','Escape before the long-press still travelled');
    await point('mousePressed',x,y);await reading(true);await key('ArrowDown');
    await point('mouseReleased',x,y);await reading(false);
    assert.equal(await read("q('stage').ariaLabel"),'归航','lowering the paper by keyboard still travelled');
  }
  assert.equal(await read('p.contexts.length'),0);
  if(!compact)await read("localStorage.setItem('calmscape.v1','preserve-test')");
  await tap('power');await until("p.peak()>.001 && p.starts.length===1");
  assert.deepEqual(await read('p.starts[0]'),[93,3,true]);
  const start=await read("+q('sash').ariaValueNow");
  await drag('sash',-85);
  const gap=await read("+q('sash').ariaValueNow");
  assert(gap<start&&gap>0,'sash bounced');
  await tap('lamp');await until("q('lamp').ariaPressed==='false'");
  await wait(590);await shot('extinguished');
  await tap('tuning');await tap('pin');await tap('tuning');
  await tap('cards');await place('听潮');
  await wait(960);await shot('fog');
  await drag('glass',-124,-48);await wait(190);await shot('wipe');
  await inspect('听潮');await tap('cards');await place('夏渡');await wait(850);
  await inspect('夏渡');
  await tap('chime');await tap('curtain');await until("q('curtain').ariaPressed==='true'");
  await wait(840);await shot('summer');
  await tap('ticket');await until("!q('put').hidden");await wait(1040);await shot('station');
  await tap('put');await until("q('put').hidden");await wait(780);
  assert.equal(await read('p.starts.length'),1,'pinned track restarted');
  await tap('tuning');await tap('pin');await until('p.starts.length===2');
  assert.equal(await read('p.starts[1][0]'),99);
  await shot('levels');await tap('tuning');
  await tap('play');await mute();await tap('cards');await place('青岚');await key('1');await place('归航');
  assert(!await read('p.peak()>.0001'));
  assert.equal(await read('p.starts.length'),2);
  assert.equal(await read("+q('sash').ariaValueNow"),gap);
  await tap('play');await until('p.peak()>.001 && p.starts.length===3');
  await tap('play');await mute();
  assert.equal(await read('p.contexts.length'),1);
  await drag('power',0,40);assert(+await read("q('music').value")<58,'volume knob');
  assert.equal(await read("q('play').ariaPressed"),'false');
  await drag('power',65,1);await until("q('song').textContent==='晴渡'&&q('pin').ariaPressed==='true'");
  assert.equal(await read('p.starts.length'),3,'a drag must not power up');
  console.log(version,'first play, gestures, pinned music, follow, silence, resume, radio OK');
  await open();
  assert.equal(await read("q('lamp').ariaPressed"),'false');
  if(!file){
    await circuit(0);await open();
    assert.equal(await read("q('lamp').ariaPressed"),'true','the return visit relit the lamp');
    assert(await read("q('reply').hidden"),'a new reader inherited a photo');
  }
  assert.equal(await read("+q('sash').ariaValueNow"),gap);
  assert.equal(await read("localStorage.getItem('calmscape.v1')"),'preserve-test');
  await set('music',0);await tap('power');await until('p.peak()>.001');
  await key('3');await place('夏渡');
  assert.equal(await read('p.starts.length'),0);
  await read("p.broken=true");await set('music',87);
  await until("!q('error').hidden&&p.peak()>.001");await tap('error');
  await until("q('error').hidden&&p.starts.length===1");
  await read("p.slow=950");
  await key('2');await key('1');await key('3');await wait(1520);
  assert.equal(await read("q('song').textContent"),'晴渡');assert.equal(await read("p.starts.at(-1)[0]"),99);
  await tap('play');await mute();
  await size(390,844,true);await send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:2});
  await key('1');await place('归航');await wait(980);
  await touch('sash','touchEnd');await tap('lamp');await shot('portrait');
  {
    const {x,y}=await box('cards');
    const dispatch=(type,h=y)=>send('Input.dispatchTouchEvent',{type,
      touchPoints:type==='touchCancel'||type==='touchEnd'?[]:[{x,y:h,id:1}]});
    await dispatch('touchStart');await dispatch('touchCancel');await wait(440);await reading(false);
    await dispatch('touchStart');await dispatch('touchMove',y-280);await reading(true);
    await wait(750);await shot('touch-close');await dispatch('touchCancel');await reading(false);
    assert.equal(await read("q('stage').ariaLabel"),'归航');
    await dispatch('touchStart');await reading(true);await dispatch('touchEnd');await reading(false);
    assert.equal(await read("q('stage').ariaLabel"),'归航');
    await dispatch('touchStart');await dispatch('touchEnd');await place('听潮');
  }
  await key('2');await place('听潮');await wait(820);
  await touch('glass','touchEnd');await shot('portrait-glass');
  await key('3');await place('夏渡');await wait(940);
  await touch('chime','touchCancel');await touch('curtain','touchEnd');await tap('curtain');
  await wait(710);await shot('portrait-summer');
  await tap('ticket');await wait(800);await shot('portrait-station');await box('board');
  await key('Escape');await until("q('put').hidden");await wait(820);
  await tap('ticket');await wait(810);await tap('board');await place('青岚');
  await wait(656);await shot('portrait-crossing');await wait(615);await currentVisible();
  await tap('reply');await place('夏渡');await wait(760);
  for(const id of ['sign','tea','stream','flame','sand','blind']){
    await tap('cards');await wait(810);await currentVisible();await touch(id,'touchEnd');await box('power');await box('cards');await box('reply');
    if(id==='sand')await box('stone');
    await shot('portrait-'+id);
  }
  await key('3');await wait(280);
  await size(844,390,true);await wait(400);await box('chime');await box('curtain');await shot('wide');
  await send('Emulation.setTouchEmulationEnabled',{enabled:false});
  await size(360,685);await wait(480);await tap('tuning');await box('pin');await shot('small-mixer');
  await tap('tuning');
  await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
  await key('2');await wait(470);const mark=await read('p.draw');await wait(550);
  assert.equal(await read('p.draw'),mark,'reduced motion still scheduled');
  await drag('glass',-54,-4);await until('p.draw>'+mark);
  await read("q('cards').focus()");await key('ArrowUp');await reading(true);
  await key('ArrowUp');await wait(260);await shot('key-close');
  const still=await read('p.draw');await wait(340);
  assert.equal(await read('p.draw'),still,'holding a print keeps scheduling reduced-motion frames');
  await key('Escape');await reading(false);await place('听潮');
  await key('ArrowUp');await reading(true);await key('ArrowDown');await reading(false);
  await key('1');await wait(160);await read("q('sash').focus()");await key('End');
  assert.equal(await read("+q('sash').ariaValueNow"),100);
  await key('Home');assert.equal(await read("+q('sash').ariaValueNow"),0);
  for(const [scene,id] of [[4,'sign'],[5,'tea'],[6,'stream'],[7,'flame'],[8,'sand'],[9,'blind']]){
    await key(String(scene));await wait(120);
    await tap(id);await wait(210);
    const still=await read('p.draw');await wait(200);
    assert.equal(await read('p.draw'),still,'movement under reduced motion '+id);
    await box('reply');await box('cards');
  }
  await read("window.name='deny'");await open();
  await until('p.denied');await tap('lamp');await key('2');await place('听潮');
  await key('1');await place('归航');assert.equal(await read("q('lamp').ariaPressed"),'false');
  if(file)assert.equal(new Set(loads).size,1,'offline requested another resource');
  console.log(version,'retry, delayed decode, storage, touch, rotation, keyboard, reduced motion OK');
  check();
}

for(const version of (process.argv.length>2?process.argv.slice(2):['web','offline','journey','inline'])){
  await withChrome(c=>exercise(c,version));
}

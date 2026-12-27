// CDP observations for ui-shot. Keep the page's own input handlers and audio graph in charge.
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {setTimeout as delay} from 'node:timers/promises';

function observePlayback(){
  const probe=window.__ui={starts:[],contexts:[],frames:0};
  window.AudioContext=new Proxy(AudioContext,{construct(C,args){
    const ctx=new C(...args);
    probe.contexts.push(ctx);
    return ctx;
  }});
  const start=AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start=function(...args){
    const result=start.apply(this,args);
    // Recordings last over a minute. Short buffers also play as part of the room.
    if(this.buffer?.duration>60)probe.starts.push(Math.round(this.buffer.duration));
    return result;
  };
  const connect=AnalyserNode.prototype.connect;
  AnalyserNode.prototype.connect=function(...args){
    const result=connect.apply(this,args);
    if(args[0]===this.context.destination)probe.output=this;
    return result;
  };
  probe.audible=()=>{
    if(!probe.output)return false;
    const samples=new Float32Array(probe.output.fftSize);
    probe.output.getFloatTimeDomainData(samples);
    return samples.some(v=>Math.abs(v)>.0001);
  };
  const frame=window.requestAnimationFrame;
  window.requestAnimationFrame=fn=>frame(t=>{probe.frames++;fn(t)});
}

export async function uiDriver({send,events,navigate,evaluate},out){
  const problems=[],requests=new Set();
  let page,base;
  const local=url=>url===page||base&&url.startsWith(base);
  const on=(event,fn)=>events.addEventListener(event,e=>fn(e.detail));
  on('Runtime.exceptionThrown',({exceptionDetails:e})=>problems.push(e.exception?.description??e.text));
  on('Runtime.consoleAPICalled',({type,args})=>{
    if(['warning','error'].includes(type))problems.push(type+': '+args.map(a=>a.value??a.description).join(' '));
  });
  on('Log.entryAdded',({entry:e})=>{
    if(['warning','error'].includes(e.level))problems.push(e.level+': '+e.text+' '+(e.url??'').slice(0,160));
  });
  on('Network.webSocketCreated',({url})=>problems.push('Unexpected WebSocket: '+url));
  on('Network.requestWillBeSent',({request:{url}})=>{
    if(/^(data|blob):/.test(url))return;
    if(!local(url))problems.push('Unexpected request: '+url);
    requests.add(url);
  });
  // Stop unrelated files and network requests before the browser reads them.
  on('Fetch.requestPaused',({requestId,request:{url}})=>{
    const action=local(url)?send('Fetch.continueRequest',{requestId})
      :send('Fetch.failRequest',{requestId,errorReason:'BlockedByClient'});
    action.catch(e=>problems.push(e.message));
  });
  await send('Log.enable');
  await send('Network.enable');
  await send('Fetch.enable',{patterns:['http://*','https://*','file://*'].map(urlPattern=>({urlPattern}))});
  await send('Page.addScriptToEvaluateOnNewDocument',{source:'('+observePlayback+')()'});

  const read=expr=>evaluate(`((q,p)=>(${expr}))(id=>document.getElementById(id),window.__ui)`,{userGesture:false});
  const clean=()=>assert.deepEqual(problems,[]);
  async function until(expr){
    const limit=Date.now()+12000;
    do{
      clean();
      const result=await read(expr);
      if(result)return result;
      await delay(40);
    }while(Date.now()<limit);
    const state=await read(`({room:{...q('room')?.dataset},error:q('error')?.textContent,
      focus:document.activeElement?.id,audio:p?.contexts[0]?.state,starts:p?.starts})`);
    throw Error('Timed out waiting for '+expr+' '+JSON.stringify(state));
  }
  async function open(path,file=false){
    clean();
    if(file)await send('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0});
    requests.clear();
    await navigate(path,{file,beforeLoad(url){
      page=url;
      base=file?null:new URL('.',page).href;
    }});
    await until(`location.href===${JSON.stringify(page)} && document.readyState==='complete' && q('room')?.dataset.format`);
    assert(requests.has(page),'Missing document request: '+page);
  }
  const assets=kind=>[...requests].filter(url=>url.startsWith(base+'assets/'+kind+'/'))
    .map(url=>new URL(url).pathname.split('/').at(-1)).sort();
  const frames=()=>read('new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true))))');
  let width,height;
  async function size(w,h,mobile=false){
    width=w;height=h;
    await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile});
    await until(`innerWidth===${w}&&innerHeight===${h}`);
    await frames();
  }
  async function shot(name){
    const {data}=await send('Page.captureScreenshot',{format:'png'});
    const png=Buffer.from(data,'base64'),path=join(out,name+'.png');
    await writeFile(path,png);
    console.log(path);
    assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[width,height],name+' screenshot size');
  }
  async function key(key){
    const code=key===' '?'Space':/^\d$/.test(key)?'Digit'+key:key;
    const windowsVirtualKeyCode=({Enter:13,Escape:27,ArrowRight:39})[key]??key.charCodeAt(0);
    const args={key,code,windowsVirtualKeyCode};
    await send('Input.dispatchKeyEvent',{...args,type:'keyDown',text:key==='Enter'?'\r':''});
    await send('Input.dispatchKeyEvent',{...args,type:'keyUp'});
  }
  const hit=id=>until(`(()=>{
    const el=q('${id}'),b=el?.getBoundingClientRect();
    if(!b||b.width<43.9||b.height<43.9||b.left<-.1||b.top<-.1||b.right>innerWidth+.1||b.bottom>innerHeight+.1)return;
    const x=b.x+b.width/2,y=b.y+b.height/2;
    if(el.contains(document.elementFromPoint(x,y)))return {x,y,w:b.width,h:b.height};
  })()`);
  const mouse=(type,x,y)=>send('Input.dispatchMouseEvent',{type,x,y,button:'left',buttons:type==='mouseReleased'?0:1,clickCount:1});
  async function click(id){
    const {x,y}=await hit(id);
    await mouse('mousePressed',x,y);
    await mouse('mouseReleased',x,y);
  }
  return {read,until,open,assets,clean,frames,size,shot,key,hit,mouse,click};
}

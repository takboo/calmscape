import {withChrome} from '../../../tools/chrome.mjs';
import {writeFileSync} from 'node:fs';
import {output} from '../../letters/checks/output.mjs';
import {setTimeout as wait} from 'node:timers/promises';
import assert from 'node:assert/strict';
await withChrome(async({events,send,evaluate,navigate})=>{
  const errors=[];
  events.addEventListener('Runtime.exceptionThrown',({detail:p})=>errors.push(p.exceptionDetails.exception?.description));
  await send('Emulation.setDeviceMetricsOverride',{width:916,height:624,mobile:false,deviceScaleFactor:1});
  await send('Network.enable');await send('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0});
  // Repeated pixel probes can change Chromium's rasterizer after the first two
  // readbacks. Ask for the readback path up front, just for the measured face.
  await send('Page.addScriptToEvaluateOnNewDocument',{source:`
    const obtain=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(kind,attrs) {
      return obtain.call(this,kind,this.id==='face'&&kind==='2d'?{...attrs,willReadFrequently:true}:attrs);
    };
  `});
  await navigate('renders/correspondence/duet/半句.html',{file:true});
  const read=expr=>evaluate('((q)=>('+expr+'))(id=>document.getElementById(id))',{userGesture:false});
  const snap=async title=>writeFileSync(output('duet/trace-'+title+'.png'),Buffer.from((await send('Page.captureScreenshot',{format:'png'})).data,'base64'));
  const key=async key=>{
    for(const type of ['keyDown','keyUp'])await send('Input.dispatchKeyEvent',{type,key,code:'Digit'+key,windowsVirtualKeyCode:key.charCodeAt(0)});
    await wait(940);
  };
  const point=(type,x,y)=>send('Input.dispatchMouseEvent',{type,button:'left',buttons:type==='mouseReleased'?0:1,x,y,clickCount:1});
  const box=id=>read("(()=>{const b=q('"+id+"').getBoundingClientRect();return [b.x,b.y,b.width,b.height]})()");
  const tap=async id=>{const [x,y,w,h]=await box(id);await point('mousePressed',x+w/2,y+h/2);await point('mouseReleased',x+w/2,y+h/2);await wait(580)};
  const etching=async()=>{
    assert(await read("!q('mixer').hidden"));
    return read("(()=>{const g=q('face').getContext('2d');const a=g.getImageData(978,282,310,105).data;return Array.from(a.filter((_,i)=>i%4===1))})()");
  };
  await key('8');await tap('tuning');const before=await etching();await tap('lower');
  const [x,y,w,h]=await box('sand');
  async function line(pts){
    for(const [i,[u,v]] of pts.entries())await point(!i?'mousePressed':i===pts.length-1?'mouseReleased':'mouseMoved',x+w*u,y+h*v);
  }
  await line(Array.from({length:48},(_,i)=>[.145+i*.014,.61+.064*Math.sin(i*.45)]));
  await line(Array.from({length:49},(_,i)=>[.36+.065*Math.cos(i*Math.PI/23),.332+.156*Math.sin(i*Math.PI/23)]));
  await wait(200);await snap('sand');await tap('tuning');await snap('glass');
  const after=await etching();
  const difference=(a,b)=>a.reduce((sum,x,i)=>sum+Math.abs(b[i]-x),0)/a.length;
  const nchange=(a,b)=>a.reduce((sum,x,i)=>sum+Number(Math.abs(b[i]-x)>25),0);
  console.log('drawing',difference(after,before),nchange(after,before));
  assert(nchange(after,before)>800);
  await key('9');await key('8');await snap('revisit');const next=await etching();
  console.log('revisit',difference(next,after),nchange(next,after));
  console.log('different paths',difference(next,before),nchange(next,before));
  await tap('lower');await tap('stone');await tap('tuning');await snap('erased');const erased=await etching();
  console.log('erased',difference(before,erased),nchange(before,erased));
  assert.deepEqual(errors,[]);
  assert(difference(next,after)<1&&nchange(next,after)<80);
  assert(difference(before,erased)<1&&nchange(before,erased)<80);
  assert.deepEqual(next,after);
  assert.deepEqual(erased,before);
});

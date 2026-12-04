// Reviewer tool: screenshot the UI in a few states and report console errors.
// Usage: node tools/ui-shot.mjs [outDir]
import {writeFile,mkdir} from 'node:fs/promises';
import {setTimeout as delay} from 'node:timers/promises';
import {withChrome} from './chrome.mjs';
const out=process.argv[2]??'renders/ui';
await mkdir(out,{recursive:true});
await withChrome(async({send,events,navigate,evaluate})=>{
  const problems=[];
  events.addEventListener('Runtime.exceptionThrown',e=>problems.push('exception: '+(e.detail.exceptionDetails.exception?.description??e.detail.exceptionDetails.text)));
  events.addEventListener('Runtime.consoleAPICalled',e=>{if(['error','warning'].includes(e.detail.type))problems.push(e.detail.type+': '+e.detail.args.map(a=>a.value??a.description).join(' '));});
  events.addEventListener('Log.entryAdded',e=>{if(['error','warning'].includes(e.detail.entry.level))problems.push('log '+e.detail.entry.level+': '+e.detail.entry.text+' '+(e.detail.entry.url??''));});
  await send('Log.enable');
  const shot=async(name,w,h,mobile=false)=>{
    const {data}=await send('Page.captureScreenshot',{format:'png'});
    await writeFile(`${out}/${name}.png`,Buffer.from(data,'base64'));console.log(`${out}/${name}.png`);
  };
  const size=(w,h,mobile=false)=>send('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:1,mobile});
  const hover=async sel=>{
    const box=await evaluate(`(()=>{const r=document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})()`);
    await send('Input.dispatchMouseEvent',{type:'mouseMoved',x:box[0],y:box[1]});
  };
  await size(1440,900);
  await navigate('index.html');await delay(1200);
  await shot('desktop');
  await hover('[data-chip="layer:rain"]');await delay(700);await shot('desktop-pop-rain');
  await hover('[data-chip="music"]');await delay(700);await shot('desktop-pop-music');
  await send('Input.dispatchMouseEvent',{type:'mouseMoved',x:700,y:300});await delay(600);
  await evaluate(`document.querySelector('[data-act="tune"]').click()`);await delay(700);await shot('desktop-drawer');
  await evaluate(`document.getElementById('drawer-close').click()`);await delay(500);
  await evaluate(`document.querySelector('[data-scene]')?.click();document.getElementById('next-scene').click()`);await delay(2800);await shot('desktop-fire');
  await evaluate(`document.getElementById('lang-btn').click()`);
  await evaluate(`document.getElementById('play').click()`);await delay(3500);await shot('desktop-playing');
  await delay(6000);await shot('desktop-idle');
  await evaluate(`document.getElementById('play').click()`);await delay(1800);await delay(300);await shot('desktop-en');
  await evaluate(`document.getElementById('lang-btn').click()`);
  await evaluate(`document.getElementById('play').click()`);await delay(3500);await shot('desktop-playing');
  await delay(6000);await shot('desktop-idle');
  await evaluate(`document.getElementById('play').click()`);await delay(1800);
  await size(390,844,true);await delay(800);await shot('mobile');
  if (problems.length) {
    console.log(problems.join('\n'));
    process.exitCode = 1;
  } else {
    console.log('console: clean');
  }
});

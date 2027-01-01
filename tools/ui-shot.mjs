// Usage: node tools/ui-shot.mjs [outDir] [site/index.html or site/] [journey.html] [classic.html]
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {setTimeout as delay} from 'node:timers/promises';
import {withChrome} from './chrome.mjs';
import {uiDriver} from './ui-driver.mjs';
import {walk} from '../studies/duet/checks/pure.mjs';
import {roundTrip} from './ui-passage.mjs';

const [out='renders/ui',home='',journey,standalone]=process.argv.slice(2);
assert(!home || home.endsWith('/') || /(^|\/)index\.html$/.test(home),'Expected a site directory ending in / or its index.html');
const site=home.replace(/index\.html$/,'')+'classic.html';
const scenes=['home','tide','summer','maple','stream','snow','still','alley'];
const station=[1,0,2,3,4,5,6,7];
await mkdir(out,{recursive:true});
await withChrome(browser=>roundTrip(browser,out,site));
await withChrome(browser=>walk(browser,'web',home,out));
if(journey)await withChrome(browser=>walk(browser,'full',journey,out));

await withChrome(async browser=>{
  const {send}=browser;
  const {open,read,until,assets,clean,size,frames,shot,key,hit,mouse,click}=await uiDriver(browser,out);
  async function scene(i,song=station[i]){
    const id=scenes[i];
    await until(`(()=>{
      const room=q('room'),format=innerWidth>innerHeight?'Wide':'Tall';
      const img=q('scene').querySelector('img.active');
      return room.dataset.scene==='${id}' && room.dataset.format===format &&
        img?.id==='${id}'+format && img.complete && img.naturalWidth && getComputedStyle(img).opacity==='1' &&
        !room.getAnimations({subtree:true}).some(a=>a.id==='crossfade') &&
        q('card${i}').ariaPressed==='true' && q('song${song}').ariaPressed==='true';
    })()`);
    await read("q('scene').querySelector('img.active').decode()");
    assert(await read(`(()=>{
      const room=q('room'),r=room.getBoundingClientRect(),b=q('scene').getBoundingClientRect();
      const img=q('scene').querySelector('img.active'),a=img.getBoundingClientRect();
      return room.hasAttribute('data-atlas') && q('error').hidden &&
        r.width===innerWidth && r.height===innerHeight &&
        Math.max(b.left-r.left,b.top-r.top,r.right-b.right,r.bottom-b.bottom)<.1 &&
        Math.abs(a.width*img.naturalHeight/(a.height*img.naturalWidth)-1)<.01;
    })()`),id+' must cover the viewport without distortion');
    await Promise.all(['power','place','more',['sash','glass','chime'][i]??'object'].map(hit));
  }
  async function visit(i,song){
    await key(String(i+1));
    await scene(i,song);
  }
  const playing=n=>until(`q('room').dataset.phase==='playing' && p.contexts.length===1 &&
    p.contexts[0].state==='running' && p.starts.length===${n} && p.audible() && q('error').hidden`);
  async function play(){
    await click('power');
    await playing(1);
  }
  async function pause(){
    await read("q('power').focus()");
    await key(' ');
    await until("q('room').dataset.phase==='paused' && p.contexts[0].state==='suspended'");
  }
  async function album(i){
    await click('place');
    await until(`q('album').open && document.activeElement===q('card${i}') &&
      q('album').getAnimations({subtree:true}).length===0 &&
      [...q('album').querySelectorAll('.postcards img')].filter(img=>img.complete&&img.naturalWidth).length===8`);
    await Promise.all(scenes.map((_,j)=>hit('card'+j)));
  }
  async function dismiss(id){
    await key('Escape');
    await until(`!q('${id}').open`);
  }
  async function retryArt(){
    await size(1440,900);
    await open(site);
    await scene(0);
    // Reject only the chosen decode. Keep all network and console checks active.
    await read(`(()=>{
      p.decode=HTMLImageElement.prototype.decode;
      p.misses=0;
      HTMLImageElement.prototype.decode=function(){
        if(this.id!==p.fail)return p.decode.call(this);
        p.misses++;
        return Promise.reject(new Error(this.id));
      };
    })()`);
    const fail=id=>read(`p.fail=${JSON.stringify(id)}`);
    const failed=()=>until("!q('error').hidden && !q('retryScene').hidden");
    // The next explicit lamp choice must replace this failed visit.
    await fail('mapleWide');
    await key('4');
    await failed();
    for(const [format,button] of [['Wide','retryScene'],['Tall','lamp']]){
      if(format==='Tall'){
        await size(390,844,true);
        await scene(0);
      }
      await fail('dark'+format);
      await click('lamp');
      await failed();
      assert.equal(await read("q('lamp').ariaPressed"),'true');
      await fail(null);
      await click(button);
      await until(`q('lamp').ariaPressed==='false' && q('scene').querySelector('.active').id==='dark${format}' && q('error').hidden`);
      await click('lamp');
      await scene(0);
    }
    await size(1440,900);
    await visit(3);
    await fail('mapleTall');
    await size(390,844,true);
    await failed();
    const misses=await read('p.misses');
    await size(390,800,true);
    await click('more');
    await dismiss('drawer');
    assert.equal(await read('p.misses'),misses,'same format retried a failed painting');
    await click('retryScene');
    await failed();
    assert.equal(await read('p.misses'),misses+1,'rotation retry missed the failed painting');
    await fail(null);
    await size(1440,900);
    await scene(3);
    await size(390,844,true);
    await scene(3);
    await fail('alleyTall');
    await key('8');
    await failed();
    await fail(null);
    await size(1440,900);
    await click('retryScene');
    await scene(7);
    await read('HTMLImageElement.prototype.decode=p.decode');
    await visit(0);
  }
  const canvas=()=>read("q('weather').toDataURL()");
  const motion=value=>send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value}]});
  async function drawer(scheme){
    await click('more');
    const [last,close]=await Promise.all([hit('song3'),hit('close')]);
    assert(last.x+last.w/2<=close.x-close.w/2,'一盏 overlaps the close button');
    assert.equal(await read("getComputedStyle(q('drawer')).colorScheme"),scheme);
  }
  async function objects(){
    for(const i of [5,7]){
      await visit(i);
      await read("q('object').focus()");
      await key('Home');
      const state=()=>read("[q('object').role,q('object').ariaValueNow,q('object').ariaValueText]");
      const low=await state();
      await key('End');
      const high=await state();
      assert(low[0]==='slider' && low[1]==='0' && high[1]==='100' && low[2] && high[2] && low[2]!==high[2],scenes[i]);
    }
    await album(7);
    assert(await read(`q('card5').querySelector('canvas')===p.hearth && p.hearth.toDataURL()!==p.fire &&
      q('card5').querySelectorAll('canvas').length===1`),'snow postcard must reprint at the new heat');
    await dismiss('album');
    await visit(4);
    assert(await read("!q('object').ariaValueNow && q('object').role!=='slider'"),'stream inherited slider state');
    await motion('no-preference');
    const {x,y}=await hit('object');
    await mouse('mousePressed',x,y);
    await delay(4400);
    const fish=await canvas();
    await delay(300);
    assert(await canvas()!==fish,'fish froze while held');
    await mouse('mouseReleased',x,y);
    await motion('reduce');
  }
  async function mutedRadio(){
    const volume=n=>read(`(q('gain').value=${n},q('gain').dispatchEvent(new Event('input')))`);
    await volume(0);
    await click('power');
    await playing(0);
    await visit(4);
    assert.deepEqual(assets('score'),[],'muted room requested music');
    // A decoder can still fail after the listener turns the dial back to zero.
    await read(`(()=>{
      const ctx=p.contexts[0],decode=ctx.decodeAudioData;
      ctx.decodeAudioData=()=>{
        ctx.decodeAudioData=decode;
        return new Promise((_,reject)=>{p.failSong=()=>reject(new Error('late decode'))});
      };
    })()`);
    await volume(60);
    await until('!!p.failSong');
    await volume(0);
    await read('p.failSong()');
    await frames();
    assert(await read("q('retryMusic').hidden && !p.starts.length"),'late failure shown while muted');
    await volume(60);
    await playing(1);
    assert.deepEqual(assets('score'),['4.opus']);
    await volume(0);
    await volume(60);
    // This browser has a disposable profile. Exercise an existing, unreadable file.
    await read(`new Promise((resolve,reject)=>{
      const open=indexedDB.open('calmscape-library',1);
      open.onupgradeneeded=()=>open.result.createObjectStore('files');
      open.onerror=()=>reject(open.error);
      open.onsuccess=()=>{
        const db=open.result,tx=db.transaction('files','readwrite');
        tx.objectStore('files').add(new File(['bad'],'broken.wav',{type:'audio/wav'}),'bad');
        tx.oncomplete=()=>resolve(true);
        tx.onabort=()=>reject(tx.error);
        db.close();
      };
    })`);
    await size(320,400,true);
    await drawer('light');
    await read("q('sources').open=true");
    await until("!q('library').disabled && q('library').options.length>1");
    await read("(q('library').value='bad',q('library').dispatchEvent(new Event('change')))");
    await click('retryMusic');
    await hit('retryMusic');
    assert(await read("q('drawer').open && q('drawer').contains(q('retryMusic')) && p.starts.length===1"));
    await dismiss('drawer');
    // Even on the short snow postcard, a failed recording must leave the radio within reach.
    await key('6');
    await until("q('room').dataset.scene==='snow' && q('room').contains(q('retryMusic')) && !q('retryMusic').hidden");
    await Promise.all(['power','place','more','retryMusic'].map(hit));
    await key('5');
    await until("q('room').dataset.scene==='stream' && !q('retryMusic').hidden");
    await click('more');
    await read("q('follow').scrollIntoView({block:'center'})");
    await click('follow');
    await playing(1);
    await dismiss('drawer');
    await pause();
    await visit(0);
  }
  try{
    await motion('no-preference');
    await size(1440,900);
    await open(site);
    await scene(0);
    await shot('desktop');
    assert.deepEqual(assets('cards'),[],'postcards requested before opening the album');
    await album(0);
    await read("(p.hearth=q('card5').querySelector('canvas'),p.fire=p.hearth.toDataURL(),true)");
    await shot('desktop-album');
    assert.deepEqual(assets('cards'),scenes.map(id=>id+'.webp').sort());
    assert(await read("[...q('album').querySelectorAll('.postcards img')].every(img=>img.naturalWidth<q('homeWide').naturalWidth)"),
      'cards use full-size art');
    const art=assets('art');
    assert(art.includes('homeWide.webp')&&art.every(f=>['homeWide.webp','darkWide.webp','boat.webp'].includes(f)),
      'Only the home view should load through the first album visit: '+art);
    await dismiss('album');

    // Release with a stale coordinate. Neither the reported gap nor the handle may jump back.
    const {x,y}=await hit('sash'),gap=()=>read("+q('pane').ariaValueNow"),initial=await gap();
    await mouse('mousePressed',x,y);
    await mouse('mouseMoved',x-95,y);
    const held=await until(`+q('pane').ariaValueNow<${initial} && +q('pane').ariaValueNow`);
    const handle=await hit('sash');
    await mouse('mouseReleased',x,y);
    await frames();
    assert(held>0&&handle.x<x&&await gap()===held&&(await hit('sash')).x===handle.x,'sash rebounded');
    assert.deepEqual(assets('score'),[],'music requested before power');
    assert.equal(await read('p.contexts.length'),0);

    await play();
    assert.deepEqual(assets('score'),['1.opus']);
    await shot('desktop-playing');
    const active=await read('p.frames');
    await until(`q('room').hasAttribute('data-rest') && !q('more').getAnimations().length && p.frames>${active}`);
    await shot('desktop-idle');
    await album(0);
    await key('ArrowRight');
    await until("document.activeElement===q('card1')");
    await key('Enter');
    await scene(1);
    await playing(2);
    assert.deepEqual(assets('score'),['0.opus','1.opus']);
    await motion('reduce');
    await until("matchMedia('(prefers-reduced-motion: reduce)').matches");
    await frames();
    const [frozen,time]=await read('[p.frames,p.contexts[0].currentTime]');
    await until(`p.contexts[0].currentTime>${time+.3}`);
    assert.equal(await read('p.frames'),frozen,'ongoing animation with reduced motion');

    await drawer('light');
    await until("q('drawer').open");
    await Promise.all(scenes.map((_,i)=>hit('song'+i)));
    await shot('desktop-drawer');
    await click('song4');
    await until("!q('drawer').open && q('follow').ariaChecked==='false'");
    await playing(3);
    for(const i of [2,3,4,5,7,6])await visit(i,4);
    assert.deepEqual(await read('p.starts'),[93,93,88],'locked recording restarted or changed');
    assert.deepEqual(assets('score'),['0.opus','1.opus','4.opus']);
    await click('more');
    await click('follow');
    await until("q('follow').ariaChecked==='true' && q('pair').textContent.includes('只听环境声')");
    await dismiss('drawer');
    await scene(6);
    const blank=await canvas(),sand=await hit('object');
    assert(!assets('score').includes('6.opus'),'empty garden loaded music');
    await mouse('mousePressed',sand.x,sand.y);
    await mouse('mouseMoved',sand.x+sand.w*.26,sand.y+3);
    await mouse('mouseReleased',sand.x+sand.w*.26,sand.y+3);
    await playing(4);
    assert.equal(await read('p.starts.at(-1)'),84,'first stroke should play 留白');
    assert(assets('score').includes('6.opus'),'missing 留白 recording');
    const marked=await canvas();
    assert(marked!==blank,'stroke left no visible mark');
    await shot('desktop-sand');
    await pause();
    await visit(4);
    await objects();
    await visit(6);
    assert(await canvas()===marked,'sand lost on return');
    await read("q('object').focus()");
    await key('Enter');
    await until("q('pair').textContent.includes('只听环境声')");
    assert(await canvas()===blank,'sand still marked after clearing');

    await size(390,844,true);
    await scene(6);
    await album(6);
    await shot('mobile-album');
    const card=await hit('card0');
    await send('Emulation.setTouchEmulationEnabled',{enabled:true});
    await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:card.x,y:card.y}]});
    await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    await scene(0);
    await send('Emulation.setTouchEmulationEnabled',{enabled:false});
    await shot('mobile');
    await size(568,320,true);
    await scene(0);
    await drawer('dark');
    await until("q('drawer').open");
    await read("q('help').querySelector('summary').focus()");
    await key('Enter');
    await until("q('help').open");
    const wheel=await read(`(()=>{
      const d=q('drawer'),b=d.getBoundingClientRect();
      d.scrollTop=0;
      return {x:b.x+b.width/2,y:b.y+b.height/2,deltaX:0,deltaY:d.scrollHeight};
    })()`);
    await send('Input.dispatchMouseEvent',{type:'mouseWheel',...wheel});
    await until("q('drawer').scrollTop>0 && q('drawer').scrollTop+q('drawer').clientHeight>=q('drawer').scrollHeight-1");
    assert(await read("!scrollY && q('drawer').getBoundingClientRect().bottom<=innerHeight"),'drawer scrolled the page');
    await shot('short-drawer');
    await dismiss('drawer');
    assert(await read("q('room').dataset.phase==='paused' && p.contexts[0].state==='suspended' && p.starts.length===4"),
      'changing scenes resumed playback');

    await retryArt();
    await mutedRadio();
    if(standalone){
      await motion('no-preference');
      await size(1440,900);
      await scene(0);
      await open(standalone,true);
      assert(await read("!q('passage')"));
      await scene(0);
      await play();
      await visit(4);
      await playing(2);
      assert.deepEqual(await read('p.starts'),[93,88]);
      await shot('file-stream');
      await pause();
    }
    await frames();
    clean();
  }catch(error){
    await shot('failure').catch(()=>{});
    throw error;
  }
  console.log('console: clean');
});

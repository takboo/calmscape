import assert from 'node:assert/strict';
import {once} from 'node:events';
import {uiDriver} from './ui-driver.mjs';

// In a temporary profile, bring a renamed recording from the original library
// and leave a stamped letter on the other side of the same origin.
async function seedLibrary(){
  const track=await fetch('assets/score/1.opus');
  if(!track.ok)throw Error('Missing test recording');
  const file=new File([await track.blob()],'test.opus',{type:'audio/ogg'});
  const id=crypto.randomUUID();
  const saved=JSON.stringify({mix:{custom:[{id,name:'从前的一曲'}]},other:{keep:true}});
  localStorage.setItem('calmscape.v1',saved);
  await new Promise((resolve,reject)=>{
    const open=indexedDB.open('calmscape-library',1);
    open.onupgradeneeded=()=>open.result.createObjectStore('files');
    open.onerror=()=>reject(open.error);
    open.onsuccess=()=>{
      const db=open.result,tx=db.transaction('files','readwrite');
      tx.objectStore('files').add(file,id);
      tx.oncomplete=resolve;
      tx.onabort=()=>reject(tx.error);
      db.close();
    };
  });
  return saved;
}

export async function roundTrip(browser,out,classic){
  const {send,events}=browser;
  const {open,read,until,size,frames,shot,key,hit,click,clean}=await uiDriver(browser,out);
  const boat=async action=>{
    await hit('passage');
    const loaded=once(events,'Page.loadEventFired',{signal:AbortSignal.timeout(30000)});
    await action();
    await loaded;
    clean();
  };
  const here=()=>until("q('stage')?.ariaLabel==='归航' && q('stamp').dataset.box && q('song').textContent==='灯影'");
  const album=async id=>{
    await click(id);
    await until("q('"+id+"').ariaExpanded==='true' && q('passage').getClientRects().length");
  };
  try{
    await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
    await size(1440,900);
    await open(classic);
    const saved=await read('('+seedLibrary+')()');
    await album('place');
    await until("q('card0').querySelector('img').naturalWidth");
    await boat(()=>click('passage'));
    await here();
    assert.equal(await read("localStorage.getItem('calmscape.v1')"),saved);
    assert(await read("!p.contexts.length && !q('passage').getClientRects().length"));
    await frames();await shot('journey-home');
    await click('lamp');
    const lamp=await read("q('lamp').ariaPressed");
    await click('pen');
    await until("!q('mail').hidden");
    await click('seal');
    await until("q('veil').hidden && !!localStorage.getItem('calmscape.duet.letter.1')");
    await album('stamp');
    await shot('journey-album');
    for(const [w,h] of [[390,844],[320,568],[667,320]]){
      await size(w,h,true);
      await hit('passage');await hit('putAway');
      assert(await read(`q('places').children.length===9 && [...q('places').children].every(el=>{
        const b=el.getBoundingClientRect();
        return el.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2)) &&
          [q('passage'),q('putAway')].every(control=>{
            const c=control.getBoundingClientRect();
            return b.top>=c.bottom || b.right<=c.left || b.left>=c.right;
          });
      })`));
      await shot('journey-album-'+w);
    }
    // Tab must stay in the dialog and reach the boat even with no pointer.
    for(let i=0;i<11&&!(await read("document.activeElement===q('passage')"));i++)await key('Tab');
    assert(await read("document.activeElement===q('passage')"));
    await boat(()=>key('Enter'));
    await until("q('room')?.dataset.format");
    await size(390,844,true);
    await click('more');
    await read("q('sources').open=true");
    await until("q('library').options[1]?.text==='从前的一曲'");
    assert.equal(await read("localStorage.getItem('calmscape.v1')"),saved);
    await read("q('library').selectedIndex=1,q('library').dispatchEvent(new Event('change'))");
    assert(await read("q('pair').textContent.includes('从前的一曲')"));
    await key('Escape');
    await until("!q('drawer').open");
    await click('power');
    await until("p.audible() && p.starts.length===1 && q('error').hidden");
    await click('power');
    await until("q('room').dataset.phase==='paused'");
    await album('place');
    await boat(()=>click('passage'));
    await here();
    await until("q('pen').ariaLabel.includes('归航')");
    assert.equal(await read("q('lamp').ariaPressed"),lamp);
    assert.equal(await read("localStorage.getItem('calmscape.v1')"),saved);
    await shot('journey-return');
    clean();
    console.log('Paper boat: desktop, mobile, keyboard, saved library playback and sealed letter OK');
  }catch(error){
    await shot('passage-failure').catch(()=>{});
    throw error;
  }
}

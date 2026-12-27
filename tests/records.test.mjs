import assert from 'node:assert/strict';
import test from 'node:test';
import {createRecords} from '../src/records.js';

const [home,tide,summer]=[1,0,2].map(song=>({id:'radio'+song,song}));
const mine={id:'file:old',key:'old'};
function radio(read=async track=>track.id,decodeAudioData=async data=>data){
  const ctx={state:'running',decodeAudioData};
  const admitted=[],errors=[],playing=new Map();
  const select=createRecords(ctx,{
    addFile(id,audio){
      playing.set(id,audio);
      admitted.push([id,audio,playing.size]);
    },
    removeFile(id){playing.delete(id);}
  },error=>errors.push(error),read);
  return {select,ctx,playing,errors,admitted};
}

test('no initial read, a locked station shares its pending load and a stalled fetch cannot hold up the next choice',async()=>{
  const held=Promise.withResolvers(),requests=[];
  const {select,admitted,errors}=radio((track,signal)=>{
    requests.push({track,signal});
    return track===home?held.promise:'tide';
  });
  assert.equal(requests.length,0);
  const first=select(home);
  const same=select(home);
  assert.equal(requests.length,1);
  await select(tide);
  assert.equal(requests[0].signal.aborted,true);
  assert.deepEqual(admitted,[[tide.id,'tide',1]]);
  held.reject(Error('late network error'));
  await Promise.all([first,same]);
  assert.deepEqual(errors,[]);
});

test('a late response is discarded before decode even when the source cannot be aborted',async()=>{
  const held=Promise.withResolvers(),decoded=[];
  const {select,admitted}=radio(track=>track===mine?held.promise:'home',data=>decoded.push(data));
  const file=select(mine);
  await select(home);
  held.resolve('late file');
  await file;
  assert.deepEqual(decoded,['home']);
  assert.deepEqual(admitted,[[home.id,1,1]]);
});

test('pause or empty sand invalidates an in-flight decode, even across a replay of the same station',async()=>{
  const held=Promise.withResolvers(),started=Promise.withResolvers();
  let count=0;
  const {select,admitted,errors}=radio(undefined,()=>{
    if(count++)return 'new';
    started.resolve();
    return held.promise;
  });
  const first=select(home);
  await started.promise;
  await select(null);
  await select(home);
  held.resolve('stale');
  await first;
  assert.deepEqual(admitted,[[home.id,'new',1]]);
  assert.deepEqual(errors,[]);
});

test('an outdated decode failure cannot roll back the new selection or displace its retry',async()=>{
  const first=Promise.withResolvers(),started=Promise.withResolvers();
  const bad=Error('unsupported audio');
  let attempts=0;
  const {select,admitted,errors}=radio(undefined,async id=>{
    if(id===home.id){started.resolve();return first.promise;}
    if(!attempts++)throw bad;
    return 'my recording';
  });
  const pending=select(home);
  await started.promise;
  await select(mine);
  first.reject(Error('superseded'));
  await pending;
  assert.deepEqual(errors,[bad]);
  await select(mine);
  assert.deepEqual(admitted,[[mine.id,'my recording',1]]);
});

test('retry after reconnect replaces a stalled request and a closed context accepts no late result',async()=>{
  const first=Promise.withResolvers(),last=Promise.withResolvers();
  let n=0;
  const {select,ctx,errors,admitted}=radio(()=>[first.promise,'online',last.promise][n++]);
  const stale=select(home);
  await select(home,{retry:true});
  first.reject(Error('offline'));
  await stale;
  const interrupted=select(tide);
  ctx.state='closed';
  last.resolve('gone');
  await interrupted;
  assert.deepEqual(errors,[]);
  assert.deepEqual(admitted,[[home.id,'online',1]]);
});

test('only two recordings stay attached, revisiting the previous one keeps it without restarting',async()=>{
  const {select,playing,admitted}=radio();
  for(const track of [home,tide,home,mine,mine,home,summer])await select(track);
  assert.deepEqual([...playing.keys()],[home.id,summer.id]);
  assert.deepEqual(admitted,[[home.id,home.id,1],[tide.id,tide.id,2],[mine.id,mine.id,2],[summer.id,summer.id,2]]);
  await select(tide);
  assert.deepEqual([...playing.keys()],[summer.id,tide.id]);
});

test('rapid tuning cannot fill the decoder queue, only the latest request gets the next free slot',async()=>{
  const held=[Promise.withResolvers(),Promise.withResolvers()],decodes=[];
  const {select,admitted,errors}=radio(undefined,id=>{
    const index=decodes.push(id)-1;
    return held[index]?.promise??id;
  });
  const first=select(home);
  await new Promise(setImmediate);
  const second=select(tide);
  await new Promise(setImmediate);
  const skipped=select(summer);
  await new Promise(setImmediate);
  const latest=select(mine);
  await new Promise(setImmediate);
  assert.deepEqual(decodes,[home.id,tide.id]);
  held[0].reject(Error('late failure'));
  await latest;
  held[1].resolve('late success');
  await Promise.all([first,second,skipped]);
  assert.deepEqual(decodes,[home.id,tide.id,mine.id]);
  assert.deepEqual(admitted,[[mine.id,mine.id,1]]);
  assert.deepEqual(errors,[]);
});

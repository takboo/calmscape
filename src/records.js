import {asset} from './media.js';
import {getTrack} from './library.js';

async function readRecording(track,signal,retry){
  if(track.key!==undefined){
    const file=await getTrack(track.key);
    signal.throwIfAborted();
    return file.arrayBuffer();
  }
  const response=await fetch(asset('score/'+track.song+'.opus'),{signal,cache:retry?'reload':'default'});
  if(!response.ok)throw Error('Recording unavailable: '+response.status);
  return response.arrayBuffer();
}

// Own only the two sides attached to this engine. Passing null cancels a
// selection (pause, live music, or empty sand) without losing either side.
export function createRecords(ctx,engine,onError,read=readRecording){
  const sides=new Set(),decoding=new Set();
  let pending;
  return async function select(track,{retry=false}={}){
    if(pending&&pending.id===track?.id&&!retry)return;
    pending?.controller.abort();
    pending=null;
    if(!track||ctx.state==='closed')return;
    const {id}=track;
    if(sides.delete(id)){
      sides.add(id);
      return;
    }
    const controller=new AbortController();
    pending={id,controller};
    // Neither an IndexedDB read nor decodeAudioData is abortable. A replay can
    // already be requesting the same id when the earlier decode finishes.
    const current=()=>!controller.signal.aborted&&ctx.state!=='closed';
    let task;
    try{
      // One straggler must not block the new song, but holding a tuning key
      // must not queue the whole album in the browser's native decoder.
      if(decoding.size===2){
        await Promise.race(decoding).catch(()=>{});
        if(!current())return;
      }
      const bytes=await read(track,controller.signal,retry);
      if(!current())return;
      task=ctx.decodeAudioData(bytes);
      decoding.add(task);
      const buffer=await task;
      if(!current())return;
      if(sides.size===2){
        const oldest=sides.values().next().value;
        engine.removeFile(oldest);
        sides.delete(oldest);
      }
      engine.addFile(id,buffer);
      sides.add(id);
    }catch(error){
      if(current())onError(error);
    }finally{
      decoding.delete(task);
      if(pending?.controller===controller)pending=null;
    }
  };
}

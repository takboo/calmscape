import assert from 'node:assert/strict';
import {resolveObjectURL} from 'node:buffer';
import test from 'node:test';
import {setupSources} from '../src/radio/options.js';

test('bad audio never reaches the library or replaces a song, and importing again still works',async t=>{
  const elements={library:{replaceChildren(){}}},saved=[],choices=[];
  let result,url;
  globalThis.document={getElementById:id=>elements[id]??={}};
  globalThis.Option=class {};
  globalThis.Audio=class {
    set src(value){
      url=value;
      this.duration=3;
      this.webkitAudioDecodedByteCount=result==='video'?0:64;
      queueMicrotask(()=>result==='error'?this.onerror():this.oncanplay());
    }
    removeAttribute(){}
    load(){}
  };
  globalThis.indexedDB={open(){
    const tx={objectStore:()=>({add(file,key){saved.push(file.name);return {result:key};}})};
    const request={result:{transaction:()=>tx,close(){}}};
    queueMicrotask(()=>{request.onsuccess();tx.oncomplete();});
    return request;
  }};
  t.after(()=>{
    for(const key of ['document','Option','Audio','indexedDB'])delete globalThis[key];
  });
  const show=setupSources(track=>{choices.push(track.name);show(track);});
  const input=elements['audio-files'];
  function pick(name,data='audio',outcome='ready'){
    result=outcome;
    input.files=[new File([data],name+'.wav',{type:'audio/wav'})];
    input.onchange();
    return new Promise(setImmediate);
  }
  await pick('first');
  const original=elements.library.value;
  assert.ok(original);

  for(const [name,data,outcome] of [
    ['damaged','not a sound file','error'],['video','no audio track','video'],['empty','']
  ]){
    await pick(name,data,outcome);
    assert.deepEqual(saved,['first.wav']);
    assert.deepEqual(choices,['first']);
    assert.equal(elements.library.value,original);
    assert.equal(elements.importAudio.disabled,false);
    assert.equal(elements.library.disabled,false);
    assert.match(elements.libraryStatus.textContent,data?/未导入.*格式/:/文件为空/);
    assert.equal(resolveObjectURL(url),undefined);
  }

  await pick('second');
  assert.deepEqual(saved,['first.wav','second.wav']);
  assert.deepEqual(choices,['first','second']);

  const pending=pick('late');
  show({mode:'piano-night'});
  await pending;
  assert.deepEqual(saved,['first.wav','second.wav','late.wav']);
  assert.deepEqual(choices,['first','second']);
  assert.equal(elements.live.value,'piano-night');
});

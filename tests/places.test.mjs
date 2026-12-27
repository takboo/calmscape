import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createArt} from '../src/places/art.js';
import {scenes} from '../src/places/book.js';
import {views} from '../src/places/views.js';

test('postcards, stations and full-size paintings share the original eight views',()=>{
  assert.deepEqual(scenes.map(s=>s.id),['home','tide','summer','maple','stream','snow','still','alley']);
  assert.deepEqual(scenes.map(s=>s.song),[1,0,2,3,4,5,6,7]);
  const webp=name=>{
    const bytes=readFileSync(new URL('../assets/'+name+'.webp',import.meta.url));
    assert.equal(bytes.toString('ascii',0,4),'RIFF');
    assert.equal(bytes.toString('ascii',8,12),'WEBP');
    assert.equal(bytes.readUInt32LE(4)+8,bytes.length);
    return bytes;
  };
  for(const {id,stamp} of scenes){
    assert.match(stamp,/^M/);
    const card=webp('cards/'+id);
    assert.equal(card.toString('ascii',12,16),'VP8 ');
    assert.equal(card.readUInt16LE(26)&16383,400);
    assert.equal(card.readUInt16LE(28)&16383,250);
    for(const format of ['Wide','Tall']){
      const {size:[w,h],radio,tuner,card}=views[id+format];
      for(const [x,y,r,b] of [radio,tuner,card])assert(x>=0&&x<r&&r<=w&&y>=0&&y<b&&b<=h);
      webp('art/'+id+format);
    }
  }
  for(const id of ['boat','ticket','darkWide','darkTall'])webp('art/'+id);
});

function gallery(){
  let size={width:1440,height:900};
  const files=new Map(),requests=[];
  const art=createArt(()=>size,name=>{
    requests.push(name);
    const gate=Promise.withResolvers();
    files.set(name,gate);
    return gate.promise;
  });
  return {
    prepare:art.prepare,requests,
    resize(width,height,notify=true){size={width,height};if(notify)art.resize();},
    ready(...names){for(const name of names)files.get(name).resolve();},
    fail(name){files.get(name).reject(new Error(name));}
  };
}

test('preparing a view waits for its props, shares work and retries failed decodes',async()=>{
  const {prepare,requests,ready,fail}=gallery();
  const first=prepare('home'),second=prepare('home');
  assert.deepEqual(requests.toSorted(),['boat','homeWide']);
  ready('homeWide');
  fail('boat');
  await Promise.all([assert.rejects(first,/boat/),assert.rejects(second,/boat/)]);
  const retry=prepare('home');
  assert.equal(requests.length,3);
  ready('boat');
  await retry;
  const dark=prepare('home',false);
  assert.equal(requests.at(-1),'darkWide');
  ready('darkWide');
  await dark;
  await prepare('home');
  assert.equal(requests.length,4);
});

test('portrait summer waits for the landscape linen, the boat and the ticket',async()=>{
  const {prepare,requests,ready,resize,fail}=gallery();
  resize(390,844);
  const summer=prepare('summer');
  assert.deepEqual(requests.toSorted(),['boat','summerTall','summerWide','ticket']);
  ready('summerTall','boat','ticket');
  fail('summerWide');
  await assert.rejects(summer,/summerWide/);
  const retry=prepare('summer');
  ready('summerWide');
  await retry;
});

test('turning the screen does not wait for a stalled old format or accept its errors',async()=>{
  const {prepare,requests,ready,resize,fail}=gallery();
  const creek=prepare('stream');
  resize(390,844);
  assert.deepEqual(requests,['streamWide','streamTall']);
  ready('streamTall');
  await creek;
  fail('streamWide');
  const cottage=prepare('snow');
  resize(1440,900);
  fail('snowTall');
  ready('snowWide');
  await cottage;
});

test('a decode finishing before ResizeObserver runs still checks the latest frame',async()=>{
  const {prepare,requests,resize,ready,fail}=gallery();
  const tide=prepare('tide');
  assert.deepEqual(requests.toSorted(),['boat','tideWide']);
  resize(390,844,false);
  ready('boat');
  fail('tideWide');
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(requests.at(-1),'tideTall');
  ready('tideTall');
  assert.equal(await tide,'Tall');
});

test('a rapid return to landscape reuses the first request and ignores late portrait failure',async()=>{
  const {prepare,requests,resize,ready,fail}=gallery();
  const dark=prepare('home',false);
  resize(390,844);
  resize(1366,768);
  assert.deepEqual(requests.toSorted(),['boat','darkTall','darkWide']);
  ready('boat','darkWide');
  assert.equal(await dark,'Wide');
  fail('darkTall');
  await assert.rejects(prepare('missing'),RangeError);
  assert.equal(requests.length,3);
});

test('a later selection can finish before the old one and its failure stays isolated',async()=>{
  const {prepare,requests,ready,fail}=gallery();
  const garden=prepare('maple'),alley=prepare('alley');
  ready('alleyWide');
  await alley;
  fail('mapleWide');
  await assert.rejects(garden,/mapleWide/);
  await prepare('alley');
  assert.deepEqual(requests,['mapleWide','alleyWide']);
});

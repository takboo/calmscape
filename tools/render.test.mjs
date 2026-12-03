import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {withChrome} from './chrome.mjs';
test('independent offline graphs produce identical PCM for a seed',async()=>{
  await withChrome(async({navigate,evaluate})=>{
    async function hash(seed){
      await navigate('tools/render.html?scene=classic-lofi&seconds=5&seed='+seed);
      const wav=Buffer.from(await evaluate('renderResult'),'base64');
      return createHash('sha256').update(wav).digest('hex');
    }
    const first=await hash(1);
    assert.equal(await hash(1),first);
    assert.notEqual(await hash(2),first);
  });
});

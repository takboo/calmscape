import {parseArgs} from 'node:util';
import {resolve,dirname} from 'node:path';
import {mkdir,writeFile} from 'node:fs/promises';
import {withChrome} from './chrome.mjs';
const {values:args}=parseArgs({options:Object.fromEntries(['scene','layer','music','seconds','seed','out','overrides'].map(k=>[k,{type:'string'}]))});
const selectors=['scene','layer','music'].filter(k=>args[k]);
if(selectors.length>1) throw Error('Choose one of --scene, --layer, --music');
const name=args[selectors[0]]??'rain-desk';
const {out,...query}=args;
const dest=resolve(out??('renders/'+name+'.wav'));
await withChrome(async({navigate,evaluate})=>{
  await navigate('tools/render.html?'+new URLSearchParams(query));
  const wav=Buffer.from(await evaluate('globalThis.renderResult'),'base64');
  if(wav.toString('ascii',0,4)!=='RIFF') throw Error('Incomplete WAV');
  await mkdir(dirname(dest),{recursive:true});await writeFile(dest,wav);console.log(dest);
});

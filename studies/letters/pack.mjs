// The page itself runs directly from ESM. This optional writer makes a
// portable offline copy and a smaller listening excerpt for conversation.
import {readFileSync,writeFileSync} from 'node:fs';
import {dirname,join,resolve,relative} from 'node:path';
import {execFileSync} from 'node:child_process';
import {gzipSync} from 'node:zlib';
import {Script} from 'node:vm';
import assert from 'node:assert/strict';
import {records,trackPath} from './tide.js';
import {local,root,studio,output} from './checks/output.mjs';

const unit=new Map(),parts=[];
const read=name=>readFileSync(local(join(studio,name)),'utf8');
function add(file){
  const abs=local(file),name=relative(root,abs).replaceAll('\\','/');
  assert(/^(studies\/letters\/(station\/)?[a-z-]+|src\/audio\/(nodes|rng))\.js$/.test(name),name);
  if(unit.has(abs))return unit.get(abs);
  const ids=[];
  let code=readFileSync(abs,'utf8');
  code=code.replace(/^import\s*\{([^}]+)\}\s*from\s*'([^']+)';/gm,(_,fields,path)=>{
    const source=add(resolve(dirname(abs),path));
    return 'const {'+fields.replace(/\s+as\s+/g,':')+'}='+source+';';
  }).replace(/^export const \{([^}]+)\}=Math;/gm,(_,fields)=>{
    ids.push(fields);return 'const {'+fields+'}=Math;';
  }).replace(/^export (function|const) (\w+)/gm,(_,kind,id)=>{
    ids.push(id);return kind+' '+id;
  });
  assert(!/^(import|export)\b|<\/script/i.test(code),name);
  const key='unit'+parts.length;
  parts.push('// '+name+'\nconst '+key+'=(()=>{\n'+code+'\nreturn {'+ids.join(',')+'};\n})();');
  unit.set(abs,key);return key;
}
add(join(studio,'enter.js'));
function pack(compact){
  let program='(()=>{\n"use strict";\n'+parts.join('\n')+'\n})();';
  let css=read('letters.css');
  if(compact){
    program=program.replace(/^\s*\/\/.*$/gm,'').replace(/^ +/gm,'').replace(/\n+/g,'\n');
    css=css.replace(/\/\* room:start \*\/[\s\S]*?\/\* room:end \*\//,
      '#stage{width:100%;aspect-ratio:1.6;border-radius:var(--radius,10px)}@media(max-width:520px){#stage{aspect-ratio:.86}}');
  }
  new Script(program);
  // The conversation edition carries one complete recording. Use a
  // lossless wrapper around the ESM bundle to leave room for its pauses.
  if(compact){
    const archive=gzipSync(program,{level:9}).toString('base64');
    program=`(async()=>{
      const data=Uint8Array.from(atob('${archive}'),ch=>ch.charCodeAt(0));
      const stream=new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip'));
      const start=document.createElement('script');
      start.textContent=await new Response(stream).text();
      document.body.append(start);
    })();`;
    new Script(program);
  }
  const audio=(compact?[records[3]]:records).map(id=>{
    const path=local(join(studio,trackPath(id)));
    const data=compact?execFileSync('ffmpeg',['-v','error','-nostdin','-i',path,'-vn','-ac','1',
      '-ar','24000','-c:a','libopus','-application','audio','-b:a','22k','-vbr','constrained','-f','opus','pipe:1']):readFileSync(path);
    return '<script id="track'+id+'" type="application/octet-stream">'+data.toString('base64')+'</script>';
  }).join('\n');
  const html=read('index.html')
    .replace('<main ',compact?'<main data-solo="3" ':'<main ')
    .replace('<link rel="stylesheet" href="letters.css">',()=>'<style>'+css+'</style>')
    .replace('<script type="module" src="enter.js"></script>',()=>audio+'\n<script>\n'+program+'\n</script>');
  assert(!html.includes('src="enter.js"'));
  const file=compact?'inline.html':'沿途.html';
  writeFileSync(output(file),html);
  console.log(file,Buffer.byteLength(html),'bytes');
}
pack(false);
if(process.argv.includes('--inline'))pack(true);

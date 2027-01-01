// The page itself runs directly from ESM. This optional writer makes a
// portable offline copy and a smaller listening excerpt for conversation.
import {readFileSync,writeFileSync} from 'node:fs';
import {dirname,join,resolve,relative} from 'node:path';
import {execFileSync} from 'node:child_process';
import {gzipSync} from 'node:zlib';
import {Script} from 'node:vm';
import assert from 'node:assert/strict';
import {records,trackPath} from '../letters/tide.js';
import {local,root,studio,output} from '../letters/checks/output.mjs';

const unit=new Map(),parts=[],dir=import.meta.dirname;
const read=name=>readFileSync(local(join(dir,name)),'utf8');
function add(file){
  const abs=local(file),name=relative(root,abs).replaceAll('\\','/');
  assert(/^(studies\/(letters\/(station\/)?|duet\/)[a-z-]+|src\/audio\/(nodes|rng))\.js$/.test(name),name);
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

add(join(dir,'entry.js'));
const js='(()=>{\n"use strict";\n'+parts.join('\n')+'\n})();';
new Script(js);
function assets(short){
  return records.map(id=>{
    const path=local(resolve(studio,trackPath(id)));
    const b=short?execFileSync('ffmpeg',['-nostdin','-v','error','-ss','12','-i',path,'-t','9.25','-vn','-ac','1','-ar','24000','-c:a','libopus','-application','audio','-b:a','18k','-vbr','constrained','-f','opus','pipe:1']):readFileSync(path);
    return '<script id="track'+id+'" type="application/octet-stream">'+b.toString('base64')+'</script>';
  }).join('\n');
}
function write(name,{sounds='',inset=false,short=false,brook=false}={}){
  const pure=!sounds;
  let program=js,css=read('room.css');
  if(short){
    css=css.replace(/\/\* window \*\/[^]*?\/\* desk \*\//,
      '#stage{width:100%;aspect-ratio:1.60}@media(max-width:530px){#stage{aspect-ratio:.81}}'+
      '@media(pointer:coarse) and (min-aspect-ratio:19/10){#stage{aspect-ratio:2.20}}main{overflow:hidden}');
    const small=js.replace(/^\s*\/\/.*$/gm,'').replace(/^ +/gm,'').replace(/\n+/g,'\n');
    new Script(small);
    const bytes=gzipSync(small,{level:9}).toString('base64');
    program="(async()=>{const data=Uint8Array.from(atob('"+bytes+"'),x=>x.charCodeAt(0));const s=new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip'));const node=document.createElement('script');node.textContent=await new Response(s).text();document.body.append(node)})();";
    new Script(program);
  }
  const attr='data-packed="yes" '+(pure?'data-pure="yes" ':'')+(inset?'data-keepsake="yes" ':'')+(short?'data-mini="yes" ':'')+(brook?'data-brook="yes" ':'');
  const html=read('index.html').replace('<main ','<main '+attr)
    .replace('<title>半句 · 沿途</title>',title=>pure?
      '<meta http-equiv="Content-Security-Policy" content="connect-src \'none\'; media-src \'none\'">\n<title>沿途 · 九景</title>':
      brook?'<title>鱼书 · 沿途</title>':title)
    .replace('<link rel="stylesheet" href="room.css">',()=>'<style>'+css+'</style>')
    .replace('<script type="module" src="entry.js"></script>',()=>sounds+'\n<script>\n'+program+'\n</script>');
  assert(!html.includes('src="entry.js"')&&!html.includes(' title="'));
  if(pure)assert(!/application\/octet-stream|data:audio|<audio|<source |id="track\d/.test(html));
  const size=Buffer.byteLength(html);
  if(short)assert(size<512000,'inline sample too large: '+size);
  writeFileSync(output('duet/'+name),html);
  console.log(name,size);
}
const inline=process.argv.includes('--inline');
write('沿途.html');
if(inline)write('沿途·试演.html',{short:true});
if(!process.argv.includes('--pure')){
  const sounds=assets(false);
  write('半句.html',{sounds});
  write('元日·半句.html',{sounds,inset:true});
  if(inline){
    const excerpt=assets(true);
    write('inline.html',{sounds:excerpt,inset:true,short:true});
    write('鱼书·试演.html',{sounds:excerpt,short:true,brook:true});
  }
}

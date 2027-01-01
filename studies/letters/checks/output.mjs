import {mkdirSync,lstatSync,realpathSync,existsSync} from 'node:fs';
import {resolve,sep,relative,dirname,join} from 'node:path';

export const root=realpathSync(resolve(import.meta.dirname,'../../..'));
export const studio=join(root,'studies/letters');

export function local(path){
  const abs=resolve(path);
  if(!abs.startsWith(root+sep)||realpathSync(abs)!==abs)throw Error('Expected a file inside the repository');
  return abs;
}

export function output(name){
  const out=join(root,'renders','correspondence');
  const file=resolve(out,name);
  if(!file.startsWith(out+sep))throw Error('Expected a filename in the study output folder');
  let dir=root;
  for(const part of relative(root,dirname(file)).split(sep)){
    dir=join(dir,part);
    if(!existsSync(dir))mkdirSync(dir);
    if(!lstatSync(dir).isDirectory())throw Error('Expected a real directory');
  }
  try{
    const entry=lstatSync(file);
    if(!entry.isFile()||entry.nlink!==1)throw Error('Refusing to write through a link');
  }catch(e){if(e.code!=='ENOENT')throw e}
  return file;
}

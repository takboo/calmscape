import {withChrome} from '../../../tools/chrome.mjs';
import {once} from 'node:events';
import {spawn} from 'node:child_process';
import {existsSync} from 'node:fs';
import assert from 'node:assert/strict';
import {output} from './output.mjs';
import {sample} from './acoustics.mjs';
import {duration,fps,seed,directions} from './take.js';

const name='沿途·元日',movie=output(name+'.mp4');
assert(!existsSync(movie),'Keep the previous take safe. Choose a new name before recording again.');
await withChrome(async c=>{
  await c.navigate('studies/letters/checks/empty.html');
  await sample(c,{seconds:duration,seed,steps:directions()},'checks/'+name);
  await c.evaluate("import('./take.js').then(({roll})=>{window.shoot=roll()})");
  const encoder=spawn('ffmpeg',['-nostdin','-loglevel','error','-n','-f','image2pipe','-framerate',String(fps),'-vcodec','mjpeg',
    '-i','pipe:0','-i',output('checks/'+name+'.wav'),'-map','0:v:0','-map','1:a:0',
    '-c:v','libx264','-crf','16','-preset','fast','-threads','5',
    '-vf','scale=in_range=full:out_range=limited:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p,fade=t=in:st=0:d=0.55,fade=t=out:st='+(duration-2)+':d=1.96',
    '-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',
    '-af','afade=t=out:st='+(duration-2.5)+':d=2.4','-c:a','aac','-b:a','224k','-movflags','+faststart','-t',String(duration),
    '-metadata','title=檐下 · '+name,movie],{stdio:['pipe','ignore','inherit']});
  const done=once(encoder,'close');
  let failed;
  encoder.stdin.on('error',e=>{failed=e});
  try{
    for(let i=0;i<duration*fps;i++){
      const frame=Buffer.from(await c.evaluate('shoot()'),'base64');
      if(failed)throw failed;
      if(!encoder.stdin.write(frame))await once(encoder.stdin,'drain');
      if((i+1)%(10*fps)===0)console.log((i+1)/fps,'s');
    }
  }finally{
    encoder.stdin.end();const [code]=await done;assert.equal(code,0);
  }
  console.log(movie);
});

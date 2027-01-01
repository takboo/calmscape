import {createSea,record} from '../sound.js';
import {records,trackPath,newVisit,camera} from '../tide.js';
import {musicHere} from '../journey.js';
import {apply} from './gestures.js';

const library=new Map();
async function take(c,scene){
  if(!library.has(scene)){
    const res=await fetch('../'+trackPath(records[scene]));
    if(!res.ok)throw Error('Missing source recording');
    library.set(scene,record(c,await c.decodeAudioData(await res.arrayBuffer())));
  }
  return library.get(scene);
}

export async function listen({seconds=24,seed=1,sr=48000,steps,clock=0}){
  const c=new OfflineAudioContext(2,Math.round(seconds*sr),sr);
  const events=[];
  const mixer=createSea(c,{seed,report:(what,when)=>events.push([what,when])});
  mixer.align(clock);mixer.fill(seconds);
  const s={...newVisit(null,seed),volume:.82,music:.82,sea:.82,gap:.394};
  const L=camera(1600,1000);
  mixer.play(true);
  for(const [t,changes,cue,level] of steps){
    const contact=apply(s,L,clock+t,changes);
    mixer.mix(s,t);
    const n=musicHere(s);
    if(s.music>0)mixer.tune(n,n==null?null:await take(c,n),t);
    if(contact)mixer.touch('sand',contact,t);
    if(cue)mixer.touch(cue,level,t);
  }
  mixer.play(false,seconds-.62);mixer.prepare();
  const output=await c.startRendering();
  const a=output.getChannelData(0),b=output.getChannelData(1),pcm=new Int16Array(2*a.length);
  let peak=0,power=0,dc=0,tail=0,width=0;
  for(let i=0;i<a.length;i++){
    const high=Math.max(Math.abs(a[i]),Math.abs(b[i]));
    if(i>a.length-sr*.07)tail=Math.max(tail,high);
    width+=Math.abs(a[i]-b[i]);
    peak=Math.max(peak,high);power+=a[i]**2+b[i]**2;dc+=a[i]+b[i];
    pcm[2*i]=Math.round(a[i]*32767);pcm[2*i+1]=Math.round(b[i]*32767);
  }
  window.raw=new Uint8Array(pcm.buffer);
  const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',window.raw))).join('.');
  return {peak,dc:dc/pcm.length,rms:10*Math.log10(power/pcm.length),tail,width:width/a.length,events,hash};
}

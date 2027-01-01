import {newVisit,arrive} from '../../letters/tide.js';
import {createSea} from '../../letters/sound.js';
import {ensemble} from '../ensemble.js';
import {enterBrook,writeWater} from '../brook.js';
import {crossingBeats} from '../score.js';
import {inscription} from '../writing.js';

export async function listen({seconds=106,seed=3,sr=48000,steps,clock=0}){
  const c=new OfflineAudioContext(2,Math.round(seconds*sr),sr);
  const events=[];
  const mixer=createSea(c,{seed,perform:ensemble.create,report:(what,when,pitch)=>events.push([what,when,pitch])});
  mixer.align(clock);mixer.fill(seconds);
  const s={...newVisit(null,seed),volume:.82,music:.82,sea:.82,live:true,playing:true};
  mixer.play(true);
  for(const [t,changes,cue,level] of steps){
    if(changes.scene!=null)arrive(s,changes.scene,clock+t);
    if(changes.scene===4)s.garden??=clock+t;
    Object.assign(s,changes);
    if(changes.scene===3)s.resonance=crossingBeats(s);
    if(changes.scene===5)enterBrook(s);
    if(cue?.phase)writeWater(s,cue.phase,clock+t,cue.u,cue.v);
    if(cue?.stroke)s.writing=inscription(cue.stroke,clock+t);
    if(cue==='sweep')s.writing=null;
    if(cue?.kind)s.touch={...cue,t:clock+t};
    mixer.mix(s,t);
    if(typeof cue==='string')mixer.touch(cue,level,t);
    if(cue?.kind)mixer.touch(cue.kind==='chime'?'bell':cue.kind,level,t);
  }
  mixer.play(false,seconds-.62);mixer.prepare();
  const b=await c.startRendering(),l=b.getChannelData(0),r=b.getChannelData(1);
  const a=new Int16Array(2*l.length);
  const blocks=[];
  let tail=0,width=0,power=0,dc=0,peak=0,energy=0,pan=0;
  for(let i=0;i<l.length;i++){
    const v=Math.max(Math.abs(l[i]),Math.abs(r[i]));
    const p=l[i]**2+r[i]**2;
    if(i>l.length-sr*.06)tail=Math.max(tail,v);
    peak=Math.max(peak,v);width+=Math.abs(l[i]-r[i]);power+=p;dc+=l[i]+r[i];
    a[2*i]=Math.round(32767*l[i]);a[2*i+1]=Math.round(32767*r[i]);
    energy+=p;pan+=r[i]**2-l[i]**2;
    if(i%sr===sr-1){
      blocks.push([Math.floor(i/sr),10*Math.log10(Math.max(1e-16,energy/(2*sr))),pan/(energy||1)]);
      energy=0;pan=0;
    }
  }
  window.raw=new Uint8Array(a.buffer);
  const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',window.raw))).join('.');
  return {peak,dc:dc/a.length,tail,width:width/l.length,rms:10*Math.log10(power/a.length),events,blocks,hash};
}

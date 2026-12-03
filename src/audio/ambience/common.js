import {filter,gain,route} from '../nodes.js';
export function coloured(c,noise,color,type,freq,Q,dest,volume=1) {
  const n=filter(c,type,freq,Q);
  noise[color].connect(n).connect(gain(c,volume,dest));
  return n;
}
export function events(r,interval,emit) {
  let next;
  return (from,to,s)=>{
    if (next===undefined || next<from-.000001) next=from+interval(s);
    while(next<to) {emit(next,s);next+=Math.max(.0001,interval(s));}
  };
}
export function pulses(c,dest,r) {
  const node=new AudioWorkletNode(c,'calmscape-impulses',{numberOfInputs:0,outputChannelCount:[2],processorOptions:{seed:r.seed()}});
  route(node,dest);
  let pending=[];
  return {
    push(t,f,q,pan,amp,excite,decay) {
      pending.push([Math.round(t*c.sampleRate),f,q,pan,amp,excite*c.sampleRate,decay*c.sampleRate]);
    },
    flush() {if(pending.length) {node.port.postMessage(pending.sort((a,b)=>a[0]-b[0]));pending=[];}}
  };
}

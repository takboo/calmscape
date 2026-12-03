export const target = (param,value,time,tau=.08) => param.setTargetAtTime(value,time,tau);
// Native multi-input summation order can vary. Offline, wire fan-in as a
// balanced tree of two-input sums so floating-point rounding is seed-repeatable.
const offlineInputs=new WeakMap();
export function route(src,dest) {
  const c=src.context;
  if (typeof c.startRendering!=='function') {src.connect(dest);return dest;}
  let graph=offlineInputs.get(c);
  if(!graph){graph=new Map();offlineInputs.set(c,graph);}
  let inputs=graph.get(dest);
  if(!inputs){inputs=[];graph.set(dest,inputs);}
  inputs.push(src);return dest;
}
export function finishRoutes(c) {
  const graph=offlineInputs.get(c);
  if(!graph)return;
  for(const [dest,sources] of graph) {
    let tier=sources;
    while(tier.length>1){
      const next=[];
      for(let i=0;i<tier.length;i+=2){
        if(i+1===tier.length){next.push(tier[i]);continue;}
        const sum=new GainNode(c);
        tier[i].connect(sum);tier[i+1].connect(sum);next.push(sum);
      }
      tier=next;
    }
    for(const n of tier)n.connect(dest);
  }
  offlineInputs.delete(c);
}
export function gain(c,amount=1,dest) {
  const node = new GainNode(c,{gain:amount});
  if (dest) route(node,dest);
  return node;
}
export function filter(c,type,frequency,Q=.707,amount=0) {
  return new BiquadFilterNode(c,{type,frequency,Q,gain:amount});
}
export function osc(c,type,frequency,dest,t=0,end,detune=0) {
  const node = new OscillatorNode(c,{type,frequency,detune});
  route(node,dest);
  node.start(t);
  if (end !== undefined) node.stop(end);
  return node;
}
export function pan(c,value,dest) {
  const node = new StereoPannerNode(c,{pan:value});
  route(node,dest);
  return node;
}
export function shape(c,k=1.6) {
  const curve = Float32Array.from({length:4097},(_,i) => Math.tanh(k*(i/2048-1))/Math.tanh(k));
  return new WaveShaperNode(c,{curve,oversample:'4x'});
}
export const hz = midi => 440*2**((midi-69)/12);

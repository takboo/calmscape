export const target = (param,value,time,tau=.08) => param.setTargetAtTime(value,time,tau);
export function gain(c,amount=1,dest) {
  const node = new GainNode(c,{gain:amount});
  if (dest) node.connect(dest);
  return node;
}
export function filter(c,type,frequency,Q=.707,amount=0) {
  return new BiquadFilterNode(c,{type,frequency,Q,gain:amount});
}
export function osc(c,type,frequency,dest,t=0,end,detune=0) {
  const node = new OscillatorNode(c,{type,frequency,detune});
  node.connect(dest);
  node.start(t);
  if (end !== undefined) node.stop(end);
  return node;
}
export function pan(c,value,dest) {
  const node = new StereoPannerNode(c,{pan:value});
  node.connect(dest);
  return node;
}
export function shape(c,k=1.6) {
  const curve = Float32Array.from({length:4097},(_,i) => Math.tanh(k*(i/2048-1))/Math.tanh(k));
  return new WaveShaperNode(c,{curve,oversample:'4x'});
}
export const hz = midi => 440*2**((midi-69)/12);

export function reverb(c,rand) {
  const seconds = 2.8, pre = Math.round(.018*c.sampleRate);
  const ir = c.createBuffer(2,pre+Math.ceil(seconds*c.sampleRate),c.sampleRate);
  for (let ch=0;ch<2;ch++) {
    const data = ir.getChannelData(ch);
    let lp=0;
    for (let i=pre;i<data.length;i++) {
      const u = (i-pre)/(data.length-pre);
      const a = 1-Math.exp(-2*Math.PI*6000*(1-.85*u)/c.sampleRate);
      lp += a*(rand.range(-1,1)-lp);
      data[i] = lp*Math.exp(-6.908*u);
    }
  }
  return new ConvolverNode(c,{buffer:ir});
}

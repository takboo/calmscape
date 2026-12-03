import {rng} from '../rng.js';

// Three decorrelated stereo colours. State persists across render quanta.
class Noise extends AudioWorkletProcessor {
  constructor(options) {
    super();
    const r=rng(options.processorOptions.seed);
    this.channels=Array.from({length:2},()=>({rand:rng(r.seed()),brown:0,b:new Float64Array(7)}));
  }
  process(_,out) {
    for (let ch=0;ch<2;ch++) {
      const s=this.channels[ch],b=s.b,white=out[0][ch],pink=out[1][ch],brown=out[2][ch];
      for (let i=0;i<white.length;i++) {
        const w=s.rand()*2-1;white[i]=w;
        b[0]=.99886*b[0]+w*.0555179;b[1]=.99332*b[1]+w*.0750759;b[2]=.969*b[2]+w*.153852;
        b[3]=.8665*b[3]+w*.3104856;b[4]=.55*b[4]+w*.5329522;b[5]=-.7616*b[5]-w*.016898;
        pink[i]=(b[0]+b[1]+b[2]+b[3]+b[4]+b[5]+b[6]+w*.5362)*.11;b[6]=w*.115926;
        s.brown=(s.brown+.02*w)/1.02;brown[i]=s.brown*3.5;
      }
    }
    return true;
  }
}
registerProcessor('calmscape-noise',Noise);

// A small bank of resonant biquads replaces hundreds of short-lived nodes per second.
class Impulses extends AudioWorkletProcessor {
  constructor(o) {
    super();this.r=rng(o.processorOptions.seed);this.queue=[];this.index=0;this.active=[];
    this.port.onmessage=({data})=>{
      const remaining=this.queue.slice(this.index);
      this.queue=remaining.concat(data);
      if(remaining.length && data.length && remaining.at(-1)[0]>data[0][0]) this.queue.sort((a,b)=>a[0]-b[0]);
      this.index=0;
    };
  }
  process(_,[[left,right]]) {
    const end=currentFrame+left.length;
    while (this.index<this.queue.length && this.queue[this.index][0]<end) {
      const [frame,hz,q,pan,amp,excite,decay]=this.queue[this.index++];
      const angle=2*Math.PI*hz/sampleRate,alpha=Math.sin(angle)/(2*q),norm=1/(1+alpha);
      this.active.push({frame,excite,end:frame+excite+decay*6,
        a1:2*Math.cos(angle)*norm,a2:-(1-alpha)*norm,b:alpha*norm,
        l:amp*Math.cos((pan+1)*Math.PI/4),r:amp*Math.sin((pan+1)*Math.PI/4),
        loss:Math.exp(-1/decay),vol:1,x1:0,x2:0,y1:0,y2:0});
    }
    for(let j=this.active.length-1;j>=0;j--) {
      const v=this.active[j];
      for(let i=Math.max(0,v.frame-currentFrame);i<left.length && currentFrame+i<v.end;i++) {
        const age=currentFrame+i-v.frame;
        const input=(this.r()*2-1)*(age<v.excite?1:v.vol);
        if(age>=v.excite) v.vol*=v.loss;
        const y=v.b*(input-v.x2)+v.a1*v.y1+v.a2*v.y2;
        v.x2=v.x1;v.x1=input;v.y2=v.y1;v.y1=y;
        left[i]+=y*v.l;right[i]+=y*v.r;
      }
      if(v.end<=end) this.active.splice(j,1);
    }
    return true;
  }
}
registerProcessor('calmscape-impulses',Impulses);

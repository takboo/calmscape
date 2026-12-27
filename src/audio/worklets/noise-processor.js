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
    const start=currentFrame,end=start+left.length;
    while (this.index<this.queue.length && this.queue[this.index][0]<end) {
      const [frame,hz,q,pan,amp,excite,decay]=this.queue[this.index++];
      const angle=2*Math.PI*hz/sampleRate,alpha=Math.sin(angle)/(2*q),norm=1/(1+alpha);
      this.active.push({frame,excite,end:frame+excite+decay*6,
        a1:2*Math.cos(angle)*norm,a2:-(1-alpha)*norm,b:alpha*norm,
        l:amp*Math.cos((pan+1)*Math.PI/4),r:amp*Math.sin((pan+1)*Math.PI/4),
        loss:Math.exp(-1/decay),vol:1,x1:0,x2:0,y1:0,y2:0});
    }
    for(let j=this.active.length-1;j>=0;j--) {
      const v=this.active[j],offset=v.frame-start,stop=Math.min(left.length,v.end-start);
      let {x1,x2,y1,y2,vol}=v;
      for(let i=Math.max(0,offset);i<stop;i++) {
        const input=(this.r()*2-1)*vol;
        if(i-offset>=v.excite) vol*=v.loss;
        const y=v.b*(input-x2)+v.a1*y1+v.a2*y2;
        x2=x1;x1=input;y2=y1;y1=y;
        left[i]+=y*v.l;right[i]+=y*v.r;
      }
      if(v.end<=end) this.active.splice(j,1);
      else {v.x1=x1;v.x2=x2;v.y1=y1;v.y2=y2;v.vol=vol;}
    }
    return true;
  }
}
registerProcessor('calmscape-impulses',Impulses);

// Physically-informed brook: a stream of Minnaert bubbles (van den Doel, "Physically based models
// for liquid sounds", 2005). Each bubble is a decaying sinusoid whose pitch rises as it surfaces;
// radius follows a power law so most bubbles are small and bright, a few are deep "blups".
class Bubbles extends AudioWorkletProcessor {
  static get parameterDescriptors(){return [{name:'rate',defaultValue:0,minValue:0,maxValue:1000,automationRate:'k-rate'}];}
  constructor(o){super();this.r=rng(o.processorOptions.seed);this.active=[];this.wait=0;}
  spawn(){
    const r=this.r;
    // Radius 1.1-7 mm, p(r) ~ r^-2.2  ->  f0 = 3/r  (about 430 Hz - 2.7 kHz).
    const u=r(),lo=.0011,hi=.007,k=-1.2;
    const radius=(lo**k+u*(hi**k-lo**k))**(1/k);
    const f0=3/radius;
    // Damping per van den Doel, stretched x0.45 so bubbles read as water rather than clicks.
    const d=(.13*f0+.0072*f0**1.5)*r.range(.35,.55);
    const rise=r.range(.08,.22);                  // relative pitch rise per unit (d*t)
    const amp=(radius/hi)**.5*r.range(.5,1);
    const pan=r.range(-.9,.9),len=Math.ceil(sampleRate*5/d);
    // The phase increment rises linearly, and the envelope loses a fixed fraction per sample.
    const step=2*Math.PI*f0/sampleRate,slope=step*rise*d/sampleRate;
    this.active.push({ph:0,step,slope,amp,loss:Math.exp(-d/sampleRate),t:0,len,
      l:Math.cos((pan+1)*Math.PI/4),rr:Math.sin((pan+1)*Math.PI/4)});
  }
  process(_,out,{rate}){
    const active=this.active,rateNow=rate[0];
    if(rateNow===0 && !active.length)return true; // Worklet output buffers start silent.
    const [left,right]=out[0],n=left.length,r=this.r;
    const start=currentFrame,sr=sampleRate,attack=.0006*sr;
    for(let i=0;i<n;i++){
      // Remaining expected events × sampleRate, so fading towards zero cannot lock in a long wait.
      if(rateNow>0){
        this.wait-=rateNow;
        while(this.wait<=0){this.spawn();this.wait+=-Math.log(1-r())*sr;}
      }
      let L=0,R=0;
      for(const b of active){
        b.ph+=b.step+b.t*b.slope;
        const y=Math.sin(b.ph)*Math.min(1,b.t/attack)*b.amp;
        b.amp*=b.loss;
        L+=y*b.l;R+=y*b.rr;b.t++;
      }
      left[i]=L;right[i]=R;
      // Keep the 64-frame retirement cadence even across short render quanta.
      if(((start+i)&63)===63){
        let kept=0;
        for(const b of active)if(b.t<b.len)active[kept++]=b;
        active.length=kept;
      }
    }
    if(active.length>200)active.splice(0,active.length-200);
    return true;
  }
}
registerProcessor('calmscape-bubbles',Bubbles);

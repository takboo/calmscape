import {rng} from '../../src/audio/rng.js';

const {min,max,sqrt,exp,sin,PI,round}=Math;
const tau=2*PI;
const pole=(hz,sr)=>1-exp(-tau*hz/sr);
const stereo=n=>[new Float32Array(n),new Float32Array(n)];

// A loose cloud of distant impacts. The low band is shared between ears,
// while upper bands differ. Keep the filters alive across buffer boundaries.
function forest(sr,seed){
  const air=rng(seed),left=rng(seed+17),right=rng(seed+73);
  const c=[65,215,610,1500,3350,6450].map(f=>pole(f,sr));
  const gain=.79*sqrt(sr/48000);
  const [a,b,d,e,f,h]=c;
  function ear(){
    let floor=0,low=0,mid=0,brush=0,leaves=0,top=0,soft=0,hush=0,moss=0,glow=0;
    return (v,m,common)=>{
      floor+=a*(v-floor);low+=b*(v-low);mid+=d*(v-mid);
      brush+=e*(v-brush);leaves+=f*(v-leaves);top+=h*(v-top);
      glow+=b*(common-glow);
      const dark=.121*glow+.462*(low-floor)+.118*(mid-low)+.038*(brush-mid);
      soft+=h*(.030*(leaves-brush)+.009*(top-leaves)-soft);
      hush+=f*(dark+m*soft-hush);moss+=h*(hush-moss);
      return gain*moss;
    };
  }
  const A=ear(),B=ear(),gust=rng(seed+120);
  let now=0,level=1,slope=0,goal=1,sheen=.82,next=0;
  const drag=1/(sr*.68),damping=exp(-1/(sr*.53));
  return ([l,r])=>{
    for(let i=0;i<l.length;i++,now++){
      if(now>=next){
        goal=gust.range(.27,1.01);
        next=now+round(sr*gust.range(.7,4.9));
      }
      slope=(slope+(goal-level)*drag*drag)*damping;
      level+=slope;
      sheen+=(level-sheen)*drag*.31;
      const common=(air()-.5)*1.16;
      l[i]=level*A(common+(left()-.5)*1.64,sheen,common);
      r[i]=level*B(common+(right()-.5)*1.64,sheen,common);
    }
  };
}

// A short contact followed by a few small surface modes, with independent
// attacks inside a splash. A single event feeds both ears.
export function burst(a,sr,r,delay,amount,hz,tail,attack=.00048){
  const start=round(delay*sr),end=min(a.length,start+round(tail*sr*6));
  const lp=pole(hz,sr),hp=pole(hz*.26,sr);
  const decay=exp(-1/(sr*tail)),startRate=exp(-1/(sr*attack));
  let low=0,band=0,high=0,rest=1,env=amount;
  for(let i=start;i<end;i++){
    const v=r()*2-1;
    low+=lp*(v-low);band+=lp*(low-band);high+=hp*(band-high);
    a[i]+=(band-high)*env*(1-rest);
    rest*=startRate;env*=decay;
  }
}
export function mode(a,sr,delay,freq,amount,tail,bend=0){
  const start=round(delay*sr),end=min(a.length,start+round(sr*tail*7));
  let phase=0,step=tau*freq/sr;
  const decay=exp(-1/(sr*tail)),glide=step*bend/(sr*tail);
  const attack=pole(550,sr);
  let envelope=0;
  for(let i=start;i<end;i++){
    envelope+=attack*(amount-envelope);
    a[i]+=envelope*sin(phase);
    phase+=step;step+=glide;amount*=decay;
  }
}

function contact(kind,sr,r,size){
  const a=new Float32Array(round(sr*.1));
  const speed=r.range(.94,1.06);
  if(kind==='leaf'){
    // A wet leaf absorbs the first click and bends briefly under the drop.
    const f=r.range(1460,4970)/(size*.4+.73);
    burst(a,sr,r,0,.81,f,r.range(.003,.0096),.00033);
    burst(a,sr,r,.001,.42,f*.47,.008);
    burst(a,sr,r,.003,.16,f*1.43,.011);
    mode(a,sr,.00033,r.range(390,1050),.054,r.range(.0025,.0065),-.022);
    if(r()<.28)burst(a,sr,r,r.range(.011,.032),.29,f*1.25,.0029);
  }else{
    burst(a,sr,r,0,.61,1900,.005,.00038);
    burst(a,sr,r,.0007,.44,1020,.009);
    const base=r.range(240,488)*speed;
    mode(a,sr,.0001,base,.089,.009);
    mode(a,sr,.0004,base*2.635,.091,.0052);
    mode(a,sr,.0002,base*4.386,.038,.0037);
  }
  return a;
}

// Geometric direct path, a short reflection from the timber behind the seat
// and two diffuse returns. Delays from the same source, never two storms.
export function place(pair,offset,sr,signal,azimuth,distance,amplitude){
  const v=343;
  const scale=amplitude*sqrt(3.4/(distance+2.4));
  const lateral=max(-.95,min(.95,azimuth));
  const shade=pole(7200/(1+.12*distance),sr);
  const bright=pole(8900/(1+.07*distance),sr);
  const [L,R]=pair,arrival=offset+round(distance*sr/v);
  const left=arrival+round(sr*.085*lateral/v),right=arrival-round(sr*.085*lateral/v);
  const al=scale*sqrt(1-.57*lateral),ar=scale*sqrt(1+.57*lateral);
  const r1=round(sr*(.0053+.0017*lateral)),r2=round(sr*(.0131-.003*lateral));
  const r3=round(sr*.0284),r4=round(sr*.0441);
  let shadow=0,direct=0,soft=0;
  for(let i=0;i<signal.length;i++){
    direct+=bright*(signal[i]-direct);
    shadow+=shade*(signal[i]-shadow);
    soft+=shade*(shadow-soft);
    const x=left+i,y=right+i;
    L[x]+=al*(lateral>0?shadow:direct);
    R[y]+=ar*(lateral<0?shadow:direct);
    L[x+r1]+=scale*.23*soft;R[y+r2]+=scale*.19*soft;
    L[y+r3]-=scale*.088*soft;R[x+r4]+=scale*.082*soft;
  }
}

// Non-homogeneous Poisson arrivals. Some showers pass across the canopy,
// others barely reach it. The roof and leaves have separate random streams.
function strand(sr,seed,kind,rate){
  const r=rng(seed),roof=kind==='roof',shift=r.range(0,9),off=r.range(0,9);
  let at=r.wait(rate);
  return (pair,from,to,report)=>{
    while(at<to){
      const pass=.5+.28*sin(at*.712+shift)+.22*sin(at*1.49+off);
      if(r()<.08+.92*pass**1.7){
        const u=r(),size=.44+.72*u;
        const az=roof?r.range(-.68,.05):r.range(.14,.91);
        const d=roof?r.range(1.7,4.5):r.range(3.7,11);
        const amp=(roof?.14:.379)*(.19+u*u);
        const offset=round((at-from)*sr);
        place(pair,offset,sr,contact(kind,sr,r,size),az,d,amp);
        report?.(kind,at);
      }
      at+=r.wait(rate);
    }
  };
}

// Tiny splashes several trees away blend into the wash. A single fine
// shower occupies a small part of the canopy and dies away in that spot.
function spray(sr,seed){
  const r=rng(seed);
  let next=0;
  const tail=stereo(round(sr*.32));
  return (bed,from)=>{
    const thread=stereo(sr+tail[0].length);
    for(let i=0;i<2;i++)thread[i].set(tail[i]);
    while(next<from+1){
      const roll=sin(2.21*next+1.5)*.27+.64+.13*sin(.915*next-.6);
      const n=round(sr*.085),a=new Float32Array(n);
      const pitch=r.range(2020,6300),size=r.range(.12,.54);
      const v=r.range(-.84,.84),range=r.range(6,15);
      burst(a,sr,r,0,.93,pitch,r.range(.0024,.0076),.00061);
      burst(a,sr,r,.0012,.47,pitch*.52,.012);
      if(r()<.38)burst(a,sr,r,r.range(.014,.027),.39,pitch*.94,.007);
      place(thread,round(sr*(next-from)),sr,a,v,range,.317*size*roll);
      next+=r.wait(35);
    }
    for(let ch=0;ch<2;ch++){
      for(let j=0;j<sr;j++)bed[ch][j]+=thread[ch][j];
      tail[ch].set(thread[ch].subarray(sr));
    }
  };
}

function rainField(sr,seed,report){
  const sky=forest(sr,seed),mist=spray(sr,seed+915),leaves=strand(sr,seed+64,'leaf',12);
  const roof=strand(sr,seed+873,'roof',4.3);
  const spill=round(sr*.28),tail=stereo(spill);
  let second=0;
  return function next(){
    const distant=stereo(sr),near=stereo(sr+spill);
    sky(distant);mist(distant,second);
    for(let ch=0;ch<2;ch++)near[ch].set(tail[ch]);
    leaves(near,second,second+1,report);
    roof(near,second,second+1,report);
    for(let ch=0;ch<2;ch++)tail[ch].set(near[ch].subarray(sr));
    second++;
    return {distant,near:[near[0].subarray(0,sr),near[1].subarray(0,sr)]};
  };
}

export const rainfall=rainField;

// A short, seamless window on the same showers as the mountain study.
// Only construct it when somebody turns the slip over.
export function rain(c,seed){
  const sr=24000,seconds=16;
  const b=c.createBuffer(2,seconds*sr,sr),field=rainField(sr,seed);
  for(let i=0;i<seconds;i++){
    const {distant,near}=field();
    for(let ch=0;ch<2;ch++){
      const dst=b.getChannelData(ch);
      for(let j=0;j<sr;j++)dst[i*sr+j]=1.16*distant[ch][j]+1.35*near[ch][j];
    }
  }
  return b;
}

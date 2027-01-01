import {rng} from '../../../src/audio/rng.js';
import {burst,mode,place} from '../rain.js';
import {axles,carLength,crossing,motion,waitTime} from './timetable.js';

const {max,min,round,exp,sin,cos,PI,sqrt,hypot,abs}=Math;
const tau=PI*2;
const ease=x=>x<=0?0:x>=1?1:x*x*(3-2*x);
const stereo=n=>[new Float32Array(n),new Float32Array(n)];

// Two imperfect reed resonances, a pressure ramp, and long, scattered returns
// off the valley. The first call is identical for an echo and a real arrival.
function hills(sr,r){
  const dur=2.14,call=new Float32Array(round(sr*2.48));
  let a=0,b=0,w=0;
  for(let i=0;i<call.length;i++){
    const t=i/sr;
    const f=ease(t/.31)*ease((dur-t)/.48);
    const v=r()-.5;
    w+=.037*(v-w);
    const air=.947+.054*f+.0017*sin(t*9.16)+w*.013;
    a+=tau*323.1*air/sr;b+=tau*405.8*(air+.0015*sin(t*6.7))/sr;
    const p=sin(a)+.32*sin(2*a+.3)+.099*sin(3*a+.8);
    const q=sin(b)+.27*sin(b*2)+.069*sin(b*3);
    call[i]=.033*f*(.86*p+.58*q+.64*w);
  }
  const result=stereo(round(sr*6.8));
  for(let j=0;j<39;j++){
    const d=j===0?0:r.range(.125,3.9);
    const level=j===0?.74:exp(-d*1.11)*r.range(.071,.28);
    const angle=j===0?.202:r.range(-.95,.95);
    const shift=round(sr*d);
    const lp=1-exp(-tau*(j?640:1160)/sr);
    let m=0;
    for(let i=0;i<call.length;i++){
      m+=lp*(call[i]-m);
      result[0][i+shift+round(16*(angle+1))]+=level*m*(1-.42*angle);
      result[1][i+shift+round(16*(1-angle))]+=level*m*(1+.42*angle);
    }
  }
  return result;
}
function joint(sr,r,strength){
  const a=new Float32Array(round(sr*.44));
  const f=r.range(.97,1.033);
  for(const [hz,amt,tail] of [[95,.103,.073],[158,.10,.054],[323,.086,.043],[548,.057,.042],[1068,.036,.041]]){
    mode(a,sr,0,hz*f,amt*strength,tail,-.013);
  }
  burst(a,sr,r,.003,.82*strength,2030,.019);
  burst(a,sr,r,.028,.52*strength,970,.043);
  return a;
}
function slide(sr,r,close){
  const a=new Float32Array(round(sr*1.95));
  burst(a,sr,r,.003,.65,2380,.28,.065);
  burst(a,sr,r,.016,.42,750,.45,.096);
  for(let j=0;j<28;j++){
    const t=j*.045+r.range(.008,.024);
    burst(a,sr,r,t,.051+.071*sin(PI*t/1.43),940,.07,.005);
  }
  for(let i=0;i<sr*1.52;i++){
    const t=i/sr,k=ease(t/.19)*ease((1.42-t)/.29);
    const p=tau*(128*t+26*t*t-13*t*t*t);
    a[i]+=k*(.023*sin(p)+.012*sin(2.07*p)+.011*sin(3.95*p));
  }
  const latch=close?1.41:1.345;
  mode(a,sr,latch,162,.069,.061);mode(a,sr,latch,272,.053,.069);
  burst(a,sr,r,latch,.74,1920,.019);burst(a,sr,r,latch+.02,.4,1490,.01);
  return a;
}
function impulses(sr,plan,r){
  const events=[{when:plan.call,pcm:hills(sr,r)}];
  if(plan.kind==='train'){
    function add(age,offset,source,level){
      const metre=hypot(3.9,offset),dir=.1+2.79/metre;
      const pair=stereo(source.length+round(sr*(.057+metre/343)));
      place(pair,0,sr,source,dir,metre,level);
      events.push({when:plan.stop+age,pcm:pair});
    }
    // Each axle strikes the same slightly irregular joints. Spacing follows
    // the changing speed and naturally opens out to silence at the platform.
    for(let j=-3;j<8;j++){
      const z=12.4*j+3.79+r.range(-.5,.5);
      for(const axle of axles){
        const age=crossing(z-axle);
        if(age<-17.5||age>waitTime+15)continue;
        const force=Math.sqrt(min(1,motion(age).speed/5.3));
        add(age,z,joint(sr,r,force),r.range(.59,.86));
      }
    }
    add(.88,9.86,slide(sr,r,false),.65);
    add(waitTime-2.49,9.86,slide(sr,r,true),.67);
    const brake=new Float32Array(round(sr*1.8));
    burst(brake,sr,r,0,.56,2640,.32,.034);
    burst(brake,sr,r,.11,.48,1060,.31,.067);
    add(-.32,8.72,brake,.66);
  }
  return events.map(({when,pcm})=>({n:round(sr*when),pcm}));
}

// Running gear and traction. The filters and phasors survive the buffer
// seam. Spatial distance is smallest between the leading and trailing bogies.
function rolling(sr,plan,r){
  const pole=hz=>1-exp(-tau*hz/sr);
  const a=pole(44),b=pole(140),c=pole(424),d=pole(1230),e=pole(2870);
  const scale=sqrt(sr/48000);
  let rumble=0,motor=0,body=0,track=0,wire=0,shadow=0,whir=0,scrub=0,pulse=0;
  const delay=new Float32Array(round(sr*.0217));let index=0;
  return ([l,right],start)=>{
    for(let j=0;j<l.length;j+=48){
      const t=(start+j)/sr,age=t-plan.stop;
      const {z,speed}=motion(age);
      const dist=hypot(4.1,max(0,z,-z-carLength));
      const close=(5/(2+dist))**.63;
      const dir=.17+.73*close;
      const v=min(1,speed*.19)**.59;
      const wash=ease((age+18.35)/4.6)*ease((waitTime+18.83-age)/7);
      const power=wash*close;
      const freq=tau*(48+speed*12.9)/sr;
      const brake=ease((age+4.4)/2.9)*ease(-age/.96);
      const brakeHz=tau*(633+26*speed+sin(2.12*age)*8)/sr;
      // A tiny wheel flat repeats once per circumference, with a second
      // bogie arriving slightly later. Let it excite the running gear.
      const wheel=tau*z/2.46;
      const hit=(.5+.5*cos(wheel))**12+.71*(.5+.5*cos(wheel+1.83))**9;
      const pit=.72+.09*sin(z*.57)+.078*sin(z*1.8)+hit*.34;
      const shade=1-exp(-tau*(401+2100*close)/sr);
      for(let i=j;i<min(l.length,j+48);i++){
        const x=r()*2-1;
        rumble+=a*(x-rumble);motor+=b*(x-motor);body+=c*(x-body);
        track+=d*(x-track);wire+=e*(x-wire);
        whir+=freq;scrub+=brakeHz;pulse+=tau*48.61/sr;
        const idle=.0038*(sin(pulse)+.69*sin(pulse*2.01)+.25*sin(pulse*3.07));
        const gear=.017*v*(sin(whir)+.63*sin(whir*2.018)+.44*sin(whir*3.1));
        const clank=v*hit*(.027*sin(pulse*3.1)+.019*sin(pulse*6.52)+.011*sin(pulse*10.73)+.081*(track-body));
        const rub=brake*(.019+.036*body)*(sin(scrub)+.31*sin(scrub*2.27));
        const roll=.98*(motor-rumble)+.18*(body-motor)+.058*(track-body)+.019*(wire-track);
        const out=power*(idle+rub+gear+clank+scale*pit*((.11+.81*v)*roll+.15*rumble));
        shadow+=shade*(out-shadow);
        const bounce=delay[index];
        delay[index]=shadow;index=(index+1)%delay.length;
        l[i]+=shadow*(1-.39*dir)+.228*bounce;
        right[i]+=out*(1+.19*dir)-.061*bounce;
      }
    }
  };
}
// Keep the one service in platform time. A pause can seek to a late
// reflection or a closing door without starting another train.
export function railway(c,plan,seed){
  if(!plan||plan.kind==='quiet')return null;
  const sr=24000,events=impulses(sr,plan,rng(seed+9001));
  const engine=plan.kind==='train'?rolling(sr,plan,rng(seed+2355)):null;
  const start=Math.floor(plan.call-1);
  const end=engine?Math.ceil(plan.leave+19):Math.ceil(plan.call+7);
  const buffer=c.createBuffer(2,(end-start)*sr,sr);
  const out=[buffer.getChannelData(0),buffer.getChannelData(1)];
  if(engine)engine(out,start*sr);
  for(const {n,pcm} of events){
    const first=n-start*sr,limit=min(pcm[0].length,buffer.length-first);
    for(let i=max(0,-first);i<limit;i++){
      out[0][first+i]+=pcm[0][i];out[1][first+i]+=pcm[1][i];
    }
  }
  return {buffer,start};
}

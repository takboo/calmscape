// Long breaths are different lengths on each bank. Local turbulence,
// bubbles, rustles and snapping bark are independent pressure impulses.
import {rng} from '../../src/audio/rng.js';
import {gain,filter,pan,route,target} from '../../src/audio/nodes.js';
import {PI,sin,exp,min,max,round,clamp} from './atelier.js';
import {burst,mode} from './rain.js';
import {railway} from './station/rail-audio.js';
import {visit,outOfTunnel,spanTime} from './station/timetable.js';

const sr=24000,pole=hz=>1-exp(-2*PI*hz/sr);
function texture(c,seed,n,side){
  const size=round(sr*(side?22.513:19.379));
  const b=c.createBuffer(1,size,sr);
  fieldNoise(seed,n,side,b.getChannelData(0),true);
  return b;
}
export function fieldNoise(seed,n,side,a,includeBasin=false){
  const size=a.length,r=rng(seed+side*47741+n*6211);
  const [base,body,leaf,froth]=[65,266,1120,4230].map(pole);
  let hum=0,low=0,mid=0,high=0,light=1,goal=1,at=0;
  for(let j=0;j<size;j++){
    const v=r()-.5;
    hum+=base*(v-hum);low+=body*(v-low);mid+=leaf*(v-mid);high+=froth*(v-high);
    if(j>=at){
      at=j+round(sr*r.range(.36,2.73));
      goal=r.range(.36,1.14);
    }
    light+=(goal-light)*.000071;
    if(n===4)a[j]=(.46+.54*light)*(.43*low+.1*(mid-low))+.091*(high-mid)*light**2;
    if(n===5)a[j]=(.82+.16*light)*(.91*(low-.56*hum)+.23*(mid-low)+.079*(high-mid));
    if(n===6)a[j]=(.34+.66*light)*(.61*hum+.29*low+.021*mid);
    if(n===7)a[j]=(.76+.24*light)*(.67*hum+.38*low+.032*mid);
  }
  if(n===4){
    // A shaken cluster carries on after the larger branch has stopped.
    for(let t=r.wait(.54);t<size/sr;t+=.31+r.wait(.61)){
      const scale=r.range(.091,.21);
      for(let j=0;j<86;j++){
        burst(a,sr,r,t+r.wait(3.9),scale*r(),r.range(426,3441),r.range(.013,.067),.007);
      }
    }
    // Water from a bamboo pipe fills the garden basin, pauses, then spills.
    if(includeBasin)for(let j=0;j<(side?2:1);j++){
      const t=1.61+side*4.97+j*10.58+r.range(-1.47,1.18);
      for(let q=0;q<7;q++){
        const d=t+r.wait(4),f=r.range(320,1083);
        burst(a,sr,r,d,r.range(.103,.195),f*2,.014);
        mode(a,sr,d+.007,f,q===0?.058:.024,r.range(.016,.042),.133);
      }
    }
  }
  if(n===5){
    for(let t=0;t<size/sr;t+=r.wait(114)){
      const f=r.range(211,711)+r()**3*1121;
      const strength=r.range(.004,.061)*(f>830?.54:1);
      mode(a,sr,t,f,strength,r.range(.007,.041),r.range(.017,.257));
      if(r()<.36)burst(a,sr,r,t+.008,.057,f*1.57,.017);
    }
  }
  if(n===6){
    for(let t=r.wait(3);t<size/sr;t+=.064+r.wait(2.93)){
      const pitch=r.range(500,4191),count=r()<.18?5:1;
      for(let j=0;j<count;j++){
        const u=t+j*r.range(.013,.061),pressure=.19+r()**2*.64;
        burst(a,sr,r,u,pressure,pitch,r.range(.0033,.011),.00012);
        mode(a,sr,u,pitch*.31,pressure*.113,.011,-.082);
        if(j>0)burst(a,sr,r,u+.025,.261,330,.049);
        if(j===4){
          burst(a,sr,r,u+.093,.38,483,.074);
          mode(a,sr,u+.099,r.range(87,144),.078,.073,-.15);
        }
      }
    }
  }
}

export function outdoors(c,seed,dest,loop,report,levels){
  const layers=new Map();
  const train=gain(c,0,dest),lowpass=filter(c,'lowpass',3710,.67);
  route(lowpass,train);
  const distant=gain(c,0,dest),distance=filter(c,'lowpass',1180,.51);
  route(distance,distant);
  const trains=new Set(),plan=visit(seed);
  let rail,started,scene=-1,fire=-1;
  function layer(n,at){
    const volume=gain(c,0,dest),tone=filter(c,'lowpass',4500,.64);
    route(tone,volume);
    if(levels?.field)route(levels.field(n),tone);
    else for(const side of [0,1]){
      const data=loop(c,texture(c,seed,n,side));
      const field=new AudioBufferSourceNode(c,{...data,loop:true});
      route(field,pan(c,side?.61:-.67,tone));field.start(at);
    }
    layers.set(n,{volume:volume.gain,tone:tone.frequency});
  }
  // When the context sleeps the train keeps going. Resume from the same
  // instant as the picture. Hearing a late echo does not cause a new call.
  function align(epoch,at){
    for(const s of trains)s.stop(at);
    trains.clear();
    if(!rail)return;
    const clip=(when,duration,bus)=>{
      const skip=max(0,at-when);
      if(skip>=duration)return;
      const node=new AudioBufferSourceNode(c,{buffer:rail.buffer});
      trains.add(node);
      route(node,bus);
      node.onended=()=>{node.disconnect();trains.delete(node)};
      node.start(max(at,when),skip,duration-skip);
    };
    clip(started-epoch+rail.start,rail.buffer.duration,lowpass);
    if(plan.kind==='train'){
      const when=started-epoch+plan.leave+outOfTunnel-1.5;
      const fade=gain(c,1,distance);
      target(fade.gain,0,max(at,when+spanTime-1),.74);
      clip(when,spanTime+2.78,fade);
    }
  }
  function mix(m,at,epoch){
    const n=m.scene,heat=m.fire??.49;
    const brook=n===5&&levels?.creek!=null;
    if((n===3||n===4||brook)&&started==null&&m.hills!=null){
      started=m.hills;
      rail=railway(c,plan,seed);
      if(rail){
        align(epoch,at);
        report(plan.kind,started+plan.call);
      }
    }
    if(scene===n&&!(n===6&&fire!==heat))return;
    if(n>=4&&n<=7&&!brook&&!layers.has(n))layer(n,at);
    const tau=scene<0?.015:.328;
    if(n!==scene){
      target(train.gain,n===3?(levels?.platform??1.18):0,at,tau);
      target(distant.gain,n===4?(levels?.garden??.263):brook?levels.creek:0,at,tau);
      if(levels?.creek!=null)target(distance.frequency,brook?635:1180,at,.2);
    }
    for(const [id,{volume,tone}] of layers){
      const active=n===id;
      if(!active&&scene!==id)continue;
      const a=[.54,.521,.204+.85*heat,.152][id-4];
      target(volume,active?a:0,at,id===6&&active?.176:tau);
      if(id===6)target(tone,783+heat*4682,at,.223);
    }
    scene=n;fire=heat;
  }
  return {mix,align};
}

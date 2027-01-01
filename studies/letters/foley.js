// Short material sounds. Generate one mono pressure field at a fixed rate,
// then place it in the current room. No oscillator shares the music bus.
import {rng,tau,round,exp,min,max,sin,smooth} from './atelier.js';
const sr=24000;
export const shipPitch=117.08;
const pole=hz=>1-exp(-tau*hz/sr);

function burst(a,r,delay,amount,hz,tail,attack=.00048){
  const start=round(delay*sr),end=min(a.length,start+round(tail*sr*6));
  const lp=pole(hz),hp=pole(hz*.26);
  const decay=exp(-1/(sr*tail)),startRate=exp(-1/(sr*attack));
  let low=0,band=0,high=0,rest=1,env=amount;
  for(let i=start;i<end;i++){
    const v=r()*2-1;
    low+=lp*(v-low);band+=lp*(low-band);high+=hp*(band-high);
    a[i]+=(band-high)*env*(1-rest);
    rest*=startRate;env*=decay;
  }
}
function mode(a,delay,freq,amount,tail,bend=0){
  const start=round(delay*sr),end=min(a.length,start+round(sr*tail*7));
  let phase=0,step=tau*freq/sr;
  const decay=exp(-1/(sr*tail)),glide=step*bend/(sr*tail);
  const attack=pole(550);
  let envelope=0;
  for(let i=start;i<end;i++){
    envelope+=attack*(amount-envelope);
    a[i]+=envelope*sin(phase);
    phase+=step;step+=glide;amount*=decay;
  }
}


// Two slightly mismatched reeds, a breath of air before they speak, and a
// loss of pressure on release. The hillside returns the same call.
function whistle(r){
  const a=new Float32Array(sr*4.8);
  let p=0,q=0,e=0,n=0;
  for(let i=0;i<sr*2.94;i++){
    const t=i/sr;
    n+=.019*(r(-1,1)-n);
    const breath=smooth(t/.19)*exp(-1.09*max(0,t-1.02));
    const pressure=(1-exp(-6.7*t))*exp(-3.18*max(0,t-1.04));
    const f=shipPitch+1.26*pressure-.87*t+.12*sin(t*16.5)+n*2;
    p+=tau*f/sr;
    q+=tau*(f*2.019+.07*sin(t*22))/sr;
    const lip=sin(p)+.43*sin(2*p+.16)+.18*sin(3*p+1)+.093*sin(5*p)+.04*sin(7*p-.71);
    e+=.16*(r(-1,1)-e);
    a[i]=.068*pressure*(lip+.39*sin(q)+.072*sin(q*2)+.037*sin(q*3)+.048*n)+.0034*breath*e;
  }
  for(let j=0;j<6;j++){
    const back=round(sr*([.821,.877,.931,1.221,1.37,1.59][j]+r(.0,.009)));
    let l=0;const k=r(.034,.099)*(j===0?2.24:1);
    for(let i=0;i<sr*3;i++){
      l+=.085*(a[i]-l);
      a[i+back]+=l*k;
    }
  }
  return a;
}

function packet(kind,r){
  if(kind==='horn')return whistle(r);
  const d={bell:4.6,hull:2.9,lap:1.74,creak:1.17,slide:.71,shut:.45,cloth:.65,
    paper:.62,lamp:.25,wipe:.43,knock:.28,drip:.39,china:1.09,pool:.96,coal:.78,
    sand:.2,sweep:1.21,reed:.64,step:.56};
  const a=new Float32Array(round(sr*d[kind]));
  const rub=(...args)=>burst(a,r,...args);
  const ring=(...args)=>mode(a,...args);
  if(kind==='bell'){
    const f=r(1227,1254);
    ring(0,f,.067,.56);ring(.003,f+2.63,.029,.49);
    ring(0,f*2.618,.022,.168);ring(0,f*4.234,.008,.113);
    rub(0,.24,2910,.013);ring(.015,f*.476,.007,.05);
  }else if(kind==='hull'){
    rub(0,.49,181,.26,.14);rub(.216,.095,490,.22,.054);
    ring(.117,81.7,.026,.64,-.026);ring(.13,133.43,.018,.47,-.01);
    ring(.29,227,.007,.29,-.004);
  }else if(kind==='lap'){
    // A slosh against the timber. The larger bubbles sound first.
    rub(0,.399,288,.316,.066);rub(.247,.18,678,.27,.043);
    for(let i=0;i<29;i++){
      const u=r()**1.5,t=.085+u*.89,f=r(180,680)*(1+.52*u);
      ring(t,f,r(.003,.0141),r(.012,.056),r(.026,.18));
      rub(t,.074,f*2,r(.016,.044));
    }
  }else if(kind==='creak'){
    for(let i=0;i<9;i++){
      const t=i*.033+r(.002,.013);
      ring(t,126+r(-12,14)+3*i,r(.002,.008),.041,.07);
      rub(t,r(.026,.17),r(164,594),.029,.0011);
    }
  }else if(kind==='slide'){
    rub(0,.48,426,.142,.062);rub(.066,.16,1287,.11,.024);
    for(let i=0;i<7;i++)ring(.053+i*.021,192+13*i,.0034,.038);
  }else if(kind==='lamp'){
    rub(0,.39,1430,.012);rub(.041,.24,2300,.008);ring(.044,653,.011,.017);
  }else if(kind==='shut'){
    rub(0,.81,274,.037);rub(.023,.22,710,.029);
    ring(.002,172,.041,.038);ring(.002,316,.019,.026);
  }else if(kind==='paper'){
    rub(0,.17,2573,.068,.021);rub(.085,.15,3564,.046,.011);rub(.21,.091,1060,.043);
  }else if(kind==='cloth'){
    rub(0,.21,1030,.131,.043);rub(.068,.089,3240,.107,.027);
  }else if(kind==='knock'){
    rub(0,.4,1850,.006);rub(.017,.36,520,.015);
    for(const [freq,amp] of [[184,.051],[291,.049],[417,.043],[742,.019],[1161,.01]])ring(.001,freq,amp,.024);
  }else if(kind==='drip'||kind==='pool'){
    const near=kind==='pool';
    rub(0,near?.21:.18,near?724:1700,.016);
    if(near)rub(.046,.164,670,.137,.053);
    for(let j=0;j<(near?19:4);j++){
      const d=near?r()**1.8*.38:r(.004,.047),f=r(451,1467)+d*486;
      ring(d,f,r(.002,.019),r(.009,.046),r(.036,.31));
      rub(d,.055,f,r(.003,.023));
    }
  }else if(kind==='china'){
    rub(.002,.181,1770,.014);rub(.043,.129,1320,.067,.031);
    for(const v of [0,1.77]){
      ring(.014,917+v,.017,.173);ring(.014,2311+v,.008,.084);
    }
  }else if(kind==='coal'){
    rub(0,.229,424,.103);rub(.027,.15,1030,.069);
    for(let i=0;i<11;i++)rub(r(.01,.34),r(.019,.21),r(306,2791),r(.002,.011));
  }else if(kind==='sand'){
    // Each short patch contains a bed of friction and a handful of
    // individual grains. Sine windows share power between neighbours.
    rub(0,.054,r(816,1361),.33,.014);
    rub(.006,.019,r(1926,3110),.22,.031);
    for(let j=0;j<77;j++)rub(r(0,d.sand),r(.008,.041),r(710,3829),r(.0009,.0046));
    for(let i=0;i<a.length;i++)a[i]*=sin(Math.PI*i/(a.length-1));
  }else if(kind==='sweep'){
    const dur=.68;
    rub(0,.104,1171,dur*.52,.036);
    for(let j=0;j<321;j++){
      const t=r(0,dur);
      rub(t,r(.009,.078)*sin(Math.PI*t/dur),r(870,4682),r(.0013,.0082));
    }
  }else if(kind==='reed'){
    for(let j=0;j<8;j++){
      const t=j*.041+r(0,.018),w=1-j*.087;
      rub(t,.164*w,946,.013);
      ring(t,r(260,377),.018*w,.023,-.07);
    }
  }else if(kind==='step'){
    rub(.001,.26,283,.043);rub(.028,.064,1679,.037);rub(.074,.032,2294,.043);
  }else if(kind==='wipe'){
    rub(0,.172,1124,.095,.037);rub(.051,.059,3207,.059,.029);
  }
  return a;
}

export function materials(c,seed){
  const cache=new Map();
  return (kind,variant=0)=>{
    const key=kind+variant;
    if(!cache.has(key)){
      let n=seed;for(const ch of key)n=Math.imul(n,31)+ch.charCodeAt(0)|0;
      const a=packet(kind,rng(n));
      const b=c.createBuffer(1,a.length,sr);b.copyToChannel(a,0);cache.set(key,b);
    }
    return cache.get(key);
  };
}

// Never align the two loops. Split low swells and high spray again at the
// listener so that a pane can dull one without erasing the other.
export function seaBed(c,seed,seconds){
  const b=c.createBuffer(1,round(seconds*sr),sr);
  seaNoise(seed,b.getChannelData(0));
  return b;
}
export function seaNoise(seed,a){
  const r=rng(seed);
  let floor=0,low=0,middle=0,edge=0;
  for(let i=0;i<a.length;i++){
    const v=r(-1,1);
    floor+=.013*(v-floor);low+=.061*(v-low);middle+=.23*(v-middle);edge+=.72*(v-edge);
    a[i]=1.08*(low-floor)+.26*(middle-low)+.072*(edge-middle)+.017*(v-edge);
  }
}

import {rng} from '../../src/audio/rng.js';
import {burst,mode} from '../letters/rain.js';
import {dew,waterPan} from './brook.js';

const sr=24000,span=4,join=.5;
const {min,max,round,floor,cos,sin,PI}=Math;
const stereo=n=>[new Float32Array(n),new Float32Array(n)];
function plop(n){
  const r=rng(n*293+3909),a=new Float32Array(sr*.63);
  const f=r.range(348,563);
  burst(a,sr,r,0,.29,1284,.032,.0019);
  mode(a,sr,.002,f*.47,.132,.033,-.088);
  mode(a,sr,.008,f,.175,.027,.185);
  mode(a,sr,.041,f*1.38,.083,.015,.127);
  for(let j=0;j<6;j++){
    const t=.027+r.wait(24);
    mode(a,sr,t,f*r.range(.74,3.64),.043,r.range(.003,.014),.113);
    burst(a,sr,r,t,.071,r.range(1280,3100),.011);
  }
  return a;
}
export function droplet(c,n){
  const a=plop(n),b=c.createBuffer(1,a.length,sr);
  b.copyToChannel(a,0);return b;
}

// The deeper channel is shared. Each ear also hears its own bank of
// pebbles and a quieter, delayed trace of the opposite bank. Changes of
// current take much longer than one buffer and have no repeat point.
function bank(){
  let floor=0,bass=0,mid=0,high=0,silk=0;
  return (x,flow,foam)=>{
    floor+=.016*(x-floor);bass+=.068*(x-bass);mid+=.207*(x-mid);
    high+=.536*(x-high);silk+=.59*(high-silk);
    return flow*(.348*(bass-floor)+.14*(mid-bass)+.063*foam*(silk-mid));
  };
}
function run(seed,i){
  const r=rng(seed+34361*i+60139);
  const start=span*i,n=round((span+join)*sr),[l,rh]=stereo(n);
  const west=bank(),east=bank(),p=seed%227;
  let a=1,b=1,foam=1;
  for(let j=0;j<n;j++){
    if(j%96===0){
      const t=start+j/sr;
      const flow=.918+.143*sin(.372*t+p)+.087*cos(.119*t+.71*p)+.079*sin(1.17*t);
      const drift=.127*sin(.214*t+.63*p)+.061*cos(1.63*t);
      a=flow+drift;b=flow-drift;
      foam=.91+.217*sin(.819*t-1.37)+.136*cos(2.04*t);
    }
    const both=(r()-.5)*.636;
    l[j]=west(both+.83*(r()-.5),a,foam);
    rh[j]=east(both+.83*(r()-.5),b,foam);
  }
  for(const bank of [l,rh]){
    // Small air pockets under a broken sheet of water. Most are only
    // audible together. A stone sometimes splits off a larger one.
    for(let t=r.wait(53);t<span+join;t+=.001+r.wait(61)){
      const f=r.range(192,647)+r()**3*930;
      const v=r.range(.005,.032)*(f>780?.46:1);
      mode(bank,sr,t,f,v,r.range(.006,.028),r.range(.042,.262));
      if(r()<.3)burst(bank,sr,r,t,v*1.4,f*2,.014);
    }
    for(let t=r.wait(1.47);t<span+join;t+=.19+r.wait(1.48)){
      const size=r.range(.64,1.25),f=r.range(247,672)/size;
      for(let j=0;j<10;j++){
        const dt=t+r.wait(9),gain=r.range(.009,.038)*size;
        mode(bank,sr,dt,f*r.range(.85,1.63),gain,r.range(.012,.036),r.range(.05,.16));
        burst(bank,sr,r,dt,gain*1.23,r.range(412,2885),.014);
      }
    }
  }
  for(let j=n-1;j>=0;j--){
    if(j>=540)l[j]+=.124*rh[j-540];
    if(j>=413)rh[j]+=.136*l[j-413];
  }
  return [l,rh];
}

// Adjacent reaches overlap with equal power. Seeking, resizing the refill
// window and rendering offline all produce the same samples at a world date.
export function rolling(c,generate,impulses){
  const cache=new Map();
  const fade=round(join*sr),edge=span*sr;
  function reach(i){
    const ears=generate(i,edge+fade);
    for(let j=0;j<fade;j++){
      const u=sin(.5*PI*j/fade),v=cos(.5*PI*j/fade);
      for(const ear of ears){ear[j]*=u;ear[j+edge]*=v}
    }
    return ears;
  }
  return function water(from,duration){
    const n=round(sr*duration),b=c.createBuffer(2,n,sr);
    const ears=[b.getChannelData(0),b.getChannelData(1)];
    function add(a,k,offset,v){
      const dst=ears[k],end=min(n,offset+a.length);
      for(let j=max(0,offset);j<end;j++)dst[j]+=v*a[j-offset];
    }
    for(let i=floor((from-join)/span);span*i<from+duration;i++){
      if(!cache.has(i))cache.set(i,reach(i));
      if(cache.size>2)cache.delete(cache.keys().next().value);
      const tile=cache.get(i),offset=round((span*i-from)*sr);
      for(const k of [0,1])add(tile[k],k,offset,1);
    }
    impulses?.(from,from+duration,add);
    return b;
  };
}
export function streambed(c,seed){
  return rolling(c,i=>run(seed,i),(from,to,add)=>{
    for(const d of dew(seed,from-.64,to)){
      const v=waterPan(d.right?.86:.232),a=plop(d.n),offset=round((d.t-from)*sr);
      add(a,0,offset,.66*cos((1+v)*PI/4));add(a,1,offset,.66*sin((1+v)*PI/4));
    }
  });
}

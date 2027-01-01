import {rng} from '../../src/audio/rng.js';
import {seaNoise} from '../letters/foley.js';
import {fieldNoise} from '../letters/fields.js';
import {firelight} from '../letters/weather.js';
import {mode,burst} from '../letters/rain.js';
import {rolling} from './streambed.js';
import {sparks} from './signals.js';

const sr=24000;
const {PI,cos,sin,round,floor,max}=Math;

// Time belongs to the room. A cut between render buffers must never chop
// off the tail of a spill or fire a second copy of a crack in the wood.
function basin(seed,from,to,play){
  for(let i=max(0,floor((from-2)/11));11*i<to;i++){
    const r=rng(seed+38271*i+729);
    const t=11*i+r.range(1.19,7.91);
    if(t+2<from||t>=to||r()<.11)continue;
    const a=new Float32Array(2*sr);
    for(let q=0;q<8;q++){
      const d=q?r.wait(5):0,f=r.range(320,1083);
      burst(a,sr,r,d,r.range(.103,.195),f*2,.014);
      mode(a,sr,d+.007,f,q===0?.069:.032,r.range(.016,.042),.133);
    }
    play(a,t,r.range(.27,.54),.87);
  }
}
function hearth(seed,from,to,play){
  for(const {t,x,weight,index} of sparks(seed,from-.81,to)){
    const r=rng(seed+179*index+73261),a=new Float32Array(round(.81*sr));
    // A dry split, then the small movements in the bed of ash.
    burst(a,sr,r,0,.47,2431,.006,.00021);
    burst(a,sr,r,.019,.42,721,.052);
    mode(a,sr,.024,r.range(112,157),.068,.085,-.17);
    for(let j=0;j<7;j++)burst(a,sr,r,.035+r.wait(12),r.range(.09,.3),r.range(370,2613),.009);
    play(a,t,x,.89*weight);
  }
}

// The three coastal views share both channels of one running sea. Inland,
// the two ears receive a little of the opposite wall of the room as well.
export function terrain(c,seed,scene){
  return rolling(c,(i,size)=>{
    const banks=[new Float32Array(size),new Float32Array(size)];
    const salt=seed+i*124231;
    if(scene===0){
      for(const j of [0,1])seaNoise(salt+47831+37*j,banks[j]);
      return banks;
    }
    for(const j of [0,1])fieldNoise(salt,scene,j,banks[j]);
    const [l,r]=banks;
    let air=1;
    for(let j=0;j<size;j++){
      if(!(j%96)){
        const t=i*4+j/sr;
        if(scene===4)air=.93+.133*sin(t*.312)+.108*cos(t*.072);
        if(scene===6)air=.68+.27*firelight(t,1);
        if(scene===7)air=.87+.11*sin(t*.17)+.12*cos(t*.036);
      }
      const a=l[j],b=r[j];
      l[j]=air*(.963*a+.301*b);
      r[j]=air*(.256*a+.953*b);
    }
    return banks;
  },(from,to,add)=>{
    function play(a,t,x,v){
      const pos=round((t-from)*sr);
      add(a,0,pos,v*cos((1+x)*PI/4));
      add(a,1,pos,v*sin((1+x)*PI/4));
    }
    if(scene===4)basin(seed,from,to,play);
    if(scene===6)hearth(seed,from,to,play);
  });
}

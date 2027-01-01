import {weather,breeze} from '../letters/station/weather.js';
import {platform} from '../letters/station/view.js';
import {camera} from '../letters/tide.js';

// Like the station, advance on 120 Hz ticks. A closed tab need not paint
// intermediate frames. The plaque has its own stream, independent of the roof.
export const roofSeed=seed=>(76070+seed)>>>0;
export function advanceRoof(s,age){
  let ticks=Math.floor(Math.max(0,age)*120)-Math.round(s.t*120);
  for(;ticks>=120;ticks-=120)s.tick(1);
  // 31/120*120 rounds up slightly. A ceil inside weather.tick would add
  // a spurious substep on some frames, changing which impact we hear.
  for(;ticks>0;ticks--)s.tick(1/120);
}

export function wetSeason(seed){
  const drops=[];
  const sim=weather(platform(camera(1600,1000)),(kind,x,strength,t,distance)=>{
    if(kind==='water')drops.push({x,strength,t,distance});
  },roofSeed(seed));
  return function between(from,to){
    advanceRoof(sim,to+.02);
    // Discard past drops. Keep the first few seconds separately for the
    // correspondence, and a little history for the next musical breath.
    if(drops.length>840){
      const k=drops.findIndex(d=>d.t>=to-400);
      if(k>0)drops.splice(0,k);
    }
    return drops.filter(d=>d.t>=from&&d.t<to);
  };
}

// Look for a space and then a close pair among real drops. Keep the intervals
// in integer ticks on the back of a letter. No train time or journey seed.
export function triplet(drops){
  let best;
  for(let i=0;i<drops.length;i++){
    const a=drops[i];
    for(let j=i+1;j<drops.length&&drops[j].t-a.t<2.22;j++){
      const b=drops[j],x=Math.round(120*(b.t-a.t));
      if(x<72)continue;
      for(let k=j+1;k<drops.length&&drops[k].t-b.t<1.45;k++){
        const c=drops[k],y=Math.round(120*(c.t-b.t));
        if(y<30||y>=x)continue;
        const loss=Math.abs(x-158)+Math.abs(y-68)+Math.max(0,breeze(a.t)-.46)*57+
          (a.t<4.45?85:0)+(k-i-2)*3;
        if(!best||loss<best.loss)best={t:a.t,beats:[x,y],loss};
      }
    }
  }
  return best;
}
export function souvenir(seed){
  return triplet(wetSeason(seed)(0,10.64));
}

export function validBeats(pair){
  return Array.isArray(pair)&&pair.length===2&&pair.every(Number.isInteger)&&
    pair[0]>=72&&pair[0]<=267&&pair[1]>=30&&pair[1]<=174&&pair[0]>pair[1];
}

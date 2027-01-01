import {rng} from '../../src/audio/rng.js';
import {noise} from './atelier.js';

const {sin,cos,PI}=Math;
const cap=x=>Math.max(0,Math.min(1,x));

export function firelight(t,v){
  return (.21+v*.82)*(.948+.07*sin(8.8*t)*cos(1.26*t)+.151*noise(t*7,1)+.07*noise(t*13,3));
}

// Use the same damped pendulum for air pressure and a hand release. Integrate
// the preceding three periods from the wind field, so seeking needs no history.
export const pendulum={frequency:11,damping:2.05};
const response=Array.from({length:47},(_,i)=>{
  const phase=(i+1)*2*PI/16,age=phase/pendulum.frequency;
  return {age,weight:Math.exp(-pendulum.damping*age)*sin(phase)};
});
const dc=response.reduce((sum,p)=>sum+p.weight,0);
const tag=1.18;
function deflection(t,at){
  let angle=0;
  for(const {age,weight} of response){
    const a=t-age,v=at(tag+age);
    const load=.26*v+.218*v*v;
    const flutter=.031*sin(a*2.88-1.02)+.018*cos(a*4.35)+.031*v*sin(a*7.41);
    angle+=weight*(load+flutter);
  }
  return angle/dc;
}

// One clock, measured at the right of the porch. Positive travel is downwind.
// Compact support leaves a quiet margin on both sides of each seeded interval.
export function seaBreeze(t){
  const i=Math.floor((t+6)/22),roll=rng(0x715de1+i);
  const age=t-22*i-(i?roll.range(1.4,8.6):5.25);
  const power=i?roll.range(.37,.84):.79;
  const rise=roll.range(1.15,1.65),fall=roll.range(1.9,2.66);
  const crest=a=>Math.abs(a)>=1?0:.5+.5*cos(PI*a);
  function gust(travel){
    const a=age-travel;
    return power*(crest(a/(a<0?rise:fall))+.31*crest((a-2.65)/1.42));
  }
  function at(travel){
    const a=t-travel;
    return cap(.19+.066*sin(a*.84+.4)+.045*cos(a*1.53)+.025*sin(a*.43)+gust(travel));
  }
  const paper=at(tag),cloth=at(0),sail=deflection(t,at);
  return {gust,at,cloth,paper,sail,ear:at(.64),overSea:age>-6.5&&age<5.1};
}

// Nearer wavelets get wider and farther apart. The gap to the horizon is
// proportional to inverse distance on a level plane. The wind blows diagonally.
export function arrival(u,d){
  return -.87-2.84*(1-d)/(1+1.22*d)-.98*(u-.46)+.12*sin(13*u+7*d);
}

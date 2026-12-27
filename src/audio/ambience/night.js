import {filter,gain,osc,pan,target} from '../nodes.js';
export function night(c,noise,dest,r) {
  const voices=Array.from({length:6},()=>{
    const lp=filter(c,'lowpass',5000),g=gain(c,0,lp);
    lp.connect(pan(c,r.range(-.9,.9),dest));osc(c,'sine',r.range(4200,5200),g);
    return {lp,g,next:r(),distance:r.range(.4,1)};
  });
  return {update(s,t,tau=.15){for(const v of voices) target(v.lp.frequency,6800-3400*s.distance*v.distance,t,tau);},
    schedule(a,b,s){for(const v of voices.slice(0,3+Math.round(s.population*3))) {
      v.next=Math.max(a,v.next);while(v.next<b) {
        const count=r.int(3,5);
        for(let i=0;i<count;i++){
          const t=v.next+i*.031;
          target(v.g.gain,.02512*v.distance*(1-.65*s.distance),t,.002);
          target(v.g.gain,0,t+.015,.0025);
        }
        v.next+=r.range(.4,1.2);
      }
    }}};
}

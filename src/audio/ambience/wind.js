import {filter,gain,pan,target} from '../nodes.js';
export function wind(c,noise,dest,r) {
  const sides=[-.85,.85].map(p=>{
    const g=gain(c,.4,pan(c,p,dest)),bp=filter(c,'bandpass',450,1.2);
    noise.pink.connect(bp).connect(g);
    return {g,bp,next:0,position:r()};
  });
  return {schedule(a,b,s){for(const side of sides) {
    side.next=Math.max(side.next,a);
    while(side.next<b) {
      side.position=Math.max(0,Math.min(1,side.position+r.range(-.5,.5)));
      const x=side.position,gust=r.range(2.5,10);
      target(side.bp.frequency,250+850*(.55*x+.45*s.pitch),side.next,gust/4);
      target(side.bp.Q,.8+2.2*s.pitch,side.next,.15);
      target(side.g.gain,(.2+.8*x)*s.intensity,side.next,gust/4);side.next+=gust;
    }
  }}};
}

// A filmed hand and an offline ear apply the same gestures. The drawing,
// weather and the service timetable belong to the normal instrument.
import {arrive,letGo,stroke} from '../tide.js';
import {disturb,rake,sand,steam,pressure} from '../journey.js';
import {platform} from '../station/view.js';

export function apply(s,L,t,changes){
  const {finger,kick,trace,plaque,puddle,tea,pool,release,...rest}=changes;
  if(rest.scene!=null)arrive(s,rest.scene,t);
  Object.assign(s,rest);
  if(finger)stroke(s,t,...finger);
  if(kick)letGo(s,t,kick);
  if(plaque)s.platform?.release(0,true,plaque);
  if(puddle&&s.platform){
    const {hy,eye}=platform(L),x=puddle[0]*L.W,y=puddle[1]*L.H;
    s.platform.ripple(x,y,Math.max(1,(y-hy)/eye),1.61);
  }
  if(tea)steam(s,t,tea);
  if(pool){
    const [u,v]=pool;
    disturb(s,t,u,v);s.lure={t,u,v};
  }
  if(release&&s.lure)s.lure.left=t;
  if(trace){
    const {x,y,w,h}=sand(L);
    return rake(s,L,x+w*trace[0],y+h*trace[1],trace[2])?pressure(s,t):0;
  }
}

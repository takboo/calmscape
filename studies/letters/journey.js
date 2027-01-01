// Landmarks in paper coordinates, shared between the drawing and the hand.
// A new window size never changes where a trace was left in the sand.
import {clamp,min,max,lerp,smooth,sin,cos,rng} from './atelier.js';

export function replyPose(L){
  const {W,H,seat,radio:[x,,s],cards:[a,,b]}=L;
  const size=clamp((a-126*b-x-123*s)/325,.2,1.13);
  if(size<.52)return [W*.343,H*.954,W*.194,min(W*.103,H*.068),-.096];
  const middle=(x+125*s+a-120*b)/2;
  return [middle-56*size,seat-51*size,179*size,83*size,-.164];
}
export function cup({W,seat,k,q}){
  return [W*(.875+.008*q),seat-k*12,k*(1+.04*q)];
}
export function hearth({W,H,q,k}){
  return [W*(.301+.092*q),H*(.6+.036*q),min(W*(.00112-.000068*q),.00112*H)];
}
export function sand({W,H,q}){
  return {x:W*(.089-.034*q),y:H*(.184+.02*q),w:W*(.822+.068*q),h:H*(.513-.013*q)};
}
export function pebble(L){
  const {x,y,w,h}=sand(L);
  return [x+.794*w,y+.767*h,min(w*.084,h*.164)];
}

export const fallTime=4.43;
export function drift(s,t){
  if(s.leaf?.stream==null)return null;
  const elapsed=t-s.leaf.stream;
  const u=.15+elapsed/34;
  if(u>=1)return null;
  if(s.still)return .41;
  return elapsed<0?null:u;
}
export function steam(s,t,side=1){
  // The sprig can only lose one leaf. It travels on as a bookmark.
  s.stir={t,side};
  if(!s.leaf)s.leaf={t,side};
}
export function disturb(s,t,u,v){
  if(s.ripples.length>15)s.ripples.shift();
  s.ripples.push({t,u,v});
}
export function rake(s,L,x,y,begin=false){
  const box=sand(L);
  const u=(x-box.x)/box.w,v=(y-box.y)/box.h;
  if(u<0||v<0||u>1||v>1){s.broken=true;return false}
  const path=s.furrows.at(-1);
  if(!begin&&!s.broken&&path){
    if(Math.hypot((path.at(-2)-u)*box.w,(path.at(-1)-v)*box.h)<2.6)return false;
    path.push(u,v);
  }else s.furrows.push([u,v]);
  s.broken=false;s.imprint++;
  return true;
}
// Measure speed on the tray itself. A bigger screen does not make a
// louder scratch. The first few grains yield softly under the fingertip.
export function pressure(s,t){
  const path=s.furrows.at(-1),dt=t-s.lastMark;
  s.lastMark=t;
  if(path.length<4||!(dt>0))return .21;
  const speed=Math.hypot(path.at(-2)-path.at(-4),.47*(path.at(-1)-path.at(-3)))/max(dt,.008);
  return .185+.439*smooth(speed/.33);
}
export function levelSand(s){
  s.furrows=[];s.imprint++;s.broken=false;
}
export function musicHere(s){
  if(s.pin!=null)return s.pin;
  return s.scene===7&&!s.furrows?.length?null:s.scene;
}
export function cord({W,H,k},height){
  return [W*.852,H*(.677-height*.512),k];
}

// Someone has their own walk home. The blind only changes what we see.
// At most one crossing on this visit. The promise is never stored.
export function passer(seed){
  const r=rng(73271+seed);
  return r()>.42?r(22,78):null;
}
const walkTime=18.4,steps=29;
export function walk(s,t){
  if(s.alley==null||s.visitor==null)return null;
  const u=(t-s.alley-s.visitor)/walkTime;
  if(u<0||u>1)return null;
  const step=u*Math.PI*steps;
  return {u,x:lerp(.425,.823,u**1.44),y:lerp(.506,.7,u**1.8),
    size:.39+.95*u*u,step,bob:1.84*cos(step*2),opacity:smooth(u*8)*smooth((1-u)*9)};
}

// The front foot meets the wet stone whenever its vertical motion stops.
// Sound crosses the lane after the heel has landed.
export function footfalls(s){
  if(s.alley==null||s.visitor==null)return [];
  return Array.from({length:steps},(_,i)=>{
    const time=s.alley+s.visitor+walkTime*(i+.5)/steps,p=walk(s,time);
    return {time:time+(.061-.045*p.u),x:p.x,level:p.opacity*p.size**1.47};
  });
}

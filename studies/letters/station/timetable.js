// Only the visit chooses a service. Neither elapsed time, taps, style nor
// playback state can promote a distant call into an arrival.
import {clamp,rng,smooth} from '../atelier.js';
export const carLength=17.6;
export const stopAt=7.38;
export const braking=16.2;
export const waitTime=9.6;
export const lead=5.3;
const decel=2*(75-stopAt)/(braking*braking);
const accel=.594;
export function visit(seed){
  const r=rng(seed),x=r(),kind=x<.47?'quiet':x<.72?'echo':'train';
  const call=r(15,78),enter=call+lead,stop=enter+braking,leave=stop+waitTime;
  return Object.freeze({seed,kind,call,enter,stop,leave});
}
// Positive z runs back along the track. The front bogie and the sound
// source share this trajectory even when a portrait view crops the car.
export function motion(age){
  const before=Math.max(0,-age),after=Math.max(0,age-waitTime);
  const coast=Math.max(0,after-12),roll=after-coast;
  const z=stopAt+.5*decel*before*before-accel*roll*(.5*roll+coast);
  return {z,speed:before*decel+roll*accel};
}
export const axles=[1.92,4.05,13.55,15.68];
export function crossing(front){
  if(front>=stopAt)return -Math.sqrt(2*(front-stopAt)/decel);
  const b=Math.sqrt(2*(stopAt-front)/accel);
  return waitTime+(b<=12?b:12+(b*b-144)/24);
}
export function wake(state,delay=0){
  if(!state)return 0;
  const {z,speed}=motion(state.age-delay),back=z+carLength;
  const inlet=Math.exp(-.5*((z-.9)/1.78)**2);
  const outlet=Math.exp(-.5*((back-.74)/2.17)**2);
  const side=smooth((3.2-z)/4)*smooth((back+2.1)/3);
  const impulse=.89*inlet+.74*outlet+.22*side*(1+.34*Math.cos(2.61*z));
  return clamp(speed/3.95)*impulse*smooth((back+4.32)/3.3);
}
export function passage(plan,t){
  if(plan?.kind!=='train'||t<plan.call+3.18||t>plan.leave+10.95)return null;
  const age=t-plan.stop,{z,speed}=motion(age);
  return {z,speed,age,
    clear:age<waitTime+8.96,
    doors:smooth((age-.88)/1.41)*smooth((waitTime-age-1.02)/1.47),
    mist:smooth((t-plan.enter-.74)/3.88),
    lamps:smooth((t-plan.enter+.52)/1.93),
    beam:clamp(1-Math.max(0,age+1)/2.18)+.21
  };
}

// From the platform to the viaduct the line curves behind the cedars.
// This is one journey in world time. Visiting the garden cannot book it.
export const outOfTunnel=21.7;
export const spanTime=16.9;
export function overWater({service,hills},t){
  if(hills==null||service?.kind!=='train')return null;
  const a=t-hills-service.leave-outOfTunnel;
  if(a< -3.5||a>spanTime+1.3)return null;
  return {u:a/spanTime,green:a<6.35};
}

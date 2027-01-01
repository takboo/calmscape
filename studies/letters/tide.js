// The shore, the cabin and the quay are three views of one crossing. Nothing
// in here counts visits. The event schedule is seekable from a single clock.
import {sin,cos,clamp,lerp,smooth,exp,floor,max,min,rng} from './atelier.js';
import {seaBreeze} from './weather.js';

import {fallTime,passer,walk} from './journey.js';
import {visit} from './station/timetable.js';

export const names=['归航','听潮','夏渡','青岚','枫庭','青溪','雪舍','静室','雨巷'];
export const songs=['归灯','雾汐','晴渡','未至','一盏','石上','余烬','留白','夜行'];
export const records=[1,0,2,8,3,4,5,6,7];
export const trackPath=id=>id===8?'station/未至.opus':'../../assets/score/'+id+'.opus';
export const previous=n=>(n+names.length-1)%names.length;
export const tuneBy=(id,steps)=>records.indexOf(((records[id]+steps)%records.length+records.length)%records.length);
export const next=n=>(n+1)%names.length;

export function camera(width,height){
  const ratio=clamp(width/height,.38,2.6);
  const W=Math.round(1600*Math.sqrt(ratio/1.6)),H=Math.round(W/ratio);
  const k=clamp(W/1600,.79,1.15),q=smooth((1.45-ratio)/.9);
  const shelf=H*(.787-.028*q),seat=H*(.918-.016*q);
  const rs=min(W*.00118,1.02+.23*q,1.37*H/1000);
  const radio=[max(W*.157,146*rs),seat,rs];
  const cards=[W*(.673-.098*q),seat-3*rs,rs*(1.19-.16*q)];
  const lamp=[W*(.910-.047*q),seat+4,rs*(1-.14*q)];
  const rim=[W*.5,H*(.390+.008*q),min(W*.411,.326*H)];
  const ledge=H*(.721+.001*q);
  const left=W*.057,right=W*.944,top=.054*H;
  const bell=[.219*W,.034*H,min(135*k,.13*H),min(1.34,1.19*k+.15*q)];
  const cloth=[W*.959,H*.036,W*(.151+.038*q),H*.614];
  return {W,H,k,q,shelf,seat,radio,cards,lamp,rim,ledge,left,right,top,bell,cloth};
}

// The card travels in the plane of the picture. Its viewing distance
// depends on both dimensions so it always clears the edge of the frame.
export function cardPose(L,amount,reach=0){
  const {W,H,q,cards:[x,y,s]}=L;
  const v=smooth(amount),turn=sin(v*Math.PI),close=smooth(reach);
  const near=min(W*(.40+.44*q)/208,H*.366/138);
  return {
    x:lerp(x-s*6,W*lerp(.612-.112*q,.5,close),v)-18*turn,
    y:lerp(y-90*s,lerp(max(H*.696,H*.59+near*73.5),H*.503,close),v)-H*.061*turn,
    scale:lerp(s,lerp(near,min(W*.912/208,H*.754/138),close),v),
    angle:lerp(-.104,-.049+.032*close,v)+.096*turn
  };
}

export function handle(L,gap){
  const {left,right,top,ledge,k}=L;
  return [lerp(left+20*k,right-25*k,gap*.81),top*.46+ledge*.54];
}

export function voyage(t,seed=1){
  // The first view is already under way. Later passages have a long, variable
  // stretch of empty sea. The boat can pass in silence.
  const i=floor((t+66)/193),r=rng(10732+i*719+seed);
  const centre=i===0?12.6:i*193+r(-2,41);
  const dt=t-centre,span=i===0?101:r(82,126);
  const u=.499-dt*1.43/span;
  const calls=i===0||r()>.38;
  const distance=max(.6,1-.35*(u-.55)**2);
  return {u,dt,distance,centre,calls,visible:u>-.22&&u<1.22,
    bob:sin(t*1.15)*1.16+cos(t*2.33)*.53,roll:sin(.82*t)*.013+cos(1.32*t)*.009,
    flash:calls?smooth((dt+.49)*6)*smooth((1.2-dt)*3):0};
}

export function swell(t){
  return .5+.29*sin(.739*t+.62)+.13*sin(1.19*t)+.08*sin(.23*t);
}

// Lamp and window are facts about the room. The ephemeral gestures stay on
// this visit and share no storage with the main instrument.
export function room(value){
  return {lamp:value?.lamp!==false,gap:Number.isFinite(value?.gap)?clamp(value.gap):.394};
}
export function newVisit(saved,seed=1){
  const state=room(saved);
  return {...state,seed,scene:0,light:+state.lamp,lay:0,tied:false,playing:false,
    service:visit(seed),visitor:passer(seed),hills:null,alley:null,arrived:0,origin:null,
    stir:null,leaf:null,ripples:[],fire:.49,heat:.49,blind:.815,shade:.815,
    furrows:[],imprint:0,recall:false,memory:0,sawCoat:false,
    peek:false,lift:0,reading:false,card:0,reach:0,close:0,grip:null,release:null,prints:[]};
}

// Stepping off the boat starts one timetable for the visit. Moving on,
// coming back or pinning a tune never starts another.
export function arrive(s,n,t){
  if(n===s.scene)return;
  s.lure=null;s.origin=s.scene;s.scene=n;s.arrived=t;
  if(n===3)s.hills??=t;
  if(n===5&&s.leaf)s.leaf.stream??=max(t,s.leaf.t+fallTime);
  if(n===8)s.alley??=t;
  s.reading=s.recall=s.peek=false;
  s.reach=s.card=s.close=s.lift=s.memory=0;
}
export function stroke(state,t,u,v,begin=false){
  const a=state.prints,b=a[a.length-1];
  if(!begin&&b&&(b.u-u)**2+(b.v-v)**2<.00023)return;
  a.push({u,v,t,join:!!b&&!begin});
  if(a.length>540)a.splice(0,a.length-540);
}
export function clearPane(state,t){
  for(let i=0;i<=55;i++){
    const v=i/55;
    stroke(state,t,-.64+1.24*v,.064-.20*sin(5.4*v-.8),i===0);
  }
}
export function letGo(state,t,a){
  state.grip=null;
  state.release={t,a};
}
export function sceneAt(state,t){
  const air=seaBreeze(t),d=t-(state.release?.t??-100);
  const kick=d>=0&&d<4?state.release.a*exp(-2.05*d)*(cos(11*d)+.186*sin(11*d)):0;
  const swing=state.grip??clamp(air.sail+kick,-1.14,1.14);
  const boat=voyage(t,state.seed);
  return {...state,boat,air,t,swing,swell:swell(t)};
}
export function evolve(state,t,dt){
  const relax=(v,to,tau)=>Math.abs(to-v)<.001?to:lerp(v,to,1-exp(-dt/tau));
  state.heat=relax(state.heat,state.fire,.32);
  state.shade=relax(state.shade,state.blind,.17);
  // A walk behind closed blinds or hidden by a photograph goes unnoticed.
  if(state.scene===8&&!state.sawCoat&&!state.handsFull&&state.shade>.54&&state.memory<.31&&state.card<.42&&
    walk(state,t)?.opacity>.61)state.sawCoat=true;
  state.memory=clamp(state.memory+(state.recall?1:-1)*dt/.45);
  state.light=relax(state.light,+state.lamp,.135);
  state.lay=relax(state.lay,+state.tied,.24);
  state.close=relax(state.close,state.reach,.083);
  state.card=clamp(state.card+(state.reading?1:-1)*dt/.48);
  state.lift=clamp(state.lift+(state.peek?1:-1)*dt/.61);
  if(state.lure?.left!=null&&t-state.lure.left>4.2)state.lure=null;
  if(state.ripples.length&&t-state.ripples[0].t>5)state.ripples=state.ripples.filter(p=>t-p.t<=5);
  if(state.prints.length&&t-state.prints[0].t>43)state.prints=state.prints.filter(p=>t-p.t<43);
}

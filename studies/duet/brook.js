// All dates are in world seconds. A fish reads two short gaps and three
// pitches. A letter never carries a pointer path, clock or microphone data.
import {clamp,smooth,sin,cos,PI,rng} from '../letters/atelier.js';
import {drift} from '../letters/journey.js';
import {validBeats} from './roof.js';
import {here} from './dial.js';

const pentatonic=[-5,0,2,4,7,9,12],line=[7,2,9];
const pitchAt=v=>pentatonic[Math.round(clamp((.68-v)/.5)*6)];
export const waterPan=u=>clamp((u-.5)*1.56,-.74,.74);

export function validInk(a){
  return Array.isArray(a?.beats)&&a.beats.length===2&&a.beats.every(n=>Number.isInteger(n)&&n>=22&&n<=300)&&
    Array.isArray(a.notes)&&a.notes.length===3&&a.notes.every(n=>pentatonic.includes(n));
}
export function readInk(letter){
  if(letter?.scene===3&&validBeats(letter.beats))return {beats:letter.beats,notes:line};
  if(letter?.scene===5&&validInk(letter.ink))return {beats:letter.ink.beats,notes:letter.ink.notes};
  return null;
}
export function waterTimes({first,beats:[x,y]}){
  return [first,first+x/120,first+(x+y)/120];
}
function phrase(s){
  // Even a visitor with empty pockets can hear a reply.
  const r=rng(s.seed+43707);
  return s.postPhrase??{notes:line,beats:s.heard??[Math.round(r(121,193)),Math.round(r(50,94))]};
}
export function enterBrook(s){
  s.brook??=s.arrived;
  s.finger=s.drop=null;s.touches=[];
  if(s.leaf?.stream!=null&&!s.drifter){
    s.drifter={...phrase(s),first:s.leaf.stream+9.13,kind:'leaf'};
  }
}
function retreat(s,now){
  if(s.replying&&now>s.replying.first-3.8)s.retreat={...s.replying,left:now};
  s.replying=null;
}
function invite(s,p,write){
  const u=clamp(p.u,.16,.84),v=clamp(p.v,.20,.639);
  const angle=u>.51?PI+.24:-.24;
  if(write){
    const [a,b,c]=s.touches;
    return {kind:'your',first:p.t+3.87,beats:[Math.round((b.t-a.t)*120),Math.round((c.t-b.t)*120)],
      notes:[a.n,b.n,c.n],u,v,angle};
  }
  return {...phrase(s),kind:'hold',first:p.t+4.39,u,v,angle};
}

// A quick tap sends a wave. Only a hand that stays still, or three taps
// with a pause afterwards, leave enough room for an answer. Returning true
// asks the sound engine to update just the changed voices.
export function writeWater(s,phase,t,u,v){
  if(s.scene!==5)return false;
  const a=s.replying;
  if(phase==='up'||phase==='cancel'){
    s.finger=null;
    if(phase==='cancel')s.touches=[];
    if(!a||t>=a.first||phase==='up'&&a.kind==='your')return false;
    retreat(s,t);return true;
  }
  const p={t,u:clamp(u),v:clamp(v),n:pitchAt(v)};
  if(phase==='move'){
    if(!s.finger||Math.hypot(p.u-s.finger.u,p.v-s.finger.v)<.052)return false;
    s.finger=p;s.touches=[];
    if(a&&t>=a.first)return false;
    retreat(s,t);s.replying=invite(s,p,false);return true;
  }
  s.finger=p;
  const gap=Math.round((t-(s.drop?.t??-10))*120);
  if(gap<22)return false;
  if(!s.touches||gap>300)s.touches=[];
  s.touches=[...s.touches.slice(-2),p];
  s.drop=p;
  retreat(s,t);
  s.replying=invite(s,p,s.touches.length===3);
  return true;
}

export function keepWater(s,t){
  const a=s.replying;
  if(a?.kind==='your'&&s.listeningAtWater!=null&&s.listeningAtWater<=a.first&&t>=waterTimes(a)[2]){
    s.written={beats:a.beats,notes:a.notes};
  }
  if(s.scene===5&&s.playing&&here(s)&&s.music&&s.volume)s.listeningAtWater??=t;
  else s.listeningAtWater=null;
}

// A single tide carries the leaf through the frame. The two banks and
// the music can sample its position without advancing or rewinding it.
export function leafPose(s,t){
  const b=drift(s,t);
  if(b==null)return null;
  const age=s.still?8:t-s.leaf.stream;
  let dip=0;
  if(!s.still&&s.drifter)for(const when of waterTimes(s.drifter)){
    const dt=t-when;
    if(dt>=0&&dt<1.3)dip+=Math.sin(dt*9.3)*Math.exp(-dt*3.1);
  }
  return {b,u:.155+.78*b+.017*sin(age*.53)+.006*dip,
    v:.335+.314*b+.026*cos(age*.44)+.011*dip,angle:.48*age+.89*sin(.73*age)+.24*dip,dip};
}
export function mouth(s,a,t){
  if(a.kind!=='leaf')return a;
  const p=leafPose(s,t);
  return p&&{u:p.u+.009,v:p.v+.011,angle:.36};
}

// The mouth, the centre of the painted rings and the stereo image share a
// point. Leave the remaining fish to their normal shoaling rules.
export function guides(s,t){
  if(s.still)return [];
  const poses=[];
  for(const a of [s.replying,s.retreat,s.drifter]){
    if(!a)continue;
    const end=waterTimes(a)[2],age=t-a.first;
    if(age< -3.72||t>end+3.41||a.left!=null&&t>a.left+1.84)continue;
    const dt=a.left==null?t:Math.min(t,a.left);
    let weight=smooth((dt-a.first+3.72)/3.54)*(1-smooth((t-end-.44)/2.97));
    if(a.left!=null)weight*=1-smooth((t-a.left)/1.84);
    const p=mouth(s,a,t),i=a.kind==='leaf'?6:0;
    if(!p||weight<=0)continue;
    const j=poses.findIndex(q=>q.i===i);
    if(j>=0&&poses[j].weight>=weight)continue;
    poses[j<0?poses.length:j]={i,weight,u:p.u,v:p.v,angle:p.angle+.07*sin(age*1.7)};
  }
  return poses.sort((a,b)=>b.weight-a.weight);
}

// One bead gathers on a pad, rolls down a vein and leaves the edge.
// Neighbouring periods have independent seeds, so seeking remains cheap.
export function dew(seed,from,to){
  const hits=[];
  for(let i=Math.max(0,Math.floor((from-19)/33));33*i<to;i++){
    const r=rng(seed+71031+659*i),t=33*i+r(6.1,i===0?9.2:19);
    if(t>=from&&t<to)hits.push({t,n:r.pick([0,2,4,7,9]),right:i%3!==2});
  }
  return hits;
}

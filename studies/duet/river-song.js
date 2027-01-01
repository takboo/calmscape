import {rng} from '../../src/audio/rng.js';
import {overWater} from '../letters/station/timetable.js';
import {dew,waterPan,mouth,waterTimes} from './brook.js';

// A phrase can be answered by a fish without turning the next page of
// music. Keep the pitch and spacing. Give the three attacks to the water.
export function answer(s,a){
  return waterTimes(a).map((t,i)=>{
    const x=waterPan(mouth(s,a,t)?.u??.5);
    return {t,x,n:a.notes[i],v:(a.kind==='leaf'?.66:.84)*[.93,.82,1][i],
      part:'pearl',duration:4.76-.32*i,tag:a.kind};
  });
}

// Open strings, two or three left-hand notes and a home note. Any one
// of these small gestures can come to rest without its neighbour.
const hands=[
  [-24,-12,-5,2,4,7,2,0],[-17,-10,-5,0,2,-3,-5,-10],
  [-20,-12,-8,-3,2,4,0,-5],[-15,-8,-3,4,9,7,4,2],
  [-22,-15,-10,-5,-3,2,0,-5],[-24,-17,-8,0,4,2,-5,-12],
  [-17,-12,-5,7,2,0,-3,-5],[-20,-15,-8,2,0,-3,-5,-8]
];
const paths=['036145','3215076','642351','207165','5034617','123057'];
export function brookScore(s,from,to){
  const origin=s.brook,notes=[];
  if(origin==null||to<=origin)return notes;
  function put(t,n,v,duration=6.8,x=-.12,part='silk',tag=''){
    if(t>=Math.max(origin,from)&&t<to)notes.push({t,n,v,duration,x,part,tag});
  }
  // The gather and roll of a bead take a few seconds. The brighter
  // harmonic comes from that side, just after the drop reaches the pool.
  for(let i=Math.max(0,Math.floor((from-origin)/33));origin+33*i<to;i++){
    const start=33*i,t=origin+start;
    const r=rng(s.seed+3973*i+19087),path=paths[Math.floor(i/7)%paths.length];
    const h=hands[i?+path[(i+s.seed)%path.length]:0];
    const d=dew(s.seed,start,start+33)[0],at=origin+d.t;
    const rest=i>0&&(i%9===6||r()<.144);
    const x=d.right?.51:-.42,y=-x*.64;
    const lift=i>0&&r()<.29?-12:0,breathe=r.range(.87,1.28),v=r.range(.48,.68);
    const base=t+(i?r.range(.38,3.22):.65);
    if(!rest){
      if(i%4!==2)put(base,h[0],.211,14.8,.13,'air');
      put(base+.26,h[0],v*1.14,8.61,-.28);
      put(base+r.range(.61,1.34),h[1],v*.8,7.58,-.15);
      if(r()<.79)put(base+1.45*breathe,h[2],v*.69,6.21,.04);
      if(at-base>7.02){
        put(base+3.26*breathe,h[3],v*.75,6.84,.16);
        put(base+4.8*breathe,h[4],v*.61,5.14,.11);
      }
    }
    if(rest&&i%3===0)continue;
    const harmonic=rest?d.n:h[4];
    put(at+.18,harmonic,rest?.32:.426,4.79,x,'pearl','dew');
    if(rest)continue;
    const then=at+r.range(1.18,2.47);
    if(r()<.72)put(then-.46,h[1],v*.86,6.95,y);
    put(then,h[5]+lift,v*.95,6.3,y*.79);
    if(r()<.73)put(then+1.16*breathe,h[6]+lift,v*.75,5.23,y*.73);
    const leave=then+3.03*breathe;
    put(leave,h[7],v*.79,7.32,-.13);
    if(leave<t+16&&r()<.72){
      put(leave+2.87,h[2],v*.67,6.26,-.19);
      put(leave+4.76,h[1],v*.67,6.56,-.24);
      if(r()<.51)put(leave+6.47,h[0],v*.56,6.89,-.29);
    }
  }
  function clear(a,b){
    for(let i=notes.length-1;i>=0;i--)if(notes[i].t>=a&&notes[i].t<b)notes.splice(i,1);
  }
  if(s.drifter){
    const a=answer(s,s.drifter),last=a[2].t;
    clear(a[0].t-2.18,last+6);
    for(const n of a)put(n.t,n.n,n.v,n.duration,n.x,n.part,n.tag);
    put(last+2.24,-5,.46,6.7,-.22);
    put(last+3.77,-12,.57,7.82,-.26);
  }
  // The platform and the cup already spoke these intervals. Seen from
  // below, they run along the underside of the bridge, an octave deeper.
  for(const [i,t] of (s.resonance??[]).entries()){
    const crossing=overWater(s,t);
    if(!crossing)continue;
    if(!i)for(const n of notes)if(n.t>=t-2&&n.t<t+5.4&&n.tag!=='leaf')n.v*=.43;
    put(t,[7,2,9][i]-12,.55,5.87,waterPan(crossing.u),'pearl','arch');
  }
  return notes.sort((a,b)=>a.t-b.t);
}

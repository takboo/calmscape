import {rng} from '../../src/audio/rng.js';
import {footfalls} from '../letters/journey.js';
import {swell} from '../letters/tide.js';
import {chimes,crossings,sparks} from './signals.js';

const {max,min,floor,round}=Math;
// The left hand, and a few places the right hand can come to rest.
// Indices are intervals from the reeds at the mountain station.
const rooms=[
  [-24,-17,-8,-5,0,4,7,2],[-15,-8,-3,0,4,9,7,4],
  [-20,-13,-8,-3,2,4,9,2],[-17,-10,-5,-3,0,2,7,0],
  [-22,-15,-10,-5,-3,2,4,0],[-19,-12,-5,-3,0,4,2,-5],
  [-24,-17,-12,-8,-5,0,2,4],[-15,-12,-8,-3,0,4,7,9]
];
const paths=['03152460','10346251','26450173','40615231','51370462','62045317','73251604'];
function shorePhrase(s,t){
  // With no letter, even the gaps belong to this sea. A stamp can
  // replace them with the time between three real drops or taps.
  return s.postPhrase??{notes:[7,2,9],beats:[round(110+77*swell(t)),round(65+58*swell(t+1.61))]};
}
function motif(put,a,phrase,part,v,tag,x,transpose=0){
  const [p,q]=phrase.beats;
  for(const [i,dt] of [0,p,p+q].entries())
    put(a+dt/120,phrase.notes[i]+transpose,v*[.93,.7,1][i],5.72,part,x+.04*i,tag,true);
}

// Read only the part of each page that can have attacks in [from,to).
// Page order, frame rate, changes of volume and look-ahead cannot reroll it.
export function journeyScore(s,from,to){
  const {scene,seed,writing}=s;
  const origin=scene===7?writing?.t:scene===8?s.alley:s.start??0;
  const notes=[];
  if(origin==null||to<=origin)return notes;
  function put(t,n,v,duration,part,x,tag='',shade=false){
    if(t>=max(origin,from)&&t<to)notes.push({t,n,v,duration,part,x,tag,shade});
  }
  function pages(span,lead,page){
    for(let i=max(0,floor((from-origin-lead)/span));origin+span*i<to;i++){
      const r=rng(seed+10759*scene+76153*i);
      const path=paths[(floor(i/8)+scene)%paths.length];
      const h=rooms[i?+path[i%8]:[0,5,3,0,0,0,1,6,4][scene]];
      const t=origin+span*i+(i?r.range(.3,span*.24):.46);
      const v=r.range(.51,.66)*(i%11===7?.73:1);
      const rest=i>0&&(i%17===12||r()<.09);
      if(!rest)page(t,h,v,r,i);
    }
  }
  function clear(a,b){
    for(let i=notes.length-1;i>=0;i--)if(notes[i].t>=a&&notes[i].t<b)notes.splice(i,1);
  }
  if(scene===0){
    // 灯影. The lamp feeds a second tine just above the lower chord.
    // The crest on the glass delays the right hand slightly.
    pages(24,27,(t,h,v,r,i)=>{
      const k=r.range(.94,1.29);
      const play=(dt,n,velocity,x=-.16,lit=false)=>put(t+dt*k,n,v*velocity,7.41,'tine',x,lit?'light':'',lit);
      play(0,h[0],1.24);play(.093,h[2],.71,-.12);play(.286,h[3],.59,.07);
      const off=.93+swell(t+.39);
      play(off,h[5],.91,.12,true);play(off+1.51,h[4],.84);
      if(i%4!==2){
        play(4.21,h[1],.84);play(4.31,h[3],.66);
        play(5.19,h[6],.84,.17,true);play(6.53,h[7],.67);
        if(r()<.75)play(7.29,h[4],.87);
      }
      if(i&&r()<.72){
        play(11.31,h[2],.93);play(11.47,h[4],.73);play(12.59,h[5],.61,.23,true);
        if(r()<.5)play(15.47,h[3],.77);
      }
    });
  }
  if(scene===1){
    // 隔雾. Two breaths on opposite sides of the porthole, at the rate
    // of the swell. A wiped arc lets a much smaller glass overtone through.
    pages(32,33,(t,h,v,r,i)=>{
      const a=2.17+2.43*swell(t);
      put(t,h[0],v*.87,13.61,'reed',-.27);
      put(t+a,h[1],v*.59,9.78,'reed',.27);
      put(t+a+.5,h[4],v*.86,6.4,'glass',.34,'beam',true);
      if(i%4!==3)put(t+a+2.4,h[3],v*.77,6.1,'glass',.21);
      if(i&&r()<.79){
        const b=t+r.range(13,16.1);
        put(b,h[2],v*.78,9.76,'reed',.24);
        put(b+2.64,h[5],v*.78,6.3,'glass',-.22);
        if(r()<.57)put(b+4.38,h[7],v*.73,6.74,'glass',-.31,'beam',true);
      }
    });
  }
  if(scene===0||scene===1){
    // A silent ship receives no answer. The lower reed and the ship's
    // whistle share their fundamental. A stamped rhythm can come home.
    for(const at of crossings(seed,from-13,to+4)){
      if(at<origin)continue;
      clear(at-3.6,at+10.43);
      put(at+2.16,-17,.42,8.68,'reed',-.13,'wake');
      motif(put,at+3.46,shorePhrase(s,at),scene?'glass':'tine',scene?.432:.55,'harbour',scene?.12:.22,scene?-12:0);
      put(at+8.18,-12,.63,6.7,scene?'glass':'tine',-.24,'wake');
    }
  }
  if(scene===2){
    // 南风. Leave a hole in the fingerpicking at the exact swing that
    // touches the bell. The wood answers from the other side of the quay.
    pages(20,21,(t,h,v,r,i)=>{
      const beat=r.range(.707,.95);
      const play=(j,n,level)=>put(t+j*beat,n,v*level,5.43,'nylon',-.21+.027*j);
      play(0,h[0],1.24);play(1,h[2],.89);play(1.56,h[3],.78);
      play(2.09,h[5],.83);play(4.16,h[4],.92);
      if(i%5!==3){
        play(5.96,h[1],1.11);play(6.63,h[2],.87);
        play(7.23,h[4],.92);play(9.11,h[6],.77);
        if(r()<.73)play(10.36,h[7],.85);
        play(12.31,h[3],.76);
      }
      if(i&&r()<.44){play(14.72,h[1],.81);play(16.4,h[2],.74)}
    });
    for(const {t,weight} of chimes(from-6,to+2)){
      if(t<origin)continue;
      clear(t-1.41,t+3.37);
      const n=weight>.75?7:weight>.6?4:2;
      put(t+1.18,n,.37+.27*weight,4.5,'wood',.41,'breeze',true);
      put(t+2.36,n-12,.49,5.02,'nylon',.13,'wind');
      if(weight>.67)put(t+3.02,0,.38,4.6,'wood',.29,'breeze',true);
    }
  }
  if(scene===6){
    // 围炉. The string holds while an ember lifts. A little of the
    // metal above it rings some distance from the cabinet.
    pages(28,29,(t,h,v,r,i)=>{
      const a=r.range(3.77,5.23);
      put(t,h[0],v*.96,10.91,'bow',-.29);
      put(t+.9,h[2],v*.94,7.14,'felt',-.052);
      put(t+a,h[1],v*.74,10.62,'bow',-.02,'hearth',true);
      if(i%3!==2)put(t+a+1.33,h[4],v*.67,6.73,'felt',.06);
      if(r()<.77){
        put(t+a+4.87,h[3],v*.73,8.5,'bow',.21);
        put(t+a+6.48,h[2],v*.79,6.1,'felt',.02);
        if(r()<.58)put(t+a+9.16,h[1],v*.75,6.81,'felt',-.22);
      }
    });
    for(const {t,x,weight,index} of sparks(seed,from-7,to)){
      if(t<origin)continue;
      const n=[4,0,-5,2,7,-3][(index+seed)%6];
      put(t+.47,n,weight*.353,5.79,'ash',x,'spark',true);
      if(index%3!==1)put(t+2.73,n-12,.48,5.62,'felt',x*.6,'coal');
    }
  }
  if(scene===7){
    // 一笔. The first reading follows the actual hand, including its
    // direction. Later phrases leave out notes, slow down, or turn back.
    const line=writing.tones;
    pages(31,31,(t,h,v,r,i)=>{
      const mirror=i&&r()<.39;
      const pace=i?r.range(1.1,1.67):1;
      const octave=i&&r()<.37?-12:0;
      for(const [j,p] of line.entries()){
        const at=t+(mirror?line.at(-1).time-p.time:p.time)*pace;
        if(!i||!j||r()<.61)put(at,p.n+octave,v*(j?.74:.95),6.41,'stone',p.x,'stroke');
      }
      if(line.length&&i&&r()<.67){
        const n=line[r.int(0,line.length-1)];
        put(t+line.at(-1).time*pace+3.8,n.n-12,v*.68,8.17,'stone',-n.x*.76,'sand');
      }
    });
  }
  if(scene===8){
    // 晚归. Let the heels cross unaccompanied. After the last stone,
    // borrow the actual last few steps, including their sound travel time.
    pages(25,26,(t,h,v,r,i)=>{
      const step=r.range(.76,.98);
      const note=(beat,n,level,drip=false)=>put(t+step*beat,n,v*level,6.89,drip?'ash':'upright',drip?.32:-.21,drip?'eaves':'',drip);
      note(0,h[0],1.14);note(.11,h[2],.72);note(1,h[3],.74);
      note(2.71,h[6],.76,true);note(4.17,h[5],.85);note(5.46,h[4],.84);
      if(i%4!==1){
        note(8.51,h[1],1.12);note(8.68,h[2],.76);note(10.15,h[4],.93);
        if(r()<.73)note(12.07,h[3],.81,true);
        note(13.4,h[2],.78);note(15.5,h[1],.75);
      }
    });
    const feet=footfalls(s);
    if(feet.length){
      const last=feet.at(-1).time;
      clear(feet[0].time-3.61,last+10.81);
      for(const [j,offset] of [0,2,3,6].entries()){
        const foot=feet[feet.length-7+offset];
        put(last+1.21+foot.time-feet.at(-7).time,[-5,0,2,-3][j],.55-j*.031,
          5.88,'upright',.44-j*.14,'footprint');
      }
      put(last+7.17,-12,.62,7.16,'upright',-.14,'home');
    }
  }
  return notes.sort((a,b)=>a.t-b.t);
}

// Hand sounds are deliberately separate from the long score. A change of
// light must never re-attack the half of a chord that is already ringing.
export function gesture(s,p,now){
  const notes=[];
  function add(d,n,v,part,x){
    notes.push({t:now+d,n,v,duration:4.33,part,x,tag:p.kind});
  }
  if(s.scene===0&&p.kind==='lamp'){
    add(.22,s.lamp?4:-8,.48,'tine',.39);
    if(s.lamp)add(1.67,7,.39,'tine',.29);
  }
  if(s.scene===1&&p.kind==='wipe'){
    const v=max(0,min(1,.5-.5*p.v));
    add(.085,[-8,-5,-3,0,2,4,7,9,12][round(v*8)],.36,'glass',max(-.74,min(.74,p.u*.8)));
  }
  if(s.scene===2&&p.kind==='chime'){
    add(.81,p.u<0?2:7,.41,'wood',.44);add(1.97,0,.39,'nylon',-.23);
  }
  return notes;
}

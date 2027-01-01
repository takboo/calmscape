import {rng} from '../../src/audio/rng.js';
import {breeze} from '../letters/station/weather.js';
import {outOfTunnel,spanTime} from '../letters/station/timetable.js';
import {souvenir,triplet,validBeats} from './roof.js';
import {brookScore} from './river-song.js';
import {here,inBand} from './dial.js';
import {journeyScore} from './journey-song.js';

const line=[7,2,9];
const shades=[
  [[-24,-17,-8],line,[4,2,0]],
  [[-19,-12,-8],[4,0,7],[2,0,-3]],
  [[-15,-8,-3],[2,-5,0],[7,4,2]],
  [[-17,-10,-5],[0,2,7],[9,7,2]],
  [[-22,-15,-7],[7,5,0],[2,-3,0]],
  [[-20,-13,-5],[2,4,9],[7,2,4]],
  [[-24,-12,-5],[4,7,2],[0,-5,-8]],
  [[-19,-12,-3],[-5,0,4],[7,9,4]]
];
const paths=['1253760','2503215','473602','1725140','253716','4120736','251253','74017326','04125','2317360'];
const block=151;
const lull=t=>{
  for(let i=0;i<44&&(breeze(t)>.32||breeze(t+.86)>.41);i++)t+=.17;
  return t;
};
const replyDelay=.34;

// A new letter can borrow the interval only if the radio played all three
// attacks. The journey clock by itself says nothing about what we heard.
export function listenForRoof(s,now){
  if(s.hills==null||s.heard)return;
  const phrase=s.firstPhrase??=souvenir(s.seed);
  const first=s.hills+phrase.t+replyDelay;
  if(s.listeningSince!=null&&s.listeningSince<=first&&
    now>=first+(phrase.beats[0]+phrase.beats[1])/120)s.heard=phrase.beats;
  if(s.scene===3&&here(s)&&s.playing&&s.music&&s.volume)s.listeningSince??=now;
  else s.listeningSince=null;
}

// World seconds. We can watch the tea tremble even with the radio off.
export function crossingBeats(s){
  if(s.hills==null||s.service?.kind!=='train')return [];
  const first=s.hills+s.service.leave+outOfTunnel+spanTime*.26;
  const [x,y]=(s.firstPhrase??souvenir(s.seed)).beats;
  return [first,first+x/120,first+x/120+y/120];
}

// All dates are world seconds, so we can ask for a later page without
// performing earlier pages or starting another train. The player on the
// platform and the porcelain across the valley share the same intervals.
export function score(s,from,to,rain){
  if(!inBand(s.scene))return [];
  if(s.scene===5)return brookScore(s,from,to);
  if(s.scene!==3&&s.scene!==4)return journeyScore(s,from,to);
  const atStation=s.scene===3,plan=s.service;
  const origin=atStation?s.hills:s.garden;
  if(origin==null)return [];
  const train=s.hills!=null&&plan.kind==='train';
  const horn=s.hills!=null&&plan.kind!=='quiet';
  const bridge=train?s.hills+plan.leave+outOfTunnel:Infinity;
  const sheet=s.firstPhrase??souvenir(s.seed),beats=sheet.beats;
  const notes=[];
  const r=rng(91383);
  function strike(t,n,v,duration=5.5,part='felt',x=-.11,tag=''){
    if(t>=from&&t<to)notes.push({t,n,v,duration,part,x,tag});
  }
  function spread(t,ns,v=.6,len=6,tag='',rand=r){
    for(const [i,n] of ns.entries()){
      if(i)t+=rand.range(.044,.142);
      strike(t,n,v*(i?.62:1),len,'felt',-.23+i*.06,tag);
    }
  }
  function air(t,n,v,len=12,tag=''){
    strike(t,n,v,len,'air',-.24,tag);
    strike(t+1.5,n+7,v*.64,len*.82,'air',.27,tag);
  }
  function phrase(t,steps,ns,v,tag,part='felt'){
    let time=t;
    for(let i=0;i<3;i++){
      if(i)time+=steps[i-1]/120;
      strike(time,ns[i],v*[.86,.65,1][i],4.9-i*.22,part,(part==='cup'?.32:-.14)+.043*i,tag);
    }
    return time;
  }
  function answer(t,v,part='felt',tag='answer'){
    const x=part==='cup'?.32:-.11;
    strike(t+1.14,4,v*.91,6.9,part,x,tag);
    strike(t+2.59,2,v*.8,6.2,part,x-.03,tag);
    strike(t+4.71,0,v*.84,6.5,'felt',-.045,tag);
  }

  // Sheet music alone never reveals whether this is a train or just an echo.
  // Withdraw before a real reed sounds; continue quietly when it fades alone.
  if(atStation){
    const h=s.hills;
    air(h+.22,-24,.29,14);
    spread(h+2.31,[-17,-10,-5],.77,7);
    strike(h+4.13,2,.56);
    phrase(h+sheet.t+replyDelay,beats,line,.78,'roof');
    spread(h+11.3,[-24,-12,-5],.82,8.2);
    strike(h+12.98,7,.54,3.7);strike(h+14.31,2,.56,4.26);
    const settle=(...args)=>strike(...args,'felt',-.1,'wait');
    settle(h+17.82,0,.65,6.3);settle(h+18.71,4,.46,5.7);
    air(h+19.94,-17,.28,13.4,'wait');
    spread(h+26.8,[-15,-8,-3],.70,7.45,'wait');
    settle(h+28.68,0,.62,5);settle(h+30.06,-5,.73,4.05);
    spread(h+34.59,[-19,-12,-3],.68,7.46,'wait');
    settle(h+35.93,7,.59,4.5);settle(h+36.85,4,.51,6.3);
    phrase(h+42.66,beats,line,.71,'wait');
    settle(h+46.03,4,.64,5.6);
    spread(h+48.08,[-24,-17,-8,2],.64,6.21,'wait');
    settle(h+51.02,0,.66,7.5);
    air(h+59.21,-19,.215,16.5,'wait');
    spread(h+67.45,[-19,-12,-5],.69,6.57,'wait');
    settle(h+69.97,2,.57,5.13);settle(h+71.33,9,.46,6.1);
    spread(h+75.93,[-15,-8,-3],.61,7.46,'wait');
    settle(h+78.81,7,.57,6.92);settle(h+81.48,4,.43,4.8);settle(h+82.29,2,.49,6.3);
    spread(h+85.82,[-24,-17,-5,0],.71,8.16,'wait');
    if(horn){
      const when=h+plan.call;
      for(let i=notes.length-1;i>=0;i--){
        const n=notes[i];
        if(n.t>=when-2.9&&(train||n.t<when+9)&&n.tag!=='roof')notes.splice(i,1);
      }
      strike(when+4.62,-5,.57,4.1);
      if(train){
        spread(h+plan.enter+1.02,[-20,-13,-8],.72,7.52);
        strike(h+plan.enter+2.51,4,.55,4.9);
        strike(h+plan.enter+4.12,2,.45,5.05);
        air(h+plan.stop+2.7,-19,.23,8.9);
        spread(h+plan.stop+3.01,[-19,-12,-8],.69,6.45);
        phrase(h+plan.stop+3.72,beats,line,.79,'open');
        // Staying behind has a cadence of its own.
        const alone=h+plan.leave+18.9;
        spread(alone,[-15,-8,-3],.54,8.1);
        answer(alone,.58);
        spread(alone+7.2,[-24,-17,-5,0],.54,8.16);
      }else strike(when+6.72,-8,.43,6.2);
    }
  }else{
    const g=s.garden;
    air(g+1.34,-15,.255,15.1);
    strike(g+4.7,-5,.42);
    spread(g+10.87,[-19,-12,-5],.56,7.5);
    phrase(g+13.7,[174,109],[0,4,7],.51,'tea','cup');
    spread(g+19.08,[-24,-17,-8,2],.54,6.21);
    strike(g+22.82,0,.49,7.5);
    air(g+31.38,-19,.23,17);
    spread(g+41.38,[-15,-8,-3],.51,7.16);
    strike(g+45.04,4,.51,6.83,'cup',.32,'tea');
    strike(g+47.3,0,.52,6.5);
  }

  // No repeat point. Each page has its own random stream, and borrows
  // intervals from drops that have already landed in this particular visit.
  const start=origin+(atStation?(train?Math.max(96,plan.leave+37):99):61);
  for(let p=Math.max(0,Math.floor((from-start)/block));start+p*block<to;p++){
    const a=start+block*p,end=a+block,random=rng(s.seed+71831*p+s.scene*2717);
    const path=paths[Math.floor(p/2)%paths.length];
    const thin=p%7===3||p%7===5;
    let t=a+random.range(2,13),verse=0;
    while(t<end-26){
      const here=lull(t-origin)+origin;
      const [bass,melody,reply]=shades[+path[(verse+p)%path.length]];
      const v=random.range(thin?.42:.49,thin?.55:.67);
      const lower=random()<(thin?.63:.27)?-12:0;
      const room=random.int(0,4);
      const breath=random.range(1,1.56);
      const randBeat=[random.int(108,225),random.int(61,108)];
      const first=here+random.range(1.71,4.3);
      if(here<to&&here+23>from){
        if(room!==1)air(here,bass[0],v*.41,12.5+1.27*room);
        if(room!==2)spread(here+.32,bass,.86*v,7.8,'rest',rng(p*3947+verse+87));
        const returnHome=p%12===11&&verse===1;
        const q=atStation&&rain?triplet(rain(here-origin-34,here-origin-1)):null;
        const pulse=returnHome?beats:q?.beats??randBeat;
        const material=atStation||room===1?'felt':'cup';
        if(room===3&&!returnHome){
          strike(first,melody[1]+lower,v*.78,6.45,material,atStation?-.12:.32,'pause');
          strike(first+breath*2.14,melody[2]+lower,v*.73,6.63);
        }else{
          const last=phrase(first,pulse,returnHome?line:melody.map(n=>n+lower),v,'rest',material);
          if(returnHome)answer(last,v,material);
          else if(room<=1&&breeze(last-origin+2.3)<.56){
            const then=last+2.34*breath;
            phrase(then,[Math.round(143*breath),Math.round(107*breath)],reply,v*.86,'rest');
            strike(then+4.5*breath,bass[2]+12,v*.72,6.42);
          }
        }
      }
      t=here+random.range(thin?38:24,thin?64:44);
      if(verse===1&&p%4===2)t+=57;
      verse++;
    }
  }
  if(!atStation&&train){
    // The bridge belongs to the timetable, not to the time we fold the card.
    for(let i=notes.length-1;i>=0;i--)
      if(notes[i].t>=bridge-4.4&&notes[i].t<bridge+spanTime+12)notes.splice(i,1);
    const [on]=crossingBeats(s);
    spread(on-.81,[-15,-8,-3],.63,6.64,'pond');
    const last=phrase(on,beats,line,.89,'bridge','cup');
    answer(last,.83,'cup','reflection');
    spread(last+4.77,[-24,-17,-8],.61,8.23);
    const shore=bridge+spanTime;
    strike(shore-.7,7,.51,5.43,'cup',.31);
    air(shore-1.3,-24,.21,10.6);
    spread(shore+3.13,[-19,-12,-5],.62,6.55);
    strike(shore+4.14,4,.61);strike(shore+4.98,2,.53);
    spread(shore+8.36,[-24,-5,0],.63,6.2);
  }
  if(atStation&&s.remembered&&validBeats(s.remembered.beats)){
    // Only the old spacing returns. A sealed sheet cannot change the service.
    let remembered=s.remembered.since+27.6;
    if(horn&&remembered>=s.hills+plan.call-9&&remembered<s.hills+plan.leave+36)
      remembered=s.hills+plan.leave+36;
    for(let i=notes.length-1;i>=0;i--){
      const n=notes[i];
      if(n.t>remembered-3.2&&n.t<remembered+6.3)notes.splice(i,1);
    }
    phrase(remembered,s.remembered.beats,line,.56,'letter');
  }
  return notes.sort((a,b)=>a.t-b.t);
}

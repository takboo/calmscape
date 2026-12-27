import {lands} from './sounds.js';
import {gain,filter,pan,osc,route,target} from './nodes.js';
import {level} from '../state.js';

export function acoustics(c,ambient,output,r){
  // Keep the outgoing bed behind its own glass until its fader falls silent.
  // Other layers still feed the original spatial field directly.
  const panes=[];
  function weather(part,src){
    if(!['ocean','wind','night','rain'].includes(part))return src;
    const out=gain(c),bypass=gain(c,1,out),through=gain(c,0,out);
    const glass=filter(c,'lowpass',500,-1);
    src.connect(bypass);
    src.connect(glass).connect(through);
    panes.push({part,bypass,through,glass});
    return out;
  }

  // Keep the direct radio path at unity. The two walls have fixed path lengths.
  const music=filter(c,'highshelf',710),reflections=gain(c,0);
  route(music,output);
  // Crossfeed only the stereo difference, leaving the centre unchanged.
  const side=gain(c,0,output);
  const mid=new GainNode(c,{gain:-1,channelCount:1,channelCountMode:'explicit'});
  route(music,side);route(music.connect(mid),side);
  music.connect(filter(c,'highpass',130,-2)).connect(filter(c,'lowpass',3300,-1)).connect(reflections);
  for(const [delayTime,position] of [[.0117,-.86],[.0189,.81]]){
    const wall=new DelayNode(c,{delayTime,maxDelayTime:.03});
    reflections.connect(wall).connect(pan(c,position,output));
  }
  let lastId,lastOpening,foley=0,hidden=false,cues,breeze;
  function cueLevel(leave=false){
    if(!cues)return;
    const amount=hidden||leave?0:foley;
    for(const hit of [...Object.values(cues[lastId]??{}),breeze]){
      if(!hit.send)continue;
      target(hit.send.gain,amount,c.currentTime,amount ? .045 : .012);
      // A quick return must never reopen a fading horn or bell.
      if(!amount){
        hit.send=null;
        if(hit===cues.summer.bell)hit.next=0;
      }
    }
  }
  function prepare(s){
    const {id:place,wind=.5,touch}=s.coast??{};
    const land=Object.hasOwn(lands,place)?lands[place]:undefined;
    const home=place==='home',summer=place==='summer',thick=place==='tide';
    const id=home||summer||thick||land ? place : undefined;
    if(id&&!cues)connectCues();
    const t=c.currentTime,changed=id!==lastId;
    const opening=home ? s.coast.opening??0 : touch;
    const volume=id&&!s.muted&&s.master?level(s.ambience??1):0;
    if(changed||volume!==foley){
      foley=volume;cueLevel(changed);
    }
    if(changed||opening!==lastOpening){
      // Settle the first room while the output fades in. Later changes glide.
      const initial=id&&!lastId ? .003 : undefined;
      lastId=id;lastOpening=opening;
      // The lighthouse passes the body of each swell. The porch has no glass.
      const [shelf,width,reflection,transmission=0,cutoff]=land ? land.mix(touch)
        : home ? [-4.2+4.7*opening,-.15*(1-opening),.185-.16*opening,.15+.85*opening**.65,425+9600*opening]
        : thick ? [-3.6,-.12,.16,.55,880]
        : summer ? [-.5,-.035,.065] : [0,0,0];
      const filterTime=initial??(changed ? .46 : .07);
      for(const {part,bypass,through,glass} of panes){
        const audible=land ? s.layers[part].on
          : !id||part==='ocean'||part==='wind'||(home&&part==='night');
        if(!audible)continue;
        target(bypass.gain,transmission?0:1,t,filterTime);
        target(through.gain,transmission,t,filterTime);
        if(cutoff)target(glass.frequency,cutoff,t,filterTime);
      }
      target(music.gain,shelf,t,initial??.16);
      target(side.gain,width,t,initial??.16);
      target(reflections.gain,reflection,t,initial??.16);
    }
    if(!id)return s;
    if(land){
      const layers={...s.layers};
      for(const [key,values] of Object.entries(land.layers(touch)))layers[key]={...layers[key],...values};
      return {...s,layers};
    }
    return {...s,layers:{...s.layers,
      ocean:{on:true,volume:thick ? .605 : .601,size:thick ? .63 : .49,distance:thick ? .27 : .13},
      wind:{on:true,volume:(summer ? .59 : .49)+.124*Math.max(0,wind),intensity:summer ? .88 : .72,pitch:summer ? .41 : .26},
      night:{on:home,volume:.41,population:.12,distance:.79}
    }};
  }

  // Keep the original offline sums for mixes without a place. Otherwise
  // prewire one pan per object before the first finishRoutes.
  function connectCues(){
    const seat=(wait,position,dest=ambient)=>({wait,bus:pan(c,position,dest),next:0});
    // Keep the wind's tail on its own pan so a hand strike can follow at 300 ms.
    breeze=seat(2.8,-.33);
    const harbour=gain(c);
    route(weather('ocean',harbour),ambient);
    cues={
      home:{slide:seat(.39,.06),shut:seat(.4,.09),lamp:seat(.28,.38),horn:seat(12,.16,harbour)},
      summer:{bell:seat(2.8,-.33),paper:seat(.4,.36),cloth:seat(.44,.51)}
    };
    for(const [id,{sound:[kind,wait,x]}] of Object.entries(lands))cues[id]={[kind]:seat(wait,x)};
  }
  let grain,bellGuard=0;
  function cue(kind,strength=1){
    const t=c.currentTime,objects=cues?.[lastId];
    if(!foley||hidden||!(strength>0)||!objects||!Object.hasOwn(objects,kind))return false;
    const hit=kind==='bell'&&strength<=.2?breeze:objects[kind];
    if(t<objects[kind].next||t<hit.next)return false;
    // Even when a tail is retired, keep a short guard from the last strike.
    if(kind==='bell'){
      if(t<bellGuard)return false;
      bellGuard=t+.3;
    }
    hit.next=t+hit.wait;
    hit.send??=gain(c,foley,hit.bus);
    function envelope(amp,at,attack,decay){
      const g=gain(c,0,hit.send);
      target(g.gain,amp*Math.min(1,strength),at,attack);
      target(g.gain,0,at+attack*3,decay);
      return g;
    }
    function ring(hz,amp,decay,attack=.003){
      osc(c,'sine',hz,envelope(amp,t,attack,decay),t,t+attack*3+decay*8);
    }
    function rub(hz,q,amp,decay,offset=0,attack=.003){
      if(!grain){
        grain=c.createBuffer(1,c.sampleRate,c.sampleRate);
        const data=grain.getChannelData(0);
        for(let i=0;i<data.length;i++)data[i]=r.range(-1,1);
      }
      const at=t+offset,n=new AudioBufferSourceNode(c,{buffer:grain});
      n.connect(filter(c,'bandpass',hz*r.range(.92,1.08),q)).connect(envelope(amp,at,attack,decay));
      n.start(at,r.range(0,.2),Math.min(.8,attack*3+decay*8));
    }
    if(lands[lastId])lands[lastId].play({ring,rub,r});
    else if(kind==='bell'){
      const f=r.range(1270,1300);
      ring(f,.061,.62);ring(f+2.2,.023,.46);ring(f*2.57,.029,.24);ring(f*4.38,.011,.105);
      rub(2600,2,.074,.012);
    }else if(kind==='horn'){
      const f=r.range(116,120);
      ring(f,.075,.46,.23);ring(f*2.01,.046,.39,.25);ring(f*3.02,.016,.36,.26);
    }else if(kind==='slide'){
      rub(370,1.5,.67,.079,0,.039);rub(1080,1,.17,.059,.052,.024);
      rub(246,5,.49,.048,.099,.023);
    }else if(kind==='shut'){
      rub(182,3,2.2,.041,0,.006);rub(470,2,.57,.019,.014);
      ring(147,.075,.031,.005);ring(321,.028,.019,.006);
    }else if(kind==='cloth'){
      rub(810,.65,.39,.071,0,.046);rub(2480,.8,.14,.056,.118,.032);
    }else if(kind==='paper'){
      rub(2200,.7,.18,.058,0,.016);rub(3540,.9,.096,.049,.107,.011);
    }else{
      rub(780,3,.86,.017);rub(1830,4,.33,.013,.036);
    }
    return true;
  }
  return {music,weather,prepare,cue,leave(){cueLevel(true);},hidden(value){hidden=value;cueLevel();}};
}

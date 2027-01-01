import {filter,gain,pan,route,target} from '../../src/audio/nodes.js';
import {score} from './score.js';
import {active,channel,here} from './dial.js';
import {gesture} from './journey-song.js';
import {souvenir,wetSeason} from './roof.js';
import {mountainRain} from './rain.js';
import {timbre,voicing} from './timbre.js';
import {streambed,droplet} from './streambed.js';
import {waterPan} from './brook.js';
import {answer} from './river-song.js';
import {chimes} from './signals.js';
import {terrain} from './terrain.js';

const {min,max,ceil,floor,sqrt}=Math;
const indoor=part=>!['cup','pearl','glass','stone','ash'].includes(part);
// An unvisited station can be heard on the dial. Tuning it cannot make
// tomorrow's train run, or put a coat in a lane we haven't visited.
function program(s,n,start){
  const p={...s,scene:n,start};
  if(n===3&&s.hills==null){p.hills=start;p.service={kind:'quiet'}}
  if(n===4)p.garden??=start;
  if(n===5)p.brook??=start;
  if(n===8&&s.alley==null){p.alley=start;p.visitor=null}
  return p;
}
function shade(s,n){
  if(n===0)return s.lamp?1:.07;
  if(n===1)return s.lamp?1:.18;
  if(n===2)return s.tied?.46:1;
  if(n===6)return .18+.86*s.fire;
  if(n===8)return .16+.84*s.blind;
  return 1;
}
function seat(c,dest){
  // A dark, asymmetrical return from the timber, distinct from the cup.
  const wood=filter(c,'lowpass',1580,.61);
  const direct=gain(c,1,dest);route(direct,wood);
  for(const [dt,x,v] of [[.039,-.69,.115],[.051,.74,.119],[.094,.35,.081],[.139,-.46,.059],[.22,.12,.046]]){
    const echo=new DelayNode(c,{delayTime:dt,maxDelayTime:.25});
    route(wood,echo);route(echo,gain(c,v,pan(c,x,dest)));
  }
  return direct;
}

// Schedule on the audio clock. A hand movement, a hidden canvas, a cold
// page turn and a late arrival never choose another service or another sky.
function create(c,{seed,radio,music,surroundings,report,ocean,rainSend,reeds}){
  const offline=typeof c.startRendering==='function';
  // In a long offline render the rain may already be an hour ahead of the
  // score. Each reader keeps its own small window of the same sequence.
  const drops=wetSeason(seed),rain=mountainRain(c,seed,wetSeason(seed)),firstPhrase=souvenir(seed);
  const stream=streambed(c,seed);
  const samples=new Map(),speaker=seat(c,radio),bowl=seat(c,music);
  const light=gain(c,1,speaker),starts=[];
  let lastLevel,lastTouch,lastHand=-Infinity;
  function sample(id,make){
    const pcm=samples.get(id)??make();
    samples.delete(id);samples.set(id,pcm);
    // Current sources retain their own buffers until the note is over.
    if(samples.size>44)samples.delete(samples.keys().next().value);
    return pcm;
  }
  const bed=filter(c,'lowpass',5700,.7);
  route(bed,gain(c,1.88,surroundings));
  const inputs=new Map(),fields=new Map(),beds=new Map();
  function field(n){
    if(!inputs.has(n))inputs.set(n,gain(c));
    return inputs.get(n);
  }
  function landscape(n){
    if(!fields.has(n)){
      if(n===3)fields.set(n,{render:rain,out:bed});
      else if(n===5)fields.set(n,{render:stream,out:surroundings});
      else if(n===8||n===9)fields.set(n,{render:mountainRain(c,seed+7919*n,()=>[]),out:n===8?reeds:rainSend});
      else fields.set(n,{render:terrain(c,seed,n),out:n===0?ocean:field(n)});
    }
    return fields.get(n);
  }
  let epoch=0,until=0,current,keys,pump,aligned=false,playing=false,letter;
  let surface,lastDrop,lastStroke,reading;
  function band(at,outputs){
    const players=new Map();
    const ports=outputs.map(dest=>{
      const bus=gain(c,0,dest);
      target(bus.gain,1,at,.263);
      return bus;
    });
    let retired=false;
    function play(b,at,when,length,make){
      const skip=max(0,at-when);
      if(skip>=length-.003)return;
      const source=new AudioBufferSourceNode(c,{buffer:b});
      const chain=make(source,ports,when,skip,length);
      players.set(source,max(when,at));
      // Offline the render thread can be many blocks ahead of onended.
      // Disconnecting its filters here would crop their tails at a random
      // sample. Let the whole offline graph live until rendering completes.
      if(!offline)source.onended=()=>{
        players.delete(source);source.disconnect();
        for(const n of chain)n.disconnect();
        if(retired&&!players.size)for(const p of ports)p.disconnect();
      };
      source.start(max(when,at),skip,length-skip);
      source.stop(when+length);
    }
    function release(when,cut){
      retired=true;
      for(const p of ports)target(p.gain,0,when,cut?.008:.148);
      for(const [source,start] of players)source.stop(when+(cut||start>=when?0:1.2));
      if(!players.size&&!offline)for(const p of ports)p.disconnect();
    }
    function space(when,end,depth){
      // Only lower the accompaniment. The third port carries the actual
      // strokes of the hand. A changed mind can move the return date.
      for(const p of ports.slice(0,2)){
        p.gain.cancelScheduledValues(when);
        target(p.gain,depth,when,.239);target(p.gain,1,end,.91);
      }
    }
    return {play,release,space};
  }
  function key(n,at,voices=keys){
    const pcm=sample(n.part+n.n,()=>timbre(c,n.n,n.part));
    const t=n.t-epoch,life=min(pcm.duration,n.duration);
    const [amount,cutoff,attack,tail]=voicing(n);
    const amp=n.v*amount*(1+.071*min(0,n.n/12))*sqrt(2)*2.72;
    voices.play(pcm,at,t,life,(src,ports,time,skip,duration)=>{
      const pos=pan(c,n.x,ports[n.shade?3:n.tag==='finger'?2:indoor(n.part)?0:1]);
      const tone=filter(c,'lowpass',cutoff,.62);
      const env=gain(c,0,pos);
      route(src,tone);route(tone,env);
      const release=duration-tail;
      const level=amp*Math.exp(-max(0,skip-release)*6/tail);
      target(env.gain,level,time+skip,attack);
      target(env.gain,0,time+max(release,skip+.014),tail/6);
      report(n.tag||n.part,n.t,n.n);
      return [tone,env,pos];
    });
  }
  function bubble(voices,at,t,n,x,v,port){
    const pcm=sample('bubble'+n,()=>droplet(c,n));
    voices.play(pcm,at,t-epoch,pcm.duration,(src,ports)=>{
      const pos=pan(c,x,ports[port]),level=gain(c,v,pos);
      route(src,level);return [level,pos];
    });
  }
  function hands(s,at){
    const now=at+epoch,d=s.drop;
    if(d&&d!==lastDrop){
      lastDrop=d;
      if(now-d.t<.24){
        const x=waterPan(d.u);
        bubble(beds.get(5),at,now,d.n,x,.77,0);
        if(keys?.scene===5)key({t:now,n:d.n,v:.553,duration:3.16,x,part:'silk',tag:'finger'},at);
      }
    }
    if(!s.replying||surface&&(keys?.scene!==5||surface.music))return;
    // Only the reply is cancellable. The hand can leave before the fish
    // arrives without muting a string or restarting the current.
    const pending=answer(s,s.replying).filter(n=>n.t>=now);
    if(!pending.length)return;
    // A turn of the dial can retire the pitched line. Never cancel and
    // re-attack a bubble that was already on its way to the surface.
    if(!surface){
      surface={water:band(at,[surroundings]),phrase:s.replying};
      for(const n of pending)bubble(surface.water,at,n.t,n.n,n.x,.396,0);
    }
    if(keys?.scene===5){
      surface.music=band(at,[speaker,bowl]);
      keys.space(at,pending.at(-1).t-epoch+.91,s.replying.kind==='your'?.156:.31);
      for(const n of pending)key(n,at,surface.music);
    }
  }
  function batch(at,horizon,chunk){
    const now=at+epoch;
    for(const wet of beds.values()){
      // Buffer boundaries are whole seconds on the valley clock.
      const h=wet.origin;
      wet.cursor=max(wet.cursor,floor(now-h));
      const stop=min(ceil(horizon+epoch-h),wet.cursor+chunk);
      while(wet.cursor<stop){
        const duration=min(4,stop-wet.cursor),t=h+wet.cursor;
        const b=wet.render(wet.cursor,duration);
        wet.play(b,at,t-epoch,duration,(src,[port])=>{route(src,port);return []});
        wet.cursor+=duration;
      }
    }
    if(keys){
      const start=max(keys.cursor,now-18);
      const end=min(horizon+epoch,max(now,start)+chunk);
      if(end>start){
        for(const n of score(keys.program,start,end,drops))key(n,at);
        keys.cursor=end;
      }
    }
  }
  function tend(at=c.currentTime,runway=4){
    if(!playing||!aligned||(!beds.size&&!keys)||at>=until)return;
    // Only split the initial preparation into little pieces. An interval
    // can arrive a minute late in a hidden tab. Each scheduled refill has
    // to cover its entire horizon without depending on another timer.
    batch(at,until,offline?Infinity:runway);
    if(!offline&&!pump&&([...beds.values()].some(b=>b.origin+b.cursor<until+epoch)||keys&&keys.cursor<until+epoch)){
      pump=setTimeout(()=>{pump=null;tend()},42);
    }
  }
  function reconcile(at,cut=false){
    if(!aligned||!current)return;
    const s=current;
    const creek=s.scene===5;
    const layers=s.scene<3?(s.scene===2&&s.peek?[0,9]:[0]):[s.scene];
    const tune=channel(s),part=tune===7&&!s.writing?null:tune;
    for(const [id,wet] of beds){
      if(cut||!layers.includes(id)){wet.release(at,cut);beds.delete(id)}
    }
    if(surface&&(cut||!creek||surface.phrase!==s.replying)){
      if(creek&&!cut&&!s.replying&&keys?.scene===5)keys.space(at,at+1.21,.49);
      surface.music?.release(at,cut);surface.water.release(at,cut);surface=null;
    }else if(surface?.music&&part!==5){
      surface.music.release(at,cut);surface.music=null;
    }
    const memory=part===3?s.remembered:part===7?s.writing:part===5?s.drifter:null;
    const date=part===3?s.hills:part===4?s.garden:part===5?s.brook:part===8?s.alley:null;
    if(keys&&(cut||keys.scene!==part||keys.memory!==memory||keys.date!==date||
        (part===4||part===5)&&keys.program.hills!==s.hills)){
      keys.release(at,cut);keys=null;
    }
    if(!playing)return;
    let entering=false;
    for(const id of layers){
      if(beds.has(id))continue;
      const origin=id===3?s.hills:id===5?s.brook:0;
      if(origin==null)continue;
      const {out,render}=landscape(id);
      beds.set(id,{...band(at,[out]),origin,cursor:max(0,floor(at+epoch-origin)),render});
      entering=true;
    }
    if(!keys&&part!=null){
      entering=true;
      const start=starts[part]??=s.start??(at+epoch);
      const music=program(s,part,start);
      if(part===7){
        // A stroke made while the radio was off gets a first reading.
        // Coming back to the same stroke does not restart the piece.
        if(lastStroke!==s.writing){
          lastStroke=s.writing;
          reading={...lastStroke,t:max(lastStroke.t,s.start??(at+epoch))};
        }
        music.writing=reading;
      }
      keys={...band(at,[speaker,bowl,speaker,light]),scene:part,memory,date,
        program:music,cursor:at+epoch-17};
    }
    const level=shade(s,part);
    if(lastLevel!==level){target(light.gain,level,at,lastLevel==null?.01:.198);lastLevel=level}
    if(s.touch&&s.touch!==lastTouch){
      lastTouch=s.touch;
      const now=at+epoch;
      if(keys&&here(s)&&now-s.touch.t<.31&&now-lastHand>.35){
        for(const n of gesture(s,s.touch,now))key(n,at);
        lastHand=now;
      }
    }
    if(creek&&beds.has(5))hands(s,at);
    if(entering||!pump)tend(at,8);
  }
  function mix(s,at){
    // Keep only acoustic state. A mutable photo or an old canvas cannot
    // reach the engine through the score.
    const {scene,hills,garden,service,pin,live,pure,brook,drifter,resonance,drop,replying}=s;
    const {alley,visitor,writing,touch,start,postPhrase,lamp=true,fire=.49,tied,blind=.815,peek}=s;
    if(!offline&&s.playing===false)return;
    if(s.letterBeats&&scene===3&&here(s)&&s.volume&&s.music)
      letter??={beats:s.letterBeats,since:at+epoch};
    current={scene,hills,garden,service,remembered:s.remembered??letter,pin,live,pure,seed,firstPhrase,
      alley,visitor,writing,touch,start,postPhrase,lamp,fire,tied,blind,peek,
      brook,drifter,resonance,drop,replying,leaf:s.leaf&&{stream:s.leaf.stream}};
    if(offline||playing)reconcile(at);
  }
  function align(offset,at){
    clearTimeout(pump);pump=null;
    epoch=offset;aligned=true;until=at;
    reconcile(at,true);
  }
  function fill(end){
    until=end;
    clearTimeout(pump);pump=null;
    tend(c.currentTime,Infinity);
  }
  function play(on,at){
    playing=on;
    if(!on){clearTimeout(pump);pump=null;return}
    reconcile(at);
  }
  return {mix,align,fill,play,rain:true,continuous:true,chimes,rail:{platform:2.08,garden:.59,creek:.41,field}};
}
export const ensemble={active,create};

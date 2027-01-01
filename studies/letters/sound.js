import {gain,filter,pan,target,route,finishRoutes} from '../../src/audio/nodes.js';
import {min,max,sin,cos,rng,clamp} from './atelier.js';
import {rain} from './rain.js';
import {outdoors} from './fields.js';
import {materials,seaBed} from './foley.js';
import {seaBreeze} from './weather.js';
import {footfalls} from './journey.js';
import {swell,voyage} from './tide.js';

// Crossfade the release back into the opening only in the playback copy.
// Starting at zero keeps the entire first phrase. Subsequent laps join at n.
export function record(c,original){
  const n=Math.min(Math.round(3*original.sampleRate),Math.floor(original.length/7));
  const b=c.createBuffer(original.numberOfChannels,original.length,original.sampleRate);
  for(let j=0;j<b.numberOfChannels;j++){
    const a=b.getChannelData(j);
    a.set(original.getChannelData(j));
    for(let i=0;i<n;i++){
      const p=(i+1)/n*Math.PI/2,k=a.length-n+i;
      a[k]=a[k]*cos(p)+a[i]*sin(p);
    }
  }
  return {buffer:b,loopStart:n/b.sampleRate};
}

export function transmission(scene,gap){
  const v=clamp(gap);
  if(scene>=3)return {level:0,cutoff:1900,horn:0,room:[.08,.054,.025,.16,.128,.077][scene-3],
    shelf:[-1.3,-.65,-.51,-2.5,-1.4,-1.3][scene-3],hull:0,summer:0};
  if(scene===1)return {level:.56,cutoff:909,horn:.93,room:.113,shelf:-2.8,hull:1,summer:0};
  if(scene===2)return {level:.91,cutoff:6980,horn:.74,room:.044,shelf:-.5,hull:0,summer:1};
  return {level:.17+.83*v**.68,cutoff:457+8440*v,horn:.814,room:.162-.091*v,
    shelf:-3.5+3*v,hull:0,summer:0};
}

// All buses exist before the first frame. Offline renders use exactly the
// same routing, material samples, weather time and event ownership.
export function createSea(c,{seed=1,destination=c.destination,report=()=>{},perform}={}){
  const mono=materials(c,seed),master=gain(c,0,destination);
  const clean=filter(c,'highpass',36,.62);route(clean,master);
  const surroundings=gain(c,0,clean),outside=gain(c,0,surroundings);
  const glass=filter(c,'lowpass',4000,.62);route(glass,outside);
  const rainSend=gain(c,0,surroundings),lane=gain(c,0,surroundings);
  const reeds=filter(c,'lowpass',1330,.63);
  route(reeds,lane);
  for(const [time,p] of [[.068,-.49],[.114,.58]]){
    const wall=new DelayNode(c,{delayTime:time,maxDelayTime:.144});
    route(reeds,wall);route(wall,gain(c,.221,pan(c,p,lane)));
  }
  let drizzle;
  const music=gain(c,0,clean);
  const radio=filter(c,'highshelf',1150,.67,-1);
  const cabinet=perform?pan(c,0,music):music;
  route(radio,cabinet);
  const ocean=perform?gain(c):null;
  const player=perform?.(c,{seed,radio,music,surroundings,report,ocean,rainSend,reeds});
  const split=player?.continuous?route(ocean,new ChannelSplitterNode(c,{numberOfOutputs:2})):null;
  const air=outdoors(c,seed,surroundings,record,report,player?.rail);
  const returnPath=gain(c,0,music);
  for(const [delayTime,p] of [[.012,-.65],[.021,.63]]){
    const d=new DelayNode(c,{delayTime,maxDelayTime:.026});
    route(radio,d);route(d,pan(c,p,returnPath));
  }
  const hull=gain(c,0,surroundings),porch=gain(c,0,surroundings);
  const mouth=gain(c,0,glass),hornPan=pan(c,.04,mouth),foam=[],sea=[],gust=[];
  const effects=new Set(),last=new Map();
  let selection=null,current=null,previous=null;
  for(let j=0;j<2;j++){
    const dir=j?.714:-.714,bed=pan(c,dir,glass);
    const a=split?gain(c):new AudioBufferSourceNode(c,{buffer:seaBed(c,47831+seed+37*j,17.33+3.1787*j),loop:true});
    if(split)split.connect(a,j);
    const depths=filter(c,'lowpass',610,.53),tip=filter(c,'highpass',855,.55);
    route(a,depths);route(a,tip);
    const body=gain(c,0,bed),crest=gain(c,0,bed);
    sea.push(body.gain);foam.push(crest.gain);route(depths,body);route(tip,crest);
    const leaves=filter(c,'bandpass',2310,.68),wind=gain(c,0,pan(c,dir,porch));
    route(a,leaves);route(leaves,wind);gust.push(wind.gain);
    if(!split)a.start();
  }
  const touches={slide:[.26,.04],shut:[.39,.02],lamp:[.26,.57],wipe:[.132,.023],
    paper:[.26,.34],cloth:[.46,.54],bell:[.36,-.47],
    knock:[.064,-.59],drip:[.106,-.18],china:[.53,.56],pool:[.15,-.061],coal:[.25,-.321],
    sand:[.088,.021],sweep:[.65,.36],reed:[.28,.47]};
  function sound(kind,at,level,position,dest,variant=0,rate=1,scheduled=false){
    if(level<=0)return;
    const b=mono(kind,variant);
    const src=new AudioBufferSourceNode(c,{buffer:b,playbackRate:rate});
    const amp=gain(c,level);
    route(src,amp);route(amp,position===null?dest:pan(c,position,dest));
    if(scheduled)effects.add(src);
    src.onended=()=>{effects.delete(src);src.disconnect();amp.disconnect()};
    src.start(at);
  }
  let patch=0;
  function touch(kind,level=1,at=c.currentTime){
    const p=touches[kind];
    if(!p||!(level>0)||at-(last.get(kind)??-100)<p[0])return false;
    last.set(kind,at);
    if(kind==='sand'){
      const i=patch++%17;
      sound(kind,at,clamp(level),p[1],surroundings,i,.982+.058*sin(3.87*i));
      return true;
    }
    const seat=kind==='bell'?porch:surroundings;
    sound(kind,at,clamp(level),p[1],seat,0,.99+.021*sin(at*1.7));return true;
  }
  let steps;
  function crossLane(at){
    for(const [i,p] of (steps??[]).entries()){
      if(p.time-epoch<at)continue;
      sound('step',p.time-epoch,p.level*.52,(p.x-.5)*1.61,reeds,i%4,.98+.057*sin(i*11.37),true);
    }
  }
  function mix(m,at=c.currentTime){
    const {scene,gap,volume=.82,music:musicLevel=.82,sea:seaLevel=.82}=m;
    const entered=previous?.scene!==scene;
    const peek=scene===2&&!!m.peek;
    air.mix(m,at,epoch);
    if(scene===8&&!steps){
      steps=footfalls(m);
      if(steps.length)report('steps',steps[0].time);
      crossLane(at);
    }
    const atStation=scene===3&&!player?.rain;
    if(!player?.continuous&&(peek||atStation||scene===8)&&!drizzle){
      const b=record(c,rain(c,seed+615));
      drizzle=new AudioBufferSourceNode(c,{...b,loop:true});
      route(drizzle,rainSend);route(drizzle,reeds);drizzle.start(at);
    }
    if(entered||peek!==previous.peek)target(rainSend.gain,peek?1:atStation?1.55:0,at,peek?.48:.29);
    const blind=m.blind??.815;
    if(entered||scene===8&&previous.blind!==blind){
      target(lane.gain,scene===8?.76+.85*blind:0,at,entered?.29:.109);
      target(reeds.frequency,830+4570*blind,at,.148);
    }
    const held=!!m.carrying&&!!player;
    if(entered||previous.gap!==gap||peek!==previous.peek||held!==previous.held){
      const {level,cutoff,horn,room,shelf,hull:wood,summer}=transmission(scene,gap);
      const tau=previous?(entered?.31:.075):.002;
      for(const [param,value] of [[outside.gain,peek?level*.33:level],[glass.frequency,cutoff],[mouth.gain,horn],
        [returnPath.gain,held?room*.28:room],[radio.gain,held?shelf+2.1:shelf],[hull.gain,wood],[porch.gain,peek?summer*.44:summer]]){
        target(param,value,at,tau);
      }
      if(player)target(cabinet.pan,held?0:-.115,at,entered?tau:.136);
    }
    if(previous?.music!==musicLevel||previous?.volume!==volume)target(music.gain,musicLevel*volume,at,.121);
    if(previous?.sea!==seaLevel||previous?.volume!==volume)target(surroundings.gain,seaLevel*volume,at,.079);
    player?.mix(m,at,epoch);
    previous={scene,gap,peek,blind,music:musicLevel,sea:seaLevel,volume,held};
  }

  // The music source is independent of the environmental clock. A pinned
  // recording survives a crossing without a seek, restart or second source.
  // Edits made in silence can retire a different recording before the
  // device wakes. Keep a pinned or unchanged recording at the same sample.
  function retire(id,at=c.currentTime){
    if(current&&selection!==id){
      target(current.fader.gain,0,at,.009);
      current.source.stop(c.state==='suspended'?at:at+.091);
      current=null;selection=null;
    }
  }
  function tune(id,track,at=c.currentTime){
    if(selection===id)return false;
    if(current){
      target(current.fader.gain,0,at,.354);current.source.stop(at+3.4);current=null;
    }
    selection=id;
    if(!track)return false;
    const source=new AudioBufferSourceNode(c,{...track,loop:true});
    const fader=gain(c,0,radio);
    route(source,fader);target(fader.gain,[.91,.88,.77,.79,.86,.89,.82,.88,.78][id],at,.44);
    current={source,fader};
    source.onended=()=>{source.disconnect();fader.disconnect()};
    source.start(at);
    return true;
  }

  // The scheduler can run while the screen is asleep. Its regular knots are
  // measured against the same epoch as the moving front on the water.
  const step=.125;
  let epoch=0,cursor=0,previousAir=0,previousCall=-1,previousLap=-1,lastBell=-100;
  function align(world,at=c.currentTime){
    for(const src of effects)src.stop(at);
    effects.clear();
    for(const p of [...sea,...foam,...gust,hornPan.pan])p.cancelScheduledValues(at);
    epoch=world-at;cursor=at;previousCall=-1;previousLap=Math.floor(world/6.25)-1;
    previousAir=seaBreeze(world).sail;lastBell=at-10;
    air.align(epoch,at);crossLane(at);player?.align(epoch,at);
  }
  function fill(until){
    player?.fill(until);
    cursor=max(cursor,c.currentTime);
    if(player?.chimes){
      // Include the last fractional step, just like the regular sea knots.
      const end=cursor+Math.ceil((until-cursor)/step)*step;
      for(const {t,weight} of player.chimes(cursor+epoch,end+epoch)){
        sound('bell',t-epoch,.282+weight*.11,-.495,porch,0,1,true);
        report('bell',t);
      }
    }
    for(;cursor<until;cursor+=step){
      const time=cursor+epoch,air=seaBreeze(time),pass=voyage(time,seed);
      for(let j=0;j<2;j++){
        const side=time-j*.56,b=swell(side),w=air.at(j?.44:.02);
        target(sea[j],.146+.37*b**1.51,cursor,.215);
        target(foam[j],.025+.201*swell(side-.49)**2,cursor,.184);
        target(gust[j],.012+.194*w**1.85,cursor,.151);
      }
      target(hornPan.pan,clamp((pass.u-.5)*1.9,-.65,.65),cursor,.4);
      const due=pass.centre-.392;
      if(pass.calls&&previousCall!==pass.centre&&time<=due&&time+step>due){
        const at=due-epoch;
        sound('hull',at,.843,.03,hull,0,1,true);
        sound('horn',at+.392,.96,null,hornPan,0,1,true);
        previousCall=pass.centre;report('horn',pass.centre);
      }
      if(!player?.chimes&&air.sail>.27&&previousAir<=.27&&cursor-lastBell>5.3){
        sound('bell',cursor,.282+air.paper*.11,-.495,porch,0,1,true);
        lastBell=cursor;report('bell',time);
      }
      previousAir=air.sail;
      const i=Math.floor(time/6.25);
      if(i!==previousLap){
        const r=rng(seed+i*8239),due=i*6.25+r(1.29,3.77);
        if(time<=due&&time+step>due){
          const x=r(-.78,.78),a=due-epoch;
          sound('lap',a,r(.31,.74),x,glass,i%4,r(.78,1.16),true);
          if(r()>.37)sound('creak',a+.69,r(.31,.93),-.32*x,hull,i%3,r(.86,1.14),true);
          previousLap=i;
        }
      }
    }
  }
  function play(on,at=c.currentTime){
    target(master.gain,on?1:0,at,on?.29:.054);
    player?.play(on,at);
  }
  return {touch,mix,tune,retire,fill,align,play,prepare:()=>finishRoutes(c)};
}

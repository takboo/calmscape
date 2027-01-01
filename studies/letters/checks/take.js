// A single possible visit. The film chooses a day, never a train or a walker.
import {smooth,lerp,sin,cos,surface} from '../atelier.js';
import {camera,newVisit,evolve} from '../tide.js';
import {weather} from '../station/weather.js';
import {platform} from '../station/view.js';
import {folio} from '../folio.js';
import {apply} from './gestures.js';

export const duration=234;
export const fps=30;
export const seed=1444;

export function directions(){
  const s=newVisit(null,seed),out=[];
  const set=(t,changes={},cue,level=1)=>out.push([Math.round(t*fps)/fps,changes,cue,level]);
  const travel=(time,scene)=>set(time,{scene},'paper',.44);
  function tune(t,setting,d,left,right,sound){
    const frames=Math.round(d*fps);
    for(let i=0;i<=frames;i++){
      const v=lerp(left,right,smooth(i/frames));
      set(t+i/fps,{[setting]:v},i%9===0?sound:null,.47);
    }
  }
  function slide(t,d,left,right){
    for(let i=0;i<=d*fps;i++){
      const v=i/(d*fps),gap=lerp(left,right,smooth(v));
      set(t+i/fps,{gap},!i||i===23?'slide':gap<.001?'shut':null,.49);
    }
  }
  function read(start,closer,end){
    set(start,{reading:true},'paper',.27);
    if(closer){
      for(let j=0;j<=32;j++)set(closer+j/fps,{reach:smooth(j/32)});
      for(let j=0;j<=27;j++)set(end-1.18+j/fps,{reach:1-smooth(j/27)});
    }
    set(end,{reading:false,reach:0},'paper',.18);
  }
  function rub(at,d,x0,y0,x1,y1,arch){
    for(let i=0;i<=d*fps;i++){
      const t=at+i/fps,k=smooth(i/(d*fps));
      const u=lerp(x0,x1,k),v=lerp(y0,y1,k)-arch*sin(Math.PI*k);
      set(t,{finger:[u,v,!i]},i%8?null:'wipe',.24);
    }
  }
  function remember(start,end){
    set(start,{recall:true},'paper',.27);
    set(end,{recall:false},'paper',.18);
  }
  set(0,{scene:0,volume:.95,music:.82,sea:.93,pin:3});
  slide(1.66,1.7,s.gap,.634);
  set(4.64,{lamp:false},'lamp',.73);
  read(6.02,null,8.92);
  travel(10.04,1);
  rub(11.23,1.2,.295,-.09,-.68,.074,.147);
  rub(12.6,1.2,-.64,.123,.54,.15,.069);
  rub(14,.9,.51,.22,-.48,.33,-.063);
  remember(16.8,19.9);
  travel(21.7,2);
  for(let i=0;i<28;i++)set(22.97+i/fps,{grip:-.717*smooth(i/27)});
  set(23.91,{grip:null,kick:-.73},'bell',.59);
  // Give the wind time to find the curtain on its own.
  set(32.66,{tied:true},'cloth',.48);
  set(34.8,{peek:true},'paper',.52);

  const station=40,garden=102;
  travel(station,3);
  set(station+3.84,{plaque:-1});
  set(station+7.42,{puddle:[.377,.62]},'drip',.76);
  set(station+9.63,{puddle:[.418,.67]},'drip',.79);
  set(84.5,{pin:4});
  read(98.03,null,100.73);
  travel(garden,4);
  set(118.86,{tea:-1},'china',.63);
  travel(127,5);
  set(130.4,{pool:[.451,.416]},'pool',.66);
  set(137.96,{release:true});
  remember(140,143.08);
  travel(145,6);
  tune(148.73,'fire',1.23,s.fire,1,'coal');
  tune(154.18,'fire',1.94,1,.232,'coal');
  travel(161,7);
  set(161,{pin:null});
  // The long stroke is one tide. A little sun rests above it.
  function draw(at,frames,f){
    for(let i=0;i<=frames;i++){
      const p=f(smooth(i/frames));
      set(at+i/fps,{trace:[...p,!i]});
    }
  }
  draw(164.11,83,t=>[.117+.545*t,.656+.063*sin(t*12.63+.19)-.039*t]);
  draw(167.47,72,t=>[.342+.078*cos(6.21*t+.25),.337+.189*sin(6.21*t+.25)+.013*t]);
  draw(170.52,47,t=>[.471+.176*t,.374-.073*sin(5.82*t)-.026*t]);
  read(173.02,174.05,176.83);
  travel(178,8);
  tune(180.51,'blind',1.8,s.blind,.20,'reed');
  tune(184.02,'blind',1.38,.20,1,'reed');
  remember(188.82,192.23);
  read(197.1,null,199.7);
  travel(222,0);
  set(225.2,{lamp:true},'lamp',.61);
  slide(228.5,1.3,.634,.394);

  // Replay the plaque physics once at capture cadence to put its wood
  // contact and the eaves' droplets at their actual times on the audio bus.
  const sim=weather(platform(camera(1600,1000)),(kind,x,amount,t)=>{
    set(station+t,{},kind==='knock'?'knock':'drip',amount*(kind==='water'?.41:.76));
  });
  const flicks=out.filter(([,a])=>a.plaque);
  for(let i=station*fps;i<garden*fps;i++){
    for(const [at,a] of flicks)if(i===Math.round(at*fps))sim.release(0,true,a.plaque);
    sim.tick(1/fps);
  }
  return out.sort(([a],[b])=>a-b);
}

export function roll(){
  const L=camera(1600,1000),g=surface(L.W,L.H,true),pages=folio(g,L);
  const state={...newVisit(null,seed),playing:true,platform:weather(platform(L))};
  const points=directions();
  let frame=0,next=0;
  return (through=frame)=>{
    const skip=through>frame;
    let t;
    do{
      t=frame++/fps;
      while(next<points.length&&points[next][0]<=t+.0001){
        const [at,s]=points[next++];
        if(s.scene!=null&&s.scene!==state.scene)state.photo=pages.depart(state,at);
        apply(state,L,at,s);
      }
      if(state.scene===3)state.platform.tick(1/fps);
      evolve(state,t,1/fps);
    }while(frame<=through);
    pages.draw(state,t,t,skip);
    return g.canvas.toDataURL('image/jpeg',.965).split(',')[1];
  };
}

import {abs,clamp,sin,cos,max} from './atelier.js';
import {platform} from './station/view.js';
import {cup,hearth,sand,pebble,cord,steam,rake,pressure,levelSand,disturb} from './journey.js';

const by=id=>document.getElementById(id);
export const localProps=[['puddle','sign'],['tea'],['stream'],['flame'],['sand','stone'],['blind','tassel']];

export function inlandHands(s,{layout,sound,refresh,visualTime,still,waterMotion,playAlong}){
  function place(m,zone){
    const L=layout(),{W,H}=L;
    if(m.scene===3){
      const [x,y,k]=platform(L).board,a=m.platform.pose.angle;
      zone('puddle',W*.394,H*.617,W*.278,H*.185);
      zone('sign',x-175*k*sin(a),y+175*k*cos(a),k*(127+158*abs(sin(a))),271*k);
    }
    if(m.scene===4){
      const [x,y,k]=cup(L);
      zone('tea',x,y-141*k,167*k,298*k);
    }
    if(m.scene===5)zone('stream',.5*W,H*.435,W*.9,H*.59);
    if(m.scene===6){
      const [x,y,k]=hearth(L);
      zone('flame',x,y-62*k,k*415,272*k);
    }
    if(m.scene===7){
      const {x,y,w,h}=sand(L),[a,b,r]=pebble(L);
      zone('sand',x+w/2,y+h/2,w,h);zone('stone',a,b,r*2.36,r*1.55);
    }
    if(m.scene===8){
      const [x,y,k]=cord(L,m.shade);
      zone('blind',W*.51,y-27*k,W*.95,137*k);
      zone('tassel',x,y+53*k,90*k,165*k);
    }
  }
  function tapWater(x,y){
    const L=platform(layout()),d=max(1,(y-L.hy)/L.eye);
    if(!still())s.platform.ripple(x,y,d,1.61);
    sound.touch('drip',.79);refresh();
  }
  function fire(v){
    const amount=clamp(v);
    if(s.fire===amount)return;
    s.fire=amount;sound.listen();sound.touch('coal',.51);refresh();
  }
  function raise(v){
    const amount=clamp(v);
    if(s.blind===amount)return;
    s.blind=amount;sound.listen();sound.touch('reed',.52);refresh();
  }
  function flick(dir=-1){
    if(!still())s.platform.release(0,true,dir);
    else sound.touch('knock',.69);
    refresh();
  }
  function draw(x,y,start){
    const first=!s.furrows.length;
    if(!rake(s,layout(),x,y,start))return;
    if(first)sound.listen();
    sound.touch('sand',pressure(s,s.time()));refresh();
  }
  function brush(side){
    if(s.stir&&visualTime()-s.stir.t<.52&&!still())return;
    steam(s,visualTime(),side);
    sound.touch('china',.63);refresh();
  }
  function water(x,y,start){
    const L=layout(),{W,H}=L,t=visualTime(),u=x/W,v=y/H;
    if(start){
      const shoal=s.pond?.positions(L,s,t);
      disturb(s,t,u,v);
      if(shoal)s.ripples.at(-1).shoal=shoal;
      if(!waterMotion)sound.touch('pool',.66);
    }
    if(start||!s.lure||Math.hypot(s.lure.u-u,s.lure.v-v)>.042)s.lure={t,u,v};
    else Object.assign(s.lure,{u,v});
    waterMotion?.(start?'down':'move',u,v);
    refresh();
  }
  function begin(p){
    const {x,y}=p;
    switch(p.el.id){
      case 'sign':
        p.reach=max(52,y-platform(layout()).board[1]);p.clock=performance.now();
        p.angle=s.platform.pose.angle;p.speed=0;s.platform.take();break;
      case 'puddle':tapWater(x,y);break;
      case 'tea':brush(x>cup(layout())[0]?1:-1);break;
      case 'stream':water(x,y,true);break;
      case 'flame':p.origin=s.fire;break;
      case 'sand':p.before=s.imprint;draw(x,y,true);break;
      case 'tassel':case 'blind':p.origin=s.blind;break;
    }
  }
  function move(p,x,y,dx,dy){
    switch(p.el.id){
      case 'sign':{
        const now=performance.now(),old=s.platform.pose.angle;
        s.platform.hold(p.angle-Math.atan2(dx,max(36,p.reach+dy)));
        p.speed=clamp(.22*p.speed+.78*(s.platform.pose.angle-old)*1000/max(12,now-p.clock),-6,6);
        p.clock=now;refresh();break;
      }
      case 'tea':if(abs(dx)>5)brush(dx<0?-1:1);break;
      case 'stream':water(x,y,false);break;
      case 'flame':fire(p.origin-dy/(189*hearth(layout())[2]));break;
      case 'sand':draw(x,y,false);break;
      case 'tassel':case 'blind':raise(p.origin-dy/(layout().H*.512));break;
    }
  }
  function end(p,cancel){
    const {el,moved,origin}=p;
    switch(el.id){
      case 'sign':
        if(cancel||still())s.platform.settle();
        if(!cancel){
          if(!moved)flick();
          else if(still())sound.touch('knock',.69);
          else s.platform.release(p.speed*clamp(1-(performance.now()-p.clock)/125));
        }
        refresh();break;
      case 'stream':if(s.lure)s.lure.left=visualTime();waterMotion?.(cancel?'cancel':'up');refresh();break;
      case 'flame':if(cancel)fire(origin);else if(!moved)fire(s.fire<.6?1:.16);break;
      case 'tassel':case 'blind':
        if(cancel)raise(origin);else if(!moved)raise(s.blind<.6?1:.045);break;
      case 'sand':if(p.before!==s.imprint)playAlong?.('sand');break;
      case 'stone':if(!cancel&&!moved){
        levelSand(s);sound.touch('sweep',.74);
        if(playAlong)playAlong('stone');else sound.listen();
        refresh();
      }break;
    }
  }
  function keypress(id){
    const {W,H}=layout();
    switch(id){
      case 'sign':flick();break;
      case 'puddle':tapWater(W*.395,H*.617);break;
      case 'stream':water(W*.5,H*.448,true);s.lure=null;waterMotion?.('up');break;
      case 'tea':brush(-1);break;
      case 'sand':{
        const {x,y,w,h}=sand(layout());
        const k=s.furrows.length%4;
        const first=!s.furrows.length;
        for(let i=0;i<45;i++)rake(s,layout(),x+w*(.15+i*.014),y+h*(.44+.091*k-.21*sin(i*.136+.729*k)),i===0);
        if(playAlong)playAlong('sand');else if(first)sound.listen();
        sound.touch('sand',.51);refresh();
        break;
      }
      default:end({el:by(id)},false);
    }
  }
  function adjust(id,apply,get){
    by(id).onkeydown=e=>{
      const v=get(),n={ArrowDown:v-.075,ArrowUp:v+.075,ArrowRight:v+.075,ArrowLeft:v-.075,Home:0,End:1}[e.key];
      if(n!==undefined){e.preventDefault();e.stopPropagation();apply(n)}
    };
  }
  adjust('blind',raise,()=>s.blind);adjust('tassel',raise,()=>s.blind);
  adjust('flame',fire,()=>s.fire);
  by('sign').onkeydown=e=>{
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();e.stopPropagation();flick(e.key==='ArrowLeft'?1:-1)}
  };
  by('tea').addEventListener('pointermove',e=>{
    if(!e.buttons&&e.pointerType==='mouse'&&abs(e.movementX)>1)brush(e.movementX>0?1:-1);
  });
  return {place,begin,move,end,keypress};
}

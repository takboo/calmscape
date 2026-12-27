import {rng} from '../audio/rng.js';
import {drawFire} from './firelight.js';
import {halo} from './seascape.js';
const {sin,cos,PI}=Math;
const clamp=x=>Math.min(1,Math.max(0,x));

// Independent starting points avoid rows of white dots when motion is reduced.
const r=rng(786);
const flakes=Array.from({length:112},()=>({u:r(),v:r(),d:r()**1.5,phase:r()*PI*2}));
function throughGlass(g,c,t,heat){
  const [l,top,r,b]=c.window,w=r-l,h=b-top;
  g.save();g.translate(l,top);g.beginPath();g.rect(0,0,w,h);g.clip();
  // The cottage catches a little of the same colour when the fire is high.
  const light=clamp((heat-.56)*3)*(.49+.18*sin(t*.68));
  halo(g,w*.347,h*.737,36,'#ff9f47',light);
  halo(g,w*.347,h*.737,12,'#ffe1a4',light);
  g.fillStyle='#fff9ed';
  for(const {u,v,d,phase} of flakes){
    const y=(v+t*(.031+.078*d))%1;
    const drift=sin(t*(.44+.24*d)+phase)*.037+cos(.75*t+v)*.021;
    const x=(1+u+drift*(.52+d)-y*(.036+.09*d))%1;
    const radius=.45+h*.0047*d*d;
    g.globalAlpha=(.27+.47*d)*Math.min(1,(1-y)*17,y*17);
    g.beginPath();g.ellipse(x*w,y*h,radius,radius+.26,.21,0,PI*2);g.fill();
  }
  g.restore();
}

export function snow({cue,hint,onTouch,value}){
  const film=document.createElement('canvas');
  film.width=650;film.height=382;
  const fire=film.getContext('2d');
  let heat=value,hand,stroke=-Infinity,breeze=0;
  function stoke(next,f,sound=true){
    const v=clamp(next);
    if(heat===v)return;
    if(sound){
      stroke=f.now;breeze=v>heat?1:-1;
      cue('stoke',.35+.56*v);
    }
    heat=v;onTouch(v);
  }
  function key(k,c,f){
    const to={ArrowUp:heat+.1,ArrowDown:heat-.1,Home:0,End:1}[k];
    if(to===undefined)return false;
    stoke(to,f);return true;
  }
  function input(action,x,y,c,f){
    if(action==='down'){hand={y,heat};return;}
    if(action==='move'&&hand){
      const d=hand.y-y;
      if(!hand.moved&&Math.abs(d)*c.s<3)return false;
      const h=c.pane[3]-c.pane[1];
      stoke(hand.heat+d/(h*.68),f,!hand.moved||f.now-stroke>.52);
      hand.moved=true;return;
    }
    if(action==='cancel'&&hand)stoke(hand.heat,f,false);
    if(action==='key'||action==='up'&&hand){
      if(!hand?.moved){
        if(!f.tap){hand=null;return;}
        stoke(heat>.82?.2:heat+.34,f);
      }
      hint(heat<.12?'只剩炭红':heat>.76?'火光映亮了窗角':'炉火轻响');
    }
    hand=null;
  }
  function draw(g,c,f){
    const t=f.reduced?0:f.t,[x,y,r,b]=c.stove,w=r-x,h=b-y;
    const age=f.now-stroke,breath=f.reduced?0:Math.exp(-age*2.5);
    const fuel=clamp(heat+.18*breath*breeze);
    const glow=drawFire(fire,film.width,film.height,f.reduced?0:f.now,fuel);
    throughGlass(g,c,t,fuel);
    g.globalCompositeOperation='lighter';
    halo(g,x+w*.52,y+h*.74,w*.92,'#ff7830',.037*glow+.058*fuel);
    g.save();g.translate(x+w*.53,b+h*.28);g.scale(1,.29);
    halo(g,0,0,w*.81,'#ff8c33',glow*.069+fuel*.044);
    g.restore();
    g.globalCompositeOperation='source-over';
    g.drawImage(film,x,y,w,h);
    if(breeze<=0||age>1.8||f.reduced)return;
    // Hot sparks follow the draught above the logs, never outside the arch.
    for(let i=0;i<18;i++){
      const a=age*(.63+i%5*.15)-i*.014;
      if(a<0||a>1)continue;
      const px=x+w*(.5+.21*cos(6*i)+.047*sin(i*5+a*7));
      const py=y+h*(.82-(.24+.39*((i*.32)%1))*a**.77);
      g.fillStyle=i%3?'#ffb747':'#fff3a4';
      g.globalAlpha=(1-a)*.98;
      g.beginPath();g.ellipse(px,py,1,1.1+1.7*(1-a),.46*sin(9*a+i),0,PI*2);g.fill();
    }
  }
  return {label:'拨动炉火，向上添旺，向下收小',key,input,draw,duration:2.3};
}

// Reprint the hearth at the current heat without stacking canvases on repeat visits.
snow.print=(photo,{size:[w,h],stove:[x,y,r,b]},heat)=>{
  const film=document.createElement('canvas');
  film.width=240;film.height=140;
  drawFire(film.getContext('2d'),film.width,film.height,1.8,heat);
  const next=photo.nextElementSibling;
  const card=next?.localName==='canvas'?next:document.createElement('canvas');
  card.width=448;card.height=280;card.setAttribute('aria-hidden','true');
  const g=card.getContext('2d');
  g.scale(card.width/w,card.height/h);
  halo(g,(x+r)/2,y+(b-y)*.73,(r-x)*.76,'#ff7522',.18);
  g.drawImage(film,x,y,r-x,b-y);
  if(card!==next)photo.after(card);
};

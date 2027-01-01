import {sin,cos,smooth,rng,ink,rect,ellipse,quad,haze,grad,surface,grain} from './atelier.js';
import {port} from './promontory.js';
import {coast} from './coast.js';
import {postcard} from './postcards.js';
import {cabin} from './cabin.js';
import {paper,vignette,wash} from './paint.js';
import {lightRadio} from './table.js';

function bead(g,x,y,a,k){
  const b=a*(1.16+.72*k);
  ellipse(g,x+.5,y+1,a,b,'#203e494e',-.13);
  ellipse(g,x,y,a*.87,b*.94,grad(g,x,y-b,x,y+b,'#19354190','#2638421a','#ffffce81'),-.13);
  ellipse(g,x-a*.27,y-b*.53,a*.39,b*.19,'#fffcecc7',-.38);
  ellipse(g,x+a*.13,y+b*.61,a*.52,b*.17,'#ffffd890');
}

// The haze outside belongs to the landscape. Only this layer condenses
// again after a hand has passed. Store marks in units of the glass radius.
function condensation(art){
  const fog=surface(880,880,true),r=rng(706);
  const blur=surface(124,124);
  blur.drawImage(art,0,0,124,124);
  fog.filter='blur(9px)';fog.drawImage(blur.canvas,0,0,880,880);fog.filter='none';
  rect(fog,0,0,880,880,grad(fog,161,40,664,831,'#cedaca7a','#ede7c445','#9fc1c17a','#7ca3ad82'));
  wash(fog,0,0,880,880,73,'#c8e0dd',.44,1.32);
  haze(fog,265,288,83,336,'#fff6d9',.24,.67,.41);
  haze(fog,217,296,19,331,'#fff9dc',.14,.52,.41);
  for(let i=0;i<1910;i++){
    const x=r(30,851),y=r(30,852),a=r(),d=.42+a**6*3.61;
    if(i%48===3){
      const dx=r(-6,6),dy=r(18,126);
      quad(fog,x+dx,y-dy,x-dx*.7,y-14,x,y,'#31536138',d*1.2);
      bead(fog,x,y,d+1.8,.89);
    }else bead(fog,x,y,d,r());
  }
  grain(fog,880,880,8,721);
  const mist=surface(880,880),eraser=surface(194,194);
  const p=eraser.createRadialGradient(97,97,0,97,97,97);
  for(const [v,a] of [[0,1],[.52,.98],[.72,.69],[.87,.23],[1,0]])p.addColorStop(v,ink('#000000',0,a));
  rect(eraser,0,0,194,194,p);
  let last=-1,count=-1,tail=null;
  return (g,m)=>{
    const marks=m.prints,t=m.t;
    if(marks.length===0){
      g.globalAlpha=.846;g.drawImage(fog.canvas,0,0);g.globalAlpha=1;return;
    }
    if(last<0||t-last>.21||count!==marks.length||tail!==marks[marks.length-1]){
      last=t;count=marks.length;tail=marks[count-1];
      mist.clearRect(0,0,880,880);mist.drawImage(fog.canvas,0,0);
      mist.save();mist.globalCompositeOperation='destination-out';
      for(let i=0;i<marks.length;i++){
        const {t:at,u,v,join}=marks[i],prev=join&&i?marks[i-1]:marks[i];
        const a=1-smooth((t-at-8)/35);
        if(a<.002)continue;
        const n=Math.max(1,Math.ceil(Math.hypot(u-prev.u,v-prev.v)*15));
        const d=89*(.64+.37*a)+3*cos(6*v+u*22);
        mist.globalAlpha=a**2;
        for(let step=1;step<=n;step++){
          const x=port+400*(prev.u+(u-prev.u)*step/n),y=port+400*(prev.v+(v-prev.v)*step/n);
          mist.drawImage(eraser.canvas,x-d,y-d,2*d,2*d);
        }
      }
      mist.restore();
      // A few displaced beads collect on the edge of the streak.
      for(let i=0;i<marks.length;i+=3){
        const {t:at,u,v}=marks[i],a=1-smooth((t-at-8)/27);
        mist.globalAlpha=a*.84;
        if(a>.012)bead(mist,port+400*u+sin(i*12)*21,port+400*v+73+9*sin(2.6*i)+Math.min(t-at,23)*.65,1.35+.85*sin(i),.77);
      }
      mist.globalAlpha=1;
    }
    g.globalAlpha=.846;g.drawImage(mist.canvas,0,0);g.globalAlpha=1;
  };
}

export function compose(L){
  const {W,H,rim:[x,y,d]}=L;
  // Opening the sash back home changes the view on the other side of the
  // glass. The brass, cabin and ink on the desk can all stay as they were.
  let shore,mist,lamp,gap;
  function prepare(state){
    if(lamp===state.lamp&&gap===state.gap&&shore)return;
    shore=coast(1,L,state);mist=condensation(shore.art);
    lamp=state.lamp;gap=state.gap;
  }
  const wall=cabin(L),tooth=paper(W,H,9321,12),print=postcard(1);
  const shadow=surface(880,880);
  const fall=shadow.createRadialGradient(port,port,298,port,port,401);
  fall.addColorStop(0,'#07192100');fall.addColorStop(.69,'#15253119');fall.addColorStop(1,'#071620ce');
  rect(shadow,0,0,880,880,fall);
  function draw(g,m){
    prepare(m);
    const {t}=m;
    g.save();g.translate(x,y);g.scale(d/400,d/400);g.translate(-port,-port);
    g.save();g.translate(port+9*sin(.144*t),port+5*sin(.79*t)+4.2*cos(1.4*t));
    g.rotate(.013*sin(.81*t)+.009*sin(.28*t));g.translate(-port,-port);
    shore.draw(g,m);g.restore();
    mist(g,m);
    for(let i=0;i<7;i++){
      const u=(i*.474+t*(.005+.004*cos(3*i)))%1;
      const a=179+91*i+sin(u*39+i)*2.1;
      g.globalAlpha=.44+.22*sin(7*u);
      bead(g,a,u*830,2.46+i%3,.76);
    }
    g.globalAlpha=1;g.drawImage(shadow.canvas,0,0);g.restore();
    g.drawImage(wall,0,0);
    for(let j=0;j<4;j++){
      const u=t*.52+j*2.8,v=sin(u*1.45);
      haze(g,x-d*(1.42+.14*v),y-d*(.36+.12*cos(u)),d*.43,d*.045,'#fff1bf',.104+.065*v,.54,-.58);
    }
    lightRadio(g,L,m);print(g,L,m);vignette(g,W,H,'#04142b',.71,.5,.447);tooth(g);
  }
  draw.prepare=prepare;
  return draw;
}

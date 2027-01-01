// A small field of incandescent gas. Each parcel rises more quickly as
// it gets hot. The poker changes its fuel supply and the light on the room.
import {sin,cos,min,max,abs,exp,PI,sqrt,clamp,smooth,lerp,noise,rng,ink,rect,poly,line,ellipse,haze,glint,surface,vertical,grad} from './atelier.js';
import {hearth} from './journey.js';
import {firelight} from './weather.js';

const W=211,H=142;
function gas(){
  const f=surface(W,H,true),buf=f.createImageData(W,H);
  const col=Uint8ClampedArray.from({length:1024},(_,i)=>{
    const v=(i>>2)/255;
    return [109+317*smooth(v*2.9),18+247*smooth(v*1.36),2+236*smooth((v-.44)*1.96),255*smooth(v*3.61)][i%4];
  });
  return (g,t,heat)=>{
    // More fuel stretches each parcel's path, so it rises farther per second.
    // Multiplying elapsed time by the current heat would skip through minutes
    // of turbulence when someone adjusts the fire late in a visit.
    const data=buf.data,clock=t*1.26;
    const alive=.32+heat*.68,burn=(.4+.61*heat)*(.93+.083*noise(clock*3.1));
    for(let j=0;j<H;j++){
      const y=1-j/H,h=y/burn,eddy=1.15+3.17*y;
      const rise=clock*3-h*3.3,wind=y*(.141*sin(clock*2.3-3*y)+.067*cos(9*y+clock*4));
      for(let i=0;i<W;i++){
        const k=(j*W+i)*4;
        if(h>1.3){data[k+3]=0;continue}
        const x=i/W*2-1;
        const a=noise(x*4.1+8,rise*1.16),b=noise(11*x+.81*a+71,rise*2.02);
        const c=noise(x*23+a*1.77+93,rise*4.13),d=noise(x*63+b*3,rise*7.73);
        const u=x*(1+.8*h)+wind+(.021+.179*y)*(a*1.51+.59*b+.2*c);
        const knots=.42*abs(sin(9*u+h*2.2+sin(rise+.92*u)))+.13*abs(cos(u*23+b));
        const m=1.04-.98*h-(1.41+.38*h)*u*u-.39*knots+(.17+.115*h)*(a+.68*b+.34*c+.16*d);
        const v=clamp((m-.075)*1.4)*smooth((1.139-h)*4.08);
        if(v<.004){data[k+3]=0;continue}
        const q=4*Math.round(v*255);
        data[k]=col[q];data[k+1]=col[q+1];data[k+2]=col[q+2];data[k+3]=col[q+3]*min(1,.79+.34*alive);
      }
    }
    f.putImageData(buf,0,0);g.drawImage(f.canvas,-197,-268,394,276);
  };
}
function logs(){
  const g=surface(442,161,true),r=rng(872);
  g.translate(221,89);
  for(let i=0;i<270;i++){
    const x=clamp(r.tri()*107,-188,188),y=r(-9,36);
    ellipse(g,x,y,r(1,19),r(.4,6.2),r.pick(['#8e240e','#f64b0c','#461b0d','#fc8b13']),r(-.27,.27));
  }
  for(const [x,y,w,h,a] of [[-118,2,287,41,-.163],[-165,14,224,45,-.071],[-44,-14,226,39,.185]]){
    g.save();g.translate(x,y);g.rotate(a);
    rect(g,0,-h/2,w,h,vertical(g,-h/2,h/2,'#ee6713','#5a2714','#1a1111','#140c0d','#7d210d'));
    for(let j=0;j<210;j++){
      const u=r(0,w),v=r(-h/2,h/2);
      const c=v<-h*.29?r.pick(['#ffbc35','#ec4e0d','#62220d','#260e0c']):r.pick(['#090808','#271513','#4a190d','#100b0a','#3a1d0d']);
      line(g,[u,v,min(u+r(3,31),w),v+r(-1.28,1.28)],ink(c,r(-6,8),.79),r(.44,3.13));
    }
    for(let j=0;j<18;j++){
      const u=r(1,w-1);
      line(g,[u,-h/2,u+r(-5,6),-h/4,u+3,r(-9,12)],r.pick(['#ff8937','#ffd46b','#ff6c0b','#27100a']),r(.42,1.96));
    }
    for(let i=10;i>0;i--){
      const v=i/10;
      ellipse(g,0,0,v*h*.32,v*h*.51,i%2?'#461b0c':'#30150b');
    }
    g.restore();
  }
  for(let j=0;j<117;j++){
    const x=clamp(r.tri()*101,-187,187),y=r(16,40);
    ellipse(g,x,y,r(1,15),r(.71,7),r.pick(['#270f0b','#140e0c','#3b1c0f','#ac2a09']));
    if(j%3===0)glint(g,x,y,r(.62,2.18),'#ff5b13');
  }
  return g.canvas;
}
export function blaze(L){
  const flame=gas(),timber=logs();
  const [x,y,k]=hearth(L);
  const r=rng(543611),dust=Array.from({length:83},()=>[r(),r(-131,131),r(.39,1.21),r(.31,1.8)]);
  return (g,m)=>{
    const {t,heat}=m,h=firelight(t,heat);
    g.save();g.translate(x,y);g.scale(k,k);
    haze(g,0,-74,287,251,'#df4108',h*.53,.52);
    haze(g,0,-41,213,164,'#ff8814',h*.87,.71);
    flame(g,t,heat);
    g.drawImage(timber,-221,-89);
    g.globalCompositeOperation='screen';
    haze(g,0,-19,164,49,'#ff7311',h*.51);
    for(const [p,z,rate,w] of dust){
      const v=(p+rate*t*.61)%1;
      const a=v**1.45;
      const u=z*(1-a*.69)+a*48*sin(t*4+p*21);
      if(w>1.18&&abs(z)<133)glint(g,z,-23+32*sin(83*z),w*1.4,'#ff9926',clamp(h*(.78+.31*cos(7*t+p*23))));
      if(v>.97||w>1.54||p>heat+.16)continue;
      const b=-11-a*(90+184*heat);
      ellipse(g,u,b,w*.69,w*(.89+v*1.84),ink('#ffd578',0,h*(1-a)*.89),.18*sin(z+t*2));
    }
    g.restore();
  };
}

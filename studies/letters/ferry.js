import {rng,sin,lerp,ink,rect,plate,line,quad,ellipse,poly,vertical,grad,haze,glint,grain,clip,surface} from './atelier.js';
import {mark,broken} from './paint.js';
import {touches} from './points.js';
import {scumble} from './oil.js';
import {reflection} from './water.js';

// The bow points west. The patched plate, three running lights, swallow and
// the round window above the patch survive changes in paint and in scale.
export function ship(day){
  const g=surface(896,444,true),r=rng(417);
  g.scale(2,2);g.translate(224,210);
  const paper=day?'#fff8d4':'#9cacb5',ivory=day?'#fffedc':'#d1cbb2',rust=day?'#c54b31':'#923e2d';
  const shade=day?'#6a8496':'#233950',deep=day?'#193959':'#0c233d';
  const blue=day?'#287d9a':'#1d5269',sun=day?'#fff3ae':'#ffcc74';
  const rail=(a,b,y,n)=>{
    for(let i=0;i<=n;i++)line(g,[lerp(a,b,i/n),y,lerp(a,b,i/n),y+15],shade,1.24);
    line(g,[a,y,b,y],ivory,1.45);line(g,[a,y+6,b,y+6],ink(shade,0,.86),.9);
  };
  // Rigging, forward cargo boom and a wire to the stern.
  quad(g,-197,-46,-163,-85,-117,-193,deep,1);
  quad(g,-117,-190,-81,-103,23,-128,shade,1.1);
  quad(g,-117,-184,18,-110,147,-155,shade,.85);
  quad(g,147,-155,171,-99,194,-50,shade,1);
  for(const [x,y,b] of [[-117,-194,-81],[147,-159,-62]]){
    poly(g,[x-2.25,b,x-1.1,y,x+1.2,y,x+2.7,b],deep);
    line(g,[x+1,b,x+.6,y],ivory,.86);
    rect(g,x-16,y+26,32,2,shade);
    line(g,[x-14,y+27,x,y+18,x+14,y+27],deep,1);
    ellipse(g,x,y,2.7,2.8,rust);
    glint(g,x,y+4,day?1.35:3.8,sun);
  }
  rect(g,-95,-123,4,14,shade);ellipse(g,-93,-124,5,3,paper);
  // Sloped, vermilion funnel with a cream band and black cap.
  g.save();g.translate(17,-88);g.transform(1,0,-.136,1,0,0);
  rect(g,-15,-57,31,62,grad(g,-15,0,16,0,'#592437',rust,'#fc7844',rust));
  rect(g,-18,-61,37,10,deep);
  rect(g,-15,-32,31,14,ivory);rect(g,-15,-35,31,2,blue);
  for(let i=0;i<5;i++)rect(g,-20,-48+i*10,7,1.36,paper);
  g.restore();
  for(const x of [-153,57,99]){
    rect(g,x,-79,5,30,paper);ellipse(g,x,-80,5,3,deep);
  }
  // Passenger saloon and open aft deck.
  rect(g,-137,-87,244,40,vertical(g,-87,-48,shade,paper,ivory));
  rect(g,-147,-91,287,7,deep);rect(g,-147,-92,287,2.6,ivory);
  for(let i=0;i<14;i++){
    const x=-131+16.7*i;
    if(x> -22&&x<40)continue;
    plate(g,x,-80,12,21,2,deep);
    rect(g,x+1,-79,10,18,day?vertical(g,-80,-59,'#132c55','#619caa'):vertical(g,-80,-59,'#97552d',sun,'#fff3af'));
    rect(g,x+1,-72,10,1.36,shade);
  }
  for(let i=0;i<3;i++){
    const x=110+20*i;
    rect(g,x,-83,3,38,paper);
    ellipse(g,x+2,-76,6,6,ivory);ellipse(g,x+2,-76,3.4,3.4,shade);
    line(g,[x-2,-80,x+6,-72],rust,2);
  }
  rect(g,100,-88,72,5,blue);rect(g,98,-89,76,2,ivory);
  rect(g,-104,-117,71,27,ivory);
  poly(g,[-121,-117,-97,-128,-26,-127,-19,-116],deep);
  line(g,[-119,-117,-16,-117],paper,3.2);
  for(let i=0;i<5;i++)rect(g,-101+i*13.7,-113,10,16,i===0||day?blue:sun);
  rect(g,-103,-94,81,5,blue);
  line(g,[-96,-127,-90,-136,-65,-136,-65,-128],paper,2);
  rect(g,-68,-139,9,3,deep);glint(g,-64,-138,day?2:4,'#fff2af');
  rail(-162,-100,-108,6);rail(60,136,-106,8);
  rail(109,191,-63,7);rail(-188,-132,-67,7);
  for(let i=0;i<3;i++){
    const x=-160+i*8;
    rect(g,x,-58,7,8,'#a47447');rect(g,x,-58,7,1,ivory);
  }
  // The cabin has a wider copper-rimmed portlight than the other windows.
  rect(g,-22,-86,55,46,paper);rect(g,-22,-87,55,3,blue);
  ellipse(g,5,-65,17,17,deep);ellipse(g,5,-65,14,14,'#ce894b');
  ellipse(g,5,-65,12,12,day?vertical(g,-77,-53,'#172e50','#639fa1'):sun);
  ellipse(g,3,-70,7,4,day?'#eaffed8f':'#fffbd6',-.44);
  if(!day)haze(g,5,-65,47,39,'#ffc248',.58,.39);
  // The sheer curves upwards at the bow. Weather the waterline underneath.
  const body=[-207,-58,-166,-52,-34,-48,180,-48,197,-53,192,-21,176,-2,-168,0,-189,-23];
  g.save();clip(g,body);
  rect(g,-214,-61,428,64,vertical(g,-60,2,paper,ivory,shade));
  poly(g,[-211,-36,-145,-31,97,-31,203,-37,211,5,-211,5],vertical(g,-36,0,blue,deep));
  line(g,[-198,-37,-145,-31,97,-31,199,-37],shade,2);
  line(g,[-198,-32,-147,-26,97,-26,199,-32],day?'#80cad1':'#5d8b9d',2.7);
  rect(g,-210,-6,405,7,rust);
  for(let i=0;i<290;i++){
    const x=r(-201,190),y=r(-54,0);
    rect(g,x,y,r(.6,4),r(.44,2.2),ink(r.pick([rust,deep,ivory]),0,r(.13,.62)));
  }
  rect(g,-19,-30,55,22,day?'#429aa1':'#387082');
  line(g,[-19,-27,-19,-8,36,-8,36,-27],deep,1.1);
  for(let j=0;j<7;j++)for(const y of [-26,-10])ellipse(g,-16+8*j,y,.92,.9,paper);
  for(const x of [-158,-144,-131,111,125,139]){
    ellipse(g,x,-41,4.2,4.1,deep);ellipse(g,x,-40.5,2.2,2.4,day?shade:sun);
  }
  g.restore();
  line(g,body.slice(0,10),deep,3.5);line(g,body.slice(0,10),ivory,1.4);
  plate(g,-101,-49,34,17,2,ivory);mark(g,-84,-42,.54,rust);
  for(const x of [-123,55,161]){
    line(g,[x-4,-51,x,-32,x+5,-48],shade,1.7);
    ellipse(g,x,-27,6.5,11,deep);ellipse(g,x,-27,3.4,7,shade);
  }
  for(const x of [-183,-106,45,172]){
    glint(g,x,-55,day?1.6:4.4,sun);if(!day)haze(g,x,-55,24,20,sun,.44);
  }
  g.setTransform(1,0,0,1,0,0);
  broken(g,0,0,896,444,40051,day?9200:4300,day?5:10,day?5.2:2.8,24,-.09);
  if(day)touches(g,7.74,23103,{strength:.67});
  else scumble(g,74733,5.8,.82);
  grain(g,896,444,day?20:12,512319);
  return g.canvas;
}

export function ferry(g,img,x,y,w,m,day=false){
  const {t,boat}=m,s=w/448,r=rng(7329);
  const Y=y+s*(boat.bob*2+sin(t*.67)*2),tilt=boat.roll*(day?.56:1);
  haze(g,x,Y,w*.66,w*.056,day?'#175583':'#08182f',.78,.62);
  reflection(g,img,x,Y,w,w*.28,t,day?.58:.63,438);
  g.save();g.translate(x,Y);g.rotate(tilt);g.scale(s,s);
  if(!day){
    for(let i=0;i<22;i++){
      const a=(t*.16+i/22)%1,p=21+a*199;
      haze(g,p,-149-53*Math.sqrt(a)+sin(a*12+t*.68)*6,5+54*a,4+24*a,'#19334b',.26*(1-a),.45);
    }
    for(let i=0;i<45;i++){
      const a=(t*.19+r())%1,z=r.tri();
      ellipse(g,166+224*a,6+20*a+z*4,2+r(2,29)*a,.34+r(.45,2.1),ink('#b7d6e3',0,.48*(1-a)),.06*z);
    }
    for(let i=0;i<19;i++){
      const a=(t*.52+r())%1;
      ellipse(g,-182+66*a,-2-7*sin(a*3.14)+r.tri()*4,r(2,10),r(.9,3),ink('#d8eced',0,.52*(1-a)));
    }
  }
  g.imageSmoothingQuality='high';
  g.drawImage(img,-224,-210,448,222);
  const fly=sin(t*3.4),v=2.8*fly;
  poly(g,[147,-157,161,-157+v,181,-153-v,170,-150-v,181,-144-v,162,-145+v,147,-146],'#db5333');
  line(g,[148,-156,162,-156+v,178,-153-v],'#ffab6a',1.1);
  if(!day){
    haze(g,-60,-105,43,19,'#ffbe59',.34+.05*fly);
    glint(g,-117,-190,3+boat.flash*6,'#ffac56');
    for(let i=0;i<46;i++){
      const x=r.pick([-116,-72,4,65,158])+r(-30,30),z=r(2,49);
      ellipse(g,x+z*.16*sin(t*2+z),z,r(2,13),r(.43,1.76),ink('#ffc872',0,(.5+.36*sin(t*2.5+i))*(1-z/52)));
    }
  }
  g.restore();
}

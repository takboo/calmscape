import {rng,round,lerp,sin,ink,mix,haze,ellipse,line,poly,rect,grad,vertical,grain} from './atelier.js';
import {range,cloud} from './paint.js';
import {roughWater} from './gust.js';
import {water,pathway,ripples} from './water.js';
import {touches} from './points.js';

function sail(g,r,x,y,h,shade,facing=1){
  const w=h*.46;
  g.save();g.translate(x,y);g.scale(facing*h/100,h/100);
  line(g,[0,0,0,-103],'#674243',1.14);line(g,[34,-11,1,-94,-29,-11],'#65363f',.72);
  poly(g,[-33,-12,31,-13,29,-6,17,0,-22,-.3],'#303e5f');
  line(g,[-33,-12,32,-13],'#fff5be',2.4);
  g.beginPath();g.moveTo(2,-96);g.quadraticCurveTo(26,-43,29,-18);g.lineTo(2,-16);g.closePath();
  g.fillStyle=grad(g,0,-49,32,-46,shade,'#fff1c4',shade);g.fill();
  poly(g,[-3,-83,-5,-17,-25,-16],vertical(g,-61,-17,'#ffffe6',shade));
  poly(g,[0,-104,16,-102,0,-98],'#e8482b');
  line(g,[-22,-6,21,-6],'#b44331',1.82);
  for(let i=0;i<38;i++){
    const u=r(3,92);
    ellipse(g,r(-19,18)*(1-u/168),u,r(3,15),r(.39,2.72),ink(u<12?'#30375a':shade,0,r(.19,.74)),r(-.23,.13));
  }
  g.restore();
}

function cypress(g,r,x,y,h){
  const w=r(.073,.14)*h;
  rect(g,x-2,y-h,3,h,'#393754');
  for(let i=0;i<41;i++){
    const f=r(.16,.95),u=w*sin(f*3.12);
    ellipse(g,x+r(-.41,.66)*u,y-f*h,u*r(.42,.96),.13*h,ink(r.pick(['#1b4660','#265255','#265749','#356345']),r(-14,13)),r(-.16,.18));
  }
  for(let j=0;j<32;j++){
    const f=r(.035,.97);
    ellipse(g,x+w*sin(f*3.12)*r(.3,1.12),y-h*f,2,r(2,5),ink('#a3aa41',r(-7,32),r(.37,.72)),.42);
  }
}

function house(g,r,x,y,s,near){
  g.save();g.translate(x,y);g.scale(s,s);
  const w=r(35,83),h=r(37,94),a=r(8,19);
  const wall=r.pick(['#ffbd76','#ffe59b','#fff7cb','#ffd696','#e58c6f','#fff1bd','#eaa243']);
  const shadow=r.pick(['#b66760','#7b6581','#966981','#a56554']);
  const roof=r.pick(['#cb4930','#a6322c','#dd543b','#db6743']);
  rect(g,-w*.5,-h,w,h,vertical(g,-h,.5,wall,mix(wall,shadow,.37)));
  poly(g,[-w*.5,-h,-w*.76,-h+a*.32,-w*.76,0,-w*.5,0],shadow);
  poly(g,[-w*.81,-h+a*.44,-w*.55,-h-a,w*.22,-h-a,w*.56,-h,-w*.5,-h],roof);
  line(g,[-w*.53,-h,w*.59,-h],'#76383c',2);
  line(g,[-w*.54,-h-a,w*.21,-h-a],'#ff9c5c',3);
  if(r()<.51)rect(g,-w*.36,-h-a-9,7,15,wall);
  for(let j=0;j<h-11;j+=21){
    for(let i=7;i<w-9;i+=16){
      const u=i-w*.5,b=-h+j+6;
      rect(g,u,b,6,11,r.pick(['#25506a','#483656','#302d50','#257273']));
      if(near){
        rect(g,u+1,b+1,1,8,'#80afaf');rect(g,u-2,b+11,10,1.8,'#f6da9a');
        if(r()<.36)rect(g,u-5,b,4,11,'#308377');
      }
    }
  }
  g.restore();
}

function town(g,L,r,y){
  const {W,H,k,q}=L;
  const hills=range(g,W,y,[[0,1],[.15,.79],[.27,.65],[.39,.53],[.45,.26],[.523,.05],[.65,-.22],[1,-.5]],.238*H,'#43837e','#59694f',273,.17);
  const edge=W*.546;
  for(let i=0;i<520;i++){
    const x=r(-20,edge),z=hills(x)+r(-15,30);
    if(z>=y)continue;
    const c=r.pick(['#287760','#337776','#497748','#346861','#81943b','#e69748']);
    ellipse(g,x,z,r(4,27),r(3,17),ink(c,r(-21,23)),r(-.34,.36));
  }
  // Upper villas and the cypress avenues.
  for(let j=0;j<76;j++){
    const x=r(-20,W*.493),z=hills(x);
    const h=r(.37,.66)*k;
    house(g,r,x,lerp(z,y,r(.07,.55)),h,false);
    if(j%3===0)cypress(g,r,x+12,lerp(z,y,.23),r(46,93)*h);
  }
  const x=.308*W,b=y-.104*H;
  g.save();g.translate(x,b);g.scale(k,k);
  rect(g,-25,-124,50,146,'#ffd47a');rect(g,-28,-124,16,146,'#ca6947');
  for(const v of [-124,-58,-14])rect(g,-29,v,59,6,'#9b4640');
  rect(g,-30,-125,60,4,'#fff0b7');
  for(let i=0;i<3;i++){
    const a=-8+i*11;
    rect(g,a,-100,7,30,'#413251');ellipse(g,a+3.5,-100,3.5,7,'#413251');
  }
  poly(g,[-31,-123,-17,-145,0,-195,10,-155,29,-123],'#b94b38');
  poly(g,[0,-195,10,-155,29,-123,2,-123],'#ff9145');
  rect(g,-1,-211,2,20,'#79423c');ellipse(g,0,-199,4,4,'#f1b432');
  ellipse(g,6,-36,13,13,'#a25935');ellipse(g,6,-36,11,11,'#fff3bd');
  line(g,[2,-44,6,-36,11,-35],'#663232',2);
  g.restore();
  for(let j=0;j<3;j++){
    for(let i=-24;i<W*(.39+.045*j);i+=r(29,64)*k){
      house(g,r,i,y-(2-j)*35*k,k*r(.67,1.08),true);
      if(r()<.24)cypress(g,r,i-13,y-9,r(75,128)*k);
    }
  }
  rect(g,0,y-11,.525*W,14,'#393d5b');rect(g,0,y-12,.521*W,4,'#ffd484');
  for(let i=0;i<100;i++){
    const a=r(-12,W*.518),z=y+r(3,H*.146)*(1-a/W);
    for(let j=0;j<6;j++)ellipse(g,a+r.tri()*7,z+r(-10,10),r(1,19),r(.6,3.5),ink(r.pick(['#ffe286','#dc4839','#3f4c7b','#ffc991']),0,r(.29,.84)),r(-.24,.19));
  }
  for(let i=0;i<8;i++){
    const a=r(12,W*.509),z=y+r(2,36)*k;
    sail(g,r,a,z,k*r(33,74),r.pick(['#ffe99a','#ed8251','#fff6ca','#ffe99a']),i%2?1:-1);
  }
}

export function bay(g,L){
  const {W,H,q,k,shelf}=L,r=rng(145986),y=H*(.42+.009*q),h=shelf-y;
  rect(g,0,0,W,y,vertical(g,0,y,'#137bc3','#42b7dc','#93d7e1','#ffe8a4'));
  haze(g,W*.696,y*.6,W*.31,y*.86,'#ffea94',.48,.64);
  for(let j=0;j<16;j++){
    const x=W*(.376+.032*j),v=y*(.477+.12*sin(j*.68)+.04*r.tri());
    cloud(g,r,x,v,r(44,131)*k,r(24,64)*k,'#fffdeb','#ffd697',r(.31,.82));
  }
  range(g,W,y,[[0,.57],[.23,.61],[.37,.83],[.49,.42],[.57,.48],[.625,.33],[.7,.28],[.74,.44],[.85,.56],[1,.83]],H*.214,'#8875a1','#caa5a1',839,.15);
  range(g,W,y,[[0,.83],[.22,.69],[.37,.43],[.54,.51],[.67,.18],[.77,.28],[.91,.72],[1,.88]],H*.174,'#4778ac','#8297b6',631,.14);
  range(g,W,y,[[0,.35],[.24,.69],[.47,.33],[.62,-.11],[.685,.07],[.73,.14],[.85,.26],[1,.62]],H*.128,'#3b777e','#469398',402,.18);
  water(g,W,y,h+2,2,82921);
  const gleam=pathway(g,W*.587,y,h,W*.139,'#fff9a1',1.33,9127,true);
  town(g,L,r,y);
  for(const [u,v,b] of [[.524,.049,53],[.748,.079,119],[.713,.031,53],[.121,.106,156],[.302,.114,91],[.802,.117,73]]){
    sail(g,r,W*u,y+v*H,b*k,r.pick(['#ff803a','#fff2b2','#fffde7','#fff8bf']),r()<.5?-1:1);
  }
  for(let j=0;j<16;j++){
    const x=r(.71,1.01)*W;
    rect(g,x,y-r(2,24),r(5,17),r(3,17),'#eeb580');
  }
  touches(g,k*5.45,29532,{horizon:y,bottom:round(shelf)});
  grain(g,W,round(shelf),12,820);
  const waves=ripples(W,y,h,2);
  return (c,m)=>{
    if(m.air.overSea)roughWater(c,0,y,W,h,m.air);
    gleam(c,m.t);waves(c,m.t,m.air);
  };
}

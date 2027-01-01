import {rng,ink,sin,cos,grad,vertical,haze,rect,plate,poly,pin,line,ellipse,glint,surface,grain} from './atelier.js';
import {resetWood,board,batten} from './joinery.js';
import {coast} from './coast.js';
import {postcard} from './postcards.js';
import {readingLamp} from './lamp.js';
import {bronze,planks,envelope,objects,lightRadio} from './table.js';
import {scumble,sillLight} from './oil.js';
import {paper,vignette} from './paint.js';
import {handle} from './tide.js';

function frame(g,L){
  const {W,H,top:y,left:x,right:u,ledge:v,shelf,k}=L;
  resetWood();
  const oak='#081628',ash='#334358';
  batten(g,-3,-3,W+6,y+8,oak,ash);
  batten(g,-1,-3,x+2,v+25,oak,ash,false);
  batten(g,u,0,W-u+3,v+12,ash,oak,false);
  for(const a of [x,u]){
    const s=a===x?-1:1;
    board(g,[a,y],[a,v],[a+s*18*k,v+12],[a+s*18*k,y-12],oak,'#78513a');
    rect(g,a-2*k,y,4*k,v-y,'#0c111d');
    rect(g,a+s*18*k,y-11,2,v-y+23,'#896345');
    for(const b of [y+15,v-13])pin(g,a+s*11*k,b,2.4*k);
  }
  batten(g,x,y-10,W-2*x,10,'#141a2a','#69564b');
  rect(g,x,y,u-x,46,vertical(g,y,y+46,'#08122280','#07152700'));
  rect(g,x,y,u-x,v-y,grad(g,x,y,u,y,'#08192f87','#10153200','#10142b00','#0a182a84'));
  batten(g,-2,v,W+4,shelf-v,oak,'#191e28');
  board(g,[x,v],[u,v],[u+27,v+19],[x-27,v+19],'#344353','#5b5855');
  batten(g,x-27,v+19,u-x+54,14,'#291f24','#161421');
  rect(g,x,v,u-x,1.8,'#d4b688');rect(g,x-27,v+18,u-x+54,1.4,'#b79163');
  haze(g,W*.64,v+8,W*.31,26,'#b7d4e6',.4);
  for(const a of [x+17,u-17]){
    const s=a<W*.5?1:-1;
    plate(g,a-19,v+5,38,7,3,'#181a23');pin(g,a+10*s,v+7,2.1);
  }
}

function slider(L){
  const {k,ledge,top}=L,w=94*k,v=ledge-top+6,y=handle(L,0)[1]-top;
  const g=surface(w,v,true);
  g.translate(w*.5,0);
  batten(g,-20*k,0,39*k,v,'#16263a','#4d4951',false);
  rect(g,-20*k,0,4*k,v,'#0d1725');rect(g,16*k,0,5*k,v,'#171526');
  rect(g,-15*k,0,2*k,v,'#7295a7');rect(g,12*k,0,2*k,v,'#a28061');
  g.translate(0,y);g.scale(k,k);
  plate(g,-14,-67,28,134,12,'#201721');
  plate(g,-13,-66,26,132,11,bronze(g,-16,-21,30,2));
  for(const b of [-56,56])pin(g,0,b,3);
  plate(g,-9,-46,18,92,8,vertical(g,-46,47,'#16111a','#211221','#48302a','#a76e44'));
  plate(g,-7,-41,14,77,6,'#111626');line(g,[-11,-51,-11,43],'#f0bb75',1);
  glint(g,-7,-62,2,'#f7c875');
  g.resetTransform();scumble(g,4278,3.04,.64);
  return g.canvas;
}

export function compose(L){
  const {W,H,left,right,top,ledge,shelf,lamp:[a,b,s]}=L;
  const harbour=coast(0,L),print=postcard(0);
  const front=surface(W,H,true),h=slider(L);
  frame(front,L);planks(front,L,0);envelope(front,L,0);objects(front,L,0);
  sillLight(front,L,false);
  scumble(front,4101,3.99,.60);grain(front,W,H,11,32878);
  const tooth=paper(W,H,880,13);
  const glass=surface(W,H);
  rect(glass,left,top,right-left,ledge-top,grad(glass,left,0,right,0,'#a6d3e412','#a0bad403','#5c68881c'));
  for(const f of [.21,.24,.46,.81,.825]){
    const x=W*f,w=W*(f===.81?.022:.046);
    poly(glass,[x,top,x+w,top,x+w-ledge*.44,ledge,x-ledge*.44,ledge],'#ffecba09');
  }
  const r=rng(2271);
  for(let i=0;i<1300;i++)ellipse(glass,r(left,right),r(top,ledge),r(.31,1.44),r(.52,1.9),ink('#c6dfe6',0,r(.025,.16)));
  const light=surface(W,H,true),dark=surface(W,H,true);
  haze(light,W,shelf-63,260,400,'#ff7e1e',.41,.48);
  haze(light,W*.864,ledge+16,W*.21,66,'#ff9332',.65,.54);
  sillLight(light,L,true);readingLamp(light,a,b,s,true);
  readingLamp(dark,a,b,s,false);
  scumble(light,3281,3.5,.56);scumble(dark,3281,3.5,.56);
  grain(light,W,H,8,7324);grain(dark,W,H,9,1029);
  return (g,m)=>{
    const {t,light:v}=m;
    const [x,y]=handle(L,m.gap);
    harbour.draw(g,m);
    g.save();g.beginPath();g.rect(x,top,right-x,ledge-top);g.clip();
    g.drawImage(glass.canvas,0,0);
    if(v){
      haze(g,a-s*74,b-s*331,139*s,90*s,'#ffb557',.13*v);
      ellipse(g,a-95*s,b-s*312,s*60,s*12,ink('#ffc681',0,.094*v),.22);
      haze(g,right,ledge-28,W*.24,H*.19,'#e9883a',v*.31,.27,-.24);
    }
    g.restore();
    g.drawImage(h,x-h.width/2,top);
    g.drawImage(front.canvas,0,0);
    if(m.sawCoat)drying(g,L,m);
    if(v)haze(g,L.cards[0]+53,L.cards[1]-68,132,96,'#ffb14b',v*.12);
    if(v<1)g.drawImage(dark.canvas,0,0);
    if(v>0){g.globalAlpha=v;g.drawImage(light.canvas,0,0);g.globalAlpha=1}
    lightRadio(g,L,m);
    if(v){
      for(let j=0;j<23;j++){
        const z=(t*.037+j*.613)%1,u=a+s*(-111+82*sin(13*j+t*.27)+cos(t+j)*12);
        ellipse(g,u,b-s*(53+154*z),s*.98,s*.76,ink('#ffde8c',0,v*.49*sin(z*3.14)**2));
      }
    }
    print(g,L,m);
    vignette(g,W,H,'#040f21',.68,.54,.47);tooth(g);
  };
}

// Only a traveller who happened to see this umbrella in the lane can
// find the mend in its cloth again. Rain runs down the folded ribs.
function drying(g,L,m){
  const {W,H,k,q,left,shelf}=L;
  const x=left*.62,y=shelf-12*k,z=k*(.97-.19*q);
  g.save();g.translate(x,y);g.rotate(.123);g.scale(z,z);
  const a=.63+.21*m.light;
  g.globalAlpha=a;
  haze(g,2,-133,63,212,'#04091a',.73,.7);
  rect(g,-3,-361,6,352,'#141620');
  g.beginPath();g.arc(-17,-356,17,0,-Math.PI,true);
  g.strokeStyle='#0a0c17';g.lineWidth=13;g.stroke();
  g.strokeStyle='#986439';g.lineWidth=7;g.stroke();
  g.strokeStyle='#d49a53';g.lineWidth=1.75;g.stroke();
  for(let j=-3;j<=3;j++){
    const u=9*j;
    poly(g,[u-7,-281-(j%2)*8,u+11,-280+(j%2)*11,u*.42+7,-103,3,-14,-3,-20,u*.43-6,-102],
      grad(g,u-4,-228,u+12,-230,'#40141b','#9b2a23','#56161f'),'#311721',1.59);
    line(g,[u+9,-285,u*.27+7,-133],'#f073487e',1.6);
  }
  poly(g,[-22,-249,-7,-245,-9,-226,-23,-230],'#d27a54');
  for(let i=0;i<3;i++)line(g,[-20+i*5,-251,-19+i*5,-246],'#ffe6b4',1.2);
  rect(g,-19,-151,41,16,'#421621');rect(g,-17,-150,38,2,'#e07343');
  ellipse(g,8,-143,3,3,'#d78840');
  for(let i=0;i<15;i++){
    const a=(m.t*(.054+.013*(i%3))+.617*i)%1;
    const x=(16-13*a)*sin(51*i);
    ellipse(g,x,-286+218*a,1.1,2.6,'#d4dfdea3');
  }
  g.restore();
}

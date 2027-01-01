import {rng,sin,cos,ink,rect,surface,ellipse,poly,quad,grain,line,pin} from './atelier.js';
import {coast} from './coast.js';
import {postcard} from './postcards.js';
import {resetWood,board,batten} from './joinery.js';
import {planks,objects,envelope,lightRadio} from './table.js';
import {linen,chime} from './awning.js';
import {passageCard} from './post.js';
import {sprigs} from './leaves.js';
import {touches,sunlight} from './points.js';
import {paper,broken,vignette} from './paint.js';

function flowers(g,L){
  const r=rng(42473),{W,H,k,q}=L;
  const f=.293-.055*q;
  const cluster=(x,y,v)=>{
    for(let i=0;i<11;i++){
      const a=r(0,6.28),w=r(6,19)*k,s=r(4,10)*k;
      const c=r.pick(['#1f5148','#294951','#4c8463','#b2bf38','#658f3c','#29485a']);
      ellipse(g,x+v*cos(a)*26,y+v*sin(a)*17,w,s,ink(c,r(-19,16)),a);
    }
  };
  for(let i=0;i<370;i++){
    const x=r(-12,W*.325),z=r(-11,.397*H);
    if(x/W+(z/H)*.81>f+.063*sin(x*.028)+.058*sin(z*.05))continue;
    cluster(x,z,r(.27,1.34));
  }
  for(let i=0;i<56;i++){
    const x=r(.0,.287)*W,y=r(0,.368)*H;
    if(x/W+(y/H)*.72>f+.03)continue;
    for(let j=0;j<24;j++){
      const a=x+r.tri()*22,b=y+r.tri()*26;
      for(let k=0;k<3;k++){
        const phi=k*2.09+r(-.24,.24);
        const c=r.pick(['#a41e56','#d9344f','#f4496d','#fa5963','#ff875a','#e13977']);
        ellipse(g,a+4*cos(phi),b+4*sin(phi),r(3,7),r(2.5,4.2),c,phi);
      }
      if(j%3===0)ellipse(g,a,b,2,1.87,'#ffda79');
    }
  }
}

function pier(g,L){
  const {W,H,shelf,k}=L,r=rng(88);
  for(const s of [1,-1]){
    g.save();g.translate(s===1?W:0,shelf);g.scale(-s*k,k);
    const w=s===1?254:154,y=s===1?-186:-122;
    poly(g,[0,y,w,y+72,w,4,0,4],'#634345');
    for(let i=0;i<5;i++)for(let j=0;j<5;j++){
      const x=i*47+(j%2)*18;
      if(x>w-31)continue;
      rect(g,x,y+67+j*26,r(41,51),23,ink(r.pick(['#b36b4a','#94615c','#8b6b6e','#615164']),r(-15,14)));
    }
    poly(g,[-4,y-3,w-86,y-3,w+12,y+67,-4,y+67],'#f5cb8a');
    for(let i=0;i<140;i++)ellipse(g,r(.1,w-40),r(y+17,y+66),r(2,16),r(1,5),ink(r.pick(['#d57954','#fff7a8','#b78669']),0,r(.18,.73)),r(-.2,.33));
    line(g,[0,y+64,w+12,y+64],'#fff4bc',3.3);
    ellipse(g,w-66,y+31,46,7,'#7843387a',.16);
    rect(g,w-83,y-2,24,32,'#58383d');ellipse(g,w-71,y-2,19,8,'#2b3644');ellipse(g,w-72,y-5,18,5,'#8d654a');
    for(let j=0;j<3;j++)quad(g,w-85,y+3+4*j,w-73,y+13+4*j,w-57,y+4+4*j,'#d39c53',2.75);
    if(s===1)quad(g,w-61,y+14,w+63,y+57,w+98,y+115,'#7d503b',3);
    g.restore();
  }
}

function veranda(g,L){
  const {W,H,k,shelf}=L;
  resetWood();
  pier(g,L);
  batten(g,W*.92,0,W*.08+3,shelf,'#703f32','#b77240',false);
  batten(g,W*.97,0,W*.031,shelf,'#533030','#673936',false);
  for(const u of [.946,.98])for(const v of [.12,.55,.65])pin(g,u*W,v*H,5*k);
  board(g,[0,0],[W*.42,0],[W*.042,H*.159],[0,H*.24],'#4c3733','#85533a');
  batten(g,0,0,W,H*.039,'#582c32','#98512f');
  rect(g,0,H*.036,W,4,'#db8945');
  batten(g,-4,0,W*.062,H,'#653934','#965435',false);
  batten(g,0,0,W*.024,H,'#4d2f32','#653536',false);
  batten(g,0,shelf-H*.061,W,H*.061,'#98563d','#6c3837');
  rect(g,0,shelf-H*.061,W,6,'#ffc467');rect(g,0,shelf-H*.054,W,4,'#8a5c43');
  planks(g,L,2);
  const r=rng(470);
  for(let i=0;i<240;i++){
    const x=r(-43,W*.39),y=r(shelf-H*.062,shelf+H*.158);
    ellipse(g,x,y,r(4,37),r(2,10),ink(r.pick(['#381c2a','#3e2441','#faba40','#ffe38f']),0,r(.21,.57)),r(-.34,.12));
  }
  flowers(g,L);broken(g,0,0,W*.34,H*.39,32891,7200,8,5.6,23,.39);
  broken(g,0,shelf-23,W,H-shelf+22,22891,5700,11,4.8,22,-.17);
  touches(g,5.74*k,62726,{porch:true,strength:.81});grain(g,W,H,14,62);
}

export function compose(L){
  const {W,H,k,bell}=L;
  const foreground=surface(W,H,true),desk=surface(W,H,true);
  const summer=coast(2,L),print=postcard(2);
  veranda(foreground,L);envelope(desk,L,2);objects(desk,L,2);
  touches(desk,3.38*k,2318,{strength:.54});grain(desk,W,H,11,0x60bc);
  const dapples=sunlight(L);
  const tooth=paper(W,H,3315,15);
  return (g,m)=>{
    const {t,air}=m;
    summer.draw(g,m);
    g.drawImage(foreground.canvas,0,0);
    sprigs(g,L,t,air,true);
    g.drawImage(desk.canvas,0,0);
    lightRadio(g,L,m);
    dapples(g,t,air);
    sprigs(g,L,t,air);
    linen(g,L,t,air,m.lay,m.lift);
    chime(g,bell,t,air.paper,m.swing);
    print(g,L,m);
    vignette(g,W,H,'#241c46',.49,.522,.44);
    passageCard(g,L,m);tooth(g);
  };
}

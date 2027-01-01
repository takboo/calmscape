import {rng,sin,ink,grad,vertical,rect,plate,ellipse,line,glint,haze,poly,quad,surface} from './atelier.js';
import {range,cloud,wash,swallow,broken} from './paint.js';
import {water,ripples,pathway} from './water.js';
import {dry} from './watercolour.js';
import {readingLamp} from './lamp.js';
import {handle} from './tide.js';

// An 800 unit circle with an extra 40 of sea at the edges to allow for roll.
export const port=440;

function clouds(g,r){
  rect(g,0,0,880,513,vertical(g,0,512,'#506578','#9e9d94','#f8d6a0','#f2ae60','#f6e5be'));
  haze(g,565,327,318,319,'#fff5be',1,.76);
  wash(g,0,0,880,508,357,'#547689',.52,1.64);
  wash(g,0,0,880,512,19,'#ae6851',.33,2.46);
  for(let i=0;i<41;i++){
    const x=r(-32,902),y=r(34,371);
    cloud(g,r,x,y,r(49,255),r(6,94),'#ffe8bc',y>230?'#d6854c':'#667783',r(.08,.39));
  }
  haze(g,566,314,271,298,'#fff3bc',.92,.56);
  for(let i=0;i<190;i++){
    const a=r(251,340),b=r(431,786);
    ellipse(g,b,a,r(2,163),r(.4,9),ink(r.pick(['#ffc570','#ffda82','#fffde5']),0,r(.052,.19)),r(-.12,.01));
  }
  haze(g,571,318,96,92,'#fffed5',.92,.81);
  ellipse(g,571,311,22,22,'#fffee1');
  range(g,880,522,[[0,1],[.33,.5],[.42,.64],[.58,.39],[.68,.21],[.77,.5],[.85,.43],[1,1.1]],231,'#797e81','#f8c58b',651,.23);
  haze(g,608,442,266,58,'#ffe4ad',.77,.86);
  range(g,880,518,[[0,1],[.52,.53],[.72,.16],[.86,.51],[.95,.89],[1,1]],132,'#657784','#bd9676',631,.23);
  range(g,880,520,[[0,.8],[.36,.5],[.6,-.2],[.74,.21],[.81,.04],[.9,.39],[1,.41]],126,'#4a6570','#85928d',17,.23);
  haze(g,572,478,298,88,'#fadaa1',.71,.56);
  // A beacon on the opposite side of the narrows.
  const x=694,y=495;
  poly(g,[x-13,y,x-6,y-91,x+7,y-91,x+13,y],grad(g,x-13,y,x+10,y,'#fdf0c2','#f1c57c','#806255','#5f5d54'));
  rect(g,x-10,y-95,21,6,'#66433a');rect(g,x-6,y-107,13,11,'#ffce63');
  poly(g,[x-10,y-108,x,y-118,x+10,y-108],'#794836');
  line(g,[x,y-125,x,y-116],'#5c5550',1.3);
  for(let j=0;j<3;j++)rect(g,x+2,y-81+j*27,2.7,7,'#80564c');
  haze(g,x,y-101,27,18,'#fff4b1',.9,.63);
  poly(g,[575,527,606,516,622,509,657,500,679,486,706,488,734,493,778,483,880,490,880,529],'#616965');
  for(let i=0;i<124;i++){
    const x=r(616,828);
    ellipse(g,x,526-(x-616)*.17-r(1,19),r(2,18),r(.6,6),ink('#6d7268',r(-41,41),.72),-.22);
  }
  for(let j=0;j<54;j++)haze(g,r(200,790),r(472,527),r(48,207),r(3,19),'#ffe7bb',r(.047,.22),.78);
}

function cypress(g,r,x,y,h,c){
  const w=h*r(.066,.106);
  poly(g,[x-3,y,x-1,y-h,x+3,y],c);
  for(let i=0;i<165;i++){
    const v=r(.06,.92),u=sin(v*3.21)**.85;
    ellipse(g,x+.013*h*sin(v*7)+r.tri()*w*.43*u,y-h*v,r(.28,.92)*w*u,r(.066,.21)*h*u,
      ink(c,r(-14,17),r(.47,.94)),r(-.28,.22));
  }
  for(let i=0;i<36;i++)ellipse(g,x+r(3,12),r(y-h*.91,y-17),r(1,4),r(1,9),'#b4a1544a',r(-.32,.23));
}

function wall(g,r){
  // Broken stone, steps, mooring rings. The cliff recedes out to the right.
  poly(g,[0,390,380,468,521,516,569,576,604,592,584,623,270,652,0,732],'#203f4a');
  for(let i=0;i<88;i++){
    const a=r(20,559),b=r(497,601),w=r(7,53),h=r(5,24);
    const c=r.pick(['#15394a','#355761','#737b73','#856f55']);
    poly(g,[a-w,b,a-w*.73,b-h*.59,a-w*.36,b-h,a+w*.46,b-h*.96,a+w,b-3,a+w*.62,b+h*.4,a-w,b+h*.15],ink(c,r(-18,13),.89));
    line(g,[a-w*.67,b-h*.69,a-w*.34,b-h-1,a+w*.46,b-h*.96],ink('#eda95a',0,r(.07,.38)),2.4);
  }
  poly(g,[23,502,464,500,454,564,91,635],vertical(g,489,618,'#79574a','#375663','#273f47'));
  for(let j=0;j<9;j++)for(let i=0;i<17;i++){
    const x=81+i*22+(j%2)*11,y=502+j*13;
    if(y>643-x*.16)continue;
    rect(g,x+r(-2,2),y+r(-2,2),r(12,23),r(7,14),ink(r.pick(['#775743','#a57958','#455760','#554838','#705f54']),r(-11,13),.66));
  }
  rect(g,50,498,420,9,'#8e7658');rect(g,57,496,405,4,'#dab17d');
  for(let j=0;j<13;j++){
    const x=341+j*13,y=508+j*6.5;
    rect(g,x,y,45,10,'#574944');rect(g,x,y,45,3.6,'#e1b57c');
  }
  for(const x of [508,566,609,640]){
    rect(g,x,572,6,46,'#372e29');rect(g,x,583,6,3,'#c48246');
    ellipse(g,x+3,572,3.5,1.6,'#d99751');
  }
  line(g,[497,593,647,595],'#372d2c',8);line(g,[495,590,645,592],'#be935f',2.4);
  quad(g,566,579,612,601,642,576,'#533a29',1.5);
}

// Look back through exactly the same length of sill. The shade, paper,
// radio and the movable mullion are all reversed, including a partial gap.
function studio(g,L,state){
  const {W,left,right,top,ledge,radio:[rx],cards:[cx]}=L;
  const width=280,h=116,lit=state.lamp;
  g.save();g.translate(313,417);
  rect(g,-148,-66,296,132,'#4a372c');
  rect(g,-140,-58,280,116,grad(g,-140,44,117,-35,...(lit?['#f79b39','#8f4f2c','#483f39','#34454c']:['#456074','#282f3e','#667d7c'])));
  const reverse=x=>140-width*(x-left)/(right-left);
  const sx=reverse(handle(L,state.gap)[0]);
  const x=reverse(L.lamp[0]);
  const base=51;
  rect(g,-140,-58,280,9,'#322729');
  for(let i=0;i<8;i++)rect(g,-132+i*37,-57,6,14,'#292634a1');
  rect(g,-140,47,280,12,lit?'#a15729':'#463931');
  const a=reverse(rx),b=reverse(cx);
  plate(g,a-20,25,42,22,3,'#2b2427');
  rect(g,a-16,29,11,6,lit?'#fcad55':'#74503d');rect(g,a+1,29,17,12,'#523733');
  quad(g,a-12,26,a-10,16,a+8,23,'#39272a',2);
  poly(g,[b-14,24,b+18,21,b+20,43,b-11,45],lit?'#ecb363':'#819394');
  poly(g,[b-12,27,b+16,24,b+17,40,b-11,42],'#524843');
  g.save();g.translate(x,base);g.scale(-1,1);readingLamp(g,0,0,.245,lit,false);g.restore();
  if(lit){
    haze(g,x+30,-3,71,70,'#ffac28',.55,.44);
    glint(g,x+31,-5,6.4,'#fff8b0',1);
    ellipse(g,x+32,-5,7,5,'#fff8bd');
    haze(g,x+42,46,46,9,'#ffcf68',.9,.64);
  }
  rect(g,-140,-58,sx+140,116,grad(g,-140,-58,sx,56,'#e6ceb53a','#7d979f18','#a4b5ab4d'));
  if(!lit)poly(g,[-134,-49,-25,-50,-64,45,-137,42],'#9cbecd42');
  rect(g,sx-3.65,-57,7.3,116,'#352931');rect(g,sx-2,-11,4,22,'#bf824e');rect(g,sx-1,-8,2,16,'#2f2525');
  rect(g,-152,58,305,9,'#513e31');rect(g,-150,58,299,2.5,'#dfae74');
  g.restore();
}

function keeper(g,r,L,state){
  for(let i=0;i<17;i++){
    cypress(g,r,29+i*13,460,r(137,333),r.pick(['#25454c','#324747','#365657']));
  }
  cypress(g,r,430,426,178,'#4d5548');cypress(g,r,467,432,204,'#605c44');
  cypress(g,r,491,460,141,'#3e4d42');
  wall(g,r);
  // A deep red tiled roof and the old square chimney of the keeper's house.
  rect(g,140,320,335,178,grad(g,130,310,485,462,'#3d434b','#956545','#f2c081'));
  poly(g,[74,316,132,270,161,335,161,497,74,495],'#644643');
  for(let j=0;j<405;j++){
    const x=r(152,469),y=r(332,498);
    rect(g,x,y,r(1,9),r(1,4),ink(r.pick(['#9f7a56','#e1c593','#65372e']),0,r(.14,.51)));
  }
  rect(g,229,206,36,98,'#5f3e34');rect(g,250,207,15,81,'#bf6943');
  rect(g,225,200,45,10,'#854a37');rect(g,225,198,45,3,'#e7af69');
  for(let i=0;i<8;i++)rect(g,236,213+7*i,r(8,19),2,'#361e1f67');
  poly(g,[65,337,119,254,417,254,493,336],vertical(g,252,338,'#c86939','#9f4830','#673831'));
  for(let i=0;i<47;i++){
    const x=117+i*6.5,dx=(x-239)*.39;
    line(g,[x,256,x+dx,333],ink(r.pick(['#ee8a4b','#502c2d','#76402d']),0,.76),r(1.2,3.9));
  }
  for(let j=0;j<9;j++)line(g,[121-j*6,257+j*8.7,417+j*8.4,257+j*8.7],'#45252e68',1.45);
  line(g,[114,254,420,254,494,335],'#f4ae56',4.5);
  rect(g,65,330,435,10,'#462e28');rect(g,78,328,422,3,'#ac693c');
  for(let i=0;i<14;i++)rect(g,89+i*29,337,10,8,'#4a3530');
  studio(g,L,state);
  for(const x of [145,474]){
    rect(g,x-11,350,19,131,'#19505a');
    for(let i=0;i<19;i++)rect(g,x-10,353+i*6.7,18,2,'#556562');
  }
  // Vines and a few spots of vermilion on the seawall.
  for(let i=0;i<240;i++){
    const u=r(.01,1),x=r()<.46?146+r.tri()*46:470+r.tri()*21;
    const y=496-u*u*92;
    ellipse(g,x,y,r(2,9),r(1.3,6.4),ink(r.pick(['#394c37','#384941','#233a3c','#858044']),r(-13,17),.9),r(-1,1));
    if(i%7===0)ellipse(g,x+3,y-2,r(1,4),r(1,3),r.pick(['#ba3c29','#d97135','#fcac55']));
  }
  for(let j=0;j<220;j++){
    const x=r(29,404),y=r(491,522);
    ellipse(g,x,y,r(1,5.1),r(1,3),r.pick(['#704439','#9f7139','#263d3b','#59382c']),r(-.6,.6));
  }
}

export function headland(L,state){
  const g=surface(880,880,true),r=rng(30711);
  clouds(g,r);water(g,880,526,358,1,633);
  const sun=pathway(g,567,526,323,110,'#ffe99c',1.3,471);
  const waves=ripples(880,526,354,1);
  for(let j=0;j<190;j++){
    const x=r(14,452),y=r(562,880);
    ellipse(g,x,y,r(4,87),r(.3,6),ink('#213d49',0,r(.08,.25)),r(-.09,.11));
  }
  keeper(g,r,L,state);
  const lamp=state.lamp?pathway(g,237,606,226,63,'#ffb33d',1.07,114):null;
  for(let j=0;j<40;j++)haze(g,r(346,901),r(476,578),r(41,169),r(3,11),'#fff2b6',r(.04,.15),.66);
  wash(g,0,0,880,880,23,'#ffdfa5',.11,1.27);
  broken(g,0,0,880,880,861,15800,10,5.7,21,.32);
  broken(g,0,0,880,880,459,16500,7,3,19,-.4);
  dry(g,731,.48);
  return {art:g.canvas,draw(c,m){
    const {t}=m;
    c.drawImage(g.canvas,0,0);
    c.save();c.beginPath();c.rect(0,613,880,265);c.clip();waves(c,t);lamp?.(c,t);sun(c,t);c.restore();
    glint(c,695,395,3.6,'#fff4bd',.66+.3*sin(t));
    for(let i=0;i<3;i++){
      const a=((t*.013+i*.037)%1)*945-14;
      const x=910-a,y=250-31*i+13*sin(i+3*t*.158)-a*.062;
      const s=.79+.23*sin(i*.77);
      c.save();c.translate(x,y);c.scale(1,.56+.42*sin(3.5*t+i*2));
      swallow(c,0,0,s,.26*sin(t*.39+i),'#363d3c');c.restore();
    }
  }};
}

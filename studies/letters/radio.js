// Same case, woven grille and tuning scale as the portable at 青岚.
import {sin,cos,grad,vertical,haze,rect,plate,rng,ellipse,ink,line,glint} from './atelier.js';
import {pool} from './watercolour.js';
import {gilt} from './maple.js';
import {silk,binding} from './stream.js';
import {batten} from './joinery.js';

function brass(g,x,y,w,h){
  return grad(g,x,y,x+w,y+h,'#3c2825','#b98248','#e8bf76','#926238','#392825');
}
const cases=[
  // The same burnished case catches moonlight, sea light or full sun.
  {rim:['#93a9b3','#624738','#3a282b','#11172a'],wood:['#644234','#232330'],mesh:['#2c2e37','#8b7763','#916547','#2f2733']},
  {rim:['#ffe296','#b56332','#693b2b','#26323b'],wood:['#985a30','#463539'],mesh:['#21434b','#c18e48','#85553b','#344049']},
  {rim:['#ffdb68','#f3843b','#a94527','#43294a'],wood:['#d26727','#753445'],mesh:['#322552','#eb9e42','#ba4e2e','#333655']},
  {rim:['#e6c693','#765437','#223138','#141c26'],wood:['#855034','#3a3439'],mesh:['#192936','#c38754','#855234','#14202b']},
  {rim:['#fff098','#d68734','#4d261d','#150f1a'],wood:['#a16320','#522617'],mesh:['#182621','#bf9238','#b16530','#262827']},
  {rim:['#ddd5b8','#917353','#534238','#283b34'],wood:['#916242','#624834'],mesh:['#384b46','#bea07a','#805f46','#3c493d']},
  {rim:['#ffc071','#874020','#462018','#130f14'],wood:['#97451a','#291919'],mesh:['#171019','#9c4e2b','#ba702b','#1d1016']},
  {rim:['#f2eacc','#c2a783','#89765c','#4f4338'],wood:['#c9ae85','#736050'],mesh:['#796249','#dbc2a0','#ac8d67','#574638']},
  {rim:['#ecddbd','#998877','#383842','#100f16'],wood:['#494336','#171922'],mesh:['#16131d','#ded2ad','#967f68','#312b2b']}
];
export const finishes=cases;
export function radio(g,L,n){
  const paint=cases[n];
  const [x,y,s]=L.radio;
  g.save();g.translate(x,y);g.scale(s,s);
  haze(g,-10,-2,178,27,'#0f0c11',.98,.86,-.023);
  for(const x of [-96,68])plate(g,x,-12,25,15,4,'#1c151a');
  // Bent leather handle.
  g.beginPath();g.moveTo(-79,-119);g.bezierCurveTo(-80,-154,-57,-144,9,-144);
  g.bezierCurveTo(47,-144,62,-148,63,-123);
  g.lineCap='round';g.lineWidth=10;g.strokeStyle='#28191b';g.stroke();
  g.strokeStyle='#85502d';g.lineWidth=6;g.stroke();
  g.strokeStyle='#edac5e';g.lineWidth=1.45;g.stroke();
  // The leather was once spliced here. The three stitches and the nick
  // below the grille are the same in every painting.
  for(let i=0;i<3;i++){
    const x=-37+i*5;
    line(g,[x,-149,x-3,-140],'#301d22',3.8);
    line(g,[x,-149,x-3,-140],'#ecb273',1.9);
  }
  for(const x of [-77,66])plate(g,x-14,-132,29,8,2,brass(g,x-14,-132,29,8));
  plate(g,-119,-129,236,124,16,grad(g,-100,-128,121,-3,'#7d4f35','#24181b','#130f14'));
  plate(g,-112,-129,234,120,15,vertical(g,-129,-8,...paint.rim));
  g.save();g.beginPath();g.roundRect(-106,-121,222,105,10);g.clip();
  batten(g,-106,-122,226,107,...paint.wood);g.restore();
  plate(g,-99,-115,207,94,9,'#26181a');
  const face=n===4?['#c67b20','#612e16','#401715']:n===5?['#7d8764','#58664a','#344b43']:
    n===7?['#efe0b7','#c3ad89','#695846']:['#694329','#583426','#361e20'];
  plate(g,-96,-112,199,87,7,grad(g,-58,-114,90,-24,...face));
  if(n===4){
    gilt(g,-94,-123,199,.82,615);
    gilt(g,-94,-21,199,.72,9914);
  }
  if(n===5){
    for(const h of [-123,-21])binding(g,-94,h,199,.74);
    g.save();g.translate(-96,-112);silk(g,199,87);g.restore();
  }
  plate(g,-95,-111,116,86,6,brass(g,-95,-111,116,86));
  plate(g,-93,-109,112,82,5,n===7?'#736049':n===5?'#252f25':'#231b1b');
  g.save();g.beginPath();g.roundRect(-91,-107,108,78,3);g.clip();
  const r=rng(8531);
  const speaker=grad(g,-81,-110,13,-24,...paint.mesh);
  for(let i=-91;i<=18;i+=3.4)rect(g,i,-109,1.15,82,speaker);
  for(let j=-107,n=0;j<=-27;j+=3.6,n++){
    rect(g,-91,j,109,1.18,speaker);
    for(let i=-91+(n%2)*3.4;i<=17;i+=6.8)rect(g,i,j-.8,1.62,1.93,ink('#efc587',r(-48,13),.72));
  }
  g.restore();
  plate(g,28,-109,73,35,4,brass(g,28,-109,73,35));
  plate(g,30,-107,69,30,4,'#23181a');
  plate(g,32,-105,65,25,2,vertical(g,-105,-80,'#935630','#d2944e','#9b6634'));
  for(let i=0;i<24;i++)rect(g,36+i*2.46,-102,.76,i%4?4.5:8,'#492c20');
  rect(g,34,-92,61,.74,'#4d2a18');
  for(let i=0;i<9;i++)rect(g,35+i*6.7,-88,1.34,3,'#85502c');
  for(const [cx,r] of [[45,10],[81,16]]){
    ellipse(g,cx-2,-46,r+4,r+4,'#22151a');ellipse(g,cx,-49,r+2,r+2,brass(g,cx-r,-49-r,r*2,r*2));
    ellipse(g,cx,-49,r-2,r-2,'#7a4328');ellipse(g,cx,-49,r-3,r-3,brass(g,cx-r,-49,r*2,r*.79));
    if(cx===45)line(g,[cx+1,-50,cx+6,-47-r*.85],'#35251e',2.23);
    glint(g,cx+.55*r,-49-.86*r,1.5);
  }
  if(n===1){
    g.save();g.beginPath();g.roundRect(-112,-129,234,120,15);g.clip();
    for(let i=0;i<43;i++){
      const c=r.pick(['#f8ba6a','#44615b','#204152','#a65429']);
      pool(g,r,r(-112,122),r(-121,-9),r(5,36),r(1,9),r(-.28,.28),c,r(.08,.28));
    }
    haze(g,-76,-111,153,73,'#ffd286',.34,.48);
    haze(g,37,-21,151,57,'#286272',.31,.64);
    g.restore();
  }
  line(g,[-86,-10,-77,-14,-71,-13,-68,-16,-59,-11],'#311e24',3);
  line(g,[-85,-10,-76,-12,-71,-11,-68,-14,-61,-10],'#d9a163',1.6);
  for(let j=0;j<106;j++){
    const v=r.pick([-128,-127,-17,-11]),u=r(-103,89);
    line(g,[u,v,u+r(.7,15),v+r(-1.1,1)],ink(j%3?'#ffd983':'#462323',r(-35,12),r(.12,.53)),r(.44,1.34));
  }
  line(g,[-95,-126,95,-126],n===0?'#bed4d5':'#ffd694',1.4);
  glint(g,77,-128,4.4);
  g.restore();
}
export function pilot(g,L,level,station,volume=.82){
  const [x,y,s]=L.radio;
  g.save();g.translate(x,y);g.scale(s,s);
  const mark=36+station*6.95,a=(volume-.5)*4.43;
  rect(g,mark,-105,2.3,24,'#8b2c17');
  line(g,[81,-49,81+12*sin(a),-49-12*cos(a)],'#381d1b',3.3);
  line(g,[81+10*sin(a),-49-10*cos(a),81+14*sin(a),-49-14*cos(a)],'#ffde95',2.35);
  if(level>.001){
    g.globalCompositeOperation='screen';
    haze(g,64,-93,66,39,'#ff8b17',.78*level,.32);
    rect(g,32,-105,65,25,ink('#ffa11b',0,level*.58));
    glint(g,88,-88,3,'#ffdb8a',level);
  }
  g.restore();
}

import {ink,grad,surface,rng,plate,rect,line,quad,grain,ellipse,haze} from './atelier.js';
import {reply} from './reply.js';
import {mark} from './paint.js';
import {coast} from './coast.js';
import {scumble} from './oil.js';
import {dry} from './watercolour.js';
import {touches} from './points.js';
import {gilt} from './maple.js';
import {silk,binding} from './stream.js';
import {gouge} from './alley.js';
import {inkStation} from './woodcut.js';
import {next,camera,cardPose,newVisit,sceneAt} from './tide.js';

// A plate is made once at a known hour. Its crop includes the landmarks,
// never the viewer's own window, the wet glass or another stack of prints.
const views=[
  {time:7.3,crop:[131,44,1120,672]},
  {time:24.5,crop:[14,153,855,513]},
  {time:3.7,crop:[160,22,1150,690]},
  {time:4.9,crop:[321,16,1240,744]},
  {time:7.1,crop:[180,29,1150,690]},
  {time:9.4,crop:[180,24,1200,720]},
  {time:3.2,crop:[196,19,1200,720]},
  {time:6.2,crop:[208,21,1200,720]},
  {time:8.1,crop:[190,24,1200,720]}
];

export function impression(n){
  const L=camera(1600,1000),s=newVisit();
  s.scene=n;
  const {time,crop}=views[n];
  const g=surface(L.W,L.H,true);
  coast(n,L,s).draw(g,sceneAt(s,time));
  const image=surface(750,450,true);
  image.imageSmoothingQuality='high';
  image.drawImage(g.canvas,...crop,0,0,750,450);
  return image.canvas;
}

function sheet(n){
  const g=surface(832,552,true),r=rng(51407);
  g.scale(4,4);g.translate(104,69);
  const stock=[['#bdd2d8','#f4dab0','#d09a66'],['#b3cecc','#ffedc0','#d2ac7e'],['#ffe581','#fff7c9','#f3b875'],
    ['#a0b5af','#f1e0bd','#c5a46e'],['#e5a742','#ffea93','#d0903e'],['#e6d8ac','#fff5d4','#d4b781'],
    ['#8e4a2c','#fbd68f','#bd7131'],['#d5c5ae','#fff5e0','#d6bc96'],['#887c6c','#dfd6b9','#aa9d84']][n];
  plate(g,-104,-69,208,138,1.3,grad(g,-102,-55,91,69,...stock));
  for(let j=0;j<900;j++){
    const x=r(-103,103),y=r(-68,68);
    ellipse(g,x,y,r(.08,1.5),r(.06,.41),ink(j%4?'#fffcde':'#592f29',0,r(.05,.41)),r(-1,1));
  }
  line(g,[-103,66,-103,-68,103,-68],'#fffcdda6',.93);
  line(g,[-103,68,103,68,103,-66],'#774a359e',.78);
  if(n===4){
    gilt(g,-99,-66.5,198,.59,512);
    gilt(g,-99,57.5,198,.72,323);
  }
  if(n===5){
    binding(g,-99,-66.5,198,.61);
    binding(g,-99,57.5,198,.63);
    g.save();g.resetTransform();silk(g,832,552);g.restore();
  }
  if(n===7){
    for(let j=0;j<1700;j++){
      const x=r(-103,97),y=r(-68,67);
      line(g,[x,y,x+r(.8,6),y+r(-1,1)],j%3?'#fffdf0a2':'#b5976255',r(.08,.33));
    }
  }
  // Reserve the picture before working on the fibres and postmark.
  g.clearRect(-93.75,-59,187.5,112.5);
  // A crease catches the light at the same corner as the journey continues.
  line(g,[65,-68,68,-50,75,-38,91,-23,103,-13],'#4e302935',.72);
  line(g,[66,-68,69,-50,76,-38,92,-23,103,-14],'#fff0bb67',.53);
  if(n===3)inkStation(g,[]);
  if(n===8)gouge(g);
  g.save();g.translate(80,44);g.rotate(-.13);
  const red=['#9a3328','#b23d28','#d5492d','#a02819','#842617','#ab3929','#7c2012','#925238','#351d21'][n];
  for(let i=0;i<3;i++)quad(g,-43,-4+i*3,-26,-10+i*3,-13,-4+i*3,ink(red,0,.69),.89);
  mark(g,0,0,1.084,ink(red,0,.87));
  for(let j=0;j<120;j++)rect(g,r(-16,16),r(-16,16),r(.08,.6),r(.12,.47),'#fcebc584');
  g.restore();
  if(n===0){
    g.globalCompositeOperation='source-atop';
    rect(g,-104,-69,208,138,grad(g,-100,21,103,19,'#18294534','#161f3409','#ffba6124'));
    g.globalCompositeOperation='source-over';
  }
  g.resetTransform();
  if(n===0)scumble(g,7811,4.3,.68);
  if(n===1)dry(g,7923,.89);
  if(n===2)touches(g,5.84,8155,{strength:.84});
  if(n===6)scumble(g,3871,4.7,.72);
  grain(g,832,552,17,5169);
  // The ink belongs to this room. The picture behind it keeps its own
  // colours and its own hour, right up to the edge of the printing plate.
  g.globalCompositeOperation='destination-over';
  g.drawImage(impression(next(n)),41,40);
  g.globalCompositeOperation='source-over';
  return g.canvas;
}

const prints=new Map();
export function postcard(n){
  if(!prints.has(n))prints.set(n,sheet(n));
  const card=prints.get(n);
  const contact=surface(312,207);
  contact.imageSmoothingQuality='high';contact.drawImage(card,0,0,312,207);
  return (g,L,m)=>{
    if(!m.memory)reply(g,L,m);
    const v=m.card,{x,y,scale,angle}=cardPose(L,v,m.close);
    g.save();
    if(v<.24){
      g.beginPath();g.rect(0,0,L.W,L.cards[1]-17*L.cards[2]);g.clip();
    }
    g.translate(x,y);g.rotate(angle);g.scale(scale,scale);
    if(v){
      haze(g,6,22,153,105,'#101426',.51*v,.62);
      plate(g,-102,68,204,1.8,1,'#624237');
    }
    plate(g,-103+v*3,-66+v,208,138,2,'#1c192478');
    g.drawImage(v?card:contact.canvas,-104,-69,208,138);
    if(n===0&&m.light<1)rect(g,-104,-69,208,138,ink('#0a1734',0,(1-m.light)*.42));
    g.restore();
    if(m.memory)reply(g,L,m);
  };
}

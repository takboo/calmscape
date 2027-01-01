import {clamp,grad,vertical,rng,ink,rect,ellipse,poly,plate,line,quad,haze,pin} from './atelier.js';
import {batten} from './joinery.js';
import {radio,pilot} from './radio.js';
import {records} from './tide.js';
import {mark} from './paint.js';

export function bronze(g,x,y,w,h){
  return grad(g,x,y,x+w,y+h,'#271e22','#9b5633','#f9c073','#925838','#543939','#c9955d','#2a2326');
}

// The front sheet is loose. The next two cards, their shadow and the oak
// lip are painted into the room, remaining here when the sheet is lifted.
function stack(g,L,n){
  const [x,y,s]=L.cards;
  g.save();g.translate(x,y);g.scale(s,s);
  haze(g,-10,1,171,19,'#180e1b',.91,.63);
  for(const i of [2,1]){
    g.save();g.translate(i*8-6,-86-i*4);g.rotate(.104*i-.128);
    plate(g,-102,-66,210,141,2,'#2518288c');
    plate(g,-104,-69,208,138,2,grad(g,-83,-63,96,63,'#fff7d7','#dfcb9d','#f0d6a0'));
    line(g,[-100,-68,103,-68],'#fff1cdb8',1.7);
    if(i===1){
      line(g,[4,-55,4,53],'#91654772',1.15);
      for(let j=0;j<3;j++)rect(g,17,7+j*13,68,1.2,'#80584277');
      rect(g,63,-57,29,35,'#fff0c9');rect(g,66,-54,23,29,'#466276');
      poly(g,[71,-30,83,-49,84,-30],'#fbdda1');
      mark(g,62,-28,1.15,'#8d2c27ce');
      for(let j=0;j<4;j++){
        const b=-31+j*14;
        for(let i=0;i<3;i++)quad(g,-84+i*23,b,-72+i*23,b+4*i-5,-65+i*23,b+1,'#695146bd',1.3);
      }
    }
    g.restore();
  }
  const wood=[['#9f623a','#211c29'],['#b88145','#503636'],['#f3a543','#803f39'],
    ['#986239','#213238'],['#cc8931','#4d2317'],['#a4885c','#493628'],['#a35123','#2a130e'],
    ['#d3b990','#866545'],['#91856b','#1b1820']][n];
  batten(g,-126,-18,252,20,...wood);
  rect(g,-124,-18,246,2.2,'#ffd98c');rect(g,-123,-2,247,4,'#351922');
  pin(g,-112,-9,2.8);pin(g,109,-9,2.8);
  g.restore();
}

export function planks(g,L,n){
  const {shelf:y,H,W}=L,r=rng(3708+n);
  const colors=[['#101928','#353445','#7d8890'],['#232831','#654b3c','#bc9467'],['#63364a','#ba6b34','#ffd662'],
    ['#111f2c','#715846','#bd9358'],['#251b19','#763922','#d8ab50'],['#45342b','#826847','#c9af77'],
    ['#0d0c0e','#351c17','#99502d'],['#83725b','#cfb694','#f0dfc3'],['#0e0f14','#3d3b3b','#b6a68a']][n];
  const edge=y+(H-y)*.693;
  for(let i=0;i<4;i++){
    const a=y+(edge-y)*i/4,b=y+(edge-y)*(i+1)/4;
    batten(g,-8,a,W+16,b-a,colors[0],colors[1]);
    const x=r(-.02,1.02)*W;
    line(g,[x,a,x+(x-W*.5)*.058,b],ink(colors[0],-12),2.4);
    line(g,[0,a,W,a],ink(colors[2],10,.64),1.6);
    for(let j=0;j<800;j++)rect(g,r(-4,W),r(a,b),r(1,31),r(.32,1.15),ink(r.pick(colors),r(-16,16),r(.07,.42)));
  }
  batten(g,-8,edge,W+16,H-edge,colors[0],colors[1]);
  line(g,[0,edge,W,edge],ink(colors[2],24),3.1);
  rect(g,0,edge+5,W,H-edge-4,vertical(g,edge,H,'#130e1e00','#08091988'));
  if(n===0){
    haze(g,W*.58,y+26,W*.48,(edge-y)*.8,'#6585a2',.45,.31);
    for(let i=0;i<220;i++){
      const x=W*(.63+r.tri()*.113);
      rect(g,x,r(y+4,edge-3),r(1,72),r(.3,1.8),ink('#b2c6c4',0,r(.02,.25)));
    }
  }
  if(n===1){
    haze(g,W*.48,y+23,W*.48,(edge-y)*1.41,'#f6dcac',.6,.64);
    for(let i=0;i<62;i++)ellipse(g,r(.29,.65)*W,r(y,edge),r(2,80),r(.25,1.75),'#fff2b328');
  }
  if(n===2){
    haze(g,W*.58,y+41,W*.66,230,'#fce998',.6,.71);
    for(let i=0;i<75;i++){
      const x=r(.028,.99)*W;
      ellipse(g,x,r(y,edge),r(3,41),r(1,7),ink('#ffe793',0,r(.1,.4)),-.09);
    }
  }
}

export function objects(g,L,n){
  const {radio:[cx,cy,s],cards:[x,y,a]}=L;
  g.save();
  if(L.receiver)stack(g,L,n);
  else{radio(g,L,n);stack(g,L,n);}
  if(n===0){
    haze(g,cx-70*s,cy-51*s,213*s,143*s,'#05132b',.44,.61);
    haze(g,cx+62*s,cy-105*s,104*s,67*s,'#cba371',.13,.51);
    haze(g,x,y-68*a,193*a,135*a,'#15182a',.38,.91);
  }
  if(n===1){
    haze(g,cx,cy-59*s,210*s,106*s,'#103444',.31,.84);
    haze(g,x,y-71*a,154*a,114*a,'#285363',.24,.93);
  }
  g.restore();
}

export function lightRadio(g,L,m){
  if(L.receiver)return L.receiver(g,L,m);
  pilot(g,L,m.playing?1:.042,records[m.pin??m.scene],m.music);
  if(m.playing){
    const [x,y,s]=L.radio;
    haze(g,x+63*s,y+7*s,119*s,19*s,'#ef872b',.33,.48);
  }
}

export function envelope(g,L,n){
  const {radio:[x,y,s],cards:[a,,b],seat,W}=L;
  const center=(x+125*s+a-120*b)/2,size=clamp((a-126*b-x-123*s)/325,.2,1.13);
  if(size<.52)return;
  const r=rng(492);
  g.save();g.translate(center,seat-36);g.scale(size,size*.54);g.rotate(-.17);
  haze(g,0,5,209,122,'#180f1a',.93,.77);
  poly(g,[-151,-82,146,-82,149,87,-155,87],n===0?'#63534a':'#ac8661');
  rect(g,-153,-88,298,166,grad(g,-151,-80,153,78,...([
    ['#526277','#85807a','#bd915a'],['#b0b59a','#fff0b6','#e7bd85'],['#f0ae60','#fffbb2','#ffda75'],
    ['#7b8b81','#d7c799','#cea76b'],['#ae6029','#fbdc85','#d69832'],['#b6a37a','#e2d4ae','#afa782'],
    ['#371816','#bc6b30','#995424'],['#d0b999','#f5ead4','#d0b99b'],['#554837','#aa9575','#817362']
  ][n])));
  line(g,[-152,-85,145,-85],'#ffdfa790',1.8);
  line(g,[25,-73,25,70],'#54403888',1.65);
  for(let j=0;j<5;j++){
    let u=-134+r(0,16);
    for(let i=0;i<5;i++){
      const len=r(6,26),k=-46+j*21;
      quad(g,u,k,u+len*.56,k+r(-8,7),u+len,k+r(-3,3),'#26202a99',r(1.3,2.5));
      u+=len+r(1.3,6);
    }
  }
  for(let i=0;i<4;i++)rect(g,43,-4+16*i,77,1.12,'#603c3390');
  rect(g,96,-76,35,46,'#efe0b1');rect(g,99,-73,29,40,'#52666a');
  poly(g,[102,-43,113,-66,115,-44],'#f7ddb0');
  mark(g,94,-36,1.39,'#922c26c4');
  if(L.loosePen){g.restore();return}
  g.translate(0,65);g.rotate(-.19);
  plate(g,-119,-2,202,18,9,'#1f131ba3');plate(g,-120,-8,201,15,7,vertical(g,-8,7,'#10141c','#536172','#1d2130','#101019'));
  rect(g,-58,-8,5,15,bronze(g,-56,-8,3,15));
  poly(g,[79,-7,105,0,79,7],bronze(g,79,-8,2,17));rect(g,-105,-5,33,2,'#ffd180');
  g.restore();
}

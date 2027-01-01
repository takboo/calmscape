import {ink,clamp,min,max,lerp,surface,grain,line,quad,plate,rect,ellipse,haze,rng,poly,grad,vertical,glint,pin,mix,sin,cos,PI,tau} from '../letters/atelier.js';
import {mark,swallow} from '../letters/paint.js';
import {songs,names} from '../letters/tide.js';
import {title,here} from './dial.js';
import {materials,type,bevel,panel,arc,engraving,metal} from './instrument.js';
// A blue pencil, a ferry stamp and a piece of cotton paper. All lettering
// and ink live on the sheet, so an old impression never changes with the tide.
function edges(g,w,h,z=1){
  g.save();
  for(const [x,y,l,theta] of [[0,0,w,0],[w,0,h,PI*.5],[w,h,w,PI],[0,h,h,-PI*.5]]){
    g.save();g.translate(x,y);g.rotate(theta);
    panel(g,7*z,7*z,l-14*z,9*z,0);
    for(let j=-1;j<l/(33*z)+1;j++){
      const u=(l/2+((j-Math.floor(l/(66*z)))*33-8)*z);
      poly(g,[u,6*z,u+17*z,6*z,u+8*z,17*z,u-9*z,17*z],j%2?'#994132d7':'#25495bd8');
    }
    g.restore();
  }
  g.restore();
}
function ferryStamp(g,n){
  const [lo,,hi,lt,gold]=materials[n];
  const r=rng(626);
  g.save();g.translate(881,123);g.rotate(.069);
  g.save();g.shadowColor='#42200b9f';g.shadowBlur=5;g.shadowOffsetY=3;
  rect(g,-57,-72,114,144,'#fff7db');g.restore();
  for(let j=0;j<12;j++)for(const y of [-71,71])ellipse(g,-52+j*9.44,y,4.3,4,'#fff6dc');
  for(let j=0;j<15;j++)for(const x of [-57,57])ellipse(g,x,-66+j*9.45,4,4.3,'#fff6dc');
  rect(g,-53,-68,106,136,'#234653');
  rect(g,-51,-66,102,132,'#f2ddad');
  g.save();panel(g,-49,-64,98,128,0);
  rect(g,-49,-64,98,128,vertical(g,-64,64,'#152f43','#406571','#84a096','#e5b577','#195467','#10354b'));
  ellipse(g,18,-24,19,19,'#f8d080');
  for(let i=0;i<29;i++){
    const y=r(-60,16),x=r(-57,50);
    rect(g,x,y,r(4,43),r(.4,1.6),'#fcdd954a');
  }
  poly(g,[-51,-14,-40,-22,-28,-13,-24,-14,2,2,16,7,39,-12,49,-17,52,19,-51,20],mix('#24515a',lo,.34));
  poly(g,[-51,-5,-34,1,-24,-3,9,13,39,1,51,11,53,20,-51,20],'#1e3742');
  for(let j=0;j<27;j++)rect(g,r(-50,49),r(6,15),r(.5,2.4),1.3,'#ffdb94');
  rect(g,-49,16,100,64,vertical(g,16,68,'#50828a','#123647'));
  for(let j=0;j<71;j++){
    const y=r(16,63),x=r(-56,49);
    rect(g,x,y,r(4,16),r(.5,1.45),j%3?'#fcdb8e66':'#082b3dae');
    if(j%3===0)rect(g,r(10,24),y,r(4,16),1,'#fbe497');
  }
  poly(g,[-31,27,34,27,22,36,-22,36],'#132b3b');
  poly(g,[-29,28,32,28,29,30,-27,30],'#d56140');
  rect(g,-23,19,42,7,'#ffedc9');rect(g,-13,12,26,8,'#ffe1ad');
  rect(g,-5,3,8,10,'#264150');rect(g,-5,3,8,3,'#b44b27');
  rect(g,-22,2,1.6,23,'#fce8b0');line(g,[-21,5,-10,12],'#ffe5b6',.8);
  for(let x=-21;x<19;x+=6)rect(g,x,21,4,3,'#293943');
  for(let x=-11;x<13;x+=6)rect(g,x,14,4,3,'#344d53');
  for(let j=0;j<10;j++)rect(g,r(-37,-19),r(34,40),r(5,18),1,'#fbf0c7');
  swallow(g,-23,-37,.87,-.12,'#fceac5');swallow(g,-9,-29,.52,.15,'#fff0c6');
  for(let i=-64;i<64;i+=2.45)rect(g,-49,i,98,.45,'#fbfbcc52');
  type(g,'沿途',0,52,15,'#ffe4ab',700,5);
  g.restore();g.restore();
}
function keepsakePicture(g,image){
  const w=image.width,h=image.height,ratio=w/h;
  const width=Math.min(489,391*ratio),height=width/ratio;
  g.save();g.translate(300,263);g.rotate(-.047);
  const x=-width*.5,y=-height*.5;
  g.save();
  g.shadowColor='#462b1ca6';g.shadowOffsetY=8;g.shadowOffsetX=3;g.shadowBlur=16;
  rect(g,x-15,y-15,width+30,height+42,'#8c694e');g.restore();
  rect(g,x-15,y-18,width+30,height+42,vertical(g,y-13,18-y,'#fffaed','#f4edda','#fff9e6'));
  rect(g,x-1,y-1,width+2,height+2,'#cdbb9d');
  g.imageSmoothingQuality='high';g.drawImage(image,x,y,width,height);
  rect(g,x,y,width,height,grad(g,x,y,-x,-y,'#fff1ce0f','#ffeec90a','#9d622025'));
  g.save();g.translate(12,y-14);g.rotate(.058);
  const r=rng(1733);
  const p=[-72,-20,72,-20];
  for(let j=-20;j<=18;j+=3)p.push(r(69,74),j);
  p.push(-72,19);for(let j=20;j>=-19;j-=3)p.push(r(-75,-69),j);
  poly(g,p,'#d8b8767a');
  for(let j=0;j<64;j++){
    const v=r(-20,19);
    rect(g,-71,v,143,r(.1,.6),'#fbeea464');
  }
  g.restore();
  for(const s of [-1,1]){
    g.save();g.translate(s*(width/2+14),height/2+22);g.scale(s,1);
    poly(g,[-34,3,3,3,3,-34],'#5d3c2578');
    poly(g,[-35,0,0,0,0,-35],grad(g,-17,0,0,-22,'#42342c','#927359','#44372e'));
    line(g,[-32,-1,-1,-32],'#c29d69',1.2);g.restore();
  }
  g.restore();
}
function pencilMark(g,s){
  g.save();g.translate(622,324);g.rotate(-.044);g.lineCap='round';g.lineJoin='round';
  const r=rng(34);
  for(const path of s.furrows){
    for(let k=0;k<4;k++){
      g.beginPath();g.moveTo(path[0]*312,path[1]*126);
      for(let j=2;j<path.length;j+=2)g.lineTo(path[j]*312+r(-.32,.32),path[j+1]*126+r(-.5,.5));
      if(path.length<4)g.lineTo(path[0]*312+.2,path[1]*126+.3);
      g.strokeStyle=k?'#23394d67':'#3e455799';g.lineWidth=[5,3.3,2.7,1.65][k];g.stroke();
    }
  }
  g.restore();
}
// Leave the phrase in the drawing itself. The spacing of the fish is the
// rhythm. Higher notes swim closer to the upper rule of the paper.
function fishLetter(g,{beats:[a,b],notes}){
  const r=rng(2204),xs=[654,717+131*a/(a+b),911];
  for(const [i,n] of notes.entries()){
    const x=xs[i],y=374-4.07*(n-3);
    g.save();g.translate(x,y);g.rotate([-.19,.161,-.23][i]);
    for(let j=0;j<3;j++){
      const w=18+12*j;
      g.beginPath();g.ellipse(-6,6,w,w*.31,-.09,.79+j*.12,5.63-j*.068);
      g.strokeStyle=ink('#285650',0,.57-j*.123);g.lineWidth=1.36;g.stroke();
    }
    // One wet brushstroke for the back. The warm spot at the brow is
    // the same vermilion as the cap of the fish that swam to the hand.
    for(let j=0;j<20;j++){
      const u=j/19-.5,brush=r(-.83,.83);
      quad(g,16,brush-2,8,24*u,-18,2+u*6,ink('#244b46',0,.32+.21*u),r(1.2,2.17));
      quad(g,-13,2,-25,5*u,-30+7*cos(u*4),2+26*u,ink('#2d554b',0,.42),r(.65,1.38));
    }
    ellipse(g,10,-2,6.3,4.7,'#a6462ad7',-.08);
    ellipse(g,14,-4,1.46,1.29,'#2d211b');
    for(let j=0;j<=2;j++)ellipse(g,20+6*j,-5-3*j,2.2-j*.37,1.61-j*.22,'#30524f9b');
    g.restore();
  }
}
export function impressionOnPaper(canvas,image,s,date){
  const g=canvas.getContext('2d',{willReadFrequently:true}),n=s.scene,r=rng(34928);
  g.save();g.scale(2,2);
  rect(g,0,0,1000,594,grad(g,0,0,984,645,'#f1dfba','#fff2d4','#e6ceaa'));
  rect(g,0,0,1000,594,vertical(g,0,594,'#8f62312a','#fff0cd11','#faf3d33a','#f4c5841a','#a05a281f'));
  for(let i=0;i<13430;i++){
    const x=r(0,1000),y=r(0,594);
    line(g,[x,y,x+r(.3,6),y+r(-2,2)],i%2?'#77553018':'#ffffefd4',r(.12,.84));
  }
  for(const [x,y] of [[42,464],[997,81],[120,-11],[932,578]])haze(g,x,y,167,141,'#b7791c',.119,.56);
  edges(g,1000,594);
  for(let i=0;i<6;i++)bevel(g,3+i*.45,2+i*.36,995-i*.9,590-i*.74,1,'#89503124',.58);
  line(g,[585,61,585,535],'#73553277',1.5);
  line(g,[586.6,61,586.6,535],'#ffffedaf',1.5);
  keepsakePicture(g,image);
  const ink='#43372f';
  type(g,names[n],225,509,34,ink,630,6);
  line(g,[295,492,284,522],'#8b5740d1',1.55);
  type(g,title(s)??songs[s.pin??n],354,509,28,'#4d5b58',540,5);
  for(const x of [105,468])line(g,[x-40,509,x+40,509],'#8d684976',1.3);
  for(const y of [300,373,446,519])line(g,[621,y,940,y],'#6d615450',1.35);
  type(g,'给明天的我',765,267,34,'#353933',650,6);
  if(n===7&&s.furrows.length)pencilMark(g,s);
  else if(n===5&&here(s)&&s.written)fishLetter(g,s.written);
  else{
    g.save();g.translate(659,323);g.scale(1.71,1.82);g.translate(-492,-143);
    engraving(g,s,'#38545cda');g.restore();
  }
  g.save();g.translate(779,488);
  for(const [i,v] of [s.music,s.sea].entries()){
    const x=-143+i*32;
    arc(g,x,0,11,-3.82,.68,'#5b554b',1.6);
    const a=(v-.5)*4.54;
    line(g,[x,0,x+9*sin(a),-9*cos(a)],'#344e57',2.3);
  }
  g.restore();
  g.save();g.font='500 24px "Courier New", monospace';g.fillStyle='#674d3d';g.textAlign='right';
  g.letterSpacing='3px';g.fillText(date,933,496);g.restore();
  ferryStamp(g,n);
  for(let i=0;i<4000;i++){
    const x=r(0,1000),y=r(0,594);
    rect(g,x,y,r(.35,1.7),r(.3,1.32),i%2?'#52391626':'#fffadd4a');
  }
  rect(g,0,0,1000,594,grad(g,0,0,986,594,'#ffd9ac05','#fce2a200','#794a1f09'));
  g.restore();grain(g,2000,1188,17,5577);
}
export function cancelPostage(canvas,n,date){
  const g=canvas.getContext('2d',{willReadFrequently:true}),c='#9c3625',r=rng(76);
  g.clearRect(0,0,2000,1188);g.save();g.scale(2,2);
  g.translate(769,143);g.rotate(-.178);
  for(let j=0;j<4;j++){
    const y=(j-1.5)*10;
    g.beginPath();g.moveTo(-137,y-9);g.bezierCurveTo(-113,y-23,-92,y+6,-65,y);
    g.strokeStyle=c;g.lineWidth=2.2;g.stroke();
  }
  for(const [radius,width] of [[65,3.6],[60,1.4],[54,1.2]])arc(g,0,0,radius,0,tau,c,width);
  type(g,names[n],0,-29,18,c,700,3);
  for(const d of [-1,1])ellipse(g,d*40,-23,2.6,2.6,c);
  for(const y of [-13,13])line(g,[-54,y,54,y],c,1.65);
  g.save();g.font='bold 15px "Courier New",monospace';g.fillStyle=c;g.textAlign='center';g.fillText(date,0,5.4,93);g.restore();
  swallow(g,0,37,1.7,.08,c);
  for(let j=0;j<2;j++)line(g,[-17,39+4*j,-8,37+4*j,2,40+4*j,9,37+4*j,17,38+4*j],c,1.3);
  g.globalCompositeOperation='destination-out';
  for(let j=0;j<2730;j++)rect(g,r(-144,69),r(-68,68),r(.2,3.2),r(.2,1.32),j%2?'#ff0000d1':'#ff000067');
  g.restore();
}
export function penOrLetter(canvas,n,sealed,narrow,draft){
  const g=canvas.getContext('2d'),[lo,mid,hi,,gold]=materials[n];
  g.clearRect(0,0,440,216);g.save();g.translate(220,108);
  if(draft&&!sealed){
    g.save();g.rotate(.09);g.drawImage(draft,-145,-90,274,163);g.restore();
  }else if(sealed||narrow){
    g.save();g.rotate(-.102);g.scale(.95,.87);
    rect(g,-171,-96,342,192,grad(g,-145,-96,147,96,'#e8d5b2','#fff3d6','#c1996a'));
    g.save();g.translate(-171,-96);edges(g,342,192,.86);g.restore();
    poly(g,[-156,80,-29,-8,28,-8,156,80],'#b592645a');
    line(g,[-155,79,-28,-5,28,-5,159,78],'#765330b2',2);
    poly(g,[-156,-77,156,-77,32,19,0,33,-27,20],vertical(g,-79,36,'#e6cea7','#f7e9c9'),'#996a37',1.6);
    if(sealed){
      ellipse(g,1,18,38,37,'#64251d');ellipse(g,0,14,37,36,vertical(g,-20,55,'#ed8260','#872924','#b44827'));
      mark(g,0,14,2.14,'#ffda97');
    }
    g.restore();
  }
  if(!sealed){
    g.translate(0,narrow||draft?33:0);g.rotate(-.18);
    rect(g,-171,-14,329,32,'#211b19');
    rect(g,-166,-16,328,30,vertical(g,-15,16,'#a2b2af','#445461','#1f3a49','#142234'));
    rect(g,-166,-10,328,3,'#b3bfa8b8');
    rect(g,-191,-14,38,29,vertical(g,-14,14,'#f8c3a2','#bc5845','#8c4335'));
    rect(g,-163,-17,41,33,metal(g,-162,-17,12,33,n));
    for(let j=0;j<4;j++)rect(g,-160+j*11,-16,2,30,'#5d3f22aa');
    poly(g,[158,-16,201,1,158,15],'#d5ad75');
    poly(g,[158,-5,198,1,158,14],'#957149');
    poly(g,[187,-4,208,1,187,6],'#242123');
    mark(g,-79,-1,.74,'#eac285');
    line(g,[-43,0,53,0],gold,1.9);
  }
  g.globalCompositeOperation='source-atop';
  rect(g,-221,-110,442,221,ink(lo,0,[.37,.18,.07,.21,.14,.15,.35,.02,.3][n]));
  g.restore();
}

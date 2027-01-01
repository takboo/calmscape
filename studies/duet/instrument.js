import {following,title,inBand} from './dial.js';
import {impression} from '../letters/postcards.js';
import {ink,clamp,min,max,lerp,surface,grain,line,quad,plate,rect,ellipse,haze,rng,poly,grad,vertical,glint,pin,mix,sin,cos,PI,tau} from '../letters/atelier.js';
import {finishes as cases} from '../letters/radio.js';
import {scumble} from '../letters/oil.js';
import {dry} from '../letters/watercolour.js';
import {touches} from '../letters/points.js';
import {batten} from '../letters/joinery.js';
import {gilt} from '../letters/maple.js';
import {binding} from '../letters/stream.js';
import {gouge} from '../letters/alley.js';
import {inkStation} from '../letters/woodcut.js';
import {mark,swallow} from '../letters/paint.js';
import {songs,records,names} from '../letters/tide.js';

// Material in the light of each room. The mould, three stitches and chipped
// corner are on the same receiver. The local brush still decides its finish.
export const materials=[
 ['#151d2a','#74503e','#b3b9b4','#ffda88','#e5cd9c','#342521','#d7cbb2'],
 ['#193e42','#846039','#abddc6','#ffe794','#d6ae6d','#2b402f','#e2d3a9'],
 ['#482533','#bb4d29','#ffd56e','#ffed9a','#ffd382','#662d1c','#fff0bf'],
 ['#122e3c','#49554c','#9eab93','#ffe38d','#c0a16a','#362918','#e5dabb'],
 ['#261819','#895223','#f5c644','#fff3a4','#f7c150','#382019','#eed58d'],
 ['#233932','#72815d','#ced8b2','#f0d28b','#d5be88','#2f3928','#dfddb5'],
 ['#180e14','#72301c','#f59c56','#ffbf54','#ba803e','#361b12','#efc18b'],
 ['#745743','#d6bb87','#f7ead0','#ffdd85','#e2cb9c','#48311e','#f7ebd6'],
 ['#111427','#393c43','#adab9c','#ffdd8a','#ded2b2','#211e18','#e3d6b7']
];
const letters='"Songti SC","STSong","Noto Serif CJK SC","Source Han Serif SC","SimSun",serif';
export function type(g,value,x,y,size,c,weight=600,spacing=0){
  g.save();g.font=weight+' '+size+'px '+letters;
  g.textAlign='center';g.textBaseline='middle';g.fillStyle=c;
  const run=Array.from(value);
  if(spacing)run.forEach((ch,i)=>g.fillText(ch,x+(i-(run.length-1)/2)*(size+spacing),y));else g.fillText(value,x,y);
  g.restore();
}
export function bevel(g,x,y,w,h,r,stroke,width=1){
  g.beginPath();g.roundRect(x,y,w,h,r);g.lineWidth=width;g.strokeStyle=stroke;g.stroke();
}
export function panel(g,x,y,w,h,r){
  g.beginPath();g.roundRect(x,y,w,h,r);g.clip();
}
export function arc(g,x,y,r,a,b,c,w){
  g.beginPath();g.arc(x,y,r,a,b);g.lineWidth=w;g.strokeStyle=c;g.stroke();
}
function stud(g,x,y,r){
  pin(g,x,y,r);
  line(g,[x-r*.65,y+r*.41,x+r*.65,y-r*.41],'#281a1b',r*.28);
  line(g,[x-r*.66,y+r*.61,x+r*.59,y-r*.22],'#f4cd8b99',r*.11);
}
export function metal(g,x,y,w,h,n){
  const [lo,,hi,,mid]=materials[n];
  return grad(g,x,y,x+w,y+h,mix(lo,'#33222a',.2),[.115,mid],[.27,'#ffebbc'],[.43,mid],[.67,mix(lo,mid,.35)],[.83,hi],mix(lo,'#331c14',.42));
}
function texture(g,n,step=4){
  const {width:w,height:h}=g.canvas;
  g.save();g.resetTransform();
  if(n===0||n===6)scumble(g,1221,step,.75);
  if(n===1)dry(g,5113,.64);
  if(n===2)touches(g,step*1.34,5128,{strength:.64});
  if(n===3)inkStation(g,[]);
  if(n===8)gouge(g);
  grain(g,w,h,n===8?19:15,9515);
  g.restore();
}
function leather(g,n,r){
  const [lo,,hi,,gold]=materials[n];
  function strap(offset,col,w){
    g.beginPath();g.moveTo(140,94);g.bezierCurveTo(140,51,146,23+offset,191,23+offset);
    g.bezierCurveTo(316,21+offset,403,27+offset,523,23+offset);
    g.bezierCurveTo(571,22+offset,575,60,575,93);
    g.strokeStyle=col;g.lineWidth=w;g.stroke();
  }
  strap(5,'#100c0d',30);
  strap(1,vertical(g,5,75,'#673a22','#985e31','#36201a','#201820'),26);
  strap(-8,mix(gold,'#f3a24f',.31),2.8);
  strap(8,'#180e18',2);
  strap(3,'#ce85566a',3.8);
  for(let i=0;i<400;i++){
    const x=r(184,516),y=r(14,33)+sin(x*.015)*.82;
    line(g,[x,y,x+r(1,13),y+r(-.6,.6)],i%3?'#e4a66548':'#130e1c80',r(.44,1.4));
  }
  for(let j=0;j<3;j++){
    const x=249+j*10;
    line(g,[x-2,35,x+6,10],'#291820',8.6);
    line(g,[x-3,35,x+5,10],vertical(g,10,35,'#fff1ca',gold,'#826551'),4.95);
    line(g,[x-3,25,x+1,11],'#ffedca',1.44);
  }
  for(const u of [140,575]){
    plate(g,u-38,68,76,22,7,'#1c1318');
    plate(g,u-35,68,70,13,5,metal(g,u-32,66,70,10,n));
    plate(g,u-20,55,40,21,5,grad(g,u-22,52,u+23,65,lo,gold,'#3e251c',gold,lo));
    stud(g,u,64,5);
  }
  glint(g,207,13,3.5,hi,.5);
}
function weave(g,n,r){
  const [lo,,hi,,gold]=materials[n];
  const [dark,warm,fibre]=cases[n].mesh;
  plate(g,61,120,249,286,18,metal(g,67,118,243,263,n));
  plate(g,65,124,241,278,14,lo);
  g.save();panel(g,69,128,233,270,12);
  rect(g,67,126,237,277,grad(g,71,135,229,388,mix(dark,'#14141a',.6),dark,mix(dark,lo,.83)));
  for(let j=0;j<32;j++){
    const x=68+j*7.62;
    rect(g,x,120,3,288,grad(g,x,113,x+1,351,mix(hi,warm,.6),fibre,mix(lo,warm,.8)));
    rect(g,x,132,1,266,ink(hi,-2,.31));
  }
  for(let i=0;i<39;i++){
    const y=128+i*7.33;
    rect(g,66,y+1,243,2.4,ink('#1b1016',0,.66));
    rect(g,69,y,233,2.42,grad(g,71,0,286,0,fibre,warm,fibre));
    for(let j=-1;j<17;j++){
      const x=69+(i%2)*7.62+j*15.24;
      line(g,[x-1,y+3.6,x-1,y-1],ink(fibre,r(-21,11)),3.61);
      ellipse(g,x,y,1.8,1.96,ink(gold,r(-8,13),r(.27,.7)));
    }
  }
  rect(g,69,125,237,275,vertical(g,125,400,'#160f16a3','#160f1602','#160f1614','#160e174f'));
  g.restore();
  bevel(g,67,126,237,274,14,'#0f0f15a1',4);
  // The same postmark embossed in the woven grille.
  ellipse(g,182,219,42,42,'#140d138a');
  ellipse(g,185,215,38,38,metal(g,143,178,75,81,n));
  ellipse(g,185,215,34,34,vertical(g,177,255,mix(lo,warm,.29),lo));
  mark(g,185,215,2.07,mix(gold,hi,.27));
  glint(g,208,187,5.2,gold,.47);
}
function paintCabinet(n){
  const [lo,mid,hi,light,gold]=materials[n],r=rng(828);
  const g=surface(1440,920,true);g.scale(2,2);
  leather(g,n,r);
  for(const x of [75,552]){
    plate(g,x,409,90,38,7,'#211619');plate(g,x+2,434,86,6,2,mix(lo,gold,.25));
  }
  // The mould is the same size and orientation in every painting.
  plate(g,7,82,699,354,45,vertical(g,81,436,hi,mid,lo,'#130f18'));
  plate(g,12,76,700,351,44,grad(g,76,76,627,474,hi,[.22,mid],[.52,lo],[.78,mid],lo));
  bevel(g,16,79,692,343,40,grad(g,110,71,216,416,mix(hi,'#ffffff',.52),hi,mid,lo),4);
  g.save();panel(g,23,87,678,330,34);
  batten(g,20,83,682,337,lo,mid);
  rect(g,22,87,682,333,grad(g,40,79,645,455,ink(hi,5,.19),ink(lo,0,.04),ink('#140e1c',0,.34)));
  g.restore();
  bevel(g,23,87,678,330,34,ink(lo,-32,.8),2.4);
  bevel(g,33,96,658,312,26,metal(g,31,91,543,337,n),2.7);
  plate(g,45,107,635,300,22,vertical(g,102,400,'#140f17',lo,mid,'#120e1b'));
  g.save();panel(g,50,113,625,288,18);
  batten(g,46,108,638,297,n===7?'#b09771':mid,n===7?'#d5bf96':lo);
  rect(g,46,108,634,298,grad(g,55,100,694,196,ink(lo,0,.17),ink(hi,0,.1),ink(lo,0,.11)));
  g.restore();
  bevel(g,49,111,628,292,18,metal(g,54,121,459,367,n),2.45);
  if(n===4){gilt(g,72,91,578,1.62,717);gilt(g,72,405,578,1.48,622)}
  if(n===5){binding(g,72,91,578,1.62);binding(g,72,405,578,1.51)}
  weave(g,n,r);
  plate(g,327,121,345,133,12,vertical(g,124,254,lo,gold,lo));
  plate(g,330,123,339,127,11,metal(g,340,120,325,128,n));
  plate(g,336,129,327,115,7,ink(lo,-27));
  bevel(g,339,132,321,110,6,ink(gold,-4,.55),2);
  for(const x of [43,680])for(const y of [107,397])stud(g,x,y,5.3);
  for(let i=0;i<210;i++){
    const x=r(45,669),y=r.pick([80,89,413,421])+r(-2,2);
    line(g,[x,y,x+r(1,15),y+r(-.7,.7)],i%3?ink(hi,24,r(.15,.61)):ink(lo,-21,.76),r(.45,1.8));
  }
  line(g,[92,422,118,414,129,416,138,411,164,422],'#2c191a',7);
  line(g,[95,420,117,414,129,415,138,411,158,419],'#e2ae76',3.5);
  glint(g,631,79,8,light,.63);
  if(n===0||n===3||n===6){
    g.globalCompositeOperation='source-atop';
    haze(g,18,84,518,530,n===6?'#f16718':'#16365a',n===6?.22:.38,.59);
    haze(g,683,110,320,471,n===0?'#e5893c':'#ff9f2a',.14,.48);
  }
  texture(g,n,4.5);
  return g.canvas;
}
// An etching on the inside of the glass. These are local views. The lettering
// to its left belongs to the record and can travel to another room.
export function engraving(g,s,c){
  const n=s.scene;
  g.save();g.translate(492,143);
  const r=rng(714);
  if(n===0||n===1||n===2){
    for(let i=0;i<17;i++){
      const x=r(0,129),y=r(34,49);line(g,[x,y,x+r(4,38),y],c,r(.5,1.45));
    }
    ellipse(g,113,12,9,9,c);
    poly(g,[0,34,9,16,21,25,27,19,50,34],c);
    if(n===0){
      poly(g,[45,26,102,26,94,33,52,33],c);
      rect(g,53,20,41,5,c);rect(g,59,15,26,4,c);rect(g,69,10,5,6,c);rect(g,55,6,1.3,17,c);
      line(g,[56,8,66,16],c,1);swallow(g,32,8,.31,.11,c);
    }else if(n===1){
      poly(g,[57,35,60,12,67,12,73,35],c);rect(g,58,8,11,3,c);
      poly(g,[55,8,64,2,72,8],c);line(g,[67,11,111,20],c,1.33);
      poly(g,[41,35,70,30,87,35],c);
    }else{
      poly(g,[42,30,76,30,68,35,47,35],c);poly(g,[59,4,59,28,43,26],c);
      poly(g,[61,9,72,26,61,28],c);swallow(g,93,10,.44,.03,c);
    }
  }else if(n===3||n===6){
    ellipse(g,94,12,10,10,c);
    poly(g,[0,37,24,18,33,24,61,3,75,17,82,12,124,42,0,42],c);
    for(let x=106;x<150;x+=7){
      const h=r(11,35);poly(g,[x-6,42,x,44-h,x+6,42],c);
    }
    if(n===3){line(g,[8,47,78,46,142,39],c,1.8);line(g,[6,9,69,20,139,14],c,1);rect(g,69,8,2.4,33,c)}
    else{rect(g,15,14,11,20,c);poly(g,[10,21,20,11,31,21],c)}
  }else if(n===4){
    quad(g,0,39,73,1,139,39,c,6);
    quad(g,0,30,67,-4,139,30,c,1.5);
    for(let i=0;i<=9;i++){const x=i*14.4;rect(g,x,10+(x-68)**2*.0035,1.5,13,c)}
    for(let j=0;j<17;j++)ellipse(g,r(81,135),r(0,25),r(3,6),1.7,c,r(0,3));
  }else if(n===5){
    for(let i=1;i<4;i++){
      g.beginPath();g.ellipse(66,30,16*i,4*i,0,0,tau);g.strokeStyle=c;g.lineWidth=1.25;g.stroke();
    }
    g.translate(57,19);g.rotate(-.34);ellipse(g,0,0,15,6,c);poly(g,[10,0,27,-7,25,6],c);
  }else if(n===7&&s.furrows.length){
    // One gesture in the sand and in the glass. No bitmap or storage.
    g.save();g.beginPath();g.rect(-2,-2,155,52);g.clip();
    g.lineCap='round';g.lineJoin='round';
    for(const path of s.furrows){
      if(path.length===2){ellipse(g,path[0]*144,2+path[1]*44,2.25,2.1,c);continue}
      g.beginPath();g.moveTo(path[0]*144,2+path[1]*44);
      for(let j=2;j<path.length;j+=2)g.lineTo(path[j]*144,2+path[j+1]*44);
      g.lineWidth=4.4;g.strokeStyle='#fdefbc81';g.stroke();
      g.lineWidth=2.65;g.strokeStyle=c;g.stroke();
    }
    g.restore();
  }else if(n===7){
    for(let i=1;i<6;i++){
      g.beginPath();g.ellipse(62,27,13*i,3.9*i,0,0,tau);g.strokeStyle=c;g.lineWidth=1.2;g.stroke();
    }
    poly(g,[39,28,48,12,67,9,86,23,82,29,54,34],c);
  }else{
    g.save();g.beginPath();g.rect(0,-2,152,51);g.clip();
    line(g,[19,13,79,24,142,7],c,1.54);
    for(const x of [12,111,131]){
      const y=x%2?14:4;rect(g,x,y,17,46,c);poly(g,[x-5,y+4,x+6,y-3,x+20,y+2],c);
    }
    if(s.sawCoat){poly(g,[44,34,47,28,55,25,61,25,72,29,77,34],'#8a2f1f');rect(g,60,33,1.8,13,c)}
    else {rect(g,72,22,1,6,c);ellipse(g,72,29,4,4,c)}
    for(let j=0;j<22;j++){const x=r(0,141),y=r(2,40);line(g,[x,y,x-3,y+8],c,.8)}
    g.restore();
  }
  g.restore();
}
function dial(g,s,small){
  const n=s.scene,[lo,mid,hi,light,gold,dark]=materials[n],t=s.pin??n;
  const lit=s.playing;
  g.save();panel(g,342,135,315,104,5);
  const back=lit?vertical(g,135,239,mix(mid,light,.47),light,mix(gold,light,.61),mix(mid,gold,.34)):
    vertical(g,135,239,mix(lo,gold,.57),mix(hi,'#ecd29a',.62),mix(gold,mid,.81));
  rect(g,340,132,318,110,back);
  if(lit){haze(g,420,189,152,93,'#ffed9e',.7,.59);haze(g,588,213,150,70,'#ffaf3e',.7,.58)}
  engraving(g,s,ink(dark,0,.73));
  type(g,title(s)??songs[t],419,168,small?43:37,dark,650,small?6:9);
  for(let i=0;i<=64;i++){
    const a=i%8===0,b=i%4===0,x=360+i*4.375;
    rect(g,x-.9,197,a?2.2:1.25,a?14:b?9:5.2,dark);
  }
  rect(g,353,196,294,1.3,ink(dark,-4,.74));
  for(let i=0;i<9;i++)type(g,i+1,360+i*35,224,small?20:17,dark,650);
  // A brass index fixed to the local station. It only peeks out when
  // the tuning needle travels on its own.
  const needle=360+(s.dialAt??records[t])*35;
  const here=360+records[n]*35;
  if(s.pin!==null||s.dialAt!==undefined){
    poly(g,[here-9,241,here,229,here+9,241],'#4e3223');
    poly(g,[here-6,240,here,231,here+6,240],'#ffd97b');
  }
  rect(g,needle-1,193,4.6,47,'#91341e44');rect(g,needle-3,190,2.9,49,'#aa2c18');
  poly(g,[needle-8,187,needle+4,187,needle-2,197],'#a22b12');
  rect(g,342,135,315,104,vertical(g,135,239,'#32170bc9','#33141100','#33141100','#33141100','#39211a59'));
  poly(g,[343,135,465,135,401,239,342,239],'#fffbe01a');
  poly(g,[489,135,519,135,454,239,422,239],'#fffbe024');
  line(g,[347,137,647,137],'#fff8cfa3',2.5);
  g.restore();
  if(lit)haze(g,499,185,232,103,'#ffaf3e',.075,.7);
}
function drum(g,n,x,y,t,size,flutes){
  const [lo,mid,hi,,gold,dark]=materials[n];
  const label=n===7?'#452e19':n===2?'#fff2da':'#ffebc0';
  const from=-2.27,a=t*4.54+from;
  g.save();g.translate(x,y);g.scale(size,size);
  for(let i=0;i<=20;i++){
    const u=i/20*4.54+from,r=i%5?45:49;
    line(g,[40*sin(u),-40*cos(u),r*sin(u),-r*cos(u)],label,i%5?1.25:2.75);
  }
  arc(g,0,0,39,from-PI/2,2.27-PI/2,ink(label,0,.7),1.3);
  haze(g,-3,9,53,52,'#0b0610',.88,.69);
  ellipse(g,0,4,37,37,'#170e16');
  ellipse(g,0,0,36,36,metal(g,-26,-26,50,64,n));
  for(let i=0;i<flutes;i++){
    const d=tau*i/flutes+a;
    line(g,[31*cos(d),31*sin(d),36*cos(d),36*sin(d)],i%2?'#27151bc1':'#fff3b99a',92/flutes);
  }
  ellipse(g,0,0,31.8,31.8,ink(lo,-32));
  ellipse(g,0,0,30,30,vertical(g,-31,30,gold,mid,lo));
  ellipse(g,0,0,28,28,metal(g,-31,-21,70,60,n));
  if(g.createConicGradient&&n!==8){
    const sh=g.createConicGradient(.52,0,0);
    for(let j=0;j<=8;j++)sh.addColorStop(j/8,j%2?'#ffefbc89':'#35171277');
    ellipse(g,0,0,28,28,sh);
  }
  arc(g,0,0,28,PI,PI*1.69,'#fff6cf',1.27);
  line(g,[10*sin(a),-10*cos(a),31*sin(a),-31*cos(a)],'#170f14',5.1);
  line(g,[28*sin(a),-28*cos(a),34*sin(a),-34*cos(a)],'#fff0b8',4.4);
  if(size>1){
    arc(g,0,0,24,0,tau,'#36211894',1.3);
    arc(g,0,0,23,0,tau,'#fff4d5b3',.9);
  }
  // A ceramic inlay at the quiet end of the scale.
  ellipse(g,-40,33,3.1,3.1,'#201015');
  ellipse(g,-40,33,2.35,2.35,t<.005?'#ff9d59':label);
  g.restore();
}
function keycap(g,x,y,i,small){
  g.save();g.translate(x,y+24.3);
  g.lineJoin='round';g.lineCap='round';
  if(small)g.scale(1.1,1.1);
  for(const [dy,c] of [[1.45,'#fff7d4'],[0,'#35231b']]){
    g.save();g.translate(0,dy);
    if(!i){
      poly(g,[-20,-12.2,-.3,0,-20,12.2],c,c,1.8);
      for(const x of [5,15])plate(g,x,-12.2,5.9,24.4,1.2,c);
    }else{
      g.beginPath();g.moveTo(-10,-9);g.lineTo(6,-9);
      g.bezierCurveTo(21,-9,21,12,6,12);g.lineTo(-6,12);
      g.strokeStyle=c;g.lineWidth=4.9;g.stroke();
      poly(g,[-17,-9,-4,-17,-4,-1],c,c,1.5);
    }
    g.restore();
  }
  g.restore();
}
function keys(g,s,small){
  const n=s.scene,[lo,mid,hi,,gold,dark]=materials[n];
  plate(g,69,294,234,105,11,'#180f17');
  plate(g,71,296,230,99,10,metal(g,67,296,188,78,n));
  plate(g,76,301,220,89,8,vertical(g,303,390,mix(lo,'#0e0f1d',.34),ink(lo,-17)));
  for(const [i,x,on] of [[0,128,s.playing],[1,245,s.pin!==null]]){
    const pressed=i?s.returning||s.press===1:s.playing||s.press===0;
    const y=pressed?330:322;
    plate(g,x-47,320,94,62,7,'#0d0913');
    plate(g,x-44,y+2,88,379-y,5,vertical(g,y+45,381,'#976b42','#594029'));
    plate(g,x-44,y,88,49,6,vertical(g,y,y+49,pressed?gold:'#fff3ce',pressed?'#f9dfae':'#ead4a7',pressed?'#f9e0ac':'#c0a073'));
    bevel(g,x-43,y+1,86,47,4,'#fff5cb99',1.8);
    keycap(g,x,y,i,small);
    ellipse(g,x,313,5.4,5.4,'#100913');
    ellipse(g,x,313,3.75,3.75,on?(i?'#ffcd57':'#ffae43'):'#725143');
    if(on){haze(g,x,313,23,12,i?'#ffbd43':'#ff8c1f',.77,.3);glint(g,x+1,313,3,'#fffad6',.97)}
  }
}
function light(g,s){
  const n=s.scene;
  g.save();g.globalCompositeOperation='source-atop';
  if(n===0){
    haze(g,60,68,473,525,'#1e467a',s.lamp?.27:.42,.57);
    if(s.lamp)haze(g,740,146,370,330,'#ff9b3a',.21,.42);
    else rect(g,0,0,720,460,'#00143129');
  }
  if(n===6)haze(g,70,284,296,347,'#ff721a',.29,.4);
  if(n===7){
    g.filter='blur(7px)';
    quad(g,9,-10,220,226,114,500,'#553d243d',15);
    for(const [x,y,a] of [[77,121,.38],[87,143,-1.02],[131,175,-.94],[119,199,.29],[152,213,-1],[174,251,-.8]]){
      ellipse(g,x,y,34,9,'#4b361d49',a);
    }
    g.filter='none';
    haze(g,584,26,353,368,'#fff3ce',.14,.7);
  }
  if(n===8){
    for(let j=-210;j<720;j+=5.5)line(g,[j,462,j+207,0],j%2?'#fae3ac17':'#fff2c31a',1.2);
  }
  g.restore();
}
const casesAtHand=new Map();
function cabinet(n){
  if(!casesAtHand.has(n)){
    casesAtHand.set(n,paintCabinet(n));
    if(casesAtHand.size>3)casesAtHand.delete(casesAtHand.keys().next().value);
  }
  return casesAtHand.get(n);
}
let resting,viewKey;
export function carry(g,L,m){
  if(m.carrying)return;
  const [x,y,s]=L.radio;
  const key=[m.scene,m.music,m.sea,m.volume,m.pin,m.playing,m.live,m.lamp,m.scene===7?m.imprint:0,m.sawCoat].join('-');
  if(viewKey!==key){
    resting??=surface(540,345);
    resting.save();resting.clearRect(0,0,540,345);
    resting.scale(.75,.75);
    resting.imageSmoothingQuality='high';
    resting.drawImage(cabinet(m.scene),0,0,720,460);
    dials(resting,m,false);resting.restore();viewKey=key;
  }
  g.save();g.translate(x,y);g.scale(s,s);
  haze(g,-9,-2,174,22,'#100b17',.98,.78,-.027);
  g.drawImage(resting.canvas,-122,-152,244,156);
  if(m.scene===0)haze(g,-78,-61,196,129,'#031733',.33,.69);
  if(m.scene===7)haze(g,36,-90,151,121,'#fff0c8',.21,.67);
  if(m.playing){
    g.globalCompositeOperation='screen';
    haze(g,47,-90,81,46,'#ff8d26',.43,.49);
    haze(g,53,7,119,19,'#ef872b',.32,.48);
  }
  g.restore();
}
// The swallow is already stamped on the cloth. Its enamel glows when the
// house is playing. The same piece of brass stays on the desk at both sizes.
function band(g,s){
  if(!inBand(s.scene))return;
  const [lo,,hi,light,gold]=materials[s.scene],on=following(s);
  g.save();g.translate(185,215);
  arc(g,0,0,41.6,-.75,2.49,'#200e0c94',2.1);
  arc(g,0,0,41.5,2.56,5.33,ink(hi,0,.81),1.8);
  if(on){
    ellipse(g,0,0,32.2,32.2,vertical(g,-31,30,mix(lo,gold,.39),lo,mix(lo,gold,.22)));
    const lit=s.playing;
    if(lit)haze(g,0,1,50,46,'#ffb04d',.24,.8);
    mark(g,0,0,2.05,lit?'#ffedb4':gold);
    arc(g,0,0,34.8,-2.34,-.8,lit?'#fff6cd':light,2.27);
    for(const [i,x] of [-10,0,10].entries()){
      const y=38.4-Math.abs(x)*.15;
      ellipse(g,x,y,3.1,3.1,'#160f0f');
      ellipse(g,x,y,2.03,2.03,lit?'#ffc05c':gold);
      if(lit)glint(g,x,y,i===1?3:2.1,'#ffcf7d',.96);
    }
  }else{
    ellipse(g,0,0,35,35,'#16120f46');
    for(const x of [-10,0,10])ellipse(g,x,38.4-Math.abs(x)*.15,2.71,2.71,'#2817169d');
  }
  g.restore();
}
function dials(g,s,small){
  band(g,s);
  const n=s.scene;
  dial(g,s,small);keys(g,s,small);
  drum(g,n,388,334,s.music,.96,68);
  drum(g,n,494,334,s.sea,.96,36);
  drum(g,n,608,334,s.volume,1.16,76);
  light(g,s);
}
export function instrument(el){
  const g=el.getContext('2d');
  let n=-1,base;
  return s=>{
    if(n!==s.scene){n=s.scene;base=cabinet(n)}
    g.save();g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,1440,920);g.drawImage(base,0,0);
    g.scale(2,2);
    const small=el.clientWidth<510;
    dials(g,s,small);
    g.restore();
  };
}
const views=new Map();
export function printCards(holder,n){
  const [lo,mid,hi,lit,gold,inkwell,stock]=materials[n];
  for(const card of holder.children){
    const i=+card.dataset.place;
    const r=rng(1901+37*i),g=card.querySelector('canvas').getContext('2d');
    card.style.setProperty('--tilt',[-2.4,1.5,-.9,1.1,-1.8,2.4,-1.3,.9,-1.9][i]+'deg');
    rect(g,0,0,456,348,grad(g,12,14,430,348,mix(stock,hi,.32),'#fff6de',stock));
    if(n===4){gilt(g,0,2,456,1.25,125);gilt(g,0,335,456,1.3,727)}
    if(n===5){binding(g,0,2,456,1.25);binding(g,0,335,456,1.3)}
    line(g,[3,344,3,4,451,4],'#fff9e0',2);
    line(g,[4,345,453,345,453,3],'#b8987e',3);
    rect(g,17,18,422,254,ink(lo,0,.66));
    if(!views.has(i))views.set(i,impression(i));
    g.drawImage(views.get(i),18,19,420,252);
    type(g,names[i],90,306,43,n===6?'#542f22':inkwell,600,9);
    // One fresh cancellation. Only the place in front of us gets ink.
    g.save();g.translate(394,298);g.rotate(-.12);
    const seal=i===n?'#ac3527':ink(inkwell,0,.31);
    if(i===n){
      for(let j=0;j<3;j++)quad(g,-91,-6+7*j,-53,-16+j*7,-25,-6+j*7,seal,1.84);
    }
    mark(g,0,0,2.08,seal);
    g.restore();
    for(let j=0;j<400;j++){
      const x=r(0,455),y=r(0,348);
      line(g,[x,y,x+r(1,4),y+.3],j%2?'#faf1c44d':'#23162429',r(.4,1.4));
    }
    rect(g,0,0,456,348,grad(g,0,0,456,348,ink(hi,0,.05),ink(mid,-8,.015),ink(lo,0,n===6?.21:.097)));
    grain(g,456,348,12,530+i);
  }
}

import {rng,sin,cos,tau,ink,grad,haze,ellipse,glint,line,rect,plate,pin,surface} from './atelier.js';
import {wash,broken} from './paint.js';
import {dry,pool,copper} from './watercolour.js';
import {planks,bronze,envelope,objects} from './table.js';
import {resetWood,batten} from './joinery.js';

function circle(g,x,y,r,c,width){
  g.beginPath();g.arc(x,y,r,0,tau);g.strokeStyle=c;g.lineWidth=width;g.stroke();
}
function rim(g,X,Y,R){
  const r=rng(48792);
  g.save();g.translate(X,Y);g.scale(R/400,R/400);
  const band=(rad,width,...colors)=>circle(g,0,0,rad,grad(g,-287,-286,234,432,...colors),width);
  circle(g,4,15,439,'#051828bf',82);
  circle(g,3,8,451,'#28171ccf',54);
  band(437,69,'#f5c386','#916043','#492e2d','#ac6843','#f9bc66');
  band(466,6,'#ffcf8b','#8d6743','#36242b','#996449');
  band(436,51,'#83523c','#c69257','#6a4131','#472a26','#bc7b42','#fcc97c');
  band(457,1.9,'#582f29','#543128','#ce8852','#835536');
  for(let i=0;i<1330;i++){
    const a=r(-tau,0),b=r(406,464),c=r.pick(['#fff1ae','#583837','#291e24','#d6934c']);
    g.beginPath();g.arc(0,0,b,a,a+r(.007,.084));g.strokeStyle=ink(c,0,r(.054,.37));g.lineWidth=r(.37,1.8);g.stroke();
  }
  copper(g);
  for(let i=0;i<28;i++){
    const t=(i+.5)*tau/28,x=438*cos(t),y=438*sin(t);
    ellipse(g,x+1,y+3,12,12,'#391d21ac');
    ellipse(g,x,y,11,11,grad(g,x-8,y-10,x+7,y+9,'#f7ca86','#965438','#36282a'));
    pin(g,x,y,7.9);
    line(g,[x-6*cos(t*5),y-5*sin(t*5),x+6*cos(t*5),y+5*sin(t*5)],'#46302a',2);
  }
  band(410,16,'#fbd594','#9f6138','#4e3830','#926340','#fece88');
  band(401,9,'#261d23','#251923','#3b3030','#7c5135');
  band(397,2,'#442f29','#786453','#f5c883','#ffefa4');
  // Heavy dogs holding the glass closed.
  for(const s of [-1,1]){
    g.save();g.scale(s,1);g.translate(449,0);
    ellipse(g,19,5,54,24,'#0b1621bd');plate(g,-30,-19,86,36,7,bronze(g,-21,-15,5,32));
    plate(g,-20,-13,67,21,8,bronze(g,-26,-10,3,21));
    ellipse(g,17,-1,23,24,'#3c3029');
    ellipse(g,17,-3,22,21,bronze(g,9,-17,20,28));
    ellipse(g,17,-3,15,15,'#493634');pin(g,17,-4,10);
    g.beginPath();g.moveTo(23,-1);g.quadraticCurveTo(42,-16,55,0);g.quadraticCurveTo(38,12,23,1);
    g.lineWidth=8;g.strokeStyle='#713c29';g.stroke();g.lineWidth=2;g.strokeStyle='#efb574';g.stroke();
    g.restore();
  }
  glint(g,-244,-322,8,'#ffda8c',.79);
  g.restore();
}

function rope(g,x,y,w,thickness,loops,turn){
  g.save();g.translate(x,y);g.rotate(turn);
  const r=rng(8595);
  haze(g,0,0,w*1.51,58,'#170f16',.92,.64);
  for(let j=0;j<loops;j++){
    const u=r(-8,8),v=-j*.66*thickness,a=w-j*3,b=w*.29-1.4*j;
    g.beginPath();g.ellipse(u+1,v+5,a,b,0,0,tau);
    g.lineWidth=thickness+2;g.strokeStyle='#2c2121';g.stroke();
    for(let i=0;i<126;i++){
      const theta=i*tau/126,dx=sin(theta),dy=cos(theta);
      const x=u+a*dy,y=v+b*dx;
      const shade=22*dy-21*dx+j*2;
      ellipse(g,x,y,thickness*.58,thickness*.68,ink('#996338',shade-25),theta*.94);
      ellipse(g,x-1,y-1,thickness*.52,thickness*.55,ink('#af7943',shade),theta);
      ellipse(g,x+.15,y-3,thickness*.19,thickness*.48,ink('#efbb70',shade,.64),theta-.64);
    }
  }
  g.restore();
}

export function cabin(L){
  const {W,H,rim:[x,y,d],k,q,shelf,seat}=L;
  const g=surface(W,H,true),r=rng(6124);
  resetWood();
  rect(g,0,0,W,H,grad(g,0,0,W*.86,H,'#0a2637','#23616a','#4d8980','#20606a','#103046'));
  wash(g,0,0,W,shelf,417,'#b8af7a',.24,.84);
  wash(g,0,0,W,shelf,258,'#061e39',.48,1.17);
  const pitch=114*k;
  for(let j=-12;j<=12;j++){
    const a=x+j*pitch;
    rect(g,a,0,3*k,shelf,'#051a267a');rect(g,a+3*k,0,2*k,shelf,'#efe9ac48');
    rect(g,a+6*k,0,pitch-7*k,shelf,grad(g,a,0,a+pitch,0,'#07162c33','#c7dcb400','#08203725'));
    for(let i=0;i<3;i++){
      const v=54+i*(shelf-106)*.5,u=a+13*k;
      pin(g,u,v,4.7*k);
      const drop=rng(541+j*17+i);
      for(let k=0;k<3;k++){
        const x=u+drop(-3,3),h=drop(8,87);
        line(g,[x,v+1,x+drop(-3,2),v+h*.34,x-1,v+h],ink(k?'#044253':'#ae5d37',0,.36),drop(1,4));
      }
    }
  }
  for(let i=0;i<3750;i++){
    const u=r(0,W),a=r(0,shelf);
    const c=r.pick(['#ead59e','#ded4ac','#123849','#062938']);
    ellipse(g,u,a,r(.24,1.65),r(1,48),ink(c,0,r(.04,.2)),r(-.034,.024));
    if(i%13===0)ellipse(g,u,a,r(2,7),r(2,6),ink('#eaac6f',0,r(.021,.19)),r(0,tau));
  }
  // One mismatched blue repair plate of the same proportions as on the hull.
  const a=x+d*1.11,b=y+d*.28,w=d*.98,h=d*.45;
  plate(g,a,b,w,h,9,'#092b39');
  plate(g,a,b-3,w-3,h-3,8,grad(g,a,b,a+w,b+h,'#337587','#286975','#163c4b'));
  for(let i=0;i<7;i++)for(const v of [b+9,b+h-17])pin(g,a+12+(w-24)*i/6,v,4.1*k);
  // A broad first wash bleeds down the panels. Leave the small repaired
  // square readable underneath the salt and the old screw heads.
  const bloom=rng(7371);
  for(let i=0;i<92;i++){
    const u=bloom(0,W),v=bloom(0,shelf);
    if(Math.hypot(u-x,v-y)<d)continue;
    const col=bloom.pick(['#013c55','#a0c1aa','#286967','#113149','#d3be78','#d29554']);
    pool(g,bloom,u,v,bloom(12,65),bloom(12,153),bloom(-.4,.51),col,bloom(.052,.227));
  }
  for(let i=0;i<68;i++){
    const u=a+bloom(6,w-8),v=b+bloom(6,h-8);
    pool(g,bloom,u,v,bloom(2,31),bloom(2,14),bloom(-.6,.26),
      bloom.pick(['#563b38','#9fbc96','#183657','#006c92']),bloom(.11,.32));
  }
  // Light on the enamel from the head of a wave.
  haze(g,x-d*.8,y-d*.5,W*.53,d*.48,'#ffe6a4',.46,.52,-.59);
  for(let i=0;i<81;i++){
    const a=r(.1,1.84),v=y-.5*d-a*7;
    haze(g,x-d*1.08-a*d*.48,v+r(-54,72)+.26*a*d,d*r(.09,.46),r(2,16),'#fff4bd',r(.03,.29),.43,-.58);
  }
  broken(g,0,0,W,shelf,511,16650,11,4,16,-.76);
  batten(g,-5,shelf-36,W+10,37,'#244451','#1a3035');
  rect(g,0,shelf-37,W,2,'#a99b71');
  rim(g,x,y,d);
  g.save();g.globalCompositeOperation='destination-out';ellipse(g,x,y,d*.993,d*.993,'#000');g.restore();
  planks(g,L,1);
  for(let j=0;j<92;j++){
    const u=r(0,W),v=r(shelf,H),c=r.pick(['#143c55','#5a4745','#f2c177','#153247','#b55b37']);
    pool(g,r,u,v,r(14,124),r(2,18),r(-.084,.01),c,r(.06,.27));
  }
  envelope(g,L,1);
  rope(g,W*(.966-.003*q),seat-4,d*.276,15*k,4,.062);
  objects(g,L,1);
  dry(g,991,1,L);
  return g.canvas;
}

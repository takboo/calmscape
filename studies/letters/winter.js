// A blue winter landscape and a room modelled in the light of the logs.
// The last layers are tarnished copper, woven wool and a little porcelain.
import {PI,tau,sin,cos,abs,min,max,clamp,sqrt,lerp,noise,fb,rng,surface,grain,ink,blend,mix,rect,poly,line,quad,plate,ellipse,grad,vertical,haze,glint} from './atelier.js';
import {batten,resetWood} from './joinery.js';
import {range} from './paint.js';
import {scumble} from './oil.js';
import {hearth} from './journey.js';
import {blaze} from './embers.js';
import {firelight} from './weather.js';

function fir(g,r,x,y,h,snow){
  const w=r(.096,.214)*h,c=snow?'#0c2131':'#253a4b';
  line(g,[x,y,x,y-h],c,h*.017);
  for(let j=0;j<23;j++){
    const f=1-j/22.8,v=y-h*(1-f*.96),u=x+r(-.008,.008)*h;
    for(const side of [-1,1]){
      const l=w*f**.78*side*r(.42,1.23),s=v+abs(l)*r(.11,.56),a=v-abs(l)*r(.26,.86);
      poly(g,[x,a,u+l,s,u,v],ink(c,r(-9,12)));
      for(let n=0;n<6;n++){
        const t=n/6;
        const dx=l*(t+.26),b=lerp(a,s,t);
        quad(g,u+l*t,b,u+dx*.96,b+.037*h,u+dx,b+.043*h,ink(c,r(-5,9)),h*.016);
      }
      if(snow&&r()>.16){
        const tint=ink('#90acc0',r(-31,22),.87);
        poly(g,[u,a,u+.35*l,lerp(a,s,.51),u+.8*l,lerp(a,s,.74),u+l,s,u+l*.44,v-abs(l)*.14,u,v],tint);
        for(let n=0;n<9;n++){
          const t=n/9;
          ellipse(g,u+l*t,lerp(a,s,t),h*r(.009,.035),h*r(.006,.023),tint,side*r(.09,1.02));
        }
        line(g,[u,a,u+.68*l,lerp(a,s,.73),u+l,s],'#e8f0ee93',h*.006);
      }
    }
  }
}
function cabin(g,r,x,y,s,lights){
  g.save();g.translate(x,y);g.scale(s,s);
  haze(g,0,8,174,37,'#324f62',.67,.75,.06);
  rect(g,-59,-55,134,56,'#2e3339');
  poly(g,[18,-101,77,-49,77,0,-26,0,-26,-49],'#492e26');
  for(let j=0;j<8;j++)line(g,[-59,-3-6*j,73,-3-6*j],'#211f25',2.16);
  for(const x of [-47,-12,26,43]){
    rect(g,x,-37,13,19,'#181d26');rect(g,x+2,-35,9,15,'#f2b357');
    rect(g,x+6,-36,1,18,'#452b23');rect(g,x+1,-29,10,1,'#683a1a');
    glint(g,x+6,-31,3,'#fff4ad',.81);haze(g,x+6,-29,32,33,'#ffae42',.56);
  }
  rect(g,-24,-105,12,39,'#473835');
  rect(g,-27,-108,19,6,'#d1dce0');
  poly(g,[-31,-94,22,-94,87,-48,76,-44,21,-87,-25,-39,-83,-47],'#141b25');
  poly(g,[-37,-101,23,-101,88,-51,85,-46,22,-91,-21,-43,-83,-50],'#bdcfdc');
  line(g,[-36,-101,22,-101,89,-50],'#e9eee7',4);
  for(let i=0;i<62;i++){
    ellipse(g,r(-86,81),r(-2,9),r(2,13),r(2,5),r.pick(['#abbfce','#a4bac8','#7793ad']));
  }
  haze(g,22,11,51,22,'#f08b29',.32,.65);g.restore();
}
function through(g,L,r){
  const {W,H,k,q}=L;
  const x=W*(.548-.465*q),w=W*(.382+.45*q),y=H*(.083-.038*q),h=H*(.525-.03*q);
  g.save();g.translate(x,y);g.beginPath();g.rect(0,0,w,h);g.clip();
  rect(g,0,0,w,h,vertical(g,0,h,'#142444','#4b6485','#91aab8','#e0e2dc','#839eb8'));
  const a=.603*w,b=h*.221,d=min(w,h)*.078;
  haze(g,a,b,d*3.91,d*3.81,'#c8d8d9',.51,.43);
  ellipse(g,a,b,d,d,'#e7efdf');
  for(let j=0;j<113;j++)ellipse(g,r(0,w),r(0,h*.44),r(1,36),r(.46,3.33),ink('#d5ebed',0,r(.009,.19)),r(-.21,.13));
  range(g,w,h*.646,[[0,.78],[.14,.54],[.238,.79],[.411,.55],[.543,.91],[.73,.528],[.89,.74],[1,.55]],h*.31,'#678399','#253d54',4712,.11);
  range(g,w,h*.81,[[0,.97],[.24,.76],[.45,.418],[.77,.67],[.837,.74],[1,.59]],h*.408,'#25405a','#1f3647',815,.083);
  for(let i=0;i<168;i++){
    const u=r(0,w),d=abs(u/w-.55);
    fir(g,r,u,h*(.68-.27*d)+r(0,83),h*r(.04,.196),false);
  }
  haze(g,w*.452,h*.582,w*.79,h*.157,'#8fb2c9',.67);
  for(let i=0;i<4;i++){
    const p=[];
    for(let j=-3;j<61;j++)p.push(w*j/56,h*(.648+.063*i+.052*sin(j*.061+i*1.64)));
    poly(g,[-37,h,...p,w+33,h],vertical(g,h*(.612+i*.069),h,'#cbdae1','#91acc0','#567797'));
  }
  cabin(g,r,w*.622,h*.701,min(.00105*w,.00146*h));
  for(const i of [.94,.077,.88,.198,.03,1.02]){
    const d=r(.43,.812);
    fir(g,r,i*w,h*r(.83,1.091),h*d,true);
  }
  for(let j=0;j<139;j++){
    const x=r(0,w),u=h*(.971-.035*noise(x*.041));
    ellipse(g,x,u,r(7,46),r(6,13),ink('#a6bfcf',r(-13,19)));
  }
  for(let j=0;j<321;j++){
    const x=r(0,w),u=r(0,h),near=min(x,w-x,u,h-u);
    if(near>r(0,46)*k)continue;
    line(g,[x-3,u+11,x,u,x+6,u+4,x+16,u-15],'#e7faf65b',r(.32,2.6)*k);
  }
  g.restore();
  for(const [u,v,a,d] of [[x-29*k,y-37*k,w+61*k,36*k],[x-9*k,y+h-7*k,w+19*k,29*k],[x-49*k,y+h+20*k,w+108*k,24*k]]){
    batten(g,u,v,a,d,'#110f12','#35251e');line(g,[u,v,u+a,v],'#855037',2*k);
  }
  for(const [u,v,length,d] of [[x-38*k,y-32*k,h+49*k,39*k],[x+w,y-34*k,h+52*k,41*k],[x+.391*w,y-4,h,13*k]]){
    batten(g,u,v,d,length,'#100e10','#291c18',false);
    rect(g,u+d-3*k,v,3*k,length,'#1c1313');rect(g,u,v,2*k,length,'#9c643c');
  }
  batten(g,x,y+.44*h,w,k*14,'#191819','#261f20');rect(g,x,y+.44*h,w,1.9*k,'#97aeba');
  haze(g,x+.611*w,y+h+27*k,.63*w,39*k,'#9bb5d5',.39,.61);
  return {x,y,w,h};
}
function stone(g,r,x,y,w,h){
  const p=[x+3,y+1,x+w-4,y+1,x+w-2,y+6,x+w-2,y+h-3,x+w-8,y+h-1,x+4,y+h-2,x+2,y+h-11,x+2,y+6];
  const col=r.pick(['#593222','#4f3021','#674331','#552c1e','#482718','#703324']);
  poly(g,p,vertical(g,y,y+h,ink(col,-7),ink(col,r(-7,2)),ink(col,-19)),'#110d0d',1.41);
  g.save();g.clip();
  for(let i=0;i<58;i++){
    const u=r(x,x+w),v=r(y,y+h);
    ellipse(g,u,v,r(.27,13),r(.25,3.1),ink(r.pick(['#1b0d0a','#854224','#ba6e44']),0,r(.12,.47)),r(-.64,.63));
  }
  line(g,[x+6,y+h-5,x+w-3,y+h-4],'#ffa3534b',1.31);
  g.restore();
}
function copper(g,x,y,s){
  const r=rng(932);
  g.save();g.translate(x,y);g.scale(s,s);
  const metal=grad(g,-81,-27,72,-41,'#21110e','#b65c1d','#ffd479','#9b410f','#552410','#3a1b0d','#d87721','#1e1614');
  haze(g,8,4,126,24,'#0a0809',.94,.74);
  g.beginPath();g.arc(-3,-86,62,-PI,0);g.lineWidth=8;g.strokeStyle='#120f0f';g.stroke();g.strokeStyle='#be7234';g.lineWidth=1.11;g.stroke();
  poly(g,[-51,-46,-87,-87,-115,-95,-92,-94,-75,-82,-42,-58],metal,'#22100b',2);
  g.beginPath();g.moveTo(-66,-18);g.bezierCurveTo(-93,-64,-57,-86,-36,-90);
  g.lineTo(38,-90);g.bezierCurveTo(66,-87,89,-48,65,-17);g.quadraticCurveTo(52,17,-46,-1);g.closePath();
  g.fillStyle=metal;g.fill();g.save();g.clip();
  for(let i=0;i<312;i++){
    const x=r(-77,82),y=r(-91,-6);
    line(g,[x,y,x+r(1,20),y+r(-1,.8)],ink(r.pick(['#ffdb80','#401807']),0,r(.07,.29)),r(.47,1.4));
  }
  rect(g,-80,-95,166,112,vertical(g,-84,7,'#1c0c0be0','#70330c00','#3012072b','#1c0c0bbd','#100808'));
  g.restore();
  ellipse(g,0,-87,44,10,metal);ellipse(g,-1,-92,29,8,metal);
  ellipse(g,1,-102,9,10,'#3e2216');glint(g,-4,-106,3);
  quad(g,-66,-75,-9,-88,67,-72,'#f7a73e86',2);quad(g,-68,-32,-10,-13,74,-43,'#e47a3070',1.55);
  g.restore();
}
function chimney(g,L,r){
  const [x,y,s]=hearth(L);
  g.save();g.translate(x,y);g.scale(s,s);
  rect(g,-303,-366,622,468,'#1c1311');
  for(let j=0;j<=10;j++){
    for(let i=0;i<7;i++){
      const a=-300+(i-(j%2)*.42)*93;
      if(a>=307)continue;
      stone(g,r,max(-303,a),-348+j*39,min(308,a+93)-max(-303,a),39);
    }
  }
  rect(g,-312,-323,627,411,vertical(g,-319,74,'#180f10d4','#150e1087','#210f0abe'));
  const p=[-209,33,-209,-175];
  for(let i=0;i<=76;i++){
    const a=PI+i*PI/76;
    p.push(209*cos(a),-173+99*sin(a));
  }
  p.push(209,35);
  poly(g,p,vertical(g,-281,39,'#08090a','#130d0d','#4e1809','#8c380e'));
  for(let j=0;j<23;j++){
    const part=(i,z)=>[(209+z)*cos(PI+i*PI/23),-174+(99+z)*sin(PI+i*PI/23)];
    poly(g,[...part(j,0),...part(j+1,0),...part(j+1,45),...part(j,45)],
      grad(g,...part(j,0),...part(j,45),'#844626',r.pick(['#513327','#47291c','#69381e']),'#251612'),'#140e0e',3);
    line(g,[...part(j,0),...part(j+1,0)],'#ffaf56a0',2);
  }
  for(const u of [-257,209]){
    for(let j=0;j<5;j++)stone(g,r,u,-174+j*42,48,42);
    rect(g,u>0?u:u+45,-176,3.9,215,'#ffc16c9b');
  }
  for(let j=0;j<4;j++){
    const u=-324-14*j;
    batten(g,u,-335-17*j,-2*u,22,'#150f10','#492516');rect(g,u,-315-17*j,-2*u,2,'#e18136');
  }
  for(let i=0;i<7;i++)stone(g,r,-344+i*98,46,99,45);
  poly(g,[-301,36,302,36,345,51,-347,51],vertical(g,36,52,'#4a1709','#96431a','#421906'));
  line(g,[-343,49.5,342,49.5],'#f5ad54',2);
  haze(g,0,54,298,96,'#fd6012',.34,.43);
  copper(g,257,38,.95);
  // The traveller's boots dry on the outer brick.
  for(const u of [-273,-232]){
    g.save();g.translate(u,37);g.scale(.79,.79);
    poly(g,[-31,-1,-36,-102,-22,-115,18,-111,16,-33,61,-12,71,2,69,10,-33,10],
      grad(g,-31,-61,37,-56,'#160f0f','#4b2714','#1d1413','#46230f'),'#120d0d',2);
    quad(g,18,-31,33,-18,59,-14,'#d97826',2);
    line(g,[67,2,36,5,-29,5],'#a85424',1.6);
    for(let j=0;j<7;j++)line(g,[-8,-89+j*8,12,-83+j*8],'#a3491c',1.79);
    g.restore();
  }
  g.restore();
}

function wool(g,L){
  const {W,H,shelf,k,q}=L,r=rng(6742);
  const x=W*(.859+.044*q),y=shelf-39*k;
  g.save();g.translate(x,y);g.rotate(-.13);
  const a=210*k,b=-119*k;
  poly(g,[-79,24,-81,-166,26,-200,188,-193,214,27],'#291510');
  g.beginPath();g.moveTo(-121,55);g.bezierCurveTo(-132,-48,-82,-101,-64,-135);
  g.quadraticCurveTo(87,-176,a,-124);g.lineTo(a,64);g.closePath();
  g.fillStyle='#73241b';g.fill();g.clip();
  for(let i=-193;i<74;i+=24){
    for(let j=-140;j<256;j+=23){
      const x=j+i*.24+3*sin(i*.057),y=i+8*sin(j*.069)+8*cos(.031*j);
      poly(g,[x,y,x+5,y-10,x+11,y-12,x+18,y-1,x+14,y+7,x+9,y+9],
        r.pick(['#d49547','#e4a552','#a66936','#cb8341']));
      ellipse(g,x+9,y-.47,4,6,'#79291c');
    }
  }
  for(let i=-141;i<214;i+=2)line(g,[i,-161,i+31,47],ink('#ffd075',0,r(.05,.32)),.86);
  rect(g,-158,-190,412,253,grad(g,-104,0,179,0,'#131018d1','#160b0941','#280d0ebd','#1e101071','#120e11f9','#2c100e68','#0e0b0bf9'));
  g.restore();
}
export function winter(L){
  const {W,H,k,q,shelf}=L,[x,y,s]=hearth(L),r=rng(6647);
  const g=surface(W,shelf+1,true),flame=blaze(L);
  resetWood();
  rect(g,0,0,W,shelf+2,'#110e11');
  for(let i=-37;i<W;i+=88)batten(g,i,-8,88,shelf+13,'#09090a','#311d19',false);
  rect(g,0,0,W,shelf+1,vertical(g,0,shelf,'#0e0a0bed','#07060a44','#160b0bbe'));
  for(let j=0;j<5;j++){
    const a=W*.457,b=shelf-(6-j)*H*.024;
    batten(g,-13,b,W+20,H*.024,'#190e0e','#3a1f15');
    line(g,[0,b,W,b],'#160d0a',2);
    for(let i=0;i<7;i++)line(g,[a+(i-3)*235,b,a+(i-3)*241,b+44],'#0b0807',2);
  }
  const w=through(g,L,r);
  chimney(g,L,r);wool(g,L);
  // A narrow slice of light across the floor finds a few scratches.
  for(let i=0;i<510;i++){
    const u=x+r.tri()*179*s,b=r(y+98*s,shelf+2);
    rect(g,u,b,r(2,77),r(.3,2.2),ink('#f67d28',0,r(.03,.29)));
  }
  rect(g,0,0,W,shelf+2,grad(g,0,0,W,0,'#060609a1','#0e080809','#0b080831','#120a1021','#0b0a0d61'));
  scumble(g,7512,3.05,.41);grain(g,W,g.canvas.height,9,62836);
  const flakes=Array.from({length:551},()=>[r(),r(),r(.46,1.64),r(.49,2.51),r(.31,1)]);
  return {draw(c,m){
    const t=m.t,f=firelight(t,m.heat);
    c.drawImage(g.canvas,0,0);
    c.save();c.beginPath();c.rect(w.x,w.y,w.w,w.h);c.clip();
    for(const [u,v,d,z,a] of flakes){
      const b=(v+t*.091*d)%1;
      const p=(u+3-.041*t*d+.023*sin(t*1.26+11*v)+.027*sin(b*6.41))%1;
      const U=(p+1)%1;
      if(abs(U-.398)<9*k/w.w||abs(b-.447)<9*k/w.h||
        w.y+w.h*b>y-s*391&&w.x+w.w*U<x+365*s||
        w.y+w.h*b>shelf-240*k&&w.x+w.w*U>W*(.859+.044*q)-112*k)continue;
      ellipse(c,w.x+w.w*U,w.y+w.h*b,k*z,k*(z+1.44*d),ink('#f2faf9',0,a),.31+.42*cos(1.12*t+p*17));
    }
    c.restore();
    // Eyes adjust to the darkness. Only the room receives the moving light.
    c.save();c.beginPath();c.rect(0,0,W,shelf+2);c.rect(w.x,w.y,w.w,w.h);c.clip('evenodd');
    rect(c,0,0,W,shelf+2,ink('#07060a',0,.54*clamp(1-f)));
    c.restore();
    haze(c,x,y-5,547*s,367*s,'#f76114',f*.176,.44);
    c.save();c.globalCompositeOperation='screen';
    haze(c,x+212*s,y-33*s,27*s,51*s,'#ff9633',f*.67,.36);
    haze(c,x-238*s,y-70*s,27*s,89*s,'#ff8626',f*.34,.56);
    c.restore();
    haze(c,x+205*s,y-74*s,91*s,153*s,'#ff8819',.26*f,.51);
    haze(c,x,y+131*s,431*s,91*s,'#ff8b20',.42*f,.56);
    flame(c,m);
  }};
}

// A white porcelain bowl catches a memory of the stream.
export function china(g,L){
  const {W,k,q,seat,shelf}=L;
  g.save();g.translate(.877*W,seat-11*k);g.scale(k,k);
  haze(g,12,1,112,28,'#120809',.96,.78);
  ellipse(g,1,-2,79,17,'#130b0a');ellipse(g,0,-6,83,18,'#995534');
  ellipse(g,0,-9,83,18,grad(g,-82,0,83,0,'#ffbe62','#cb6e33','#422322','#171417'));
  ellipse(g,0,-10,74,13,'#42261f');
  plate(g,-31,-29,62,19,5,'#3e2417');
  g.beginPath();g.moveTo(-61,-95);g.bezierCurveTo(-60,-5,51,26,60,-95);g.closePath();
  g.fillStyle=grad(g,-61,-41,62,-41,'#ffc26d','#ecac63','#be7640','#673525','#2b1f19','#1d1819','#4e4040');
  g.fill();g.save();g.clip();
  for(let i=0;i<3;i++)quad(g,-60,-93+i*5,0,-71+i*5,60,-93+i*5,'#161a1e',1.83);
  g.translate(-17,-54);g.rotate(.3);g.scale(.94,.81);
  ellipse(g,0,0,24,10,'#6a211c');
  poly(g,[20,0,37,-14,34,1,38,10],'#892b19');
  ellipse(g,-12,0,8,9,'#dc9b58');
  ellipse(g,-16,-2,2.51,2.5,'#392019');ellipse(g,-13,-1,1,1,'#fff092');
  g.restore();
  ellipse(g,0,-95,61,13,'#efa65a');ellipse(g,0,-95,58,11,'#381e14');
  ellipse(g,5,-94,42,6,'#7d3b16');glint(g,-49,-97,3);
  g.restore();
}
export function flicker(g,L,m){
  const v=firelight(m.t,m.heat),{W,H,shelf,k}=L;
  g.save();g.beginPath();g.rect(0,shelf-56*k,W,H-shelf+56*k);g.clip();
  rect(g,0,shelf-56*k,W,H-shelf+56*k,vertical(g,shelf-56*k,shelf+21*k,'#0e080800',ink('#0d090a',0,.51*(1-v))));
  g.globalCompositeOperation='screen';
  haze(g,W*.281,shelf+36*k,W*.55,172*k,'#ff6e19',.249*v,.43);
  haze(g,W*.831,shelf+82*k,109*k,78*k,'#ff9627',.41*v,.49);
  g.restore();
}

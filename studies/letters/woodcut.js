// Reuse 青岚’s landscape blocks and hand-cut lettering for the reverse of the ticket.
import {surface,abs,min,max,round,sin,cos,PI,clamp,lerp,smooth,rng,noise,fb,blend,ink,rect,ellipse,poly,line,quad,haze,vertical,grad} from './atelier.js';

import {batten} from './joinery.js';
import {disc} from './station/view.js';

const paper='#f2ebd7';
function pine(g,r,x,y,h,color,a=1){
  const lean=r(-.09,.09),w=r(.113,.217)*h,c=ink(color,r(-8,9),a);
  const u=x+h*lean;
  poly(g,[x-h*.014,y,u,y-h,x+h*.013,y],c);
  let t=.025;
  while(t<.89){
    const b=u-lean*h*t,z=y-h*(1-t);
    for(const d of [-1,1]){
      const l=w*d*(.19+.88*t)*r(.56,1.25),yy=z+h*r(.01,.14),p=[b,z-h*.034];
      for(let j=0;j<7;j++){
        const f=(j+.25)/7;
        p.push(b+l*f,lerp(z,yy,f)+h*r(-.043,.014));
      }
      p.push(b+l*1.16,yy-h*.029,b+l*.86,yy,b+l*.66,yy+h*r(.024,.059),b,yy);
      poly(g,p,c);
    }
    t+=r(.063,.155);
  }
}

// Long broken strokes of much lighter pigment make the bottom of each ridge
// run into paper. Shorter, drier marks fall along the exposed rock faces.
function ridge(g,L,r,Y,knots,shade,key,texture,trees){
  const {W,u,hy,k}=L,field=new Float32Array(W+1),p=[];
  const h=Y(1)-Y(0);
  let j=2;
  for(let x=0;x<=W;x++){
    const f=x/W;
    while(j<knots.length-2&&f>knots[j])j+=2;
    const t=clamp((f-knots[j-2])/(knots[j]-knots[j-2]));
    const a=lerp(knots[j-1],knots[j+1],.68*t+.32*smooth(t));
    const b=fb(f*29,key,6)*.027+fb(f*131,key+11,4)*.0054+r(-.001,.001);
    const y=field[x]=Y(a+b*texture);
    p.push(x,y);
  }
  const end=Y(.511);
  g.save();
  poly(g,p.concat([W,end,0,end]),vertical(g,Y(.161),Y(.512),ink(shade,0,1),ink(shade,0,.97),ink(blend(shade,paper,.71),0,.9)));
  g.clip();
  for(let i=0;i<720*u;i++){
    const x=r(0,W),y=field[round(x)]+r(-.009,.096)*h;
    const l=r(.024,.19)*h,d=clamp((x-W*.58)/(-.22*W),-1,1);
    const w=r(4,56)*u,t=r(-.4,.33)+d*.55;
    const c=blend(shade,r()<.62?paper:'#0b3440',r(.11,.7));
    const a=r(.06,.33);
    const pts=[x-w*.48,y];
    for(let j=1;j<9;j++){
      const f=j/8;
      pts.push(x+l*f*t+w*r(-.35,.31),y+l*f);
    }
    pts.push(x+w*.57,y+l*.061);
    poly(g,pts,grad(g,x,y,x+l*t,y+l,ink(c,0,a),ink(c,0,.01)));
  }
  for(let i=0;i<93;i++){
    const x=r(0,W),y=r(Y(.22),Y(.48));
    haze(g,x,y,r(.023,.18)*W,r(.008,.045)*h,paper,r(.035,.33),.56,r(-.21,.2));
  }
  if(trees){
    for(let i=0;i<430*u;i++){
      const x=r(0,W),y=field[round(x)];
      const a=r(),H=r(.006,.065)*h*trees;
      pine(g,r,x,y+H+r(0,.12)*h,H,blend(shade,'#143138',a*.45),r(.14,.72));
    }
  }
  g.restore();
  if(trees){
    for(let i=0;i<160*u;i++){
      const x=r(0,W),y=field[round(x)],H=r(.008,.038)*h*trees;
      pine(g,r,x,y+H*r(.17,.81),H,shade,r(.64,1));
    }
  }
}

function cloud(g,r,x,y,w,h,a){
  haze(g,x,y,w,h,paper,a,.64);
  for(let i=0;i<34;i++){
    const u=r(-.92,.92),v=r(-.67,.56);
    const k=(1-abs(u))*(1-abs(v));
    const b=w*r(.15,.83)*k;
    ellipse(g,x+w*u,y+h*v,b,h*r(.031,.22)*k,ink('#fff9e9',r(-11,1),a*r(.13,.75)),r(-.024,.024));
  }
}

export function scroll(g,L){
  const {W,H,u,k,q,hy}=L,r=rng(75461);
  const {x,y,span,r:radius}=disc(L);
  const Y=y=>hy+(y-.442)*span;
  rect(g,0,0,W,H,vertical(g,0,Y(.49),'#d9d5c3',paper,'#fff7df','#e1e2cf'));
  haze(g,x,y,radius*3,radius*3,'#f5a478',.17);
  const ps=[];
  for(let j=0;j<387;j++){
    const a=2*PI*j/387,k=radius+r(-.67,.72)*u;
    ps.push(x+k*cos(a),y+k*sin(a));
  }
  poly(g,ps,vertical(g,y-radius,y+radius,'#b9362a','#de4b30','#ee7746'));
  g.save();g.clip();
  for(let i=0;i<850;i++){
    const yy=y+radius*r(-1,1);
    const xx=x+radius*r(-1.4,1);
    line(g,[xx,yy,xx+radius*r(.07,.75),yy+r(-1,1)],r.pick(['#90292015','#ffde9e2e','#ffe69716']),r(.16,1.32));
  }
  g.restore();
  cloud(g,r,x+radius*.74,y+radius*.67,radius*2.8,radius*.17,.81);
  cloud(g,r,x-radius*.73,y+radius*.84,radius*1.68,radius*.105,.68);
  ridge(g,L,r,Y,[0,.18,.28,.05,.37,.227,.442,.18,.54,.26,.6,.198,.65,.213,.716,.127,.76,.169,.82,.088,.9,.2,1,.09],'#9faeaa',71,1,0);
  cloud(g,r,W*.676,Y(.236),W*.37,.051*span,.92);
  ridge(g,L,r,Y,[0,.12,.27,.1,.36,.223,.4,.247,.46,.29,.52,.327,.624,.249,.655,.263,.702,.208,.762,.146,.81,.205,.98,.08,1,.12],'#77918e',13,1.18,.57);
  cloud(g,r,W*.51,Y(.308),W*.38,.046*span,.94);
  cloud(g,r,W*.713,Y(.304),W*.22,.047*span,.85);
  ridge(g,L,r,Y,[0,.26,.291,.161,.393,.252,.455,.356,.535,.388,.569,.362,.678,.299,.73,.314,.815,.197,.876,.255,.95,.206,1,.232],'#386469',39,1.1,1);
  cloud(g,r,W*.548,Y(.376),W*.355,.066*span,.96);
  cloud(g,r,W*.787,Y(.351),W*.236,.047*span,.63);
  ridge(g,L,r,Y,[0,.18,.27,.217,.36,.339,.405,.345,.484,.441,.58,.411,.66,.368,.769,.357,.86,.308,1,.252],'#133e49',83,.64,1.56);
  rect(g,0,Y(.435),W,H-Y(.435),vertical(g,Y(.435),Y(.52),'#30494b00','#294648'));
  for(let i=0;i<320;i++){
    const X=r(.17,1)*W,b=clamp(abs(X/W-.534)*4.7);
    const Y0=r(.45,.533);
    const h=(r(.03,.152)*b+.025)*span;
    pine(g,r,X,Y(Y0),h,r.pick(['#10303c','#20464a','#2d5453','#0b313d']),r(.37,.96));
  }
  cloud(g,r,.514*W,Y(.416),W*.219,.047*span,.98);
  haze(g,W*.524,Y(.415),W*.169,span*.106,paper,.76,.74);
}

// Three swifts catch a thermal, then wander out over the ridge. The first
// appearance is already underway when the picture opens.
export function swifts(g,L,t){
  const {W,H,u,hy,q}=L;
  const span=min(H,W*(.689+.56*q)),phase=(t+3.7)%113-3.7;
  if(phase>17.2)return;
  for(const [X,F,s,a] of [[.493,.18,.9,-.31],[.513,.168,.57,-.1],[.502,.197,.64,.19]]){
    const z=1+phase*.083;
    const x=X+.0187*phase/z+.004*sin(1.27*phase+8*a);
    const y=F-.0112*phase/z+.012*sin(phase*.87+5*a);
    const arm=sin(21.72*phase+13*a)*smooth(.33+.9*cos(1.31*phase-12*s));
    const lift=-5.3+10.4*arm;
    const size=s*u/z;
    g.save();
    g.globalAlpha=smooth((phase+3.7)/2)*smooth((17.2-phase)/4.6)*min(1,1.35/z);
    g.translate(x*W,hy+(y-.442)*span);g.rotate(a+.19*sin(.84*phase+5*s));g.scale(size,size);
    g.beginPath();g.moveTo(-14,lift);g.quadraticCurveTo(-6,lift,-1,-.5);
    g.quadraticCurveTo(8,lift*.92,13,lift*.72);g.quadraticCurveTo(6,lift*.63,0,2);g.lineTo(-4,5);g.lineTo(-2,1);
    g.quadraticCurveTo(-7,lift*.61,-14,lift);g.fillStyle='#27383b';g.fill();g.restore();
  }
}

// A small set of brush strokes keeps the two characters legible offline.
// Each sample has its own nib width, in the same local coordinates as the wood.
function brush(g,r,strokes){
  for(const stroke of strokes){
    const left=[],right=[];
    for(let k=0;k<stroke.length;k+=3){
      const before=max(0,k-3),after=min(stroke.length-3,k+3);
      const dir=Math.atan2(stroke[after+1]-stroke[before+1],stroke[after]-stroke[before]);
      const x=stroke[k],y=stroke[k+1],a=stroke[k+2]*.51;
      left.push(x-a*sin(dir),y+a*cos(dir));right.unshift(x+a*sin(dir),y-a*cos(dir));
    }
    poly(g,left.concat(right),r.pick(['#272222','#231e1f','#2e2320']));
    line(g,left,'#38211bb5',.57);line(g,right,'#3f252176',.62);
  }
}
function inscription(g,r){
  g.save();g.translate(-39,78);g.scale(.8,.82);
  brush(g,r,[
    [14,20,1,21,21,4.4,48,17,4.3,75,12.8,4.1,83,15,6.2,80,16.6,.43],
    [18,33,.5,24,34,4.4,66,27,3.9,74,29.5,5.2],
    [4,46,1,13,47,5.6,46,42,3.4,83,37,5.9,92,40,.8],
    [41,2,.4,48,6,8,47,15,6.8,45,40,5.8],
    [23,51,.5,28,56,7.4,28,76,6.6,26,93,5,25,97,.7],
    [28,54,3.8,58,50,4.3,67,49,6.1,70,53,7,69,68,7.4,68,86,7.8,65,94,5.5,54,86,.5],
    [30,65,1.1,41,64.6,3.4,57,61,3.7,62,61,.5],
    [30,77,1.2,39,76,3.5,57,73,3.5,61,74,1.1]
  ]);
  g.translate(0,115);g.scale(1,.98);
  brush(g,r,[
    [44,2,.7,49,6,7.6,47,26,5.3],
    [17,14,1,21,17,6,20,30,5.7,24,31,3.9,74,25,4.2],
    [73,10,.5,79,13,7.4,75,20,6,73,27,5,71,30,.7],
    [21,39,.8,26,43,7.4,24,61,6.4,21,75,5,15,88,3,6,96,.35],
    [25,42,3.3,55,38,4.1,71,36,5,75,39,8,73,59,7,75,77,6.8,79,86,7.8,87,91,6.6,90,75,.48],
    [32,57,.6,40,59,4,54,70,5.4,63,80,6.8,62,84,1],
    [56,46,.72,61,51,7.2,55,62,5.8,44,75,4.5,34,83,2.18,26,86,.35]
  ]);
  g.restore();
}
export function plank(){
  const g=surface(268,566),r=rng(61731);
  g.scale(2,2);g.translate(67,-42);
  const p=[-55,56,-49,49,43,47,54,53,55,112,54,205,56,292,50,304,-47,306,-55,299,-54,174];
  poly(g,p,'#331d13');g.save();g.clip();
  batten(g,-57,46,114,261,'#aa6330','#f1bd77',false);
  rect(g,-60,46,119,262,grad(g,-60,56,59,238,'#ffe6a464','#edba6556','#b1632648'));
  g.save();g.translate(0,176);
  g.beginPath();g.roundRect(-48,-122,96,243,6);
  g.strokeStyle='#57351fcc';g.lineWidth=2.05;g.stroke();
  g.beginPath();g.roundRect(-44,-118,88,235,3.8);g.strokeStyle='#79502aae';g.lineWidth=.86;g.stroke();g.restore();
  inscription(g,r);
  g.save();g.translate(16,265);g.rotate(-.073);
  rect(g,-10,-10,21,21,'#a22c1d');
  g.strokeStyle='#e0a55b';g.lineWidth=.9;g.strokeRect(-8,-8,17,17);
  for(const xx of [-6,2])line(g,[xx,-5,xx+5,-5,xx+5,-2,xx,-2,xx,2,xx+5,2,xx+5,5.5,xx,5.5],'#e1a862',1.24);
  g.restore();
  for(let i=0;i<406;i++){
    const x=r(-56,56),y=r(44,306);
    line(g,[x,y,x+r(-.28,.28),y+r(.56,6.1)],i%2?'#ffdda741':'#3d172323',r(.11,.83));
  }
  for(let j=0;j<84;j++){
    const x=r()<.5?r(-56,-49):r(48,56);
    rect(g,x,r(48,305),r(.7,3.7),r(.4,8),'#5d311b82');
  }
  g.restore();
  line(g,[-54,111,-55,57,-48,50,44,48,53,55],'#ffdb92',2.2);
  line(g,[53,54,54,181,55,290,49,303,-45,305],'#ffbe689b',2.1);
  for(const x of [-29,29]){
    ellipse(g,x,64,4.9,5.3,'#502b1d');ellipse(g,x,64,3.7,4,'#201720');
    line(g,[x,61,x+1,69],'#bc8245',2.3);
  }
  return g.canvas;
}

const sumi=['#0d1b27','#172b37','#223f49','#365966','#5e8185','#8ea9a4','#bdc8b4','#ded8bb','#f6ebce','#fff5df'];
const pineInk=['#0c2431','#0c3441','#134651','#226367','#46827c','#6c9480','#a2b08b','#cec39a','#ecdfba','#fbebca'];
const timber=['#0c1d2a','#142835','#1d3541','#344951','#6f6358','#9e7754','#c19967','#ddbc82','#edd6a9','#fff1c7'];
const petal=['#142737','#223750','#334f69','#416682','#597f9a','#7e9cae','#a5b8be','#c7cccd','#eadfd4','#ffefd5'];
function lut(stops){
  return Array.from({length:256},(_,i)=>{
    const v=clamp((i-10)/224)*8.999,k=Math.floor(v),s=v-k;
    return blend(stops[k],stops[k+1],.25*s+.75*smooth(s));
  });
}
const tables=[sumi,pineInk,timber,petal].map(lut);

// Pigment accumulates at the dark edge of a brush mark. Only the station
// layer is separated into inks; the distant mountains have their own washes.
function print(g,seed){
  const r=rng(seed),{width:w,height:h}=g.canvas;
  const im=g.getImageData(0,0,w,h),d=im.data,src=d.slice();
  const lum=i=>.226*src[i]+.669*src[i+1]+.105*src[i+2];
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
    const i=(x+y*w)*4;
    if(!src[i+3])continue;
    const a=src[i],b=src[i+1],c=src[i+2],v=lum(i);
    const green=b>a-3&&b>c+4||b>1.14*a;
    const warm=a>b*1.17&&a-c>18;
    const table=c>b+8&&c>a+8?3:green?1:warm?2:0;
    const e=lum(i-4)+lum(i+4)+lum(i-w*4)+lum(i+w*4)-4*v;
    const detail=r(-2.3,2.3)-clamp(e*.24,-6,37);
    const tone=tables[table][clamp(round(v*1.15-5+detail),0,255)];
    const glaze=warm?clamp((v-107)/80)*.91:0;
    for(let k=0;k<3;k++)d[i+k]=lerp(tone[k],src[i+k],glaze);
  }
  g.putImageData(im,0,0);
}
export function inkStation(g,clumps){
  print(g,291);
  for(const {leaves,heads} of clumps){
    print(leaves.getContext('2d'),367);
    for(const h of heads)print(h.petals.getContext('2d'),692);
  }
}
export function fiber(g,L){
  const {W,H,u}=L,r=rng(3885);
  const im=g.getImageData(0,0,W,H),d=im.data;
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    const i=(x+y*W)*4;
    const f=noise(.19*x,.14*y)*4.6+noise(.051*x,.066*y)*3+noise(.017*x,.013*y)*3.5;
    const a=(r()+r()-1)*13+f;
    d[i]+=a;d[i+1]+=a;d[i+2]+=a;
  }
  g.putImageData(im,0,0);
  for(let j=0;j<9200*u;j++){
    const x=r(0,W),y=r(0,H),w=r(.6,12),a=r(-1.57,1.57);
    line(g,[x,y,x+w*cos(a),y+w*sin(a)],j%3?'#ffeace21':'#24252626',r(.22,.86));
  }
}

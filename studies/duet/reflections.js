// The arch in the silk belongs to the garden. For a few seconds a row of
// lit windows passes through its reflection. The real carriage is never here.
import {surface,ink,haze,ellipse,glint,rect,lerp,smooth,sin,cos,exp,PI,tau} from '../letters/atelier.js';
import {railcar} from '../letters/maple.js';
import {shoal} from '../letters/carp.js';
import {overWater} from '../letters/station/timetable.js';
import {guides,leafPose,dew,mouth,waterTimes} from './brook.js';

// A tap near a passing nose must never make the same wave push it first
// one way and then the other. Remember just where the wave began.
function positions(L,m,t){
  return shoal(L,m,t).map(p=>({u:p.x/L.W,v:p.y/L.H}));
}
const shortest=a=>Math.atan2(sin(a),cos(a));
// Unwrap the last second of turns on fixed ticks. The easing is the same
// on a slow screen and on a postcard exposed after half an hour away.
export function bearings(L,m){
  const hz=12,last=Math.floor(m.t*hz),sums=[],angle=[];
  let before=shoal(L,m,(last-13)/hz),total=0;
  for(let j=last-12;j<=last;j++){
    const t=j/hz,now=shoal(L,m,t);
    const weight=1-cos(tau*(m.t-t)*hz/13);
    for(const p of now){
      const i=p.i,b=before[i],q=p.guide;
      let a=Math.atan2(b.y-p.y,b.x-p.x);
      if(q)a+=shortest(q.angle-a)*smooth((q.weight-.32)/.55);
      if(angle[i]!=null)a=angle[i]+shortest(a-angle[i]);
      sums[i]=(sums[i]??0)+a*weight;angle[i]=a;
    }
    before=now;total+=weight;
  }
  const result=sums.map(v=>v/total);
  for(const p of guides(m,m.t)){
    // Let the mouth meet the bubble exactly, even while treading water.
    if(p.weight>.95)result[p.i]+=shortest(p.angle-result[p.i])*smooth((p.weight-.95)*20);
  }
  return result;
}

let reflected;
function carriage(){
  if(!reflected){
    const g=surface(640,196);
    g.translate(320,15);g.scale(2,-2);
    railcar(g);reflected=g.canvas;
  }
  return reflected;
}
const track=u=>.187-.092*((u-.49)*2)**2;
function arch(g,{W,H,k},t){
  // Light through the slats, broken into threads above the ochre arch.
  for(let i=0;i<218;i++){
    const a=sin(t*.97+3.61*i),u=i/218+.006*a;
    const x=W*u,y=H*track(u)+k*(4.2*cos(i*76.4)+1.7*a);
    const v=(.68+.32*a)*smooth((u-.06)*5)*smooth((.94-u)*5);
    rect(g,x,y-4*k,k*(18+12*cos(i*.67)),k*2.4,ink('#67472e',0,.151*v));
    rect(g,x-3*k,y-10*k,21*k,k*1.76,ink('#fff1b3',0,.29*v));
    if(i%4===0)rect(g,x+3*k,y-21*k,3*k,(11+8*a)*k,ink('#836132',0,.132*v));
  }
}
function reflection(g,L,m){
  if(m.still||m.brook==null)return;
  const {W,H,k,q}=L,t=m.t;
  const hour=(t-m.brook)*.017+m.seed%7;
  const cloud=sin(.46*hour+.88)*.37+.48;
  haze(g,W*(.48+.31*sin(hour)),H*(.42-.15*cos(hour)),.47*W,.21*H,'#fff1b8',.21*cloud,.69,-.27);
  haze(g,W*(.43+.38*cos(.81*hour)),H*.37,.54*W,.25*H,'#155754',.099*(1-cloud),.71,-.32);
  arch(g,L,t);
  const train=overWater(m,t);
  if(!train||train.u<0||train.u>1)return;
  const s=k*(.79-.241*q),u=train.u,x=lerp(-159*s,W+159*s,u);
  const arc=(x/W-.49)*2,y=H*track(x/W);
  const opacity=smooth((u-.043)*4.1)*smooth((.966-u)*4.12);
  const wakes=m.ripples.filter(p=>t>=p.t&&t-p.t<2.6&&Math.abs(W*p.u-x)<398*k&&Math.abs(H*p.v-y)<239*k);
  const count=wakes.length?12:1,dx=320/count;
  g.save();g.translate(x,y);g.rotate(Math.atan(-.368*arc*H/W));g.scale(s,s*.88);
  const pane=carriage();
  for(let j=0;j<49;j++){
    const v=2*j-7.5;
    const shift=sin(2.61*t+.61*j)*(3+.091*j)+cos(t*1.6+j*.4)*3.2;
    const z=sin(j*8.57+t*1.84),w=cos(2.34*t+j*.93);
    const mist=.53+.47*smooth((71-v)/19);
    g.globalAlpha=(.316+.144*z+.112*w)*mist*opacity;
    for(let i=0;i<count;i++){
      const xp=i*dx-160;
      let wave=0;
      for(const p of wakes){
        const d=Math.hypot((x+(xp+dx/2)*s-W*p.u)/k,(y+v*s*.88-H*p.v)/(k*.63));
        const r=t-p.t-d/202;
        wave+=sin(24*r)*exp(-Math.abs(r)*2.94-d/365)*smooth((r+.14)*6);
      }
      const bend=18*Math.tanh(wave);
      g.drawImage(pane,i*2*dx,j*4,2*dx,4,xp+shift+bend,v+1.26*z+.29*bend,dx+.61,2.36);
    }
  }
  g.globalAlpha=.86*opacity;
  for(let i=0;i<14;i++){
    const v=i*19.87-129+3*sin(t*3+i);
    glint(g,v,48+3.1*sin(t*3.42+i),6.8+3.6*sin(t*1.53+i),'#ffe099',.74);
    for(let j=0;j<4;j++){
      const b=sin(t*2.3+4.29*j+i*3.13);
      rect(g,v+9*b-9,64+j*8.3+3*b,16+9*b,1.7,ink(j%3?'#ffe4a5':'#3b6256',0,.19+.15*b));
    }
  }
  glint(g,143,25,9+2.81*sin(t*5.2),'#fffac9',.89);
  g.restore();
}

function ring(g,x,y,k,age,size,color='#fffad6'){
  const t=age/2.77;
  if(t<0||t>=1)return;
  const r=size*k*(.047+.953*(1-(1-t)**2)),a=(1-t)**1.72;
  for(let i=0;i<3;i++){
    const start=tau*i/3-.72+.225*t,end=start+2.04-.37*t;
    for(const [dy,col,alpha] of [[2.17,'#2b6354',.74],[0,color,1]]){
      g.beginPath();g.ellipse(x,y+dy*k,r,r*.606,-.052,start,end);
      g.lineWidth=(2.29-1.46*t)*k;g.strokeStyle=ink(col,0,alpha*a);g.stroke();
    }
  }
}
function bead(g,x,y,r,dy=1){
  if(r<.12)return;
  ellipse(g,x+.3*r,y+.68*r,1.24*r,.63*r,'#2b443068',-.29);
  ellipse(g,x,y,r,r*dy,'#386057bc');
  ellipse(g,x,y-.034*r,r*.89,r*dy*.91,'#f7ecb998');
  ellipse(g,x,y-r*.202,.89*r,.54*r,'#366c5fa4');
  ellipse(g,x+.25*r,y+.49*r,r*.53,r*.25,'#ffffcece',-.28);
  glint(g,x-.352*r,y-.46*r,.43*r,'#fffdeb',1);
}
function rolling(g,L,d,age){
  const {W,H,k,q}=L;
  const z=k*(1-.08*q),right=d.right;
  const x=W*(right?.883:.186),y=H*(right?.281:.516+.024*q);
  const run=smooth((age+4.3)/3.92),fall=smooth((age+.42)/.42);
  const dx=right?-32:85-25*q,dy=right?69:17;
  const scale=7.7*z*smooth((age+5.27)/2.65);
  const a=x+z*(dx*(.08+.92*run)+sin(2*PI*run)*3),b=y+z*(dy*run+37*fall*fall);
  if(age<0)bead(g,a,b,scale,.85+.41*fall);
  else{
    ring(g,a,b,k,age,117);
    ring(g,a,b,k,age-.165,89);
    if(age<.32)bead(g,a,b-31*z*sin(PI*age/.32),3.75*z,.93);
  }
}
function voices(m,fn){
  for(const a of [m.drifter,m.retreat,m.replying]){
    if(!a)continue;
    for(const [i,t] of waterTimes(a).entries()){
      if(a.left!=null&&t>a.left)continue;
      const age=m.t-t;
      if(age<-.34||age>3.3)continue;
      fn(a,t,age,i);
    }
  }
}
function ripples(g,L,m){
  if(m.still||m.brook==null)return;
  const {W,H,k}=L,t=m.t-m.brook;
  for(const d of dew(m.seed,t-3,t+5.27))rolling(g,L,d,t-d.t);
  for(const when of m.resonance??[]){
    const train=overWater(m,when);
    if(train)ring(g,W*train.u,H*track(train.u),k,m.t-when,197,'#ffedac');
  }
  voices(m,(a,t,age,i)=>{
    const p=mouth(m,a,t);
    if(!p)return;
    const x=p.u*W,y=p.v*H;
    ring(g,x,y,k,age,143+13*i);
    ring(g,x,y,k,age-.13,113+13*i,'#fff5b7');
    if(age<.33){
      const r=9.81*k*smooth((age+.34)/.34)*smooth((.31-age)/.29);
      bead(g,x,y-Math.max(0,age)*57*k,r,.78);
      if(age>0)glint(g,x+7*k,y-13*k,6.4*k,'#fff9c4',.88*smooth((.33-age)/.23));
    }
  });
}
// A second, smaller surface on this side of the desk.
function stone(g,{W,k,seat},m){
  if(m.still)return;
  voices(m,(a,t,age)=>{
    if(age<.148||age>1.69)return;
    g.save();g.translate(.874*W,seat-39*k);g.scale(k,k*.63);g.rotate(-.16);
    ring(g,3,7,1,(age-.148)*1.87,34,'#ffe4a1');
    g.restore();
  });
}
export const pond={guides,leafPose,reflection,ripples,stone,positions,bearings};

// Fish are seen almost vertically, like a little Song album leaf.
// A travelling muscle wave bends the spine. Each fin has its own rays
// and a hinge, and the painted scales ride on short sections of the back.
import {PI,tau,abs,sin,cos,max,min,smooth,clamp,lerp,exp,hypot,ink,blend,mix,rng,surface,ellipse,poly,line,quad,haze,vertical,grad} from './atelier.js';

const breeds=[
  ['#e7dcaf','#ae2c13','#301f17'],['#405044','#162724','#bb922d'],
  ['#e5d6b1','#cc550d','#963113'],['#c04a18','#fba130','#76210f'],
  ['#e8e0bc','#272f28','#bb2714'],['#bb9a55','#734732','#342417'],
  ['#d7cc9e','#b22011','#5c4028']
];
function waist(x){
  const u=clamp((x+86)/148);
  return (5.17+23.72*sin(PI*u**.742)**.668)*(1-.26*u);
}
function scales(i){
  const [base,mask,dark]=breeds[i],g=surface(336,152,true),r=rng(894+i*442);
  g.scale(2,2);g.translate(94,38);
  const p=[];
  for(const sign of [1,-1])for(let j=-74;j<=74;j+=2){
    const x=-12+j*sign;
    p.push(x,waist(x)*sign);
  }
  g.save();poly(g,p,base,'#453523',1.3);g.clip();
  for(let n=0;n<6;n++){
    const x=r(-76,56),y=r.tri()*10,b=r(4.6,19);
    const c=n%4?mask:dark;
    for(let j=0;j<22;j++){
      ellipse(g,x+r.tri()*b*.65,y+r.tri()*b*.67,r(.23,.76)*b,r(.32,.92)*b,ink(c,r(-7,7),.891),r(-.51,.42));
    }
  }
  if(i===0)ellipse(g,-67,1,13,13,'#c6330e');
  rectLight(g);
  for(let j=0;j<13;j++)for(let k=0;k<18;k++){
    const x=58-6.39*k+(j%2?3:0),y=waist(x)*sin((j-6)*.26),w=6*(.53+cos((j-6)*.228)*.51);
    quad(g,x-5,y-w*.62,x+3.14,y,x-4,y+w*.62,ink('#503e28',0,r(.28,.67)),.67);
    quad(g,x-4,y-w*.63,x+2.75,y-.42,x-3,y+w*.64,ink('#fff7c4',0,r(.21,.55)),.64);
  }
  for(let n=0;n<320;n++)ellipse(g,r(-65,64),r(-29,25),r(.36,2.2),r(.23,.82),'#fff5c45a');
  g.restore();
  for(const s of [-1,1]){
    const e=-66;
    quad(g,-57,s*22,-37,s*11,-51,s*2,'#573927b2',1.53);
    quad(g,-55,s*21,-39,s*11,-49,s*2,'#efdc9cb6',.84);
    ellipse(g,e,s*15,5.2,4.1,'#44351f',s*.18);
    ellipse(g,e-1,s*15.1,4,3.1,'#e4b263');
    ellipse(g,e-1.2,s*15.6,3.1,2.8,'#131b18');
    ellipse(g,e-2,s*15.8-1,1.21,1.02,'#ffffdc');
    ellipse(g,-78,s*5.7,1.7,1,'#754b29');
    line(g,[-85,0,-84,5*s,-81,8*s],'#793b21',1.76);
    quad(g,-81,6*s,-86,11*s,-84,17*s,'#684224',.86);
  }
  return g.canvas;
}
function rectLight(g){
  g.fillStyle=vertical(g,-24,25,'#22423c8c','#ffefd41a','#ffec9c5d','#fbca6c1b','#35373096');
  g.fillRect(-90,-32,167,64);
  quad(g,-61,-8,3,-21,48,-4,'#fff1b48f',1.84);
}
function fin(g,x,y,angle,len,w,color,s=1){
  g.save();g.translate(x,y);g.rotate(angle);g.scale(1,s);
  g.beginPath();g.moveTo(0,0);g.bezierCurveTo(.34*len,.82*w,.73*len,1.42*w,len,w);
  g.quadraticCurveTo(.91*len,.37*w,.62*len,0);g.closePath();
  g.strokeStyle=ink(color,-41,.65);g.lineWidth=1.19;g.stroke();
  g.fillStyle=grad(g,0,0,len,w,ink(color,0,.8),ink(color,13,.58),'#fff5b99d');g.fill();
  g.clip();
  for(let j=0;j<14;j++){
    const v=j/13;
    quad(g,-2,0,.6*len,v*w*1.27,len+4,v*w*1.19,ink(j%2?'#382819':'#fffad2',0,.34),.79);
  }
  g.restore();
}
const bodies=new Map();
function paintCarp(g,i,t,swim){
  if(!bodies.has(i))bodies.set(i,scales(i));
  const image=bodies.get(i),tint=breeds[i][i%3?0:1];
  const phase=t*(2.87+.14*i)+i*8;
  const bend=x=>{
    const k=(x+86)/148;
    return (3.26+swim*2.15)*sin(phase-3.6*k)*(1.11-3*k+3.61*k*k*k);
  };
  const slope=x=>Math.atan((bend(x+2)-bend(x-2))*.25);
  for(const s of [-1,1]){
    fin(g,4,bend(4)+18*s,.56*s+sin(phase)*.29,23,9,tint,s);
    fin(g,-49,bend(-49)+17*s,s*(.36+.21*sin(phase*.56+s*.36)),39,24,tint,s);
    fin(g,56,bend(56),s*.16+slope(57)*1.14,44,22,tint,s);
  }
  for(let x=-94;x<67;x+=7){
    const b=x+3.5,dx=bend(b);
    g.save();g.translate(b,dx);g.rotate(slope(b));
    g.drawImage(image,(x+94)*2,0,15.65,152,-3.6,-38,8.1,76);g.restore();
  }
  const dorsal=[];
  for(let i=0;i<=34;i++){
    const x=-23+i*1.62;
    dorsal.push(x,bend(x)+1);
  }
  for(let i=34;i>=0;i--){
    const x=-23+i*1.62;
    dorsal.push(x+9*sin(PI*i/34),bend(x)+1+6*sin(PI*i/34)*(1+.49*sin(phase*.84)));
  }
  poly(g,dorsal,ink(tint,-19,.31),'#42361c7d',.91);
  for(let i=0;i<12;i++){
    const x=-21+4*i,y=bend(x)+1;
    line(g,[x,y,x+7,y+4*sin(PI*i/12)],'#fff1b269',.83);
  }
}
const routes=[
  [.478,.423,.184,.118,.183,.9,1.22],[.516,.424,.319,.203,-.123,5.16,.87],
  [.468,.419,.281,.114,.157,3.57,.96],[.518,.399,.158,.229,-.166,2.7,.74],
  [.535,.448,.333,.139,.136,1.472,1.05],[.549,.406,.208,.175,-.184,3.49,.66],
  [.469,.371,.215,.176,.205,-1.29,.61]
];
export function shoal(L,m,t){
  const {W,H,k,q}=L;
  const guides=m.pond?.guides(m,t);
  const fish=routes.map(([u,v,a,b,rate,start,size],i)=>{
    const angle=t*rate+start;
    let x=u+a*cos(angle)+.023*sin(angle*2.12),y=v+b*sin(angle*1.24+.31*i);
    let speed=0;
    const p=m.lure;
    if(p){
      const attract=smooth((t-p.t-.76)/3.87)*(p.left==null?1:1-smooth((t-p.left)/3.43));
      const a=i*2.398+t*rate*.68;
      x=lerp(x,clamp(p.u,.23,.77)+.119*cos(a),attract);
      y=lerp(y,clamp(p.v,.295,.587)+.096*sin(a),attract);
    }
    for(const ripple of m.ripples){
      const dt=t-ripple.t;
      if(dt<=0||dt>4.36)continue;
      const start=ripple.shoal?.[i];
      const dx=((start?.u??x)-ripple.u)*W,dy=((start?.v??y)-ripple.v)*H,d=hypot(dx,dy);
      const travel=dt-d/(k*1651)-.048;
      if(travel<=0)continue;
      const force=smooth(travel/.46)*exp(-.87*travel)*smooth(4.36-dt)*exp(-d/(340*k));
      const a=d<2?i*3.39:Math.atan2(dy,dx);
      speed+=force;
      const flex=start?.64:1;
      x+=flex*force*cos(a)*269*k/W;y+=flex*force*sin(a)*204*k/H;
    }
    const s=(.748+.252*k)*size*(1-.26*q);
    const body={x:clamp(x,.109,.897)*W,y:clamp(y,.151,.685)*H,s,speed,i};
    const guide=guides?.find(a=>a.i===i);
    if(guide){
      const {u,v,weight,angle}=guide;
      body.x=lerp(body.x,W*u+84*s*cos(angle),weight);
      body.y=lerp(body.y,H*v+84*s*sin(angle),weight);
      body.guide=guide;
    }
    return body;
  });
  for(let a=0;a<2;a++)for(const p of fish)for(const f of fish){
    if(p.i>=f.i)continue;
    const dx=p.x-f.x,dy=p.y-f.y,d=max(1,hypot(dx,dy));
    // Fish at different depths can cross. Ease the sideways impulse near
    // a head-on pass, where a normalised vector would reverse in one frame.
    const reach=(p.s+f.s)*58;
    const out=max(0,reach-d)*.48*(m.pond?d/max(d,reach*.69):1);
    const first=p.guide?.weight??0,second=f.guide?.weight??0;
    const push=out*(1-first)*(1+second),pull=out*(1-second)*(1+first);
    p.x+=dx/d*push;p.y+=dy/d*push;f.x-=dx/d*pull;f.y-=dy/d*pull;
  }
  return fish;
}
export function carp(g,L,m){
  const now=shoal(L,m,m.t),angles=m.pond?.bearings(L,m);
  const before=angles?null:shoal(L,m,m.t-.61);
  for(let j=now.length-1;j>=0;j--){
    const {x,y,i,s,speed}=now[j];
    const a=angles?.[j]??Math.atan2(before[j].y-y,before[j].x-x);
    g.save();g.translate(x,y);g.rotate(a);g.scale(s,s);
    haze(g,24,21,127,41,'#123634',.33,.78);
    g.globalAlpha=.782+.099*s;
    paintCarp(g,i,m.t,min(1,speed));g.restore();
  }
}

import {surface,sin,cos,abs,min,max,sqrt,PI,clamp,rng,ink,blend,mix,ellipse,poly,line,quad,grad,vertical,haze} from '../atelier.js';
import {copse} from './grove.js';
import {way} from './iron.js';
import {breeze} from './weather.js';

export function tuft(g,x,y,h,r,back=false){
  const lean=r(-.53,.47);
  const base=back?'#18322b':'#2b3d24';
  const mid=back?'#3d6140':'#697f38';
  const light=back?'#8b9949':'#c3b451';
  for(let j=0;j<r(9,22);j++){
    const bend=lean+r(-.74,.76),u=x+r.tri()*h*.093;
    const l=h*r(.45,1.24),w=l*r(.011,.062);
    const end=u+l*bend,tip=y-l*(1-.65*abs(bend)),crest=u+(end-u)*.37;
    const a=r(-.05,.93),c=blend(mid,light,a);
    g.beginPath();g.moveTo(u,y);g.quadraticCurveTo(crest-w,y-l*.94,end,tip);
    g.quadraticCurveTo(crest+w,y-l*.76,u+w,y);
    g.fillStyle=vertical(g,y,tip,ink(base),ink(c,r(-20,4)));g.fill();
    if(h>18&&r()<.32)quad(g,u,y,crest-w,y-l*.9,end,tip,ink(light,r(-14,9),.64),.63);
    if(!back&&h>32&&j<2&&r()<.65){
      const a=sin(bend)*.57,span=r(.19,.38)*l;
      line(g,[end,tip,end+span*a,tip-span],'#c8b86d',.76);
      for(let n=0;n<12;n++){
        const v=r(),d=1-abs(v-.5);
        ellipse(g,end+span*a*v+r(-d,d)*1.8,tip-v*span,r(.35,1.33),r(.8,2.1),ink('#ead68d',r(-27,18),r(.5,.92)),a);
      }
    }
  }
}

// Creased, serrated lamina with a waxed upper side.
export function leaf(g,x,y,dx,dy,w,r,light){
  const h=Math.hypot(dx,dy),a=Math.atan2(dy,dx),bend=r(-.13,.21)*h;
  g.save();g.translate(x,y);g.rotate(a);
  const shade=blend('#122e2a','#487137',light);
  const c=blend('#386244','#9eaf4a',light);
  const tint=r(-16,9);
  for(const side of [-1,1]){
    const p=[0,0];
    for(let k=1;k<18;k++){
      const f=k/18,off=sin(PI*f);
      const b=w*powEdge(f)*(k%2?.9:1.03);
      p.push(h*f,bend*off+side*b);
    }
    p.push(h,0,.77*h,bend*.7,.51*h,bend,.25*h,bend*.69);
    const v=side===-1?tint:tint-21;
    poly(g,p,grad(g,0,0,h,0,ink(shade,v),ink(c,v),ink(c,v+13)));
    if(h>23)for(let j=1;j<=5;j++){
      const u=j*.132;
      quad(g,h*u,bend*sin(PI*u),(u+.17)*h,bend*sin(PI*(u+.16))+side*w*.29,
        h*(u+.205),bend*sin(PI*(u+.205))+side*w*powEdge(u+.205)*.88,'#d4db8645',.64);
    }
  }
  quad(g,0,0,h*.51,2*bend,h,0,ink(c,39,.69),clamp(.023*h,.47,1.47));
  if(light>.62&&w>6){
    const dx=h*r(.31,.71),dy=bend*sin(PI*dx/h)-w*.42;
    ellipse(g,dx,dy,1.85,1.12,'#1a443cb8');ellipse(g,dx+.53,dy-.42,1.1,.67,'#edffe6e2');
  }
  g.restore();
}
const powEdge=f=>Math.pow(max(0,sin(PI*f)),.74)*(1.21-.43*f);
const colors=[
  ['#302f59','#60579c','#b8a7ed','#f1d6f3'],
  ['#1a3c57','#3264a0','#79a5ec','#d4eafb'],
  ['#243753','#475aab','#9d9ce8','#efdaff'],
  ['#293c47','#78927b','#ccdca9','#fff7db'],
  ['#48304a','#935779','#db89ad','#ffdacf']
];
function flower(g,x,y,R,type,r){
  const [base,deep,pale,rim]=colors[type];
  ellipse(g,x,y,R*.93,R*.83,vertical(g,y-R,y+R,pale,deep,base));
  const florets=[];
  for(let i=0;i<54;i++){
    const a=i*2.39996,u=sqrt((i+.3)/54);
    const dx=cos(a)*u,dy=sin(a)*u;
    florets.push({x:x+dx*R,y:y+dy*R*.83,l:clamp(.52-.24*dx-.57*dy-.14*u+r(-.17,.18)),a,z:1-u});
  }
  florets.sort((a,b)=>a.z-b.z);
  for(const f of florets){
    const w=R*r(.104,.207),h=w*r(.61,.87),c=blend(deep,pale,f.l);
    ellipse(g,f.x,f.y+w*.27,w,w*.73,ink(base,0,.63));
    for(let n=0;n<4;n++){
      const a=f.a+n*PI/2,v=r(-.8,.58);
      const x=f.x+cos(a)*w*.54,y=f.y+sin(a)*h*.67;
      ellipse(g,x,y,w*.66,h*.64,ink(c,-2+v*21),a);
      if(f.l>.23)ellipse(g,x-.11*w,y-.17*h,w*.48,h*.4,mix(c,rim,.43*f.l,.85),a);
    }
    ellipse(g,f.x,f.y,w*.19,w*.16,ink(rim,r(-59,0)));
  }
}
function hydrangea(g,x,y,s,r,count,clumps,lead){
  const stems=[],heads=[];
  // Stems start behind their own leaves and may become visible as they bend.
  const X=Math.floor(x-1.77*s)-2,Y=Math.floor(y-2.08*s)-2;
  const leaves=clumps?surface(3.54*s+5,2.92*s+5):g;
  if(clumps)leaves.translate(-X,-Y);
  for(let j=0;j<count;j++){
    const spread=(j/(count-1)-.5)*2;
    const u=x+s*(spread*.93+r(-.1,.1)),v=y-s*(1.48-.45*spread*spread+r(-.27,.25));
    stems.push([u,v,s*r(.163,.29),r.pick([0,1,1,2,2,3,4])]);
    const start=x+s*spread*.36;
    if(!clumps)quad(g,start,y,u,v+s*.61,u,v,'#343821',max(.7,s*.034));
    stems.at(-1).push(start,y);
  }
  for(let i=0;i<69;i++){
    const a=r(-1,1),d=r(.03,1);
    const u=x+s*a*(.49+.41*d),v=y-s*d*(1.43-.23*a*a);
    const h=s*r(.23,.65),theta=r(-.63,1.23);
    leaf(leaves,u,v,h*cos(theta)*(a<0?-1:1),h*sin(theta),h*r(.25,.45),r,clamp(d*.78+r(-.34,.39)-.2*a));
  }
  stems.sort((a,b)=>a[1]-b[1]);
  for(const [u,v,w,c,footX,footY] of stems){
    const draw=(ctx,U,V)=>{
      leaf(ctx,U,V+w*.25,-w*1.31,-w*r(.1,1.5),w*.51,r,r(.35,.95));
      flower(ctx,U,V,w,c,r);
    };
    if(!clumps){draw(g,u,v);continue}
    // Cache only the petal pigment and the top leaf. The joints and stem
    // are projected again each frame, including the nod of the heavier heads.
    const R=Math.ceil(2*w+3),petals=surface(4*R,4*R);
    petals.scale(2,2);draw(petals,R,R);
    heads.push({u,v,w,s,footX,footY,petals:petals.canvas,R,
      phase:u*.137+v*.056,lead:lead-.19*(u-x)/s-.45*w/s});
  }
  if(clumps)clumps.push({heads,X,Y,leaves:leaves.canvas});
}

export function nodding(g,clumps,t,wake=0){
  for(const {heads,X,Y,leaves} of clumps){
    for(const h of heads){
      const {u,v,w,s,footX,footY,phase,lead}=h;
      const wave=breeze(t+lead)+wake*.77;
      const bend=(wave-.22)*(.38-.52*w/s)+(.009+.026*wave)*sin(4.3*t+phase);
      const yaw=.19+.44*sin(phase),reach=.77*s,tip=reach*sin(bend);
      const depth=1/(1+tip*sin(yaw)/1240);
      h.depth=depth;h.bend=bend;
      h.x=u-tip*cos(yaw)*depth;
      h.y=v+(reach*(1-cos(bend))+.24*tip+.027*s*wave*sin(3*t+phase))*depth;
      quad(g,footX,footY,u,v+s*.61,h.x,h.y,'#343821',max(.7,s*.034));
    }
    g.drawImage(leaves,X,Y);
    for(const {petals,x,y,R,bend,depth} of heads){
      if(x-R>g.canvas.width)continue;
      g.save();g.translate(x,y);g.rotate(-.95*bend);
      g.scale(depth,depth*cos(.61*bend));
      g.drawImage(petals,-R,-R,2*R,2*R);
      g.restore();
    }
  }
}

function stone(g,A,B,C,D,r){
  const h=C[1]-B[1],w=B[0]-A[0],j=max(.7,min(abs(w)*.16,h*.17));
  const p=[A[0]+j,A[1],B[0]-j*.7,B[1]+.7,B[0],B[1]+j,C[0]-1.1,C[1]-j,C[0]-j,C[1]-1.4,D[0]+j,D[1]-.7,D[0]+.37,D[1]-j,A[0],A[1]+j];
  const a=r(-11,19),base=r.pick(['#414a40','#535449','#3e4a4b','#514e4a']);
  poly(g,p,vertical(g,A[1],C[1],ink(base,a+12),ink(base,a-9)));
  g.save();g.clip();
  line(g,p.slice(0,4),'#b6ac7d80',max(.72,h*.042));
  for(let i=0;i<19;i++){
    const x=r(A[0],B[0]),y=r(A[1],C[1]);
    ellipse(g,x,y,r(.02,.26)*h,r(.02,.11)*h,ink(base,r(-17,26),.65),r(-.7,.6));
  }
  g.restore();
}
export function bank(g,L){
  const {W,H,hy,k,u,q}=L,{p,strip,far}=way(L),r=rng(12828);
  const to=W*.219;
  for(let i=0;i<123;i++){
    const d=r(20,264)*u,s=r(2.85,5.9),[x,y]=p(s,d);
    if(x>W+95)continue;
    const a=clamp(d/157,.22,1.3);
    copse(g,x,y-r(.36,1.5)*d,a*r(31,99),a*r(29,104),r,'#102e2d','#2e5642','#85a743',-1);
  }
  for(let i=0;i<58;i++){
    const d=r(31,202)*u;
    const [x,y]=p(2.85,d,.51);
    copse(g,x,y-r(.04,1.35)*d,d*r(.1,.65),d*r(.2,.62),r,'#18332b','#44663a','#b1b34c',-1,.9);
  }
  // The mossy wall follows the outside of the curve.
  const s=2.064;
  poly(g,strip(s,s,.53,-.19,47*u,to),'#242e2c');
  for(let row=0;row<3;row++){
    let a=47*u;
    while(a<to){
      const b=min(to,a+a*a/L.focus*r(.31,.76));
      const h=.53-row*.235;
      stone(g,p(s,a,h),p(s,b,h),p(s,b,h-.234),p(s,a,h-.234),r);
      a=b;
    }
  }
  poly(g,strip(s,s+.28,.53,.56,47*u,to),'#767752');
  for(let i=0;i<305;i++){
    const d=r(28,249)*u,[x,y]=p(r(2.06,2.42),d,.51);
    if(x>W+62)continue;
    const h=r(.064,.38)*d;
    tuft(g,x,y,h,r,r()<.59);
    if(r()<.33)copse(g,x,y,h*.72,h*r(.52,1.29),r,'#1b3627','#466832','#9da842',-1,.41);
  }
  for(let i=0;i<406;i++){
    const d=r(32,240)*u,s=r(1.26,2.06);
    const [x,y]=p(s,d,-.17);
    if(x>W+38)continue;
    tuft(g,x,y,d*(s-1.13)*r(.039,.36),r,r()<.67);
  }
  const clumps=[];
  for(const [n,height] of [[70,.28],[143,.47],[186,.25],[215,.79]]){
    const d=n*u,[x,y]=p(2.24,d,.43);if(x-d*.8>W)break;
    // The gust crosses each clump at a different time along the track.
    const lead=1.82*143/n;
    hydrangea(g,x,y,d*height,r,n>200?13:6,n===70?null:clumps,lead);
    if(n!==70)clumps.at(-1).distance=d;
  }
  for(let i=0;i<50;i++){
    const d=r(104,246)*u,[x,y]=p(r(1.71,1.96),d,-.095);
    if(x>W+61)continue;
    const a=d*r(.07,.23);
    for(let j=0;j<5;j++){
      const theta=r(-2.63,-.51);
      leaf(g,x,y,a*cos(theta),a*sin(theta),a*.24,r,r(.17,.84));
    }
  }
  haze(g,L.sunX,hy-10*k,254*u,170*k,'#ffcf70',.14,.31);
  return clumps;
}

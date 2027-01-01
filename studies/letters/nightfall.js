import {sin,cos,exp,lerp,rng,noise,ink,blend,rect,poly,ellipse,haze,line,grad,vertical,glint,tau} from './atelier.js';
import {range,wash,broken} from './paint.js';
import {water,pathway,ripples} from './water.js';

function moonlight(g,L,y){
  const {W,H,k,q}=L,r=rng(32141),x=W*(.661-.011*q),v=y*(.409+.046*q);
  rect(g,0,0,W,y+2,vertical(g,0,y,'#101a37','#23416a','#53779a','#ac9d97','#d69c75'));
  wash(g,0,0,W,y,7,'#112747',.48,2.3);
  wash(g,0,0,W,y,82,'#476991',.28,3.1);
  haze(g,x,v,W*.48,y*.94,'#b5d2df',.44,.51);
  for(let i=0;i<210;i++){
    const a=r(0,W),b=r(0,y*.68);
    ellipse(g,a,b,r(.52,1.8),r(.27,1.35),ink('#ffecbd',0,r(.14,.8)));
    if(i%21===3)glint(g,a,b,r(1.25,2.8),'#fff0ca',.59);
  }
  haze(g,x,v,296*k,228*k,'#fce7bb',.64,.24);
  haze(g,x,v,111*k,121*k,'#fff7cc',.62,.29);
  const d=40*k;
  ellipse(g,x,v,d,d,'#fff5ce');
  for(let j=0;j<144;j++){
    const a=r(0,tau),u=r(0,d*.88);
    ellipse(g,x+u*cos(a),v+u*sin(a),r(.5,4),r(.3,3),'#dfaf7324');
  }
  // Drag a loaded brush across the disk. Clouds lose their outline near it.
  for(let i=0;i<32;i++){
    const u=r(-44,W+44),b=r(.19,.91)*y,h=r(3,29),w=r(42,241);
    const c=blend(i%4?'#263d60':'#fee2ae','#ffdabb',exp(-((u-x)**2/52000+(b-v)**2/6000)));
    for(let j=0;j<45;j++){
      const e=r.tri(),f=r.tri();
      ellipse(g,u+w*.61*e,b+h*.37*f-9*e+3*noise(e*9,i),w*r(.087,.71),h*r(.04,.26),ink(c,r(-6,12),r(.018,.102)),r(-.066,.012));
    }
  }
  for(let i=0;i<65;i++){
    const u=r(-160,150),b=r(.26,.89)*d;
    ellipse(g,x+u,v+b,r(14,114),r(.4,2.3),ink('#8194a5',0,r(.045,.24)),-.055);
  }
  haze(g,x,y-27,W*.34,85,'#fdd4a1',.32,.51);
  return {x,v,d};
}

function settlement(g,r,x,y,s,c,lit,roof,lights){
  g.save();g.translate(x,y);g.scale(s,s);
  const w=r(22,48),a=r(14,37),d=r(8,18);
  rect(g,-w*.55,-a,w*1.24,a,vertical(g,-a,1,c,'#192c42'));
  poly(g,[-w*.65,-a,-w*.48,-a-d,w*.28,-a-d,w*.49,-a],roof);
  poly(g,[w*.24,-a-d,w*.5,-a,w*.49,0,w*.76,0,w*.76,-a],ink(c,-7));
  line(g,[-w*.62,-a,-w*.48,-a-d,w*.25,-a-d,w*.78,-a],ink('#8394a2',0,.63),1.3);
  if(r()<.48)rect(g,-w*.27,-a-d-6,4,8,roof);
  for(let i=0;i<3;i++){
    const u=-w*.42+i*w*.28,b=-a+4;
    const warm=lit&&r()<.59;
    rect(g,u,b,w*.184,a*.33,warm?r.pick(['#ffc985','#ffd79a','#ec9157']):'#14253c');
    if(warm){
      rect(g,u+w*.085,b,1,a*.33,'#875044');haze(g,u+3,b+4,14,12,'#ffae58',.38);
      lights.push([x+(u+3)*s,y+(b+4)*s,s]);
    }
  }
  g.restore();
}

function nightTown(g,L,y,r){
  const {W,H,q,k}=L,lamps=[],glows=[],end=W*(.503-.057*q);
  const land=range(g,W,y,[[0,.97],[.096,.79],[.182,.72],[.24,.43],[.346,.35],[.44,.116],[.5,.01],[.576,-.51],[1,-1]],H*.177,'#163452','#132942',92,.149);
  for(let j=0;j<1370;j++){
    const a=r(0,end),z=land(a)+r(-7,18);
    if(z>y-3)continue;
    const h=r(3,17)*(.49+1.09*(1-a/end));
    ellipse(g,a,z,r(.35,1.03)*h,h,ink('#182f47',r(-11,12),.9),r(-.32,.19));
    if(r()<.18)poly(g,[a-h*.42,z,a,z-h*2.56,a+h*.28,z],'#17293e');
  }
  const houses=[];
  for(let j=0;j<72;j++){
    const a=r(.04,.93)*end,b=land(a)+r(1.1,2.14)*12;
    const y0=lerp(b,y-7,r());
    if(y0<y-4&&a<W*.43)houses.push([a,y0]);
  }
  houses.sort((a,b)=>a[1]-b[1]);
  for(const [a,b] of houses){
    settlement(g,r,a,b,k*r(.47,.99),r.pick(['#58677a','#49546a','#70675f','#38465a']),r()<.56,'#17283e',lamps);
  }
  // A high, quiet belfry, with the last pair of windows still lit.
  const u=.183*W,b=land(u)+13;
  g.save();g.translate(u,b);g.scale(k,k);
  rect(g,-12,-63,24,75,grad(g,-12,-50,12,-50,'#18283a','#40566a','#233045'));rect(g,-14,-62,28,3,'#243448');
  poly(g,[-15,-64,-7,-74,0,-107,7,-74,15,-64],'#142438');
  line(g,[0,-113,0,-101],'#a7a196',1.4);
  for(let i=-1;i<=1;i++)rect(g,7*i-2,-55,3.6,11,'#ffb564');
  haze(g,1,-51,25,19,'#ff9e3f',.48);g.restore();
  rect(g,0,y-6,end*.94,7,'#0f2539');
  // Openwork landing stage and a striped harbour light on the far arm.
  const x=end+.017*W;
  for(let i=0;i<12;i++)rect(g,end-.087*W+i*.0096*W,y-11,3*k,20,'#162739');
  rect(g,end-.12*W,y-13,.152*W,6,'#122235');
  line(g,[end-.098*W,y-19,x+11,y-19],'#1c3046',1.25);
  g.save();g.translate(x,y-10);g.scale(k*.91,k*.91);
  poly(g,[-12,0,-6,-45,6,-45,12,0],grad(g,-9,-44,9,-44,'#293548','#a39071','#4a5564'));
  poly(g,[-10,-12,-9,-24,9,-24,10,-12],'#6d3836');
  rect(g,-11,-48,22,4,'#17263a');rect(g,-6,-58,12,10,'#ffcc74');
  poly(g,[-11,-58,0,-66,11,-58],'#273341');rect(g,-.6,-72,1.4,9,'#1b2f47');
  g.restore();
  for(const [f,l] of [[.106,18],[.192,31],[.256,16],[.392,14],[.436,23]]){
    const u=W*f;if(u>x-14)continue;
    rect(g,u,y-l,2.2*k,l+3,'#0f243a');glows.push([u,y-l,r(1.3,3.31)*k]);
  }
  glows.push([x,y-10-48*k,4.4*k]);
  for(const [u,z,a] of glows){
    glint(g,u,z,a,'#ffde90',1);haze(g,u,z,8*a,11*a,'#ff9639',.74,.36);
    ellipse(g,u,z,a*.56,a*.62,'#fff3bd');
  }
  return {lamps,glows};
}

export function nightfall(g,L){
  const {W,H,k,q,ledge}=L,r=rng(774901),y=H*(.455-.027*q),h=ledge-y+12;
  const moon=moonlight(g,L,y);
  range(g,W,y,[[0,.53],[.19,.66],[.31,.84],[.38,.52],[.46,.49],[.56,.29],[.62,.10],[.68,.16],[.72,.02],[.88,.54],[1,.63]],
    H*.286,'#425977','#778ca0',517,.163);
  for(let i=0;i<38;i++)haze(g,r(0,W),r(y*.68,y),r(34,351),r(6,24),'#abb4b8',r(.09,.26),.68);
  range(g,W,y,[[0,1],[.08,.87],[.17,.91],[.28,.72],[.38,.55],[.47,.24],[.56,.23],[.635,-.02],[.69,-.14],[.81,.27],[1,.42]],
    H*.22,'#213958','#4d6a86',42,.14);
  haze(g,moon.x,y-35,.31*W,105,'#cfb7a0',.42,.34);
  range(g,W,y,[[0,.41],[.33,.32],[.59,-.3],[.686,-.41],[.83,.26],[.9,.37],[1,.92]],H*.146,'#233d58','#374e68',82,.13);
  water(g,W,y,h,0,219);
  const paths=[pathway(g,moon.x,y,h,87*k,'#fff1ce',1.14,87)];
  const {lamps,glows}=nightTown(g,L,y,r);
  for(let i=0;i<glows.length;i++){
    const [u,,a]=glows[i];
    paths.push(pathway(g,u,y,h*r(.42,.95),a*r(5,9),'#ffac4f',r(.61,1.16),i*2241+19));
  }
  for(let i=0;i<25;i++){
    const x=r(.69,.98)*W;
    glint(g,x,y-r(0,14),r(.48,1.85),'#fbca8a',r(.27,.72));
  }
  haze(g,moon.x,y+18,210*k,55*k,'#ffdf8d',.14,.41);
  broken(g,0,0,W,y+5,139,19900,15,3.7,18,-.06);
  broken(g,0,y,W,h,3824,14200,22,3.1,20,-.014);
  const waves=ripples(W,y,h,0);
  return {y,moon,draw(g,m){
    const {t}=m;
    waves(g,t);
    paths.forEach((draw,i)=>draw(g,t,1+.21*sin(t*.76+i)));
    for(let i=0;i<lamps.length;i+=3){
      const [a,b,s]=lamps[i];glint(g,a,b,s*2.6,'#ffdf9c',.54+.36*sin(t*.56+i*2));
    }
    for(let i=0;i<glows.length;i++){
      const [a,b,s]=glows[i],alpha=i<glows.length-1?.87+.1*sin(t*1.17+i):.63+.37*cos(t*.79)**6;
      glint(g,a,b,s*1.16,'#ffeda3',alpha);
      if(i===glows.length-1)haze(g,a,b,135*k,12*k,'#fff2a7',.31*alpha**12,.79,-.042);
    }
  }};
}

import {abs,min,max,round,lerp,rng,ink,rect,plate,ellipse,poly,line,quad,grad,vertical,haze,glint} from '../atelier.js';
import {board,batten,beam,bolt} from '../joinery.js';

export const fascia=(L,d)=>[L.vx+L.eave*d,L.hy-L.roofY*d];
export const dripPoint=(L,d)=>[L.vx+L.eave*d,L.hy+L.eye*d];
function awning(g,L){
  const {W,H,hy,vx,eave,focus,postOff,roofD,roofY,u}=L;
  const r=rng(3720),first=roofD,last=hy/roofY+142;
  const pt=(s,d,h=0)=>[vx+s*d,hy-d*(roofY+.24+(eave-s)*.24+h)];
  const back=postOff-2.68;
  poly(g,[...pt(eave,last),...pt(eave,first),...pt(back,first),...pt(back,last)],'#150f16');
  const n=25,step=(eave-back)/n;
  for(let i=0;i<n;i++){
    const s=back+i*step;
    const col=r.pick(['#44302b','#302329','#3e2924','#342329']);
    board(g,pt(s,last),pt(s,first),pt(s+step,first),pt(s+step,last),'#17161d',col,.87);
    line(g,[...pt(s,first),...pt(s,last)],'#0d111bca',1.7);
  }
  for(let z=focus/first;z>=focus/last-.4;z-=.63*(1+L.q*.94)){
    const a=focus/z,b=focus/(z-.093);
    const A=pt(back,a),B=pt(eave,a),C=pt(eave,a,-.105),D=pt(back,a,-.105);
    board(g,A,B,C,D,'#120f16','#493027');
    board(g,D,C,pt(eave,b,-.105),pt(back,b,-.105),'#151217','#694733');
    line(g,[...D,...C],'#ed9c503c',1.3);
  }
  for(const side of [postOff-.22,postOff+.48,eave-.45,eave-.17]){
    board(g,pt(side,last,-.094),pt(side,first,-.094),pt(side,first,-.262),pt(side,last,-.262),'#150e15','#49342c');
    board(g,pt(side,last,-.262),pt(side,first,-.262),pt(side+.11,first,-.262),pt(side+.11,last,-.262),'#201a1e','#3d2223');
  }
  const end=(s,d,h=0)=>[vx+s*d,hy-d*(roofY+h)];
  board(g,end(eave-.11,last,.24),end(eave-.11,first,.24),end(eave-.11,first),end(eave-.11,last),'#1b171a','#442922');
  board(g,end(eave-.11,last),end(eave-.11,first),end(eave,first),end(eave,last),'#312527','#876042');
  board(g,end(eave,last,.302),end(eave,first,.302),end(eave,first),end(eave,last),'#2e211f','#533931');
  line(g,[...end(eave,first),...end(eave,last)],'#e4b777',1.75);
  for(const ofs of [.035,.06,.089]){
    const A=end(eave+ofs,last,.199),B=end(eave+ofs,first,.199);
    line(g,[...A,...B],ofs===.035?'#1e2224':ofs===.06?'#625445':'#e2ad6d',ofs===.035?5:1.35);
  }
  for(let z=focus/first;z>focus/last;z-=.61*(1+L.q*.94)){
    const d=focus/z,A=end(eave,d,.2),B=end(eave+.079,d,.2);
    line(g,[...A,...B],'#181e24',d*.055);
    line(g,[...A,...B],'#b68656',d*.012);
    const [x,y]=end(eave-.052,d,.011);
    bolt(g,x,y,d*.012);
  }
  // A thin metal drip flashing catches the otherwise hidden sun.
  line(g,[...fascia(L,first),...fascia(L,last)],'#ffc66c99',1.34);
}
function posts(g,L){
  const {W,H,station,postOff,roofD,focus,eye,eave,roofY,postX,postD,board:sign,u,q}=L;
  // Seated below the rafters, close enough to reach the corner post.
  const depths=[roofD,roofD*(1.41+.37*q),roofD*(2.18+1.72*q)].filter(d=>d<postD*.82);
  const r=rng(5002);
  for(const d of depths){
    const [x,b]=station(postOff,d),y=station(postOff,d,eye+roofY+.24)[1];
    const w=.224*d;
    haze(g,x,b,1.8*w,.29*w,'#100c13',.85);
    const leg=d*min(.82,(eave-postOff)*.58);
    beam(g,x,y+leg,x+leg*1.19,y-leg*.13,.113*d,'#211919','#634735');
    beam(g,x+6*u,y+leg,x+leg*1.19+5*u,y-leg*.13,.035*d,'#493128','#c98d58');
    batten(g,x-w*.59,y,w*.85,b-y,'#23191d','#49322c',false);
    batten(g,x+w*.26,y,w*.34,b-y,'#52352c','#bb8049',false);
    batten(g,x-w*.78,y,w*1.4,d*.22,'#1c181c','#412924');
    for(let i=0;i<3;i++)bolt(g,x-w*.21,y+(.1+.37*i)*d,w*.067);
    rect(g,x-w*.7,b-d*.25,w*1.4,d*.25,grad(g,x-w*.7,b,x+w*.7,b,'#262228','#3d3b38','#86755a'));
    rect(g,x-w*.7,b-d*.25,w*1.4,d*.017,'#93734d');
    rect(g,x-w*.67,b-d*.066,w*1.38,d*.064,'#13161abc');
    for(let j=0;j<34;j++)rect(g,x+r(-.67,.66)*w,b-d*r(.01,.24),r(.42,1.8),r(.5,2.9),'#17141c70');
    for(const xx of [-.45,.16,.5])bolt(g,x+xx*w,b-d*.18,d*.013);
    haze(g,x,b+3*w,1.4*w,3.91*w,'#110f15',.49,.58);
  }
  // A sheltered slatted bench further down the platform.
  const a=roofD*1.23,b=roofD*(1.97+.77*q), seat=1-.44*q;
  for(const d of [a,b]){
    const [x,y]=station(postOff+.62*seat,d);
    line(g,[x,y,...station(postOff+.62*seat,d,.47),...station(postOff+.21*seat,d,.47),...station(postOff+.21*seat,d,.96)],'#2b2927',.056*d);
  }
  for(let i=0;i<3;i++){
    const c=.56+i*.134;
    board(g,station(postOff+.21*seat,a,c),station(postOff+.21*seat,b,c),station(postOff+.21*seat,b,c+.117),station(postOff+.21*seat,a,c+.117),'#3b2520','#ad6d38');
  }
  for(let i=0;i<4;i++){
    const s=postOff+(.2+i*.131)*seat;
    board(g,station(s,a,.493),station(s,b,.493),station(s+.135*seat,b,.493),station(s+.135*seat,a,.493),'#684129','#ca8a50');
  }
  g.save();
  const xx=postX,ww=sign[2]*157,end=station(postOff,postD)[1];
  const right=xx+.61*ww,left=xx-.4*ww;
  // Vertical, unevenly weathered boards inside the waiting room.
  rect(g,0,0,xx,end,'#1a1518');
  for(let i=0;i<5;i++){
    const x=xx-i*ww*.406;
    batten(g,x-ww*.393,0,ww*.39,end,'#231e22',r.pick(['#48322a','#553a2e','#3d2c2a']),false);
    line(g,[x-1,0,x-1,end],'#b9794447',1.13);
  }
  for(const y of [end*.12,end*.655])batten(g,-10,y,xx+11,ww*.29,'#1d1515','#533828');
  beam(g,xx+.23*ww,end*.32,xx+ww*2.45,-.71*ww,ww*.31,'#2f2020','#70472e');
  beam(g,xx+.43*ww,end*.32,xx+ww*2.57,-.66*ww,ww*.092,'#332326','#aa7043');
  batten(g,left,0,ww*.805,end,'#231d21','#765039',false);
  batten(g,left+.787*ww,0,.224*ww,end,'#543526','#b47540',false);
  rect(g,right-1,0,2.36,end,vertical(g,0,end,'#986149','#eab872','#ffcc79','#43302c'));
  rect(g,left,0,.038*ww,end,'#180f15ac');
  for(const y of [end*.064,end*.696]){
    const h=.157*ww;
    rect(g,left-3,y,ww*1.055,h,grad(g,left,y,right,y,'#17161b','#3c3734','#241f21','#9c805d'));
    rect(g,left-3,y,ww*1.05,2.1,'#dda96b80');
    for(const p of [.11,.65,.9])bolt(g,left+ww*p,y+.53*h,ww*.027);
  }
  g.restore();
}
export function shelter(g,L){
  awning(g,L);
  posts(g,L);
}


export function hangingLamp(g,L){
  const {W,H,hy,vx,q,k}=L;
  const x=W*(.297+.032*q),y=hy-(198-8*q)*k-q*.048*H,s=k*(.97-.14*q);
  g.save();g.translate(x,y);g.scale(s,s);
  line(g,[0,-181,0,-58],'#271d18',4.6);line(g,[1,-181,1,-58],'#aa7544',1.15);
  for(let h=-176;h<-58;h+=9)line(g,[-1.5,h,1,h+2],'#d2a77ab0',.8);
  plate(g,-9,-63,18,27,3,grad(g,-9,0,9,0,'#281f24','#81543b','#dab773','#433331'));
  ellipse(g,0,-41,24,7,'#c69a51');
  g.beginPath();g.moveTo(-52,-13);
  g.bezierCurveTo(-52,-24,-24,-29,-21,-40);g.lineTo(-19,-46);g.lineTo(18,-46);
  g.bezierCurveTo(22,-26,48,-29,52,-13);g.closePath();
  g.fillStyle=grad(g,-50,-20,52,-20,'#263837','#456566','#273b3b','#344a43','#e19f52');g.fill();
  g.strokeStyle='#211e20';g.lineWidth=1.65;g.stroke();
  ellipse(g,0,-13,53,11,'#211c22');ellipse(g,0,-12,51,8.8,'#d59041');ellipse(g,0,-11,46,7.3,'#ffdd91');
  haze(g,.5,1,131,128,'#ff9b35',.72,.23);
  ellipse(g,0,2,22,30,vertical(g,-18,34,'#ffe9ac','#fffcd6','#ffc259'));
  ellipse(g,0,2,16,24,'#ffffda');
  for(const s of [-1,1]){
    quad(g,26*s,-14,29*s,29,8*s,36,'#613b21',2.26);
    quad(g,11*s,-13,14*s,28,5*s,36,'#c67423ab',1.14);
  }
  ellipse(g,0,36,10,3.6,'#825023');
  line(g,[-25,17,24,17],'#bd6f2eaa',1.3);
  haze(g,0,3,83,80,'#ffb843',.7,.45);
  haze(g,0,3,36,32,'#fff9c6',.85,.51);
  g.restore();
  haze(g,x,hy+H*.22,63*k,133*k,'#ed9c49',.22,.47);
  const r=rng(1667);
  for(let i=0;i<140;i++){
    const a=r.tri(),b=r.tri();
    ellipse(g,x+23*k*a,hy+H*.216+b*86*k,r(2,18)*k,r(.26,1.7),ink('#ffcf7a',0,.27*max(.05,1-abs(a)*.56-abs(b)*.55)));
  }
}

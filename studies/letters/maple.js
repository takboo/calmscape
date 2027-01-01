// At the bend of the line the railway passes over the garden pond.
// Lay the metal leaf in separate squares, then engrave through it.
import {abs,min,max,clamp,lerp,smooth,sin,cos,exp,sqrt,PI,tau,fb,rng,noise,ink,mix,surface,plate,rect,poly,line,quad,ellipse,grad,vertical,haze,grain,glint} from './atelier.js';
import {range,swallow} from './paint.js';
import {cup,fallTime} from './journey.js';
import {overWater} from './station/timetable.js';

const ore=['#d49321','#f4c74e','#bd8121','#f9e381','#eca433','#dba436','#ffe08b'];
const reds=['#8b2519','#c13914','#9f2514','#ed591d','#d45117','#b73a17','#f38821'];
const brass=['#7c4c18','#ce982a','#fed96a','#a97520','#f2cc49'];
const black='#21191b';

function ring(g,x,y,s,col,width=1){
  g.beginPath();g.arc(x,y,s,0,tau);g.strokeStyle=col;g.lineWidth=width;g.stroke();
}
function coil(g,x,y,a,rad,side,col,width=1.55){
  const p=[];
  for(let i=0;i<=67;i++){
    const f=i/67,u=a+side*10.66*f,d=rad*(1-.947*f);
    p.push(x+d*cos(u),y+d*sin(u));
  }
  line(g,p,col,width);
}
function tiles(g,r,x,y,w,h,d,colors,alpha=1){
  const last=x+w;
  for(let v=y;v<y+h;v+=d){
    for(let u=x-r(0,d);u<last;){
      const l=d*r(.52,1.59),k=r(-1.3,1.3),c=r.pick(colors);
      poly(g,[u,v,u+l-1,v+k,u+l+k-1,v+d-1,u+k,v+d-1],ink(c,r(-16,13),alpha*r(.55,.99)));
      if(r()<.34)line(g,[u+1,v+d-2,u+1,v+1,u+l-2,v+1],ink('#ffefa6',0,alpha*.52),.87);
      u+=l;
    }
  }
}
// A torn lobe and a little round insect bite identify the one leaf
// that falls into the saucer. The same silhouette will ride downstream.
export function maple(g,x,y,s,a,color,bitten=false){
  g.save();g.translate(x,y);g.rotate(a);g.scale(s,s);
  const p=[-1,5];
  for(let j=-2;j<=2;j++){
    const angle=j*.689,b=sin(angle),c=cos(angle);
    const length=[8.9,12,16,12,9.4][j+2];
    for(const [w,v] of [[-1.25,.31],[-2.96,.51],[-1.7,.509],[-2.16,.7],[-1.24,.656],[0,1],[1.54,.66],[2.67,.74],[1.69,.52],[2.98,.59],[1.39,.35]]){
      const h=v*length*(bitten&&j===1&&v>.7?.69:1);
      p.push(b*h+w*c,4-c*h+w*b);
    }
  }
  poly(g,p,color,'#592111',.42);
  line(g,[-1,11,0,3,0,-9],'#ffcb64',.55);
  for(const j of [-2,-1,1,2])line(g,[0,3,7.55*sin(j*.689),4-7.55*cos(j*.689)],'#ffb549a0',.35);
  if(bitten)ellipse(g,-5.13,-2.42,1.13,1.06,'#ffdf82');
  g.restore();
}

function disc(g,x,y,radius,r){
  haze(g,x,y,radius*2.4,radius*2.4,'#ffc944',.49);
  ellipse(g,x,y,radius,radius,vertical(g,y-radius,y+radius,'#fff2af','#ffd259','#eda331'));
  g.save();g.clip();tiles(g,r,x-radius,y-radius,radius*2,radius*2,11,['#ffd877','#fff9be','#fcb43e','#ffe699'],.68);g.restore();
  for(const i of [-4,-1,3,8,11,18,30])ring(g,x,y,radius+i,ink(i>=8?'#b78124':'#fff3c7',0,.83),i===8?3:1);
  for(let i=0;i<98;i++){
    const a=tau*i/98;
    const d=radius+24;
    ellipse(g,x+d*cos(a),y+d*sin(a),i%2?1.87:3.83,i%2?1.87:1.53,'#bf791e',a);
  }
}
function span({W,H,q,k},y){
  const x=W*.582,w=W*(.249+.071*q),h=H*(.136-.037*q);
  const top=t=>y-13*k-h*(1.2-.14*t*t);
  return {x,w,h,top};
}
function viaduct(g,L,y,r){
  const {k}=L,{x,w,h,top}=span(L,y);
  // Five arches. The one nearest us is brick, gilded only along the lip.
  g.save();g.translate(x,0);
  const piers=[-2.04,-1.41,-.85,-.46,.46,.85,1.41,2.04];
  for(let j=1;j<piers.length;j++){
    const a=piers[j-1]*w,b=piers[j]*w,half=(b-a)*.452,c=(a+b)/2;
    const depth=h*(j===4?.985:.673),base=y+7;
    const wall=[a,base,a,top(a/w),b,top(b/w),b,base];
    for(let i=0;i<=54;i++)wall.push(c+half*cos(i*PI/54),base-depth*sin(i*PI/54));
    poly(g,wall,vertical(g,top(0),base,'#75482a','#462d24','#19292a'),black,3*k);
    g.save();g.clip();tiles(g,r,a,top(0),b-a,base-top(0),7*k,['#ae632a','#8c4824','#734123','#774a2b','#b78b3f'],.66);g.restore();
    for(let i=0;i<58;i++){
      const a=i*PI/58,b=a+.053;
      const p=(a,k)=>[c+(half+k)*cos(a),base-(depth+k)*sin(a)];
      poly(g,[...p(a,0),...p(b,0),...p(b,11*k),...p(a,11*k)],r.pick(brass),black,.94);
    }
  }
  g.restore();
}
function rails(g,L,y,green=false){
  const {k}=L,{x,w,top}=span(L,y);
  g.save();g.translate(x,0);
  for(const [d,col,l] of [[0,black,9],[-3,'#f2b747',2],[-7,black,2.6],[-19,black,2.2]]){
    const pts=[];
    for(let i=-102;i<=102;i++)pts.push(w*i/50,top(i/50)+d*k);
    line(g,pts,col,l*k);
  }
  for(let i=-47;i<=47;i++){
    const a=i/24,u=a*w,v=top(a);
    rect(g,u-1.1*k,v-19*k,2.2*k,18*k,'#27201e');
  }
  // The same signal on the other side of the mountain.
  for(const t of [-1.18,-.48,.22,.92]){
    const u=t*w,b=top(t);
    line(g,[u,b-79*k,u,b],black,3*k);
    line(g,[u-11*k,b-68*k,u+12*k,b-68*k],black,3*k);
    if(t===-.48){
      plate(g,u-6*k,b-64*k,k*13,k*26,6*k,'#251f20');ellipse(g,u,b-57*k,4*k,4*k,green?'#cbffe8':'#ff4323');
      haze(g,u,b-57*k,19*k,19*k,green?'#28bc5a':'#ff4f20',.8);
    }
    if(t<.75)quad(g,u,b-72*k,u+w*.35,b-56*k,u+w*.7,top(t+.7)-72*k,'#493822',1.12*k);
  }
  g.restore();
}

function inlay(g,r,x,y,z){
  const col=r.pick(['#1a3230','#59201c','#7c271d','#ebc756','#bb6f22']);
  ellipse(g,x,y,z,z,col);ring(g,x,y,z,'#e3ae45',1.13);
  if(z>6){
    ring(g,x,y,.78*z,'#161719',1);
    coil(g,x,y,r(-1,1),.61*z,1,'#ffda72',1.05);
  }else ellipse(g,x,y,.46*z,.46*z,'#f3c450');
}
// Offset a flowing centreline to cut a single continuous piece of lacquer.
// Place the knotwork along the grain rather than in screen coordinates.
function bough(g,r,knots,s){
  const path=[],edge=[],back=[];
  for(let j=0;j<knots.length-1;j++){
    const [x,y,w]=knots[j],[a,b,d]=knots[j+1],left=knots[max(0,j-1)],right=knots[min(knots.length-1,j+2)];
    for(let i=0;i<19;i++){
      const t=i/19,e=t*t*(3-2*t),before=t*(1-t)**2/2,after=t*t*(t-1)/2;
      path.push([lerp(x,a,e)+(a-left[0])*before+(right[0]-x)*after,
        lerp(y,b,e)+(b-left[1])*before+(right[1]-y)*after,lerp(w,d,e)*s]);
    }
  }
  const items=[];
  for(let i=0;i<path.length;i++){
    const [x,y,w]=path[i],p=path[max(0,i-1)],q=path[min(path.length-1,i+1)];
    const a=Math.atan2(q[1]-p[1],q[0]-p[0]),u=w*sin(a),v=-w*cos(a);
    edge.push(x+u,y+v);back.unshift(x-u,y-v);
    if(w>6&&i%2===0)items.push([x,y,u,v,w]);
  }
  poly(g,edge.concat(back),black,'#130e18',2);
  g.save();g.clip();
  for(const [x,y,u,v,w] of items){
    const t=r(-.68,.68);
    inlay(g,r,x+u*t,y+v*t,min(15,w*r(.079,.38)));
    for(let j=0;j<6;j++){
      const f=r(-1,1);
      ellipse(g,x+u*f,y+v*f,r(.31,2.53),r(.51,3.55),r.pick(['#b5732c','#4b2722','#9e4b21','#ffc746']));
    }
  }
  g.restore();line(g,edge,'#fecc5d',s*1.65);line(g,back,'#a77320',s*1.09);
}

function crown(g,r,x,y,w,h,k,autumn){
  const colors=autumn?reds:ore;
  const outline=[];
  for(let j=0;j<120;j++){
    const a=j*tau/120,d=.84+.34*noise(cos(a)*6+x,sin(a)*6+y)+r(-.062,.062);
    outline.push(x+w*d*cos(a),y+h*d*sin(a));
  }
  poly(g,outline,autumn?'#7d2817':'#d29829','#6c4115',1);
  g.save();g.clip();
  tiles(g,r,x-w,y-h,2*w,h*2,10*k,colors,.97);
  const count=min(680,w*h/(69*k*k));
  for(let i=0;i<count;i++){
    const u=x+r(-1,1)*w,v=y+r(-1,1)*h,s=r(2,12)*k;
    if(i%13===0)inlay(g,r,u,v,s);
    else if(i%5===0)ellipse(g,u,v,s*.75,s*.74,ink(r.pick(ore),r(-17,17),.94));
    else{
      const a=r(-1.2,1.2);
      ellipse(g,u,v,s,s*r(.16,.56),ink(r.pick(i%8?colors:ore),r(-17,17),.91),a);
    }
  }
  g.restore();
  for(let j=0;j<37;j++){
    const a=r(.037,3.15),u=x+w*r(.6,1.02)*cos(a),v=y+h*r(.39,1.09)*sin(a);
    maple(g,u,v,k*r(.41,1.39),r(-2,3),r.pick(j%4?colors:ore));
  }
}

function mapleTree(g,L,r,side){
  const {W,H,k}=L,ref=H*.551;
  g.save();if(side){g.translate(W,0);g.scale(-1,1)}
  const points=a=>a.map(([x,y,d])=>[W*x,H*y,d]);
  const spans=side?[[.064,.167,.126,.169],[.211,.086,.136,.122],[.052,.307,.084,.145],[.153,.199,.103,.071]]:
    [[.05,.254,.128,.156],[.201,.041,.218,.171],[.319,.131,.143,.119],[.201,.195,.14,.111],[.405,.058,.119,.105],[.056,.059,.117,.136]];
  for(const [a,b,c,d] of spans)crown(g,r,a*W,b*H,c*W,d*H,k,r()>.33);
  const trunk=side?[[.001,.63,61],[.026,.456,48],[.057,.327,37],[.045,.215,26],[.099,.103,17],[.189,.054,9],[.224,-.02,1]]:
    [[.031,.71,94],[.099,.581,73],[.142,.463,59],[.121,.363,44],[.181,.269,40],[.212,.17,25],[.278,.09,18],[.36,.033,7],[.418,-.015,2]];
  bough(g,r,points(trunk),k);
  const arms=side?[
    [[.052,.361,24],[.101,.259,13],[.182,.242,7],[.204,.175,5],[.238,.117,1]],
    [[.033,.222,14],[.126,.174,10],[.158,.107,3],[.233,.112,1]]]:[
    [[.134,.377,28],[.091,.268,23],[.089,.189,18],[.126,.063,8],[.222,-.02,2]],
    [[.157,.316,22],[.221,.267,17],[.265,.23,13],[.325,.218,10],[.369,.175,6],[.423,.183,1]],
    [[.217,.163,13],[.203,.084,10],[.26,-.015,4]],
    [[.31,.064,7],[.36,.113,6],[.417,.092,5],[.472,.085,2]],
    [[.139,.456,17],[.191,.397,11],[.196,.341,6],[.242,.299,2]]];
  for(const p of arms)bough(g,r,points(p),k);
  for(const [u,v,d,t] of (side?[[.148,.28,31,.43],[.194,.129,19,1.8],[.095,.146,25,.32]]:
    [[.206,.374,39,.87],[.115,.194,35,2.8],[.261,.169,38,1.7],[.315,.256,31,-1.75],[.389,.138,24,-1.96],[.168,.076,30,-.48],[.3,.08,23,.2]])){
    for(const [w,c] of [[11,black],[6.61,'#c98721'],[3.29,'#fee486']])coil(g,W*u,H*v,t,d*k,1,c,k*w);
  }
  // Overlapping translucent and cut leaves collect at the tips.
  for(const [a,b,c,d] of spans){
    for(let i=0;i<42;i++){
      const x=W*(a+c*r(-.87,.87)),y=H*(b+d*r(-.57,.95)),s=k*r(.49,1.83);
      maple(g,x,y,s,r(-2.4,2.4),r.pick(i%5?reds:ore));
    }
  }
  const y=ref+H*.038;
  for(let i=0;i<2470;i++){
    const d=r(),x=W*d*(side?.211:.354),v=y+H*(r(-.085,.085)-.064)*(1-d)**.79+7*fb(i*.1,1);
    const s=k*r(1.5,9.6);
    ellipse(g,x,v,s*1.27,s*.67,r.pick(['#5f501e','#c0962b','#101f21','#1f3221','#a99f41','#332e19']),r(-.71,.91));
    if(i%8===0)inlay(g,r,x,v,s*.77);
  }
  g.restore();
}

function bowl(g,L){
  const [x,y,k]=cup(L),r=rng(5149);
  g.save();g.translate(x,y);g.scale(k,k);
  haze(g,1,9,141,21,'#120e14',1,.92);
  for(const [v,a,b,c] of [[-1,91,21,'#211a18'],[-5,94,22,'#ebb545'],[-8,95,22,'#2e281f'],[-8,85,19,'#bf7622'],[-8,77,17,'#502316']])ellipse(g,0,v,a,b,c);
  plate(g,-33,-22,66,16,6,'#181c20');ellipse(g,0,-12,31,6,'#131012');
  ellipse(g,0,-18,34,6,'#ecc66c');
  g.beginPath();g.moveTo(-64,-87);g.bezierCurveTo(-63,-4,57,11,64,-87);g.lineTo(-64,-87);g.closePath();
  g.fillStyle=grad(g,-58,-78,67,-66,'#805b29','#34716a','#164c49','#142d31','#14252b','#262222');g.fill();
  g.save();g.clip();
  for(let i=0;i<452;i++){
    const x=r(-66,66),y=r(-100,-15);
    ellipse(g,x,y,r(.32,3),r(.35,2.3),ink(r.pick(ore),0,r(.05,.34)));
  }
  for(let i=-3;i<=3;i++){
    const x=59*sin(i*.45),v=cos(.45*i);
    coil(g,x,-62+14*v,i,9*max(.5,v),1,'#deb354',1.4);
  }
  for(const v of [-82,-78,-37])quad(g,-65,v,0,v+29,68,v+1,'#eab447',v===-78?1.1:2.4);
  line(g,[-32,-80,-29,-61,-19,-53,-24,-39,-15,-28,-18,-18],'#ffd969',2.33);
  line(g,[-19,-53,4,-61,14,-59,29,-73],'#ffe88e',1.37);
  g.restore();
  for(const [a,b,c] of [[64,16,'#fcca57'],[61,14,'#121619'],[56,11,'#653c18'],[53,10,'#9e4711']])ellipse(g,0,-87,a,b,c);
  ellipse(g,-16,-91,26,3,'#eab444',.032);
  glint(g,-49,-97,4);
  g.restore();
}
// Gold squares and the same enamel setting repeat at three scales.
export function gilt(g,x,y,width,size,seed){
  const r=rng(seed);
  g.save();g.translate(x,y);g.scale(size,size);
  const w=width/size;
  rect(g,0,0,w,9,'#30211a');
  g.beginPath();g.rect(0,.51,w,7.9);g.clip();
  tiles(g,r,0,.6,w,8,4.15,brass);
  for(let i=6;i<w-1;i+=17){
    inlay(g,r,i,4.5,3.64);
    line(g,[i+4,4.5,i+8.5,1,i+13,4.5,i+8.5,8,i+4,4.5],'#472b18',1.07);
  }
  g.restore();
}

export function goldRoom(g,L){
  const {W,shelf,shelf:y,H,q,k,seat}=L,r=rng(123277);
  const h=H-y;
  haze(g,W*.66,y+45,W*.63,h*.78,'#efad25',.33,.76);
  for(const v of [y+4,seat+33*k]){
    rect(g,0,v,W,22*k,'#272421');
    tiles(g,r,0,v+2,W,8,9*k,brass,.92);
    line(g,[0,v+19*k,W,v+19*k],'#ffd266',1.7);
    for(let i=0;i<W;i+=31*k){
      inlay(g,r,i,v+12*k,5*k);
      line(g,[i+7*k,v+12*k,i+16*k,v+17*k,i+24*k,v+12*k],'#d48025',1.51);
    }
  }
  for(const x of [-2,W-44*k]){
    rect(g,x,0,46*k,shelf,'#402718');
    tiles(g,r,x,0,41*k,shelf,13*k,['#1a2822','#603516','#9b641f'],.83);
    for(let j=0;j<shelf;j+=67*k)inlay(g,r,x+22*k,j,15*k);
    for(const u of [2,7,40,44])rect(g,x+u*k,0,u===40?3:1,shelf,'#c29132');
  }
  bowl(g,L);
}
export function tea(g,L,m){
  const [x,y,k]=cup(L),{t,stir,leaf}=m;
  const d=t-(stir?.t??-99),a=stir?.side??1;
  g.save();g.translate(x,y-90*k);g.scale(k,k);
  g.lineCap='round';
  // The train reaches this cup only once. The reflection is in the tea,
  // below the steam, and can never pass through the enamel rim.
  if(!m.still&&m.resonance)for(const when of m.resonance){
    const age=t-when;
    if(age<0||age>1.65)continue;
    g.save();g.beginPath();g.ellipse(0,3,53,10,0,0,tau);g.clip();
    for(const dt of [0,.19]){
      const u=age-dt;
      if(u<0)continue;
      const r=2+46*u,a=.98*exp(-1.28*u)*min(1,14*u)*(dt?.62:1);
      for(const [v,color] of [[1.3,'#4b2218'],[0,'#ffef9d']]){
        g.beginPath();g.ellipse(-6,3+v,r,r*.18,0,0,tau);
        g.lineWidth=1.9-u*.62;g.strokeStyle=ink(color,0,a);g.stroke();
      }
    }
    g.restore();
  }
  if(m.garden!=null)g.globalAlpha*=.085+.915*exp(-max(0,t-m.garden)/563);
  for(let j=0;j<6;j++){
    let last;
    for(let i=0;i<37;i++){
      const f=i/36,v=f*2.53+j*.14;
      const bend=sin(3.04*v-.99*t+j*.39)*(.13+.29*f);
      const u=d-.66*f,scatter=u<0?0:sin(min(1,u/2.1)*PI)*exp(-.35*u);
      const X=(j-2)*5+46*bend*f+14*sin(t*.6-v*2.11)*f+scatter*a*132*(.28+f);
      const Y=-f*(151+j*19)-5-32*scatter+7*sin(t+j*.785+v);
      if(last)line(g,[...last,X,Y],ink('#fff6d3',0,(1-f)**.86*(.12+.35*sin(t*.64-v+3*j)**2)*(1-.94*scatter)),1.36+f*(6+j*1.82));
      last=[X,Y];
    }
  }
  g.restore();
  if(!leaf||leaf.stream!=null)return;
  const age=m.still?fallTime:t-leaf.t,f=clamp(age/fallTime),v=smooth(f),arc=sin(PI*f);
  const u=lerp(.801*L.W,x-68*k,v)+arc*k*(82*sin(11.1*f+leaf.side)+16);
  const b=lerp(.237*L.H,y-4*k,v)+16*k*arc*sin(f*20);
  if(f>.92)haze(g,u,b+5,42*k,9*k,'#261617',.75,.73);
  g.save();g.translate(u,b);g.scale(1,lerp(1,.68,v)*(.74+.26*cos(6*tau*f)));
  maple(g,0,0,k*(1+v*1.27),-.65-PI*arc*leaf.side+.84*sin(4*PI*f),'#ce3917',true);
  g.restore();
}

export function garden(L){
  const {W,H,k,shelf,q}=L;
  const water=Math.round(.551*H),g=surface(W,shelf+2,true),r=rng(86472);
  rect(g,0,0,W,shelf+2,vertical(g,0,water,'#a46922','#f0c567','#f0d487','#dd8840'));
  tiles(g,r,0,0,W,water,25*k,ore,.23);
  for(let i=0;i<2030;i++){
    const x=r(0,W),y=r(0,water);
    rect(g,x,y,r(2,29),r(.4,3.7),ink('#fff4ad',0,r(.09,.49)));
  }
  disc(g,W*.585,H*.177,min(.099*W,.101*H),r);
  for(let j=0;j<3;j++){
    const y=range(g,W,water,[
      [[0,.67],[.32,.88],[.442,.566],[.6,.295],[.665,.54],[.75,.4],[.914,.874],[1,.65]],
      [[0,.72],[.22,.75],[.37,.424],[.475,.62],[.67,.25],[.748,.465],[.9,.54],[1,.37]],
      [[0,.48],[.243,.66],[.359,.373],[.502,.25],[.61,.371],[.764,.43],[1,.36]]
    ][j],H*(.35-.064*j),['#b57034','#63725a','#25463d'][j],['#f8be61','#bc8a46','#6a6327'][j],451+j,.068);
    const colors=[['#d2872f','#c06320','#efa332'],['#b34c16','#b7591d','#946b24','#cc8437'],['#25392c','#21402f','#89733a','#865922']][j];
    for(let i=0;i<960;i++){
      const x=r(0,W),b=r(0,1)**2;
      const v=lerp(y(x),water,b)+r(-.012,.05)*H;
      const w=r(.72,4.3)*k*(1+j*.76),h=w*r(.9,4.48);
      ellipse(g,x,v,w,h,ink(r.pick(colors),r(-12,15),.79));
      for(let p=0;p<5;p++)rect(g,x+w*r(-.7,.7),v+h*r(-.91,.92),w*r(.17,.54),r(1,3),ink(r.pick(ore),0,r(.28,.63)));
    }
  }
  viaduct(g,L,water,r);
  const branches=surface(W,water,true);
  mapleTree(branches,L,r,false);mapleTree(branches,L,r,true);
  rails(g,L,water);g.drawImage(branches.canvas,0,0);
  // The pond repeats the upper painting, broken into narrow strips of metal.
  const reflection=surface(W,shelf-water+2);
  for(let j=0;j<shelf-water+2;j+=2){
    const v=j/(H*.24);
    const x=(.32+v)*r(-18,22),dy=water-j*.86+r(-1,1)*8*v;
    reflection.drawImage(g.canvas,0,dy-2,W,3,x, j,W,2);
  }
  rect(g,0,water,W,shelf-water+2,vertical(g,water,shelf,'#b0742c','#315449','#142a2b'));
  g.globalAlpha=.67;g.drawImage(reflection.canvas,0,water);g.globalAlpha=1;
  rect(g,0,water,W,shelf-water+2,vertical(g,water,shelf,'#1737402b','#102a3275','#06242bb7'));
  for(let i=0;i<4071;i++){
    const x=r(0,W),v=r(0,1);
    rect(g,x,water+(shelf-water)*v,r(.9,34)*(.31+v),k*r(.4,2.51),ink(r.pick(i%4?['#131f23','#256265','#402a23','#224547']:brass),0,r(.12,.72)));
  }
  for(let i=0;i<486;i++){
    const x=W*(.585+.057*r.tri()),v=r(.04,.96);
    rect(g,x,water+(shelf-water)*v,r(2,43)*(1-.51*v),r(.41,2.52),ink(r.pick(ore),0,r(.1,.86)));
  }
  for(const side of [0,1]){
    for(let i=0;i<1842;i++){
      const u=r()**1.76*(side?.273:.413),x=side?W*(1-u):W*u;
      const v=water+(shelf-water)*clamp(.15+u*1.16+r.tri()*.26);
      const z=r(1,12)*k;
      ellipse(g,x,v,z*1.84,z*.83,ink(r.pick(['#173633','#151c20','#183332','#545720','#735216','#c67a27']),r(-11,13)));
      if(z>4){
        quad(g,x-z*1.72,v,x-z*.42,v-z*1.39,x+z*1.42,v-z*.27,'#fac24c93',.97);
        line(g,[x-z*1.74,v-.52,x,v+z*.31,x-z*1.48,v+z*.47],'#162321',.94);
        for(let j=0;j<4;j++)ellipse(g,x+r.tri()*z,v+.35*z*r.tri(),r(.46,1.78),r(.25,1.1),r.pick(brass));
      }
      if(i%7===0)maple(g,x,v,z*.099,r(-3,3),r.pick(i%2?ore:reds));
      if(i%14===0)ring(g,x,v,z*.6,'#fdd65b',.93);
    }
  }
  grain(g,W,g.canvas.height,24,3379);
  const flakes=Array.from({length:33},()=>[r(),r(),r(.048,.117),r.pick([...reds,...ore]),r(.39,1.16)]);
  return {draw(c,m){
    const {t}=m;
    c.drawImage(g.canvas,0,0);
    const crossing=overWater(m,t);
    if(crossing){
      across(c,L,water,crossing,t);
      rails(c,L,water,crossing.green);
      c.drawImage(branches.canvas,0,0);
    }
    for(let j=0;j<211;j++){
      const v=(j*.6712+t*.048)%1;
      const a=W*(.595+.032*sin(t*.84+j)+.164*sin(j*17.325)),b=water+(shelf-water)*v;
      rect(c,a,b,2+28*v,1.64*k,ink('#ffd654',0,(.24+.18*cos(t*1.8+j))*sin(v*PI)));
    }
    for(const [u,p,s,col,z] of flakes){
      const v=(p+t*s)%1;
      const x=W*(u+.053*sin(v*11+p*5)+.071*v),y=H*(.084+min(1,v*1.38)*(.514+.118*p));
      const a=sin(t*s*37+p*11);
      c.save();c.translate(x,y);c.globalAlpha=smooth(v*9)*smooth((1-v)*7);
      c.scale(1,v>.727?.32:.72+.28*a);maple(c,0,0,k*z,2*a,col);c.restore();
    }
    const v=(t+15)%81;
    if(v<28)for(let j=0;j<3;j++)swallow(c,W*(.258+v*.018)+38*k*j,H*.242+21*sin(v*.36+j*.31)+17*j,.57+.21*j,.3*sin(v*2+j),'#41261d');
  }};
}

// Across the pond the same teal railcar is the length of a finger.
// On the arch it rides the chord between its two bogies.
function across(g,L,y,{u},t){
  if(u<0||u>1)return;
  const {W,H,k,q}=L,{x,w,top}=span(L,y);
  const s=k*(.79-.241*q);
  const X=lerp(-159*s,W+159*s,u),depth=(X-x)/w;
  const z=117*s/w,l=top(depth-z),h=top(depth+z),v=(l+h)*.5;
  g.save();g.translate(X,v);g.rotate(Math.atan2(h-l,z*w*2));g.scale(s,s);
  railcar(g);
  g.restore();
  const opacity=smooth((u-.19)*8)*smooth((.89-u)*9);
  if(!opacity)return;
  for(let j=0;j<48;j++){
    const x=X+s*137*sin(j*6.74)+8*sin(3.11*t+j),b=2*y-v+24*k+14*sin(j*.818)+3*cos(t*6+j);
    if(x>.24*W&&x<.867*W&&b<.784*H)rect(g,x,b,7+14*sin(j*1.96),2.55,ink(j%3?'#12544b':'#ffd272',0,.79*opacity));
  }
}
export function railcar(g){
  for(const x of [-119,-93,86,114]){
    ellipse(g,x,-8,7.91,8,black);ellipse(g,x,-9,4,4,'#5e4935');
  }
  plate(g,-144,-71,288,59,8,black);
  plate(g,-142,-67,284,48,7,'#fce4aa');
  rect(g,-142,-35,284,19,'#164943');
  rect(g,-142,-31,284,2.1,'#f8cc62');
  for(const a of [-111,-54,17,84])plate(g,a,-76,32,6,3,'#352a20');
  for(let j=0;j<14;j++){
    const x=-138+j*20;
    const door=j===1||j===12;
    if(door)rect(g,x+.7,-62,18,44,'#17352f');
    plate(g,x+1.61,-60,14.1,19.7,2,door?'#d9973c':'#203832');
    rect(g,x+2,-58,12,16,j%3?'#eba752':'#af7433');
    cutWindow(g,x,j);
  }
  line(g,[-138,-62,138,-62],'#563625',1.37);
  line(g,[-141,-25,141,-25],'#739885',.95);
  glint(g,143,-26,6.7,'#fff4b2');ellipse(g,-140,-28,3,3,'#e35428');
}
function cutWindow(g,x,i){
  if(i%3!==0){
    ellipse(g,x+7,-48,3,3,black);
    rect(g,x+3,-45,7,4,black);
  }
  line(g,[x+12,-58,x+9,-49],'#fff8a6',1.66);
}

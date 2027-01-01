// A black block for the alley, a second for the rain and one small
// vermilion block. Most of the time the last block stays in its drawer.
import {min,max,abs,clamp,floor,smooth,lerp,cos,sin,PI,tau,rng,noise,ink,surface,line,rect,ellipse,poly,quad,plate,haze,vertical,grad,grain,glint} from './atelier.js';
import {walk,cord} from './journey.js';
import {mark,swallow} from './paint.js';
const black='#101018',coal='#20222b',cloud='#817f76',lead='#444954',bone='#d9cdae',lantern='#ffde8d';

function cut(g,x,y,a,b,w,c=bone){
  const angle=Math.atan2(b-y,a-x);
  poly(g,[x,y,x+(a-x)*.13-w*sin(angle),y+(b-y)*.13+w*cos(angle),a,b,x+(a-x)*.74+.26*w*sin(angle),y+(b-y)*.74-.26*w*cos(angle)],c);
}
function hatch(g,r,p,col,tilt,gap,width){
  const X=p.filter((_,i)=>i%2===0),Y=p.filter((_,i)=>i%2===1);
  const x=min(...X),y=min(...Y),a=max(...X),b=max(...Y);
  const reach=abs(tilt)*(b-y);
  g.save();poly(g,p,col);g.clip();
  for(let u=x-reach;u<a+reach;u+=r(.58,1.56)*gap){
    const v=y+r(-.12,.33)*(b-y),d=b+r(-.31,.26)*(b-y);
    cut(g,u,v,u+tilt*(d-v)+r(-2,2),d,width*r(.53,1.31),r.pick([black,lead,coal]));
  }
  g.restore();
}
function lighthouse(g,L,r){
  const {W,H,k,q}=L,x=W*.474,b=H*.481,s=k*(.94+.04*q);
  g.save();g.translate(x,b);g.scale(s,s);
  line(g,[-171,2,60,2],black,5);
  for(let j=0;j<18;j++)rect(g,j*10-117,-6,2,16,black);
  line(g,[-118,-7,56,-7],black,2);
  poly(g,[-13,0,-6,-49,6,-49,13,1],bone,black,3);
  poly(g,[-11,0,-6,-49,0,-49,-1,0],coal);
  poly(g,[-10,-14,-9,-27,9,-27,10,-14],black);
  rect(g,-11,-52,22,5,black);rect(g,-8,-64,16,13,lantern);
  poly(g,[-13,-64,0,-72,13,-64],black);rect(g,-1,-79,2,9,black);
  for(let j=0;j<42;j++)cut(g,r(-111,112),r(3,17),r(-22,32),r(4,21),r(.29,1.79),r.pick([bone,black,coal]));
  g.restore();
}
function road(g,L,r){
  const {W,H,q,k,shelf}=L,b=H*.496;
  rect(g,0,b,W,shelf-b+2,vertical(g,b,shelf,lead,coal,black));
  // All joints converge on the same narrow strip of water by the port.
  let y=b;
  for(let j=1;j<20;j++){
    const z=b+(shelf-b)*(j/18)**1.73;
    const u=(z-b)/(shelf-b),w=(11+131*u)*k;
    for(let x=-w*r();x<W;x+=w){
      const p=[x+2,y+1,x+w-2,y-3*u,x+w+(x-W*.49)*.089*u-2,z-1,x+(x-W*.49)*.089*u+1,z-u];
      poly(g,p,ink(r.pick([lead,cloud,coal,black]),r(-4,2),r(.26,.61)),black,.68+u*3);
    }
    y=z;
  }
  for(let j=0;j<3600;j++){
    const u=r(),x=(.47+r.tri()*(.057+.28*u))*W,v=lerp(b,shelf,u);
    const d=abs(x/W-.493);
    const c=d<.081&&r()>.39?r.pick([cloud,bone,cloud]):r.pick([coal,lead,black]);
    cut(g,x,v,x+k*r(4,65)*(.81+u),v+r(-2,1),k*r(.47,2.77),ink(c,0,r(.24,.88)));
  }
  for(const [u,count,w] of [[.187,290,.038],[.491,175,.019],[.713,416,.049],[.862,173,.019]]){
    for(let j=0;j<count;j++){
      const d=r(),x=W*(u+w*r.tri()*(.5+d)),v=lerp(b,shelf,d);
      cut(g,x,v,x+k*r(1,61)*(.46+d),v+r(-1,1),k*r(.91,4.65),ink(r.pick([lantern,bone,cloud]),0,r(.29,.96)));
    }
  }
}
function houses(g,L,r,side){
  const {W,H,q,k}=L;
  const band=side?[.552,.587,.628,.686,.767,.891,1.04]:[.411,.382,.346,.306,.243,.14,-.055];
  for(let n=1;n<band.length;n++){
    const s=side?1:-1;
    const u=f=>W*lerp(band[n-1],band[n],f),x=u(0),a=u(1),w=abs(a-x);
    const y=H*(.503+n*n*(side?.00243:.00278));
    const b=H*(.502+(n-1)**2*(side?.00243:.00278));
    const h=H*(.131+.059*n+.005*n*n)*r(.89,1.13),bias=r(-.039,.141)*s*W;
    const top=y-h,lift=abs(a-x)*.611;
    const wall=[x,b,x+bias*.67,top+lift,a+bias,top,a,y];
    hatch(g,r,wall,r.pick([lead,'#444440','#31343a','#383737']),-.14*s,5,3);
    poly(g,[x,b,x+bias*.71,top+lift,x+bias*.69+.22*w*s,top+lift-31*k,x+.09*w*s,b+.13*w],black);
    poly(g,[x+bias*.66-s*w*.44,top+lift+13,x+bias*.64+s*w*.135,top+lift-37*k,a+bias+18*k*s,top-31*k,a+bias+s*w*.47,top+22*k],black);
    line(g,[x+bias*.67-s*w*.47,top+lift+15*k,a+bias+s*w*.48,top+24*k],bone,k*1.9);
    for(let j=0;j<29;j++){
      const f=r(.02,.95),X=u(f),v=top+lift*(1-f);
      cut(g,X+bias,v+12,X,lerp(b,y,f)-1,r(.96,4.82)*k,r.pick([black,black,lead,coal]));
    }
    const floors=n<2?1:n<4?2:3;
    for(let j=0;j<floors;j++){
      const rows=n>4?3:2;
      for(let i=0;i<rows;i++){
        const f=(i+.4)/rows,base=lerp(b,y,f),d=h*(.15+j*.28);
        const X=u(f)+bias*d/h,Y=base-d,A=X+(w/rows)*.68*s,B=Y+s*(A-X)*.17;
        const height=min(H*.117,h*(j===0?.161:.131));
        const windows=[X,Y,X+bias*height/h,Y-height,A+bias*height/h,B-height*1.13,A,B];
        const light=r()>.53;
        poly(g,windows,light?r.pick([bone,lantern,'#bbaa82']):black,black,k*5);
        for(let j=0;j<5;j++){
          const x=lerp(X,A,j/5),b=lerp(Y,B,j/5);
          cut(g,x,b,x+bias*height/h,b-height*1.129,(j%2?1.24:3.11)*k,black);
        }
        line(g,[X,Y-.33*height,A,B-.37*height],black,k*3.3);
        if(light)line(g,[X,Y+3,A,B+3],bone,k*1.48);
      }
    }
    line(g,[x,b,a,y],black,k*12);line(g,[x,b+7*k,a,y+8*k],cloud,k*1.3);
  }
}
function shadeLamp(g,x,y,s,r){
  g.save();g.translate(x,y);g.scale(s,s);
  line(g,[39,-87,-5,-69,0,-42],black,7);
  haze(g,0,0,132,152,'#ffb237',.24,.47);
  poly(g,[-37,-35,0,-61,37,-35,29,-30,23,44,0,56,-23,44,-29,-30],black);
  poly(g,[-24,-31,25,-31,20,37,-19,38],lantern);
  for(let j=0;j<14;j++)cut(g,r(-23,18),-33,r(-17,19),41,r(.21,2.44),'#af782b');
  line(g,[-5,-34,-3,37,18,39,22,-31],black,4);
  line(g,[-25,-14,24,-14],black,3);
  cut(g,13,-39,54,-44,3,bone);
  glint(g,-12,5,12,'#fff4c7');
  g.restore();
}

// Look in through the shop window. The grooves being shown are from
// this visit. The traveller is on the opposite side of the tray now.
function workshop(L){
  const {W,H,k,q}=L,w=.278*W,h=H*(.163-.036*q),x=W*.034,y=.559*H-h;
  const block=surface(422,236,true),r=rng(714);
  let rev=-1,drawing;
  function set(g){
    g.translate(x,y);
    g.transform(w/422,-.017*H/422,-.012, h/236,0,0);
  }
  function paper(g){
    rect(g,0,0,422,236,'#130f13');rect(g,11,11,399,216,'#9e8d6b');
    rect(g,21,28,380,178,'#ecdaaa');
    for(let j=0;j<51;j++){
      const u=23+j*7.39;
      cut(g,u,32,u+r(-3,3),199,r(.78,2.32),'#b8a581');
    }
    line(g,[20,205,20,28,401,28],'#5f4e39',6);
    ellipse(g,88,70,27,18,'#312c29',.12);
    line(g,[66,74,79,78,93,66,109,64],'#e5b657',2.72);
  }
  const template=surface(422,236);paper(template);
  const ledge=surface(422,236,true);
  rect(ledge,0,0,422,53,vertical(ledge,1,53,'#170f149a','#4736284c','#16131400'));
  rect(ledge,0,0,422,236,grad(ledge,0,0,419,0,'#20151dba','#160d1000','#251b100a','#21161a00','#17101882'));
  for(const u of [18,35,387,404]){
    poly(ledge,[u,10,u+5,10,u+5,221,u,222],black);
    cut(ledge,u+6,9,u+6,200,1.81,bone);
  }
  for(const v of [6,17,213,226])rect(ledge,0,v,422,6,black);
  for(let i=0;i<107;i++){
    const x=r(4,417),y=r(0,223);
    cut(ledge,x,y,x-2,y+r(4,28),r(.46,1.3),'#fff6cfb2');
  }
  poly(ledge,[332,193,347,173,352,145,345,144,345,138,368,138,365,151,379,179,381,202,370,215,338,215],black);
  cut(ledge,369,182,359,146,5,bone);
  for(let j=0;j<3;j++){
    const a=r(293,390),b=r(39,102);
    quad(ledge,357,147,349,83,a,b,black,2.2);
    for(let i=0;i<4;i++)ellipse(ledge,a+r(-11,11),b+r(-12,18),r(9,16),r(2,4),coal,r(-1.5,1.3));
  }
  grain(ledge,422,236,16,741);
  return {front(g){
    g.save();set(g);
    poly(g,[-51,-127,456,-26,470,301,-42,366],black);
    for(let j=0;j<=5;j++){
      const y=-28-j*15;
      poly(g,[-66,y-69,426,y,478,y+22,-42,y-46],j%2?lead:black,black,4.1);
      cut(g,-40,y-66,432,y+12,2.2,bone);
    }
    for(let j=0;j<21;j++)cut(g,-4,j*15-87,469,j*7+61,r(.71,2.66),cloud);
    for(let j=0;j<7;j++)line(g,[-26,260+j*9,460,240+j*6],j%2?lead:black,3);
    g.restore();
    shadeLamp(g,W*.327,H*.39,k*(1.15-.29*q),r);
  },draw(g,m){
    if(rev!==m.imprint||drawing!==m.furrows){
      rev=m.imprint;drawing=m.furrows;
      block.drawImage(template.canvas,0,0);
      block.save();block.beginPath();block.rect(22,29,376,175);block.clip();
      block.lineJoin='round';block.lineCap='round';
      for(const points of m.furrows){
        const p=[];
        for(let j=0;j<points.length;j+=2)p.push(396-372*points[j],201-169*points[j+1]);
        if(p.length===2)ellipse(block,...p,4.9,4.5,coal);
        else{
          line(block,p,'#fff2b4',11);line(block,p,'#5a4229',6);
        }
      }
      block.restore();
    }
    g.save();set(g);g.drawImage(block.canvas,0,0);g.drawImage(ledge.canvas,0,0);
    cut(g,0,167,118,2,31,'#f6f3d043');cut(g,181,226,314,0,11,'#f8efd03e');
    rect(g,0,11,422,9,black);rect(g,6,0,14,233,black);
    g.restore();
  }};
}

function wires(g,L,r){
  const {W,H,q,k}=L;
  for(let j=0;j<6;j++){
    const y=r(.052,.291)*H,x=r(.121,.348)*W,end=r(.686,.968)*W;
    quad(g,x,y,(end+x)/2,y+H*r(.133,.331),end,y+r(-79,94),black,r(1.31,4.11)*k);
  }
  const x=W*.727,y=H*.607;
  line(g,[x,y,x-34*k,y-.57*H],black,11*k);
  line(g,[x-4*k,y,x-38*k,y-.57*H],cloud,1.4*k);
  line(g,[x-22*k,y-314*k,x-69*k,y-302*k,x-95*k,y-221*k],black,4*k);
  shadeLamp(g,x-.012*W,y-202*k,k*1.13,r);
}

function umbrella(g,p,L,t){
  const x=p.x*L.W,y=p.y*L.H,z=p.size*L.k,a=p.step;
  // Reflected red hangs a fraction of a step behind the fabric.
  g.save();g.translate(x,y);g.scale(z,z);g.globalAlpha=p.opacity;
  const r=rng(7782);
  ellipse(g,0,1,53,6,'#0b0a0bbf');
  for(let i=0;i<138;i++){
    const u=r(-69,42),b=r(4,97);
    cut(g,u+5*sin(8*t+i),b,u+r(4,41),b+1,r(1.4,4.8),ink(b>48?'#db2113':'#0a0a11',0,r(.15,.87)));
  }
  for(const s of [-1,1]){
    const foot=18*s*sin(a),v=-max(0,8*s*cos(a));
    line(g,[s*5,-65,foot*.43+3,-32,foot,v-5],black,9.8);
    line(g,[foot-3,v-4,foot+12,v-4],black,7.8);
  }
  g.translate(0,p.bob);
  poly(g,[-18,-95,-23,-65,-31,-30,16,-34,21,-79,9,-94,6,-109,-11,-109],black);
  line(g,[1,-88,15,-63,25,-79],black,10);
  line(g,[0,-82,6,-58,15,-58],'#c2b9a3',2.2);
  line(g,[-16,-79,-27,-40,-13,-40],lead,1.71);
  ellipse(g,1,-106,14,18,black);ellipse(g,12,-102,3.6,6.2,bone);
  line(g,[23,-75,17,-154],black,3.7);
  g.translate(16,-113);g.rotate(-.119+.024*sin(a));
  const bow=[-81,4,-71,-17,-50,-34,-19,-43,0,-46,29,-43,58,-30,74,-12,83,6,62,2,40,8,17,2,0,8,-22,2,-47,7,-66,1];
  poly(g,bow,'#d1271e',black,2.12);
  g.save();g.clip();
  for(let j=0;j<153;j++)cut(g,0,-45,r(-135,112),r(-17,9),r(1.13,3.13),ink(r.pick(['#fe5329','#a80b11','#ed271a']),0,r(.17,.73)));
  for(const j of [-73,-46,-17,17,39,64])quad(g,0,-45,j*.97,-42,j,7,'#770d12',1.79);
  poly(g,[26,-23,45,-27,49,-17,29,-13],'#e9956c');
  for(let j=0;j<3;j++)line(g,[29+j*6,-24,31+j*6,-21],'#ffddaa',1.29);
  cut(g,-77,-8,-17,-43,4.29,'#ffd1b0');g.restore();
  g.restore();
}
export function alley(L){
  const {W,H,k,q,shelf}=L,g=surface(W,shelf+1,true),r=rng(66174),shop=workshop(L);
  rect(g,0,0,W,shelf+2,vertical(g,-H*.11,.49*H,black,lead,cloud,bone,'#e3d7b6'));
  for(let i=0;i<1990;i++){
    const x=r(0,W),y=r(0,.5*H);
    cut(g,x,y,x-r(6,39),y+r(12,137),r(.33,1.89),ink(r.pick([lead,bone,black]),0,r(.02,.39)));
  }
  rect(g,0,H*.473,W,H*.069,coal);
  lighthouse(g,L,r);road(g,L,r);
  houses(g,L,r,false);houses(g,L,r,true);
  wires(g,L,r);shop.front(g);
  for(let j=0;j<2333;j++){
    const x=r(0,W),y=r(0,shelf);
    cut(g,x,y,x+9,y-23,k*r(.18,1.63),ink(r.pick([bone,coal,black]),0,r(.09,.61)));
  }
  grain(g,W,g.canvas.height,27,428);
  const drops=Array.from({length:841},()=>[r(),r(),r(.4,1.8),r(.073,.51)]);
  return {draw(c,m){
    const {t}=m;
    c.drawImage(g.canvas,0,0);
    shop.draw(c,m);
    const light=.63+.37*cos(t*.79)**6;
    glint(c,W*.474,H*.481-55*k,7*k,'#fff1b9',light);
    haze(c,W*.474,H*.481-55*k,99*k,10*k,'#fff0be',.64*light**9,.84,-.04);
    const person=walk(m,t);
    if(person)umbrella(c,person,L,t);
    for(const [u,v,d,a] of drops){
      const phase=(v+t*d*.773)%1,b=phase*shelf,y=b+(u*.12)*H;
      const len=4+28*d*d*k,x=((u+1-.162*phase-.021*sin(t*.63))%1)*W;
      if(y>shelf)continue;
      cut(c,x,y,x+.32*len,y-len,k*(.39+.41*d),ink('#f9eed4',0,a));
    }
    for(let j=0;j<78;j++){
      const v=(j*.7914+t*1.51)%1;
      const y=H*(.565+.209*(.717*j%1)),u=(.2267*j%1)*W;
      if(v<.51){
        c.beginPath();c.ellipse(u,y,k*(1+v*53),k*(.3+v*7.9),0,0,tau);
        c.lineWidth=k*1.41;c.strokeStyle=ink(bone,0,.64*(1-v*1.93));c.stroke();
      }
      rect(c,u+5*sin(3*t+j),y+2,5+22*v,1.1*k,ink(bone,0,.29*sin(PI*v)));
    }
  }};
}

// Leave small spaces between the reeds. Moving past a lighted window
// changes the stripes without changing the image behind the whole blind.
export function reeds(L){
  const {W,H,k}=L,g=surface(W,.703*H,true),r=rng(4441);
  const h=g.canvas.height,step=k*12.34;
  for(let y=h-22*k;y>-step;y-=step){
    const lean=r(-1.24,1.26)*k;
    poly(g,[0,y,W,y+lean,W,y+step*.832,0,y+step*.817],ink(r.pick([black,coal,'#312a26']),r(-4,7),.989));
    line(g,[0,y+2*k,W,y+2*k+lean],ink(bone,0,r(.21,.47)),1.69*k);
    for(let j=0;j<60;j++){
      const x=r(0,W),v=y+r(2,8)*k;
      cut(g,x,v,x+r(3,129),v+r(-2,1),r(.72,1.79),ink(r.pick([black,lead,bone]),0,r(.25,.79)));
    }
    for(const j of [.061,.264,.502,.735,.947]){
      const x=W*j;
      rect(g,x,y,5*k,step,black);line(g,[x,y,x+4*k,y+step],'#97836a',1.35*k);
    }
  }
  rect(g,0,h-17*k,W,18*k,black);rect(g,0,h-11*k,W,3*k,cloud);
  for(let i=0;i<453;i++){
    const u=r(0,W);cut(g,u,h-12*k,u+r(1,62),h-10*k,r(.47,1.61),r.pick([lead,bone]));
  }
  grain(g,W,h,26,662);
  return (c,m)=>{
    const [x,y]=cord(L,m.shade),a=.036*sin(m.t*1.44)+.012*cos(3.19*m.t);
    c.drawImage(g.canvas,0,y-h);
    c.save();c.translate(x,y-27*k);c.scale(k,k);c.rotate(a);
    line(c,[-6,-140,-3,91,5,91,6,-140],black,7);
    line(c,[2,-140,0,98],bone,2);
    for(let j=0;j<6;j++)ellipse(c,1,91+j*7,12-j,8,j%2?black:'#9f947d');
    for(let j=0;j<27;j++)cut(c,1,121,j-13,157+(j%5)*3,2.18,j%3?black:bone);
    c.restore();
  };
}
export function gouge(g){
  // Split the radio, plank and paper into the same blocks as the walls.
  const w=g.canvas.width,h=g.canvas.height,buf=g.getImageData(0,0,w,h),d=buf.data;
  const r=rng(7185);
  const palette=[[15,14,21],[30,30,37],[59,60,64],[121,117,105],[194,180,150],[241,218,169]];
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const j=(y*w+x)*4;
    if(d[j+3]===0)continue;
    const cut=(x+floor(y*.429))%6===0?41:0;
    const v=(.37*d[j]+.48*d[j+1]+.15*d[j+2]+cut+r(-13,13));
    const rgb=palette[clamp(floor(v/41),0,5)];
    d[j]=rgb[0];d[j+1]=rgb[1];d[j+2]=rgb[2];
  }
  g.putImageData(buf,0,0);
}

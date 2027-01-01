// Water is the unpainted silk. A barely visible arch on the surface is
// the bridge from the garden, seen here from below.
import {sqrt,min,max,clamp,lerp,smooth,cos,sin,PI,tau,exp,fb,rng,noise,ink,blend,mix,surface,rect,poly,line,quad,ellipse,haze,grad,vertical,grain} from './atelier.js';
import {maple} from './maple.js';
import {drift} from './journey.js';
import {carp} from './carp.js';
import {mark} from './paint.js';

const olive='#415939',celadon='#90a88b',gold='#b5a666',tea='#584733',russet='#953c29';
function vein(g,x,y,a,b,c,d,w,color){
  const pts=[];
  for(let j=0;j<=26;j++){
    const t=j/26;
    pts.push(x*(1-t)**2+2*t*(1-t)*a+t*t*c,y*(1-t)**2+2*t*(1-t)*b+t*t*d);
  }
  line(g,pts,color,w);
}
// Long, tapered ribbons of water grass, translucent where they cross.
function weed(g,r,x,y,len,lean,shade){
  const f=r(0,6),stroke=r(1.9,6.1),bend=r(.05,.23);
  const a=[],b=[];
  for(let j=0;j<=48;j++){
    const t=j/48,z=sin(t*9.3+f);
    const u=x+len*(lean*t+sin(t*PI)*bend*z),v=y-len*t+7*z;
    const w=stroke*sin(PI*t)**.53*(.93+.23*sin(t*10+f));
    a.push(u-w,v);b.unshift(u+w,v-.22*w);
  }
  poly(g,a.concat(b),ink(shade,0,.42),ink(shade,-37,.7),.83);
  line(g,a,ink('#d4d29b',0,.58),.79);
}
function pebble(g,r,x,y,z,a,col){
  g.save();g.translate(x,y);g.rotate(a);
  const p=[];
  for(let i=0;i<67;i++){
    const u=i*tau/67,d=z*(1+.2*fb(cos(u)+x,sin(u)+y));
    p.push(d*cos(u),.672*d*sin(u));
  }
  haze(g,z*.11,z*.32,1.24*z,.78*z,'#263c34',.55,.81);
  poly(g,p,grad(g,-z,-z,z*.37,z,col,ink(col,-24),ink(col,-66)),'#363d2a66',.92);
  g.clip();
  for(let i=0;i<31;i++)ellipse(g,r(-z,z),r(-.74,.74)*z,r(.4,4.22),r(.3,2.02),ink(i%2?'#f9f2ca':'#292a20',0,r(.079,.48)));
  quad(g,-.8*z,-.23*z,-.62*z,-.75*z,.25*z,-.52*z,'#f6eed544',1.48);
  g.restore();
}

function pad(g,r,x,y,d,angle,tilt,c){
  g.save();g.translate(x,y);g.rotate(angle);g.scale(d/100,d*tilt/100);
  haze(g,5,24,125,103,'#203932',.4,.77);
  const side=r(.026,.34),f=r(0,7);
  const point=(a,u)=>{
    const w=(97+5*sin(6*a)+7*sin(3*a+f)+1.27*sin(32*a)+5*noise(a*11,f))*u;
    return [w*cos(a),w*sin(a)];
  };
  const p=[0,0];
  for(let j=0;j<241;j++)p.push(...point(lerp(side,tau-side,j/240),1));
  poly(g,p,grad(g,-48,-81,51,68,ink(c,36),c,ink(c,-17)),ink(tea,-11,.84),1.34);
  g.save();g.clip();
  for(let j=0;j<37;j++){
    const u=j*tau/37,[x,y]=point(u,.98);
    line(g,[0,0,x,y],ink(j%2?'#f5e0ad':'#2c482d',0,.25),j%2?2.1:1.23);
  }
  for(let j=0;j<15;j++){
    const a=j*tau/15+r(-.074,.074),[w,h]=point(a,1),v=r(-6,6);
    const stem=[0,0,w*.54+v,h*.53+v,w,h];
    quad(g,...stem,'#2b4a37bb',2.59);
    quad(g,...stem,'#e4d690c2',1.17);
    for(let k=0;k<6;k++){
      const u=.36+.107*k;
      for(const side of [-1,1]){
        const [x,y]=point(a+side*.18,u+.14);
        quad(g,w*u,h*u,.94*x,.94*y,x,y,'#f4da8971',.75);
      }
    }
  }
  for(let j=0;j<790;j++){
    const x=r(-96,96),y=r(-94,94);
    ellipse(g,x,y,r(.17,2.7),r(.22,1.58),ink(r.pick(['#393a24','#cdba7d','#fffad1']),0,r(.04,.27)),r(-1.1,1.1));
  }
  ellipse(g,0,0,6,4,'#c3b76e');
  for(let j=0;j<7;j++){
    const x=r.tri()*29,y=r.tri()*35,d=j===0?6:r(1.2,3.8);
    ellipse(g,x+.8,y+1,d*1.27,d,'#2034208f');
    ellipse(g,x,y,d*1.12,d,vertical(g,y-d,y+d,'#1c413b','#deedb8'));
    ellipse(g,x-.24*d,y-.39*d,d*.58,d*.29,'#fffce6');
  }
  g.restore();g.restore();
}

function petal(g,r,x,y,a,s,warm){
  g.save();g.translate(x,y);g.rotate(a);g.scale(s,s);
  g.beginPath();g.moveTo(0,0);g.bezierCurveTo(-16,-7,-27,-44,-6,-64);
  g.lineTo(0,-78);g.bezierCurveTo(8,-63,29,-51,19,-25);g.quadraticCurveTo(13,-8,0,0);
  g.fillStyle=vertical(g,-78,0,warm?'#af403f':'#ce7a6f',warm?'#e4978b':'#f3c5af','#fcf4dc','#e5d2a6');
  g.fill();g.strokeStyle='#7a4630ab';g.lineWidth=.86;g.stroke();g.clip();
  for(let j=0;j<11;j++)quad(g,0,-2,(j-5)*r(4.1,7),-44,r(-3,3),-77,ink(j%3?'#a05339':'#fff7de',0,r(.1,.51)),r(.34,.92));
  g.restore();
}
function blossom(g,r,x,y,s){
  g.save();g.translate(x,y);g.scale(s,s);
  for(let j=-4;j<=4;j++)petal(g,r,0,0,j*.369,r(.82,1.14),j%2);
  ellipse(g,0,-11,22,9,'#cb923d');
  for(let j=0;j<50;j++){
    const x=r(-21,21);
    line(g,[x*.54,-2,x,-17-r(0,12)],'#d3993d',1.83);
    ellipse(g,x,r(-27,-18),1.96,1.56,'#ffeaa2');
  }
  for(let j=-3;j<=3;j++)petal(g,r,0,0,j*.646,j===0?.27:r(.47,.89),false);
  g.restore();
}
function lotus(g,L,r){
  const {W,H,k,shelf,q}=L;
  const S=k*(1-.08*q),b=shelf;
  const onStem=(x,y,d)=>{
    const stem=[-.03*W,b,x*.68,y+77*k,x,y];
    quad(g,...stem,'#3b3b23',d+1.7);quad(g,...stem,'#869050',d);
  };
  const X=.186*W,Y=H*(.516+.024*q);
  onStem(X,Y,5*k);
  for(const [u,v,d,t,angle] of [[.036,.47,151,.71,.85],[.208,.71,138,.47,-.48],[.117,.61,137,.51,-.39],[.029,.697,183,.614,-.51]]){
    const x=W*u,y=H*v;
    onStem(x,y,4*k);pad(g,r,x,y,d*S,angle,t,r.pick(['#435e47','#526b45','#778055','#687f57']));
  }
  blossom(g,r,X,Y,S*(1.04-.32*q));
  const x=W*.102,y=H*.36;
  onStem(x,y,4.8*k);
  for(const a of [-.19,.09,.31])petal(g,r,x,y,a,k*.74,true);
  for(let i=0;i<35;i++){
    const x=W*r(.013,.316),y=H*r(.54,.831);
    ellipse(g,x,y,r(3.7,11.7),r(1.24,4.51),ink(i%3?'#f1cca1':'#bc5949',0,.69),r(-.71,.46));
  }
  for(const [u,v,d,angle,t] of [[.948,.07,181,-.54,.41],[.838,.115,126,-.36,.59],[.993,.226,162,-1.39,.54],[.883,.281,89,-.86,.74]]){
    quad(g,W*.994,-2,W*.899,H*.079,W*u,H*v,'#52684b',5);
    pad(g,r,W*u,H*v,d*S,angle,t,r.pick(['#496350','#66814c','#879967','#687f5b']));
  }
}
export function silk(g,W,H){
  const a=surface(360,302,true),r=rng(508002);
  for(let i=0;i<360;i+=2)rect(a,i,0,.75,302,ink('#f7dfb1',0,r(.046,.16)));
  for(let i=0;i<302;i+=2)rect(a,0,i,360,1.01,ink('#4d341e',0,r(.03,.095)));
  for(let j=0;j<533;j++)rect(a,r(0,357),r(0,300),r(1,17),r(.42,1.62),ink(j%2?'#ecd6a0':'#63411c',0,r(.02,.15)));
  rect(g,0,0,W,H,g.createPattern(a.canvas,'repeat'));
}
function dragonfly(g,x,y,k,t){
  g.save();g.translate(x,y);g.rotate(.63+.13*sin(t*.68));g.scale(k,k);
  quad(g,0,0,4,14,2,29,'#823321',3.2);
  for(const s of [-1,1]){
    const f=sin(t*28);
    for(let j=0;j<2;j++){
      const p=[0,3,21*s,1+j*8,43*s*(.81+.19*f),j*23-11,33*s*(.78+.17*f),j*18-9,16*s,9+j*6];
      poly(g,p,'#fff3bf8e','#503e26b0',.92);
      line(g,[1,2,...p.slice(4,6)],'#6e4c2388',.76);
    }
    ellipse(g,3*s,-2,2.6,2.4,'#381d18');
  }
  ellipse(g,0,5,3,6,'#bc4323');
  g.restore();
}

export function creek(L){
  const {W,H,k,q,shelf}=L,r=rng(63327);
  const g=surface(W,shelf+2,true),glaze=surface(W,shelf+2,true);
  rect(g,0,0,W,shelf+2,grad(g,W*.05,0,W*.73,shelf,'#b8bc92','#efe2b8','#ded4ab','#9eae8d','#709385'));
  haze(g,.648*W,H*.467,W*.428,.343*H,'#87b9a7',.66,.68);
  // The old bridge repeats upside down. Only a few strips reach the eye.
  for(let i=0;i<1251;i++){
    const u=r(-1,1),x=W*(.495+.234*u),height=sqrt(1-u*u);
    const y=H*(.021+.16*height)+k*r(-12,17);
    rect(g,x,y,r(2,43),r(.9,3.8),ink(i%5?'#a67534':'#4c492e',0,r(.016,.103)));
  }
  for(let i=0;i<3700;i++){
    const x=r(0,W),y=r(-3,shelf);
    const v=fb(x/88,y/52,3);
    if(v>.31)haze(g,x,y,r(13,93),r(6,44),'#457365',.098,.56);
    ellipse(g,x,y,r(.84,21),r(.38,3.44),ink(i%3?'#fff2c5':'#676e51',0,r(.013,.13)),r(-.17,.22));
  }
  for(let i=0;i<394;i++){
    const s=r()>.45;
    const x=r(0,1)**2*(s?.255:.22),y=r(.35,.858);
    pebble(g,r,W*(s?1-x:x),H*(y+x*.68),k*r(2,31),r(-.23,1.02),r.pick(['#7b8770','#a29770','#a9ae87','#585d4f']));
  }
  rect(g,0,0,W,shelf+2,vertical(g,0,shelf,'#cccc8b24','#dfd9a843','#58988a56'));
  for(let i=0;i<56;i++){
    const x=W*(i%2?r(.841,.993):r(.016,.16)),y=H*r(.614,.832);
    weed(g,r,x,y,H*r(.06,.35),i%2?r(-.58,.19):r(.08,.51),r.pick(['#4f6646','#507b65','#797f46']));
  }
  for(let j=0;j<89;j++){
    const a=r(.089,.923)*W,y=r(.12,.74)*H,w=r(30,192);
    for(let i=0;i<4;i++){
      const x=a+i*4,b=y+6*i;
      quad(glaze,x,b,x+.5*w,b-21,x+w,b-4,ink('#ffefbf',0,r(.023,.25)),r(.8,2.54));
    }
  }
  lotus(glaze,L,r);
  silk(glaze,W,shelf);
  grain(g,W,g.canvas.height,17,2583);
  grain(glaze,W,glaze.canvas.height,11,5842);
  return {draw(c,m){
    const {t}=m;
    c.drawImage(g.canvas,0,0);
    carp(c,L,m);
    m.pond?.reflection(c,L,m);
    for(let j=0;j<109;j++){
      const x=((.71918*j+.019*t)%1.38-.17)*W,y=(.65371*j)%1*shelf+3*sin(t+j);
      const w=25+119*(j*.6951%1);
      quad(c,x,y,x+w*.57,y-7+7*sin(j*13+t*.5),x+w,y+2,ink('#feefbf',0,.098+.083*sin(t*.79+j)),1.48);
    }
    for(const p of m.ripples){
      const d=t-p.t;
      for(let j=0;j<6;j++){
        const u=m.still?.17+j*.07:(d-j*.118)*.526;
        if(u<=0||u>=1)continue;
        const z=242*(1-(1-u)**1.5)*k;
        for(const [dy,col] of [[2,'#3e675a'],[0,'#fff6d5']]){
          c.beginPath();c.ellipse(W*p.u,H*p.v+dy,z,z*.63,-.046,0,tau);c.lineWidth=k*(2.51-1.64*u);
          c.strokeStyle=ink(col,0,(.91-.066*j)*(1-u)**1.84);c.stroke();
        }
      }
    }
    c.drawImage(glaze.canvas,0,0);
    m.pond?.ripples(c,L,m);
    const b=drift(m,t);
    if(b!=null){
      const pose=m.pond?.leafPose(m,t);
      const u=pose?.u??.167+.751*b+.033*sin(t*.63),v=pose?.v??.361+.286*b+.037*cos(t*.46);
      c.save();c.globalAlpha=smooth(b*8)*smooth((1-b)*11);
      haze(c,u*W+3,v*H+8,41*k,24*k,'#38563a',.38);
      c.translate(u*W,v*H);c.scale(1,.79-.19*(pose?.dip??0));
      maple(c,0,0,2.08*k,pose?.angle??.711*t+1.3*sin(t*.47),'#b93b15',true);
      c.restore();
    }
    const v=t%67;
    if(v<23){
      const x=W*(.185+.094*sin(v*.274)+.691*smooth((v-10)/8)+.39*smooth((v-18)/4));
      const y=H*(.335+.037*cos(v*1.8)-.061*sin(v*.36));
      dragonfly(c,x,y,k*(.86+.13*sin(t)),t);
    }
  }};
}

export function binding(g,x,y,w,z){
  g.save();g.translate(x,y);g.scale(z,z);
  rect(g,0,0,w/z,9,'#566850');
  for(let i=0;i<w/z-5;i+=10){
    line(g,[i,4.5,i+5,.67,i+10,4.5,i+5,8.33,i,4.5],'#e0c689',.72);
    ellipse(g,i+5,4.5,1.21,1.21,'#384431');
  }
  g.restore();
}

export function silkRoom(g,L){
  const {W,H,shelf,k,seat}=L,r=rng(746);
  for(const x of [0,W-28*k]){
    rect(g,x,0,28*k,shelf,'#483a28');rect(g,x+3*k,0,22*k,shelf,'#788065');
    for(let j=-13;j<shelf;j+=17*k){
      line(g,[x+4*k,j+9*k,x+14*k,j,x+24*k,j+9*k,x+14*k,j+17*k,x+4*k,j+9*k],'#e0c689',.81);
      ellipse(g,x+14*k,j+8*k,2.6*k,2.6*k,'#504e32');
    }
  }
  for(let j=0;j<3;j++)rect(g,0,shelf+j*5,W,4,['#3a3424','#d7b775','#5b513a'][j]);
  haze(g,W*.68,shelf+26,W*.68,179,'#ffdf9e',.42);
  // A small ink stone and the brush used to sign the letters.
  g.save();g.translate(.874*W,seat-39*k);g.scale(k,k*.63);g.rotate(-.16);
  haze(g,5,23,135,78,'#2e2519',.82,.87);
  for(const [x,y,a,b,col] of [[2,13,72,49,'#241f1b'],[0,3,74,49,'#555744'],[-3,1,57,36,'#323728'],[-5,4,52,31,'#171c17']])ellipse(g,x,y,a,b,col);
  ellipse(g,-7,-13,33,4,'#a3956e72',-.08);
  line(g,[-76,82,43,-113],'#452716',10);line(g,[-78,81,41,-114],'#c18137',5);
  line(g,[-63,61,-52,43],'#211c18',10);
  poly(g,[38,-110,52,-126,56,-150,59,-119,46,-105],'#201c15');
  for(let i=0;i<42;i++)ellipse(g,r(-65,66),r(-37,44),r(.32,3),r(.3,1.81),'#c2a56e6f');
  g.restore();
  silk(g,W,H);
}

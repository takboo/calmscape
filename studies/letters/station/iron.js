import {abs,min,max,exp,clamp,lerp,noise,rng,blend,ink,rect,poly,line,quad,haze,ellipse,grad,vertical,glint} from '../atelier.js';
import {cedar,copse} from './grove.js';

export function way(L){
  const {track,focus,u,H,hy}=L;
  // Lateral offsets are normal to the curve on the ground, in metres.
  function p(s,d,h=0){
    const x=track(.5335,d)[0];
    const dx=(x-L.vx-d*(track(.5335,d+.5)[0]-track(.5335,d-.5)[0]))/focus;
    const off=s/Math.hypot(1,dx),perspective=1/(1-d*off*dx/focus);
    return [L.vx+(x-L.vx+off*d)*perspective,hy+(L.rail-h)*d*perspective];
  }
  const far=16*u,near=(H-hy)/1.82+45;
  function strip(a,b,h1,h2,start=far,end=near){
    const pts=[];
    for(let d=start;d<end;d+=2)pts.push(...p(a,d,h1));
    pts.push(...p(a,end,h1));
    for(let d=end;d>start;d-=2)pts.push(...p(b,d,h2));
    pts.push(...p(b,start,h2));
    return pts;
  }
  return {p,strip,far,near};
}

function bed(g,L,road,r){
  const {W,H,vx,hy,sunX,rail,k,u,edge}=L,{p,strip,far,near}=road;
  poly(g,strip(-2,2.44,-.21,-.21),vertical(g,hy+35*k,H,'#8a795d','#554f49','#343336','#302d2f'));
  const palettes=['#484651','#777270','#584f49','#3b393a','#5a534a','#827569','#62616a','#413d41'];
  for(let i=0;i<15900;i++){
    const d=lerp(far,near,r()**1.3),s=r(-2,2.37);
    const [x,y]=p(s,d,-.207);
    if(x>W+10||y>H+8||x<vx+edge*(y-hy)/L.eye-6)continue;
    const w=r(.016,.068)*d,h=w*r(.23,.62);
    const c=blend(r.pick(palettes),'#d1b47c',.32*exp(-abs(x-sunX)/(210*u)));
    const a=noise(x*.018,y*.035)*14+r(-11,7);
    poly(g,[x-w,y,x-.4*w,y-h,x+.51*w,y-.73*h,x+w,y+h*.28,x+.46*w,y+h,x-w*.57,y+.84*h],ink(c,a-8));
    poly(g,[x-w,y,x-.4*w,y-h,x+.51*w,y-.73*h,x+.16*w,y+.06*h,x-w*.69,y+.36*h],ink(c,a+r(10,38)));
    if(r()<.13)line(g,[x-w*.77,y-h*.51,x-w*.17,y-h],ink('#e5d5bb',0,r(.25,.82)),max(.48,h*.14));
  }
}
function sleepers(g,L,{p,far,near},r){
  const {focus,k}=L;
  for(let z=focus/far;z>focus/near;z-=.685){
    const d=focus/z;
    const farZ=focus/(z+.116),nearZ=focus/(z-.116),w=r(1.03,1.12);
    const A=p(-w,farZ,-.142),B=p(w,farZ,-.142),C=p(w,nearZ,-.142),D=p(-w,nearZ,-.142);
    const tint=r(-12,12);
    poly(g,[...D,...C,...p(w,nearZ,-.215),...p(-w,nearZ,-.215)],'#201e21');
    poly(g,[...A,...B,...C,...D],grad(g,A[0],A[1],B[0],B[1],ink('#443936',tint),'#594e45',ink('#423936',tint),'#514039'));
    line(g,[...D,...C],'#b6895b91',max(.56,d*.008));
    for(let j=0;j<23;j++){
      const a=r(-w,w-.25),b=min(a+r(.16,1.2),w),dd=lerp(farZ,nearZ,r());
      line(g,[...p(a,dd,-.142),...p(b,dd,-.142)],r.pick(['#291b2177','#cf916a42','#17182677','#9b8b7656']),max(.5,d*r(.002,.011)));
    }
    for(const s of [-.5335,.5335]){
      poly(g,[...p(s-.176,farZ,-.126),...p(s+.16,farZ,-.126),...p(s+.16,nearZ,-.126),...p(s-.176,nearZ,-.126)],'#282329');
      for(const sign of [-1,1]){
        const t=s+.115*sign;
        const [x,y]=p(t,d,-.12),a=.027*d;
        rect(g,x-a,y-a,a*2,a*1.42,'#393235');
        ellipse(g,x,y-a,a,.54*a,'#9f7862');
        line(g,[x-a,y-a,x-a*.21,y-a*1.38],'#f8cd9490',max(.5,a*.19));
      }
    }
  }
}
function bands(g,L,road,r){
  const {H,hy,sunX,k,u}=L,{p,strip,far,near}=road;
  for(const s of [-.5335,.5335]){
    for(const [a,b,h,j,col] of [
      [-.095,.17,-.146,-.14,'#1d1c22bb'],[-.07,.067,-.137,-.123,'#483737'],[-.064,.01,-.116,-.116,'#a57955'],
      [-.009,-.009,-.116,-.045,'#4e3130'],[-.009,-.033,-.045,-.035,'#34262a'],[-.033,-.033,-.035,-.004,'#806450']
    ])poly(g,strip(s+a,s+b,h,j),col);
    const surface=vertical(g,hy+26*k,H,'#fff4bd',[.13,'#c99a72'],[.32,'#ffe5b2'],[.61,'#acb9b2'],'#b6b7ae');
    poly(g,strip(s-.033,s+.033,0,0),surface);
    poly(g,strip(s-.032,s-.019,.003,.003),'#fffbd2de');
    poly(g,strip(s+.022,s+.034,.001,.001),'#343241b8');
    for(let j=0;j<355;j++){
      const d=r(far,near),a=s+r(-.031,.021);
      line(g,[...p(a,d),...p(a+.001,d+d*r(.005,.038))],r.pick(['#ffeabea5','#65463660','#ffffff86']),max(.33,d*.0024));
    }
    const at=s>0?99:144;
    const [x,y]=p(s,at*u);
    haze(g,x,y,22*k,37*k,'#ffb642',.53,.28,-.83);
    line(g,[...p(s,(at-15)*u),...p(s,(at+16)*u)],'#fff3af',2.2*k);
    glint(g,x,y,4.1*k);
  }
}
export function rails(g,L){
  const road=way(L),r=rng(2935);
  bed(g,L,road,r);sleepers(g,L,road,r);bands(g,L,road,r);
}


function signal(g,x,y,d,clear){
  g.save();g.translate(x,y);g.scale(d/75,d/75);
  rect(g,-15,-17,32,18,'#47413b');rect(g,-15,-20,33,5,'#ccbda0');
  rect(g,-4,-173,9,155,grad(g,-4,0,5,0,'#38312d','#978565','#e6c898','#706252'));
  for(let i=0;i<4;i++)rect(g,-4,-28-i*19,9,9,i%2?'#e7ac49':'#353131');
  line(g,[-17,-133,-17,-18],'#352d29',2);
  for(let i=0;i<11;i++)line(g,[-19,-26-i*10,-4,-26-i*10],'#605448',1.9);
  g.beginPath();g.roundRect(-18,-199,36,78,16);
  g.fillStyle=grad(g,-18,0,18,0,'#3f3934','#242324','#191f24','#9f8256');g.fill();
  g.strokeStyle='#d9b179';g.lineWidth=1.3;g.stroke();
  for(const z of [-180,-159,-138]){
    ellipse(g,-2,z,10,9.8,'#10191b');
    ellipse(g,-2,z,7,6.8,'#2f3a39');
    poly(g,[-15,z-1,-13,z-12,-4,z-14,5,z-10,9,z-5,-8,z-7],'#171b20');
  }
  const z=clear?-137:-179;
  haze(g,-2,z,37,36,clear?'#34fb91':'#fa4319',.7,.18);
  ellipse(g,-2,z,6.6,6.1,clear?'#22cd83':'#ff5021');
  ellipse(g,-2,z,4.6,4.7,clear?'#7dffd6':'#ffb358');
  glint(g,-3,z,2.9,'#fff7bd');g.restore();
}
function post(g,x,y,d,r){
  const h=d*5.96,a=d*.066,tilt=r(-.022,.015)*h;
  const top=y-h;
  const mat=grad(g,x-a+tilt*.6,0,x+a,0,'#efc891','#95775f','#534337','#2b2928');
  poly(g,[x-a*1.22,y,x+tilt-a,top,x+tilt+a,top,x+a*1.22,y],mat);
  for(let i=0;i<24;i++){
    const z=r(),z1=clamp(z+r(.04,.37)),o=a*r(-1,.9);
    line(g,[x+tilt*z+o,y-h*z,x+tilt*z1+o,y-h*z1],i%2?'#241f2683':'#f6cb8649',r(.45,1.3));
  }
  let anchors=[];
  for(let i=0;i<2;i++){
    const y1=top+d*(.17+.45*i),cx=x+tilt*(y-y1)/h,span=d*(i?.51:.72);
    rect(g,cx-span,y1,span*2,d*.068,'#45392f');
    line(g,[cx-span,y1,cx+span,y1],'#f9d493',max(.76,d*.014));
    line(g,[cx-span*.69,y1+1,cx,y1+d*.4,cx+span*.71,y1+1],'#393432',d*.028);
    for(const s of i?[-.85,.83]:[-.91,-.5,.51,.93]){
      const u=cx+s*span;
      rect(g,u-.011*d,y1-.09*d,.022*d,d*.13,'#362e2b');
      for(let n=0;n<3;n++)ellipse(g,u,y1-(.082+n*.028)*d,d*(.052-.006*n),d*.024,n===2?'#eadbaf':'#415556');
      anchors.push([u,y1-.136*d]);
    }
  }
  for(let i=0;i<12;i++){
    const cy=top+d*(.46+i*.36),u=x+tilt*(y-cy)/h;
    rect(g,u-a*1.22,cy,2.44*a,d*.024,'#312c2c');
    if(i%3===0)rect(g,u-a,cy+.024*d,1.9*a,d*.011,'#dcbd85');
  }
  rect(g,x-a*1.26,y-d*.98,2.5*a,d*.91,'#383233');
  for(let n=0;n<3;n++)rect(g,x-a*1.26,y-d*(.32+n*.25),2.6*a,d*.106,'#dfa74e');
  return anchors;
}
export function lineSide(g,L){
  const {W,H,u,k,hy,sunX,vx,q}=L,road=way(L),{p}=road,r=rng(1234);
  // Trees at the far bend hide the continuation of the line.
  const end=p(.1,road.far);
  for(let i=0;i<26;i++){
    const x=end[0]+r(-113,123)*u,y=end[1]+r(-11,9)*u;
    const sz=r(12,43)*u;
    copse(g,x,y,sz,sz*.43,r,'#485340','#778757','#c5be6c',1,.57);
  }
  for(let i=0;i<19;i++){
    const x=end[0]+r(-122,42)*u,y=end[1]+r(-9,7)*u;
    const h=r(13,67)*k;
    cedar(g,x,y,h,.17*h,r,'#335153','#576c48','#9f9d52',1);
  }
  for(let i=0;i<83;i++){
    const d=r(24,112)*u,[x,y]=p(-r(1.42,3.6),d,-.16);
    const sz=d*r(.11,.54);copse(g,x,y,sz,sz*.66,r,'#1f3734','#586c38','#c7b558',1,.65);
  }
  haze(g,end[0]+24*u,end[1]-21*k,265*u,106*k,'#ffe3a3',.63,.63);
  const poles=[];
  for(const n of [33,57,121,244,436]){
    const d=n*u,[x,y]=p(2.68,d,-.1);
    const nodes=x<W*1.075?post(g,x,y,d*.87,r):[0,1,2,3,4,5].map((i)=>[x+[-.58,-.32,.32,.58,-.39,.39][i]*d,y-d*(i<4?5.16:4.76)]);
    if(poles.length){
      const prev=poles.at(-1);
      for(let j=0;j<nodes.length;j++){
        const [ax,ay]=prev[j],[bx,by]=nodes[j];
        const sag=(j<4?.166:.212)*abs(bx-ax)+d*(.025+.003*j);
        const tone=n<=63?'#4b4036bd':'#292728e5',w=clamp(d*.0106,.58,2.3);
        quad(g,ax,ay,(ax+bx)/2,(ay+by)/2+sag,bx,by,tone,w);
        if(n>=113)quad(g,ax,ay-w*.83,(ax+bx)/2,(ay+by)/2+sag-w*.83,bx,by-w*.83,'#ffdc9965',w*.5);
      }
    }
    poles.push(nodes);
    if(x>W*1.05)break;
  }
}
export function beacon(g,L,clear=false){
  const d=(L.q>.52?93:96)*L.u;
  const [sx,sy]=way(L).p(1.67,d,-.1);
  signal(g,sx,sy,d*.94,clear);
}
export function wayside(g,L){
  const {q,u,sunX,hy,k}=L,{p}=way(L);
  const [x,y]=p(-1.36,45*u,-.13);
  rect(g,x-2*k,y-39*k,3.4*k,37*k,'#503f30');
  poly(g,[x-9*k,y-39*k,x,y-50*k,x+9*k,y-39*k,x,y-28*k],'#f9cc60','#372d26',1.7*k);
  line(g,[x-4*k,y-38*k,x+3*k,y-41*k],'#59472d',2*k);
  haze(g,sunX-32*u,hy-63*k,252*u,193*k,'#ffe498',.21,.3);
}

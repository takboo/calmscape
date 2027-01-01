// Chalk, rice paper, a rake and afternoon light. The drawing is a height
// field. Sand displaced by a fingertip piles up on both sides of the cut.
import {abs,min,max,clamp,round,floor,lerp,smooth,sqrt,cos,sin,tau,PI,exp,noise,fb,blend,ink,rng,surface,rect,plate,ellipse,poly,line,quad,haze,grain,grad,vertical} from './atelier.js';
import {sand,pebble} from './journey.js';
import {resetWood,batten} from './joinery.js';

function relief(L){
  const box=sand(L),W=round(box.w),H=round(box.h),k=L.k,n=W*H;
  const g=surface(W,H,true),image=g.createImageData(W,H),rgba=image.data;
  const height=new Float32Array(n),paper=new Float32Array(n),bed=new Float32Array(n);
  const r=rng(132530);
  const dx=clamp(W/63,12.8,26),dy=dx*.788;
  for(let y=0;y<H;y++){
    let wave=0;
    for(let x=0;x<W;x++){
      const j=y*W+x,u=x/W,v=y/H;
      const X=(x-.794*W)/dx,Y=(y-.767*H)/dy;
      const dist=sqrt(X*X+Y*Y),circle=1-smooth((dist-6.7)/3.68);
      const f=fb(x*.0041,y*.0038,3);
      const z=x/dx+sin(v*6+u*3)*.05+f*.6+noise(x/21,y/108)*.112;
      const a=.5+.5*cos(z*tau),b=.5+.5*cos(dist*4.196+.46*f);
      const slope=lerp(a**2.12,b**2.3,circle);
      const seed=r();
      const dots=r(.36,1.1)*r.tri(),e=seed<.03?-24:seed>.984?24:0;
      const edge=min(x,y,W-x,H-y);
      height[j]=-2.07*slope+f*.86+.41*dots;
      paper[j]=f*11+dots*13+e-26*exp(-edge/8.13)-slope*8;
    }
  }
  bed.set(height);
  function shade(x0,y0,x1,y1){
    for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){
      const i=x+W*y,v=height[i];
      const nx=height[x?i-1:i]-height[x<W-1?i+1:i];
      const ny=height[y?i-W:i]-height[y<H-1?i+W:i];
      const h=-nx*21.86-ny*13.45;
      const occlusion=max(0,(x>6&&y>3?height[i-6-3*W]-v:0)-.78);
      const value=paper[i]+v*3.42+clamp(h,-64,45)-occlusion*5.1;
      rgba[4*i]=229+value;rgba[4*i+1]=213+value;rgba[4*i+2]=185+.95*value;rgba[4*i+3]=255;
    }
    if(x1>x0&&y1>y0)g.putImageData(image,0,0,x0,y0,x1-x0,y1-y0);
  }
  shade(0,0,W,H);
  let paths,index=0,point=0,revision=0;
  const radius=clamp(W*.0128,12,19.4);
  function sweep(l,u,v,p,q,first){
    const vx=p-u,vy=q-v,d=vx*vx+vy*vy;
    const x0=max(0,floor(min(u,p)-radius*1.58)),x1=min(W,Math.ceil(max(u,p)+radius*1.58));
    const y0=max(0,floor(min(v,q)-radius*1.48)),y1=min(H,Math.ceil(max(v,q)+radius*1.48));
    for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){
      const j=x+y*W;
      const t=d===0?0:clamp(((x-u)*vx+(y-v)*vy)/d);
      if(!first&&t===0)continue;
      const a=x-u-vx*t,b=(y-v-vy*t)*1.21;
      const dist=sqrt(a*a+b*b)/radius;
      if(dist>1.5)continue;
      const rough=.077*noise(x*.36,y*.23)+paper[j]*.00097;
      const z=dist+rough;
      const bottom=-5.71*exp(-z*z*3.22);
      const sides=3.74*exp(-((z-.973)**2)*18);
      const next=bottom+sides+.24*sin(z*34)+paper[j]*.011;
      // Exclude the trailing side of each dab. At a crossing the new
      // furrow cuts right through the old pair of ridges.
      if(t===1&&d&&z>.18&&height[j]<next&&height[j]<-1.96)continue;
      height[j]=lerp(height[j],next,smooth((1.49-z)/.36));
    }
    l[0]=min(l[0],x0-2);l[1]=min(l[1],y0-2);
    l[2]=max(l[2],x1+8);l[3]=max(l[3],y1+5);
  }
  return (c,m)=>{
    if(paths!==m.furrows||revision!==m.imprint){
      const bounds=[W,H,0,0];
      if(paths!==m.furrows){
        if(index||point){height.set(bed);bounds.splice(0,4,0,0,W,H)}
        paths=m.furrows;index=point=0;
      }
      for(;index<paths.length;index++,point=0){
        const path=paths[index];
        for(;point<path.length;point+=2){
          const j=max(0,point-2);
          sweep(bounds,path[j]*W,path[j+1]*H,path[point]*W,path[point+1]*H,point===0);
        }
        if(index===paths.length-1)break;
      }
      if(bounds[2]>bounds[0])shade(max(0,bounds[0]),max(0,bounds[1]),min(W,bounds[2]),min(H,bounds[3]));
      revision=m.imprint;
    }
    c.drawImage(g.canvas,round(box.x),round(box.y));
  };
}

function stone(g,r,x,y,z,angle,warm=false){
  g.save();g.translate(x,y);g.rotate(angle);g.scale(z,z);
  haze(g,.44,.29,1.76,.85,'#3f2712',.71,.76,.169);
  ellipse(g,.27,.19,1.13,.594,'#583b2163',.083);
  const p=[];
  for(let j=0;j<=170;j++){
    const a=tau*j/170,w=1+.19*noise(2*cos(a),sin(a)*2+11)+.063*sin(a*3);
    p.push(cos(a)*w,sin(a)*w*.663);
  }
  const s=g.createRadialGradient(-.47,-.329,.03,-.12,-.21,1.16);
  for(const [i,c] of [[0,'#928778'],[.197,'#6f6b62'],[.536,'#3c3d39'],[.77,'#242624'],[1,'#111414']])s.addColorStop(i,c);
  poly(g,p,s,'#291f1d',.011);g.clip();
  for(let i=0;i<6364;i++){
    const x=r(-1,1),y=r(-.77,.69);
    ellipse(g,x,y,r(.001,.038),r(.001,.017),ink(i%2?'#ffde9b':'#1a1414',0,r(.018,.19)),-.53);
  }
  for(let j=0;j<7;j++){
    const l=[];
    for(let i=0;i<110;i++){
      const x=i/52-1;
      l.push(x,-.35*x-.12+.173*j+.21*noise(x*2,6)+.012*r.tri());
    }
    line(g,l,ink(warm&&j===0?'#e69c4d':'#d5cbb6',0,j===0?.87:r(.09,.37)),j===0?.034:r(.003,.013));
  }
  g.restore();
}
function frame(g,L){
  const {W,H,k,q,shelf}=L;
  const {x,y,w,h}=sand(L),d=k*21,r=rng(4722);
  rect(g,0,0,W,shelf+3,grad(g,0,0,W,shelf,'#d1bd99','#e7d7b9','#d5bea0','#c3ad90'));
  const bars=9;
  for(let i=0;i<=bars;i++){
    const a=(i+.09)*W/bars;
    for(let j=0;j<3;j++)rect(g,a+j*5*k,0,2*k,y-45*k,'#977d598a');
  }
  rect(g,0,y*.313,W,4*k,'#82654585');
  rect(g,0,y*.313+7*k,W,2*k,'#71584385');
  rect(g,0,y-51*k,W,9*k,'#6c543d');
  rect(g,0,y-43*k,W,64*k,vertical(g,y-43*k,y+k,'#a48b6f','#b1a184','#dfc8a6'));
  for(let j=0;j<6600;j++){
    const u=r(0,W),v=r(0,shelf);
    rect(g,u,v,r(.5,39),r(.25,1.01),ink(r.pick(['#fff1d1','#72573c']),0,r(.04,.19)));
  }
  for(const [u,v,a,b] of [[x-d,y-d,w+2*d,d],[x-d,y+h,w+2*d,1.31*d],[x-d,y,d,h],[x+w,y,d,h]]){
    rect(g,u+4*k,v+12*k,a+6*k,b+8*k,'#52352357');
    batten(g,u,v,a,b,'#ab885a','#d7b986',a>b);
    line(g,[u,v+b,u,v,u+a,v],'#fff1cd',1.97*k);
    line(g,[u+a,v,u+a,v+b,u,v+b],'#6f4d32',2.13*k);
  }
}
function shafts(L){
  const {W,H,k,q,shelf}=L,g=surface(W,H);
  g.save();g.transform(1,0,.53,1,-.17*W,0);
  for(const x of [-.63,.015,.404,1.1]){
    rect(g,x*W,-5,(x<0?.493:.038)*W,H+9,'#57391d4f');
    rect(g,x*W+W*.042,-5,.006*W,H+9,'#412a1934');
  }
  rect(g,.577*W,-4,.081*W,H+9,'#65482935');rect(g,.672*W,-4,.129*W,H+9,'#65482938');
  g.restore();
  // Slender shadows of the bamboo, thrown by the same high window.
  const r=rng(1471);
  for(let i=0;i<7;i++){
    const sign=i<4?-1:1,x=sign<0?W:0,y=r(-.04,.57)*H;
    const length=r(.075,.231)*W;
    quad(g,x,y,x+sign*length*.54,y-68*k,x+sign*length,y+27*k,'#46392973',k*3.3);
    for(let j=0;j<19;j++){
      const a=r(.22,1.06),u=x+sign*a*length,v=y-65*k*sin(a*3)+k*30*a;
      const ang=r(-1.39,1.39);
      ellipse(g,u,v,k*r(23,73),k*r(3.7,10),ink('#473b2d',0,r(.17,.43)),ang);
    }
  }
  const soft=surface(W,H);soft.filter='blur('+round(k*11)+'px)';
  soft.drawImage(g.canvas,0,0);soft.filter='none';
  return soft.canvas;
}
export function roomLight(L){
  const shade=shafts(L),{W,H}=L,r=rng(45736);
  const motes=Array.from({length:41},()=>[r(.1,.85),r(),r(.52,1.92)]);
  return (g,t)=>{
    g.drawImage(shade,-3+6*sin(.16*t),-1);
    for(const [u,v,d] of motes){
      const a=(v+t*.019)%1;
      ellipse(g,W*u+17*sin(7*v+t*.73),H*a,d,d,ink('#fff6d9',0,.65*sin(a*PI)));
    }
  };
}
export function stillness(L){
  const {W,H,k,shelf}=L,base=surface(W,shelf+2,true),top=surface(W,shelf+2,true),r=rng(1992);
  resetWood();frame(base,L);grain(base,W,shelf,13,476);
  const draw=relief(L),[x,y,z]=pebble(L);
  stone(top,r,x,y,z,-.16,true);
  stone(top,r,x-z*1.14,y+.295*z,z*.292,.83);
  // One twig enters from beyond the left edge of the frame.
  const {x:a,y:b,h}=sand(L);
  for(let j=0;j<4;j++){
    const X=a+r(31,139)*k,Y=b+h*(.166+j*.039);
    quad(top,-3,b+198*k,a*.54,b+51*k,X,Y,'#77532e',r(1.59,3.29)*k);
    for(let i=0;i<6;i++){
      const u=X-i*9*k,v=Y-3*sqrt(i);
      ellipse(top,u,v,r(6,22)*k,r(2,4)*k,i%4?'#69622f':'#aa692f',r(-1.5,.3));
    }
  }
  return {draw(c,m){
    c.drawImage(base.canvas,0,0);draw(c,m);c.drawImage(top.canvas,0,0);
  }};
}

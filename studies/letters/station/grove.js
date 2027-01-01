import {sin,cos,tau,abs,max,round,sqrt,exp,clamp,lerp,smooth,noise,rng,blend,ink,poly,line,haze,ellipse,grad,vertical} from '../atelier.js';

export function cedar(g,x,y,h,w,r,shade,mid,sun,dir=-1){
  const lean=r(-.055,.055)*h,top=x+lean,boughs=round(clamp(h/6+11,13,47));
  const bark=blend(shade,'#73503d',.35);
  line(g,[x,y,top,y-h],ink(bark),max(.63,h*.013));
  if(h>=86)line(g,[x+dir*h*.004,y,top,y-h*.96],ink(sun,-28,.5),h*.004);
  const start=r(.65,.96);
  const col=blend(shade,mid,r(.12,.38));
  for(let j=0;j<boughs;j++){
    const u=(j+r(0,.9))/boughs,t=u*start;
    const xc=lerp(top,x,t),yc=y-h+h*t;
    const radius=w*powCrown(u)*r(.79,1.09);
    for(const s of [-1,1]){
      const dx=s*radius*r(.52,1.11),drop=abs(dx)*r(.31,1.05),tip=yc+drop*r(.3,1.15);
      const c1=s===dir?blend(mid,sun,r(.1,.64)*(1-.57*u)):blend(col,mid,r(0,.48));
      const p=[xc-s*.7,yc-h*.036,xc+dx*.28,yc+h*.018,xc+.78*dx,yc+drop*.85,xc+dx,tip];
      for(let n=5;n>0;n--)p.push(xc+dx*(n/6+r(-.05,.07)),yc+drop*n/6+h*r(.024,.11)*(1-n/6));
      poly(g,p,ink(blend(col,c1,r(.12,.85))));
      if(h<61)continue;
      const size=clamp(h/23,2,9);
      for(let k=0;k<5;k++){
        const a=r(.17,1),px=xc+dx*a,py=yc+lerp(drop,tip-yc,a)*a;
        const n=size*r(.17,.92),v=r(-.42,.79);
        poly(g,[px-s*n,py-n*.36,px+s*n*1.2,py-n*v,px,py+n*.46,px-s*n*.98,py+n*.81],
          ink(c1,r(-7,9),r(.24,.88)));
      }
      if(h>143&&s===dir){
        const a=xc+dx;
        for(let k=0;k<9;k++){
          const px=a+r(-size,size),py=tip+r(-size,size);
          line(g,[px,py,px+s*r(.3,1.15)*size,py-r(-1,4)],ink(sun,r(-30,11),r(.14,.56)),r(.5,1.35));
        }
      }
    }
  }
}
const powCrown=u=>.057+Math.pow(u,.7)*(.72+.3*sin(u*2.7));

// Rounded broadleaf clouds, with small light-facing clusters instead of a circle.
export function copse(g,x,y,rx,ry,r,base,mid,sun,dir,detail=1){
  const p=[];
  for(let j=0;j<29;j++){
    const a=j/29*tau,c=r(.76,1.03);
    p.push(x+rx*c*cos(a),y+ry*c*sin(a));
  }
  poly(g,p,grad(g,x+.35*dir*rx,y-ry,x-.4*dir*rx,y+ry,ink(mid),ink(base)));
  const count=round((17+rx*.33)*detail);
  for(let j=0;j<count;j++){
    const phi=r(0,tau),a=sqrt(r()),u=cos(phi)*a,v=sin(phi)*a;
    const cx=x+rx*u,cy=y+ry*v,q=r(.1,.29);
    const l=clamp((u*dir*.52-v*.88)*.69+.32+r(-.22,.24));
    const c=blend(base,mid,l);
    const glow=clamp((l-.48)*1.55);
    const cluster=blend(c,sun,glow*r(.14,.8));
    ellipse(g,cx,cy,rx*q,ry*q*.84,ink(cluster,0,.83),phi*.2);
    for(let i=0;i<9;i++){
      const dx=r(-1,1),dy=r(-1,1),light=glow*clamp(.75-dy*.56+dir*dx*.2);
      const col=blend(cluster,sun,light*r(.12,.7));
      ellipse(g,cx+dx*q*rx,cy+dy*q*ry,rx*q*r(.1,.6),ry*q*r(.12,.42),ink(col,r(-7,7),r(.45,.95)),r(-.9,.9));
    }
  }
}

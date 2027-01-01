import {abs,sin,cos,tau,clamp,smooth,max,rng,fb,ink,rect,ellipse,poly,vertical,haze} from './atelier.js';
import {arrival} from './weather.js';

const marine=[
  ['#6986a3','#395a7c','#142e51','#112540','#b7c6d8'],
  ['#e8cdac','#839ca0','#2f6575','#23465c','#fff6d5'],
  ['#93c6ce','#208cb5','#24679e','#303f84','#fff8c1']
];

// The apparent height of each row increases towards the eye. Carry the
// colour of the sky down into the darker backs of the waves.
export function water(g,W,y,h,mode,seed){
  const r=rng(seed),[top,mid,deep,dark,light]=marine[mode];
  rect(g,0,y-1,W,h+3,vertical(g,y,y+h,top,[.24,mid],deep));
  const many=mode===2?12300:9000;
  for(let i=0;i<many;i++){
    const u=r(),v=u**1.47,x=r(-10,W+10),b=y+h*v;
    const wave=sin(17*v+x*.008+fb(x/81,v*11,3))*cos(20*v-x*.002);
    const w=r(3,34)*(.31+1.17*u),a=r(.27,2.36)*(.36+1.63*u);
    const bright=r()+.18*wave>.61;
    const c=ink(bright?light:dark,r(-12,12),r(.028,mode===2?.36:.22)*(.58+.71*u));
    if(mode===2){
      ellipse(g,x,b,w*.35,a*.86,c,r(-.36,.3));
    }else{
      const m=r(-1,1)*a;
      poly(g,[x-w,b,x-w*.44,b-.35*a,x,b-.72*a+m,x+w*.28,b-a*.24+m,x+w,b-a*.11,x+.25*w,b+.41*a+m,x-.35*w,b+.42*a],c);
    }
  }
}

// Each light casts a broken path that broadens toward the viewer. Much of
// its colour belongs to the still paint. The tiny ripples change underneath.
export function pathway(g,x,y,h,w,c,power,seed,day=false){
  const r=rng(seed),strokes=[];
  haze(g,x,y+h*.44,w*1.55,h*.81,c,.16*power,.34);
  for(let i=0;i<260;i++){
    const v=r()**1.5,b=y+v*h,a=r.tri(),u=x+a*w*(.17+.81*v);
    const l=(.27+.99*v)*r(2,17),d=(.39+v)*r(.35,2.56);
    const alpha=clamp((.69-abs(a)*.28)*power*r(.23,1.55)*(1-.49*v));
    ellipse(g,u,b,l,d,ink(c,0,alpha*.61),r(-.15,.12));
    if(i%2===0)strokes.push([u,b,l,d,r(0,tau),r(1.24,2.94),alpha]);
  }
  return (g,t,bright=1)=>{
    for(const [u,b,l,d,phi,speed,alpha] of strokes){
      const a=phi+speed*t,v=sin(a);
      if(v<-.23)continue;
      const k=smooth((v+.23)*.9),dx=l*(.48*cos(.78*a)+.13*cos(a*1.43));
      const dy=cos(a)*d;
      ellipse(g,u+dx,b+dy,l*(.21+.88*k),d*(.37+.81*k),ink(c,day?26:12,alpha*k*bright),.066*cos(phi));
    }
  };
}

export function ripples(W,y,h,mode){
  const r=rng(82237),[,,,dark,light]=marine[mode],waves=[];
  for(let i=0;i<(mode===2?1380:860);i++){
    const u=r(),d=r(.018,1)**1.17;
    waves.push({u,d,x:u*W,b:y+d*h,delay:arrival(u,d),phase:r(0,tau),rate:r(1.17,3.27),
      l:r(2,22)*(.32+1.16*d),amp:r(.45,2.8)*(.22+d),alpha:r(.11,.64),shine:r()<.61});
  }
  return (g,t,air)=>{
    for(const {x,b,d,phase,delay,l,rate,amp,alpha,shine} of waves){
      const gust=air?.gust(delay)??0,j=phase+t*rate,v=sin(j);
      if(v<.18&&gust<.12)continue;
      const u=x+l*(cos(j*.66)*.38+sin(t*.72+phase)*.61);
      const z=b+amp*(v+.53*sin(j*1.27))+d*(1.48*sin(t*.79+x*.018+5*d)+cos(t*.98+x*.028));
      const a=alpha*max(0,v-.18)*(.64+d*.35)+gust*.37;
      const c=shine?light:dark;
      if(mode===2){
        const p=air.gust(delay+.28);
        if(p>.08)ellipse(g,u,z+2,l*2.45,amp*3,ink('#113872',0,.36*p),-.045);
        ellipse(g,u,z,l*(.61+gust*.49),amp*(.77+gust),ink(shine&&gust>.23?'#ffffdb':c,0,a*1.33),-.11+.14*cos(j*.6));
      }else{
        const w=l*(.38+.6*v);
        ellipse(g,u,z,w,amp*.65,ink(c,0,a*(shine?.38:.61)),.049*cos(j*.6));
      }
    }
  };
}

// A moving reflection is sliced horizontally. Consecutive rows sample
// different heights of the reflected hull, not a second upside-down vessel.
export function reflection(g,img,x,y,w,h,t,saturation,seed){
  const r=rng(seed);
  g.save();
  for(let i=0;i<56;i++){
    const v=i/56,z=v*v,a=(.64+.36*sin(i*12.33+t*2))*saturation*(1-.88*z);
    const row=clamp(img.height*(.96-z*.79+.023*sin(i*2.2+t)),0,img.height-4);
    const u=sin(i*1.92+2*t)+.49*sin(i*.4+1.3*t);
    const dh=h*(.012+.035*v);
    g.globalAlpha=a;
    g.drawImage(img,0,row,img.width,3,x-w*.5+u*w*(.012+.071*z),y+z*h+r(-.6,.6),w,dh);
  }
  g.restore();
}

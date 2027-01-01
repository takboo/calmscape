import {abs,sin,cos,tau,clamp,lerp,round,floor,max,min,noise,fb,rng,blend,ink,rect,ellipse,poly,line,vertical,surface,haze} from './atelier.js';

// Wet-on-wet pigment. A low-frequency displacement of the paper and two
// differently stretched octaves break up both cloud banks and thin washes.
export function wash(g,x,y,w,h,seed,color,amount,stretch=1){
  const m=surface(Math.ceil(w/2),Math.ceil(h/2));
  const W=m.canvas.width,H=m.canvas.height,p=m.createImageData(W,H);
  const [red,green,blue]=blend(color,color,0);
  for(let j=0,i=0;j<H;j++)for(let a=0;a<W;a++){
    const u=(a+.1*j)/92,v=j*stretch/92;
    const q=fb(u+seed,v+noise(u,v)*.44,5);
    p.data[i++]=red;p.data[i++]=green;p.data[i++]=blue;
    p.data[i++]=amount*255*clamp(.4+q*1.17);
  }
  m.putImageData(p,0,0);g.drawImage(m.canvas,x,y,w,h);
}

// Press the brush into the local paint. Keep the edge of a dab and a much
// finer dry line picked up by one or two of its bristles.
export function broken(g,x,y,w,h,seed,n,reach,width,tone,lean=0){
  const X=max(0,floor(x)),Y=max(0,floor(y)),W=min(g.canvas.width-X,round(w)),H=min(g.canvas.height-Y,round(h));
  if(W<=0||H<=0)return;
  const p=g.getImageData(X,Y,W,H).data,r=rng(seed);
  g.save();g.lineCap='round';
  for(let i=0;i<n;i++){
    const a=floor(r(0,W)),b=floor(r(0,H)),o=(a+b*W)*4;
    if(!p[o+3])continue;
    const v=r(-tone,tone),c=[p[o]+v,p[o+1]+v,p[o+2]+v];
    const l=reach*r(.17,1.2),s=width*r(.19,1.26),u=X+a,z=Y+b;
    const angle=lean+.22*noise(u*.018,z*.018)+r(-.12,.12);
    const dx=cos(angle)*l,dy=sin(angle)*l;
    line(g,[u-dx*.52,z-dy*.52,u+dx*.5,z+dy*.5],ink(c,0,r(.14,.59)),s);
    if(i%4===0)line(g,[u-dx*.32,z-dy*.32-s*.4,u+dx*.63,z+dy*.63-s*.4],ink(c,tone,.42),s*.18);
  }
  g.restore();
}

export function cloud(g,r,x,y,w,h,light,dark,opacity){
  for(let i=0;i<130;i++){
    const u=r(-1,1),z=r(.12,1)*(1-u*u),a=r(.04,.24)*w,b=r(.15,.48)*h;
    const v=(.41-z)*h+sin(u*5)*h*.12;
    haze(g,x+u*w,y+v,a,b,mixCloud(v/h),opacity*r(.34,.95),.72,r(-.35,.18));
  }
  function mixCloud(f){return blend(light,dark,clamp(f+.46))}
}

export function range(g,W,base,points,depth,dark,light,seed,rough=.08){
  const edge=[],r=rng(seed),body=[];
  for(let x=-4,j=0;x<=W+4;x+=2){
    const u=x/W;
    if(j<points.length-2&&points[j+1][0]<u)j++;
    const [a,b]=points[j],[c,d]=points[j+1];
    const curve=lerp(b,d,clamp((u-a)/(c-a)));
    const y=base-depth*(curve+rough*(fb(x/127,seed)+.39*fb(x/28,seed+3)));
    edge.push(y);body.push(x,min(y,base));
  }
  g.save();
  poly(g,[-5,base,...body,W+5,base],vertical(g,base-depth,base,dark,light));g.clip();
  for(let i=0;i<1200;i++){
    const x=r(-19,W+19),y=lerp(edge[clamp(round(x*.5)+2,0,edge.length-1)],base,r());
    ellipse(g,x,y,r(2,23),r(.3,2.6),ink(i%2?dark:light,r(-9,9),r(.035,.24)),.45*sin(8*x/W)+r(-.1,.1));
  }
  g.restore();
  return x=>edge[clamp(round(x*.5)+2,0,edge.length-1)];
}

export function paper(W,H,seed,level){
  const m=surface(319,337,true),r=rng(seed),a=m.createImageData(319,337);
  for(let j=0,k=0;j<337;j++)for(let i=0;i<319;i++){
    const v=(r()+r()-1)*level+sin(i*2.13)*level*.08+cos(j*2.74)*level*.1;
    const c=v>0?247:12;
    a.data[k++]=c;a.data[k++]=v>0?242:15;a.data[k++]=v>0?215:34;a.data[k++]=abs(v);
  }
  m.putImageData(a,0,0);
  const p=m.createPattern(m.canvas,'repeat');
  return g=>rect(g,0,0,W,H,p);
}

export function vignette(g,W,H,c,opacity,fx=.5,fy=.48){
  g.save();g.scale(W,H);
  const v=g.createRadialGradient(fx,fy,.21,fx,fy,.76);
  v.addColorStop(0,ink(c,0,0));v.addColorStop(.60,ink(c,0,.26*opacity));v.addColorStop(1,ink(c,0,opacity));
  rect(g,0,0,1,1,v);g.restore();
}

export function swallow(g,x,y,s,angle,col){
  g.save();g.translate(x,y);g.scale(s,s);g.rotate(angle);
  poly(g,[-13,-5,-5,-4,-1,-1,0,-4,4,-7,11,-8,5,-5,2,-1,1,2,-1,2,-6,-2],col);
  g.restore();
}

export function mark(g,x,y,s,color){
  g.save();g.translate(x,y);g.scale(s,s);g.lineWidth=1.35;
  g.strokeStyle=color;g.beginPath();g.arc(0,0,14,0,tau);g.stroke();
  g.lineWidth=.65;g.beginPath();g.arc(0,0,12,0,tau);g.stroke();
  swallow(g,0,-.5,.72,.03,color);
  for(let i=0;i<2;i++)line(g,[-7,4+i*2.3,-3,3+i*2.3,1,4+i*2.3,5,3+i*2.3,8,4+i*2.3],color,1.1);
  g.restore();
}

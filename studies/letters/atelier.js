// Brushes shared with the 青岚 print. Measurements are in units of the paper.
export const {sin,cos,abs,min,max,round,sqrt,floor,pow,exp,hypot,PI}=Math;
export const tau=PI*2;
export const clamp=(x,l=0,h=1)=>max(l,min(h,x));
export const lerp=(a,b,x)=>a+(b-a)*x;
export const smooth=x=>(x=clamp(x),x*x*(3-2*x));
export function rng(seed){
  let state=seed>>>0;
  const r=(a=0,b=1)=>{
    state=state+0x6d2b79f5|0;
    let t=Math.imul(state^state>>>15,state|1);
    t^=t+Math.imul(t^t>>>7,t|61);
    return a+(b-a)*((t^t>>>14)>>>0)/4294967296;
  };
  r.pick=a=>a[floor(r(0,a.length))];
  r.seed=()=>r(0,4294967296)>>>0;
  r.tri=()=>(r()+r()+r()-1.5)*1.35;
  return r;
}
const random=rng(703175);
const lattice=Float32Array.from({length:65536},()=>random(-1,1));
export function noise(x,y=0){
  const u=floor(x),v=floor(y),a=u&255,b=(u+1)&255,c=(v&255)*256,d=((v+1)&255)*256;
  x-=u;y-=v;x=x*x*(3-2*x);y=y*y*(3-2*y);
  return lerp(lerp(lattice[c+a],lattice[c+b],x),lerp(lattice[d+a],lattice[d+b],x),y);
}
export function fb(x,y,n=5){
  let f=0,k=.58;
  for(let j=0;j<n;j++){f+=k*noise(x,y);k*=.53;const q=1.75*x-1.17*y+65;y=1.17*x+1.75*y+17;x=q}
  return f;
}
const colors=new Map();
export function rgb(s){
  if(typeof s!=='string')return s;
  if(!colors.has(s))colors.set(s,[parseInt(s.slice(1,3),16),parseInt(s.slice(3,5),16),parseInt(s.slice(5,7),16)]);
  return colors.get(s);
}
export function blend(a,b,t){
  a=rgb(a);b=rgb(b);return [lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t)];
}
export function ink(c,k=0,a=1){
  const v=rgb(c);return 'rgba('+round(v[0]+k)+','+round(v[1]+k)+','+round(v[2]+k)+','+clamp(a)+')';
}
export const mix=(a,b,t,alpha=1)=>ink(blend(a,b,t),0,alpha);
export function surface(w,h,read=false){
  const el=typeof document==='undefined'?new OffscreenCanvas(round(w),round(h)):document.createElement('canvas');
  if(typeof document!=='undefined'){el.width=round(w);el.height=round(h)}
  return el.getContext('2d',{willReadFrequently:read});
}
export function stops(grad,c){
  c.forEach((v,i)=>{if(Array.isArray(v))grad.addColorStop(v[0],v[1]);else grad.addColorStop(i/(c.length-1),v)});
  return grad;
}
export function grad(g,x,y,u,v,...c){return stops(g.createLinearGradient(x,y,u,v),c)}
export function vertical(g,y,v,...c){return grad(g,0,y,0,v,...c)}
export function haze(g,x,y,rx,ry,col,a=1,unit=.46,angle=0){
  if(a<=0||rx<=0||ry<=0)return;
  g.save();g.translate(x,y);if(angle)g.rotate(angle);g.scale(rx,ry);
  const fill=g.createRadialGradient(0,0,0,0,0,1);
  fill.addColorStop(0,ink(col,0,a));fill.addColorStop(.43,ink(col,0,a*unit));fill.addColorStop(1,ink(col,0,0));
  g.fillStyle=fill;g.fillRect(-1,-1,2,2);g.restore();
}
export function rect(g,x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h)}
export function plate(g,x,y,w,h,r,c){
  g.fillStyle=c;g.beginPath();g.roundRect(x,y,w,h,r);g.fill();
}
export function ellipse(g,x,y,w,h,c,angle=0){
  if(w<=0||h<=0)return;
  g.fillStyle=c;g.beginPath();g.ellipse(x,y,w,h,angle,0,tau);g.fill();
}
export function path(g,p){
  g.beginPath();g.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);
}
export function poly(g,p,c,outline,w=1){
  path(g,p);g.closePath();g.fillStyle=c;g.fill();
  if(outline){g.lineWidth=w;g.strokeStyle=outline;g.stroke()}
}
export function line(g,p,c,w=1){
  path(g,p);g.strokeStyle=c;g.lineWidth=w;g.stroke();
}
export function quad(g,x,y,a,b,X,Y,c,w=1){
  g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(a,b,X,Y);g.strokeStyle=c;g.lineWidth=w;g.stroke();
}
export function clip(g,p){path(g,p);g.closePath();g.clip()}
export function glint(g,x,y,r,c='#fff7c7',a=.84){
  haze(g,x,y,r*3,r*2.6,c,a*.38,.2);
  ellipse(g,x,y,r,r*.52,ink(c,0,a));ellipse(g,x,y,r*1.98,r*.12,ink(c,0,a*.81));
}
export function pin(g,x,y,r=3){
  ellipse(g,x+.55*r,y+.7*r,1.16*r,.87*r,'#0b1023aa');
  ellipse(g,x,y,r,r,vertical(g,y-r,y+r,'#d8b68a','#674a39','#2f292a'));
  ellipse(g,x-.25*r,y-.46*r,.55*r,.24*r,'#ffd694bb');
}
export function grain(g,w,h,amount,seed){
  const r=rng(seed),data=g.getImageData(0,0,w,h),p=data.data;
  for(let j=0;j<p.length;j+=4){
    if(p[j+3]<5)continue;
    const d=(r()+r()-1)*amount;
    p[j]+=d;p[j+1]+=d;p[j+2]+=d;
  }
  g.putImageData(data,0,0);
}

import {surface,sin,cos,min,max,round,PI,tau,clamp,lerp,fb,rng,ink,grad,vertical,ellipse,poly,clip,line,glint,haze} from '../atelier.js';
import {breeze,tabletTip} from './weather.js';
import {fascia,dripPoint} from './shelter.js';

const r=rng(21956);
const veil=Array.from({length:674},()=>({
  u:r(),v:r(),depth:r(),speed:r(.78,1.18),intensity:r(.23,.85)
}));
const taps=Array.from({length:131},()=>({
  u:r(),v:r(),rate:r(.31,1.27),phase:r(),size:r(.48,1.32)
}));
let wisp;
function vapor(){
  if(wisp)return wisp;
  const w=436,h=67,g=surface(w,h),im=g.createImageData(w,h);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const j=(y*w+x)*4;
    const a=max(0,fb(x*.0227,y*.048,5)+.22);
    im.data[j]=252;im.data[j+1]=237;im.data[j+2]=197;im.data[j+3]=255*a*sin(x/w*PI)*sin(y/h*PI);
  }
  g.putImageData(im,0,0);wisp=g.canvas;return wisp;
}
function fog(g,L,t,print){
  const {W,H,sunX,sunY,hy,k,q}=L;
  g.save();
  g.globalAlpha=.24;
  g.drawImage(vapor(),sunX-W*(.39+.068*sin(t*.06)),hy-139*k,W*.8,167*k);
  g.globalAlpha=.16;
  g.drawImage(vapor(),sunX-W*(.35+.11*sin(.088*t-.95)),hy-39*k,W*.47,102*k);
  if(print){
    g.globalAlpha=.29;
    g.drawImage(vapor(),sunX-W*(.288+.085*sin(.069*t)),hy-226*k,W*.58,117*k);
    g.restore();return;
  }
  const wind=breeze(t+3.7);
  g.globalAlpha=.63+.29*sin(t*.35);
  haze(g,sunX,hy-83*k,215*k,121*k,'#ffe495',.164+.11*wind,.43);
  // Slanted patches of light in the rain; always behind the shelter.
  const dx=H*(.14+.046*cos(.102*t));
  const light=vertical(g,sunY-44*k,hy+.21*H,'#fff7c900','#fff0ac25','#edc67200');
  for(const b of [-.078,-.03,.013,.086]){
    const x=sunX+W*b,y=sunY+11,w=k*(17+10*sin(b*128+t*.34));
    poly(g,[x,y,x+w,y,x-dx+w*2.8,hy+.21*H,x-dx,hy+.21*H],light);
  }
  g.restore();
}

function rain(g,L,t,print){
  const {W,H,hy,k,u,v,roofD,roofY,eave,vx,eye}=L;
  g.save();
  clip(g,[...fascia(L,hy/roofY+2),W,0,W,H,vx+(H-hy)*eave/eye-23,H,
    ...dripPoint(L,roofD),...fascia(L,roofD)]);
  fog(g,L,t,print);
  const wind=breeze(t+1.2),level=.65+.21*sin(.44*t)+.24*wind;
  g.lineCap='round';
  const tint=['#d9f0ff','#ecf3eb','#fff0bd'];
  for(const p of veil){
    const d=p.depth,near=d*d,h=H+66;
    const a=(p.v+t*(.52+1.11*near)*p.speed)%1;
    const y=a*h-46,x=p.u*(W+110)-39-a*(24+near*41)-wind*(a-.5)*94*near;
    if(y>hy+near*(H-hy)*1.68+41*k)continue;
    const l=(7+27*near)*k*p.speed;
    const off=l*(.043+wind*.126+.025*d);
    g.globalAlpha=(.16+.54*near)*p.intensity*level*(.91+.21*sin(19*p.u+9*a));
    g.strokeStyle=tint[near>.78?2:near>.34?1:0];g.lineWidth=.78+.8*near;
    g.beginPath();g.moveTo(x+off,y-l);g.lineTo(x,y);g.stroke();
  }
  g.globalAlpha=1;
  g.restore();
}
function ring(g,base,x,y,d,a,strength=1,small=false){
  const z=clamp(d/242,.23,1.83),w=(small?17:46)*z*strength*(1-(1-a)**1.52);
  const h=w*clamp(d/837,.103,.48);
  const opacity=(1-a)**1.6*min(strength,1);
  if(w<.24||opacity<.006)return;
  const n=small?1:3;
  if(!small&&w>4){
    g.save();
    g.beginPath();g.ellipse(x,y,w,h,0,0,tau);g.clip();
    g.globalAlpha=.61*opacity;
    g.drawImage(base,x-w,y-h-6*z,2*w,2*h,x-w,y-h,2*w,2*h);
    g.restore();
  }
  for(let i=0;i<n;i++){
    const u=w-i*(3+2.4*z),v=h*(u/w);if(v<.13)continue;
    g.beginPath();g.ellipse(x,y,u,v,0,.03,PI*1.94);
    g.lineWidth=small?.76:1.16+.5*z;g.strokeStyle=ink('#162232',0,opacity*.86);g.stroke();
    g.beginPath();g.ellipse(x,y+.92*z,u,v,0,.14,PI*.88);
    g.ellipse(x,y+.92*z,u,v,0,PI*1.06,PI*1.85);
    g.lineWidth=small?.62:.98*z+.26;g.strokeStyle=ink('#fff5c8',0,opacity*(i?.64:.94));g.stroke();
  }
}
function bead(g,x,y,r,stretch=1){
  if(r<.28)return;
  const h=r*stretch;
  ellipse(g,x,y,r+.55,h+.47,'#393a446d');
  ellipse(g,x,y,r,h,grad(g,x-r,y-h,x+r,y+h,'#fffdda','#beebefe6','#5887a09e','#ffe6a6'));
  ellipse(g,x-.18*r,y+.36*h,.68*r,.3*h,'#fffde8e8',-.24);
  ellipse(g,x+.21*r,y-.5*h,.21*r,.27*h,'#ffffff');
}
function splash(g,x,y,scale,a){
  if(a>.19)return;
  const v=a/.19;
  for(let j=0;j<6;j++){
    const u=x+(j%2?1:-1)*v*(8+7*sin(j*5.4))*scale;
    const h=scale*v*(1-v)*(15+23*cos(j*6.1));
    ellipse(g,u,y-h,.97*scale,(1.63-v)*scale,ink('#fff7d8',0,.91-v*.9),.87*sin(j));
  }
}
export function shower(g,L,sim,base,print=false,clock=sim.t){
  const t=sim.t,{W,H,hy,eye,edge,eave,vx,k}=L;
  rain(g,L,clock,print);
  const near=(H-hy)/eye;
  for(const p of taps){
    const a=(p.phase+clock*p.rate)%1;
    if(a>.34)continue;
    const d=(.17+.83*p.v)*near;
    const x=vx+d*(eave+lerp(-.17,.36,p.u)),y=hy+eye*d;
    if(x>=vx+edge*d-5)continue;
    if(a<.096)ellipse(g,x,y-a*8,k*.76,k*1.37,ink('#ffefc6',0,.59-a*4.4));
    ring(g,base,x,y,d,a/.34,p.size*.81,true);
  }
  for(const p of sim.rivets){
    const a=clamp((t-p.start)/(p.at-p.start));
    const {x,y,d}=sim.position(p),R=(.98+d*.008)*Math.sqrt(a);
    bead(g,x,y+R-.81,R,1+a**7*1.38);
    if(a>.86)glint(g,x-.66,y+R*1.68,R*.47);
  }
  for(const p of sim.falls){
    const l=min(39,p.vy*.044);
    line(g,[p.x-p.vx*.024,p.y-l,p.x,p.y],vertical(g,p.y-l-.1,p.y,'#fffde200','#e5ffffc9'),max(.85,p.size*.61));
    bead(g,p.x,p.y,p.size,1.44);
  }
  for(const p of sim.rings){
    const a=t-p.born;
    if(p.kind==='water')ring(g,base,p.x,p.y,p.d,a/p.life,p.strength);
    splash(g,p.x,p.y,clamp(p.d/180,.48,1.6)*p.strength,a);
  }
}

export function signWater(g,L,sim){
  const [x,y]=tabletTip(L,sim.pose),r=sim.bead*3.17*L.board[2];
  bead(g,x-1.5,y+r-1,r,1+sim.bead*.47);
}

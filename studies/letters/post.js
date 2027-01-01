import {min,max,sin,cos,abs,smooth,rng,ink,rect,plate,ellipse,line,quad,grad,grain,surface,lerp,round} from './atelier.js';
import {coast} from './coast.js';
import {newVisit,sceneAt} from './tide.js';
import {mark} from './paint.js';
import {slip,stub} from './awning.js';
import {platform} from './station/view.js';

// The press crops the actual platform in this window. In portrait, turn
// the paper the long way so the nameplate is still large enough to read.
const scale=.7,left=38.5,top=18.2;
function paper({W,H}){
  const w=round(W*.64)+76,h=round(H*.548)+85;
  return {w,h,cx:round(w/2),cy:Math.floor(h/2)};
}
function held(L,t){
  const {w,h}=paper(L);
  // Leave enough room below the print to straighten it on a wide phone.
  return {x:L.W*.5,y:L.H*.464,angle:-.039+.004*sin(t*.72),s:min(L.W*.842/w,L.H*.796/h)};
}

export function ticketSign(L,t){
  const {x,y,angle,s}=held(L,t),{cx,cy}=paper(L),[a,b,z]=platform(L).board;
  const u=a*scale+left-cx,v=(b+175*z)*scale+top-cy;
  return [x+s*(u*cos(angle)-v*sin(angle)),y+s*(v*cos(angle)+u*sin(angle)),141*z*s,215*z*s];
}

// Undo the exact placement of the block. The sun, roofline and sign
// register together before the paper gives way to the moving rain.
export function ticketView(L,t){
  const start=held(L,t),{cx,cy}=paper(L);
  return {start,scale:1/(scale*start.s),x:(cx-left)/scale,y:(cy-top)/scale};
}

function woodblock(L){
  const {w,h,cx,cy}=paper(L),g=surface(w,h,true),r=rng(52021);
  plate(g,0,0,w,h,6,grad(g,0,2,w,.813*h,'#ecd397','#fff6d4','#f9e9c0','#f4d79e'));
  for(let i=0;i<8750;i++){
    const x=r(0,w),y=r(0,h+2);
    line(g,[x,y,x+r(-5,11),y+r(-2,2)],ink(r.pick(['#91492b','#382e35','#fffdc3']),0,r(.04,.19)),r(.31,1.17));
  }
  for(let i=0;i<86;i++){
    const x=w*i/85,d=r(.1,3);
    rect(g,x,h-1-d,10,d,'#a38e5c');rect(g,x,0,10,d*.45,'#fffae0');
  }
  const press=coast(3,L),frame=surface(w,h,true);
  // There is no arrival time on a printed ticket.
  const state=newVisit();
  g.clearRect(38,34,w-76,h-85);
  g.save();g.translate(w-91,h-92);g.rotate(-.157);mark(g,0,0,3.32,'#bc3528e6');
  for(let j=0;j<4;j++)quad(g,-141,-7+8*j,-76,-28+8*j,-32,-7+8*j,'#a43126bf',2);
  g.restore();
  for(let i=0;i<9;i++)rect(g,51+12*i,h-32,9,r(5,16),'#345561ab');
  for(const x of [0,w]){
    g.save();g.globalCompositeOperation='destination-out';ellipse(g,x,h*.321,22,25,'black');g.restore();
  }
  grain(g,w,h,27,31421);
  frame.translate(left,top);frame.scale(scale,scale);
  return (c,t)=>{
    frame.save();press.draw(frame,sceneAt(state,t));frame.restore();
    c.save();c.beginPath();c.rect(38-cx,34-cy,w-76,h-85);c.clip();
    c.drawImage(frame.canvas,-cx,-cy);c.restore();
    c.drawImage(g.canvas,-cx,-cy);
  };
}

let back,stock;
export function passageCard(g,L,m){
  const u=m.lift;
  if(u<.001)return;
  if(stock!==L){back=woodblock(L);stock=L}
  const {W,H}=L,{x,y,w,angle}=slip(L,m.t,m.air,m.lay);
  const {w:width,h:height,cx}=paper(L),to=held(L,m.t);
  const z=smooth(u),s=lerp(w/width,to.s,z);
  g.save();
  rect(g,0,0,W,H,ink('#061e31',0,z*.49));
  g.translate(lerp(x,to.x,z),lerp(y,to.y,z));
  g.rotate(lerp(angle,to.angle,z));
  g.scale(s,s*max(.018,abs(cos(u*Math.PI))));
  g.shadowColor='#0b1419b8';g.shadowBlur=29*z;g.shadowOffsetY=22*z;
  const h=u>.5?height:width*.575;
  plate(g,23-cx,9-h/2,width-46,h-19,6,'#653a2d');
  g.shadowColor='transparent';
  if(u>.5)back(g,m.t);else g.drawImage(stub(),-cx,-h/2,width,h);
  g.restore();
}

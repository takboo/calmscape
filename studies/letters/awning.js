// The summer porch study's fabric and glass pendulum in their own local frames.
import {rect,grad,ellipse,poly,surface,rng,clamp,ink} from './atelier.js';
import {mark} from './paint.js';
const gradient=grad;
const {sin,cos,PI}=Math;

function oval(g,x,y,w,h,color){
  g.fillStyle=color;g.beginPath();g.ellipse(x,y,w,h,0,0,PI*2);g.fill();
}
function stroke(g,color,width){
  g.lineWidth=width;g.strokeStyle=color;g.stroke();
}
function panel(g,x,y,w,h,r,color){
  g.fillStyle=color;g.beginPath();g.roundRect(x,y,w,h,r);g.fill();
}
function brass(g,x,y,w,h){
  return gradient(g,x,y,x+w,y+h,'#3e2a1d','#bc8650','#ffe2a0','#93643b','#503323');
}


let stock;
function ticket(){
  const c=surface(264,135),r=rng(71);
  rect(c,0,0,264,135,grad(c,6,0,164,135,'#dac3a0','#fff4ce','#eddaaa'));
  for(let i=0;i<1600;i++)rect(c,r(0,264),r(0,135),r(.2,3.3),r(.18,1.24),r.pick(['#75452421','#fffccaab','#aa8b5454']));
  const blue='#214854';
  rect(c,0,14,264,8,blue);rect(c,0,110,264,3,blue);
  rect(c,199,0,29,135,'#244658');
  for(let i=0;i<22;i++)rect(c,182,i*6,1.6,3.6,'#856b52');
  for(let i=0;i<3;i++)rect(c,21,87+i*5.8,i===1?74:145,1.8,'#422e2a');
  poly(c,[22,69,53,42,68,59,89,34,124,68],blue);
  poly(c,[57,70,88,40,95,51,87,47,80,56,75,54], '#faf1cd');
  for(let i=0;i<7;i++)rect(c,241,21+i*13,12,7.7,'#38484a');
  mark(c,143,65,2,'#b03026');
  c.globalCompositeOperation='destination-out';
  ellipse(c,0,41,11,11,'#000');ellipse(c,214,38,6.8,7.1,'#000');
  c.globalCompositeOperation='source-over';
  return c.canvas;
}

export function stub(){return stock??=ticket()}

// Use the same anchor and tilt for painting, picking up and returning the
// ticket. The brass ring moves from the post to the cord as the shade ties.
export function slip({cloth:[right,top,width,length]},time,air,tie){
  const anchor=-width*(.115+.39*tie),b=length*(.67-.204*tie);
  const angle=-.18+.136*air.cloth*sin(time*2.35),w=width*.623;
  const visible=Math.max(tie,clamp((air.cloth-.43)*4));
  const x=right+anchor-w*(.5*cos(angle)+.12*sin(angle));
  const y=top+b-.064*(x-right)+w*(.12*cos(angle)-.5*sin(angle));
  return {x,y,w,angle,anchor,b,visible};
}

// Pigment lives in the cloth's own coordinates. Each dab keeps its two
// threads when the fabric bows, shortens or folds against the pier.
const columns=54,rows=25;
function weave(){
  const r=rng(50213),points=[];
  for(let i=0;i<columns;i++)for(let j=0;j<rows;j++){
    for(let count=0;count<3;count++){
      const u=r(),v=(count+r())/3;
      const c=r.pick(['#ffe56e','#fffacb','#fffcea','#ffd26a','#ff9964','#7593c5','#794996','#545991']);
      points.push([i,j,u,v,ink(c,0,r(.084,.355)),r(.52,1.21),r(.76,1.58),r(-.53,.76)]);
    }
  }
  return points;
}
const weaveMarks=weave();
function dabs(g,threads,w,h){
  for(const [i,j,u,v,c,s,l,t] of weaveMarks){
    const a=threads[i][j],b=threads[i+1][j],d=threads[i][j+1];
    const x=a.x+u*(b.x-a.x)+v*(d.x-a.x),y=a.y+u*(b.y-a.y)+v*(d.y-a.y);
    const width=clamp(Math.abs(b.x-a.x),w*.22,w*1.2);
    ellipse(g,x,y,width*s*.73,h*l*.19,c,t-Math.atan2(d.x-a.x,d.y-a.y));
  }
}

export function linen(g,L,time,air,tie,lift){
  const {cloth:[right,top,width,length]}=L;
  const wind=air.cloth;
  const cols=columns;
  const threads=[];
  const drape=width/cols,skew=-.064;
  g.save();g.translate(right,top);g.transform(1,skew,0,1,0,0);
  const flow=[];
  for(let j=0;j<=rows;j++){
    const v=j/rows;
    flow.push({v,pinch:1-.673*tie/(1+14*(v-.548)**2),gust:air.at(.46*v-.19)*v**1.5*(1-.9*tie/(1+25*(v-.57)**2)),wave:.20*cos(time*2.6-7*v)});
  }
  for(let i=0;i<=cols;i++){
    const u=i/cols,turn=sin(2*u+time*.94);
    const column=[];
    for(let j=0;j<=rows;j++){
      const {v,pinch,gust,wave}=flow[j];
      const swing=gust*(1.1+.17*sin(time*2-4*v+u)+.62*wave);
      const twist=u*25+.95*cos(u*12+v*3)+v*v*turn*wind*1.8;
      const z=width*(.1*sin(twist)*pinch+swing*(.39+.18*cos(6*u-v*5)));
      const x=width*((u-1)*pinch-.052*tie-(.87-.54*tie)*swing)+.12*z;
      const p=column[j-1];
      const ds=length/rows,step=p?Math.hypot(x-p.x,z-p.z)/ds:0;
      const y=p?p.y+ds/Math.sqrt(1+step**2): -4;
      column.push({x,y,z});
    }
    threads.push(column);
  }
  const edge=threads[0][14],back=threads[cols][14];
  // A punched slip is fixed to the post, behind the lower hem.
  const {anchor,b,angle,w,visible}=slip(L,time,air,tie);
  if(visible>0&&lift<.22){
    g.save();g.globalAlpha=visible*(1-lift/.22);
    g.translate(anchor,b);g.rotate(angle);
    g.drawImage(stub(),-w,-w*.14,w,w*.51);
    oval(g,-w*.075,-w*.035,4,4,'#6a462b');
    g.beginPath();g.moveTo(-w*.075,-w*.035);g.quadraticCurveTo(width*.05,-11,width*(.12+.41*tie),-17);
    stroke(g,'#683a29',3.6);stroke(g,'#fbd37d',1.6);
    g.restore();
  }
  g.globalAlpha=.977;
  for(let i=0;i<cols;i++){
    const a=threads[i],b=threads[i+1];
    const stripe=i===3||i===50||i===7||i===46;
    const fill=g.createLinearGradient(0,0,0,length);
    for(let j=0;j<=rows;j+=5){
      const dz=b[j].z-a[j].z;
      const sun=(.59*drape+.81*dz)/Math.hypot(drape,dz);
      const shade=Math.max(0,.447+.42*sun+.045*sin(i*39)+.065*cos(i*.32+j)-.28*(j===0));
      const color=stripe?[55+41*shade,81+74*shade,121+71*shade]:
        [92+181*shade,88+164*shade,119+85*shade];
      fill.addColorStop(j/rows,'rgb('+color.join(' ')+')');
    }
    g.beginPath();
    for(const p of a)g.lineTo(p.x,p.y);
    for(let j=rows;j>=0;j--)g.lineTo(b[j].x+.66,b[j].y);
    g.closePath();g.fillStyle=fill;g.fill();
    if(i%3)continue;
    g.beginPath();
    for(const p of b)g.lineTo(p.x,p.y);
    stroke(g,i%2?'#fffad649':'#604a3620',.74);
  }
  g.globalAlpha=1;
  g.beginPath();
  // Clip the weave to the changing silhouette.
  for(const p of threads[0])g.lineTo(p.x,p.y);
  for(const col of threads)g.lineTo(col[rows].x,col[rows].y);
  for(let j=rows;j>=0;j--)g.lineTo(threads[cols][j].x,threads[cols][j].y);
  g.closePath();g.save();g.clip();
  dabs(g,threads,drape,length/rows);
  const silk=gradient(g,0,0,width*1.35,length*.9,'#312635af','#9068440a','#fff1c14f','#fdae5214','#fff9ba25','#53778a2c');
  g.fillStyle=silk;g.fillRect(-width*2.16,0,width*3,length);
  g.globalAlpha=1;
  for(let i=1;i<83;i++){
    const y=length*(i*.617%1);
    g.fillStyle=i%4?'#fff8d71c':'#70584018';
    g.fillRect(-width*2.16,y,width*3,.72);
  }
  g.restore();
  panel(g,-width-3,-9,width+4,10,2,gradient(g,-2,-9,-2,2,'#b88053','#573421','#361e13'));
  for(const u of [.06,.28,.54,.73,.97])panel(g,-width*u-3,-12,5,15,2,brass(g,-width*u-3,0,5,0));
  for(const row of [rows-2,rows-1,rows]){
    g.beginPath();
    for(const column of threads)g.lineTo(column[row].x,column[row].y-2);
    stroke(g,row===rows?'#9f633989':'#28506977',row===rows-1?5:1.5);
    if(row===rows-1){
      g.setLineDash([3,2]);stroke(g,'#eaefd780',1.1);g.setLineDash([]);
    }
  }
  if(tie){
    g.globalAlpha=tie;
    const x=(edge.x+back.x)*.5,y=(edge.y+back.y)*.5;
    g.beginPath();g.moveTo(back.x-4,back.y-5);g.quadraticCurveTo(4,y-2,12,y-11);
    stroke(g,'#5f3519',5);stroke(g,'#ddb883',2);
    oval(g,12,y-11,4,4,'#482715');oval(g,11,y-12,2,2,'#e1b678');
    g.beginPath();g.moveTo(edge.x,edge.y);g.quadraticCurveTo(x,y+11,back.x,back.y-6);
    stroke(g,'#49302085',11);stroke(g,'#60311c',7);stroke(g,'#b77840',5);stroke(g,'#f4cd84',1.4);
    oval(g,x+1,y+6,8,6,'#57392878');
    g.beginPath();g.moveTo(x-5,y-2);g.lineTo(x+4,y+8);
    stroke(g,'#652f1d',6);stroke(g,'#d39753',4);
    g.beginPath();g.moveTo(x+5,y-3);g.lineTo(x-6,y+8);
    stroke(g,'#693c27',7);stroke(g,'#ca8341',5);stroke(g,'#f6d799',1.5);
  }
  g.restore();
  return {edge,back,skew};
}

export function chime(g,[x,y,len,scale],t,wind,sail){
  const angle=sail/3;
  g.save();g.translate(x,y);g.scale(scale,scale);g.rotate(angle);
  g.beginPath();g.moveTo(0,0);g.lineTo(0,len);
  stroke(g,'#442a1c',2.6);stroke(g,'#d4ae6e',.9);
  g.translate(0,len);
  oval(g,0,-31,5,8,brass(g,-4,-35,8,9));
  g.save();g.rotate(sail-angle);
  g.beginPath();g.moveTo(0,0);g.lineTo(0,49);stroke(g,'#4e381f',2.5);stroke(g,'#eacf8f',.9);
  g.translate(0,42);
  const bow=sin(2.63*t-1)*wind*9+sail*6;
  g.beginPath();g.moveTo(-12,0);g.lineTo(13,0);
  g.bezierCurveTo(9,33,23+bow,68,8-bow,111);g.lineTo(-16-bow,107);
  g.bezierCurveTo(-5+bow,67,-15,35,-12,0);
  g.fillStyle=gradient(g,0,0,0,109,'#1d5773','#6fa6bf','#2a6085','#407595');
  g.fill();stroke(g,'#eeeec6bf',1.4);
  g.save();g.clip();
  g.fillStyle=gradient(g,-14,2,12,0,'#f1f8e431','#2e547011','#0d386533','#ffefc438');
  g.fillRect(-30,0,60,112);
  const r=rng(2139);
  for(let i=0;i<97;i++){
    const v=r(0,109),u=r(-13,14)+bow*sin(v*.039);
    ellipse(g,u,v,r(1.28,4),r(.84,2.67),r.pick(['#1e548cab','#fafdd078','#74e9ce8c','#695896a1','#a9e5e282']),r(-.69,.12));
  }
  for(let i=1;i<40;i++){
    g.fillStyle=i%3?'#f5f9df21':'#192e4c22';
    g.fillRect(-22,109*(i*.617%1),44,.65);
  }
  g.restore();
  for(const [a,b] of [[-3,26],[4,50],[-4,76]]){
    g.beginPath();g.moveTo(a-8,b-1);g.quadraticCurveTo(a-4,b-4,a,b);
    g.quadraticCurveTo(a+2,b-6,a+7,b-6);stroke(g,'#fff6dd',1.8);
  }
  oval(g,0,6,2.5,3,'#c19c58');
  g.restore();
  oval(g,0,20,25,6,'#28546a87');
  oval(g,1,21,7,12,brass(g,-6,19,14,0));
  g.beginPath();g.moveTo(-25,20);
  g.bezierCurveTo(-44,-9,-21,-32,0,-32);
  g.bezierCurveTo(23,-32,42,-6,25,20);
  g.quadraticCurveTo(0,15,-25,20);
  g.fillStyle=gradient(g,-33,-4,33,3,'#17597bda','#c8f8fed4','#9adef67a','#8fd3e68c','#256587c9');
  g.fill();stroke(g,'#315974d6',2);
  g.save();g.clip();
  for(let j=0;j<137;j++){
    const u=r(-32,32),v=r(-32,19);
    const c=r.pick(['#fff27b87','#fffdf6a1','#2871a390','#82fac894','#565da48a','#eaa08c97']);
    ellipse(g,u,v,r(1.2,4.9),r(.76,2.5),c,u*.031-.19);
  }
  g.restore();
  g.beginPath();g.ellipse(0,20,25,5,0,0,PI*2);stroke(g,'#f6fadb',1.4);
  g.beginPath();g.arc(0,0,26,3.06,4.36);stroke(g,'#fffdeaba',3.2);
  oval(g,-18,-15,5,7,'#fffce8e8');oval(g,16,6,3,3,'#e9f5ff');
  g.beginPath();g.moveTo(-26,7);g.bezierCurveTo(-12,-6,7,22,29,-1);stroke(g,'#296389ba',3.6);
  g.restore();
}

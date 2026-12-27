import {slide} from './sash.js';
import {gradient,sky,water} from './seascape.js';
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

function shade(g,{lamp,size:[w]}){
  // The reading light stands in front of the long window.
  const [x,y]=lamp;
  g.save();g.translate(x,y);
  if(w<1000)g.scale(.98,1);
  g.globalCompositeOperation='destination-out';
  g.fillStyle='#000';
  g.beginPath();g.moveTo(5,45);
  g.bezierCurveTo(8,1,76,-9,96,49);
  g.bezierCurveTo(109,77,10,54,5,45);
  g.fill();
  oval(g,62,7,8,6,'#000');
  g.beginPath();g.moveTo(73,21);g.bezierCurveTo(127,27,141,51,136,122);
  stroke(g,'#000',10);
  g.restore();
}

// Difference neighbouring threads to light the folds.
function linen(g,{cloth:[right,top,width,length],paper,s},time,wind,tie,ticket){
  const cols=54,rows=25;
  const threads=[];
  const drape=width/cols,skew=-.064;
  g.save();g.translate(right,top);g.transform(1,skew,0,1,0,0);
  const flow=[];
  for(let j=0;j<=rows;j++){
    const v=j/rows;
    flow.push({v,pinch:1-.69*tie/(1+19*(v-.57)**2),gust:wind*v**1.5*(1-.9*tie/(1+25*(v-.57)**2)),wave:.20*cos(time*2.6-7*v)});
  }
  for(let i=0;i<=cols;i++){
    const u=i/cols,turn=sin(2*u+time*.94);
    const column=[];
    for(let j=0;j<=rows;j++){
      const {v,pinch,gust,wave}=flow[j];
      const swing=gust*(.73+.35*sin(time*2-4*v+u)+wave);
      const twist=u*25+.95*cos(u*12+v*3)+v*v*turn*wind*1.8;
      const z=width*(.1*sin(twist)*pinch+swing*(.39+.18*cos(6*u-v*5)));
      const x=width*((u-1)*pinch-.052*tie-.89*swing*(1-.48*tie))+.12*z;
      const p=column[j-1];
      const y=p?p.y+Math.sqrt(Math.max(0,(length/rows)**2-(x-p.x)**2-(z-p.z)**2)):-4;
      column.push({x,y,z});
    }
    threads.push(column);
  }
  const edge=threads[0][14],back=threads[cols][14];
  const anchor=edge.x*tie,y=edge.y+width*.43*(1-tie);
  const angle=-.22-.40*tie+wind*(.19+.115*sin(time*2.35));
  const peek=Math.min(1,Math.max(0,(wind-.575)*10));
  if(ticket?.naturalWidth&&(tie||peek)){
    g.save();
    g.globalAlpha=tie+(1-tie)*peek;
    g.translate(anchor,y);g.rotate(angle);
    g.drawImage(ticket,...paper);
    g.fillStyle=gradient(g,-width*.17,0,0,0,'#53260e00','#53260e6e');
    g.fillRect(-width*.17,-width*.095,width*.157,width*.29);
    const eye=-.196*width;
    oval(g,eye,-6,3.6,3.4,'#743c27');
    g.beginPath();g.moveTo(eye,-6);g.quadraticCurveTo(eye*.68,-1,2,0);
    stroke(g,'#713821',3.6);stroke(g,'#f2bb72',1.4);
    g.restore();
  }
  g.globalAlpha=.946;
  for(let i=0;i<cols;i++){
    const a=threads[i],b=threads[i+1];
    const fill=g.createLinearGradient(0,0,0,length);
    for(let j=0;j<=rows;j+=5){
      const dz=b[j].z-a[j].z;
      const sun=(.59*drape+.81*dz)/Math.hypot(drape,dz);
      const shade=Math.max(0,.447+.42*sun+.045*sin(i*39)+.065*cos(i*.32+j)-.28*(j===0));
      fill.addColorStop(j/rows,'rgb('+(119+142*shade)+' '+(119+124*shade)+' '+(122+82*shade)+')');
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
  // Keep corners and bends in the hit area.
  const outline=[];
  for(const side of [threads[0],threads.map(c=>c[rows]),threads[cols].slice().reverse()]){
    let j=0;
    for(let i=outline.length?1:0;i<side.length;i++){
      const a=side[j],p=side[i],b=side[i+1];
      g.lineTo(p.x,p.y);
      if(i&&b&&i-j<5&&
          Math.abs((p.x-a.x)*(b.y-p.y)-(p.y-a.y)*(b.x-p.x))*s<.4*Math.hypot(b.x-a.x,b.y-a.y))continue;
      j=i;outline.push(p);
    }
  }
  g.closePath();g.save();g.clip();
  const silk=gradient(g,0,0,width*1.35,length*.9,'#312635af','#9068440a','#fff1c14f','#fdae5214','#fff9ba25','#53778a2c');
  g.fillStyle=silk;g.fillRect(-width*2.16,0,width*3,length);
  const art=document.getElementById('summerWide');
  if(art.naturalWidth){
    const s=art.naturalWidth/1586;
    g.globalAlpha=.124;
    g.drawImage(art,25*s,574*s,90*s,282*s,-width*2.16,-4,width*2.32,length+6);
  }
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
  return {outline,skew,anchor,y,angle};
}

function chime(g,[x,y,len],t,wind,sail){
  const angle=sail/3;
  g.save();g.translate(x,y);g.rotate(angle);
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
  g.beginPath();g.ellipse(0,20,25,5,0,0,PI*2);stroke(g,'#f6fadb',1.4);
  g.beginPath();g.arc(0,0,26,3.06,4.36);stroke(g,'#fffdeaba',3.2);
  oval(g,-18,-15,5,7,'#fffce8e8');oval(g,16,6,3,3,'#e9f5ff');
  g.beginPath();g.moveTo(-26,7);g.bezierCurveTo(-12,-6,7,22,29,-1);stroke(g,'#296389ba',3.6);
  g.restore();
  return {x:x-len*sin(angle)-62*sin(sail),y:y+len*cos(angle)+62*cos(sail),angle:sail};
}

// Follow the front edge of the seat and let the postcard stand interrupt the shadow.
function bench(g,{card:[l,,r,b],pane,format},t,wind,tie){
  const tall=format==='Tall',w=r-l;
  const sway=wind*(21*sin(t*2.1-2)+8*sin(t*1.2));
  g.save();
  g.translate(l,b);g.transform(1,tall?.028:.04,0,1,0,0);
  const right=pane[2]-l;
  g.beginPath();
  g.moveTo(-w,-32);g.lineTo(0,-32);g.lineTo(0,-11);
  g.lineTo(w,-6);g.lineTo(w,-30);g.lineTo(right,-30);
  const front=tall?29:38;
  g.lineTo(right,front);g.lineTo(-w,front);g.clip();
  const x=w*(-.55+1.94*tie)+sway*(1-.87*tie);
  const shade=g.createLinearGradient(x-40,-22,x+118,45);
  for(const [at,color] of [[0,'#ffde9e00'],[.14,'#ffe7a828'],[.29,'#a0716608'],
    [.54,'#251f365e'],[.81,'#33314a44'],[1,'#201f354d']])shade.addColorStop(at,color);
  g.fillStyle=shade;g.fill();
  g.restore();
}

// The fixed ring continues around the right edge, using its own adjacent arc.
function rim(g,{pane:[l,y,r,b],size:[w,h],format}){
  const plate=document.getElementById('tide'+format);
  if(!plate.naturalWidth)return;
  const x=(l+r)/2,cy=(y+b)/2;
  g.save();g.beginPath();
  g.ellipse(r-2,cy-(format==='Wide'?15:6),19,25,0,0,2*PI);g.clip();
  g.translate(x,cy);g.rotate(-.19);g.drawImage(plate,-x,-cy,w,h);
  g.restore();
}

export function paint(g,camera,handle,{boat,mist,t,wind,tie,ticket,swing,answer,lit,held}){
  const {size:[W,H],pane:[l,y,r,b],quad,round,lamp,cloth,chime:bell}=camera;
  g.clearRect(0,0,W,H);
  sky(g,camera,t,wind);
  if(round)rim(g,camera);
  g.save();g.beginPath();
  if(round)g.arc((l+r)/2,(y+b)/2,(r-l)/2,0,PI*2);
  else{
    g.moveTo(l,quad[0]);g.lineTo(r,quad[1]);g.lineTo(r,quad[2]);g.lineTo(l,quad[3]);
  }
  g.clip();
  if(round){
    g.fillStyle=gradient(g,0,y,0,b,'#24485b15','#16404f30','#003c534d');
    g.fillRect(l,y,r-l,b-y);
  }
  water(g,camera,boat,t,answer);
  if(lamp)slide(g,camera,handle,lit,held);
  if(round)g.drawImage(mist,l,y,r-l,b-y);
  g.restore();
  if(lamp)shade(g,camera);
  if(cloth){
    bench(g,camera,t,wind,tie);
    // Continue the post behind the cord when the phone crops the edge of the porch.
    if(cloth[0]<r-.5){
      const art=document.getElementById('summer'+camera.format),s=art.naturalWidth/W;
      if(s)g.drawImage(art,r*s,0,24*s,art.naturalHeight,cloth[0],0,24,H);
    }
    const sheet=linen(g,camera,t,wind,tie,ticket);
    sheet.bell=chime(g,bell,t,wind,swing);
    return sheet;
  }
}

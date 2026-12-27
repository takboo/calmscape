const {sin,cos,PI}=Math;

export function gradient(g,x,y,u,v,...colors){
  const fill=g.createLinearGradient(x,y,u,v);
  colors.forEach((color,i)=>fill.addColorStop(i/(colors.length-1),color));
  return fill;
}

export function halo(g,x,y,r,color,strength=1){
  const fill=g.createRadialGradient(x,y,0,x,y,r);
  fill.addColorStop(0,color);fill.addColorStop(1,color+'00');
  g.globalAlpha=strength;g.fillStyle=fill;
  g.fillRect(x-r,y-r,2*r,2*r);
  g.globalAlpha=1;
}

// A thin veil moves inland after it crosses the water.
export function sky(g,{size:[W,H],horizon,cloth,lamp},t,wind){
  const drift=.5+.39*sin(t*.079)+.11*cos(t*.159);
  const color=lamp?'#b2dcff':cloth?'#384960':'#e5efef';
  g.save();
  g.translate(W*drift,horizon);
  g.transform(1,0,-.35,1.35,0,0);
  halo(g,0,0,W*.62,color,(cloth?.062:.04)*(1+wind));
  g.restore();
}

function beacon(g,x,y,w,t){
  const a=t*PI/5,face=(.5+.5*cos(a))**4,flash=face**5;
  const reach=-w*.67*sin(a);
  g.save();g.translate(x,y);g.globalAlpha=1;
  // Pick out the painted tower and let its foot disappear into the marine haze.
  g.fillStyle=gradient(g,0,1,0,19,'#a04a3877','#ae756953','#84534000');
  g.beginPath();g.moveTo(-1.7,0);g.lineTo(-4,19);g.lineTo(4,19);g.lineTo(1.7,0);g.fill();
  g.fillStyle='#734f4269';g.fillRect(-3.4,1.8,6.8,1.4);
  if(Math.abs(reach)>1){
    g.save();g.transform(reach,7*face,0,22+8*face,0,0);
    halo(g,.52,0,.53,'#ffdb98',.60*face);
    g.restore();
  }
  halo(g,0,0,38,'#ffad65',.48*face);
  halo(g,0,0,13,'#fb814d',.3+.6*flash);
  halo(g,0,0,6,'#fff3aa',.44+.56*face);
  g.fillStyle='#fffde2';g.fillRect(-1.9,-1.4,3.8,2.8);
  g.restore();
}

function lights(g,{horizon:Y,pane:[l,,r,b],lamps,cloth,lamp,round},t){
  const w=r-l,h=b-Y;
  g.fillStyle=cloth?'#fffde0':lamp?'#a0d7fc':'#faffff';
  for(let i=1;i<=88;i++){
    const d=(i*.5273)%1,phase=t*(1+.23*sin(i))+5*i;
    const y=Y+h*(.05+.92*d);
    const x=l+w*((i*.73817)%1+.004*sin(t*.47+i));
    g.globalAlpha=(.06+.085*(.5+.5*sin(phase))**3)*(.55+.45*d);
    g.fillRect(x,y+sin(phase*.7),2+.014*w*d,1.3);
  }
  for(const [x,y,s] of lamps){
    if(round){
      beacon(g,x,y,w,t);
      continue;
    }
    if(lamp)halo(g,x,y,14,'#ffde8c',s*(.43+.12*sin(t*1.15+x)));
    g.fillStyle=cloth?'#fffcda':'#ffd38a';
    for(let j=0;j<(cloth?106:26);j++){
      const d=(j*.618)%1,a=j*4.3+x+t*(1.4+.48*sin(j));
      const u=x+(cloth?w*.153:13)*(.8*sin(j*16.01)*cos(j)+.18*sin(a*.42));
      g.globalAlpha=s*(.08+.48*(.5+.5*cos(a))**4)*(1-.45*d);
      g.fillRect(u,Y+d*h+1.45*sin(a*.71),1.7+5*d+1.5*sin(a),1.6);
    }
  }
  g.globalAlpha=1;
}

// Tint only the ink of the ferry. Keep the sky through the open aft deck.
export function ferry(img,{lamp,round}){
  const layer=document.createElement('canvas');
  layer.width=480;layer.height=160;
  const g=layer.getContext('2d');
  g.imageSmoothingQuality='high';
  g.drawImage(img,0,0,480,160);
  g.globalCompositeOperation='source-atop';
  g.fillStyle=lamp?gradient(g,0,0,0,160,'#19466e90','#132d4ddc'):round?'#718b9940':'#87c2de25';
  g.fillRect(0,0,480,160);
  if(lamp){
    g.fillStyle='#ffcc80';
    for(const x of [51,97,141,155,280,311,337,365,395])g.fillRect(x,115,14,12);
    g.fillRect(310,78,39,11);
  }
  return layer;
}

// Slow trips in alternating directions. Turn beyond the jamb, in the mist.
export function passage({lamp,round,pane:[l,,r,b],horizon:Y},t){
  const trip=t/155+(lamp?.328:round?.445:.5),crossing=Math.floor(trip);
  const dir=crossing%2?1:-1,f=dir===-1?1-trip%1:trip%1;
  const x=l+(r-l)*(1.24*f-.12),w=(r-l)*(lamp?.132:.14);
  const swell=sin(t*1.96)+.41*sin(t*2.72);
  const y=Y+(b-Y)*(lamp?.43:round?.123:.27)+swell*w*.009;
  return {x,y,w,dir,crossing};
}

export function water(g,camera,boat,t,answer){
  lights(g,camera,t);
  if(!boat)return;
  const {lamp,round}=camera;
  const {x,y,w,dir}=passage(camera,t);
  const alpha=round?.83+.16*cos(.36*t):.99;
  g.save();g.translate(x,y);g.scale(dir*w,w);
  // The return follows the hull with a lag. Break it at each wave crest.
  for(let i=0;i<13;i++){
    const a=i*.85-t*2;
    g.globalAlpha=alpha*(1-i/13)*.33;
    g.drawImage(boat,0,141-9*i,480,7,-.5+.026*sin(a),i*.014,1,.01+.005*sin(a*.81));
  }
  g.fillStyle='#14314c';g.globalAlpha=lamp?.43:.26;
  g.beginPath();g.ellipse(-.012,.008,.52,.025,0,0,PI*2);g.fill();
  g.fillStyle=lamp?'#b0defe':'#f4ffff';
  for(let i=1;i<=68;i++){
    const d=(i*.618+t*.11)%1,k=i%2?1:-1;
    const drift=sin(i*9+t*1.4),u=-.42-1.62*d,v=.008+k*.078*d+.024*drift;
    g.globalAlpha=alpha*(1-d)*(.29+.17*sin(i*33+t*2));
    g.beginPath();g.ellipse(u,v,.016+.04*d,.0036+.0019*d,.075*drift,0,PI*2);g.fill();
  }
  g.rotate(.012*sin(t*1.96+PI/2)+.005*sin(t*2.72));
  g.globalAlpha=alpha;
  g.drawImage(boat,-.5,-.319,1,1/3);
  if(lamp){
    const a=.38+answer*.62;
    halo(g,.265,-.149,.105+.115*answer,'#ffb656',a);
    halo(g,.265,-.149,.032+.03*answer,'#fff0af',.75+answer*.25);
    g.fillStyle='#fff9cd';
    g.fillRect(.251,-.162,.028,.023);
    for(let i=0;i<16;i++){
      g.globalAlpha=(1-i/16)*a*(.66+.28*cos(t*2.2+i*6.9));
      g.fillRect(.241+.047*sin(i*52+t),i*.016,.023+i*.005,.008);
    }
  }
  g.restore();
}

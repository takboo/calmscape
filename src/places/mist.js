import {gradient,halo} from './seascape.js';

function surface(size){
  const c=document.createElement('canvas');
  c.width=c.height=size;
  return c.getContext('2d');
}

function bead(g,x,y,r){
  g.fillStyle='#34546557';
  g.beginPath();g.ellipse(x,y,r,1.34*r,0,0,7);g.fill();
  g.fillStyle='#eafdff91';
  g.beginPath();g.arc(x-.08*r,y+.41*r,.78*r,0,7);g.fill();
  if(r>1.5){
    g.fillStyle='#fffdeb';g.beginPath();g.arc(x-.36*r,y-.64*r,.23*r,0,7);g.fill();
  }
}

export function condensation(){
  const {sin,cos,min,max}=Math;
  const g=surface(512),m=surface(512),mask=surface(256);
  m.fillStyle=gradient(m,60,0,124,512,'#8cabb7a9','#b2cacc99','#c1d6d58d','#c5d9d375','#d0ddcf67');
  m.fillRect(0,0,512,512);
  let seed=73;
  const roll=()=>(seed=seed*48271%2147483647)/2147483647;
  for(let i=0;i<65;i++)halo(m,512*roll(),480*roll(),24+94*roll(),i%3?'#f2fff7':'#739499',.076);
  const pearls=[];
  for(let i=0;i<2100;i++){
    const x=512*roll(),y=512*roll(),d=((x-256)**2+(y-256)**2)/65536;
    if(d>1)continue;
    const r=.38+2.05*roll()**4;
    if(i%3)pearls.push([x,y,r,Math.floor(x/2)+256*Math.floor(y/2)]);
    if(roll()>.25+.43*d+.17*sin(x*.037+3*cos(y*.019))-.15*y/512)continue;
    if(r>2.29){
      const h=7+roll()*28;
      m.fillStyle=gradient(m,x,y-h*2,x,y,'#5d7b8400','#73939655');
      m.beginPath();m.ellipse(x,y-h,r*.68,h,.039*roll()-.02,0,7);m.fill();
    }
    bead(m,x,y,r);
  }
  // The reflection and bevel stay on the glass under a clear track.
  const shine=gradient(g,0,0,476,275,'#20445121','#fffbe600','#fffce921','#f4fbf806','#31575912');
  const rim=g.createRadialGradient(256,256,212,256,256,256);
  for(const [k,c] of [[0,'#30545c00'],[.74,'#30545c2e'],[.92,'#182e387a'],[.96,'#eaffff55'],[1,'#12272fc2']])rim.addColorStop(k,c);

  // Keep just the strongest remaining contact at each point. A grazing pass
  // cannot renew a stronger old mark, and each edge clouds before its centre.
  const peak=new Float32Array(65536),end=new Float64Array(65536);
  const image=mask.createImageData(256,256),ink=image.data;
  const lip=mask.createImageData(256,256),edge=lip.data;
  // The mask's red channel holds the original strength of the wet lip.
  function tint(i,a){
    const j=i*4;
    ink[j+3]=255*a;edge[j+3]=ink[j]*a;
  }
  function clear(i,t){
    const a=peak[i],f=min(1,max(0,(end[i]-t)/(82+95*a)));
    return a*f*f*(3-2*f);
  }
  let u,v,changed=true,next=Infinity,until=0;
  return {
    wipe(x,y,t,start){
      x*=256;y*=256;
      if(start||u==null){u=x;v=y}
      const dx=x-u,dy=y-v,d=dx*dx+dy*dy||1;
      for(let b=max(0,Math.floor(min(y,v)-22));b<min(256,max(y,v)+22);b++){
        for(let a=max(0,Math.floor(min(x,u)-22));a<min(256,max(x,u)+22);a++){
          const i=a+256*b,X=a+.5-u,Y=b+.5-v,k=min(1,max(0,(dx*X+dy*Y)/d));
          const r=Math.sqrt((X-dx*k)**2+(Y-dy*k)**2);
          if(r>22)continue;
          const h=sin(a*.13+b*.16)+.65*cos(a*.29-b*.12)+.42*sin(i*37);
          const z=min(1,(19+h-r)/10),p=Math.fround(z*z*(3-2*z));
          if(z<=0||p<clear(i,t))continue;
          peak[i]=p;end[i]=t+142+p*(128+20*sin(.047*a+.026*b));
          const j=i*4,normal=(Y-dy*k)/max(1,r);
          const shine=normal>0;
          edge[j]=shine?255:116;edge[j+1]=shine?255:154;edge[j+2]=shine?242:160;
          ink[j]=max(0,1-Math.abs(p-.56)*4)*(.3+.7*Math.abs(normal))*(53+28*h+23*sin(i));
          tint(i,p);
        }
      }
      u=x;v=y;changed=true;next=min(next,t+60);until=t+290;
    },
    layer(t){
      if(!changed&&t<next)return g.canvas;
      if(t>=next){
        for(let i=0;i<peak.length;i++)tint(i,clear(i,t));
        next=t<until?t+.4:Infinity;
      }
      changed=false;mask.putImageData(image,0,0);
      g.globalCompositeOperation='copy';g.drawImage(m.canvas,0,0);
      g.globalCompositeOperation='destination-out';g.drawImage(mask.canvas,0,0,512,512);
      g.globalCompositeOperation='source-over';
      mask.putImageData(lip,0,0);g.drawImage(mask.canvas,0,0,512,512);
      for(const [x,y,r,i] of pearls)if(ink[i*4+3]&&peak[i]>.08&&peak[i]<.86){
        g.globalAlpha=min(1,ink[i*4+3]/(255*peak[i]));
        bead(g,x,y,1.14*r);
      }
      g.globalAlpha=1;
      g.fillStyle=shine;g.fillRect(0,0,512,512);
      g.fillStyle=rim;g.fillRect(0,0,512,512);
      return g.canvas;
    }
  };
}

import {abs,round,min,exp,floor,clamp,lerp,smooth,noise,fb,rng,ink,poly,line,ellipse,rect,haze} from '../atelier.js';
import {tuft} from './bank.js';

const fract=x=>x-floor(x),joint=u=>abs(fract(u+.5)-.5);
export function wetFlagstones(g,L){
  const {W,H,hy,vx,eye,focus,edge,k,u,v,roofD,eave,sunX,sunY,station}=L;
  const far=58*u,start=round(hy+eye*far);
  const back=g.getImageData(0,0,W,round(hy)+3).data;
  const im=g.getImageData(0,start,W,H-start),pixels=im.data,r=rng(1721);
  for(let y=start;y<H;y++){
    const d=(y-hy)/eye,z=focus/d,xEnd=min(W,round(vx+edge*d));
    const v0=z/.947,iv=floor(v0),tileY=joint(v0);
    const v1=(y-hy)/(H-hy);
    for(let x=0;x<xEnd;x++){
      const b=(xEnd-x)/d;
      const m=noise(.04*x,.23*y),n=fb(x*.016,y*.065,3);
      const water=fb(b*1.58,z*1.67,4)+.27*n;
      const wet=smooth(.37+water*1.95+1.13*exp(-((b-.39)**2)*2.9)-.13*b);
      const sky=smooth(.5+((x-vx)/d-eave*.37)*1.52);
      const warm=exp(-(((x-sunX+W*.112)/(.092*W))**2));
      const a=b<.249?b/.249:(b-.249)/1.05+.5*(iv%2);
      const jointWidth=min(tileY*d*d*.947/focus,joint(a)*d*(b<.249?.249:1.05));
      const gap=clamp(1-(jointWidth+.67*n)/(.6+d*.009));
      const bevel=clamp(1-abs(jointWidth-.68-d*.009)/(1.12+d*.006));
      const mineral=noise(10+floor(a)*2.35,iv*1.78);
      const salt=13*n+8*m+8*noise(2.1*x,y*1.23)+15*mineral+(r()-.5)*17;
      const band=b<.245,oldPaint=b>.323&&b<.438;
      const exposed=clamp(.28+sky*.97+.36*warm+.16*noise(x*.02,y*.019));
      const l=(band?71:16)+exposed*(band?68:43)+salt-36*gap+17*bevel;
      let R=l+1,G=l+5,B=l+14;
      if(band){R+=16;B-=21}
      if(oldPaint&&(n*.31+.76>r()*.72||d>120)){
        const fade=smooth(1+n*.39-abs(b-.38)*7);
        R=lerp(R,180+46*exposed+salt*.89,fade);
        G=lerp(G,112+47*exposed+salt*.65,fade);
        B=lerp(B,45+35*exposed+salt*.54,fade);
      }
      // Read the sky through a broken film. The ray spread becomes smaller
      // where the porous stone is under a deeper, smoother puddle.
      const jitter=(1.1-wet)*15+2.4;
      const xx=clamp(round(x+(y-hy)*.23+n*jitter*2+(r()-.5)*jitter),0,W-1);
      const yy=clamp(round(hy-(y-hy)*.62+n*jitter+m*jitter*.7),0,floor(hy));
      const j=(yy*W+xx)*4;
      const cover=clamp((.086+(.29+.53*sky)*wet*.69)*(1-gap*.78)*(band||oldPaint?.38:1));
      const shadow=clamp(.8+.3*sky-.36*smooth((b-1.7)/1.75),.46,1);
      const reflectedDusk=clamp(.4*warm+n*.21);
      const light=clamp(.61+.39*sky+.09*m);
      const sheen=warm*(.13+wet*.87)*(1-.67*gap);
      const idx=((y-start)*W+x)*4;
      pixels[idx]=lerp(R*shadow,(back[j]*light+31*reflectedDusk),cover)+sheen*62;
      pixels[idx+1]=lerp(G*shadow,(back[j+1]*light+13*reflectedDusk),cover)+sheen*36;
      pixels[idx+2]=lerp(B*shadow,(back[j+2]*light+8-19*reflectedDusk),cover)+sheen*11;
      pixels[idx+3]=255;
    }
  }
  g.putImageData(im,0,start);
  const near=(H-hy)/eye+4;
  for(const off of [0,.018,.244,.25,.334]){
    line(g,[...station(edge-off,far),...station(edge-off,near)],off===.25?'#382a277a':'#ffe5aeaf',off===0?2.23:1);
  }
  for(let i=0;i<2700;i++){
    const d=r(far,near),b=r(.001,3.7);
    const [x,y]=station(edge-b,d);
    if(x<0||y>H)continue;
    const w=d*r(.002,.023);
    const color=r.pick(['#20212886','#56514b61','#ffdb8d55','#dfeddf61']);
    ellipse(g,x,y,w*.71,w*r(.11,.29),color,r(-.2,.2));
  }
  for(let i=0;i<150;i++){
    const d=r(far,near),[x,y]=station(edge-r(.025,.85),d);
    line(g,[x,y,x+r(1,12)*d/260,y+.44],ink('#ffedaf',0,r(.24,.65)),r(.41,1.09));
  }
  for(let i=0;i<57;i++){
    const d=r(far,near),b=r.pick([r(.05,1.33),r(.41,2.4),r(.14,.53)]);
    const [x,y]=station(edge-b,d);
    const w=min(16,d*r(.012,.047)),a=r(-1.28,1.28);
    g.save();g.translate(x,y);g.scale(1,.52);g.rotate(a);g.scale(w,w);
    const c=r.pick(['#87612f','#d88d38','#b08a41','#943c23','#525828']);
    ellipse(g,.16,.19,.91,.39,'#23212b72');
    poly(g,[-1,0,-.38,-.28,-.21,-.4,.33,-.27,.95,-.43,.61,.09,.16,.35,-.55,.27],c);
    poly(g,[-1,0,-.21,-.4,.48,-.19,.95,-.43,.04,0],ink(c,37,.81));
    line(g,[-1.29,.14,.06,-.04,.83,-.38],'#e8b34c94',.066);
    g.restore();
  }
  for(let i=0;i<24;i++){
    const d=r(far+3,near-2);
    const [x,y]=station(edge,d);
    if(d>146&&r()>.27)continue;
    tuft(g,x+r(-4,1),y-1,d*r(.013,.065),r);
  }
  // Low end rail at the far lip.
  const [ex,ey]=station(edge-.35,far);
  for(let i=0;i<=5;i++){
    rect(g,ex-i*far*.73,ey-far*.77,.066*far,.77*far,'#48372c');
    rect(g,ex-i*far*.73,ey-far*.77,.018*far,.77*far,'#e9c489');
    if(i)quadWire(g,ex-i*far*.73,ey-.72*far,.73*far);
  }
  haze(g,ex,ey,149*k,76*k,'#efc880',.31,.4);
}
function quadWire(g,x,y,w){
  g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+w*.46,y+w*.21,x+w,y);
  g.strokeStyle='#504131';g.lineWidth=1.4;g.stroke();
}

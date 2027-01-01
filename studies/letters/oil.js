import {abs,clamp,sin,cos,rng,noise,ink,blend,ellipse,line,haze,rect} from './atelier.js';

// Dry, dragged strokes in the direction of the long edges. On a curved
// shade or a tuning knob the loaded edge of the brush follows the contour.
export function scumble(g,seed,step=5.3,opacity=1){
  const {width:w,height:h}=g.canvas,p=g.getImageData(0,0,w,h).data;
  const r=rng(seed),stride=w*4;
  g.save();g.globalAlpha=opacity;
  g.globalCompositeOperation='source-atop';
  for(let j=3;j<h-3;j+=step)for(let i=3;i<w-3;i+=step){
    const x=clamp(Math.round(i+r(-.56,.56)*step),3,w-4);
    const y=clamp(Math.round(j+r(-.56,.56)*step),3,h-4);
    const k=(x+y*w)*4;
    if(p[k+3]<43)continue;
    const local=[p[k],p[k+1],p[k+2]];
    const dx=p[k+13]-p[k-11],dy=p[k+stride*3+1]-p[k-stride*3+1];
    const edge=abs(dx)+abs(dy);
    const lit=local[0]>local[2]+16,light=r()>.54;
    const colour=lit?(light?'#ffc568':'#704033'):(light?'#aecddb':'#081d38');
    const hue=blend(local,colour,r(.028,.124));
    const level=light?r(0,13):r(-13,3);
    const a=edge>24?Math.atan2(-dx,dy):
      (h>w*2||x<w*.054||x>w*.946)&&y<h*.73?1.57:0;
    const angle=a+noise(x*.011,y*.015)*.16+r(-.057,.053);
    const scale=1-clamp((edge-14)/48)*.46;
    const extent=step*r(.46,2.02)*scale,breadth=step*r(.18,.57)*scale;
    const u=cos(angle)*extent,v=sin(angle)*extent;
    ellipse(g,x,y,extent,breadth,ink(hue,level,r(.43,.84)),angle);
    const xt=x+sin(angle)*breadth*.86,yt=y-cos(angle)*breadth*.86;
    if(light||edge>47)line(g,[xt-u*.92,yt-v*.92,xt+u*.73,yt+v*.73],ink(hue,level+24,r(.27,.76)),r(.53,1.38));
    if(r()<.27)line(g,[x-u*.51,y-v*.51,x+u*1.31,y+v*1.31],ink(hue,level-11,.57),.74);
  }
  g.restore();
}

// The varnish catches two different reflections. A narrow blue-grey one
// comes from the bay, a warm one reaches from the lamp onto the right rail.
export function sillLight(g,L,lit){
  const {W,H,ledge,shelf,radio:[x,y,s],cards:[cx,cy,d]}=L;
  const r=rng(5873);
  if(lit){
    haze(g,cx+d*83,cy-46*d,286*d,92*d,'#ff983c',.3,.62);
    haze(g,W*.483,y-32*s,W*.244,s*66,'#febc6c',.106,.74);
    haze(g,x+88*s,y-89*s,s*141,s*89,'#fbd796',.098,.52);
  }else{
    g.save();g.globalCompositeOperation='source-atop';
    haze(g,W*.61,shelf,W*.48,(H-shelf)*1.25,'#708ca9',.19,.53);
    haze(g,x-20*s,y-145*s,228*s,81*s,'#8fc1d6',.19,.33);
    for(let i=0;i<232;i++){
      const u=r(.03,.94)*W,v=r.pick([ledge+2,ledge+21,shelf+2,H*.934])+r(-3,3);
      rect(g,u,v,r(2,64),r(.32,2),ink('#a9cce0',r(-31,13),r(.04,.54)));
    }
    for(let i=0;i<112;i++){
      const u=r.pick([L.left-7,L.right+4])+r(-7,5);
      line(g,[u,r(0,ledge),u+.67,r(0,ledge)],ink('#64869c',r(-41,12),r(.02,.21)),r(.51,2.03));
    }
    g.restore();
  }
}

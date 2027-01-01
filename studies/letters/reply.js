// A small contact print tucked into the letter records a single departure.
// It lives in memory only. There is never a chain of saved canvases.
import {surface,min,lerp,smooth,sin,plate,rect,pin,line,grad,haze,ink} from './atelier.js';
import {replyPose} from './journey.js';
import {mark} from './paint.js';

export function develop(canvas){
  const scale=min(1,1080/canvas.width,1180/canvas.height);
  const g=surface(canvas.width*scale,canvas.height*scale);
  g.imageSmoothingQuality='high';
  g.drawImage(canvas,0,0,g.canvas.width,g.canvas.height);
  return g.canvas;
}
export function reply(g,L,m){
  if(!m.photo)return;
  const {photo,scene}=m,{W,H}=L;
  const [a,b,w,h,tilt]=replyPose(L),v=smooth(m.memory),arc=sin(v*Math.PI);
  const z=min(.794*W/photo.width,.746*H/photo.height);
  const x=lerp(a,W*.5,v)-21*arc,y=lerp(b,H*.503,v)-H*.153*arc;
  const width=lerp(w,photo.width*z,v),height=lerp(h,photo.height*z,v);
  const edge=lerp(w*.042,min(width,height)*.045,v);
  g.save();
  if(v)rect(g,0,0,W,H,ink('#0c1423',0,.36*v));
  g.translate(x,y);g.rotate(lerp(tilt,-.031,v)+.115*arc);
  haze(g,4,5+26*v,width*.77,height*.78,'#190e14',.82,.96);
  const sheet=grad(g,0,-height/2,0,height/2,'#e2d0ad','#fff4d2','#d2bd99');
  plate(g,-width/2-edge,-height/2-edge,width+2*edge,height+2.3*edge,2,sheet);
  // On the desk this small print is foreshortened, including in portrait.
  const sh=lerp(min(photo.height,photo.width*h/w*1.18),photo.height,v);
  const sw=lerp(min(photo.width,photo.height*w/h),photo.width,v);
  g.drawImage(photo,(photo.width-sw)/2,(photo.height-sh)*.418,sw,sh,-width/2,-height/2,width,height);
  const dark=[.36-.21*m.light,.12,.03,.16,.13,.11,.44-.216*m.heat,.06,.31][scene];
  rect(g,-width/2-edge,-height/2-edge,width+2*edge,height+2.3*edge,
    ink(scene===6?'#48120a':'#12202a',0,dark*(1-v)));
  if(b>L.seat&&v<.27){
    const d=edge*1.13;
    g.save();g.globalAlpha=1-v/.27;
    pin(g,-width*.09,-height*.51,d);
    line(g,[-width*.09-d,-height*.5,-width*.09+d,-height*.51],'#38251d',1.01);
    g.restore();
  }
  mark(g,width*.447,height*.379,min(width,height)*.0087,'#9c2e22ca');
  g.restore();
}

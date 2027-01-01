import {surface,abs,min,round,hypot,sin,cos,noise,fb,rng,clamp,exp,ink,mix,path,poly,line,grad,pin,ellipse,quad} from './atelier.js';
let grainMap;
function fibers(){
  if(grainMap)return grainMap;
  const w=926,h=426,g=surface(w,h),r=rng(18241),im=g.createImageData(w,h);
  const knots=[[123,74,24,8],[655,149,51,14],[370,319,32,9],[860,266,26,7]];
  for(let y=0,k=0;y<h;y++)for(let x=0;x<w;x++){
    const broad=noise(x/211,y/74);
    let v=y+6*broad+noise(x/93,y/33)*1.8+noise(x*.078,y*.13)*.57;
    let mark=0;
    for(const [cx,cy,rx,ry] of knots){
      if(abs(y-cy)>ry*4||abs(x-cx)>rx*3.2)continue;
      const u=(x-cx)/rx,d=(y-cy)/ry,r2=u*u+d*d;
      v-=d*ry*1.5*exp(-r2*.55);
      if(r2<2.6)mark+=(24*cos(r2*7)-36)*exp(-r2*.51);
    }
    const a=noise(.014*x,1.22*v),b=noise(.0033*x,.22*v);
    const rings=sin(v*1.27+b*1.89+broad*1.31);
    const stain=fb(x/66,y/24,4);
    const scuff=noise(.33*x,y*.85)+r(-.46,.46);
    const c=124+23*broad+24*b+16*a+26*stain+20*scuff+11*rings+mark-(a<-.76?31:0);
    im.data[k++]=c+3;im.data[k++]=c-1;im.data[k++]=c+2;im.data[k++]=255;
  }
  g.putImageData(im,0,0);
  for(let i=0;i<2800;i++){
    const x=r(0,w),y=r(0,h),end=x+r(2,63);
    quad(g,x,y,(x+end)/2,y+r(-.7,.7),end,y+r(-1.2,1.2),r.pick(['#1507146c','#ffc38665','#ffd5ad57','#16082055']),r(.17,.98));
  }
  grainMap=g.canvas;return grainMap;
}
let index=0;
export function resetWood(){index=0}
// A and B are the ends of one long edge. The direction of the fibers always
// follows the timber, including the oblique braces and foreshortened battens.
export function board(g,A,B,C,D,dark='#2d2122',light='#664335',detail=1){
  const dx=B[0]-A[0],dy=B[1]-A[1],w=hypot(dx,dy);
  if(w<.1)return;
  const nx=-dy/w,ny=dx/w;
  const d0=(D[0]-A[0])*nx+(D[1]-A[1])*ny,d1=(C[0]-B[0])*nx+(C[1]-B[1])*ny;
  const d=abs(d0)>abs(d1)?d0:d1,h=abs(d);
  if(h<.07)return;
  const pts=[...A,...B,...C,...D];
  const fill=grad(g,...A,A[0]+d*nx,A[1]+d*ny,dark,[.1,mix(dark,light,.38)],[.52,mix(dark,light,.62)],light);
  poly(g,pts,fill);
  const r=rng(6079+(++index)*9277);
  if(h>=1.45&&w>=4&&detail>0){
    g.save();g.clip();
    g.transform(dx/w,dy/w,nx,ny,...A);
    g.globalCompositeOperation='overlay';g.globalAlpha=clamp(.97*detail);
    const sw=min(926,w*r(.94,1.47)+99),sh=min(417,h*r(1.21,2.62)+15);
    g.drawImage(fibers(),r(0,926-sw),r(0,426-sh),sw,sh,-w*.18,min(0,d)-1,w*1.38,h+2);
    g.restore();
  }
  const highlight=clamp(h*.044,.48,2.05);
  line(g,[...A,...B],'#140e1711',highlight);
  line(g,[...C,...D],ink(light,56,detail*.64),highlight);
  if(h>12&&detail>0){
    g.save();path(g,pts);g.clip();
    g.transform(dx/w,dy/w,nx,ny,...A);
    const n=round(h*detail*.31);
    for(let i=0;i<n;i++){
      const x=r(-.18,.97)*w,y=r()*d,l=r(.02,.36)*w;
      const col=r.pick(['#1a1015a8','#efb67055','#fde6a426','#130c158c']);
      line(g,[x,y,x+l*.32,y+r(-1.5,1.5),x+l*.7,y+r(-2,2),x+l,y+r(-1.6,1.6)],col,r(.43,1.61));
    }
    g.restore();
  }
}
export function batten(g,x,y,w,h,dark,light,along=true){
  if(along)board(g,[x,y],[x+w,y],[x+w,y+h],[x,y+h],dark,light);
  else board(g,[x,y],[x,y+h],[x+w,y+h],[x+w,y],dark,light);
}
export function beam(g,x,y,xx,yy,w,a,b){
  const angle=Math.atan2(yy-y,xx-x),c=sin(angle)*w*.5,d=cos(angle)*w*.5;
  board(g,[x+c,y-d],[xx+c,yy-d],[xx-c,yy+d],[x-c,y+d],a,b);
}
export function bolt(g,x,y,r){
  ellipse(g,x,y,r*1.22,r*1.28,'#120f14bd');
  pin(g,x,y,r);
  line(g,[x-r*.49,y+r*.21,x+r*.47,y-r*.23],'#211820ca',r*.36);
}

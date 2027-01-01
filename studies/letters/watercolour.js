import {clamp,noise,rng,round,surface,ink,ellipse,cos,sin,tau,poly,line} from './atelier.js';

// A pool dries from the outer rim. Traces of the first wash stay visible
// through the next, with a dark tide line where the brush left the paper.
export function pool(g,r,x,y,a,b,angle,color,alpha){
  const seed=r(0,600);
  g.save();g.translate(x,y);g.rotate(angle);
  for(let j=0;j<3;j++){
    const edge=[];
    for(let i=0;i<49;i++){
      const t=i*tau/48,c=cos(t),s=sin(t);
      const radius=1-.042*j+.29*noise(3*c+seed,2*s)+.15*noise(7*c,6*s+seed)+r(-.06,.06);
      edge.push(a*c*radius,b*s*radius);
    }
    poly(g,edge,ink(color,0,alpha*.37));
    if(j===1)line(g,edge.slice(6,64),ink(color,-38,alpha*.86),r(.58,1.61));
  }
  g.restore();
}

// The same paper under the sea and the objects. A fine rough edge follows
// the tooth, a coarser one follows the wet path. A little colour diffuses
// across it. Where the water recedes the pigments gather into a dark seam.
export function dry(g,seed,amount=1,cabin){
  const [cx,cy,rim]=cabin?.rim??[0,0,0];
  const {width:w,height:h}=g.canvas,r=rng(seed);
  const small=surface(w/5,h/5),broad=surface(w,h,true);
  small.imageSmoothingQuality='high';
  small.drawImage(g.canvas,0,0,small.canvas.width,small.canvas.height);
  broad.drawImage(small.canvas,0,0,w,h);
  const wash=broad.getImageData(0,0,w,h).data,base=g.getImageData(0,0,w,h).data;
  const image=g.createImageData(w,h),p=image.data;
  for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i+=4){
    if(!base[i+3])continue;
    const deck=cabin&&y>cabin.shelf-36;
    const brass=cabin&&(x-cx)**2+(y-cy)**2<(rim*1.19)**2;
    const wall=cabin&&!brass&&!deck;
    const a=wall?x*1.38:deck?x*.72:x,b=wall?y*.66:deck?y*2.1:y;
    const wet=noise(a*.009+seed,b*.012),vein=noise(a*.035,b*.043+seed);
    const fibre=noise(x*.21,y*.24),fleck=r(-1,1);
    const q=wet+.47*vein+.25*noise(a*.116+71,b*.096)+fibre*.09+fleck*.046;
    const pool=clamp(1-Math.abs(q-.285)*21)+.7*clamp(1-Math.abs(q+.52)*28);
    const paper=clamp(.54+(q-.32)*8)*(.089+.046*fibre)+clamp(q*.19,-.066,.2);
    const u=round((1.3*vein+.95*fibre+fleck*.57)*amount);
    const v=round((1.14*noise(x*.045+seed,y*.037)+noise(x*.27+3,y*.22)+r(-.51,.51))*amount);
    let k=i+(u+v*w)*4;
    if(x+u<0||x+u>=w||y+v<0||y+v>=h||base[k+3]<80)k=i;
    const water=amount*((deck?.18:.27)+.12*wet+.08*vein);
    const drift=amount*(.55+.14*vein);
    const colour=amount*(.027+paper*(wall?.59:brass?.35:deck?.23:.54));
    const edge=amount*(Math.min(0,base[k+1]-wash[k+1])*.31-pool*13);
    const salt=(r()+r()-1)*11+amount*(fibre*5+fleck*3)+edge;
    for(let c=0;c<3;c++){
      const pigment=base[i+c]+(base[k+c]-base[i+c])*drift+(wash[k+c]-base[k+c])*water;
      const granule=amount*(c===0?3*vein:c===1?wet*4+(wall?5:1):6-6*wet-4*vein);
      p[i+c]=pigment+((c===0?250:c===1?229:182)-pigment)*colour+salt+granule;
    }
    p[i+3]=base[i+3];
  }
  g.putImageData(image,0,0);
}

// Burnt sienna, ochre, green copper salts and little islands of untouched
// paper. Kept tangent to the curve, even on the part in deep shade.
export function copper(g){
  const r=rng(12817);
  g.save();g.beginPath();g.arc(0,0,469,0,tau);g.arc(0,0,403,0,tau,true);g.clip();
  for(let i=0;i<116;i++){
    const t=r(0,tau),b=r(404,465),lit=cos(t-.97);
    const c=r.pick(['#663433','#9b4828','#d36e31','#ffb634','#284b54',lit>0?'#ffefa0':'#324354']);
    pool(g,r,cos(t)*b,sin(t)*b,r(5,49),r(2,18),t+1.57,c,r(.09,.39));
  }
  for(let j=0;j<19;j++){
    const t=r(0,tau),b=r.pick([411,449,455,460]),x=b*cos(t),y=b*sin(t);
    for(let i=0;i<20;i++){
      const a=r(-18,18),v=r.tri()*3.7;
      ellipse(g,x+a*sin(t)+v*cos(t),y-a*cos(t)+v*sin(t),r(.46,5.9),r(.2,2.46),
        ink(r.pick(['#5ca289','#346161','#ecbf70','#88c7ae']),r(-19,12),r(.25,.94)),t+1.59);
    }
  }
  for(let i=0;i<530;i++){
    const t=r.pick([r(3.38,4.82),r(.28,1.43)]),b=r.pick([409,417,424,449,463])+r(-3,3);
    g.beginPath();g.arc(0,0,b,t,t+r(.001,.063));g.lineWidth=r(.36,3.13);
    g.strokeStyle=ink('#fff4bd',r(-26,18),r(.17,.82));g.stroke();
  }
  g.restore();
}

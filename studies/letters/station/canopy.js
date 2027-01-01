import {sin,cos,PI,max,clamp,rng,line} from '../atelier.js';
import {breeze} from './weather.js';

// A branch that reaches over the line. Each petiole carries the position and
// rotation of its parent. The underside flashes briefly as the blade rolls.
function grow(){
  const r=rng(34046),limbs=[];
  function twig(x,y,z,len,a,radius,count,depth=0){
    let j=count;
    while(j-->0){
      a+=r(-.19,.2)+.038;
      const xx=x+len*cos(a),yy=y+len*sin(a),zz=z+r(-17,18);
      const joint={x,y,z,xx,yy,zz,radius,leaves:[]};
      limbs.push(joint);
      if(depth<2&&(depth===0||j%2===1))
        twig(xx,yy,zz,len*r(.51,.75),a+r(.59,1.26)*(j%2?1:-1),radius*.42,depth?3:4,depth+1);
      if(depth===2||j===0||depth===1){
        const n=depth===2?4:3;
        for(let i=0;i<n;i++){
          const ang=r(.21,2.86)-(xx>250?.28:0);
          const size=r(12,27);
          joint.leaves.push({ang,size,phase:r(0,2*PI),roll:r(-1.19,1.2),
            tint:clamp(r(.015,.65)+xx*.00039+yy*.00071),stalk:r(.52,1.34)});
        }
      }
      x=xx;y=yy;z=zz;radius*=.74;
    }
  }
  twig(0,22,11,59,-.17,22,8);
  twig(26,25,38,49,.72,12,5);
  twig(13,17,-48,37,1.4,12,6);
  return limbs;
}
const tree=grow();
const paint=['#0e1c20','#132b29','#203d29','#2c4c2d','#365b2a','#56742c','#73852b','#96982a','#b0ad34','#cabb3d','#e3c94a','#ffda57','#ffe787'];
const maple=['#301f26','#562429','#7b2c29','#982b24','#af3a25','#c7492b','#ce5731','#dd6834','#e5813c','#e9984b','#e5af61','#ffcc7c','#ffdf9d'];
const side=[0,0,-.41,-.04,-.24,.12,-.48,.16,-.3,.2,-.69,.49,-.38,.42,
  -.45,.55,-.13,.38,-.21,.58,-.105,.55,-.12,.73,-.06,.72,0,1.06];
const blade=new Map();
function face(s){
  if(blade.has(s))return blade.get(s);
  const p=new Path2D();p.moveTo(0,0);
  for(let i=2;i<side.length;i+=2)p.lineTo(side[i]*s,side[i+1]);
  p.closePath();blade.set(s,p);return p;
}
export function canopy(g,L,t,print=false,wake=0){
  const colors=print?maple:paint,palette=t=>colors[Math.floor(clamp(t)*(colors.length-1))];
  const {W,H,k,q}=L,s=k*(1-.15*q),vx=W+22*k,vy=H*(.005+.048*q);
  const wind=breeze(t-.24)+wake*.47;
  function point(x,y,z){
    const h=(x+.48*y)/475,flex=h*h;
    const u=sin(t*2.21-x*.0071+y*.01),dy=wind*(64+16*u)+8*u;
    const depth=1280/(1280+z+29*wind*h);
    return [vx-(x+wind*(17*h+7*u))*s*depth,vy+(y+flex*dy)*s*depth,depth*s];
  }
  const frame=tree.map(j=>point(j.xx,j.yy,j.zz));
  g.save();g.lineCap='round';
  for(let i=0;i<tree.length;i++){
    const j=tree[i],a=point(j.x,j.y,j.z),b=frame[i],w=j.radius*s;
    line(g,[a[0],a[1],b[0],b[1]],w>2?'#1c1b1a':'#353521',max(.56,w));
    if(w>4)line(g,[a[0],a[1]+w*.36,b[0],b[1]+w*.36],'#ac793750',w*.19);
  }
  for(let i=0;i<tree.length;i++){
    const j=tree[i],[x,y,size]=frame[i];
    for(const leaf of j.leaves){
      const wave=sin(t*3.1+leaf.phase+j.xx*.032),jitter=wave*wind+.1*sin(t*1.6+leaf.phase);
      const a=leaf.ang+.22*jitter+.34*wind;
      const turn=leaf.roll+.46*jitter+.13*wind;
      const l=leaf.size*size,d=l*leaf.stalk,w=cos(turn);
      const X=x-d*cos(a),Y=y+d*sin(a);
      if(X<-l||X>W+l||Y<-l)continue;
      line(g,[x,y,X,Y],'#34371da8',.84*size);
      const c=leaf.tint+.16*sin(turn+a)-.072+.057*jitter;
      const slope=sin(turn)*.163+.065;
      const A=sin(a)*l*w,B=cos(a)*l*w,C=-cos(a)*l,D=sin(a)*l;
      g.save();g.transform(A,B,C,D,X,Y);
      g.fillStyle=palette(c-slope);g.fill(face(-1));
      g.fillStyle=palette(c+slope);g.fill(face(1));
      g.restore();
      if(l>15){
        line(g,[X,Y,X+C*.83,Y+D*.83],c>.54?'#ffe89679':'#bcce6c52',.67*size);
        if(c>.71)line(g,[X-.105*A+C*.55,Y-.105*B+D*.55,X+C,Y+D],'#ffdc8491',.76*size);
      }
    }
  }
  g.restore();
}

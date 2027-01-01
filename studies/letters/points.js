import {clamp,floor,sin,cos,noise,rng,ink,ellipse,blend} from './atelier.js';

const golden=['#ffab53','#ffc95d','#fff49d','#ed7063','#feab68'];
const sea=['#25799a','#3852a1','#1ea794','#6c4bba','#496598'];
const chalk=['#ffeed0','#fbf4d2','#78d4dc','#fc9c6e','#fff9c1'];
const wood=['#ffb436','#ff8b27','#ffd966','#e75a3a','#f37644'];
const shade=['#443379','#334d94','#7a3682','#452754','#904478'];

// The same juxtaposed notes as the houses across the bay. With distance
// the warm and cool colours mix in the eye. On the porch we can separate
// them a little more, and turn the stroke along the grain of the boards.
export function touches(g,step,seed,{bottom,horizon,porch=false,strength=1}={}){
  const {width:w,height}=g.canvas,h=bottom??height;
  const p=g.getImageData(0,0,w,h).data,r=rng(seed);
  const outside=horizon!==undefined;
  g.save();g.globalCompositeOperation='source-atop';g.globalAlpha=strength;
  for(let j=0;j<h;j+=step)for(let i=0;i<w;i+=step){
    const x=clamp(floor(i+step*r(-.64,.64)),0,w-1),b=clamp(floor(j+step*r(-.49,.49)),0,h-1),a=(x+b*w)*4;
    if(p[a+3]<96)continue;
    const local=[p[a],p[a+1],p[a+2]],light=r()>.47;
    const v=b>horizon?(b-horizon)/(h-horizon):0;
    const bright=!outside&&p[a+1]>165;
    const c=r.pick(light?(r()<(outside?.44:.29)?chalk:outside?golden:wood):outside?sea:shade);
    const tint=outside?r(.07,.29)+.042*v:bright?r(.1,.24):r(.14,.42);
    const hue=blend(local,c,tint);
    const value=light?r(6,31):r(-22,8),d=step*r(.52,1.22);
    const t=.43*noise(x*.007,b*.009)+r(-.52,.51)-.19;
    const upright=porch&&b>h*.043&&b<h*.712&&(x<w*.066||x>w*.915);
    const angle=upright?t*.74+1.62:t*(v>0?.54:1);
    const reach=d*(v>0?1.12+v:1),l=step*r(.26,.62);
    ellipse(g,x,b,reach,l,ink(hue,value,r(.48,.93)),angle);
    if(r()<.32)ellipse(g,x+sin(angle)*l*.77,b-cos(angle)*l*.77,reach*.82,.71,ink(hue,value+19,.7),angle);
  }
  g.restore();
}

// A patch of light travels a few inches with the same branch that interrupts
// it. The individual specks of pigment are anchored to the timber.
export function sunlight(L){
  const {W,H,k,shelf}=L,r=rng(55011),spots=[];
  for(let j=0;j<46;j++){
    const x=r(-15,W*.371),y=r(shelf-H*.054,H*.913);
    const scatter=[],count=r(5,12);
    for(let i=0;i<count;i++){
      const col=r.pick(i%3?['#ffc742','#fff787','#ffeca2','#ff8d31']:shade);
      const a=r.tri()*21*k,b=r.tri()*8*k;
      scatter.push([x+a,y+b,k*r(2,11),k*r(1.4,3.46),col,r(-.52,.15),a/41+b/35]);
    }
    spots.push({phase:r(0,6.28),scatter});
  }
  return (g,t,air)=>{
    const wind=air.at(-.59);
    g.save();
    for(const {phase,scatter} of spots){
      const x=.5+.21*sin(t*1.21+phase)+wind*.48*cos(3.44*t+phase);
      for(const [u,v,w,h,col,a,shift] of scatter){
        g.globalAlpha=.68*clamp(x+.32*sin(phase+shift*2+t*.89)-.14);
        ellipse(g,u,v,w,h,col,a);
      }
    }
    g.restore();
  };
}

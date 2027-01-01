import {rng} from '../../src/audio/rng.js';

const {sin,cos,PI}=Math;
const clamp=x=>Math.min(1,Math.max(0,x));
const tones=[[27,52,76],[22,78,77],[48,103,63],[119,142,54],
             [172,181,59],[215,191,50],[248,220,86],[255,245,157]];
const sun=Array.from({length:141},(_,i)=>{
  const j=Math.min(6,Math.floor(i/20)),p=i/20-j;
  return 'rgb('+tones[j].map((v,k)=>Math.round(v+(tones[j+1][k]-v)*p)).join(' ')+')';
});
const color=v=>sun[Math.round(clamp(v)*140)];

// A small branch, two forks. Each leaf has its own pitch, roll and suppleness.
// The roots sit just inside the foliage on the two different paintings.
function sapling(seed){
  const roll=rng(seed),nodes=[];
  function stem(parent,count,angle,step,width){
    for(let j=0;j<count;j++){
      const last=j===count-1,blades=[];
      for(const side of last?[-1,0,1]:[-1,1]){
        if(!last&&j%2&&side===1&&roll()<.58)continue;
        blades.push({angle:side*roll.range(.63,1.27)+.22,phase:roll()*2*PI,
          length:roll.range(21,34)*(last?.91:1),pitch:roll.range(-.63,.7),
          roll:roll.range(-1.1,1.13),value:roll.range(.18,.79)});
      }
      nodes.push({parent,step:step*roll.range(.83,1.12),angle:angle+.066*j+roll.range(-.16,.16),
        depth:roll.range(-.31,.22),width:width*(1-.65*j/count),blades});
      parent=nodes.length-1;
    }
  }
  stem(-1,8,.03,20,3.4);
  stem(1,4,.86,17,2.2);
  stem(3,4,-.50,15,1.8);
  stem(4,3,.98,15,1.6);
  return nodes;
}
const tree=sapling(921);
const view=({x,y,z})=>[x*490/(490+z),y*490/(490+z)];
// Sun direction (.56,-1,.63). Intersect each ray with the floor, relative
// to the base of the twig. A blade turned edge-on can still cast a wide shadow.
const floor=({x,y,z})=>[x+.56*y,-z-.63*y];

function grow(t,air){
  const trunk={x:0,y:0,z:0,reach:0},joints=[],leaves=[];
  for(const node of tree){
    const parent=joints[node.parent]??trunk;
    const {step,width}=node,reach=parent.reach+step,k=reach/158;
    const wind=air.at(-.49-.21*k);
    const bend=k*(.70*wind+.066*sin(2.13*t-3*k)+.17*wind*cos(4*t-3*k));
    const a=node.angle-bend,p=node.depth+.61*k*wind;
    const joint={parent,reach,width,x:parent.x+step*cos(a)*cos(p),
      y:parent.y+step*sin(a)*cos(p),z:parent.z+step*sin(p)};
    joints.push(joint);
    for(const b of node.blades){
      const flutter=sin(5.21*t+b.phase-1.2*k)+.42*cos(t*8.03+k+b.phase);
      const theta=a+b.angle+.17*wind*flutter;
      const pitch=b.pitch+.52*wind+.12*flutter*wind;
      const roll=b.roll+.93*wind*sin(t*3+b.phase)+.24*wind*flutter;
      const dx=cos(theta),dy=sin(theta),dp=sin(pitch),cp=cos(pitch),sr=sin(roll),cr=cos(roll);
      // Columns of a rotated leaf frame: midrib, cross vein and face normal.
      const ux=dx*cp,uy=dy*cp,uz=dp;
      const vx=-dy*cr-dx*dp*sr,vy=dx*cr-dy*dp*sr,vz=cp*sr;
      const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;
      const blade=(u,v,z)=>({x:joint.x+b.length*(u*ux+v*vx+z*nx),
        y:joint.y+b.length*(u*uy+v*vy+z*ny+.17*u*u),z:joint.z+b.length*(u*uz+v*vz+z*nz)});
      const light=.43*nx-.76*ny+.48*nz;
      const value=.53*b.value+.14*k+.24*light+.09;
      const root=joint,mid=blade(.49,0,-.11),tip=blade(1,0,.04);
      const edges=[-1,1].map(s=>[blade(.16,.23*s,.04),blade(.48,.32*s,.03),blade(.8,.125*s,.01)]);
      leaves.push({root,mid,tip,edges,value,shade:.167*(vx*.46-vy+.2),z:joint.z+b.length*uz*.5});
    }
  }
  leaves.sort((a,b)=>b.z-a.z);
  return {joints,leaves};
}

function draw(g,{joints,leaves},shadow){
  const project=shadow?floor:view;
  if(shadow)g.fillStyle=g.strokeStyle='#402655';
  g.lineCap='round';
  for(const j of joints){
    if(!shadow)g.strokeStyle=j.width>1.6?'#674c29':'#7d7029';
    g.lineWidth=j.width;g.beginPath();g.moveTo(...project(j.parent));g.lineTo(...project(j));g.stroke();
  }
  for(const blade of leaves){
    const {edges,value,shade}=blade;
    const root=project(blade.root),mid=project(blade.mid),tip=project(blade.tip);
    for(let s=0;s<2;s++){
      const [base,edge,end]=edges[s].map(project);
      g.beginPath();g.moveTo(...root);
      g.quadraticCurveTo(...base,...edge);g.quadraticCurveTo(...end,...tip);
      g.quadraticCurveTo(...mid,...root);
      if(!shadow){
        const v=value+(s?shade:-shade);
        const ink=g.createLinearGradient(...root,...tip);
        ink.addColorStop(0,color(v-.19));ink.addColorStop(.64,color(v+.06));
        ink.addColorStop(1,color(v+.18));g.fillStyle=ink;
      }
      g.fill();
      if(!shadow){
        const dx=edge[0]-mid[0],dy=edge[1]-mid[1];
        const tilt=Math.atan2(tip[1]-root[1],tip[0]-root[0]);
        for(let j=0;j<3;j++){
          const a=.46+.19*j,b=(j-1)*.21;
          const x=mid[0]+a*dx+b*(tip[0]-root[0]),y=mid[1]+a*dy+b*(tip[1]-root[1]);
          g.fillStyle=j===1?(s?'#fff28596':'#fd995984'):(s?'#30688582':'#3c57597d');
          g.beginPath();g.ellipse(x,y,j===1?4.41:2.66,1.61,tilt+.46*(s-.5),0,PI*2);g.fill();
        }
      }
    }
    if(shadow)continue;
    g.lineWidth=.83;g.strokeStyle='#ffeca06b';
    g.beginPath();g.moveTo(...root);g.quadraticCurveTo(...mid,...tip);g.stroke();
    const [base,edge,end]=edges[0].map(project);
    g.lineWidth=.81;g.strokeStyle=value>.54?'#fff2a479':'#b3bb5d46';
    g.beginPath();g.moveTo(...base);g.quadraticCurveTo(...edge,...end);g.stroke();
  }
}

export function sprigs(g,L,t,air,shadow=false){
  const {W,H,k,q,shelf}=L;
  const twigs=[[.033,.174,.53,1.21],[.116,.065,-.16,.93],[.008,.314,.31,1.05],[.032,.104,-.09,1.28]];
  let i=0;
  for(const [u,v,a,s] of twigs){
    const tree=grow(t+.61*i++,air);
    g.save();
    if(shadow){
      g.translate(W*(u+.015),shelf+(.45*v+.04)*H);
      g.scale(1.21*k,.48*k);g.globalAlpha=.36;
    }else{
      g.translate(W*u,H*v);g.rotate(a);g.scale(k*s,k*s);
    }
    draw(g,tree,shadow);g.restore();
  }
}

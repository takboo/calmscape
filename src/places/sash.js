import {gradient,halo} from './seascape.js';

export function grip({l,r,x,s,width,format,pane:[,top,,bottom]},value){
  const w=format==='Tall'?36:29,inset=Math.max(24/s,23)-w/2;
  const left=Math.max(l,inset-x/s),right=Math.min(r,(width-x)/s-inset);
  const travel=right-left-w;
  return {x:left+w/2+travel*value,y:top+(bottom-top)*.42,w,top,bottom,travel,left,right};
}

function pull(g,lit,held){
  function plate(w,h,r,fill,y=0){
    g.fillStyle=fill;
    g.beginPath();g.roundRect(-w/2,y-h/2,w,h,r);g.fill();
  }
  plate(22,74,6,'#16151a');
  plate(20,71,5,gradient(g,-9,-34,10,35,
    '#75614d','#c6955b','#94673e','#503d31','#936239','#dcaf6e','#745136'));
  g.save();g.clip();
  for(let i=1;i<23;i++){
    g.fillStyle=i%3?'#ffe3a766':'#3f291e77';
    g.fillRect(18*(i*.73%1)-9,68*(i*.39%1)-34,i%3+1,.8);
  }
  g.restore();
  plate(15,53,6,'#eec990',1);
  plate(15,53,6,gradient(g,-7,-7,7,4,'#231916','#171415','#473328','#ab7a49'));
  plate(10,45,5,gradient(g,0,-21,0,22,'#101015','#232020','#493626'));
  for(const y of [-30,30]){
    plate(3,3,2,'#36271f',y);
    plate(2,1,1,'#e0b680',y+1);
  }
  if(!lit)plate(20,71,5,'#15243d38');
  if(held)plate(20,71,5,'#140f163d');
}

export function slide(g,{format,size:[W,H],l,r,lamp},{x,y,w,top,bottom,left,right},lit,held){
  const art=document.getElementById((lit?'home':'dark')+format);
  const sx=art.naturalWidth/W,sy=art.naturalHeight/H,tall=format==='Tall';
  const h=bottom-top,d=x+w/2,L=lamp[0];
  function rect(x,y,w,h,fill){
    g.fillStyle=fill;g.fillRect(x,y,w,h);
  }
  if(d<right-.001){
    g.save();g.beginPath();g.rect(d-1,top,right-d+1,h);g.clip();
    // Only the bevel bends the view. The lamp reflection stays in the room.
    if(sx)g.drawImage(art,(d+2)*sx,top*sy,3*sx,h*sy,d,top,6,h);
    rect(d,top,right-d,h,gradient(g,0,top,0,bottom,'#92c1ee1b','#abd1f408','#6b9dba18'));
    rect(d,top,right-d,h,gradient(g,d,top,d+210,top+72,
      '#c8edff00','#c8edff15','#c8edff00','#c8edff07','#c8edff00'));
    if(lit)halo(g,L-43,bottom-46,136,'#ffc16e',.13);
    rect(d,top,18,h,gradient(g,d,0,d+18,0,'#0f172473','#94b9ce14','#0f172400'));
    rect(d+4,top,1,h,gradient(g,0,top,0,bottom,'#aadaff10','#badaef5a','#aadaff00'));
    for(const [v,dir] of [[top,1],[bottom,-1]]){
      if(sx)g.drawImage(art,l*sx,(bottom+(tall?12:9))*sy,(r-l)*sx,7*sy,d-1,v,r-l,dir*6);
      rect(d-1,v,right-d+1,dir*6,gradient(g,0,v,0,v+dir*6,
        '#101a28','#25273b4f',dir>0?'#20263899':'#7599b88a','#101b29'));
    }
    g.restore();
  }
  // Cut the sash and the recessed jambs from the grain of the same beam.
  function upright(center,width,fixed){
    const distance=(center-L)/260;
    g.save();g.translate(center,top);g.scale(width/30,h/270);
    g.beginPath();g.rect(-15,0,30,270);g.clip();
    rect(-15,0,30,270,'#3d342e');
    if(sx)g.drawImage(art,(tall?332:790)*sx,6*sy,24*sx,(tall?216:143)*sy,-15,0,30,270);
    rect(-15,0,30,270,gradient(g,-15,0,15,0,
      '#101827e6','#68514362','#51362621','#59443417','#1f1c2178','#0d1723'));
    rect(-12,0,1.5,270,gradient(g,0,0,0,270,'#91b8cd14','#c9d4d388','#d8b17490','#899fa93d'));
    rect(12,0,1,270,'#859eae77');
    if(lit)halo(g,27,244,184,'#f7a848',.32*Math.exp(-distance*distance));
    for(const v of [0,270])halo(g,0,v,28,'#0a111c',.86);
    if(fixed)rect(-15,0,30,270,'#0b15268c');
    else{
      g.translate(0,270*(y-top)/h);
      pull(g,lit,held);
    }
    g.restore();
  }
  if(left>l)upright((left+l)/2,left-l+2,true);
  if(right<r)upright((right+r)/2,r-right+2,true);
  upright(x,w);
}

import {surface,min,max,clamp,sin,cos,rng,rect,ellipse,poly,line,grad,haze} from '../atelier.js';
import {bolt} from '../joinery.js';
import {plank} from '../woodcut.js';

function cord(g,x0,y0,x1,y1){
  g.save();g.lineCap='round';
  line(g,[x0,y0,x1,y1],'#221b1c',5.6);
  line(g,[x0,y0,x1,y1],'#a55d32',3.83);
  for(let i=0;i<20;i++){
    const u=i/20,x=x0+(x1-x0)*u,y=y0+(y1-y0)*u;
    line(g,[x-1.46,y,x+.66,y+1.32],'#efc378',1.24);
  }
  g.restore();
}
let tile;
export function nameplate(g,L,motion){
  tile??=plank();
  const [x,y,s]=L.board,{angle,lift}=motion;
  const a=clamp(lift,0,1);
  g.save();g.translate(x,y);g.scale(s,s);
  haze(g,-5,168,127,271,'#100d15',.49,.61);
  g.save();g.translate(-6-20*a,7+10*a);g.rotate(angle);
  g.fillStyle='#100c14a3';g.beginPath();g.roundRect(-56,47,112,260,7);g.fill();g.restore();
  g.rotate(angle);g.scale(1-.04*a,1-.076*a);
  const w=5+5*a;
  poly(g,[-55,56,-55-w,62,-55-w,296,-48,310,48,309,54,301,54,74],'#4a2a1e');
  line(g,[-54-w,62,-55-w,295,-49,305],'#a26038',1.3);
  g.drawImage(tile,-67,42,134,283);
  cord(g,-29,65,0,.4);cord(g,29,65,0,0);
  line(g,[0,-3,0,7],'#603122',7.3);
  bolt(g,0,0,7.4);
  g.restore();
}

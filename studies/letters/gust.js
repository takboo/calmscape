import {surface,sin,cos,clamp} from './atelier.js';
import {arrival} from './weather.js';

const cap=clamp;
// The smooth sea reflects the sky. Broken water shows a deeper blue. Paint the
// broad change in the reflection at low resolution, keeping the fine ridges crisp.
const cols=83,rows=39;
let wash;
const delays=Array.from({length:cols*rows},(_,i)=>{
  const u=(i%cols+.5)/cols,d=(Math.floor(i/cols)+.5)/rows;
  const delay=arrival(u,d)+.16*sin(63*u+5*d)*cos(41*d)+.092*cos(98*d-6*u);
  return {delay,fade:cap((d-.065)*10)};
});
export function roughWater(g,l,y,w,h,air){
  if(!wash){
    const c=surface(cols,rows),pixels=c.createImageData(cols,rows);
    wash={layer:c.canvas,c,pixels};
  }
  const {layer,c,pixels}=wash;
  for(let i=0;i<delays.length;i++){
    const j=i*4;
    const {delay,fade}=delays[i];
    const crest=air.gust(delay),edge=air.gust(delay+.83);
    pixels.data[j]=14+edge*41;
    pixels.data[j+1]=78+edge*122;
    pixels.data[j+2]=109+edge*85;
    pixels.data[j+3]=Math.round(fade*(164*crest**2+55*edge));
  }
  c.putImageData(pixels,0,0);
  g.drawImage(layer,l,y,w,h);
}

import {rng} from '../../src/audio/rng.js';
import {burst,mode,place,rainfall} from '../letters/rain.js';
import {breeze} from '../letters/station/weather.js';

const sr=24000,length=12,overlap=2;
const {sin,cos,PI,round}=Math;
const pair=n=>[new Float32Array(n),new Float32Array(n)];
function bead(r){
  const a=new Float32Array(round(sr*.22));
  burst(a,sr,r,.0003,.15,2175,.008,.0007);
  mode(a,sr,.001,r.range(416,758),.025,.026,.066);
  for(let j=0;j<3;j++)mode(a,sr,r.range(.005,.029),r.range(600,1522),.016,.014,.108);
  return a;
}

// Each patch of forest is new, but seekable. Only the distant air is
// crossfaded. Every visible impact is drawn once at its own depth.
export function mountainRain(c,seed,water){
  const history=new Map();
  function forest(sec){
    const tile=Math.floor(sec/length);
    function piece(i){
      let stream=history.get(i);
      const t=sec-i*length;
      if(!stream||stream.time>t){
        stream={time:0,next:rainfall(sr,615+seed+8111*i)};
        history.set(i,stream);
      }
      let result;
      for(;stream.time<=t;stream.time++)result=stream.next();
      return result;
    }
    for(const key of history.keys())if(key<tile-1||key>tile)history.delete(key);
    const current=piece(tile),age=sec%length;
    const previous=age<overlap&&tile>0?piece(tile-1):null;
    const pcm=pair(sr);
    const sky=t=>.924+.093*cos(t/151)+.074*sin(t/36.5)+.101*sin(t/83.1);
    const gain=t=>sky(t)*(.74+.32*breeze(t));
    const wind=Array.from({length:11},(_,i)=>gain(sec+i/10));
    for(let i=0;i<sr;i++){
      const f=i/sr,a=(age+f)/overlap*PI/2,k=Math.floor(f*10);
      const w=wind[k]+(wind[k+1]-wind[k])*(f*10-k);
      const u=previous?sin(a):1,v=previous?cos(a):0;
      for(let ch=0;ch<2;ch++){
        let y=u*(1.30*current.distant[ch][i]+.985*current.near[ch][i]);
        if(previous)y+=v*(1.30*previous.distant[ch][i]+.985*previous.near[ch][i]);
        pcm[ch][i]=w*y;
      }
    }
    return pcm;
  }
  return function render(start,seconds){
    const a=pair(sr*seconds);
    for(let i=0;i<seconds;i++){
      const bed=forest(start+i);
      for(let ch=0;ch<2;ch++)a[ch].set(bed[ch],i*sr);
    }
    // A previously landing droplet can still be sounding across a seam.
    const hits=water(start-.42,start+seconds);
    if(hits.length){
      const spill=round(.5*sr),p=pair(a[0].length+2*spill);
      for(const d of hits){
        const pulse=bead(rng((seed+round(120*d.t)*179)>>>0));
        place(p,spill+round(sr*(d.t-start)),sr,pulse,1.8*(d.x-.5),d.distance,.56*d.strength**2);
      }
      for(let ch=0;ch<2;ch++)for(let i=0;i<a[ch].length;i++)a[ch][i]+=p[ch][spill+i];
    }
    const b=c.createBuffer(2,seconds*sr,sr);
    for(let ch=0;ch<2;ch++)b.copyToChannel(a[ch],ch);
    return b;
  };
}

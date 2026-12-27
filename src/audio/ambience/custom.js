import {filter,gain,target} from '../nodes.js';
// Two overlapping passes. Sample the equal-power curve with smoothed automation.
function cross(param,start,fadeIn) {
  const slices=72;
  for(let i=1;i<=slices;i++) {
    const angle=Math.PI*.5*i/slices;
    target(param,fadeIn?Math.sin(angle):Math.cos(angle),start+(i-1)*3/slices,.015);
  }
}
export function customLayer(c,buffer,dest) {
  const lp=filter(c,'lowpass',20000);lp.connect(dest);
  const live=typeof c.startRendering!=='function';
  const active=new Set();
  let next;
  return {update(s,t){target(lp.frequency,20000*(650/20000)**(s.distance??0),t,.15);},
    schedule(a,b){
      if(next===undefined || next<a) next=a;
      while(next<b) {
        const short=buffer.duration<8;
        const node=new AudioBufferSourceNode(c,{buffer,loop:short});
        const overlap=active.size&&!short;
        const fade=gain(c,overlap||live?0:1,lp);
        node.connect(fade);
        if(overlap)cross(fade.gain,next,true);
        else if(live)target(fade.gain,1,next,.012);
        if(!short)cross(fade.gain,next+buffer.duration-3,false);
        active.add(node);
        node.onended=()=>{active.delete(node);node.disconnect();fade.disconnect();};
        node.start(next);next=short?Infinity:next+buffer.duration-3;
      }
    },
    stop(at){
      for(const n of active)n.stop(at);
      next=undefined;
      if(at===undefined)lp.disconnect();
    }
  };
}

import {surface,smooth,lerp} from './atelier.js';
import {ticketView} from './post.js';
import {compose as night} from './nocturne.js';
import {compose as port} from './window.js';
import {compose as sun} from './noon.js';
import {compose as inland} from './inland.js';
import {develop} from './reply.js';
import {sceneAt} from './tide.js';

const painters=[night,port,sun];

// Only the real view back to the house follows the lamp and opening.
// An interrupted dissolve starts at the last visible frame.
export function folio(g,L){
  const {W,H}=L,cache=new Map();
  let previous=-1,turn=null,at=0,ticket=null,boarding=null;
  function page(s){
    const n=s.scene;
    const paint=cache.get(n)??(painters[n]??inland)(L,s);
    cache.delete(n);cache.set(n,paint);
    if(cache.size>3)cache.delete(cache.keys().next().value);
    paint.prepare?.(s);
    return paint;
  }
  function draw(state,t,clock=t,reduced=false){
    if(previous!==state.scene){
      if(previous!==-1&&!reduced){
        turn??=surface(W,H);turn.drawImage(g.canvas,0,0,W,H);at=clock;
        boarding=state.scene===3?ticket:null;
      }
      previous=state.scene;
    }
    const m=sceneAt(state,t);
    page(state)(g,m);
    ticket=state.scene===2&&m.peek&&m.lift>=.999?ticketView(L,t):null;
    const u=(clock-at)/(boarding?1.08:.72);
    if(turn&&(u>=1||reduced)){turn=null;boarding=null}
    if(turn){
      g.save();
      if(boarding){
        const {start,x,y,scale}=boarding,v=smooth(u/.73),k=lerp(1,scale,v);
        g.translate(lerp(start.x,x,v),lerp(start.y,y,v));
        g.rotate(-start.angle*v);g.scale(k,k);g.translate(-start.x,-start.y);
        g.globalAlpha=1-smooth((u-.48)/.52);
      }else g.globalAlpha=1-smooth(u);
      g.drawImage(turn.canvas,0,0);g.restore();
    }
    return m;
  }
  // Use a clean exposure even halfway through a dissolve or when leaving
  // through the raised ticket. Nothing is written to a user photo library.
  function depart(s,t){
    const g=surface(W,H);
    page(s)(g,sceneAt({...s,photo:null,card:0,lift:0,memory:0,carrying:false},t));
    return develop(g.canvas);
  }
  return {draw,prepare:page,depart};
}

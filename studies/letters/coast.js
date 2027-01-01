// The view through the glass and the image sent by post use one plate.
// The rolling glass, sash, veranda and all hand-held objects stay ashore.
import {surface,sin,quad} from './atelier.js';
import {alley} from './alley.js';
import {stillness} from './quiet.js';
import {winter} from './winter.js';
import {creek} from './stream.js';
import {garden} from './maple.js';
import {station} from './station/print.js';
import {swallow} from './paint.js';
import {nightfall} from './nightfall.js';
import {headland} from './promontory.js';
import {bay} from './azur.js';
import {ferry,ship} from './ferry.js';

// Printing a postcard may have already painted the exact same coast.
// Retain at most one exposure per destination. A resized view or a change
// back in the house replaces it. Waves and passage are always drawn live.
const plates=new Map();
export function coast(n,L,state){
  const key=[L.W,L.H];
  if(n===1)key.push(state.lamp,state.gap);
  const last=plates.get(n);
  if(last&&key.every((v,i)=>v===last.key[i]))return last.view;
  const view=paint(n,L,state);
  plates.delete(n);
  plates.set(n,{key,view});
  if(plates.size>3)plates.delete(plates.keys().next().value);
  return view;
}

function paint(n,L,state){
  if(n===1)return headland(L,state);
  if(n===3)return station(L);
  if(n===4)return garden(L);
  if(n===5)return creek(L);
  if(n===6)return winter(L);
  if(n===7)return stillness(L);
  if(n===8)return alley(L);
  const {W,H,k,q,ledge,shelf}=L;
  const sea=surface(W,n===0?ledge+18:shelf+2,true);
  const mail=ship(n===2);
  if(n===0){
    const harbour=nightfall(sea,L);
    return {draw(g,m){
      const {boat}=m;
      g.drawImage(sea.canvas,0,0);harbour.draw(g,m);
      if(boat.visible)ferry(g,mail,W*boat.u,harbour.y+(.128+.012*q)*H,(.194+.126*q)*W*boat.distance,m);
    }};
  }
  const summer=bay(sea,L);
  return {draw(g,m){
    const {t}=m;
    g.drawImage(sea.canvas,0,0);
    summer(g,m);
    // Secured to the jetty, the ferry yaws a few feet around her mooring.
    const x=W*(.56+.005*sin(t*.32)),y=H*(.574+.0021*sin(t*.91)),w=W*(.226+.148*q);
    quad(g,x+w*.411,y-.072*w,W*.762,y+.012*H,W-(254-71)*k,shelf-167*k,'#695053',1.7*k);
    ferry(g,mail,x,y,w,m,true);
    const u=1.22-((t*.016+.61)%1.64);
    for(let j=0;j<3;j++){
      const a=u*W+j*49*k,b=H*.178-28*j+14*sin(t*.78+j);
      g.save();g.translate(a,b);g.scale(k,k*(.54+.54*sin(t*4.32-j*.88)));
      swallow(g,0,0,1.04,.31*sin(t*.8+j),'#324765');g.restore();
    }
  }};
}

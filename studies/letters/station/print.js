// Both impressions, the tiny print on the ticket and the open platform use
// the same projection. A print can show the rain, never reserve a train.
import {surface,max} from '../atelier.js';
import {resetWood} from '../joinery.js';
import {scroll,inkStation,fiber,swifts} from '../woodcut.js';
import {platform} from './view.js';
import {weather} from './weather.js';
import {rails,lineSide,wayside} from './iron.js';
import {bank,nodding} from './bank.js';
import {wetFlagstones} from './paving.js';
import {shelter,hangingLamp} from './shelter.js';
import {nameplate} from './tablet.js';
import {canopy} from './canopy.js';
import {shower,signWater} from './rain.js';
import {train} from './railcar.js';
import {passage,wake} from './timetable.js';

export function station(layout){
  const L=platform(layout),{W,H}=L;
  const relief=surface(W,H,true),paper=surface(W,H,true);
  resetWood();
  rails(relief,L);lineSide(relief,L);
  const clumps=bank(relief,L);
  wayside(relief,L);wetFlagstones(relief,L);shelter(relief,L);hangingLamp(relief,L);
  scroll(paper,L);inkStation(relief,clumps);
  paper.drawImage(relief.canvas,0,0);fiber(paper,L);
  const base=paper.canvas;
  let proof;
  return {draw(g,m){
    const t=m.t;
    const sim=m.platform??(proof??=weather(L));
    // The hand and falling drops use short steps. Distant showers keep
    // moving with the whole valley even after the tab has been asleep.
    const at=max(0,t-(m.hills??0));
    const car=passage(m.hills==null?null:m.service,at),d=car?1072*L.u/max(.35,car.z):0;
    g.drawImage(base,0,0);
    swifts(g,L,at);
    if(d)nodding(g,clumps.filter(c=>c.distance<=d),at,wake(car));
    train(g,L,car,at,true);
    nodding(g,d?clumps.filter(c=>c.distance>d):clumps,at,wake(car));
    shower(g,L,sim,base,true,at);nameplate(g,L,sim.pose);signWater(g,L,sim);
    canopy(g,L,at,true,wake(car,.52));
  }};
}

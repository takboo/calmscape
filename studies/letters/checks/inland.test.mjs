import test from 'node:test';
import assert from 'node:assert/strict';
import {camera,newVisit,room,arrive,evolve,previous,next,tuneBy,names,records} from '../tide.js';
import {steam,sand,rake,levelSand,musicHere,disturb,walk,footfalls,pressure,drift} from '../journey.js';
import {shoal} from '../carp.js';
import {transmission} from '../sound.js';
import {platform} from '../station/view.js';
import {ticketView,ticketSign} from '../post.js';
import {weather} from '../station/weather.js';
import {visit,passage,overWater,motion,crossing,outOfTunnel,spanTime} from '../station/timetable.js';
import {apply} from './gestures.js';
import {directions,seed,duration,fps} from './take.js';

const L=camera(1600,1000);

test('a print looks back to the actual room, even on a detour or a double back',()=>{
  const s=newVisit({gap:.62,lamp:false},4);
  assert.equal(s.origin,null);
  for(const n of [2,3,4,6,4,1,7,8,0]){
    const here=s.scene;
    Object.assign(s,{recall:true,memory:.78,card:1,peek:true,lift:.5,reach:.31});
    arrive(s,n,12);
    assert.equal(s.origin,here);assert.equal(s.scene,n);
    assert(!(s.recall||s.memory||s.card||s.peek||s.lift||s.reach));
    arrive(s,n,19);
    assert.equal(s.origin,here);assert.equal(s.arrived,12);
  }
  assert.deepEqual(room(s),{lamp:false,gap:.62});
  const fresh=newVisit(room(s),4);
  assert.equal(fresh.origin,null);assert.equal(fresh.hills,null);assert.equal(fresh.alley,null);
  assert.equal(fresh.sawCoat,false);
});

test('the printed itinerary and the tuning scale are both complete cycles',()=>{
  assert.equal(names.length,9);
  for(let i=0;i<names.length;i++){
    assert.equal(previous(next(i)),i);
    assert.equal(next(previous(i)),i);
    assert.equal(records[tuneBy(i,1)],(records[i]+1)%9);
    assert.equal(tuneBy(i,-9),i);
    assert.equal(tuneBy(tuneBy(i,1),-1),i);
  }
  for(let i=3;i<names.length;i++){
    const mix=transmission(i,0);
    assert.deepEqual(mix,transmission(i,1));
    assert.equal(mix.level+mix.summer+mix.horn+mix.hull,0);
  }
});

test('a carriage crosses one platform and one viaduct on the same clock',()=>{
  const s=newVisit(null,3);
  assert.equal(s.service.kind,'train');
  const {stop,leave}=s.service;
  assert.equal(overWater(s,leave+outOfTunnel),null);
  arrive(s,3,12.4);
  const center=12.4+leave+outOfTunnel+spanTime/2;
  const car=passage(s.service,stop+3);
  assert.equal(car.speed,0);assert.equal(car.doors,1);assert.equal(overWater(s,12.4+stop),null);
  arrive(s,4,center-10);assert(overWater(s,center-7).green);
  assert(Math.abs(overWater(s,center).u-.5)<1e-8);
  assert(!overWater(s,center).green);
  for(let j=0;j<24;j++)arrive(s,3+j%2,center+23+j);
  assert.equal(s.hills,12.4);
  assert.equal(passage(s.service,center-s.hills),null);
  assert.equal(overWater(s,center+48),null);
  for(const age of [-16,-.5,12,20,24,31]){
    assert(Math.abs(crossing(motion(age).z)-age)<1e-9);
  }
});

test('a distant whistle and a day of rain both leave the track empty',()=>{
  for(const [seed,kind] of [[8,'quiet'],[1,'echo']]){
    const s=newVisit(null,seed);
    assert.equal(s.service.kind,kind);assert.deepEqual(s.service,visit(seed));
    for(let i=0;i<144;i++){
      arrive(s,3+i%2,i);steam(s,i);evolve(s,i,.25);
      assert.equal(passage(s.service,i),null);assert.equal(overWater(s,i),null);
    }
    assert.deepEqual(s.service,visit(seed));assert.equal(s.hills,0);
  }
});

test('the ticket opens onto its own sign and covers the frame as it straightens',()=>{
  for(let i=38;i<=260;i+=2){
    const L=camera(i*10,1000),{W,H}=L;
    const [a,b,z]=platform(L).board;
    const t=1.5*Math.PI/.72;
    const {start:p,x,y,scale}=ticketView(L,t),[sx,sy,w,h]=ticketSign(L,t);
    const c=Math.cos(-p.angle),s=Math.sin(-p.angle);
    assert(Math.abs(x+((sx-p.x)*c-(sy-p.y)*s)*scale-a)<1e-7);
    assert(Math.abs(y+((sx-p.x)*s+(sy-p.y)*c)*scale-b-175*z)<1e-7);
    assert(sx>w/2&&sy>h/2&&sx+w/2<W&&sy+h/2<H);
    for(let j=0;j<=30;j++){
      const u=j/30,c=Math.cos(-p.angle*u),s=Math.sin(-p.angle*u),k=1+(scale-1)*u;
      for(const X of [0,W])for(const Y of [0,H]){
        const dx=X-p.x-(x-p.x)*u,dy=Y-p.y-(y-p.y)*u;
        const a=p.x+(dx*c+dy*s)/k,b=p.y+(dy*c-dx*s)/k;
        assert(a>=0&&a<=W&&b>=0&&b<=H,JSON.stringify({W,H,a,b,u}));
      }
    }
  }
});

test('the tag knocks when it falls back, without changing the rain at the eaves',()=>{
  const strikes=[],a=weather(platform(L),(kind,x,v,t)=>{if(kind==='knock')strikes.push(t)});
  const b=weather(platform(L));
  a.release(0,true);a.tick(.10);
  assert.equal(strikes.length,0);assert(a.moving);
  a.tick(.54);assert.equal(strikes.length,1);
  assert(strikes[0]>.15&&strikes[0]<.42);
  a.tick(9.36);b.tick(10);
  assert.deepEqual(a.rivets.map(x=>x.next),b.rivets.map(x=>x.next));
  assert(!a.moving);
});

test('one torn leaf, even if the tea is stirred more than once',()=>{
  const s=newVisit();
  arrive(s,4,3);steam(s,7,-1);steam(s,8,1);arrive(s,5,10);
  assert.deepEqual(s.leaf,{t:7,side:-1,stream:11.43});assert.deepEqual(s.stir,{t:8,side:1});
  assert.equal(drift(s,10),null);
  const a=drift(s,14);
  assert(a>0&&a<.5);
  arrive(s,4,17);steam(s,18,1);arrive(s,5,20);
  assert(drift(s,20)>a);
  assert.equal(drift(s,79),null);
  arrive(s,4,80);arrive(s,5,84);assert.equal(drift(s,84),null);
  assert.equal(newVisit(room(s)).leaf,null);
});

test('fish shy away at contact, approach a still hand and carry on after release',()=>{
  const s=newVisit();
  arrive(s,5,0);
  const average=(s,t)=>shoal(L,s,t).reduce((v,f,_,a)=>v+Math.hypot(f.x/L.W-.5,f.y/L.H-.43)/a.length,0);
  apply(s,L,8,{pool:[.5,.43]});
  const untouched=newVisit();
  assert(average(s,8.7)>average(untouched,8.7));
  assert(average(s,13.2)<average(untouched,13.2));
  apply(s,L,14,{release:true});evolve(s,19,.1);
  assert.equal(s.lure,null);assert.deepEqual(shoal(L,s,19),shoal(L,untouched,19));
  for(let i=0;i<50;i++)disturb(s,21,.3,.3);
  assert.equal(s.ripples.length,16);evolve(s,27,1);assert.equal(s.ripples.length,0);
});

test('the tray accepts strokes in its own coordinates and keeps the rest between them',()=>{
  const s=newVisit();
  arrive(s,7,0);
  const point=(L,u,v,start)=>{
    const {x,y,w,h}=sand(L);return rake(s,L,x+w*u,y+h*v,start);
  };
  assert.equal(musicHere(s),null);
  assert(point(L,.17,.2,true));assert(!point(L,.17,.2));assert(point(L,.3,.39));
  assert(!point(L,1.1,.3));assert(point(camera(380,811),.17,.2));
  assert.equal(s.furrows.length,2);assert.equal(s.furrows[0].length,4);
  assert(Math.abs(s.furrows[0][0]-s.furrows[1][0])<1e-12);
  assert(Math.abs(s.furrows[0][1]-s.furrows[1][1])<1e-12);
  assert.equal(musicHere(s),7);
  arrive(s,8,1);assert.equal(musicHere(s),8);arrive(s,7,4);assert.equal(musicHere(s),7);
  s.pin=0;levelSand(s);assert.equal(musicHere(s),0);
  assert(!s.furrows.length);s.pin=null;assert.equal(musicHere(s),null);
  assert.equal(newVisit(room(s)).imprint,0);
});

test('the sound of sand follows speed on the tray and softens at each new mark',()=>{
  const speed=(layout,dt)=>{
    const s=newVisit(),{x,y,w,h}=sand(layout);
    const point=(t,u,start)=>{
      assert(rake(s,layout,x+w*u,y+h*.49,start));
      return pressure(s,t);
    };
    const tip=point(2,.31,true),middle=point(2+dt,.34);
    assert.equal(point(3,.515,true),tip);
    return middle;
  };
  assert(speed(L,.08)>speed(L,.36));
  assert(Math.abs(speed(L,.19)-speed(camera(320,775),.19))<1e-10);
});

test('wet footsteps and the remembered coat require the same passerby',()=>{
  const s=newVisit(null,1444),alone=newVisit(null,1);
  assert.equal(walk(s,40),null);assert.deepEqual(footfalls(s),[]);
  arrive(s,8,7);arrive(alone,8,7);assert.deepEqual(footfalls(alone),[]);
  const at=s.alley+s.visitor,beats=footfalls(s);
  assert.equal(beats.length,29);assert.equal(walk(s,at-1),null);
  assert.equal(walk(s,at+20),null);assert.equal(walk(alone,at+10),null);
  for(const b of beats){
    const contact=walk(s,b.time-.031);
    assert(Math.abs(Math.cos(contact.step))<.16);
    assert(b.level>0);
  }
  const t=at+10;
  s.blind=0;evolve(s,t,5);assert(!s.sawCoat);
  s.memory=1;s.recall=true;s.blind=1;evolve(s,t+.6,4);assert(!s.sawCoat);
  s.memory=0;s.recall=false;evolve(s,t+1,.1);assert(s.sawCoat);
  arrive(s,0,t+2);arrive(s,8,t+180);
  assert.equal(walk(s,t+181),null);assert.deepEqual(footfalls(s),beats);
  assert(s.sawCoat);assert.equal(newVisit(room(s),1444).sawCoat,false);
});

test('the film can encounter every scene using visitor input and the chosen day alone',()=>{
  const s=newVisit(null,seed),points=directions();
  let i=0,atPlatform=false,atBridge=false;
  for(let f=0;f<duration*fps;f++){
    const t=f/fps;
    while(i<points.length&&points[i][0]<=t+.0001){
      const [when,changes]=points[i++];apply(s,L,when,changes);
    }
    evolve(s,t,1/fps);
    if(s.scene===3&&passage(s.service,t-s.hills)?.doors>.98)atPlatform=true;
    const bridge=overWater(s,t);
    if(s.scene===4&&bridge&&Math.abs(bridge.u-.5)<.017)atBridge=true;
  }
  assert(atPlatform&&atBridge&&s.leaf&&s.sawCoat);
  assert.equal(s.furrows.length,3);
  assert.equal(s.origin,8);assert.equal(s.scene,0);assert(s.lamp);
});

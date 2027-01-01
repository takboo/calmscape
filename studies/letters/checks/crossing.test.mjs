import test from 'node:test';
import assert from 'node:assert/strict';
import {camera,cardPose,next,handle,newVisit,room,sceneAt,voyage,evolve,clearPane,stroke,letGo} from '../tide.js';
import {transmission,record} from '../sound.js';
import {arrival,seaBreeze} from '../weather.js';
import {slip} from '../awning.js';
import {directions,duration} from './take.js';
import {resolve} from 'node:path';
import {local,output} from './output.mjs';

test('the room alone is remembered, even with incomplete or damaged data',()=>{
  assert.deepEqual(room({lamp:false,gap:1.43,unknown:'x'}),{lamp:false,gap:1});
  assert.deepEqual(room({lamp:'false',gap:NaN}),room(null));
  const s=newVisit({lamp:false,gap:.24},71);
  clearPane(s,4);s.scene=2;s.tied=true;s.peek=true;letGo(s,5,.4);
  assert.deepEqual(room(s),{lamp:false,gap:.24});
  const next=newVisit(room(s));
  assert.equal(next.light,0);assert(!next.prints.length&&!next.tied&&!next.peek);
});

test('the print leads one place ahead, staying on the desk when a hand lets go',()=>{
  assert.deepEqual([0,1,2,3,4,5,6,7,8].map(next),[1,2,3,4,5,6,7,8,0]);
  const s=newVisit({lamp:false,gap:.642},8);
  const home=room(s);
  s.reading=true;evolve(s,1,.24);
  assert(s.card>0&&s.card<1);
  s.reach=1;evolve(s,2,1);
  assert.equal(s.card,1);assert(s.close>.999);
  assert(!s.peek&&!s.lift&&!s.playing);
  assert.deepEqual(room(s),home);
  s.reading=false;s.reach=0;evolve(s,3,1);evolve(s,4,1);
  assert.equal(s.card,0);assert.equal(s.close,0);
  assert.equal(s.scene,0);assert.deepEqual(sceneAt(s,4).boat,voyage(4,8));
});

test('paper stays in frame at every angle and clears the ship at the first stop',()=>{
  for(let ratio=.38;ratio<=2.61;ratio+=.035){
    const L=camera(1000*ratio,1000);
    const {W,H,radio:[rx,,rs],cards:[cx,,cs],lamp:[lx,,ls]}=L;
    assert(rx+124*rs<cx-128*cs&&cx+128*cs<lx-78*ls);
    for(let a=0;a<=20;a++)for(let v=0;v<=12;v++){
      const {x,y,scale,angle}=cardPose(L,a/20,v/12);
      const c=Math.cos(angle),s=Math.abs(Math.sin(angle));
      const dx=scale*(104*c+69*s),dy=scale*(104*s+69*c);
      assert(x>dx&&x+dx<W&&y>dy&&y+dy<H,JSON.stringify({ratio,a,v,x,y,dx,dy,W,H}));
      if(a===20&&v===0)assert(y-dy>H*.582,'held sheet covers the summer ferry');
    }
  }
});

test('turning pages, moving the sash and brushing the bell cannot call the boat',()=>{
  const s=newVisit(null,29);
  const expected=voyage(27,29);
  for(let i=0;i<25;i++){
    s.scene=i%3;s.gap=i/25;letGo(s,14.5,.25);
    assert.deepEqual(sceneAt(s,27).boat,expected);
  }
  assert(voyage(12.6,29).visible&&!voyage(88,29).visible);
  assert.equal(voyage(12.6,29).dt,0);
  assert.notEqual(voyage(190,29).centre,voyage(190,30).centre);
  const crossings=Array.from({length:15},(_,i)=>voyage((i+1)*193,29));
  assert(crossings.some(p=>p.calls)&&crossings.some(p=>!p.calls));
  for(let i=0;i<15;i++){
    const t=i*193+127;
    assert(!voyage(t-.0001,1).visible&&!voyage(t,1).visible,'no jump at the change of day');
  }
});

test('only the sliding window admits additional surf and high frequencies',()=>{
  const a=transmission(0,0),b=transmission(0,.394),c=transmission(0,1);
  assert(a.level<b.level&&b.level<c.level&&c.level>4*a.level);
  assert(a.cutoff<b.cutoff&&b.cutoff<c.cutoff&&a.room>c.room);
  assert.deepEqual(transmission(1,0),transmission(1,1));
  assert.deepEqual(transmission(2,0),transmission(2,.8));
  assert.equal(transmission(1,0).hull,1);
});

test('glass traces are separate strokes, bounded and temporary',()=>{
  const s=newVisit();
  clearPane(s,9);const n=s.prints.length;
  stroke(s,11,-.5,.23,true);assert.equal(s.prints[n].join,false);
  evolve(s,28,.2);assert.equal(s.prints.length,n+1);
  evolve(s,55,.2);assert.equal(s.prints.length,0);
  for(let i=0;i<800;i++)stroke(s,56+i*.02,Math.sin(i),0);
  assert(s.prints.length<=540);
  evolve(s,145,.2);assert(!s.prints.length);
});

test('the same wind travels over the bay, tree and curtain before the tag',()=>{
  const peak=pick=>{
    let at=0,a=0;
    for(let i=0;i<800;i++){
      const x=pick(seaBreeze(i/100));if(x>a){a=x;at=i/100}
    }
    return at;
  };
  const peaks=[arrival(.61,.02),arrival(.61,.68),-.61,0,1.18].map(d=>peak(a=>a.gust(d)));
  for(let i=1;i<peaks.length;i++)assert(peaks[i]>peaks[i-1],peaks);
  const s=newVisit();letGo(s,2,.7);
  assert(sceneAt(s,2).swing>.6);
  assert(Math.abs(sceneAt(s,5.991).swing-seaBreeze(5.991).sail)<.001);
});

test('the tied curtain leaves its ticket in reach in calm air on both layouts',()=>{
  for(const [w,h] of [[320,788],[390,782],[728,455],[844,328],[1888,992]]){
    const L=camera(w,h);
    const [a]=handle(L,0),[b]=handle(L,1);
    assert(a>L.left&&b<L.right&&a<b);
    for(let j=0;j<240;j++){
      const t=j/5,m=seaBreeze(t),v=slip(L,t,m,1);
      assert.equal(v.visible,1);assert(v.x>v.w/2&&v.x+v.w/2<L.W&&v.y<L.shelf);
      if(m.cloth<.24)assert.equal(slip(L,t,m,0).visible,0);
    }
  }
});

test('a loop never edits a recording and lands exactly on the next sample',()=>{
  const pcm=Float32Array.from({length:120},(_,i)=>Math.sin(i*.19));
  const original=pcm.slice(),b={sampleRate:4,length:120,numberOfChannels:1,getChannelData:()=>pcm};
  const copy=pcm.slice(),fake={createBuffer:()=>({...b,getChannelData:()=>copy})};
  const play=record(fake,b);
  assert.deepEqual(pcm,original);assert.equal(play.loopStart,3);
  assert(Math.abs(copy.at(-1)-copy[11])<1e-5);
  assert.deepEqual(copy.subarray(0,107),original.subarray(0,107));
});

test('the filmed visit controls gestures, never a whistle or an arrival',()=>{
  const list=directions();
  assert(list.every(([t,s,cue],i)=>t>=0&&t<duration&&(!i||t>=list[i-1][0])&&cue!=='horn'&&!s.boat));
  assert.equal(list[0][1].pin,3);
  assert.deepEqual(list.flatMap(([,s])=>s.scene==null?[]:[s.scene]),[0,1,2,3,4,5,6,7,8,0]);
  assert(list.every(([,s,cue])=>!s.service&&!s.visitor&&!s.hills&&!s.alley&&!['train','step'].includes(cue)));
  assert.equal(list.filter(([,s])=>s.lamp!==undefined).length,2);
  assert.equal(list.filter(([,s])=>s.peek===true).length,1);
  assert.equal(list.filter(([,s])=>s.reading===true).length,4);
  assert.equal(list.filter(([,s])=>s.reading===false).length,4);
});

test('the writer rejects a target or source outside the allowed tree',()=>{
  assert.throws(()=>output('../outside.html'));
  assert.throws(()=>local(resolve('/etc/hosts')));
});

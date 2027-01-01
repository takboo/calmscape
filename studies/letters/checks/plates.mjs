// Re-expose the postcard from the destination itself. Check the image
// through the paper, not a test-only view of an intermediate texture.
import {withChrome} from '../../../tools/chrome.mjs';
import assert from 'node:assert/strict';

async function examine(){
  const {surface}=await import('../atelier.js');
  const {coast}=await import('../coast.js');
  const {camera,newVisit,cardPose,clearPane,sceneAt}=await import('../tide.js');
  const {postcard}=await import('../postcards.js');
  const {folio}=await import('../folio.js');
  const {blaze}=await import('../embers.js');
  const {hearth,sand,rake,levelSand}=await import('../journey.js');
  const g=surface(1600,1000,true),L=camera(1600,1000);
  const s=newVisit(null,41);
  const snapshots=[];
  const sample=(c,x,y,w,h)=>c.getImageData(x,y,w,h).data;
  function distance(a,b){
    let sum=0;
    for(let i=0;i<a.length;i+=4)sum+=Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2]);
    return sum*4/(3*a.length);
  }
  const clock=[];
  const book=folio(g,L);
  for(const scene of [0,1,2,3,4,5,6,7,8,0,1]){
    const start=performance.now();
    s.scene=scene;
    if(clock.length===3)s.lamp=false;
    book.draw(s,5,5,true);
    const first=performance.now();
    for(let j=0;j<9;j++)book.draw(s,5+j/24,6,true);
    sample(g,0,0,1,1);
    clock.push([scene,Math.round(first-start),Math.round((performance.now()-first)/9)]);
  }
  for(const [here,there,t,x,y,w,h] of [[0,1,24.5,14,153,855,513],[1,2,3.7,160,22,1150,690],[2,3,4.9,321,16,1240,744],
    [3,4,7.1,180,29,1150,690],[4,5,9.4,180,24,1200,720],[5,6,3.2,196,19,1200,720],
    [6,7,6.2,208,21,1200,720],[7,8,8.1,190,24,1200,720],[8,0,7.3,131,44,1120,672]]){
    const visit=newVisit(),view=surface(L.W,L.H,true);
    visit.scene=there;
    coast(there,L,visit).draw(view,sceneAt(visit,t));
    const ref=surface(750,450,true);
    ref.imageSmoothingQuality='high';
    ref.drawImage(view.canvas,x,y,w,h,0,0,750,450);
    const print=postcard(here),pose=cardPose(L,1,1);
    const press=t=>{
      const paper=surface(832,552,true);
      paper.translate(416,276);paper.scale(4/pose.scale,4/pose.scale);
      paper.rotate(-pose.angle);paper.translate(-pose.x,-pose.y);
      print(paper,L,{...sceneAt(s,t),scene:here,card:1,close:1,light:1});
      // Avoid the postmark, fold and frame, all of which belong to 'here'.
      return sample(paper,41+18,40+21,591,324);
    };
    const a=press(3.12);s.lamp=!s.lamp;s.gap=.83;clearPane(s,13);
    const b=press(85.44);
    snapshots.push({here,there,difference:distance(a,sample(ref,18,21,591,324)),timeChange:distance(a,b)});
  }
  // A real light left behind still reaches the cabin. The rest of the
  // cabin, including the little sunny harbour, must remain still.
  s.scene=1;
  const look=(lamp,gap)=>{
    s.lamp=lamp;s.gap=gap;clearPane(s,19);
    book.draw(s,19,19,true);
    return [sample(g,543,321,135,121),sample(g,658,312,127,104),sample(g,975,748,184,108)];
  };
  const on=look(true,.394),off=look(false,.394),ajar=look(false,.11);
  // A guest who has been listening for two hours should still be able to
  // touch the fire gently. Compare a small nudge with a normal frame.
  const flame=blaze(L),[x,y]=hearth(L);
  const burn=(t,heat)=>{
    g.clearRect(0,0,L.W,L.H);flame(g,{t,heat});
    return sample(g,x-141,y-225,282,205);
  };
  const embers=burn(7200,.49);
  const nudge=distance(embers,burn(7200,.491)),motion=distance(embers,burn(7200+1/15,.49));

  const guest=newVisit(),tray=coast(7,L,guest),lane=coast(8,L,guest);
  const outside=()=>{
    tray.draw(g,sceneAt({...guest,scene:7},10));
    const sand=sample(g,335,247,821,389);
    lane.draw(g,sceneAt({...guest,scene:8},10));
    return [sand,sample(g,96,358,397,193)];
  };
  const before=outside(),box=sand(L);
  for(let i=0;i<=58;i++)rake(guest,L,box.x+box.w*(.153+.009*i),box.y+box.h*(.452+.186*Math.sin(i*.146)));
  const after=outside();
  guest.scene=7;
  const expose=()=>{
    const canvas=book.depart(guest,10);
    return {photo:canvas,pixels:sample(canvas.getContext('2d'),0,0,canvas.width,canvas.height)};
  };
  const first=expose();
  Object.assign(guest,{photo:first.photo,memory:1,card:1});
  const nested=expose();
  levelSand(guest);
  const erased=outside(),plain=expose();
  const traces=before.map((p,i)=>({changed:distance(p,after[i]),restored:distance(p,erased[i])}));
  return {clock,snapshots,light:distance(on[0],off[0]),sash:distance(off[1],ajar[1]),summer:distance(on[2],ajar[2]),
    nudge,motion,traces,recursive:distance(first.pixels,nested.pixels),photograph:distance(plain.pixels,first.pixels)};
}

await withChrome(async c=>{
  await c.navigate('studies/letters/checks/empty.html');
  const result=await c.evaluate('('+examine+')()');
  console.log(result);
  for(const p of result.snapshots){
    assert(p.difference<.08,'print did not match the destination');
    assert.equal(p.timeChange,0,'time reached a posted picture');
  }
  assert(result.light>8&&result.sash>2,'the real house did not follow the room');
  assert.equal(result.summer,0,'the paper changed with the window');
  assert(result.motion>0&&result.nudge<result.motion*.25,'late fire adjustment jumped to another instant');
  for(const pair of result.traces){
    assert(pair.changed>.1,'no trace of the drawing');
    assert.equal(pair.restored,0,'the erased drawing was still visible');
  }
  assert.equal(result.recursive,0,'a previous photograph appeared inside a new one');
  assert(result.photograph>.1,'the photograph missed the drawing');
});

import {controls} from './desk.js';
import {furnish} from './room.js';
import {ensemble} from './ensemble.js';
import {crossingBeats,listenForRoof} from './score.js';
import {title} from './dial.js';
import {inscription} from './writing.js';
import {enterBrook,writeWater,keepWater} from './brook.js';
import {pond} from './reflections.js';
import {carry} from './instrument.js';
import {roofSeed,advanceRoof} from './roof.js';
import {camera,newVisit,names,songs,room,evolve,next,previous,arrive,trackPath} from '../letters/tide.js';
import {weather} from '../letters/station/weather.js';
import {platform} from '../letters/station/view.js';
import {folio} from '../letters/folio.js';
import {hands} from '../letters/hands.js';
import {receiver} from '../letters/device.js';

const by=id=>document.getElementById(id);
const main=document.querySelector('main');
furnish(main);
const stage=by('stage'),canvas=by('painting'),ctx=canvas.getContext('2d',{alpha:false});
const smallMotion=matchMedia('(prefers-reduced-motion: reduce)');
const key='calmscape.duet.room.1',mini=!!main.dataset.mini;
let saved;
if(!mini)try{saved=JSON.parse(localStorage.getItem(key))}catch{}
const birth=performance.now(),time=()=>(performance.now()-birth)/1000;
const pure=!!main.dataset.pure||!main.dataset.packed&&new URLSearchParams(location.search).has('pure');
const seed=mini&&!pure?3:crypto.getRandomValues(new Uint32Array(1))[0];
const state={...newVisit(saved,seed),music:.82,sea:.82,volume:.82,pin:null,live:true,pure,time,pond};
if(mini&&main.dataset.brook){state.scene=5;enterBrook(state)}
const remember=()=>{if(!mini)try{localStorage.setItem(key,JSON.stringify(room(state)))}catch{}};

async function read(id){
  const packed=by('track'+id);
  if(packed){
    const str=atob(packed.textContent.trim()),b=new Uint8Array(str.length);
    for(let i=0;i<str.length;i++)b[i]=str.charCodeAt(i);
    return b.buffer;
  }
  if(main.dataset.packed)throw Error('Missing recording');
  const res=await fetch(new URL('../letters/'+trackPath(id),document.baseURI),{mode:'same-origin'});
  if(!res.ok)throw Error('Recording unavailable');
  return res.arrayBuffer();
}

let L,book,last=0,visible=true,dirty=true,frame=0,stillTime=0;
function warning(message){
  by('error').hidden=!message;by('error').textContent=message;
}
const radio=receiver(state,{read:pure?null:read,change:refresh,warning,performance:ensemble});
function playAlong(kind,u,v){
  const t=time();
  if(kind==='sand')state.writing=inscription(state.furrows.at(-1),t);
  else if(kind==='stone')state.writing=null;
  else{
    if(kind==='wipe'&&state.touch?.kind===kind&&t-state.touch.t<.54)return;
    state.touch={t,kind,u,v};
  }
  radio.listen();
}
function waterMotion(phase,u,v){
  const t=time();
  keepWater(state,t);
  if(writeWater(state,phase,t,u,v))radio.listen();
}
const visualTime=()=>smallMotion.matches?stillTime:time();
const contact=hands(state,{layout:()=>L,sound:radio,refresh,remember,turn,visualTime,waterMotion,playAlong,
  desk:kind=>desk.openDesk(kind),still:()=>smallMotion.matches});
const desk=controls({state,main,stage,radio,contact,refresh,turn,paint,visualTime,smallMotion,
  layout:()=>L,expose:()=>book.depart(state,visualTime())});

function describe(){
  const {scene,gap,lamp,playing,tied,pin}=state;
  const name=names[scene],song=title(state)??songs[pin??scene];
  stage.setAttribute('aria-label',name);main.dataset.scene=scene;
  const note=state.peek?'手心里的木版画上，山站下起了雨。':[
    '木窗里有一盏台灯。窗外，月光落在海面和港口。','铜边的圆窗起了雾，岸上的屋子若隐若现。',
    '小船停在晴天的码头。叶子、布帘和风铃随海风轻摆。',
    '一盏暖灯照着湿漉漉的站台。木牌挂在左侧，桌上有张打了孔的船票。',
    '金色的枫树下，池塘映着一弯桥。手边的茶还冒着热气。',
    '鱼影从莲叶下经过，水纹慢慢荡开。',
    '山屋里燃着火，另一扇窗外落着雪。',
    '一室斜阳。细沙上卧着卵石。轻触沙面留下痕迹。',
    '隔着竹帘，能听见石板路上的雨。'][scene];
  stage.setAttribute('aria-description',note);
  by('sash').setAttribute('aria-valuenow',Math.round(100*gap));
  by('sash').setAttribute('aria-valuetext','开窗 '+Math.round(100*gap)+'%');
  by('lamp').setAttribute('aria-pressed',lamp);
  by('curtain').setAttribute('aria-pressed',tied);
  by('curtain').setAttribute('aria-label',tied?'放下布帘':'拢起布帘');
  by('cards').setAttribute('aria-label','翻到'+names[next(scene)]);
  by('cards').setAttribute('aria-description',state.reading?[
    '月光下，邮船正驶过灯塔。','红瓦屋前一盏灯，远处的灯塔挨着太阳。','钟楼下，邮船停在彩色的海面上。',
    '朱日下，铁轨拐向雾里的群山。','金叶间露出一座小桥。','一股清水，几尾红白的鱼。','山间的雪把火光衬得格外暖。',
    '斜照下，细沙上有一道道平行的纹。','雨丝斜斜地落进巷子。'
  ][next(scene)]+' 再按向上键看细节，按向下键或 Esc 放回。':'轻点出发，按住或按向上键拿起。向上拖可以看得更近。');
  by('cards').dataset.reading=state.reading;
  by('reply').dataset.reading=state.recall;
  by('reply').setAttribute('aria-label','回到'+(names[state.origin]??'来处'));
  by('reply').setAttribute('aria-description','按住或按向上键，看看离开时的样子。松手或按向下键放回。');
  for(const [id,v] of [['blind',state.blind],['flame',state.fire]]){
    by(id).setAttribute('aria-valuenow',Math.round(v*100));
    by(id).setAttribute('aria-valuetext',(id==='blind'?'提起':'火力')+Math.round(v*100)+'%');
  }
  by('power').setAttribute('aria-pressed',playing);
  by('play').setAttribute('aria-pressed',playing);
  by('song').textContent=song;
  by('title').textContent=song;
  by('tuning').classList.toggle('lock',pin!==null);
  by('tuning').setAttribute('aria-label','调音 · '+song+(pin===null?'':' · 已固定'));
  for(const el of by('places').children)el.setAttribute('aria-pressed',scene===+el.dataset.place);
  desk.updateDesk();
}

function prepareStation(){
  if(state.scene!==3||state.platform)return;
  state.resonance=crossingBeats(state);
  state.platform=weather(platform(L),(kind,x,level,t)=>{
    // Individual roof drops are already scheduled by the audio thread.
    if(kind==='water'||state.scene!==3||state.time()-state.hills-t>.12)return;
    radio.touch(kind==='knock'?'knock':'drip',level*.76);
  },roofSeed(state.seed));
}
function turn(n,recall){
  if(n===state.scene||!names[n])return;
  const focused=document.activeElement;
  contact.cancel();
  state.photo=book?.depart(state,visualTime());
  recall?.();
  arrive(state,n,time());
  if(n===4)state.garden??=state.arrived;
  if(n===5)enterBrook(state);
  radio.touch('paper',.44);
  prepareStation();
  // Expose a full dissolve even on a cold page. Only start bringing the
  // next room into earshot when the new picture is ready to come through.
  book?.prepare(state);radio.listen();
  // Update the physical contact areas before accepting the next gesture.
  refresh();paint();
  if(focused?.hidden&&stage.contains(focused))by('cards').focus({preventScroll:true});
}

function schedule(){
  if(!visible||document.hidden||frame||!L||(!dirty&&smallMotion.matches))return;
  frame=requestAnimationFrame(()=>{
    frame=0;
    if((time()-last)>.039||dirty)paint();
    schedule();
  });
}
function refresh(){
  listenForRoof(state,time());
  keepWater(state,time());
  describe();dirty=true;schedule();
}
function paint(){
  if(!book||!visible||document.hidden)return;
  const reduced=smallMotion.matches,clock=time(),t=visualTime(),held=contact.dragging();
  const tie=state.lay;
  evolve(state,t,reduced?10:Math.min(.25,clock-last));
  if(held==='curtain')state.lay=tie;
  if(reduced&&!held)state.release=null;
  if(state.scene===3){
    if(!reduced)advanceRoof(state.platform,clock-state.hills);
    else if(held!=='sign')state.platform.settle();
  }
  state.still=reduced;
  const m=book.draw(state,t,clock,reduced);
  contact.place(m);desk.locate(m);last=clock;dirty=false;
}
function resize(){
  const w=stage.clientWidth,h=stage.clientHeight;
  if(!w||!h)return;
  const next={...camera(w,h),receiver:carry,loosePen:true};
  if(!L||L.W!==next.W||L.H!==next.H){
    contact.cancel();
    L=next;canvas.width=L.W;canvas.height=L.H;
    book=folio(ctx,L);state.platform?.resize(platform(L));prepareStation();
  }
  dirty=true;paint();schedule();
}

smallMotion.addEventListener('change',()=>{stillTime=time();refresh()});
function suspend(){
  if(frame)cancelAnimationFrame(frame);
  frame=0;contact.cancel();
}
document.addEventListener('visibilitychange',()=>{
  if(document.hidden)suspend();else refresh();
});
window.addEventListener('blur',()=>contact.cancel());
window.addEventListener('pagehide',e=>{
  suspend();if(e.persisted)radio.pause();else radio.close();
});
window.addEventListener('pageshow',e=>{if(e.persisted)refresh()});
new ResizeObserver(resize).observe(stage);
new IntersectionObserver(entries=>{
  visible=entries[entries.length-1].isIntersecting;
  if(visible)refresh();else suspend();
}).observe(stage);
describe();resize();desk.initialize();

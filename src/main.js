import {scene,level,sliderFor,musicMode} from './state.js';
import {createEngine} from './audio/engine.js';
import {createPlayer} from './player.js';
import {createStage} from './places/stage.js';
import {scenes as book} from './places/book.js';
import {asset} from './media.js';
import {createRecords} from './records.js';
import {setupSources,setupSleep,mediaKeys} from './radio/options.js';

const $=id=>document.getElementById(id);
const room=$('room'),dial=$('dialFace'),radio=$('set'),power=$('power'),place=$('place');
const album=$('album'),more=$('more'),drawer=$('drawer'),hint=$('hint'),errorBar=$('error');
const gain=$('gain'),ambience=$('rain'),follow=$('follow'),spatial=$('spatial');
const scenes=book.map(s=>({...s}));
const reference=scenes[0].base;
const songs=scenes.toSorted((a,b)=>a.song-b.song).map(({title:name,song,base})=>({
  name,song,id:'radio'+song,trim:level(base)/level(reference)
}));
album.querySelector('.postcards').innerHTML=scenes.map(({name,stamp},i)=>
  '<button id="card'+i+'"><span class="print"><img alt="" draggable="false"><span>'+name+
  '</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+stamp+'"/></svg></span></button>').join('');
drawer.querySelector('.songs').innerHTML=songs.map(({name},i)=>
  '<button id="song'+i+'">'+name+'</button>').join('');
const sweep=248;
const cards=scenes.map((s,i)=>$('card'+i));
const pct=n=>Math.round(n*100);
const bound=n=>pct(n)<=0?0:pct(n)>=100?1:n;
let current=null,requested=0,visitNumber=0;
let locked=null,channel=scenes[0].song,volume=.6,phase='idle';
let rest,gesture,skipClick,service,selectRecord,media;
const here=()=>scenes[current??0];
const selected=()=>locked??songs[here().song];
const quiet=()=>locked===null&&here().id==='still'&&!here().touch;
const live=()=>phase==='starting'||phase==='playing';
// During the transport fade, leave output levels alone. Play always applies
// the latest controls before the transport opens again.
function sync(){if(phase==='playing')player.apply();}
const modal=()=>room.querySelector('dialog[open]');
const mix=scene('ocean-night');
mix.music.mode='off';
const showSource=setupSources(tune);

function report(id,failed){
  $(id).hidden=!failed;
  errorBar.hidden=!errorBar.querySelector(':not([hidden])');
  if(failed&&drawer.open)$(id).scrollIntoView({block:'nearest'});
}
function sceneRetry(action){
  $('retryScene').onclick=action;
  report('retryScene',!!action);
}

const stage=createStage(room,{
  onOpening(value){
    if(here().id!=='home')return;
    here().opening=mix.coast.opening=value;
    stage.adjust(value);
    sync();
  },
  onTouch(value){
    // A pending visit can finish during a drag. The stage cancels the old
    // hand before replacing its painting, so this last value belongs to it.
    if(room.dataset.scene!==here().id){
      scenes.find(s=>s.id===room.dataset.scene).touch=value;
      return;
    }
    if(value===here().touch)return;
    here().touch=mix.coast.touch=value;
    room.style.setProperty('--touch',value);
    if(here().id==='still')showStation();
    sync();
  },
  onWind(value){
    mix.coast.wind=value;
    sync();
  },
  cue(kind,strength=1){
    if(phase==='playing'&&!document.hidden)service?.cue(kind,strength);
  },
  hint(text){hint.textContent=text;},
  onError(error,retry){
    if(current===requested&&!$('retryScene').onclick)sceneRetry(retry);
  },
  onClearError(retry){
    // A new lamp choice replaces any retry. Rotation only retires its own.
    if(!retry||$('retryScene').onclick===retry)sceneRetry(null);
  }
});
function wake(){
  room.removeAttribute('data-rest');
  clearTimeout(rest);
  if(!gesture&&!modal()&&!document.hidden)
    rest=setTimeout(()=>room.setAttribute('data-rest',''),4200);
}
function setAmbience(){
  const n=ambience.valueAsNumber,floor=level(.01);
  mix.ambience=n?sliderFor(floor+(level(.60)-floor)*n/69):0;
  ambience.setAttribute('aria-valuetext',n?n+'%':'已关');
}
function matchLevel(){
  // The dial is shared. Switching songs leaves the outgoing fader alone.
  const level=volume<=.6?volume/.6*reference:reference+(volume-.6)*.45;
  // In the empty garden, a turn may soften a tail, never bring it back.
  mix.music.volume=quiet()?Math.min(mix.music.volume,level):level;
}
function showPower(){
  matchLevel();
  room.toggleAttribute('data-powered',live()&&volume>0);
  power.setAttribute('aria-label',live()?'暂停':phase==='paused'?'继续播放':'播放');
  gain.value=pct(volume);
  gain.setAttribute('aria-valuetext',volume?gain.value+'%':'音乐已关');
  radio.style.setProperty('--turn',((volume-.5)*sweep)+'deg');
}
function needle(position=channel/(songs.length-1)){
  radio.style.setProperty('--channel',(12+76*position)+'%');
}
function loadStation(options){
  report('retryMusic',false);
  selectRecord?.(phase==='playing'&&volume&&mix.music.customId?selected():null,options);
}
function showStation(){
  const track=selected(),mode=track.mode??'off';
  if(mix.music.mode!==mode)mix.music={...musicMode(mode),volume:mix.music.volume};
  mix.music.customId=quiet()?'':track.id??'';
  mix.custom=mix.music.customId?[{...track,on:true,volume:.5,distance:0}]:[];
  matchLevel();
  loadStation();
  for(const i of songs.keys()){
    const song=$('song'+i);
    song.setAttribute('aria-pressed',track.song===i);
    song.autofocus=track.song===i;
  }
  showSource(track);
  channel=track.song??channel;
  needle();
  radio.toggleAttribute('data-locked',locked!==null);
  follow.setAttribute('aria-checked',locked===null);
  $('pair').textContent=quiet()?'静室 · 只听环境声':(locked===null?here().name+'配':'已固定')+'《'+track.name+'》';
  radio.setAttribute('aria-label','收音机，'+$('pair').textContent);
}
function redraw(){
  if(current===null)return;
  stage.update({scene:here().id,opening:here().opening,touch:here().touch,playing:phase==='playing'});
  media?.(here().name,phase==='playing');
}
function showScene(){
  place.setAttribute('aria-label','摊开明信片，当前在'+here().name);
  cards.forEach((card,i)=>card.setAttribute('aria-pressed',i===current));
  const {id,preset,touch}=here();
  room.style.setProperty('--touch',touch??0);
  mix.layers=scene(preset??'ocean-night').layers;
  mix.coast={id,wind:mix.coast?.wind??.44,touch};
  if(here().id==='home')mix.coast.opening=here().opening;
  showStation();redraw();
}
function onState(next){
  phase=next;
  if(next==='playing')media??=mediaKeys(player,live);
  loadStation();
  if(next==='error'&&service?.analyser.context.state==='closed')selectRecord=service=undefined;
  if(next!=='starting')room.dataset.phase=next==='error'?'paused':next;
  report('playError',next==='error');
  if(next==='playing'||next==='paused')
    hint.textContent=next==='playing'?'正在播放'+here().name:'已暂停';
  showPower();redraw();wake();
}
function onSpatialUnavailable(){
  mix.spatial=false;spatial.setAttribute('aria-checked',false);spatial.disabled=true;
  $('spaceInfo').textContent='当前设备使用立体声';
  hint.textContent='设备不支持环绕，已切回立体声';
}
setAmbience();
const player=createPlayer(mix,{onState,onSpatialUnavailable},{
  async createEngine(ctx,options){
    const engine=await createEngine(ctx,options);
    if(ctx.state==='closed')throw Error('Closed audio context');
    service=engine;
    selectRecord=createRecords(ctx,engine,()=>report('retryMusic',true));
    return engine;
  }
});
setupSleep(()=>{if(live())player.pause();});
$('retryMusic').onclick=()=>loadStation({retry:true});
window.addEventListener('online',()=>{
  if(phase==='playing'&&selected().song!==undefined)loadStation({retry:true});
});
function tune(track){
  locked=track;
  showStation();sync();
  hint.textContent=$('pair').textContent;
}
async function visit(i){
  album.close();drawer.close();
  const token=++visitNumber;
  requested=i;
  sceneRetry(null);
  try{
    await stage.prepare(scenes[i].id);
  }catch{
    if(token!==visitNumber)return;
    requested=current??0;
    sceneRetry(()=>visit(i));
    return;
  }
  if(token!==visitNumber)return;
  current=i;
  power.disabled=false;
  showScene();sync();
  hint.textContent=here().name+(live()&&volume&&!quiet()?'，《'+selected().name+'》':'');
}
function volumeTo(n){
  const next=bound(n);
  if(next===volume)return;
  const muteChanged=!!next!==!!volume;
  volume=next;
  if(muteChanged)loadStation();
  showPower();sync();
}

power.onclick=e=>{
  if(!gesture&&!(skipClick&&e.detail))player.toggle();
  skipClick=false;
  if(e.detail&&!power.matches(':focus-visible'))power.blur();
};
place.onclick=()=>{
  cards.forEach((card,i)=>{
    const photo=card.querySelector('img');
    if(!photo.hasAttribute('src')||photo.complete&&!photo.naturalWidth)photo.src=asset('cards/'+scenes[i].id+'.webp');
    stage.print(photo,scenes[i]);
  });
  album.showModal();place.setAttribute('aria-expanded',true);
  for(const effect of album.getAnimations({subtree:true}))effect.cancel();
  cards[current].focus({preventScroll:true});
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const stack=place.getBoundingClientRect();
  cards.forEach((card,i)=>{
    const face=card.firstElementChild,box=card.getBoundingClientRect();
    const x=stack.left-box.left+(stack.width-box.width)/2,y=stack.top-box.top+(stack.height-box.height)/2;
    face.animate([{translate:x+'px '+y+'px',scale:String(stack.width/box.width),opacity:.48},{}],
      {duration:320,delay:i*Math.min(24,110/cards.length),fill:'backwards',easing:'cubic-bezier(.2,.68,.23,1)'});
  });
};
cards.forEach((card,i)=>{
  card.onclick=()=>visit(i);
});
$('albumClose').onclick=()=>album.close();
album.onkeydown=e=>{
  const cols=getComputedStyle(cards[0].parentElement).gridTemplateColumns.split(' ').length;
  const step={ArrowLeft:-1,ArrowRight:1,ArrowUp:-cols,ArrowDown:cols}[e.key];
  if(!step)return;
  e.preventDefault();
  const i=cards.indexOf(document.activeElement);
  cards[((i<0?current:i)+step+cards.length)%cards.length].focus({preventScroll:true});
};
more.onclick=()=>{
  $('help').open=$('sources').open=false;
  drawer.insertBefore(errorBar,$('sources'));
  drawer.showModal();drawer.scrollTop=0;
  if(!errorBar.hidden)errorBar.scrollIntoView({block:'nearest'});
  more.setAttribute('aria-expanded',true);
};
$('close').onclick=()=>drawer.close();
for(const [dialog,button] of [[album,place],[drawer,more]]){
  function outside(e){
    if(dialog===album)return !e.target.closest('button,a[href]');
    if(e.target!==drawer)return false;
    const b=drawer.getBoundingClientRect();
    return e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom;
  }
  let backdropDown=false;
  dialog.onpointerdown=e=>{backdropDown=outside(e);};
  dialog.onpointercancel=()=>{backdropDown=false;};
  dialog.onclick=e=>{
    if(backdropDown&&outside(e))dialog.close();
    backdropDown=false;
  };
  dialog.onclose=()=>{
    backdropDown=false;
    if(dialog===drawer&&!drawer.open)room.append(errorBar);
    button.setAttribute('aria-expanded',dialog.open);
    if(document.activeElement===button&&!button.matches(':focus-visible'))button.blur();
    wake();
  };
}
for(const i of songs.keys())$('song'+i).onclick=()=>{drawer.close();tune(songs[i]);};
follow.onclick=()=>tune(locked===null?selected():null);
spatial.onclick=()=>{
  mix.spatial=!mix.spatial;spatial.setAttribute('aria-checked',mix.spatial);sync();
};
ambience.oninput=()=>{setAmbience();sync();};
gain.oninput=()=>volumeTo(gain.valueAsNumber/100);

function begin(e){
  if(gesture||!e.isPrimary||e.button!==0)return;
  if(modal()||'artDrag' in room.dataset){skipClick=true;return;}
  try{power.setPointerCapture(e.pointerId);}catch{return;}
  skipClick=false;
  const body=power.getBoundingClientRect(),face=dial.getBoundingClientRect(),scale=$('tuner').getBoundingClientRect();
  const x=e.clientX,y=e.clientY,r=face.width/2,cx=face.left+r,cy=face.top+r;
  const onScale=x>=scale.left&&x<=scale.right&&y>=scale.top&&y<=scale.bottom;
  const touch=e.pointerType==='touch';
  // Grow the small painted knob towards the edges, leaving the speaker and scale free.
  const reach=Math.min(touch?22:12,cx-body.left-body.width*.56);
  const distance=Math.hypot(x-cx,y-cy);
  const knob=!onScale&&distance<=Math.max(r*1.25,reach);
  const overlap=touch&&onScale&&distance<=reach&&Math.abs(x-cx)<=r;
  const slop=knob?Math.min(touch?5:3,Math.max(2,distance*.65)):touch?7:5;
  const travel=Math.max(64,Math.min(155,innerHeight-y-12,room.getBoundingClientRect().bottom-y-12));
  gesture={id:e.pointerId,x,y,volume,slop,travel,step:Math.max(22,Math.min(43,body.width*.19)),
    knob,overlap,distance,cx,cy,dead:Math.max(1,r*.32),u:x-cx,v:y-cy,level:volume};
  power.setAttribute('data-drag','');
}
function turn(d,x,y){
  // Screen y increases downwards. atan2(cross,dot) gives the signed clockwise
  // sweep, including across ±π. A path through the axle has no defined turn.
  const {u,v,dead}=d;
  d.u=x-d.cx;d.v=y-d.cy;
  const cross=u*d.v-v*d.u,dot=u*d.u+v*d.v;
  if(Math.hypot(u,v)<dead||Math.hypot(d.u,d.v)<dead||
     dot<0&&Math.abs(cross)<dead*Math.hypot(d.u-u,d.v-v))return;
  d.level=Math.max(0,Math.min(1,d.level+Math.atan2(cross,dot)*180/Math.PI/sweep));
  volumeTo(d.level);
}
function move(e){
  const d=gesture;
  if(!d||d.id!==e.pointerId)return;
  const dx=e.clientX-d.x,dy=e.clientY-d.y;
  if(!d.mode&&Math.hypot(dx,dy)<d.slop)return;
  // A sparse first sample can already be past a quarter turn. Test the
  // radius before choosing a swipe direction on the shared strip. Keep the
  // physical arc reachable even when eight stations shorten each tuning step.
  if(d.overlap&&(!d.mode||d.mode==='station')&&Math.abs(dx)<Math.max(d.step/2,d.distance+2)&&
     dy>Math.max(d.slop,Math.abs(dx)*.65)&&Math.abs(Math.hypot(d.u+dx,d.v+dy)-d.distance)<3){
    needle();d.mode='turn';
  }else if(!d.mode){
    if(d.knob){
      const axial=Math.abs(d.u)<d.dead&&Math.abs(dy)>2*Math.abs(dx);
      d.mode=axial||Math.hypot(d.u,d.v)<d.dead?'level':'turn';
    }else d.mode=Math.abs(dx)>Math.abs(dy)?'station':'level';
  }
  if(d.mode==='turn')turn(d,e.clientX,e.clientY);
  else if(d.mode==='level')volumeTo(d.volume-dy/d.travel);
  else{
    const ratio=bound((channel+dx/d.step)/(songs.length-1));
    needle(ratio);
    d.index=Math.round(ratio*(songs.length-1));
  }
}
function finish(e,commit){
  const d=gesture;
  if(!d||(e&&e.pointerId!==d.id))return;
  // A sparse grab can end without a move. After a mouse drag, keep the
  // last audible level or tuning position even if mouse-up reports the origin.
  if(commit&&(!d.mode||e.pointerType!=='mouse'))move(e);
  gesture=null;
  skipClick=!!d.mode||!commit;
  power.removeAttribute('data-drag');
  if(power.hasPointerCapture(d.id))power.releasePointerCapture(d.id);
  if(d.mode==='station'){
    if(commit&&d.index!==channel)tune(songs[d.index]);
    else needle();
  }else if(!commit)volumeTo(d.volume);
  wake();
}
power.onpointerdown=begin;
power.onpointermove=move;
power.onpointerup=e=>finish(e,true);
power.onpointercancel=power.onlostpointercapture=e=>finish(e,false);

document.addEventListener('keydown',e=>{
  if(e.defaultPrevented||e.altKey||e.metaKey||e.ctrlKey||'artDrag' in room.dataset)return;
  const number=/^[1-9]$/.test(e.key)&&Number(e.key)<=scenes.length,dialog=modal();
  if(dialog&&!(dialog===album&&number))return;
  wake();
  if(gesture){
    e.preventDefault();
    if(e.key==='Escape')finish(null,false);
    return;
  }
  if(number){
    e.preventDefault();
    if(!e.repeat)visit(+e.key-1);
    return;
  }
  if(current===null||e.target.closest?.('[data-art-control],#error'))return;
  if(e.code==='Space'||e.key===' '){
    if(e.target===place||e.target===more)return;
    e.preventDefault();
    if(!e.repeat)player.toggle();
    return;
  }
  if(e.target.id==='pane')return;
  const step={ArrowLeft:-1,ArrowRight:1}[e.key];
  if(step){
    e.preventDefault();
    if(e.target===power)tune(songs[(channel+step+songs.length)%songs.length]);
    else visit((requested+step+scenes.length)%scenes.length);
    return;
  }
  if(e.target!==power)return;
  const delta=e.shiftKey?.1:.025;
  const next={Home:0,End:1,ArrowUp:volume+delta,ArrowDown:volume-delta,
    PageUp:volume+.1,PageDown:volume-.1}[e.key];
  if(next===undefined)return;
  e.preventDefault();
  volumeTo(next);hint.textContent='音乐音量 '+gain.getAttribute('aria-valuetext');
});
for(const ev of ['pointerdown','pointermove','focusin'])room.addEventListener(ev,wake,{passive:true});
function visibility(){
  if(document.hidden)finish(null,false);
  player.hidden(document.hidden);wake();
}
for(const event of ['blur','resize'])window.addEventListener(event,()=>finish(null,false));
document.addEventListener('visibilitychange',visibility);
visibility();
visit(0);

import {asset} from '../media.js';
import {createArt,formatFor} from './art.js';
import {views} from './views.js';
import {maple} from './maple.js';
import {stream} from './stream.js';
import {snow} from './snow.js';
import {still} from './still.js';
import {alley} from './alley.js';
import {ferry,passage} from './seascape.js';
import {grip} from './sash.js';
import {condensation} from './mist.js';
import {paint} from './weather.js';

const places={maple,stream,snow,still,alley};
const $=id=>document.getElementById(id);
const clamp=(x,l=0,r=1)=>Math.max(l,Math.min(x,r));
const percent=value=>Math.round(value*100);
const {sin,cos}=Math;
function box(el,x,y,w,h){
  Object.assign(el.style,{left:x+'px',top:y+'px',width:w+'px',height:h+'px'});
}

// One camera transform for the painting, moving parts and their touch targets.
function frame(name,w,h,format){
  const art=views[name+format];
  const {size:[W,H],radio,card,pane,lamp,chime,cloth}=art;
  const [left,top,right,bottom]=art.safe??[
    radio[0]-7,chime?chime[1]+178:art.round?pane[1]-94:pane[1]-6,
    lamp?lamp[2]:card[2]+10,Math.max(radio[3],card[3])+(art.round?41:9)
  ];
  const s=Math.min(Math.max(w/W,h/H),w/(right-left),h/(bottom-top));
  const preferred=cloth?Math.min((w-W*s)/2,w-(cloth[0]+24)*s):(w-W*s)/2;
  const x=clamp(preferred,-left*s,w-right*s);
  const first=chime?chime[1]+28:top;
  const y=H*s<h?(h-H*s)/2:Math.min(h-bottom*s,Math.max((h-H*s)/2,-first*s));
  const l=Math.max(pane[0],-x/s),r=Math.min(pane[2],(w-x)/s);
  const camera={...art,format,x,y,s,l,r};
  // Leave room for the full arc of the paper, even when the post is cropped.
  if(chime){
    const [u,v,len]=chime;
    camera.chime=[Math.max(u,164-x/s),v,Math.max(len,50-y/s-v)];
    camera.cloth=[Math.min((w-x)/s-24,cloth[0]),...cloth.slice(1)];
  }
  return camera;
}

export function createStage(room,{onOpening,onWind,onTouch,cue,hint,onError,onClearError}){
  const scene=$('scene'),radio=$('set'),motion=matchMedia('(prefers-reduced-motion: reduce)');
  radio.insertAdjacentHTML('afterend',`
    <canvas id="weather" aria-hidden="true"></canvas>
    <div id="pane" hidden aria-label="推开长窗" role="slider" tabindex="0" aria-orientation="horizontal" aria-valuemin="0" aria-valuemax="100">
      <span id="sash" aria-hidden="true"></span>
    </div>
    <div data-art-control id="object" tabindex="0" hidden></div>
    <button data-art-control id="glass" hidden aria-label="擦去圆窗上的水汽"></button>
    <button data-art-control id="lamp" hidden aria-label="台灯"></button>
    <button data-art-control id="chime" hidden aria-label="轻拨风铃"></button>
    <button data-art-control id="cloth" hidden aria-label="系起布帘"></button>
    <button data-art-control id="stub" hidden aria-label="看旧船票" aria-haspopup="dialog" aria-controls="souvenir"></button>
    <dialog id="souvenir" aria-label="旧船票">
      <button id="putBack" data-art-control class="close" aria-label="放回船票"></button>
    </dialog>`);
  const pane=$('pane'),sash=$('sash'),glass=$('glass'),canvas=$('weather'),g=canvas.getContext('2d');
  const lamp=$('lamp'),chime=$('chime'),cloth=$('cloth'),stub=$('stub'),dialog=$('souvenir');
  const object=$('object'),visits={};
  const measure=()=>{
    const {width,height}=room.getBoundingClientRect();
    return width&&height?{width,height}:{width:innerWidth,height:innerHeight};
  };
  const art=createArt(measure,async name=>{
    const img=new Image();
    img.id=name;img.draggable=false;
    img.alt=name==='ticket'?'海渡船票，船身印着一只红燕子':'';
    img.src=asset('art/'+name+'.webp');
    await img.decode();
    if(!img.naturalWidth)throw new Error('无法载入画面 '+name);
    if(name==='boat'){
      boat=img;img.hidden=true;scene.after(img);
    }else if(name==='ticket'){
      ticket=img;dialog.prepend(img);
    }else scene.append(img);
  });
  let boat,ticket,requestedLight=true,revision=0,retry;
  let place,elapsed=0;
  const picture=()=>({t,now:elapsed,playing:state.playing,reduced:motion.matches,held:drag?.el===object});
  let fog,fogTime=0,dirty=false;
  let camera,plate,handle,view,state,drag,raf=0,visible=true,tied=false,lit=true;
  let t=0,nextBreeze=0,previous,wind=.44,lastWind=-1,lastGust=-Infinity,reply=-Infinity,ring=-Infinity;
  let tie=0,from=0,knot=-Infinity,horn=false,lastReply=-1;
  let swing=0,offset=0,kick=0;
  const frequency=11,damping=2.05;
  const breeze=()=>wind*(.14+.23*sin(t*2.76)+.095*cos(t*1.92));
  const active=()=>visible&&!document.hidden&&!motion.matches;
  const modal=()=>room.querySelector('dialog[open]');
  const pulse=x=>Math.exp(-x*x);
  function ferryVisible(){
    const {x,w,dir}=passage(camera,t);
    return x-w/2>camera.l&&x+w/2<Math.min(camera.r,camera.lamp[0])&&
      Math.abs(x+w*.265*dir-handle.x)>w*.18;
  }
  function draw(now=performance.now()){
    if(!camera)return;
    if(place){
      const [w,h]=camera.size;
      g.clearRect(0,0,w,h);
      if(plate.naturalWidth){
        g.save();place.draw(g,camera,picture());g.restore();
      }
      return;
    }
    const age=(now-reply)/1000,bell=(now-ring)/1000;
    const answer=age<3&&lit&&ferryVisible()?pulse((age-1.1)*4.1)+pulse((age-2.12)*3.8):0;
    if(camera.cloth){
      const v=clamp((now-knot)/(290+350*Math.abs(Number(tied)-from)));
      tie=drag?.preview??from+(Number(tied)-from)*v*v*(3-2*v);
      const arc=bell<2.6?(offset*cos(frequency*bell)+kick*sin(frequency*bell))*Math.exp(-bell*damping):0;
      swing=drag?.swing??clamp(breeze()+arc,-.75,.75);
    }
    const sheet=paint(g,camera,handle,{boat:view,t,lit,held:drag?.el===pane,answer,swing,tie,
      wind:camera.lamp?wind*(.12+.88*state.opening):wind,
      ticket:dialog.open?null:ticket,mist:camera.round&&fog.layer(fogTime)});
    if(sheet)follow(sheet);
  }
  function animate(now){
    raf=0;
    if(!camera)return;
    if(now-previous>=40&&active()&&!modal()){
      const dt=Math.min(.1,(now-previous)/1000);
      elapsed+=dt;
      if(state.playing)t+=dt;
      if(state.playing&&!place){
        if(camera.round&&drag?.el!==glass)fogTime+=dt;
        wind=.46+.27*sin(t*.46)+.15*sin(t*.84+.2)+.096*cos(t*1.39);
        if(camera.cloth&&drag?.el!==chime&&t>nextBreeze&&wind>.835){
          cue('bell',.16);nextBreeze=t+96;
        }
        if(performance.now()-lastGust>=250&&Math.abs(wind-lastWind)>.025){
          lastWind=wind;onWind(wind);lastGust=performance.now();
        }
      }
      if(horn&&now-reply>=850){
        horn=false;
        if(now-reply<1400&&lit&&ferryVisible())cue('horn',.5);
      }
      previous=now;draw(now);
    }else if(dirty)draw(now);
    dirty=false;
    activity();
  }
  function activity(){
    const now=performance.now();
    const response=place?elapsed<place.until:now-reply<3100||camera?.cloth&&(now-ring<2640||now-knot<710);
    const waitingForFish=state?.scene==='stream'&&drag?.el===object;
    if(active()&&(state?.playing||response||waitingForFish)&&!modal()){
      if(!raf)raf=requestAnimationFrame(animate);
    }else if(raf){
      cancelAnimationFrame(raf);raf=0;
    }
  }
  function start(){
    if(!raf)previous=performance.now();
    draw();activity();
  }
  function hit(el,[left,top,right,bottom],padding=0){
    const {x,y,s,width,height}=camera;
    const w=Math.max(44,(right-left)*s+padding),h=Math.max(44,(bottom-top)*s+padding);
    const X=clamp(x+(left+right)*s/2-w/2,0,width-w);
    const Y=clamp(y+(top+bottom)*s/2-h/2,0,height-h);
    box(el,X,Y,w,h);return [X,Y];
  }
  function adjust(value){
    if(!camera?.lamp)return;
    state.opening=value;
    const n=percent(value);
    pane.setAttribute('aria-valuenow',n);
    pane.setAttribute('aria-valuetext',n===0?'关窗':n===100?'全开':'推开 '+n+'%');
    handle=grip(camera,value);
    const {y,s,height,px,py}=camera;
    const w=Math.max(44,46*s),h=Math.max(44,82*s);
    box(sash,camera.x+handle.x*s-w/2-px,
      clamp(y+handle.y*s-h/2,0,height-h)-py,w,h);
    draw();
  }
  function describeLevel(value){
    const n=percent(value),amount=clamp(Math.round(n/10),1,9)+'成';
    object.ariaValueNow=n;
    object.ariaValueText=state.scene==='snow'
      ? n===0?'只剩炭红':n===100?'炉火最旺':'火力约'+amount
      : n===0?'卷帘已放下':n===100?'卷帘已全开':'卷帘提起约'+amount;
  }
  function touch(value){
    state.touch=value;
    if(place.key)describeLevel(value);
    onTouch(value);
  }
  function arrange(){
    const {s,cloth:[x,y,w,h]}=camera;
    const mid=(Math.max(y+24,-camera.y/s)+y+h*.84)/2;
    const [X,Y]=hit(cloth,[x-w*(tied?.49:1.2),mid-h*.1,x,mid+h*.1]);
    cloth.style.setProperty('--origin',-Y+'px auto auto '+-X+'px');
    cloth.setAttribute('aria-pressed',tied);
    stub.hidden=!tied;
    const a=.88*w,b=.36*w;
    camera.paper=[-.87*w,-.125*w,a,b];
    if(tied){
      const W=Math.max(44,a*s+6),H=Math.max(44,b*s+6);
      box(stub,-W/2,-H/2,W,H);
    }
  }
  function follow({outline,skew,anchor,y,angle,bell}){
    const {s,cloth:[u,v],paper:[l,t,w,h]}=camera,X=camera.x+u*s,Y=camera.y+v*s;
    // During a fast swing, also accept a catch on the frame the hand just saw.
    const prev=camera.bell;
    if(prev&&drag?.el!==chime&&active()&&Math.abs(prev.angle-bell.angle)>.08){
      chime.style.setProperty('--catch',`rotate(${-bell.angle}rad) translate(${(prev.x-bell.x)*s}px,${(prev.y-bell.y)*s}px) rotate(${prev.angle}rad)`);
    }else chime.style.removeProperty('--catch');
    camera.bell=bell;
    chime.style.transform=`translate(${camera.x+bell.x*s}px,${camera.y+bell.y*s}px) rotate(${bell.angle}rad)`;
    const path=outline.map(p=>Math.round(X+p.x*s)+'px '+Math.round(Y+(p.y+skew*p.x)*s)+'px');
    cloth.style.setProperty('--hem','polygon('+path+')');
    if(tied)stub.style.transform=`translate(${X+anchor*s}px,${Y+(y+skew*anchor)*s}px)
      matrix(1,${skew},0,1,0,0) rotate(${angle}rad) translate(${(l+w/2)*s}px,${(t+h/2)*s}px)`;
  }
  function plateFor(format){
    return $((state.scene==='home'&&!lit?'dark':state.scene)+format);
  }
  function backdrop(duration){
    const old=plate,prior=plate?.getBoundingClientRect();
    const {format,x,y,s,size:[W,H]}=camera;
    for(const effect of room.getAnimations({subtree:true}))if(effect.id==='crossfade')effect.cancel();
    const extra=Math.max(0,x),margin=Math.max(0,y);
    scene.style.setProperty('--wing',extra+'px');
    box(scene,x-extra,y-margin,W*s+2*extra,H*s+2*margin);
    plate=plateFor(format);
    old?.classList.remove('active');
    box(plate,extra,margin,W*s,H*s);plate.classList.add('active');
    for(const edge of scene.querySelectorAll('.wing'))edge.remove();
    // A tall phone may run out of ceiling before the props fit horizontally.
    if(margin>.1)for(const top of [true,false]){
      const edge=plate.cloneNode(false);
      edge.removeAttribute('id');edge.className='wing';
      edge.style.top=(top?0:2*margin)+'px';
      edge.style.transformOrigin=top?'top':'bottom';
      edge.style.transform='scaleY('+(1+margin/(.06*H*s))+')';
      edge.style.clipPath=top?'inset(0 0 93.9%)':'inset(93.9% 0 0)';
      scene.append(edge);
    }
    // Stretch the outer wall in strips, approximating a quadratic curve.
    // Overlap adjacent strips by one pixel before scaling to avoid hairline gaps.
    const ease=camera.round?clamp((extra/(W*s)-.07)*20):0;
    const steps=ease?4:1,band=camera.round?.122+.028*ease:.043;
    if(extra>.1)for(const left of [true,false])for(let i=0;i<steps;i++){
      const edge=plate.cloneNode(false),u=1-i/steps;
      edge.removeAttribute('id');edge.className='wing';
      const offset=extra*ease*u*(u-1/steps);
      const scale=1+extra*(1+ease*((2*i+1)/steps-1))/(band*W*s);
      const cut=(1-band*u)*100+'%',end=Math.max(0,band*(u-1/steps)*W*s-1)+'px';
      edge.style.left=(left?offset:2*extra-offset)+'px';
      edge.style.transformOrigin=left?'left':'right';
      edge.style.transform='scaleX('+scale+')';
      edge.style.clipPath='inset(0 '+(left?cut+' 0 '+end:end+' 0 '+cut)+')';
      scene.append(edge);
    }
    if(!old||old===plate||!duration||!active())return;
    const after=scene.getBoundingClientRect();
    const hold={left:prior.x-after.x+'px',top:prior.y-after.y+'px',
      width:prior.width+'px',height:prior.height+'px',zIndex:1};
    const effect={duration,easing:'ease-in-out',id:'crossfade'};
    old.animate([{...hold,opacity:1},{...hold,opacity:0}],effect);
    if(duration>400)for(const el of [radio,canvas])el.animate([{opacity:0},{opacity:0,offset:.26},{opacity:1}],effect);
  }
  function compose(change,format){
    const {width,height}=measure();
    if(!change&&camera?.width===width&&camera.height===height&&camera.format===format)return;
    if(drag)finish();
    camera={...frame(state.scene,width,height,format),width,height};
    const {x,y,s,size:[W,H],pane:[,top,,bottom],l,r,dial:[cx,cy,radius],tuner:[u,v,a,z]}=camera;
    room.dataset.format=format;room.dataset.scene=state.scene;
    backdrop(change?580:0);
    const [rx,ry]=hit(radio,camera.radio,8);
    hit($('place'),camera.card,8);
    box($('dialFace'),x-rx+(cx-radius)*s,y-ry+(cy-radius)*s,radius*2*s,radius*2*s);
    box($('tuner'),x-rx+u*s,y-ry+v*s,(a-u)*s,(z-v)*s);
    object.hidden=!place;
    if(place){
      camera.plate=plate;
      hit(object,[l,Math.max(top,-y/s),r,Math.min(bottom,(height-y)/s)]);
      object.setAttribute('aria-label',place.label);
      object.role=place.key?'slider':'button';
      object.ariaOrientation=place.key?'vertical':null;
      if(place.key)describeLevel(state.touch);
      else object.ariaValueNow=object.ariaValueText=null;
    }
    pane.hidden=lamp.hidden=!camera.lamp;
    glass.hidden=!camera.round;
    cloth.hidden=chime.hidden=stub.hidden=!camera.cloth;
    if(camera.lamp){
      [camera.px,camera.py]=hit(pane,[l,top,r,bottom]);
      hit(lamp,camera.lamp);
      lamp.setAttribute('aria-pressed',lit);
    }
    if(camera.round){
      fog??=condensation();
      hit(glass,camera.pane);
    }
    if(camera.cloth){
      const W=Math.max(44,74*s),H=Math.max(44,200*s);
      box(chime,-W/2,-H/2,W,H);arrange();
    }
    const density=Math.min(s*devicePixelRatio,1920/Math.max(W,H),1.3);
    canvas.width=Math.round(W*density);canvas.height=Math.round(H*density);
    box(canvas,x,y,W*s,H*s);g.scale(canvas.width/W,canvas.height/H);
    g.imageSmoothingQuality='high';
    if(!place&&(change||!view))view=ferry(boat,camera);
    if(camera.lamp)adjust(state.opening);
    else draw();
  }

  let lastSlide=-Infinity;
  function slide(value){
    const n=percent(value);
    if(n<=0)value=0;
    else if(n>=100)value=1;
    if(value===state.opening)return;
    const now=performance.now();
    if(!value)cue('shut',.68);
    else if(now-lastSlide>620){
      cue('slide',.63);
      lastSlide=now;
    }
    onOpening(value);
  }
  function tieBack(value){
    const moved=value!==tied;
    tied=value;from=tie;knot=active()&&!modal()&&from!==Number(tied)?performance.now():-Infinity;
    if(moved){
      cue('cloth',.72);
      hint(tied?'帘后夹着一张船票':'布帘已放下');
    }
    arrange();start();
  }
  function pluck(d,commit=true){
    // Continue from the angle under the hand. An unhurried release has no extra push.
    if(!d?.moved&&d&&(d.caught||performance.now()-d.time>230))commit=false;
    offset=swing-breeze();
    const speed=d?.moved?d.speed*clamp(1-(performance.now()-d.time)/105):4.6;
    kick=((commit?speed:0)+offset*damping)/frequency;
    ring=active()&&!modal()&&(commit||offset)?performance.now():-Infinity;
    if(commit){
      cue('bell',d?.moved?Math.min(1,.34+.5*(Math.abs(offset)+Math.abs(speed)/frequency)):.76);
      nextBreeze=t+96;
    }
    start();
  }
  // Deposit coalesced pointer samples immediately. Paint at most once per display frame.
  function wipe(e){
    const box=drag.rect,samples=e.getCoalescedEvents?.();
    for(const p of samples?.length?samples:[e]){
      const x=(p.clientX-box.left)/box.width,y=(p.clientY-box.top)/box.height;
      const outside=(x-.5)**2+(y-.5)**2>.25;
      // Finish a sparse stroke at the rim. Never connect two visits across open air.
      if(!outside||!drag.fresh)fog.wipe(x,y,fogTime,drag.fresh);
      drag.fresh=outside;
    }
    queuePaint();
  }
  function queuePaint(){
    dirty=true;
    if(!raf){previous=performance.now();raf=requestAnimationFrame(animate);}
  }
  // Map each stroke through the camera that painted the object.
  function interact(action,p){
    const [l,a,r,b]=camera.pane;
    const x=p?(p.clientX-p.rect.left-camera.x)/camera.s:(l+r)/2;
    const y=p?(p.clientY-p.rect.top-camera.y)/camera.s:(a+b)/2;
    const frame=picture();
    frame.tap=!p?.noTap;
    if(place.input(action,x,y,camera,frame)===false)return;
    place.until=elapsed+(place.duration??3.8);
    if(action==='move')queuePaint();else start();
  }
  object.onclick=e=>{if(place&&!e.detail)interact('key')};
  function begin(e){
    if(drag||modal()||!e.isPrimary||e.button!==0||$('power').hasAttribute('data-drag'))return;
    const el=e.currentTarget;
    try{el.setPointerCapture(e.pointerId);}catch{return}
    drag={el,id:e.pointerId,x:e.clientX,y:e.clientY};
    room.dataset.artDrag='';
    if(el===object){
      drag.rect=room.getBoundingClientRect();
      drag.clientX=e.clientX;drag.clientY=e.clientY;
      interact('down',drag);
    }else if(el===glass){
      drag.rect=glass.getBoundingClientRect();drag.fresh=true;wipe(e);
    }else if(el===cloth)drag.preview=drag.tie=tie;
    else if(el===chime){
      const [,v,len]=camera.chime;
      const y=(e.clientY-room.getBoundingClientRect().top-camera.y)/camera.s;
      drag.lever=camera.s*(len/3+clamp(y-v-len,15,152));
      drag.swing=drag.origin=swing;
      drag.time=performance.now();
      drag.caught=drag.time-ring<1100;
      ring=-Infinity;draw();
    }else{
      const start=room.getBoundingClientRect().left;
      drag.ends=[0,1].map(v=>start+camera.x+grip(camera,v).x*camera.s);
      drag.opening=state.opening;drag.grab=e.target===sash;
      drag.mouse=e.pointerType==='mouse';
      draw();
    }
  }
  function move(e){
    if(!drag||e.pointerId!==drag.id)return;
    if(drag.el===object){
      drag.moved=true;
      if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>6)drag.noTap=true;
      drag.clientX=e.clientX;drag.clientY=e.clientY;
      return interact('move',drag);
    }
    if(drag.el===glass)return wipe(e);
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y,slop=4;
    if(!drag.moved&&Math.abs(dx)<Math.max(slop,Math.abs(dy)*.5)){
      if(Math.abs(dy)>=slop)drag.noTap=true;
      return;
    }
    drag.moved=true;
    if(drag.el===chime){
      const now=performance.now(),a=clamp(drag.origin-dx/drag.lever,-.75,.75);
      drag.speed=clamp(1000*(a-drag.swing)/Math.max(16,now-drag.time),-8,8);
      drag.time=now;drag.swing=a;
      draw();return;
    }
    if(drag.el===cloth){
      drag.preview=clamp(drag.tie+dx/(camera.s*camera.cloth[2]*.62));
      draw();return;
    }
    // Mouse-up can finish a push, but only a held move can reverse it.
    if(drag.mouse){
      const step=e.clientX-(drag.anchor??drag.x);
      if(e.type==='pointerup'&&drag.dir&&step*drag.dir<slop)return;
      if(Math.abs(step)>=slop){
        drag.anchor=e.clientX;
        drag.dir=Math.sign(step);
      }
    }
    // Only the inset handle uses the finger's distance to the end centre.
    // A drag anywhere else on the glass moves relative to the sash.
    const [a,b]=drag.ends,travel=b-a;
    const end=dx*travel>0?1:0;
    const remaining=drag.grab?Math.sign(dx)*(drag.ends[end]-drag.x):Math.abs((end-drag.opening)*travel);
    // Take up the first couple of pixels of play, then ease the sash into the jamb.
    if(!dx)return slide(drag.opening);
    const reach=Math.abs(dx),slack=Math.min(2,remaining*.04);
    if(remaining<=reach+4)return slide(end);
    const progress=clamp((reach-slack)/(remaining-slack));
    const distance=remaining-reach;
    const taper=distance<18?(distance-4)/14:1;
    const v=drag.opening+(end-drag.opening)*progress;
    slide(end+(v-end)*taper);
  }
  function finish(e,undo=false){
    const d=drag;
    if(!d||e&&e.pointerId!==d.id)return;
    const commit=e?.type==='pointerup';
    // A stale release coordinate must not undo the last visible fold or swing.
    if(commit&&(!d.moved||d.el===pane||d.el===glass))move(e);
    drag=null;
    delete room.dataset.artDrag;
    if(d.el.hasPointerCapture(d.id))d.el.releasePointerCapture(d.id);
    if(d.el===object){
      // Taps must end on the object. Continuous drags keep the last held value.
      if(commit){
        d.clientX=e.clientX;d.clientY=e.clientY;
        if(Math.hypot(e.clientX-d.x,e.clientY-d.y)>6)d.noTap=true;
      }
      return interact(commit?'up':'cancel',d);
    }
    if(d.el===glass)return;
    const accepted=commit&&(d.moved||!d.noTap);
    if(d.el===chime)return pluck(d,accepted);
    if(d.el===cloth)return tieBack(!accepted?tied:d.moved?d.preview>.45:!tied);
    if(d.el===pane)draw();
    if(d.noTap&&!d.moved)return;
    if(!commit){
      if((undo||!d.mouse)&&d.opening!==state.opening)onOpening(d.opening);
    }else if(!d.moved&&!d.grab){
      const [a,b]=d.ends,k=(e.clientX-a)/(b-a);
      if(Math.abs(k-state.opening)*(b-a)>Math.max(18,handle.w*camera.s))slide(k<.025?0:k>.975?1:k);
    }
  }
  for(const el of [pane,glass,cloth,chime,object]){
    el.onpointerdown=begin;el.onpointermove=move;
    el.onpointerup=el.onpointercancel=el.onlostpointercapture=finish;
  }
  const cancel=()=>finish();
  document.addEventListener('keydown',e=>{
    if(drag){
      e.preventDefault();
      if(e.key==='Escape')finish(null,true);
      return;
    }
    if(modal()||e.altKey||e.metaKey||e.ctrlKey)return;
    if(e.target===object&&place){
      if(place.key?.(e.key,camera,picture())){
        place.until=elapsed+place.duration;
        e.preventDefault();start();
      }else if(e.key==='Enter'||e.key===' '){
        e.preventDefault();
        if(!e.repeat)interact('key');
      }
      return;
    }
    if(e.target!==pane)return;
    const v=state.opening,delta=e.shiftKey?.1:.025;
    const next={Home:0,End:1,ArrowUp:v+delta,ArrowDown:v-delta,ArrowRight:v+delta,ArrowLeft:v-delta,
      PageUp:v+.1,PageDown:v-.1,Enter:v>.5?0:1}[e.key];
    if(next!==undefined){e.preventDefault();slide(next);}
  },true);

  function clearError(newChoice=false){
    if(newChoice)onClearError?.();
    else if(retry)onClearError?.(retry);
    retry=undefined;
  }
  async function refresh(light=requestedLight){
    const request=++revision;
    clearError(light!==requestedLight);
    requestedLight=light;
    try{
      compose(false,camera.format);
      if(camera.format===formatFor(state.scene,camera)&&lit===light)return;
      const format=await art.prepare(state.scene,light);
      if(request!==revision)return;
      const toggled=lit!==light;
      lit=light;
      if(camera.format!==format)compose(false,format);
      else if(toggled)backdrop(lit?260:350);
      if(toggled){
        lamp.setAttribute('aria-pressed',lit);
        cue('lamp');
        if(!lit){horn=false;reply=-Infinity}
        if(lit&&state.playing&&active()&&view&&ferryVisible()){
          const crossing=passage(camera,t).crossing;
          if(lastReply!==crossing){lastReply=crossing;reply=performance.now();horn=true;}
        }
      }
      start();
    }catch(error){
      if(request!==revision)return;
      requestedLight=lit;
      retry=()=>{if(request===revision)refresh(light);};
      onError?.(error,retry);
    }
  }
  lamp.onpointerenter=lamp.onfocus=()=>{
    // A speculative miss is retried and reported on activation.
    art.image((lit?'dark':'home')+camera.format).catch(()=>{});
  };
  lamp.onclick=()=>refresh(!requestedLight);
  glass.onclick=e=>{
    if(e.detail||!camera.round)return;
    const [l,top,r,bottom]=camera.pane,[[x,y]]=camera.lamps;
    const u=(x-l)/(r-l),v=(y-top)/(bottom-top);
    fog.wipe(.435,v+.055,fogTime,true);
    fog.wipe(u+.034,v-.014,fogTime,false);
    fog.wipe(.58,v-.04,fogTime,false);
    hint('擦开了一小片水汽');draw();
  };
  chime.onclick=e=>{if(!e.detail)pluck()};
  cloth.onclick=e=>{if(!e.detail)tieBack(!tied)};
  stub.onclick=()=>{
    cue('paper');stub.focus({preventScroll:true});dialog.showModal();$('putBack').focus({preventScroll:true});
    if(active())dialog.querySelector('img').animate([{opacity:0,translate:'0 16px'},{}],
      {duration:360,easing:'ease-out',id:'crossfade'});
  };
  let outside=false;
  dialog.onpointerdown=e=>{outside=e.target===dialog};
  dialog.onpointercancel=()=>{outside=false};
  dialog.onclick=e=>{
    if(e.target===$('putBack')||outside&&e.target===dialog)dialog.close();
    outside=false;
  };
  dialog.onclose=()=>{outside=false;cue('paper',.5)};
  // Let the dialog return keyboard focus to the stub. After a pointer
  // click, leave Space free for playback instead of replaying the click.
  room.addEventListener('click',e=>{
    const focus=document.activeElement;
    if(e.detail&&!modal()&&focus?.matches('[data-art-control]'))focus.blur();
  });

  new ResizeObserver(()=>{
    art.resize();
    if(!state)return;
    // Fit the working plate without retrying a failed decode on every resize.
    if(formatFor(state.scene,camera)===formatFor(state.scene,measure()))compose(false,camera.format);
    else refresh();
  }).observe(room);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;if(!visible)cancel();start()}).observe(room);
  new MutationObserver(()=>{if(modal())cancel();start()}).observe(room,{subtree:true,attributes:true,attributeFilter:['open']});
  for(const event of ['blur','resize'])window.addEventListener(event,cancel);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)cancel();start()});
  motion.addEventListener('change',()=>{
    ring=knot=-Infinity;
    if(motion.matches){
      for(const effect of room.getAnimations({subtree:true}))effect.cancel();
      reply=-Infinity;horn=false;
    }
    start();
  });
  return {prepare:id=>art.prepare(id,lit),adjust,print(photo,{id,touch}){
    places[id]?.print?.(photo,views[id+'Wide'],touch);
  },update(next){
    const changed=next.scene!==state?.scene;
    if(changed&&drag)cancel();
    state=next;
    const format=formatFor(state.scene,measure()),ready=plateFor(format);
    if(changed){
      revision++;requestedLight=lit;
      clearError();
      const make=places[state.scene];
      place=make?(visits[state.scene]??=make({cue,hint,onTouch:touch,value:state.touch})):null;
      reply=ring=knot=-Infinity;horn=false;lastWind=-1;
      nextBreeze=t+18;
      // The screen may turn between preparation and the caller's commit.
      compose(true,ready?format:format==='Wide'?'Tall':'Wide');
      if(!ready)refresh();
    }else if(ready&&camera.format!==format)compose(false,format);
    else if(camera?.lamp)adjust(next.opening);
    start();
  }};
}

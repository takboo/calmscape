import {names,songs,records,cardPose,next,previous} from '../letters/tide.js';
import {instrument,printCards} from './instrument.js';
import {postOffice} from './post.js';
import {title,active,following,inBand} from './dial.js';
const by=id=>document.getElementById(id);

export function controls({state,main,stage,radio,contact,refresh,turn,paint,visualTime,smallMotion,layout,expose}){
  const bird=by('swallow');
  const mixer=by('mixer'),tuning=by('tuning'),stamp=by('stamp'),veil=by('veil'),places=by('places');
  const frequency=by('frequency'),drawRadio=instrument(by('face'));
  let opened='',returnTo,transition=null;
  const limit=x=>Math.max(0,Math.min(1,x));
  const motion={};
  let sweepId=0;
  function redraw(){if(opened==='radio')drawRadio({...state,...motion})}
  function stopSweep(){
    if(sweepId)cancelAnimationFrame(sweepId);
    sweepId=0;
    delete motion.dialAt;delete motion.returning;delete motion.place;
  }
  function returnHere(){
    const n=state.scene,started=performance.now();
    const from=motion.dialAt??records[state.pin??n],to=records[n];
    stopSweep();
    if(!smallMotion.matches){
      motion.dialAt=from;motion.place=n;motion.returning=true;
      function pass(now){
        const t=limit((now-started)/352);
        if(t===1||state.scene!==n||state.pin!==null||document.hidden||smallMotion.matches)stopSweep();
        else{
          motion.returning=t<.35;
          motion.dialAt=from+(to-from)*(1-(1-t)**3);
          sweepId=requestAnimationFrame(pass);
        }
        redraw();
      }
      sweepId=requestAnimationFrame(pass);
    }
    if(state.pin!==null){state.pin=null;listen()}else redraw();
  }
  for(const [i,id] of ['play','pin'].entries()){
    const key=by(id);
    key.onpointerdown=e=>{
      if(!e.isPrimary||e.button)return;
      motion.press=i;redraw();
    };
    key.onpointerleave=key.onpointerup=key.onpointercancel=()=>{
      if(motion.press===i){delete motion.press;redraw()}
    };
  }
  function locate(m){
    const L=layout();
    const w=stage.clientWidth,h=stage.clientHeight,sx=w/L.W,sy=h/L.H;
    function zone(el,cx,cy,width,height){
      const bw=Math.max(44,width),bh=Math.max(44,height);
      const left=Math.round(Math.max(0,Math.min(w-bw,cx-bw/2))),top=Math.round(Math.max(0,Math.min(h-bh,cy-bh/2)));
      const box=[left,top,bw,bh].join(',');
      if(box!==el.dataset.box){
        el.dataset.box=box;Object.assign(el.style,{width:bw+'px',height:bh+'px',left:left+'px',top:top+'px'});
      }
    }
    tuning.hidden=stamp.hidden=!!(m.peek||m.reading||m.recall||m.lift>.2||m.memory>.26||m.card>.26);
    const [x,y,s]=L.radio;
    zone(tuning,(x-6*s)*sx,Math.min((y-145*s)*sy,(y-65*s)*sy-23.5),155*s*sx,32*s*sy);
    const pose=cardPose(L,0);
    zone(stamp,Math.max((pose.x+84*pose.scale)*sx,L.cards[0]*sx+24),(pose.y+36*pose.scale)*sy,39*pose.scale*sx,39*pose.scale*sy);
    placePen(m,zone,sx,sy);
  }
  function updateDesk(){
    const here=inBand(state.scene);
    bird.hidden=!here;
    bird.setAttribute('aria-pressed',following(state));
    bird.setAttribute('aria-label',state.pure?
      (state.pin==null?'燕子铜章，带上此刻的演奏':'燕子铜章，回到此地的演奏'):
      (active(state)?'燕子铜章，切回原曲':'燕子铜章，听现场演奏'));
    if(!opened)return;
    if(opened==='radio'){
      frequency.value=String(records[state.pin??state.scene]);
      if(bird.hidden&&document.activeElement===bird)by('play').focus({preventScroll:true});
      if(sweepId&&motion.place!==state.scene)stopSweep();
      frequency.dataset.fixed=String(state.pin!==null);
      frequency.setAttribute('aria-valuetext',(title(state)??songs[state.pin??state.scene])+(active(state)?'，现场演奏':'')+(state.pin===null?'，随景':'，已固定'));
      const local=title({...state,pin:null})??songs[state.scene];
      by('pin').setAttribute('aria-description',state.pin===null?'已在此地':'回到'+names[state.scene]+'的《'+local+'》');
      for(const id of ['music','volume','sea']){
        const el=by(id);
        el.value=Math.round(state[id]*100);el.setAttribute('aria-valuetext',el.value+'%');
      }
      redraw();
    }
  }
  function listen(){radio.listen();refresh()}
  function changeBand(){
    if(bird.hidden)return;
    stopSweep();
    if(state.pure&&state.pin!==null){returnHere();return}
    if(state.pure)state.pin=state.scene;
    else if(state.pin!==null){state.pin=null;state.live=true}
    else state.live=!state.live;
    listen();
  }
  bird.onclick=changeBand;
  function tune(value){
    stopSweep();
    state.pin=records.indexOf(Math.max(0,Math.min(8,Math.round(value))));listen();
  }
  function rise(){
    const L=layout();
    const b=stage.getBoundingClientRect(),d=mixer.getBoundingClientRect(),[x,y,s]=L.radio;
    const dx=b.left+x*b.width/L.W-d.left-d.width*.5;
    const dy=b.top+(y-64*s)*b.height/L.H-d.top-d.height*.55;
    const k=241*s*b.width/L.W/d.width;
    return [{transform:'translate('+dx+'px,'+dy+'px) scale('+k+') rotate(-2deg)'},{transform:'translate('+(dx*.29)+'px,'+((dy*.19)-12)+'px) scale('+(k+(1-k)*.74)+') rotate(1.2deg)',offset:.665},{transform:'none'}];
  }
  function fan(){
    const a=by('cards').getBoundingClientRect();
    for(const item of places.children){
      const b=item.getBoundingClientRect(),x=a.x+a.width/2-b.x-b.width/2,y=a.y+a.height/2-b.y-b.height/2;
      item.animate([{transform:'translate('+x+'px,'+y+'px) rotate(-7deg) scale('+Math.min(.9,a.width/b.width)+')',opacity:.24},{}],{duration:386,delay:(8-Number(item.dataset.place))*16,easing:'cubic-bezier(.25,.76,.3,1)',fill:'backwards'});
    }
  }
  function openDesk(kind,initial=false,underPen=false){
    if(opened||state.peek)return;
    contact.cancel();opened=kind;
    const near=kind==='radio',mail=kind==='mail';
    state.carrying=near;state.handsFull=true;
    if(near)radio.listen();
    returnTo=mail?by('pen'):near?tuning:stamp;
    returnTo.setAttribute('aria-expanded','true');
    veil.dataset.show=kind;veil.hidden=false;
    veil.setAttribute('aria-label',mail?'给明天的我':near?'调音，按 Esc 放回':'摊开的明信片');
    by('mail').hidden=!mail;
    mixer.hidden=!near;places.hidden=by('putAway').hidden=near||mail;
    stage.inert=true;
    if(!near){radio.touch('paper',.32);if(mail)liftLetter(underPen);else printCards(places,state.scene)}
    refresh();paint();
    (initial?veil:mail?(by('visit').hidden?by('seal'):by('visit')):near?by('play'):places.children[state.scene]).focus({preventScroll:true});
    if(!smallMotion.matches&&!initial){
      veil.animate([{opacity:0},{opacity:1}],{duration:169});
      if(near)transition=mixer.animate(rise(),{duration:378,easing:'cubic-bezier(.35,.04,.24,1)'});
      else if(mail)transition=liftPaper();else fan();
    }
  }
  function closeDesk(fast=false){
    if(!opened)return;
    if(opened==='mail')dropLetter();
    stopSweep();delete motion.press;redraw();
    if(transition)transition.cancel();
    const put=opened==='radio';opened='';
    returnTo.setAttribute('aria-expanded','false');
    const finish=()=>{
      if(opened)return;
      veil.hidden=mixer.hidden=places.hidden=by('mail').hidden=by('putAway').hidden=true;
      stage.inert=false;state.carrying=false;state.handsFull=false;transition=null;
      if(put)radio.listen();
      refresh();paint();
      if(!returnTo.hidden)returnTo.focus({preventScroll:true});
    };
    if(fast||smallMotion.matches){finish();return}
    transition=put?mixer.animate(rise(),{direction:'reverse',duration:270,easing:'ease-in-out'}):veil.animate([{opacity:1},{opacity:0}],{duration:149});
    transition.onfinish=finish;
  }
  tuning.onclick=()=>openDesk('radio');stamp.onclick=()=>openDesk('album');
  by('lower').onclick=by('putAway').onclick=()=>closeDesk();
  by('play').onclick=()=>radio.toggle();by('error').onclick=()=>radio.retry();
  by('pin').onclick=returnHere;
  by('power').oncontextmenu=stamp.oncontextmenu=tuning.oncontextmenu=e=>e.preventDefault();
  veil.onclick=e=>{if(e.target===veil||e.target===places)closeDesk()};
  function wire(id){
    const el=by(id),track=id==='frequency';
    let drag;
    const polar=(x,y,b)=>{
      const dx=x-(b.x+b.width/2),dy=y-(b.y+b.height/2);
      return {a:Math.atan2(dx,-dy),r:Math.hypot(dx,dy)/b.width};
    };
    const set=v=>{
      if(track){tune(v);return}
      state[id]=limit(v);listen();
    };
    el.oninput=()=>set(track?el.valueAsNumber:el.valueAsNumber/100);
    const point=e=>{
      const b=el.getBoundingClientRect();
      if(track){set((e.clientX-b.x-.031*b.width)*8/(.938*b.width));return}
      const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
      if(!drag.axis&&Math.max(Math.abs(dx),Math.abs(dy))<3)return;
      // Grab the spindle to slide. Catch the grooved rim to rotate it.
      if(!drag.axis)drag.axis=drag.r>=.22?'turn':Math.abs(dx)>Math.abs(dy)?'x':'y';
      if(drag.axis==='turn'){
        const {a,r}=polar(e.clientX,e.clientY,b);
        if(r<.10){drag.a=null;return}
        if(drag.a!==null){
          const d=a-drag.a,step=Math.atan2(Math.sin(d),Math.cos(d));
          if(Math.abs(step)<1.6)set(state[id]+step/4.54);
        }
        drag.a=a;return;
      }
      set(drag.value+(drag.axis==='x'?dx:-dy)/Math.max(108,b.width*1.6));
    };
    el.onpointerdown=e=>{
      if(!e.isPrimary||e.button!==0)return;
      e.preventDefault();el.setPointerCapture(e.pointerId);
      el.focus({preventScroll:true});
      drag={x:e.clientX,y:e.clientY,value:state[id],id:e.pointerId,...polar(e.clientX,e.clientY,el.getBoundingClientRect())};
      if(track)point(e);
    };
    el.onpointermove=e=>{if(drag?.id===e.pointerId)point(e)};
    el.onlostpointercapture=el.onpointercancel=()=>{drag=null};
    el.onpointerup=e=>{
      if(drag?.id!==e.pointerId)return;
      if(!track&&drag.axis)point(e);
      if(!track&&!drag.axis){
        const {a,r}=polar(e.clientX,e.clientY,el.getBoundingClientRect());
        if(r>.14&&Math.abs(a)<2.72)set(.5+a/4.54);
      }
      drag=null;
    };
    el.onclick=e=>e.preventDefault();
    el.onkeydown=e=>{
      if(track&&e.key==='Enter'){e.preventDefault();tune(el.valueAsNumber);return}
      if(track||e.altKey||e.ctrlKey)return;
      if(['ArrowUp','ArrowRight','ArrowLeft','ArrowDown'].includes(e.key)){
        e.preventDefault();set(el.valueAsNumber/100+(['ArrowLeft','ArrowDown'].includes(e.key)?-.05:.05));
      }
    };
  }
  for(const key of ['music','volume','sea','frequency'])wire(key);
  document.addEventListener('keydown',e=>{
    if(e.metaKey||e.ctrlKey||e.altKey||e.isComposing||e.defaultPrevented)return;
    const k=e.key;
    if(opened&&k==='Tab'){
      const list=Array.from(veil.querySelectorAll('button,input,a[href]')).filter(el=>el.getClientRects().length);
      const current=list.indexOf(document.activeElement);
      const next=(Math.max(e.shiftKey?0:-1,current)+list.length+(e.shiftKey?-1:1))%list.length;
      list[next].focus({preventScroll:true});e.preventDefault();return;
    }
    if(e.repeat){
      if(k==='Enter'&&(opened==='mail'||e.target===by('pen')))e.preventDefault();
      return;
    }
    if(k.toLowerCase()==='b'&&opened==='radio'){e.preventDefault();changeBand();return}
    if(k==='Escape'){
      if(opened)closeDesk();else if(state.peek)contact.put();else contact.cancel();return;
    }
    if(/^[1-9]$/.test(k)){
      if(opened==='album'||opened==='mail')closeDesk(true);
      turn(Number(k)-1);return;
    }
    if(['r','p','m'].includes(k.toLowerCase())){
      e.preventDefault();const kind={r:'radio',p:'album',m:'mail'}[k.toLowerCase()];
      if(kind===opened){closeDesk();return}
      if(opened)closeDesk(true);
      openDesk(kind,false,e.shiftKey);return;
    }
    if(opened==='album'&&k.startsWith('Arrow')){
      const cols=getComputedStyle(places).gridTemplateColumns.split(' ').length;
      const step={ArrowLeft:-1,ArrowRight:1,ArrowUp:-cols,ArrowDown:cols}[k];
      if(step){e.preventDefault();places.children[((+e.target.dataset.place||0)+step+9)%9].focus({preventScroll:true})}
      return;
    }
    if(k===' '&&!(e.target instanceof HTMLButtonElement)){e.preventDefault();radio.toggle()}
    if(!opened&&['ArrowLeft','ArrowRight'].includes(k)){
      e.preventDefault();turn((k==='ArrowLeft'?previous:next)(state.scene));
    }
  });
  const {placePen,beginPost,liftLetter,liftPaper,dropLetter}=postOffice({state,main,radio,refresh,turn,smallMotion,veil,expose,layout,openDesk,closeDesk,listen,isOpen:()=>opened==='mail'});
  function initialize(){
    for(const [i,n] of names.entries()){
      const item=document.createElement('button'),canvas=document.createElement('canvas');
      canvas.width=456;canvas.height=348;canvas.setAttribute('aria-hidden','true');
      item.type='button';item.dataset.place=String(i);item.setAttribute('aria-label',n);
      item.setAttribute('aria-keyshortcuts',String(i+1));item.setAttribute('aria-pressed',state.scene===i);
      item.append(canvas);places.append(item);
      item.onclick=()=>{closeDesk(true);turn(i)};
    }
    new ResizeObserver(updateDesk).observe(mixer);
    beginPost();
  }
  return {openDesk,initialize,updateDesk,locate};
}

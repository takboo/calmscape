import {clamp,abs,sin,cos} from './atelier.js';
import {slip} from './awning.js';
import {next,tuneBy,handle,stroke,clearPane,letGo} from './tide.js';
import {ticketSign} from './post.js';
import {replyPose} from './journey.js';
import {localProps,inlandHands} from './inland-hands.js';

const by=id=>document.getElementById(id);
const regions=[['sash','lamp'],['glass'],['curtain','chime'],...localProps];
const props=regions.flat().filter(p=>p!=='lamp');
const isCard=id=>id==='cards'||id==='reply';

export function hands(state,actions){
  const {layout,sound,refresh,remember,turn,visualTime}=actions;
  let held=null;
  function place(m){
    const L=layout(),{W,H,k,radio:[x,y,s],cards:[a,b,d]}=L;
    const stage=by('stage'),w=stage.clientWidth,h=stage.clientHeight;
    function zone(id,cx,cy,width,height){
      const el=by(id),dx=clamp(width*w/W,44,w),dy=clamp(height*h/H,44,h);
      const left=clamp(cx*w/W-dx/2,0,w-dx),top=clamp(cy*h/H-dy/2,0,h-dy);
      const box=[left,top,dx,dy].map(Math.round).join(',');
      if(el.dataset.box===box)return;
      el.dataset.box=box;
      Object.assign(el.style,{left:left+'px',top:top+'px',width:dx+'px',height:dy+'px'});
    }
    const objects=regions[m.scene];
    for(const id of [...props,'lamp'])by(id).hidden=m.peek||!objects.includes(id);
    for(const id of ['cards','power'])by(id).hidden=m.peek;
    by('put').hidden=!m.peek;
    by('ticket').hidden=m.scene!==2||m.peek||m.lift>.15;
    by('board').hidden=!m.peek;
    by('reply').hidden=m.peek||!m.photo;
    if(m.peek){zone('board',...ticketSign(L,m.t));return}
    if(m.photo){
      const [u,v,c,d]=replyPose(L);
      zone('reply',u,v,c*1.15,d*1.16);
    }
    zone('power',x,y-65*s,248*s,146*s);
    zone('cards',a,b-83*d,255*d,169*d);
    if(m.scene===0){
      const [u,v]=handle(L,m.gap),[lx,ly,z]=L.lamp;
      zone('sash',u,v,85*k,286*k);
      zone('lamp',lx-76*z,ly-152*z,304*z,349*z);
    }else if(m.scene===1){
      const [u,v,r]=L.rim;
      zone('glass',u,v,r*2,r*2);
    }else if(m.scene===2){
      const [u,v,l,z]=L.bell,p=m.swing;
      const bx=u-l*z*sin(p/3),dy=v+z*l*cos(p/3);
      zone('chime',bx-z*63*sin(p),dy+z*55*cos(p),z*(83+125*abs(sin(p))),z*203);
      const [right,top,width,length]=L.cloth;
      const ticket=slip(L,m.t,m.air,m.lay);
      if(ticket.visible<.73)by('ticket').hidden=true;
      else zone('ticket',ticket.x,ticket.y,ticket.w,ticket.w*.49);
      const sweep=m.air.cloth*(1-m.lay*.92);
      zone('curtain',right-width*(.54+.48*sweep-.27*m.lay),top+length*.519,
        width*(1.12+.66*sweep-.54*m.lay),length*1.03);
    }else land.place(m,zone);
  }

  const pos=e=>{
    const box=by('stage').getBoundingClientRect(),{W,H}=layout();
    return [(e.clientX-box.left)*W/box.width,(e.clientY-box.top)*H/box.height];
  };
  const land=inlandHands(state,actions);
  function gap(value){
    const old=state.gap;
    state.gap=clamp(value);
    if(state.gap===old)return;
    if(!state.gap||state.gap===1)sound.touch('shut',.8);
    else sound.touch('slide',.63);
    sound.listen();refresh();
  }
  function rub(x,y,begin=false){
    const [u,v,r]=layout().rim;
    const dx=(x-u)/r,dy=(y-v)/r;
    if(dx*dx+dy*dy>1.09){if(held)held.outside=true;return}
    stroke(state,visualTime(),dx,dy,begin||held?.outside);
    actions.playAlong?.('wipe',dx,dy);
    if(held)held.outside=false;
    sound.touch('wipe',.261);refresh();
  }
  function bell(angle=.67){
    letGo(state,visualTime(),angle);sound.touch('bell',.34+.5*abs(angle));actions.playAlong?.('chime',angle);refresh();
  }
  function tie(on){
    state.tied=on;sound.touch('cloth',.56);actions.playAlong?.('curtain');refresh();
  }
  function readCard(open,id='cards'){
    const reply=id==='reply';
    if((reply?state.recall:state.reading)===open)return;
    if(reply)state.recall=open;else state.reading=open;
    if(!open)state.reach=0;
    sound.touch('paper',open?.27:.18);refresh();
  }
  function press(e){
    if(held||!e.isPrimary||e.button!==0)return;
    const [x,y]=pos(e),el=e.currentTarget;
    held={el,pointer:e.pointerId,x,y,gap:state.gap,lay:state.lay,moved:false,
      level:state.music,station:state.pin??state.scene,ratio:by('stage').clientWidth/layout().W};
    el.setPointerCapture(e.pointerId);
    if(el.id==='power'&&actions.desk){
      held.timer=setTimeout(()=>{
        if(held&&!held.moved){release(true);actions.desk('radio')}
      },460);
    }
    if(isCard(el.id)){
      // Leave a short tap instantaneous. A lift or a lingering fingertip
      // brings just this sheet forward, without turning the page.
      held.timer=setTimeout(()=>{held.inspected=true;readCard(true,el.id)},315);
    }
    land.begin(held);
    if(el.id==='glass')rub(x,y,true);
    if(el.id==='chime'){
      const [u,,l,s]=layout().bell;
      state.grip=clamp((u-x)/((l/3+81)*s),-.97,.97);
      refresh();
    }
  }
  function drag(e){
    if(!held||e.pointerId!==held.pointer)return;
    const [x,y]=pos(e),L=layout(),dx=x-held.x,dy=y-held.y;
    const threshold=held.el.id==='power'||isCard(held.el.id)?36:5;
    if(!held.moved&&(dx*dx+dy*dy)*held.ratio**2<threshold)return;
    held.moved=true;
    if(held.el.id==='power')clearTimeout(held.timer);
    if(actions.desk&&held.el.id==='cards'&&!held.inspected&&abs(dx)>abs(dy)*1.4&&abs(dx)*held.ratio>28){
      release(true);actions.desk('album');return;
    }
    switch(held.el.id){
      case 'cards':case 'reply':
        if(dy*held.ratio<-6){held.inspected=true;readCard(true,held.el.id)}
        if(state.reading){state.reach=clamp((-dy/L.H-.026)/.29);refresh()}
        break;
      case 'power':{
        held.axis??=abs(dx)>abs(dy)?'tune':'level';
        if(held.axis==='level'){
          state.music=clamp(held.level-dy*held.ratio/116);
          by('music').value=Math.round(state.music*100);
        }else{
          if(state.solo)return;
          const steps=Math.round(dx*held.ratio/64);
          if(!steps&&!held.tuned)return;
          held.tuned=true;
          state.pin=tuneBy(held.station,steps);
        }
        sound.listen();refresh();break;
      }
      case 'sash':gap(held.gap+dx/(handle(L,1)[0]-handle(L,0)[0]));break;
      case 'chime':{
        const [u,,l,s]=L.bell;
        state.grip=clamp((u-x)/((l/3+81)*s),-1.02,1.02);
        refresh();break;
      }
      case 'glass':rub(x,y);break;
      case 'curtain':
        state.lay=clamp(held.lay+(dx-dy*.11)/(.67*L.cloth[2]));refresh();break;
      default:land.move(held,x,y,dx,dy);
    }
  }
  function release(cancel=false){
    if(!held)return;
    const p=held,{el,pointer,moved,lay,timer,inspected}=p;held=null;
    clearTimeout(timer);
    if(el.hasPointerCapture(pointer))el.releasePointerCapture(pointer);
    if(isCard(el.id)){
      if(state.reading||state.recall)readCard(false,el.id);
      else if(!inspected&&!moved&&!cancel)turn(el.id==='reply'?state.origin:next(state.scene));
    }else if(el.id==='power'){
      if(!moved&&!cancel)sound.toggle();
    }else if(el.id==='sash'){
      if(!moved&&!cancel)gap(state.gap<.49?.84:.058);
      remember();
    }else if(el.id==='chime'){
      if(cancel){state.grip=null;state.release=null;refresh()}
      else bell(moved?state.grip:.64);
    }else if(el.id==='curtain'){
      if(cancel){state.lay=lay;refresh()}
      else tie(moved?state.lay>.5:!state.tied);
    }else land.end(p,cancel);
  }
  for(const id of ['power',...props,'cards','reply']){
    const el=by(id);
    el.onpointerdown=press;el.onpointermove=drag;
    el.onpointerup=e=>{if(e.pointerId===held?.pointer)release()};
    el.onpointercancel=el.onlostpointercapture=e=>{if(e.pointerId===held?.pointer)release(true)};
    el.onclick=e=>{
      if(e.detail||e.pointerType)return;
      if(id==='cards')turn(next(state.scene));
      if(id==='reply')turn(state.origin);
      if(localProps.flat().includes(id))land.keypress(id);
      if(id==='power')sound.toggle();
      if(id==='sash'){gap(state.gap>.5?0:1);remember()}
      if(id==='glass'){clearPane(state,visualTime());sound.touch('wipe',.4);actions.playAlong?.('wipe',0,0);refresh()}
      if(id==='chime')bell();
      if(id==='curtain')tie(!state.tied);
    };
  }
  by('sash').onkeydown=e=>{
    const value={ArrowLeft:state.gap-.06,ArrowRight:state.gap+.06,ArrowUp:state.gap+.06,
      ArrowDown:state.gap-.06,Home:0,End:1}[e.key];
    if(value!==undefined){e.preventDefault();e.stopPropagation();gap(value);remember()}
  };
  function flip(open){
    state.peek=open;
    sound.touch('paper',.55);sound.listen();refresh();
  }
  by('ticket').onclick=()=>flip(true);
  by('put').onclick=()=>flip(false);
  by('board').onclick=()=>turn(3);
  by('power').onkeydown=e=>{
    if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key))return;
    e.preventDefault();e.stopPropagation();
    if(e.key==='ArrowUp'||e.key==='ArrowDown'){
      state.music=clamp(state.music+(e.key==='ArrowUp'?.05:-.05));
      by('music').value=Math.round(100*state.music);
    }else if(!state.solo)state.pin=tuneBy(state.pin??state.scene,e.key==='ArrowLeft'?-1:1);
    sound.listen();refresh();
  };
  for(const id of ['cards','reply']){
    by(id).oncontextmenu=e=>e.preventDefault();
    by(id).onkeydown=e=>{
      if(e.key==='ArrowUp'||e.key==='ArrowDown'){
        e.preventDefault();e.stopPropagation();
        if(!e.repeat&&state.reading&&e.key==='ArrowUp'){state.reach=1;refresh()}
        else readCard(e.key==='ArrowUp',id);
      }
    };
    by(id).onblur=()=>{if(held?.el!==by(id))readCard(false,id)};
  }
  function cancel(){
    release(true);readCard(false);readCard(false,'reply');
  }
  by('lamp').onclick=()=>{state.lamp=!state.lamp;sound.touch('lamp',.86);actions.playAlong?.('lamp');remember();refresh()};
  return {place,put:()=>flip(false),dragging:()=>held?.el.id,cancel};
}

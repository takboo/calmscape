import {names,songs,newVisit,camera} from '../letters/tide.js';
import {folio} from '../letters/folio.js';
import {surface} from '../letters/atelier.js';
import {weather} from '../letters/station/weather.js';
import {platform} from '../letters/station/view.js';
import {carry} from './instrument.js';
import {impressionOnPaper,cancelPostage,penOrLetter} from './paper.js';
import {listenForRoof} from './score.js';
import {here,title,tuning} from './dial.js';
import {advanceRoof,roofSeed,souvenir,validBeats} from './roof.js';
import {keepWater,readInk,validInk} from './brook.js';

const by=id=>document.getElementById(id);
export function postOffice({state,main,radio,refresh,turn,smallMotion,veil,expose,layout,openDesk,closeDesk,listen,isOpen}){
  // A single stamped sheet, under its own key. A sheet is flattened in the
  // browser before storage. Gestures, timestamps of visits and events stay here.
  const pen=by('pen'),paper=by('paper'),inkSheet=by('ink'),seal=by('seal'),visit=by('visit');
  const postKey='calmscape.duet.letter.1';
  let letter=null,heldPaper=null,waiting=null,inkTimer,restTimer,rubber=null,updating=false,flashId;
  let inset=null,draft=null;
  // A re-impression, not a recovered save. It uses a separate visit for the
  // paper so looking at those headlights cannot set today's timetable.
  function firstPost(){
    const L={...camera(1600,978),loosePen:true,receiver:carry};
    const s={...newVisit(null,3),scene:3,hills:0,live:false,music:.82,sea:.82,volume:.82,pin:null,playing:true};
    s.platform=weather(platform(L),undefined,roofSeed(s.seed));
    const t=s.service.stop+.37;
    advanceRoof(s.platform,t);
    const picture=folio(surface(L.W,L.H),L).depart(s,t);
    const first=printLetter(picture,s,'2027.01.01');
    first.beats=souvenir(3).beats;first.live=true;first.inset=true;
    return first;
  }
  function placePen(m,zone,sx,sy){
    const L=layout();
    const {W,H,seat,radio:[x,y,s],cards:[a,,b]}=L;
    const size=Math.min(1.13,(a-126*b-x-123*s)/325);
    const narrow=size<.52;
    const mid=(x+125*s+a-120*b)/2;
    const full=!!letter;
    pen.hidden=!!(m.peek||m.reading||m.recall||m.lift>.16||m.memory>.18||m.card>.19);
    if(pen.hidden)return;
    const dock=[m.scene,full,narrow,draft?.scene].join('/');
    if(dock!==pen.dataset.dock){
      pen.dataset.dock=dock;
      penOrLetter(pen.firstElementChild,m.scene,full,narrow,draft?.card);
      pen.setAttribute('aria-label',full?'读给明天的信，来自'+names[letter.scene]:'写给明天的自己');
      pen.setAttribute('aria-keyshortcuts',draft?'M Shift+M':'M');
      if(draft)pen.setAttribute('aria-description','按住铅笔，取出上一张没寄出的'+names[draft.scene]+'。松开后可以盖戳。');
      else pen.removeAttribute('aria-description');
    }
    const dx=full?92:61;
    if(narrow)zone(pen,W*.622*sx,H*.954*sy,Math.max(61,W*.248*sx),Math.min(H*.083*sy,110));
    else zone(pen,(mid+size*dx)*sx,(seat+(full?-29:2)*size)*sy,Math.max(60,(full?140:170)*size*sx),Math.max(44,(full?91:70)*size*sy));
  }
  function printLetter(image,s,date){
    const card=document.createElement('canvas');card.width=2000;card.height=1188;
    impressionOnPaper(card,image,s,date);
    const sheet={scene:s.scene,pin:s.pin,music:s.music,sea:s.sea,date,card,live:s.live};
    // Older stamps already describe all recorded selections and the
    // original three performances. Extend only an ambiguous impression.
    if(s.live&&s.pin==null&&(s.scene<3||s.scene>5))sheet.edition=9;
    if(s.pure&&s.pin!=null){sheet.pure=true;sheet.edition=9}
    if(s.scene===3&&s.heard&&here(s))sheet.beats=s.heard;
    if(s.scene===5&&s.written&&here(s))sheet.ink=s.written;
    return sheet;
  }
  function freshLetter(){
    listenForRoof(state,state.time());
    keepWater(state,state.time());
    const d=new Date(),date=[d.getFullYear(),d.getMonth()+1,d.getDate()].map(v=>String(v).padStart(2,'0')).join('.');
    return printLetter(expose(),state,date);
  }
  function message(str){
    const n=by('mailnote');clearTimeout(flashId);n.hidden=false;n.textContent=str;
    flashId=setTimeout(()=>{n.hidden=true;n.textContent=''},3400);
  }
  function showPost(){
    const a=heldPaper;
    const sealed=a===letter;
    paper.getContext('2d').drawImage(a.card,0,0);
    cancelPostage(inkSheet,a.scene,a.date);
    inkSheet.hidden=!sealed;
    visit.hidden=!sealed&&!a.inset;
    by('mail').dataset.sealed=String(sealed);
    seal.setAttribute('aria-label',sealed?'长按邮票一秒擦去这封信':main.dataset.mini?'盖戳，保留到关闭试听页':'盖戳，只在此浏览器保存一封信');
    seal.setAttribute('aria-description',sealed?'也可连续按两次回车，删除已存的信。':'信里有此刻的画面、地方、选曲、演奏方式和两只旋钮的位置。听完檐水会留下间隔，听完鱼的回信会留下敲出的三声。');
    const tune=tuning(a,state.pure);
    visit.setAttribute('aria-label',(sealed?'去':'不存信，去')+names[a.scene]+'，取回《'+(title({...tune,scene:a.scene})??songs[tune.pin??a.scene])+'》的调音');
    veil.setAttribute('aria-label',(sealed?'来信':'待盖戳的信')+'，'+names[a.scene]+'，'+a.date);
  }
  function liftLetter(underPen){
    heldPaper=letter??inset??(underPen?draft:null)??freshLetter();
    showPost();
  }
  function liftPaper(){
    const r=pen.getBoundingClientRect(),b=by('mail').getBoundingClientRect();
    const dx=(r.left+r.width/2)-(b.left+b.width/2),dy=(r.top+r.height/2)-(b.top+b.height/2);
    return by('mail').animate([{transform:'translate('+dx+'px,'+dy+'px) rotate(-9deg) scale(.16)',opacity:.33},{transform:'rotate(-1.55deg)'}],{duration:414,easing:'cubic-bezier(.23,.65,.24,1)'});
  }
  function dropLetter(){
    cancelErase();clearTimeout(restTimer);clearTimeout(inkTimer);
    if(waiting){clearTimeout(flashId);by('mailnote').hidden=true;by('mailnote').textContent=''}
    updating=false;waiting=null;
    // One loose sheet can wait under the pencil, even when the train has
    // gone. This never writes a draft or a photo to persistent storage.
    draft=letter?null:heldPaper;
    delete pen.dataset.dock;
    inset=null;
    heldPaper=null;
  }
  function exportSheet(a){
    const {scene,pin,music,sea,date,card,live,beats,ink,pure,edition}=a;
    return JSON.stringify({scene,pin,music,sea,date,live,beats,ink,pure,edition,image:card.toDataURL('image/webp',.91)});
  }
  function applyStamp(){
    if(!heldPaper||letter||updating||!isOpen())return;
    letter=heldPaper;draft=null;updating=true;
    state.postPhrase=readInk(letter);
    let permanent=false;
    if(!main.dataset.mini)try{
      const value=exportSheet(letter);
      if(value.length>3400000)throw Error('sheet too large');
      if(localStorage.getItem(postKey))throw Error('occupied');
      localStorage.setItem(postKey,value);letter.raw=value;permanent=true;
    }catch{message('这封信只能留到关上窗前。')}
    letter.permanent=permanent;
    showPost();radio.touch('paper',.36);
    if(!smallMotion.matches){
      inkSheet.animate([{opacity:.17,transform:'scale(1.15)'},{opacity:1,transform:'scale(.992)',offset:.45},{opacity:.94,transform:'none'}],{duration:305,easing:'ease-out'});
      by('mail').animate([{translate:'0 0'},{translate:'0 3px'},{translate:'0 0'}],{duration:188});
    }
    inkTimer=setTimeout(()=>{updating=false},450);
    restTimer=setTimeout(()=>{if(isOpen())closeDesk()},930);
  }
  function cancelErase(){
    if(!rubber)return;
    clearTimeout(rubber.timer);rubber.anim?.cancel();rubber=null;
  }
  function erase(){
    cancelErase();
    if(!heldPaper||heldPaper!==letter||!isOpen())return;
    if(letter.permanent){
      try{
        const v=localStorage.getItem(postKey);
        if(v&&v!==letter.raw){waiting=null;message('另一扇窗里有一封新信。请重新打开。');return}
        localStorage.removeItem(postKey);
      }catch{waiting=null;message('信还在，没能擦去。');return}
    }
    letter=heldPaper=null;state.postPhrase=null;inkSheet.hidden=true;visit.hidden=true;radio.touch('paper',.23);
    closeDesk();
  }
  seal.onpointerdown=e=>{
    if(!letter||updating||e.button||!e.isPrimary||rubber)return;
    seal.setPointerCapture(e.pointerId);
    const anim=smallMotion.matches?null:inkSheet.animate([{opacity:1},{opacity:.05}],{duration:1120,fill:'forwards'});
    rubber={anim,id:e.pointerId,timer:setTimeout(erase,1130),x:e.clientX,y:e.clientY};
  };
  seal.onpointermove=e=>{if(rubber?.id===e.pointerId&&Math.hypot(rubber.x-e.clientX,rubber.y-e.clientY)>22)cancelErase()};
  seal.onlostpointercapture=seal.onpointercancel=seal.onpointerup=cancelErase;
  seal.oncontextmenu=e=>e.preventDefault();
  window.addEventListener('blur',cancelErase);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)cancelErase()});
  seal.onclick=e=>{
    if(!letter){applyStamp();return}
    if(updating)return;
    if(e.detail===0){
      if(waiting&&performance.now()-waiting<3000){erase();return}
      waiting=performance.now();message('再按一次，可擦去这封信。');
    }
  };
  visit.onclick=()=>{
    if(!heldPaper||!isOpen()||(heldPaper!==letter&&!heldPaper.inset))return;
    const a=heldPaper,fromPost=a===letter&&(a.received||a.inset);
    closeDesk(true);
    const recall=()=>{
      Object.assign(state,tuning(a,state.pure));state.music=a.music;state.sea=a.sea;
      if(fromPost&&a.scene===3&&a.beats)state.letterBeats??=a.beats;
    };
    if(state.scene!==a.scene)turn(a.scene,recall);else{recall();listen()}
  };
  by('away').onclick=()=>closeDesk();
  let pencil=null,underPen=false;
  function resetPencil(){pencil=null;delete pen.dataset.hold}
  pen.onpointerdown=e=>{
    underPen=false;
    if(e.button||!e.isPrimary||!draft)return;
    pencil={id:e.pointerId,x:e.clientX,y:e.clientY,t:e.timeStamp};
    pen.dataset.hold='yes';
  };
  pen.onpointermove=e=>{
    if(e.pointerId===pencil?.id&&Math.hypot(e.clientX-pencil.x,e.clientY-pencil.y)>18)resetPencil();
  };
  pen.onpointerleave=pen.onpointercancel=resetPencil;
  pen.onpointerup=e=>{
    // Wait for the native click. Moving the paper over a lifted finger
    // during pointerup would send that same click to the backdrop.
    underPen=e.pointerId===pencil?.id&&e.timeStamp-pencil.t>=480;
    resetPencil();
  };
  window.addEventListener('blur',resetPencil);
  pen.oncontextmenu=e=>e.preventDefault();
  pen.onclick=e=>{
    openDesk('mail',false,e.shiftKey||(e.detail>0&&underPen));
    underPen=false;
  };
  by('mail').onclick=e=>{if(e.target===by('mail'))closeDesk()};
  function decodePost(raw){
    const a=JSON.parse(raw),station=n=>Number.isInteger(n)&&n>=0&&n<9;
    if(typeof a.live!=='boolean'||(a.beats!==undefined&&!validBeats(a.beats))||!station(a.scene)||!(a.pin===null||station(a.pin))||
      (a.ink!==undefined&&(a.scene!==5||!validInk(a.ink)))||
      ![a.music,a.sea].every(v=>Number.isFinite(v)&&v>=0&&v<=1)||
      typeof a.date!=='string'||!/^\d{4}\.\d\d\.\d\d$/.test(a.date)||
      typeof a.image!=='string'||!/^data:image\/(?:webp|png|jpeg);base64,[a-zA-Z0-9+/]+=*$/.test(a.image))throw Error('invalid letter');
    return a;
  }
  async function beginPost(){
    let raw;
    if(!main.dataset.mini)try{raw=localStorage.getItem(postKey)}catch{}
    if(!raw){
      if(main.dataset.keepsake){
        inset=firstPost();
        openDesk('mail',true);
      }
      return;
    }
    try{
      if(raw.length>3400000)throw Error('large letter');
      const a=decodePost(raw),card=new Image();
      card.src=a.image;await card.decode();
      if(card.width!==2000||card.height!==1188)throw Error('bad paper size');
      if(!letter){
        letter={scene:a.scene,pin:a.pin,music:a.music,sea:a.sea,live:a.live,beats:a.beats,ink:a.ink,date:a.date,card,raw,permanent:true,received:true,
          pure:a.pure===true,edition:a.edition};
        state.postPhrase=readInk(letter);
        if(isOpen()){heldPaper=letter;showPost()}
        refresh();
      }
    }catch{message('这封信没有展开，原件仍留在本机。')}
  }
  return {placePen,beginPost,liftLetter,liftPaper,dropLetter};
}

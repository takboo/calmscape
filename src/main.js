import {scene,sceneIds,layerParams,musicMode,modes,instruments,controls,merge,level} from './state.js';
import {timerChime} from './ui/chime.js';
import {translate} from './i18n.js';
import {createEngine} from './audio/engine.js';
import {library} from './audio/ambience/custom.js';
import {atmosphere,inkFor,inkRgbFor,baseFor} from './ui/atmosphere.js';
import {icon,escapeHtml as esc} from './ui/components.js';

const $=id=>document.getElementById(id),storage='calmscape.v1';
let stored={};try{stored=JSON.parse(localStorage.getItem(storage))??{};}catch{}
let state=merge(scene(stored.mix?.id),stored.mix),lang=stored.lang==='en'?'en':'zh';
let saved=readScenes(stored.saved??[]),lastMode=modes.includes(stored.lastMode)&&stored.lastMode!=='off'?stored.lastMode:'ambient-focus';
let chord='',playing=false,wantPlay=false,transition=0;
let ctx,engine,initializing,pauseTimeout,toastTimeout,dialogKind='',dialogTarget,libraryQueue=Promise.resolve();
let focusEnd=0,focusPhase='focus',sleepEnd=0,sleepFading=false;
let workMin=validMinutes(stored.workMin,25),restMin=validMinutes(stored.restMin,5),sleepMin=validMinutes(stored.sleepMin,30);
let popKey='',popTimer,closeTimer,pressTimer,suppressClick=false,idleTimer;
let lastTheme='',lastTitle='',lastCaption='';
const chime=timerChime();
const loaded=new Set(),failed=new Set(),loading=new Map();
const t=k=>translate(lang,k);
const pct=v=>Math.round(v*100)+'%';
const fileId=()=>crypto.randomUUID();
const enabledCustom=()=>state.custom.filter(x=>x.on||x.id===state.music.customId);
const sceneTitle=()=>saved.find(s=>s.key===state.id)?.name??t(state.id);
const baseScene=()=>saved.find(x=>x.key===state.id)?.mix.id??state.id;
const musicOn=()=>state.music.mode!=='off'||!!state.music.customId;

function validMinutes(v,fallback){return Number.isFinite(Number(v))&&v>=1&&v<=1440?Math.round(v):fallback;}
function readScenes(v){
  if(!Array.isArray(v))return [];
  return v.filter(x=>typeof x?.key==='string'&&typeof x.name==='string'&&x.mix&&typeof x.mix==='object')
    .map(x=>({key:x.key,name:x.name,mix:merge(scene(x.mix.id),x.mix)}));
}
function persist(){
  try{localStorage.setItem(storage,JSON.stringify({mix:state,lang,saved,workMin,restMin,sleepMin,lastMode}));}
  catch{notice(t('storageError'));}
}
function notice(msg){
  const el=$('toast');el.textContent=msg;el.classList.toggle('show',!!msg);
  clearTimeout(toastTimeout);toastTimeout=setTimeout(()=>el.classList.remove('show'),3800);
}
function timeLeft(ms){const n=Math.max(0,Math.ceil(ms/1000));return String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');}
function labelled(el,label,html){el.setAttribute('aria-label',label);el.title=label;el.innerHTML=html;}

/* ---------------- small view helpers ---------------- */
const range=(key,value,label,{min=0,max=1,step=.01}={})=>
  `<input type="range" data-key="${esc(key)}" min="${min}" max="${max}" step="${step}" value="${value}" aria-label="${esc(label)}" style="--p:${100*(value-min)/(max-min)}%">`;
const row=(label,control)=>`<div class="row${control.startsWith('<div class="seg')?' stack':''}"><span>${esc(label)}</span>${control}</div>`;
const seg=(key,value,options)=>`<div class="seg">${options.map(([v,text])=>
  `<button type="button" data-set="${esc(key)}" data-value="${esc(v)}" aria-pressed="${v===value}">${esc(text)}</button>`).join('')}</div>`;
const link=(act,label,cls='')=>`<button type="button" class="link ${cls}" data-act="${esc(act)}">${esc(label)}</button>`;
function paramRows(path,s,params){
  return Object.keys(params).map(key=>controls[key]
    ? row(t(key),seg(path+'.'+key,s[key],controls[key].map(v=>[v,t(v)])))
    : row(t(key),range(path+'.'+key,s[key],t(key)))).join('');
}
function volumePath(key){
  if(key==='music')return 'music.volume';
  const [kind,id]=key.split(':');
  if(kind==='layer')return 'layers.'+id+'.volume';
  return state.music.customId===id?'music.volume':'custom.'+id+'.volume';
}
function read(path){
  const keys=path.split('.');let obj=state;
  if(keys[0]==='custom'){keys.shift();const id=keys.shift();obj=state.custom.find(x=>x.id===id);}
  for(const k of keys)obj=obj?.[k];
  return obj;
}

/* ---------------- top + stage ---------------- */
function renderTop(){
  document.documentElement.lang=lang==='en'?'en':'zh-CN';
  const now=Date.now(),focus=$('focus-btn'),sleep=$('sleep-btn');
  focus.textContent=focusEnd?t(focusPhase)+'  '+timeLeft(focusEnd-now):t('pomodoro');
  focus.classList.toggle('live',!!focusEnd);focus.setAttribute('aria-label',t('pomodoro'));
  sleep.textContent=sleepFading?t('fading'):sleepEnd?t('sleepShort')+'  '+timeLeft(sleepEnd-now):t('sleepShort');
  sleep.classList.toggle('live',!!(sleepEnd||sleepFading));sleep.setAttribute('aria-label',t('sleep'));
  labelled($('lang-btn'),t('language'),lang==='zh'?'EN':'中文');
  $('timer-preview')?.replaceChildren(document.createTextNode(dialogKind==='clock'
    ?timeLeft(focusEnd?focusEnd-now:workMin*60000)
    :sleepFading?t('fading'):timeLeft(sleepEnd?sleepEnd-now:sleepMin*60000)));
}
function caption(){
  const custom=state.custom.find(x=>x.id===state.music.customId);
  if(playing&&!custom&&state.music.mode!=='off'&&chord)return chord;
  const parts=[...Object.keys(layerParams).filter(k=>state.layers[k].on).map(t),
    ...state.custom.filter(x=>x.on&&x.id!==state.music.customId).map(x=>x.name)];
  if(custom)parts.unshift(custom.name);else if(state.music.mode!=='off')parts.unshift(t(state.music.mode));
  return parts.join('  ·  ')||t('silence');
}
function applyTheme(){
  const b=baseScene();
  if(b===lastTheme)return;
  lastTheme=b;
  const root=document.documentElement.style;
  root.setProperty('--ink',inkFor(b));
  root.setProperty('--ink-rgb',inkRgbFor(b));
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content',baseFor(b));
}
function setText(el,text,prev){
  if(text===prev)return prev;
  el.textContent=text;
  if(prev){el.classList.remove('reveal');void el.offsetWidth;el.classList.add('reveal');}
  return text;
}
function renderDots(){
  const wrap=$('scene-dots'),cur=baseScene();
  wrap.setAttribute('aria-label',t('scenes'));
  if(!wrap.childElementCount){
    wrap.innerHTML=sceneIds.map(id=>`<button type="button" class="scene-dot" data-scene="${id}"></button>`).join('');
  }
  for(const btn of wrap.children){
    const on=btn.dataset.scene===cur,label=t(btn.dataset.scene);
    btn.setAttribute('aria-current',String(on));
    btn.setAttribute('aria-label',label);
    btn.title=label;
  }
}
function renderStage(){
  applyTheme();
  lastTitle=setText($('scene-name'),sceneTitle(),lastTitle);
  lastCaption=setText($('caption'),caption(),lastCaption);
  renderDots();
  labelled($('play'),t(wantPlay?'pause':'play'),icon(wantPlay?'pause':'play'));
  labelled($('prev-scene'),t('prev'),icon('left'));labelled($('next-scene'),t('next'),icon('right'));
  document.body.classList.toggle('playing',playing);
}

/* ---------------- dock ---------------- */
function renderDock(){
  const m=state.music;
  const chip=(key,label,inner,on)=>{
    const lv=read(volumePath(key))??.5;
    return `<button type="button" class="chip${on?' on':''}" data-chip="${esc(key)}" data-lv="${esc(volumePath(key))}" aria-pressed="${on}" aria-label="${esc(label)}" style="--lv:${lv}">${inner}</button>`;
  };
  let html=chip('music',t('music'),icon('music'),musicOn())+'<span class="sep"></span>';
  html+=Object.keys(layerParams).map(id=>chip('layer:'+id,t(id),icon(id),state.layers[id].on)).join('');
  const files=state.custom.filter(s=>s.id!==m.customId);
  if(files.length)html+='<span class="sep"></span>'+files.map(s=>
    chip('custom:'+s.id,s.name,`<span class="glyph">${esc([...s.name.trim()][0]??'♪')}</span>`,s.on)).join('');
  html+=`<button type="button" class="chip add" data-act="add-file" aria-label="${esc(t('addSound'))}" title="${esc(t('addSound'))}">${icon('plus')}</button>`;
  html+=`<span class="sep"></span><button type="button" class="chip" data-act="tune" aria-label="${esc(t('tune'))}" title="${esc(t('tune'))}">${icon('mixer')}</button>`;
  html+=`<div class="master"><button type="button" data-act="mute" aria-label="${esc(t(state.muted?'unmute':'mute'))}">${icon(state.muted?'mute':'volume')}</button>${range('master',state.master,t('master'),{step:.001})}</div>`;
  $('dock').innerHTML=html;$('dock').setAttribute('aria-label',t('sounds'));
}

/* ---------------- popover ---------------- */
function popHTML(key){
  const m=state.music;
  if(key==='music'){
    const sources=[...modes.filter(x=>x!=='off').map(x=>[x,t(x)])];
    const current=m.customId?'':m.mode;
    return `<h3>${esc(t('music'))}<small data-out="music.volume">${pct(m.volume)}</small></h3>`+
      `<div class="choices">${[...sources.map(([v,l])=>['music.mode',v,l,v===current]),...state.custom.map(s=>['music.customId',s.id,s.name,s.id===m.customId])]
        .map(([k,v,l,on])=>`<button type="button" class="choice" data-set="${k}" data-value="${esc(v)}" aria-pressed="${on}">${esc(l)}</button>`).join('')}</div>`+
      row(t('volume'),range('music.volume',m.volume,t('volume')))+
      `<div class="links">${link('music-off',t(musicOn()?'turnOff':'turnOn'))}${link('tune',t('moreTuning'))}</div>`;
  }
  const [kind,id]=key.split(':');
  if(kind==='layer'){
    const s=state.layers[id];
    return `<h3>${esc(t(id))}<small data-out="layers.${id}.volume">${pct(s.volume)}</small></h3>`+
      row(t('volume'),range('layers.'+id+'.volume',s.volume,t('volume')))+paramRows('layers.'+id,s,layerParams[id]);
  }
  const s=state.custom.find(x=>x.id===id);if(!s)return '';
  return `<h3>${esc(s.name)}<small data-out="custom.${id}.volume">${pct(s.volume)}</small></h3>`+
    row(t('volume'),range('custom.'+id+'.volume',s.volume,t('volume')))+
    row(t('distance'),range('custom.'+id+'.distance',s.distance,t('distance')))+
    `<div class="links">${link('route/'+id,t('useMusic'))}${link('rename/'+id,t('rename'))}${link('delete/'+id,t('remove'),'danger')}</div>`;
}
function placePop(){
  const anchor=$('dock').querySelector(`[data-chip="${CSS.escape(popKey)}"]`),pop=$('pop');
  if(!anchor){closePop(true);return;}
  const r=anchor.getBoundingClientRect(),w=pop.offsetWidth;
  pop.style.left=Math.max(12,Math.min(innerWidth-w-12,r.left+r.width/2-w/2))+'px';
  pop.style.bottom=(innerHeight-r.top+14)+'px';
}
function openPop(key){
  clearTimeout(closeTimer);popKey=key;
  const pop=$('pop');pop.innerHTML=popHTML(key);pop.setAttribute('aria-label',key);pop.hidden=false;placePop();
  requestAnimationFrame(()=>pop.classList.add('show'));
}
function closePop(now=false){
  popKey='';const pop=$('pop');pop.classList.remove('show');
  if(now)pop.hidden=true;else setTimeout(()=>{if(!popKey)pop.hidden=true;},230);
}
function refreshPop(){if(popKey){$('pop').innerHTML=popHTML(popKey);placePop();}}

/* ---------------- drawer ---------------- */
function drawerHTML(){
  const m=state.music,gen=!m.customId;
  const sceneItem=(key,name,removable)=>`<button type="button" class="scene-item" data-scene="${esc(key)}" aria-current="${key===state.id}">
    <span>${esc(name)}</span>${removable?`<span class="x" data-act="del-scene/${esc(key)}" role="button" aria-label="${esc(t('remove'))}">${esc(t('remove'))}</span>`:''}</button>`;
  const scenes=`<section class="group"><h4>${esc(t('scenes'))}</h4><div class="scene-list">`+
    sceneIds.map(id=>sceneItem(id,t(id))).join('')+saved.map(s=>sceneItem(s.key,s.name,true)).join('')+
    `</div><div class="links">${link('save-scene',t('saveScene'))}${link('import-scenes',t('importJSON'))}${link('export-scenes',t('exportJSON'))}</div></section>`;
  const music=`<section class="group"><h4>${esc(t('music'))}</h4>`+
    `<div class="choices">${modes.map(x=>`<button type="button" class="choice" data-set="music.mode" data-value="${x}" aria-pressed="${gen&&x===m.mode}">${esc(t(x))}</button>`).join('')}</div>`+
    (state.custom.length?row(t('musicSource'),seg('music.customId',m.customId,[['',t('generated')],...state.custom.map(s=>[s.id,s.name])])):'')+
    row(t('volume'),range('music.volume',m.volume,t('volume')))+
    (gen?row(t('bpm'),range('music.bpm',m.bpm,t('bpm'),{min:50,max:90,step:1}))+row(t('swing'),range('music.swing',m.swing,t('swing'),{min:.5,max:.62,step:.01})):
      row(t('customTape'),seg('music.customTape',m.customTape,[[true,t('on')],[false,t('off')]])))+
    ((gen||m.customTape)?row(t('warmth'),range('music.warmth',m.warmth,t('warmth')))+row(t('tape'),range('music.tape',m.tape,t('tape'))):'')+
    (gen?row(t('reverb'),range('music.reverb',m.reverb,t('reverb')))+
      row(t('drumStrength'),seg('music.drumStrength',m.drumStrength,['off','light','standard'].map(x=>[x,t(x)])))+
      row(t('instruments'),`<div class="seg">${instruments.map(id=>`<button type="button" data-voice="${id}" aria-pressed="${m.voices[id].on}">${esc(t(id))}</button>`).join('')}</div>`):'')+
    `</section>`;
  const active=Object.keys(layerParams).filter(id=>state.layers[id].on);
  const layers=`<section class="group"><h4>${esc(t('layers'))}</h4>`+(active.length?active.map(id=>
    `<div class="row"><span style="color:var(--dim)">${esc(t(id))}</span>${range('layers.'+id+'.volume',state.layers[id].volume,t(id))}</div>`+
    paramRows('layers.'+id,state.layers[id],layerParams[id])).join(''):`<p class="hint">${esc(t('noLayers'))}</p>`)+`</section>`;
  const mine=`<section class="group"><h4>${esc(t('importTitle'))}</h4>`+state.custom.map(s=>
    `<div class="row"><span style="color:var(--dim);overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(s.name)}</span>${range(m.customId===s.id?'music.volume':'custom.'+s.id+'.volume',m.customId===s.id?m.volume:s.volume,s.name)}</div>`+
    `<div class="links" style="border:0;margin:0 0 8px;padding:0">${link('toggle-file/'+s.id,t(s.on?'turnOff':'turnOn'))}${link('route/'+s.id,t(m.customId===s.id?'asLayer':'useMusic'))}${link('rename/'+s.id,t('rename'))}${link('delete/'+s.id,t('remove'),'danger')}</div>`).join('')+
    `<button type="button" class="drop-zone" data-act="add-file">${esc(t('dropHint'))}</button></section>`;
  const keys=`<section class="group"><p class="hint">${esc(t('shortcuts'))}</p></section>`;
  return scenes+music+layers+mine+keys;
}
function renderDrawer(){
  if($('drawer').hidden)return;
  const body=$('drawer-body'),top=body.scrollTop;
  body.innerHTML=drawerHTML();body.scrollTop=top;
}
function drawer(show){
  const d=$('drawer');
  if(show){$('drawer-title').textContent=t('tune').toUpperCase();labelled($('drawer-close'),t('close'),icon('close'));
    d.hidden=false;renderDrawer();closePop(true);requestAnimationFrame(()=>d.classList.add('show'));d.focus({preventScroll:true});}
  else{d.classList.remove('show');setTimeout(()=>{if(!d.classList.contains('show'))d.hidden=true;},320);}
}

/* ---------------- state flow ---------------- */
const refreshArt=atmosphere($('sky'),()=>({id:baseScene(),layers:state.layers,playing}),{
  fxCanvas:$('fx'),getAnalyser:()=>engine?.analyser,energyTarget:$('play-wrap')
});
function render(){renderTop();renderStage();renderDock();refreshPop();renderDrawer();refreshArt();}
function sync(redraw=true){
  persist();engine?.apply(state);
  if(playing)void ensureFiles();
  if(redraw)render();else{renderStage();refreshArt();}
  media();
}
function setValue(path,value,redraw){
  if(path==='music.mode'){
    if(value!=='off')lastMode=value;
    state.music={...musicMode(value),volume:state.music.volume,warmth:state.music.warmth,tape:state.music.tape,reverb:state.music.reverb};
  } else {
    const keys=path.split('.');let obj=state;
    if(keys[0]==='custom'){keys.shift();const id=keys.shift();obj=state.custom.find(x=>x.id===id);}
    while(keys.length>1)obj=obj[keys.shift()];
    obj[keys[0]]=value;
  }
  if(path==='music.customId'&&value){const f=state.custom.find(x=>x.id===value);if(f)f.on=true;}
  sync(redraw);
}
function activate(id){
  const preset=saved.find(x=>x.key===id);
  const next=preset?structuredClone(preset.mix):scene(id);
  for(const old of state.custom)if(!next.custom.some(x=>x.id===old.id))next.custom.push({...old,on:false});
  next.id=id;next.master=state.master;next.muted=state.muted;
  state=next;chord='';sync();
}
function media(){
  if(!('mediaSession' in navigator))return;
  navigator.mediaSession.metadata=new MediaMetadata({title:sceneTitle(),artist:'Calmscape'});
  navigator.mediaSession.playbackState=playing?'playing':'paused';
}
async function ensureFiles(){
  if(!engine)return;
  await Promise.all(enabledCustom().map(async s=>{
    if(loaded.has(s.id)||failed.has(s.id))return;
    if(!loading.has(s.id)){
      loading.set(s.id,(async()=>{
        try{
          const blob=await library('get',s.id);if(!blob)throw Error(t('missing'));
          const audio=await ctx.decodeAudioData(await blob.arrayBuffer());
          if(state.custom.some(x=>x.id===s.id)){engine.addFile(s.id,audio);loaded.add(s.id);}
        }catch(e){failed.add(s.id);notice(s.name+' · '+t('decodeError'));}
      })());
    }
    await loading.get(s.id);loading.delete(s.id);
  }));
}
async function play(){
  if(wantPlay)return;
  const token=++transition;clearTimeout(pauseTimeout);sleepFading=false;wantPlay=true;renderStage();
  try{
    ctx??=new AudioContext({latencyHint:'playback'});
    const resumed=ctx.resume();
    initializing??=createEngine(ctx,{seed:crypto.getRandomValues(new Uint32Array(1))[0],onChord:label=>{
      chord=label;if(playing)lastCaption=setText($('caption'),caption(),lastCaption);
    }});
    engine=await initializing;await resumed;engine.apply(state);await ensureFiles();
    if(token!==transition)return;
    engine.start();engine.hidden(document.hidden);playing=true;renderStage();renderTop();media();wake();
  }catch(e){
    if(token===transition){wantPlay=false;playing=false;renderStage();notice(t('resumeError'));}
    if(!engine)initializing=undefined;
  }
}
function pause(seconds=1.5){
  if(!wantPlay&&!playing)return;
  const token=++transition;wantPlay=false;clearTimeout(pauseTimeout);
  engine?.fade(false,seconds);renderStage();
  pauseTimeout=setTimeout(async()=>{
    if(token!==transition)return;
    engine?.stop();await ctx?.suspend();
    if(token!==transition)return;
    sleepFading=false;playing=false;renderStage();renderTop();media();wake();
  },seconds*1000);
}
const switchPlay=()=>wantPlay?pause():void play();

/* ---------------- dialogs ---------------- */
function openDialog(kind,target){
  dialogKind=kind;dialogTarget=target;closePop(true);
  const timer=kind==='clock'||kind==='sleep';
  $('dialog-title').textContent=t(({clock:'pomodoro',sleep:'sleep',rename:'rename',delete:'deleteFile',save:'saveScene'})[kind]);
  const field=(key,v)=>`<label class="field">${esc(t(key))}<input id="${key}" required type="number" min="1" max="1440" step="1" value="${v}"></label>`;
  const active=kind==='clock'?focusEnd:sleepEnd||sleepFading;
  const buttons=(primary,secondary)=>`<div class="actions">${secondary}<button class="btn primary">${esc(primary)}</button></div>`;
  $('dialog-body').innerHTML=timer
    ?`<p class="big-time" id="timer-preview"></p>`+(kind==='clock'?field('workMin',workMin)+field('restMin',restMin):field('sleepMin',sleepMin))+
      buttons(t('start'),active?`<button type="button" class="btn" data-act="stop-timer">${esc(t('stop'))}</button>`:`<button type="button" class="btn" data-act="cancel">${esc(t('cancel'))}</button>`)
    :(kind==='delete'?`<p class="hint" style="font-size:13px">${esc(state.custom.find(x=>x.id===target)?.name)}</p>`
      :`<label class="field full"><input required maxlength="100" id="new-name" aria-label="${esc(t(kind==='save'?'sceneName':'customName'))}" value="${esc(kind==='save'?sceneTitle():state.custom.find(x=>x.id===target)?.name)}"></label>`)+
      buttons(t(kind==='delete'?'remove':'save'),`<button type="button" class="btn" data-act="cancel">${esc(t('cancel'))}</button>`);
  renderTop();$('dialog').showModal();$('new-name')?.select();
}
function closeDialog(){$('dialog').close();dialogKind='';}
function stopTimer(){
  if(dialogKind==='clock')focusEnd=0;
  else{sleepEnd=0;if(sleepFading){sleepFading=false;void play();}}
  renderTop();closeDialog();
}
$('dialog-form').onsubmit=async e=>{
  e.preventDefault();
  if(dialogKind==='clock'){void chime.prime().catch(()=>{});workMin=validMinutes($('workMin').value,25);restMin=validMinutes($('restMin').value,5);focusPhase='focus';focusEnd=Date.now()+workMin*60000;}
  else if(dialogKind==='sleep'){sleepMin=validMinutes($('sleepMin').value,30);sleepEnd=Date.now()+sleepMin*60000;if(sleepFading)void play();sleepFading=false;}
  else if(dialogKind==='delete'){
    const id=dialogTarget;
    try{await library('delete',id);}catch(err){notice(err.message);return;}
    const forget=mix=>{mix.custom=mix.custom.filter(x=>x.id!==id);if(mix.music.customId===id)mix.music.customId='';};
    forget(state);saved.forEach(s=>forget(s.mix));engine?.removeFile(id);loaded.delete(id);failed.delete(id);
  } else {
    const name=$('new-name').value.trim();if(!name){$('new-name').focus();return;}
    if(dialogKind==='save'){
      const key='user-'+fileId();
      saved.push({key,name,mix:{...structuredClone(state),id:baseScene()}});state.id=key;notice(t('saved'));
    } else state.custom.find(x=>x.id===dialogTarget).name=name;
  }
  closeDialog();sync();
};

/* ---------------- files + scenes ---------------- */
async function importFiles(files){
  const errors=[];let count=0;
  for(const file of files){
    const id=fileId();
    try{
      await library('put',id,file);
      state.custom.push({id,name:file.name.replace(/\.[^.]+$/,'')||file.name,on:true,volume:.5,distance:0});count++;
    }catch(e){errors.push(file.name);}
  }
  sync();notice(errors.length?t('decodeError')+' · '+errors.join(', '):t('imported')+' · '+count);
}
function enqueue(files){const batch=Array.from(files).filter(f=>f.type.startsWith('audio/')||/\.(mp3|wav|ogg|m4a|flac|aac)$/i.test(f.name));
  if(batch.length)libraryQueue=libraryQueue.then(()=>importFiles(batch)).catch(e=>notice(e.message));}
function exportScenes(){
  const items=saved.length?saved:[{key:'user-'+fileId(),name:sceneTitle(),mix:structuredClone(state)}];
  const url=URL.createObjectURL(new Blob([JSON.stringify({version:1,scenes:items},null,2)],{type:'application/json'}));
  const a=document.createElement('a');a.href=url;a.download='calmscape-scenes.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),5000);
}
async function importScenes(file){
  if(!file)return;
  try{
    const raw=JSON.parse(await file.text());if(raw.version!==1)throw Error();
    const items=readScenes(raw.scenes);if(!items.length||items.length!==raw.scenes.length)throw Error();
    for(const item of items){item.key='user-'+fileId();saved.push(item);}
    sync();notice(t('imported')+' · '+items.length);
  }catch{notice(t('invalid'));}
}

/* ---------------- interaction ---------------- */
function toggleChip(key){
  if(key==='music'){
    if(musicOn()){state.music.customId='';setValue('music.mode','off',true);}
    else setValue('music.mode',lastMode,true);
    return;
  }
  const [kind,id]=key.split(':');
  if(kind==='layer')setValue('layers.'+id+'.on',!state.layers[id].on,true);
  else{const s=state.custom.find(x=>x.id===id);if(s){s.on=!s.on;sync();}}
}
function action(act){
  const [name,id]=act.split('/');
  if(name==='add-file')$('audio-files').click();
  else if(name==='tune')drawer($('drawer').hidden);
  else if(name==='mute'){state.muted=!state.muted;sync();}
  else if(name==='music-off')toggleChip('music');
  else if(name==='save-scene')openDialog('save');
  else if(name==='del-scene'){const old=saved.find(x=>x.key===id);saved=saved.filter(x=>x.key!==id);if(state.id===id)state.id=old.mix.id;sync();}
  else if(name==='rename'||name==='delete')openDialog(name,id);
  else if(name==='route'){state.music.customId=state.music.customId===id?'':id;if(state.music.customId){state.custom.find(s=>s.id===id).on=true;closePop(true);}sync();}
  else if(name==='toggle-file'){const s=state.custom.find(x=>x.id===id);if(s){s.on=!s.on;sync();}}
  else if(name==='export-scenes')exportScenes();
  else if(name==='import-scenes')$('scene-file').click();
  else if(name==='stop-timer')stopTimer();
  else if(name==='cancel')closeDialog();
}
document.addEventListener('click',e=>{
  const act=e.target.closest('[data-act]');
  if(act){e.preventDefault();action(act.dataset.act);return;}
  const el=e.target.closest('button');if(!el)return;
  if(el.dataset.chip){if(suppressClick){suppressClick=false;return;}toggleChip(el.dataset.chip);return;}
  if(el.dataset.scene){activate(el.dataset.scene);return;}
  if(el.dataset.voice){const v=state.music.voices[el.dataset.voice];v.on=!v.on;sync();return;}
  if(el.dataset.set){
    const raw=el.dataset.value,key=el.dataset.set;
    const value=raw==='true'?true:raw==='false'?false:raw;
    if(key==='music.customId'&&value===state.music.customId&&value)setValue(key,'',true);
    else if(key==='music.mode'&&state.music.customId){state.music.customId='';setValue(key,value,true);}
    else setValue(key,value,true);
  }
});
document.addEventListener('input',e=>{
  const el=e.target;if(el.type!=='range'||!el.dataset.key)return;
  const val=Number(el.value),key=el.dataset.key;
  el.style.setProperty('--p',100*(val-el.min)/(el.max-el.min)+'%');
  setValue(key,val,false);
  document.querySelectorAll(`[data-out="${CSS.escape(key)}"]`).forEach(o=>o.textContent=pct(val));
  document.querySelectorAll(`[data-lv="${CSS.escape(key)}"]`).forEach(c=>c.style.setProperty('--lv',val));
  document.querySelectorAll(`input[data-key="${CSS.escape(key)}"]`).forEach(o=>{if(o!==el){o.value=val;o.style.setProperty('--p',el.style.getPropertyValue('--p'));}});
});
// Hover opens a chip's popover; touch uses a long press. Wheel nudges volume.
const dock=$('dock'),pop=$('pop');
dock.addEventListener('pointerover',e=>{
  const c=e.target.closest('[data-chip]');if(!c||e.pointerType==='touch')return;
  clearTimeout(closeTimer);clearTimeout(popTimer);
  if(popKey===c.dataset.chip)return;
  popTimer=setTimeout(()=>openPop(c.dataset.chip),popKey?60:280);
});
dock.addEventListener('pointerout',e=>{
  if(e.pointerType==='touch')return;
  const c=e.target.closest('[data-chip]');if(!c||c.contains(e.relatedTarget))return;
  clearTimeout(popTimer);closeTimer=setTimeout(()=>closePop(),340);
});
dock.addEventListener('pointerdown',e=>{
  const c=e.target.closest('[data-chip]');if(!c||e.pointerType!=='touch')return;
  pressTimer=setTimeout(()=>{suppressClick=true;openPop(c.dataset.chip);},420);
});
['pointerup','pointercancel','pointerleave'].forEach(ev=>dock.addEventListener(ev,()=>clearTimeout(pressTimer)));
dock.addEventListener('wheel',e=>{
  const c=e.target.closest('[data-chip]');if(!c)return;
  e.preventDefault();
  const key=c.dataset.lv,next=Math.max(0,Math.min(1,(read(key)??.5)-Math.sign(e.deltaY)*.03));
  setValue(key,next,false);c.style.setProperty('--lv',next);
  if(popKey===c.dataset.chip)refreshPop();
},{passive:false});
dock.addEventListener('focusin',e=>{
  const c=e.target.closest('[data-chip]');
  if(c&&c.matches(':focus-visible'))openPop(c.dataset.chip);
});
pop.addEventListener('pointerenter',()=>clearTimeout(closeTimer));
pop.addEventListener('pointerleave',e=>{if(e.pointerType!=='touch')closeTimer=setTimeout(()=>closePop(),340);});
document.addEventListener('pointerdown',e=>{
  if(popKey&&!pop.contains(e.target)&&!dock.contains(e.target))closePop();
  const d=$('drawer');
  if(!d.hidden&&!d.contains(e.target)&&!e.target.closest('[data-act="tune"]')&&!$('dialog').open)drawer(false);
});
addEventListener('resize',()=>{if(popKey)placePop();});

$('play').onclick=switchPlay;
$('lang-btn').onclick=()=>{lang=lang==='zh'?'en':'zh';persist();render();if(!$('drawer').hidden)$('drawer-title').textContent=t('tune').toUpperCase();};
$('prev-scene').onclick=()=>activate(sceneIds[(Math.max(0,sceneIds.indexOf(baseScene()))+sceneIds.length-1)%sceneIds.length]);
$('next-scene').onclick=()=>activate(sceneIds[(Math.max(0,sceneIds.indexOf(baseScene()))+1)%sceneIds.length]);
$('focus-btn').onclick=()=>openDialog('clock');$('sleep-btn').onclick=()=>openDialog('sleep');
$('drawer-close').onclick=()=>drawer(false);
$('dialog').addEventListener('close',()=>{dialogKind='';});
$('audio-files').onchange=e=>{enqueue(e.target.files);e.target.value='';};
$('scene-file').onchange=e=>{void importScenes(e.target.files[0]);e.target.value='';};
document.addEventListener('dragover',e=>{if(e.dataTransfer?.types.includes('Files')){e.preventDefault();document.body.classList.add('dragging');}});
document.addEventListener('dragleave',e=>{if(!e.relatedTarget)document.body.classList.remove('dragging');});
document.addEventListener('drop',e=>{document.body.classList.remove('dragging');if(e.dataTransfer?.files.length){e.preventDefault();enqueue(e.dataTransfer.files);}});
document.addEventListener('visibilitychange',()=>engine?.hidden(document.hidden));
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'){if(popKey)closePop();else if(!$('drawer').hidden)drawer(false);return;}
  if(e.ctrlKey||e.altKey||e.metaKey||e.isComposing||e.repeat||$('dialog').open||e.target.matches?.('input:not([type=range]),select,textarea,[contenteditable=true]'))return;
  if(e.code==='Space'){if(e.target.closest?.('button'))return;e.preventDefault();switchPlay();}
  else if(e.key.toLowerCase()==='m'){state.muted=!state.muted;sync();notice(t(state.muted?'mute':'unmute'));}
  else if(/^[1-6]$/.test(e.key))activate(sceneIds[Number(e.key)-1]);
  else if(e.key==='['||e.key===']'){state.master=Math.max(0,Math.min(1,state.master+(e.key===']'?.03:-.03)));sync();}
});
// Idle: while playing, let the chrome dissolve so only the scene remains.
function wake(){
  document.body.classList.remove('idle');clearTimeout(idleTimer);
  idleTimer=setTimeout(()=>{if(playing&&!popKey&&$('drawer').hidden&&!$('dialog').open)document.body.classList.add('idle');},5000);
}
['pointermove','pointerdown','keydown','wheel','touchstart'].forEach(ev=>addEventListener(ev,wake,{passive:true}));
if('mediaSession' in navigator){
  navigator.mediaSession.setActionHandler('play',play);navigator.mediaSession.setActionHandler('pause',()=>pause());
}
setInterval(()=>{
  const now=Date.now();
  if(focusEnd&&now>=focusEnd){
    if(playing)engine?.bell();else void chime.ring(state.muted?0:level(state.master)).catch(()=>{});
    focusPhase=focusPhase==='focus'?'rest':'focus';focusEnd=now+(focusPhase==='focus'?workMin:restMin)*60000;notice(t(focusPhase));
  }
  if(sleepEnd&&now>=sleepEnd){sleepEnd=0;if(wantPlay){sleepFading=true;pause(30);}}
  if(focusEnd||sleepEnd||sleepFading||dialogKind==='clock'||dialogKind==='sleep')renderTop();
},500);
render();media();

import {scene,sceneIds,layerParams,musicMode,modes,instruments,controls,merge,level} from './state.js';
import {timerChime} from './ui/chime.js';
import {translate} from './i18n.js';
import {createEngine} from './audio/engine.js';
import {library} from './audio/ambience/custom.js';
import {backdrop,thumbnail} from './ui/scene.js';
import {icon,escapeHtml as esc,slider,rangeControl,selectControl,toggle,button} from './ui/components.js';
const $=id=>document.getElementById(id),storage='calmscape.v1';
let stored={};try{stored=JSON.parse(localStorage.getItem(storage))??{};}catch{}
let state=merge(scene(stored.mix?.id),stored.mix),lang=stored.lang==='en'?'en':'zh';
let saved=readScenes(stored.saved??[]),tab='layers',expanded=new Set(),chord='',playing=false,wantPlay=false,transition=0;
let ctx,engine,initializing,pauseTimeout,toastTimeout,dialogKind='',dialogTarget,libraryQueue=Promise.resolve();
let focusEnd=0,focusPhase='focus',sleepEnd=0,sleepFading=false;
let workMin=validMinutes(stored.workMin,25),restMin=validMinutes(stored.restMin,5),sleepMin=validMinutes(stored.sleepMin,30);
const chime=timerChime();
const loaded=new Set(),failed=new Set(),loading=new Map();
const t=k=>translate(lang,k);
const pct=v=>Math.round(v*100)+'%';
const enabledCustom=()=>state.custom.filter(x=>x.on || x.id===state.music.customId);
const activeLayers=()=>[...Object.keys(layerParams).filter(k=>state.layers[k].on).map(t),...state.custom.filter(x=>x.on && x.id!==state.music.customId).map(x=>x.name)];
const sceneTitle=()=>saved.find(s=>s.key===state.id)?.name??t(state.id);
const fileId=()=>crypto.randomUUID();
function validMinutes(v,fallback){return Number.isFinite(Number(v)) && v>=1 && v<=1440?Math.round(v):fallback;}
function readScenes(v) {
  if(!Array.isArray(v))return [];
  return v.filter(x=>typeof x?.key==='string' && typeof x.name==='string' && x.mix && typeof x.mix==='object')
    .map(x=>({key:x.key,name:x.name,mix:merge(scene(x.mix.id),x.mix)}));
}
function persist(){
  try {localStorage.setItem(storage,JSON.stringify({mix:state,lang,saved,workMin,restMin,sleepMin}));}
  catch{notice(t('storageError'));}
}
function notice(msg){$('toast').textContent=msg;clearTimeout(toastTimeout);toastTimeout=setTimeout(()=>$('toast').textContent='',4500);}
function labelled(el,label,html){el.setAttribute('aria-label',label);el.title=label;el.innerHTML=html;}
function options(ids){return ids.map(k=>[k,t(k)]);}
function timeLeft(ms){const n=Math.max(0,Math.ceil(ms/1000));return Math.floor(n/60).toString().padStart(2,'0')+':'+(n%60).toString().padStart(2,'0');}
function tickLabels(){
  const now=Date.now(),clock=focusEnd?t(focusPhase)+' '+timeLeft(focusEnd-now):t('pomodoro');
  const sleep=sleepFading?t('fading'):sleepEnd?timeLeft(sleepEnd-now):t('sleep');
  labelled($('clock-btn'),t('pomodoro'),icon('clock')+'<span class="top-text '+(focusEnd?'running':'')+'">'+clock+'</span>');
  labelled($('sleep-btn'),t('sleep'),icon('sleep')+'<span class="top-text '+(sleepEnd||sleepFading?'running':'')+'">'+sleep+'</span>');
  $('timer-preview')?.replaceChildren(document.createTextNode(dialogKind==='clock'?timeLeft(focusEnd?focusEnd-now:workMin*60000):sleepFading?t('fading'):timeLeft(sleepEnd?sleepEnd-now:sleepMin*60000)));
}
function shell(){
  document.documentElement.lang=lang==='en'?'en':'zh-CN';
  $('brand-mark').innerHTML=icon('logo');$('current-label').textContent=t('current');$('scene-name').textContent=sceneTitle();
  $('scene-description').textContent=activeLayers().join('  ·  ') || (state.music.mode==='off'?t('ambientOnly'):t(state.music.mode));
  labelled($('next-scene'),t('next'),icon('right'));
  $('mixer-heading').innerHTML=icon('mixer')+t('mixer');
  labelled($('mixer-open'),t('expand'),icon('mixer')+'<span class="top-text">'+t('mixer')+'</span>');
  labelled($('mixer-close'),t('collapse'),icon('fold'));
  labelled($('lang-btn'),t('language'),icon('globe')+'<span>'+(lang==='zh'?'EN':'中文')+'</span>');
  labelled($('play'),t(wantPlay?'pause':'play'),icon(wantPlay?'pause':'play'));
  labelled($('mute'),t(state.muted?'unmute':'mute'),icon(state.muted?'mute':'volume'));
  $('mute').setAttribute('aria-pressed',String(state.muted));
  const master=$('master');master.value=String(Math.round(state.master*1000));master.style.setProperty('--pct',pct(state.master));
  master.setAttribute('aria-label',t('master'));master.setAttribute('aria-valuetext',pct(state.master));$('master-number').textContent=pct(state.master);
  const custom=state.custom.find(x=>x.id===state.music.customId);
  $('track-name').textContent=custom?.name??t(state.music.mode==='off'?'ambientOnly':state.music.mode);
  $('chord').textContent=playing?(custom||state.music.mode==='off'?sceneTitle():chord||t('ready')):t('ready');
  $('tabs').setAttribute('aria-label',t('mixer'));
  $('tabs').innerHTML=['music','layers','scenes'].map(k=>'<button aria-pressed="'+(k===tab)+'" data-tab="'+k+'">'+icon(k)+t(k)+'</button>').join('');
  tickLabels();
}
function card(id,name,s,symbol,path,detail,hasDetails=true,volumePath=path+'.volume') {
  const open=expanded.has(id);
  return '<article class="layer '+(s.on?'active':'')+'"><div class="layer-top"><span class="layer-icon">'+icon(symbol)+'</span><strong title="'+esc(name)+'">'+esc(name)+'</strong>'+
    toggle(path+'.on',s.on,t('on')+' '+name)+(hasDetails?'<button class="expand icon-button" data-expand="'+esc(id)+'" aria-label="'+esc(name+' · '+t('tone'))+'" aria-expanded="'+open+'">'+icon('down')+'</button>':'')+
    '</div><div class="layer-level">'+slider(volumePath,s.volume,name+' · '+t('volume'))+'</div>'+
    (open&&hasDetails?'<div class="details">'+detail+'</div>':'')+'</article>';
}
function panel(){
  const p=$('panel-content'),m=state.music;
  const section=(label,extra='')=>'<h3 class="panel-title"><span>'+label+'</span><small>'+extra+'</small></h3>';
  if(tab==='layers') {
    p.innerHTML=section(t('soundLayers'),activeLayers().length+' '+t('active'))+
      Object.entries(layerParams).map(([id,params])=>{
        const s=state.layers[id],path='layers.'+id;
        const detail=Object.keys(params).map(key=>controls[key]?selectControl(path+'.'+key,s[key],t(key),options(controls[key])):rangeControl(path+'.'+key,s[key],t(key))).join('');
        return card(id,t(id),s,id,path,detail);
      }).join('')+'<h3 class="block-title">'+t('importTitle')+'</h3>'+
      state.custom.map(s=>{
        const path='custom.'+s.id,asMusic=m.customId===s.id;
        const details=rangeControl(path+'.distance',s.distance,t('distance'))+'<div class="actions">'+
          button('route/'+s.id,t(asMusic?'asLayer':'useMusic'),'music')+button('rename/'+s.id,t('rename'))+button('delete/'+s.id,t('remove'),'trash','icon-button')+'</div>';
        return card(s.id,s.name,asMusic?{...s,volume:m.volume}:s,'file',path,details,true,asMusic?'music.volume':path+'.volume');
      }).join('')+button('add-file',t('importAudio'),'plus','import-zone');
  } else if(tab==='music') {
    const src=state.custom.length?selectControl('music.customId',m.customId,t('musicSource'),[['',t('generated')],...state.custom.map(x=>[x.id,x.name])]):'';
    p.innerHTML=section(t('music'))+'<div class="settings">'+src+(m.customId?
      '<div class="control control-label">'+t('customTape')+toggle('music.customTape',m.customTape,t('customTape'))+'</div>':
      selectControl('music.mode',m.mode,t('musicMode'),options(modes)))+
      rangeControl('music.volume',m.volume,t('volume'))+
      (m.customId?'':rangeControl('music.bpm',m.bpm,t('bpm'),{min:50,max:90,step:1,unit:''})+
      rangeControl('music.swing',m.swing,t('swing'),{min:.5,max:.62,step:.01,unit:''}))+ '</div>'+
      ((!m.customId||m.customTape)?'<div class="settings">'+['warmth','tape',...(m.customId?[]:['reverb'])].map(k=>rangeControl('music.'+k,m[k],t(k))).join('')+'</div>':'')+
      (m.customId?'':section(t('instruments'))+instruments.map(id=>card(id,t(id),m.voices[id],id==='drums'?'noise':'music','music.voices.'+id,
      id==='drums'?selectControl('music.drumStrength',m.drumStrength,t('drumStrength'),options(['off','light','standard'])):'',id==='drums')).join(''));
  } else {
    const item=(id,name,base)=>'<button class="scene-card" aria-pressed="'+(id===state.id)+'" data-scene="'+esc(id)+'"><span class="swatch"><canvas data-thumb="'+esc(base)+'"></canvas></span><strong>'+esc(name)+'</strong>'+icon(id===state.id?'check':'right')+'</button>';
    p.innerHTML=section(t('builtScenes'))+sceneIds.map(id=>item(id,t(id),id)).join('')+'<h3 class="block-title">'+t('myScenes')+'</h3>'+
      saved.map(s=>'<div class="saved-row">'+item(s.key,s.name,s.mix.id)+button('del-scene/'+s.key,t('remove')+' '+s.name,'trash','icon-button')+'</div>').join('')+
      '<div class="actions">'+button('save-scene',t('saveScene'),'save')+button('import-scenes',t('importJSON'),'upload')+button('export-scenes',t('exportJSON'),'download')+'</div>';
    p.querySelectorAll('[data-thumb]').forEach(c=>thumbnail(c,c.dataset.thumb));
  }
}
const refreshArt=backdrop($('view'),()=>({...state,id:saved.find(x=>x.key===state.id)?.mix.id??state.id}));
function sync(redraw=true){
  persist();engine?.apply(state);
  if(playing) void ensureFiles();
  shell();if(redraw)panel();refreshArt();media();
}
function activate(id){
  const preset=saved.find(x=>x.key===id);
  const next=preset?structuredClone(preset.mix):scene(id);
  // A scene selects a mix. All files stay in the local library when changing scenes.
  for(const old of state.custom) if(!next.custom.some(x=>x.id===old.id)) next.custom.push({...old,on:false});
  next.id=id;next.master=preset?next.master:state.master;next.muted=state.muted;
  state=next;chord='';sync();
}
function media(){
  if(!('mediaSession' in navigator))return;
  navigator.mediaSession.metadata=new MediaMetadata({title:'Calmscape — '+sceneTitle(),artist:state.music.customId?state.custom.find(x=>x.id===state.music.customId)?.name:t(state.music.mode==='off'?'ambientOnly':state.music.mode)});
  navigator.mediaSession.playbackState=playing?'playing':'paused';
}
async function ensureFiles(){
  if(!engine)return;
  await Promise.all(enabledCustom().map(async s=>{
    if(loaded.has(s.id)||failed.has(s.id))return;
    if(!loading.has(s.id)){
      const task=(async()=>{
        try{
          const blob=await library('get',s.id);if(!blob)throw Error(t('missing'));
          const audio=await ctx.decodeAudioData(await blob.arrayBuffer());
          if(state.custom.some(x=>x.id===s.id)){engine.addFile(s.id,audio);loaded.add(s.id);}
        }catch(e){failed.add(s.id);notice(s.name+' · '+t('decodeError')+' · '+e.message);}
      })();loading.set(s.id,task);
    }
    await loading.get(s.id);loading.delete(s.id);
  }));
}
async function play(){
  if(wantPlay)return;
  const token=++transition;clearTimeout(pauseTimeout);sleepFading=false;wantPlay=true;shell();
  try{
    ctx??=new AudioContext({latencyHint:'playback'});
    const resumed=ctx.resume();
    initializing??=createEngine(ctx,{seed:crypto.getRandomValues(new Uint32Array(1))[0],onChord:label=>{
      chord=label;if(playing&&!state.music.customId&&state.music.mode!=='off')$('chord').textContent=label;
    }});
    engine=await initializing;await resumed;engine.apply(state);await ensureFiles();
    if(token!==transition)return;
    engine.start();engine.hidden(document.hidden);playing=true;shell();media();
  }catch(e){
    if(token===transition){wantPlay=false;playing=false;shell();notice(t('resumeError')+' · '+e.message);}
    if(!engine)initializing=undefined;
  }
}
function pause(seconds=1.5){
  if(!wantPlay && !playing)return;
  const token=++transition;wantPlay=false;clearTimeout(pauseTimeout);
  engine?.fade(false,seconds);shell();
  pauseTimeout=setTimeout(async()=>{
    if(token!==transition)return;
    engine?.stop();await ctx?.suspend();
    if(token!==transition)return;
    sleepFading=false;playing=false;shell();media();
  },seconds*1000);
}
function switchPlay(){if(wantPlay)pause();else void play();}
function mixer(show){
  $('mixer').hidden=!show;$('mixer-open').hidden=show;document.body.classList.toggle('closed',!show);refreshArt();
  (show?$('mixer-close'):$('mixer-open')).focus();
}
function setValue(path,value,redraw){
  const keys=path.split('.');
  if(path==='music.mode')state.music={...musicMode(value),volume:state.music.volume,warmth:state.music.warmth,tape:state.music.tape,reverb:state.music.reverb};
  else {
    let obj=state;
    if(keys[0]==='custom'){keys.shift();const id=keys.shift();obj=state.custom.find(x=>x.id===id);}
    while(keys.length>1)obj=obj[keys.shift()];
    obj[keys[0]]=value;
  }
  if(path==='music.customId' && value){const file=state.custom.find(x=>x.id===value);if(file)file.on=true;}
  sync(redraw);
}
function openDialog(kind,target){
  dialogKind=kind;dialogTarget=target;
  const timer=kind==='clock'||kind==='sleep';
  const title=t(({clock:'pomodoro',sleep:'sleep',rename:'rename',delete:'deleteFile',save:'saveScene'})[kind]);
  $('dialog-title').textContent=title;
  labelled($('dialog-close'),t('close'),icon('close'));
  const field=(key,v)=>'<label class="dialog-field">'+t(key)+'<input id="'+key+'" class="text-input" required type="number" min="1" max="1440" step="1" value="'+v+'"></label>';
  const active=kind==='clock'?focusEnd:sleepEnd||sleepFading;
  $('dialog-body').innerHTML=timer?'<p class="dialog-clock" id="timer-preview"></p>'+(kind==='clock'?field('workMin',workMin)+field('restMin',restMin):field('sleepMin',sleepMin))+
    '<div class="actions timer-actions">'+(active?button('stop-timer',t('stop')):'')+'<button class="action primary">'+t('start')+'</button></div>':
    (kind==='delete'?'<p>'+esc(state.custom.find(x=>x.id===target)?.name)+'</p>':'<label>'+t(kind==='save'?'sceneName':'customName')+'<input required maxlength="100" id="new-name" class="text-input" value="'+esc(kind==='save'?sceneTitle():state.custom.find(x=>x.id===target)?.name)+'"></label>')+
    '<div class="actions timer-actions">'+button('cancel',t('cancel'))+'<button class="action primary">'+t(kind==='delete'?'remove':'save')+'</button></div>';
  tickLabels();$('dialog').showModal();$('new-name')?.select();
}
function closeDialog(){$('dialog').close();dialogKind='';}
function stopTimer(){
  if(dialogKind==='clock')focusEnd=0;
  else {sleepEnd=0;if(sleepFading){sleepFading=false;void play();}}
  tickLabels();closeDialog();
}
$('dialog-form').onsubmit=async e=>{
  e.preventDefault();
  if(dialogKind==='clock'){void chime.prime().catch(e=>notice(e.message));workMin=validMinutes($('workMin').value,25);restMin=validMinutes($('restMin').value,5);focusPhase='focus';focusEnd=Date.now()+workMin*60000;}
  else if(dialogKind==='sleep'){sleepMin=validMinutes($('sleepMin').value,30);sleepEnd=Date.now()+sleepMin*60000;if(sleepFading)void play();sleepFading=false;}
  else if(dialogKind==='delete'){
    const id=dialogTarget;
    try{await library('delete',id);}catch(e){notice(e.message);return;}
    const forget=mix=>{mix.custom=mix.custom.filter(x=>x.id!==id);if(mix.music.customId===id)mix.music.customId='';};
    forget(state);saved.forEach(s=>forget(s.mix));engine?.removeFile(id);loaded.delete(id);failed.delete(id);
  } else {
    const name=$('new-name').value.trim();if(!name){$('new-name').focus();return;}
    if(dialogKind==='save'){
      const base=saved.find(x=>x.key===state.id)?.mix.id??state.id,key='user-'+fileId();
      saved.push({key,name,mix:{...structuredClone(state),id:base}});state.id=key;
    } else {const entry=state.custom.find(x=>x.id===dialogTarget);entry.name=name;}
  }
  closeDialog();sync();
};
async function importFiles(files){
  const errors=[];let count=0;
  for(const file of files) {
    const id=fileId();
    try{
      await library('put',id,file);
      state.custom.push({id,name:file.name.replace(/\.[^.]+$/,'')||file.name,on:true,volume:.5,distance:0});count++;
    }catch(e){errors.push(file.name+' · '+e.message);}
  }
  tab='layers';sync();notice(errors.join(', ')||t('imported')+' · '+count);
  $('panel-content').scrollTop=$('panel-content').scrollHeight;
}
function enqueue(files){const batch=Array.from(files);libraryQueue=libraryQueue.then(()=>importFiles(batch)).catch(e=>notice(e.message));}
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
function action(act){
  const [name,id]=act.split('/');
  if(name==='add-file')$('audio-files').click();
  else if(name==='save-scene')openDialog('save');
  else if(name==='del-scene'){const old=saved.find(x=>x.key===id);saved=saved.filter(x=>x.key!==id);if(state.id===id)state.id=old.mix.id;sync();}
  else if(name==='rename'||name==='delete')openDialog(name,id);
  else if(name==='route'){state.music.customId=state.music.customId===id?'':id;if(state.music.customId)state.custom.find(s=>s.id===id).on=true;sync();}
  else if(name==='export-scenes')exportScenes();
  else if(name==='import-scenes')$('scene-file').click();
  else if(name==='stop-timer')stopTimer();
  else if(name==='cancel')closeDialog();
}
document.addEventListener('click',e=>{
  const el=e.target.closest('button');if(!el)return;
  if(el.dataset.tab){tab=el.dataset.tab;shell();panel();$('panel-content').scrollTop=0;return;}
  if(el.dataset.scene){activate(el.dataset.scene);return;}
  if(el.dataset.expand){const k=el.dataset.expand;expanded.has(k)?expanded.delete(k):expanded.add(k);panel();$('panel-content').querySelector('[data-expand="'+CSS.escape(k)+'"]')?.focus({preventScroll:true});return;}
  if(el.dataset.bool){const k=el.dataset.bool;setValue(k,el.getAttribute('aria-checked')!=='true',true);$('panel-content').querySelector('[data-bool="'+CSS.escape(k)+'"]')?.focus({preventScroll:true});return;}
  if(el.dataset.act)action(el.dataset.act);
});
$('panel-content').addEventListener('input',e=>{
  const el=e.target;if(el.type!=='range')return;
  const val=Number(el.value);el.style.setProperty('--pct',100*(val-el.min)/(el.max-el.min)+'%');
  const text=el.dataset.key==='music.bpm'||el.dataset.key==='music.swing'?el.value:pct(val);
  el.nextElementSibling.textContent=text;el.setAttribute('aria-valuetext',text);setValue(el.dataset.key,val,false);
});
$('panel-content').addEventListener('change',e=>{
  if(e.target.tagName==='SELECT'){const key=e.target.dataset.key;setValue(key,e.target.value,true);$('panel-content').querySelector('select[data-key="'+CSS.escape(key)+'"]')?.focus();}
});
$('master').oninput=e=>{state.master=e.target.value/1000;sync(false);};
$('play').onclick=switchPlay;$('mute').onclick=()=>{state.muted=!state.muted;sync(false);};
$('mixer-open').onclick=()=>mixer(true);$('mixer-close').onclick=()=>mixer(false);
$('lang-btn').onclick=()=>{lang=lang==='zh'?'en':'zh';sync();};
$('next-scene').onclick=()=>activate(sceneIds[(sceneIds.indexOf(state.id)+1)%sceneIds.length]);
$('clock-btn').onclick=()=>openDialog('clock');$('sleep-btn').onclick=()=>openDialog('sleep');$('dialog-close').onclick=closeDialog;
$('dialog').addEventListener('close',()=>{if(!$('dialog').open)dialogKind='';});
$('audio-files').onchange=e=>{enqueue(e.target.files);e.target.value='';};
$('scene-file').onchange=e=>{void importScenes(e.target.files[0]);e.target.value='';};
document.addEventListener('dragover',e=>{if(e.dataTransfer.types.includes('Files')){e.preventDefault();$('panel-content').classList.add('is-over');}});
document.addEventListener('dragleave',e=>{if(!e.relatedTarget)$('panel-content').classList.remove('is-over');});
document.addEventListener('drop',e=>{if(e.dataTransfer.files.length){e.preventDefault();$('panel-content').classList.remove('is-over');enqueue(e.dataTransfer.files);}});
document.addEventListener('visibilitychange',()=>engine?.hidden(document.hidden));
document.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.altKey||e.metaKey||e.isComposing||e.repeat||$('dialog').open||e.target.matches?.('input,select,textarea,[contenteditable=true]'))return;
  if(e.code==='Space'){if(e.target.closest?.('button'))return;e.preventDefault();switchPlay();}
  else if(e.key.toLowerCase()==='m')$('mute').click();
  else if(/^[1-6]$/.test(e.key))activate(sceneIds[Number(e.key)-1]);
  else if(e.key==='['||e.key===']'){state.master=Math.max(0,Math.min(1,state.master+(e.key===']'?.03:-.03)));sync(false);}
});
if('mediaSession' in navigator){
  navigator.mediaSession.setActionHandler('play',play);navigator.mediaSession.setActionHandler('pause',()=>pause());
}
setInterval(()=>{
  const now=Date.now();
  if(focusEnd && now>=focusEnd){
    if(playing)engine?.bell();else void chime.ring(state.muted?0:level(state.master)).catch(e=>notice(e.message));
    focusPhase=focusPhase==='focus'?'rest':'focus';focusEnd=now+(focusPhase==='focus'?workMin:restMin)*60000;notice(t(focusPhase));
  }
  if(sleepEnd && now>=sleepEnd){sleepEnd=0;if(wantPlay){sleepFading=true;pause(30);}}
  if(focusEnd||sleepEnd||sleepFading||dialogKind==='clock'||dialogKind==='sleep')tickLabels();
},500);
shell();panel();media();

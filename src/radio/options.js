import {importTrack,listTracks} from '../library.js';

const $=id=>document.getElementById(id);

export function setupSources(choose){
  const live=$('live'),library=$('library'),input=$('audio-files');
  const add=$('importAudio'),status=$('libraryStatus');
  let tracks=[],selected,revision=0;

  function show(track){
    // Locking the song already on the dial is also a new choice.
    revision++;
    selected=track;
    live.value=track.mode??'';
    library.value=track.key??'';
  }
  async function refresh(file){
    if(add.disabled)return;
    const choice=revision;
    let imported;
    add.disabled=library.disabled=true;
    status.textContent=file?'正在导入音频…':'';
    try{
      if(file){
        imported=await importTrack(file);
        if(!imported){
          status.textContent=file.size?'未导入，音频可能已损坏或格式不受支持':'文件为空，未导入';
          return;
        }
        tracks.push(imported);
        status.textContent='已保存到本机';
      }else tracks=await listTracks();
    }catch{
      status.textContent=file?'未能保存，请检查本机存储空间和权限':'无法读取本机曲库，仍可听八景和实时演奏';
      return;
    }finally{
      add.disabled=false;
      library.disabled=!tracks.length;
    }
    const first=new Option(tracks.length?'选择曲目':'暂无曲目','');
    first.disabled=true;
    library.replaceChildren(first,...tracks.map(t=>new Option(t.name,t.key)));
    library.value=selected?.key??'';
    if(imported&&choice===revision)choose(imported);
  }
  $('sources').ontoggle=event=>{if(event.target.open)refresh();};
  live.onchange=()=>choose({mode:live.value,name:live.selectedOptions[0].text});
  library.onchange=()=>choose(tracks.find(t=>t.key===library.value));
  add.onclick=()=>input.click();
  input.onchange=()=>{
    const [file]=input.files;
    input.value='';
    if(file)refresh(file);
  };
  return show;
}

export function setupSleep(pause){
  const minutes=$('minutes'),timer=$('timer'),status=$('timerStatus');
  let timeout;
  function stop(){
    clearTimeout(timeout);
    timeout=undefined;
    minutes.disabled=false;
    timer.textContent='开始';
    status.textContent='';
  }
  $('sleep').onsubmit=event=>{
    event.preventDefault();
    if(timeout)return stop();
    const wait=minutes.valueAsNumber*60000;
    const end=new Date(Date.now()+wait);
    status.textContent='将在 '+end.toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit'})+' 暂停';
    minutes.disabled=true;
    timer.textContent='取消';
    timeout=setTimeout(()=>{stop();pause();},wait);
  };
}

export function mediaKeys(player,active){
  let session;
  try{session=navigator.mediaSession;}catch{return;}
  if(!session)return;
  for(const action of ['play','pause']){
    try{
      session.setActionHandler(action,()=>{
        if(active()!==(action==='play'))player[action]();
      });
    }catch{}
  }
  return (title,playing)=>{
    // System metadata can be unavailable even when media keys work.
    try{
      session.playbackState=playing?'playing':'paused';
      if(typeof MediaMetadata==='function')
        session.metadata=new MediaMetadata({title,artist:'Calmscape'});
    }catch{}
  };
}

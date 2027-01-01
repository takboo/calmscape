import {createSea,record} from './sound.js';
import {musicHere} from './journey.js';
import {records} from './tide.js';

// Music can arrive after a page turn, a pause or a second choice. Decoding
// fills the library only. The current page always decides what is audible.
export function receiver(state,{read,change,warning,performance}){
  let c,sea,fade,run=0,timer,closing=false,starting=false;
  const decoded=new Map(),pending=new Map();
  function wanted(){return !read||performance?.active(state)?null:musicHere(state)}
  function load(id){
    const track=Promise.resolve().then(()=>read(records[id]))
      .then(buf=>c.decodeAudioData(buf)).then(pcm=>{
        decoded.set(id,record(c,pcm));
        // Three decoded sides are enough to go back, listen and move on.
        // The player retains any tail still in its crossfade.
        if(decoded.size>3){
          for(const key of decoded.keys())if(key!==wanted()&&key!==id){decoded.delete(key);break}
        }
      })
      .finally(()=>pending.delete(id));
    pending.set(id,track);return track;
  }
  function listen(){
    if(!sea||starting)return;
    if(state.playing)sea.mix(state);
    const id=wanted();
    if(!state.playing||!state.music||!state.volume){sea.retire(id);warning('');return}
    if(id===null){warning('');sea.tune(null,null);return}
    if(decoded.has(id)){
      const side=decoded.get(id);
      decoded.delete(id);decoded.set(id,side);
      warning('');sea.tune(id,side);return;
    }
    warning('');sea.tune(null,null);
    if(pending.has(id))return;
    load(id).then(()=>{
      if(state.playing&&wanted()===id&&state.music&&state.volume){
        sea.tune(id,decoded.get(id));warning('');
      }
    }).catch(()=>{
      if(wanted()===id&&state.playing&&state.music&&state.volume)warning('曲子没能载入，轻点重试');
    });
  }

  function pause(){
    run++;state.playing=starting=false;clearInterval(timer);clearTimeout(fade);warning('');
    if(sea){
      sea.play(false);
      fade=setTimeout(()=>{if(!state.playing&&!closing)c.suspend().catch(()=>{})},510);
    }
    change();
  }
  function play(){
    if(closing)return;
    clearTimeout(fade);clearInterval(timer);
    const id=++run;
    const fail=()=>{
      if(id!==run||closing)return;
      pause();warning('声音暂时不可用，轻点重试');
    };
    try{
      c??=new AudioContext({latencyHint:'playback'});
      c.onstatechange=()=>{
        if(!closing&&state.playing&&c.state==='interrupted'){
          pause();warning('声音已中断，轻点继续');
        }
      };
      const ready=c.resume();
      sea??=createSea(c,{seed:state.seed,perform:performance?.create});
      state.playing=starting=true;change();
      ready.then(()=>{
        if(id!==run||closing)return;
        if(c.state!=='running')return fail();
        // A late start at the platform must seek once. Give the train
        // the current epoch before scheduling either of its two views.
        starting=false;
        sea.align(state.time());listen();sea.fill(c.currentTime+88);sea.play(true);
        timer=setInterval(()=>sea.fill(c.currentTime+88),8500);
      },fail);
    }catch{fail()}
  }
  function touch(kind,level){
    if(!state.playing||!state.sea||!state.volume)return false;
    return sea?.touch(kind,level);
  }
  function close(){
    closing=true;run++;state.playing=starting=false;clearTimeout(fade);clearInterval(timer);
    sea?.play(false);
    if(c){c.onstatechange=null;c.close().catch(()=>{})}
  }
  return {toggle:()=>state.playing?pause():play(),pause,listen,touch,close,
    retry:()=>state.playing?listen():play()};
}

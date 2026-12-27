// The original library stores a File under an out-of-line UUID key.
function files(mode,operation){
  return new Promise((resolve,reject)=>{
    const open=indexedDB.open('calmscape-library',1);
    open.onupgradeneeded=()=>open.result.createObjectStore('files');
    open.onerror=()=>reject(open.error);
    open.onsuccess=()=>{
      const db=open.result;
      try{
        const tx=db.transaction('files',mode);
        const request=operation(tx.objectStore('files'));
        tx.oncomplete=()=>resolve(request.result);
        tx.onabort=()=>reject(tx.error);
      }catch(error){reject(error);}
      finally{db.close();}
    };
  });
}

function track(key,file,name){
  name ||= file.name?.replace(/\.[^.]+$/,'') || file.name || '录音 '+key.slice(0,8);
  return {id:'file:'+key,key,name};
}

export async function listTracks(){
  // Renaming in the mixer changed its label only. The file itself kept its old name.
  const names=new Map(),tracks=[];
  try{
    const saved=JSON.parse(localStorage.getItem('calmscape.v1'));
    for(const item of saved?.mix?.custom??[]){
      if(typeof item?.name==='string')names.set(item.id,item.name);
    }
  }catch{}
  await files('readonly',store=>{
    const rows=store.openCursor();
    rows.onsuccess=()=>{
      const row=rows.result;
      if(!row)return;
      if(typeof row.key==='string'&&row.value instanceof Blob)
        tracks.push(track(row.key,row.value,names.get(row.key)));
      row.continue();
    };
    return rows;
  });
  return tracks;
}

// Let the browser check the start of the file without playing it. The full
// Web Audio decode still belongs to records.js when the song is requested.
async function playable(file){
  if(!file.size)return false;
  const audio=new Audio(),url=URL.createObjectURL(file);
  let timeout;
  try{
    return await new Promise(resolve=>{
      timeout=setTimeout(()=>resolve(false),10000);
      audio.onerror=audio.onabort=()=>resolve(false);
      audio.oncanplay=()=>{
        // Video-only files also fire canplay. Check for audio where supported.
        const sound=audio.audioTracks?.length??audio.webkitAudioDecodedByteCount;
        resolve(audio.duration>0&&sound!==0);
      };
      audio.src=url;
    });
  }finally{
    clearTimeout(timeout);
    audio.removeAttribute('src');
    audio.load();
    URL.revokeObjectURL(url);
  }
}

export async function importTrack(file){
  if(!await playable(file))return null;
  const key=crypto.randomUUID();
  await files('readwrite',store=>store.add(file,key));
  return track(key,file);
}

export function getTrack(key){
  return files('readonly',store=>store.get(key));
}

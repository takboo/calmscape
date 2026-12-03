import {filter,gain,target} from '../nodes.js';
// Two overlapping passes. Sample the equal-power curve with smoothed automation.
function cross(param,start,fadeIn) {
  const slices=72;
  for(let i=1;i<=slices;i++) {
    const angle=Math.PI*.5*i/slices;
    target(param,fadeIn?Math.sin(angle):Math.cos(angle),start+(i-1)*3/slices,.015);
  }
}
export function customLayer(c,buffer,dest) {
  const lp=filter(c,'lowpass',20000);lp.connect(dest);
  const active=new Set();
  let next;
  return {update(s,t){target(lp.frequency,20000*(650/20000)**s.distance,t,.15);},
    schedule(a,b){
      if(next===undefined || next<a) next=a;
      while(next<b) {
        const short=buffer.duration<8;
        const node=new AudioBufferSourceNode(c,{buffer,loop:short});
        const fade=gain(c,active.size&&!short?0:1,lp);
        node.connect(fade);
        if(!short) {
          if(active.size) cross(fade.gain,next,true);
          cross(fade.gain,next+buffer.duration-3,false);
        }
        active.add(node);
        node.onended=()=>{active.delete(node);node.disconnect();fade.disconnect();};
        node.start(next);next=short?Infinity:next+buffer.duration-3;
      }
    },
    stop(){for(const n of active) n.stop();next=undefined;lp.disconnect();}
  };
}
let database;
function openLibrary() {
  if (!database) database=new Promise((resolve,reject)=>{
    const request=indexedDB.open('calmscape-library',1);
    request.onupgradeneeded=()=>request.result.createObjectStore('files');
    request.onsuccess=()=>resolve(request.result);request.onerror=()=>{database=undefined;reject(request.error);};
  });
  return database;
}
export async function library(action,id,blob) {
  const db=await openLibrary();
  return new Promise((resolve,reject)=>{
    const tx=db.transaction('files',action==='get'?'readonly':'readwrite'),store=tx.objectStore('files');
    const request=action==='put'?store.put(blob,id):action==='delete'?store.delete(id):store.get(id);
    tx.oncomplete=()=>resolve(request.result);tx.onabort=()=>reject(tx.error);tx.onerror=()=>reject(tx.error);
  });
}

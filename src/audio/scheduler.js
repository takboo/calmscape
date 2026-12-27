export function scheduler(c,advance) {
  let worker,running=false,windowSize=.25,through=0;
  function tick() {
    if(!running)return;
    const start=Math.max(c.currentTime,through);
    const end=c.currentTime+windowSize;
    if (end>start) {advance(start,end);through=end;}
  }
  return {
    // A late source can fill the existing window without advancing other sources.
    get horizon(){return running?Math.max(through,c.currentTime+windowSize):0;},
    start(fillWindow) {
      if(running)return;
      if (!worker) {worker=new Worker(new URL('./timer-worker.js',import.meta.url),{type:'module'});worker.onmessage=tick;}
      // Fill the remaining lookahead before tick can start a new source at its far end.
      const now=c.currentTime;
      if(now<through)fillWindow?.(now,through);
      running=true;
      tick();worker.postMessage(true);
    },
    stop() {running=false;worker?.postMessage(false);},
    hidden(value) {windowSize=value?2:.25;tick();},
    offline(seconds) {advance(0,seconds);},
    close() {running=false;worker?.terminate();worker=undefined;}
  };
}

export function scheduler(c,advance) {
  let worker,windowSize=.25,through=0;
  function tick() {
    const start=Math.max(c.currentTime,through);
    const end=c.currentTime+windowSize;
    if (end>start) {advance(start,end);through=end;}
  }
  return {
    start() {
      if (!worker) {worker=new Worker(new URL('./timer-worker.js',import.meta.url),{type:'module'});worker.onmessage=tick;}
      tick();worker.postMessage(true);
    },
    stop() {worker?.postMessage(false);},
    hidden(value) {windowSize=value?2:.25;if(worker) tick();},
    offline(seconds) {advance(0,seconds);},
    close() {worker?.terminate();}
  };
}

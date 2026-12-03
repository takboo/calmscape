let timer;
onmessage = e => {
  clearInterval(timer);
  if (e.data) timer=setInterval(()=>postMessage(0),25);
};

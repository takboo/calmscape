import http from 'node:http';
import {spawn} from 'node:child_process';
import {mkdtemp,readFile,rm,stat} from 'node:fs/promises';
import {createReadStream} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {once} from 'node:events';
import {setTimeout as delay} from 'node:timers/promises';
const root=path.resolve(import.meta.dirname,'..');
const chrome='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
export async function withChrome(task) {
  const types={'.js':'application/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml'};
  const server=http.createServer(async(req,res)=>{
    try {
      const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
      const file=path.resolve(root,'.'+(pathname==='/'?'/index.html':pathname));
      if(!file.startsWith(root+path.sep)||!(await stat(file)).isFile()) throw Error();
      res.setHeader('Content-Type',types[path.extname(file)]??'application/octet-stream');createReadStream(file).pipe(res);
    } catch {res.writeHead(404).end();}
  });
  await new Promise((resolve,reject)=>server.once('error',reject).listen(0,'127.0.0.1',resolve));
  const profile=await mkdtemp(path.join(tmpdir(),'calmscape-chrome-'));
  const browser=spawn(chrome,['--headless=new','--remote-debugging-port=0','--no-first-run','--no-default-browser-check',
    '--disable-background-networking','--disable-extensions','--disable-sync','--disable-component-update',
    '--user-data-dir='+profile,'about:blank'],{stdio:'ignore'});
  let ws,launchError;
  browser.once('error',e=>launchError=e);
  try {
    let port;
    for(let i=0;i<200&&!port;i++){
      if(launchError||browser.exitCode!==null) throw launchError??Error('Chrome exited during startup');
      try {port=(await readFile(path.join(profile,'DevToolsActivePort'),'utf8')).split('\n')[0];} catch {await delay(100);}
    }
    if(!port) throw Error('Chrome debugging port timed out');
    const tabs=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json();
    ws=new WebSocket(tabs.find(t=>t.type==='page').webSocketDebuggerUrl);
    await once(ws,'open');
    let n=0;const pending=new Map(),events=new EventTarget();
    ws.onmessage=e=>{
      const msg=JSON.parse(e.data);
      if(msg.id){const entry=pending.get(msg.id);pending.delete(msg.id);
        if(entry) msg.error?entry.reject(Error(msg.error.message)):entry.resolve(msg.result);
      } else events.dispatchEvent(new CustomEvent(msg.method,{detail:msg.params}));
    };
    ws.onclose=()=>{for(const item of pending.values()) item.reject(Error('Chrome disconnected'));};
    const send=(method,params={})=>new Promise((resolve,reject)=>{
      pending.set(++n,{resolve,reject});ws.send(JSON.stringify({id:n,method,params}));
    });
    await send('Page.enable');await send('Runtime.enable');
    const navigate=async p=>{
      const loaded=new Promise(resolve=>events.addEventListener('Page.loadEventFired',resolve,{once:true}));
      await send('Page.navigate',{url:'http://127.0.0.1:'+server.address().port+'/'+p});await loaded;
    };
    const evaluate=async expression=>{
      const result=await send('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true,userGesture:true});
      if(result.exceptionDetails) throw Error(result.exceptionDetails.exception?.description??result.exceptionDetails.text);
      return result.result.value;
    };
    return await task({send,events,navigate,evaluate});
  } finally {
    ws?.close();
    if(browser.exitCode===null && !launchError) {
      const closed=once(browser,'close');browser.kill('SIGTERM');
      const force=setTimeout(()=>browser.kill('SIGKILL'),2500);await closed;clearTimeout(force);
    }
    server.closeAllConnections();server.close();
    await rm(profile,{recursive:true,force:true,maxRetries:5,retryDelay:200});
  }
}

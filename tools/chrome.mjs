import http from 'node:http';
import {spawn} from 'node:child_process';
import {mkdtemp,readFile,realpath,rm,stat} from 'node:fs/promises';
import {createReadStream,existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {once} from 'node:events';
import {setTimeout as delay} from 'node:timers/promises';
const root=path.resolve(import.meta.dirname,'..');
const chromeCandidates={
  darwin:[
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium'
  ],
  linux:[
    '/usr/bin/google-chrome',
    '/usr/bin/google-chrome-stable',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser'
  ],
  win32:[
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe'
  ]
};
export function resolveChromePath({env=process.env,platform=process.platform,exists=existsSync}={}) {
  const explicit=env?.CHROME_PATH?.trim();
  if(explicit) return explicit;
  for(const candidate of chromeCandidates[platform]??[]) if(exists(candidate)) return candidate;
  throw Error('Chrome/Chromium binary not found; set CHROME_PATH');
}
export function chromeArgs(profile,{env=process.env,platform=process.platform}={}) {
  const args=[
    '--headless=new','--mute-audio','--remote-debugging-port=0','--no-first-run','--no-default-browser-check',
    '--disable-background-networking','--disable-extensions','--disable-sync','--disable-component-update',
    '--user-data-dir='+profile
  ];
  const ciEnabled=/^(?:1|true)$/i.test(String(env?.CI??'').trim());
  if(platform==='linux'&&(ciEnabled||env?.CHROME_NO_SANDBOX==='1')) {
    args.push('--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader');
    // Let Skia rasterize the thousands of small brush strokes on the CPU.
    // Sending Canvas 2D through an emulated GPU can stall the first frame.
    args.push('--disable-accelerated-2d-canvas');
  }
  args.push('about:blank');
  return args;
}
export async function resolveServedFile(rootDir,pathname,realRoot) {
  const resolvedRoot=path.resolve(rootDir);
  const rel=pathname==='/'?'/index.html':(pathname.startsWith('/')?pathname:'/'+pathname);
  const candidate=path.resolve(resolvedRoot,'.'+rel);
  if(!candidate.startsWith(resolvedRoot+path.sep)) throw Error('Path outside root');
  const canonicalRoot=realRoot??await realpath(resolvedRoot);
  const realFile=await realpath(candidate);
  if(!realFile.startsWith(canonicalRoot+path.sep)||!(await stat(realFile)).isFile()) {
    throw Error('Path outside root or not a file');
  }
  return realFile;
}
// Both entry points use the server's realpath check, including file:// exports.
export async function localPageURL(rootDir,entry,origin) {
  const query=origin?entry.indexOf('?'):-1;
  let page=query<0?entry:entry.slice(0,query);
  if(page.startsWith('/')||page.includes('\\')||page.split('/').includes('..')||/^[a-z][\w+.-]*:/i.test(page)) {
    throw Error('Expected a repository-relative page');
  }
  if(!page||page.endsWith('/'))page+='index.html';
  const file=await resolveServedFile(rootDir,page);
  if(!origin)return pathToFileURL(file).href;
  const url=new URL(page.split('/').map(encodeURIComponent).join('/'),origin);
  if(query>=0)url.search=entry.slice(query);
  return url.href;
}
export async function withChrome(task) {
  const chrome=resolveChromePath();
  const realRoot=await realpath(root);
  const types={'.js':'application/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml',
    '.webp':'image/webp','.opus':'audio/ogg; codecs=opus'};
  const server=http.createServer(async(req,res)=>{
    try {
      const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
      const file=await resolveServedFile(root,pathname,realRoot);
      res.setHeader('Content-Type',types[path.extname(file)]??'application/octet-stream');createReadStream(file).pipe(res);
    } catch {res.writeHead(404).end();}
  });
  await new Promise((resolve,reject)=>server.once('error',reject).listen(0,'127.0.0.1',resolve));
  const profile=await mkdtemp(path.join(tmpdir(),'calmscape-chrome-'));
  const browser=spawn(chrome,chromeArgs(profile),{stdio:'ignore'});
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
    const origin='http://127.0.0.1:'+server.address().port;
    const navigate=async (p,{file=false,beforeLoad}={})=>{
      const url=await localPageURL(root,p,file?null:origin);
      beforeLoad?.(url);
      await Promise.all([
        once(events,'Page.loadEventFired',{signal:AbortSignal.timeout(30000)}),
        send('Page.navigate',{url}).then(({errorText})=>{
          if(errorText)throw Error('Navigation failed: '+errorText+' '+url);
        })
      ]);
    };
    const evaluate=async (expression,{userGesture=true}={})=>{
      const result=await send('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true,userGesture});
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

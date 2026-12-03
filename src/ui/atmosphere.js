// Minimal generative backdrop: a few huge, slowly drifting colour fields per scene,
// plus restrained particles that mirror the active sound layers. Rendered at reduced
// resolution (the browser's upscale doubles as a free blur) and capped at ~30 fps.
const palettes={
  'rain-desk':    {base:'#11161d',fields:['#2d4157','#1d2b3a','#4a5f78'],ink:'#a9c1d9'},
  'fire-cabin':   {base:'#140f0c',fields:['#5a3420','#2b1a12','#8a5330'],ink:'#f2b27a'},
  'ocean-night':  {base:'#0b1418',fields:['#173d4a','#0f2630','#2d5f6b'],ink:'#8cc9d4'},
  'forest-stream':{base:'#0e1410',fields:['#24402d','#16241a','#3e5a3f'],ink:'#b4d3a6'},
  'deep-focus':   {base:'#0c0c0f',fields:['#24232e','#15151b','#34323f'],ink:'#b9b4c9'},
  'classic-lofi': {base:'#130f18',fields:['#3f2b48','#22192a','#6b4058'],ink:'#e7b3c4'}
};
const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const rgba=(c,a=1)=>`rgba(${c.map(Math.round).join(',')},${a})`;
const lerp=(a,b,t)=>a+(b-a)*t;

export function atmosphere(canvas,read) {
  const g=canvas.getContext('2d',{alpha:false});
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  let w=0,h=0,last=0,raf=0,pending=false,time=Math.random()*1000;
  let current=null,from=null,blend=1;
  const drops=[],embers=[],flies=[];
  const rnd=(a,b)=>a+Math.random()*(b-a);

  function size(){
    const scale=.5;
    w=canvas.width=Math.max(2,Math.round(innerWidth*scale));
    h=canvas.height=Math.max(2,Math.round(innerHeight*scale));
  }
  function paletteFor(id){
    const p=palettes[id]??palettes['rain-desk'];
    return {base:hex(p.base),fields:p.fields.map(hex),ink:hex(p.ink)};
  }
  function colours(){
    if(blend>=1||!from) return current;
    const t=blend*blend*(3-2*blend);
    return {base:mix(from.base,current.base,t),fields:current.fields.map((f,i)=>mix(from.fields[i],f,t)),ink:mix(from.ink,current.ink,t)};
  }
  function fill(list,count,make){while(list.length<count)list.push(make());list.length=Math.min(list.length,count);}

  function frame(now){
    raf=0;
    const s=read(),dt=Math.min(.1,(now-(last||now))/1000);last=now;
    const pal=paletteFor(s.id);
    if(!current){current=pal;}
    else if(pal.base.join()!==current.base.join()){from=colours();current=pal;blend=0;}
    blend=Math.min(1,blend+dt/2.4);
    const speed=s.playing?1:.35;time+=dt*speed;
    const c=colours();

    g.fillStyle=rgba(c.base);g.fillRect(0,0,w,h);
    // Colour fields: slow Lissajous drift, very large radii, low alpha.
    const R=Math.max(w,h);
    const spots=[[.28,.32,.85,.7,.031,0],[.74,.62,.75,.6,.023,2.1],[.52,.95,.6,.42,.017,4.2]];
    spots.forEach(([x,y,r,a,f,ph],i)=>{
      const cx=w*(x+.08*Math.sin(time*f*6.283+ph)),cy=h*(y+.07*Math.cos(time*f*4.1+ph));
      const grad=g.createRadialGradient(cx,cy,0,cx,cy,R*r);
      const breath=s.playing?.9+.1*Math.sin(time*.4+i):.8;
      grad.addColorStop(0,rgba(c.fields[i],a*breath));grad.addColorStop(1,rgba(c.fields[i],0));
      g.fillStyle=grad;g.fillRect(0,0,w,h);
    });

    const L=s.layers;
    const amount=k=>L[k]?.on?Math.min(1,.25+L[k].volume):0;
    // Rain: fine, faint diagonal streaks.
    fill(drops,Math.round(110*amount('rain')*(.4+(L.rain?.intensity??.5))),()=>({x:rnd(0,w),y:rnd(-h,h),v:rnd(.8,1.2),l:rnd(5,11),a:rnd(.05,.14)}));
    if(drops.length){
      g.lineWidth=.6;g.lineCap='round';
      for(const d of drops){
        d.y+=d.v*h*.9*dt*speed;d.x-=d.v*h*.08*dt*speed;
        if(d.y>h){d.y=rnd(-30,-5);d.x=rnd(0,w*1.1);}
        g.strokeStyle=rgba(c.ink,d.a);g.beginPath();g.moveTo(d.x,d.y);g.lineTo(d.x+d.l*.09,d.y-d.l);g.stroke();
      }
    }
    // Fire: a handful of embers drifting up from the bottom edge.
    fill(embers,Math.round(22*amount('fire')),()=>({x:rnd(w*.2,w*.8),y:rnd(h*.6,h*1.1),v:rnd(.03,.08),p:rnd(0,6.3),r:rnd(.5,1.3)}));
    for(const e of embers){
      e.y-=e.v*h*dt*speed;e.x+=Math.sin(time*1.3+e.p)*.15;
      if(e.y<h*.25){e.y=h*rnd(1,1.1);e.x=rnd(w*.2,w*.8);}
      const life=Math.max(0,(e.y-h*.25)/(h*.75));
      g.fillStyle=rgba(c.ink,(.15+.35*life)*(.7+.3*Math.sin(time*7+e.p)));
      g.beginPath();g.arc(e.x,e.y,e.r,0,6.283);g.fill();
    }
    // Night insects: slow, blinking fireflies.
    fill(flies,Math.round(14*amount('night')),()=>({x:rnd(0,w),y:rnd(h*.35,h),p:rnd(0,6.3),f:rnd(.2,.5)}));
    for(const f of flies){
      f.x+=Math.sin(time*f.f+f.p)*.12;f.y+=Math.cos(time*f.f*.7+f.p)*.08;
      const a=Math.max(0,Math.sin(time*f.f*2+f.p))**3*.55;
      if(a<.01)continue;
      const gl=g.createRadialGradient(f.x,f.y,0,f.x,f.y,5);
      gl.addColorStop(0,rgba(c.ink,a));gl.addColorStop(1,rgba(c.ink,0));
      g.fillStyle=gl;g.fillRect(f.x-5,f.y-5,10,10);
    }
    // Ocean: one soft horizontal swell of light that rises and falls.
    if(amount('ocean')){
      const y=h*(.78+.03*Math.sin(time*.55)),band=h*.18;
      const gr=g.createLinearGradient(0,y-band,0,y+band);
      const a=.06*amount('ocean')*(.6+.4*Math.sin(time*.55));
      gr.addColorStop(0,rgba(c.ink,0));gr.addColorStop(.5,rgba(c.ink,a));gr.addColorStop(1,rgba(c.ink,0));
      g.fillStyle=gr;g.fillRect(0,y-band,w,band*2);
    }
    schedule();
  }
  function schedule(){
    if(raf||pending||document.hidden)return;
    if(reduce.matches){if(blend<1||!current)raf=requestAnimationFrame(frame);return;}
    // ~30 fps is plenty for drifting light.
    pending=true;
    setTimeout(()=>{pending=false;if(!raf&&!document.hidden)raf=requestAnimationFrame(frame);},33);
  }
  addEventListener('resize',()=>{size();schedule();});
  document.addEventListener('visibilitychange',schedule);
  size();raf=requestAnimationFrame(frame);
  return ()=>{if(reduce.matches){last=0;raf||(raf=requestAnimationFrame(frame));}};
}
export const inkFor=id=>(palettes[id]??palettes['rain-desk']).ink;

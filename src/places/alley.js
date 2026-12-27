import {rng} from '../audio/rng.js';
import {gradient,halo} from './seascape.js';
const {sin,cos,min,max,PI}=Math;
const clamp=u=>max(0,min(1,u));

const r=rng(3947);
const rain=Array.from({length:206},()=>({u:r(),v:r(),z:r(),phase:r()}));
function wetStreet(g,x,y,w,h,t){
  // Fine rain behind the glass. Occasional slower drops pick up the lamps.
  g.lineCap='round';g.lineWidth=1.22;
  g.beginPath();
  for(let i=1;i<206;i++){
    const p=rain[i],z=(p.v+t*(.51+p.z*.36))%1,d=p.z;
    const u=x+w*((p.u+.026*(1-z))%1),v=y+z*h;
    g.moveTo(u,v);g.lineTo(u-.4-d*.35,v+7+14*d);
  }
  g.strokeStyle='#b1cfe73b';g.stroke();
  for(let i=1;i<103;i++){
    const p=rain[205-i],d=p.phase,z=(p.u+t*.11*d**9)%1;
    const u=x+w*p.v+1.7*cos(z*37+i),v=y+h*z,r=.86+1.98*d;
    if(d>.8){
      g.strokeStyle=gradient(g,u,v-66,u,v,'#d8f7ff00','#a3cee94b');
      g.beginPath();g.moveTo(u+1,v-66);g.quadraticCurveTo(u-2,v-31,u,v);g.stroke();
    }
    g.fillStyle='#0b18235c';
    g.beginPath();g.ellipse(u,v,r*.75,r*1.24,.12,0,PI*2);g.fill();
    g.fillStyle=i%3?'#d8eeffae':'#ffd89fa0';
    g.beginPath();g.arc(u,v+r*.53,r*.54,0,PI*2);g.fill();
  }
  for(let i=1;i<82;i++){
    const {u,v:d,phase}=rain[i],p=(t*(.87+d*.33)+phase)%1;
    g.globalAlpha=.29*sin(PI*p);
    g.strokeStyle=i%2?'#ffd19e':'#add8ef';
    g.beginPath();g.ellipse(x+w*(.66-.08*d+(u-.5)*(.105+.45*d)),y+h*(.67+.32*d),
      .7+p*(3.1+7*d),.34+p*1.8,0,0,2*PI);g.stroke();
  }
  g.globalAlpha=1;
}

function passerby(g,x,y,tall,u){
  if(u<=0||u>=1)return;
  g.save();g.translate(x+(u-.5)*(tall?85:96),y+3*sin(PI*u));
  const step=sin(PI*12*u),fade=min(1,8*u,8-8*u);
  // Reflected colour breaks up on the wet paving stones.
  g.fillStyle='#ea6540';
  for(let i=1;i<29;i++){
    g.globalAlpha=fade*(.32-.01*i);
    g.fillRect(-5+3*sin(i*5+u*18),i*1.3,6+4*cos(i+u*34),1.4);
  }
  g.globalAlpha=fade*.85;
  g.fillStyle='#232738';g.beginPath();g.ellipse(0,0,9,1.8,0,0,PI*2);g.fill();
  g.lineWidth=2.7;g.lineCap='round';g.strokeStyle='#1c2432';
  for(const k of [-1,1]){
    g.beginPath();g.moveTo(k,-11);g.lineTo(k*(1+step*3.2),-.8-max(0,k*step));g.stroke();
  }
  g.translate(0,-22+.73*cos(24*PI*u));
  g.fillStyle=gradient(g,-6,0,5,1,'#493033','#1d2330','#362f36');
  g.fill(new Path2D('M0 -3Q5 -3 3 2Q6 6 6 14Q0 16 -7 13L-4 2Z'));
  g.rotate(.12);
  const shade=new Path2D('M-15 0Q-12 -8 0 -10Q11 -9 15 0Q9 -2 5 0Q0 -2 -5 0Q-10 -2 -15 0');
  g.fillStyle=gradient(g,-12,-9,8,1,'#ffa669','#c04025','#9f3127');g.fill(shade);
  g.strokeStyle='#ffd08a85';g.lineWidth=.75;
  g.beginPath();g.moveTo(-12,-3);g.quadraticCurveTo(-9,-8,0,-10);g.lineTo(0,-11);g.stroke();
  g.restore();
}

// Reed bundles keep their individual colour, fibres and binding as the rail moves.
// Make this once at painting scale. Only the exposed portion is composited per frame.
function weave(){
  const mat=Object.assign(document.createElement('canvas'),{width:710,height:688});
  const g=mat.getContext('2d'),w=mat.width,h=mat.height;
  const grain=rng(413);
  const reed=['#62351d','#4c2b1c','#713d23','#683823','#56311e','#663924','#482719'];
  g.fillStyle='#26181672';g.fillRect(0,0,w,h);
  for(let j=0,v=h-15;v>0;j++){
    const size=4+grain()*3.2;
    g.save();g.translate(0,v);g.transform(1,(grain()-.5)/w,0,1,0,0);
    g.fillStyle=reed[Math.floor(grain()*reed.length)]+'ae';
    g.fillRect(0,-size,w,size-.65);
    g.fillStyle='#170f12a8';g.fillRect(0,-size,w,1.2);
    g.fillStyle='#efad644a';g.fillRect(0,-1.9,w,.76);
    for(let i=0;i<84;i++){
      g.fillStyle=i%3?'#190e1432':'#ffd59b39';
      g.fillRect(grain()*w,-1-grain()*(size-1),1+20*grain()**3,.45+grain());
    }
    // A narrow twist of dark hemp binds the reeds at each end and across the middle.
    for(const a of [.058,.082,.307,.53,.756,.918,.942]){
      const x=a*w+sin(j*.41+a*40)*.55;
      g.fillStyle='#231417ed';g.fillRect(x-2,-size-1,4.7,size+1);
      g.fillStyle='#925b36b6';g.fillRect(x-.6,-size,1.5,size-.7);
      g.fillStyle='#d4915677';g.fillRect(x,-size,2.2,1.3);
    }
    g.restore();v-=size;
  }
  g.fillStyle=gradient(g,0,h-17,0,h,'#251411','#6a371f','#442519','#241516');
  g.fillRect(0,h-17,w,17);
  g.fillStyle='#e69a5966';g.fillRect(0,h-14,w,.95);
  for(let j=0;j<330;j++){
    g.fillStyle=j%4?'#150d0f42':'#db8a4b4d';
    g.fillRect(w*grain(),h-16+grain()*14,grain()*23,grain()*1.8);
  }
  g.fillStyle=gradient(g,0,0,w,0,'#100c11ae','#2b17183a','#371d211f','#ffac5122','#130b1174');
  g.fillRect(0,0,w,h);
  return mat;
}

function cord(g,x,y,scale,sway){
  g.save();g.translate(x,y-3);g.rotate(sway);g.scale(scale,scale);
  g.fillStyle='#201617';g.fillRect(-3,-9,6,42);
  g.fillStyle='#9e4228';g.fillRect(-2,-9,3.9,43);
  g.fillStyle='#e6905a';g.fillRect(.7,-10,.95,39);
  g.fillStyle='#5d201889';
  for(let i=0;i<13;i++)g.fillRect(-1.7,-8+3*i,3,.96);
  g.fillStyle='#dfa663';g.fillRect(-3.4,-8,6.8,3.5);
  g.translate(0,41);
  g.beginPath();g.arc(0,1,12,0,PI*2);
  g.strokeStyle='#211414';g.lineWidth=6.8;g.stroke();
  g.strokeStyle=gradient(g,-9,-8,8,11,'#71411c','#d59750','#8b4c23','#ce9256','#ffdd90');g.lineWidth=4.5;g.stroke();
  g.strokeStyle='#ffe6a18e';g.lineWidth=1;g.stroke();
  g.fillStyle='#702415';g.fillRect(-3.5,-17,7,10);
  g.fillStyle='#d8663b';g.fillRect(-1.8,-16,3.6,8);
  g.restore();
}

export function alley({cue,hint,onTouch,value}){
  const mat=weave();
  // The glass ends at the actual contours of the props, inside their larger touch targets.
  const glass={
    Wide:new Path2D('M432 0H1141V645H562V624Q562 610 549 606L506 595H432Z'),
    Tall:new Path2D('M181 505H679V991L665 990L661 1023H296V1011Q296 1000 286 998L254 988L181 989Z')
  };
  let lift=value,hand,cross=-Infinity;
  function travel(c){
    const [,a,,b]=c.window;
    const high=max(a,-c.y/c.s)+18;
    const range=b-high;
    return {high,range,y:b-range*lift};
  }
  function raise(to,f,sound=true){
    const next=clamp(to);
    if(next===lift)return;
    if(sound)cue('slats',.57);
    if(next>.963&&lift<=.963&&f.t-cross>16&&sound&&f.playing&&!f.reduced)cross=f.t;
    lift=next;onTouch(next);
  }
  function key(k,c,f){
    const v={ArrowUp:lift+.08,ArrowDown:lift-.08,End:1,Home:0}[k];
    if(v===undefined)return false;
    raise(v,f);return true;
  }
  function input(action,x,y,c,f){
    const rail=travel(c);
    if(action==='key')return raise(lift>.5?0:1,f);
    if(action==='down')hand={y,lift};
    if(!hand)return;
    if(action==='move'){
      const dy=hand.y-y;
      if(!hand.moved&&Math.abs(dy)*c.s<3)return false;
      hand.moved=true;
      // A pull from near the bottom still reaches the sill with a finger on screen.
      const end=dy>0?1:0;
      const screenEnd=dy>0?rail.high:min(c.window[3],(c.height-c.y-14)/c.s);
      const run=min(rail.range*Math.abs(end-hand.lift),max(12,Math.abs(hand.y-screenEnd)));
      const progress=run?clamp(Math.abs(dy)/run):1;
      raise(hand.lift+(end-hand.lift)*progress,f);
    }else if(action==='up'||action==='cancel'){
      if(action==='cancel')raise(hand.lift,f,false);
      else if(!hand.moved&&f.tap)raise(Math.abs(rail.y-y)<65?+(lift<=.5):1-(y-rail.high)/rail.range,f);
      hint(lift>.94?'卷帘已升起':lift<.06?'卷帘已放下':'卷帘停在手边');
      hand=null;
    }
  }
  function draw(g,c,f){
    const [l,a,r,b]=c.window,w=r-l,h=b-a,t=f.reduced?0:f.t;
    const tall=c.format==='Tall',rail=travel(c),scale=tall?.84:1;
    g.save();g.clip(glass[c.format]);
    const [x,y]=tall?[506,865]:[906,422];
    if(lift>.9&&!f.reduced)passerby(g,x,y,tall,(t-cross-.68)/4.05);
    wetStreet(g,l,a,w,h,t);
    halo(g,tall?322:633,tall?789:340,tall?94:139,'#ff9035',.11+.075*sin(t*.69));
    const drop=rail.y-a;
    g.fillStyle=gradient(g,0,rail.y,0,rail.y+21,'#120d16a2','#190c1300');
    g.fillRect(l,rail.y,w,21);
    g.drawImage(mat,0,mat.height-drop/scale,mat.width,drop/scale,l,a,w,drop);
    g.fillStyle=gradient(g,0,a,0,a+49,'#180f15a3','#1f161900');
    g.fillRect(l,a,w,49);
    g.restore();
    const dark=1-lift;
    halo(g,tall?810:1429,tall?762:279,273,'#ff8b2f',.045+dark*.165);
    cord(g,l+w*.82,rail.y,scale,f.held||f.reduced?0:.048*sin(t*1.4));
  }
  return {label:'上下拉动卷帘听雨',key,input,draw,duration:0};
}

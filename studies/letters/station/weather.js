import {sin,cos,PI,abs,max,min,floor,sqrt,clamp,lerp,rng} from '../atelier.js';
const rest=.012,gravity=9.81;
export function breeze(t){
  const i=floor((t+5)/17),r=rng(41171+i);
  const a=t-17*i-r(2.45,6.95);
  const pulse=(u,len)=>abs(u)>len?0:.5+.5*cos(PI*u/len);
  return .22+.083*sin(.81*t)+.04*cos(1.61*t)+r(.38,.69)*pulse(a,2.69)+.11*pulse(a-3.35,1.46);
}

export function tabletTip(L,pose){
  const {angle:a,lift}=pose,[x,y,s]=L.board;
  const u=51*s*(1-.04*lift),v=303*s*(1-.076*lift);
  return [x+u*cos(a)-v*sin(a),y+v*cos(a)+u*sin(a)];
}
// Independent streams. A visitor can affect water already on the plaque,
// but never consumes the random numbers that govern the valley and roof.
export function weather(layout,notify=()=>{},seed=76073){
  let L=layout,t=0,held=false,bead=.81,nextBead=4.4;
  const pose={angle:rest,omega:0,lift:0,speed:0};
  const taps=rng(seed+91),roof=rng(seed+407);
  const rivets=[.028,.195,.313,.508,.782,.96].map((u,i)=>({
    u,at:[2.15,.88,4.71,1.23,3.46,2.89][i],start:-roof(.13,3),next:roof.seed()
  }));
  const falls=[],rings=[];
  function position(pin){
    const d=lerp(L.roofD+1,min(L.hy/L.roofY-5,(L.H-L.hy-11)/L.eye),pin.u);
    return {d,x:L.vx+L.eave*d,y:L.hy-L.roofY*d};
  }
  function detach(){
    if(bead<.15)return;
    // A bead slips along the varnish before it leaves the lower corner.
    const [x,y]=tabletTip(L,pose),s=L.board[2];
    const reach=L.W*(.312+.032*L.q)-47*s;
    const time=sqrt(2*max(1,L.benchY+28*L.radio[2]-y)/(1650*s));
    const vx=min((-pose.omega*54+33)*s,max(26,(reach-x)/time));
    falls.push({x,y,vx,vy:13*s,acc:1650*s,size:bead*3.35*s,d:130*s,kind:'wood',born:t});
    bead=0;nextBead=t+taps(5,11);
  }
  function take(){held=true;pose.omega=pose.speed=0}
  function hold(angle){
    pose.angle=clamp(angle,-.76,.76);
    pose.lift=clamp(abs(pose.angle-rest)*1.21+.048,.04,.84);
  }
  function release(omega=0,flick=false,direction=-1){
    held=false;
    pose.omega=flick?3.62*direction:clamp(omega,-6.3,6.3);
    if(flick){pose.lift=.39;pose.speed=.76}
    if(bead>.3&&(abs(pose.omega)>1.84||pose.lift>.38))detach();
  }
  function settle(){
    held=false;Object.assign(pose,{angle:rest,omega:0,lift:0,speed:0});
  }
  function ripple(x,y,d,strength=1,kind='water'){
    if(rings.length>50)rings.shift();
    rings.push({x,y,d,strength,born:t,kind,life:kind==='water'?1.33:.29});
  }
  function updateTag(dt){
    if(held)return;
    if(abs(pose.angle-rest)+abs(pose.omega)+pose.lift+abs(pose.speed)<.0004){
      pose.angle=rest;pose.lift=pose.omega=pose.speed=0;return;
    }
    const old=pose.angle;
    pose.omega+=(-46*sin(old-rest)-(pose.lift>.001?2.13:5.42)*pose.omega)*dt;
    pose.angle=clamp(old+pose.omega*dt,-.79,.79);
    if(pose.lift>0||pose.speed>0){
      pose.speed-=15.4*dt;
      pose.lift+=pose.speed*dt;
      if(pose.lift<=0){
        const hit=-pose.speed;
        pose.lift=0;pose.speed=hit>2.65?.14*hit:0;pose.omega*=.78;
        if(hit>.91)notify('knock',L.board[0]/L.W,clamp(.15+.169*hit),t);
      }
    }
  }
  function step(dt,advance=true){
    updateTag(dt);
    if(!advance)return;
    t+=dt;
    const wind=breeze(t);
    if(t>nextBead)bead=min(1,bead+dt*.063*(.46+wind*1.3));
    if(bead>=1&&!held)detach();
    for(const pin of rivets){
      if(t<pin.at)continue;
      const pos=position(pin),r=rng(pin.next);
      falls.push({...pos,vx:-pos.d*(.018+.047*wind),vy:0,acc:gravity*pos.d,size:(.63+pos.d*.0068)*r(.74,1.19),
        ground:L.hy+L.eye*pos.d,kind:'water',born:t});
      pin.start=t;pin.at=t+r(2.91,8.53)/(1+.34*wind);pin.next=r.seed();
    }
    for(let j=falls.length-1;j>=0;j--){
      const p=falls[j];
      p.x+=p.vx*dt;p.y+=p.vy*dt+.5*p.acc*dt*dt;p.vy+=p.acc*dt;
      p.vx-=wind*p.d*dt*.061;
      if(p.kind==='wood'){
        const [x,y,s]=L.radio;
        const radio=abs(p.x-x)<119*s&&p.y<y-103*s;
        p.ground=radio?y-129*s:L.benchY+28*s;
        if(p.x>L.W*(.312+.032*L.q)-24*s){
          p.ground=L.H*.944;
          p.kind='water';p.d=(p.ground-L.hy)/L.eye;
        }
      }
      if(p.y>=p.ground){
        falls.splice(j,1);
        if(p.x<0||p.x>=L.W||p.ground>L.H)continue;
        const strength=clamp(.18+.88*p.size/2.9);
        ripple(p.x,p.ground,p.d,strength,p.kind);
        // d is the projected size of one metre at the drop's depth.
        const distance=p.kind==='water'?Math.hypot(L.focus/p.d,L.eye,(p.x-L.W*.5)/p.d):.92;
        notify(p.kind,p.x/L.W,strength,t,distance);
      }
    }
    for(let i=rings.length-1;i>=0;i--)if(t-rings[i].born>rings[i].life)rings.splice(i,1);
  }
  function tick(seconds,advance=true){
    const count=Math.ceil(seconds*120);
    for(let n=0;n<count;n++)step(seconds/count,advance);
  }
  return {pose,get t(){return t},get bead(){return bead},get held(){return held},
    get moving(){return held||pose.angle!==rest||pose.lift!==0||pose.omega!==0},
    falls,rings,rivets,position,tick,take,hold,release,settle,ripple,
    resize(l){L=l;settle();rings.length=0;falls.length=0}};
}

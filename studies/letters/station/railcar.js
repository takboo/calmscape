import {sin,cos,abs,clamp,smooth,min,max,lerp,rng,ink,haze,ellipse,grad,poly,line,clip} from '../atelier.js';
import {way,beacon} from './iron.js';
import {carLength,axles} from './timetable.js';
import {nose} from './cab.js';

const r=rng(733);
const shimmer=Array.from({length:156},()=>[r(),r(-1,1),r(1.8,18),r(.084,.52)]);
function shine(g,L,road,st,lens,t){
  const {p}=road,{z,lamps,beam}=st,{W,H,u,k,hy,edge,vx,eye}=L;
  if(!lamps||z<-carLength+.39)return;
  const d=lens/max(1,z);
  const spread=clamp(1-abs(z-4)/39);
  const [x0,y0]=p(0,d,1.41);
  const mu=lamps*clamp(beam)*smooth((z-.8)/4);
  if(mu>0){
    haze(g,x0,y0,2.15*d+56*u,1.39*d+21*u,'#ffcc6d',.41*mu,.5);
    for(const s of [-.5335,.5335]){
      const f=lens/max(2,z-4.7),[x,y]=p(s,f);
      haze(g,x,y,22*k+.36*d,54*k+.4*d,'#ffac3a',mu*.64,.31,-.84);
      const n=road.near;
      if(f<n*1.1){
        const a=clamp(f*1.35,18*u,n);
        poly(g,road.strip(s-.031,s+.024,.001,.002,max(16*u,d),max(d,a)) ,ink('#fff8b0',0,mu*.89));
        ellipse(g,x,y,4*k,1.7*k,ink('#fffbd5',0,mu));
      }
    }
  }
  if(!spread)return;
  // Broken gold on the wet flagstones. Reflected light follows the head
  // and then the windows, never a horizontal screen-space wipe.
  const at=lens/max(1.78,z+2);
  const x=vx+(edge-.22)*at,y=hy+at*eye;
  g.save();clip(g,[vx+(edge-.97)*64*u,hy+eye*64*u,vx+edge*64*u,hy+eye*64*u,
    vx+edge*(H-hy)/eye,H,W*.31,H,W*.31,H*.62]);
  const alpha=spread*lamps*clamp((z+carLength-1.7)/6)*(.55+.36*mu);
  haze(g,x,y,.51*at,1.27*at,'#ffc768',.51*alpha,.61,-.36);
  for(const [f,o,w,a] of shimmer){
    const D=at*(.51+1.64*f),Y=hy+eye*D;
    if(Y>=H||D<61*u)continue;
    const X=vx+D*(edge-.21+.24*o);
    ellipse(g,X,Y,w*k,.59*k,ink('#ffe590',0,a*alpha*(.8+.19*sin(6*t+f*61))),-.024);
  }
  if(st.doors>0){
    const d=lens/(z+2.42),x=vx+(edge-.11)*d,y=hy+eye*d;
    haze(g,x,y,d*.69,d*.402,'#ffc477',.78*st.doors,.47,-.35);
    for(const [f,o,w,a] of shimmer.slice(0,47)){
      ellipse(g,x+.26*d*o,y+.39*d*(f-.4),w*.52*k,k*.47,ink('#ffe89f',0,a*st.doors));
    }
  }
  g.restore();
}
function castShadow(g,L,road,z,lens,a){
  const begin=lens/max(.55,z+carLength);
  const end=min(road.near,lens/max(.55,z-.35));
  if(end<begin)return;
  poly(g,road.strip(-1.42,1.45,-.02,-.05,begin,end),ink('#061827',0,a*.56));
  poly(g,road.strip(-1.12,1.07,-.04,-.04,begin,end),ink('#071521',0,a*.68));
}

// The car body is rigid. Interpolate in world space along the chord of the
// curve, then project each point. Clip the portion behind the seat.
function flank(g,L,road,lens,st,t,s,print){
  const {z,speed,doors}=st,{p}=road;
  const near=max(0,.326-z),far=min(carLength,70-z);
  if(near>=far)return;
  const d=l=>lens/max(.325,z+l),u=1.306*s;
  const A=(p(0,d(0))[0]-L.vx)/d(0),B=(p(0,d(carLength))[0]-L.vx)/d(carLength);
  function side(l,y,o=0){
    const k=d(l);
    y-=max(0,y-3.33)*smooth((.94-l)/.94);
    return [L.vx+(lerp(A,B,l/carLength)+u+s*o)*k,L.hy+(L.rail-y)*k];
  }
  const a=side(near,1),b=side(far,1);
  if((a[0]-b[0])*s>=0)return;
  const green=print?'#195860':'#245744',cream=print?'#d1c9a4':'#e7ce9a',dark='#122633';
  function panel(l,m,y,h,c,o=0){
    l=max(l,near);m=min(m,far);if(m<=l)return;
    const q=side(l,y,o),b=side(m,y,o);
    if(q[0]>L.W+32&&b[0]>L.W+32)return;
    if(h>3.33&&l<.94&&m>.94){
      poly(g,[...q,...side(.94,y,o),...b,...side(m,h,o),...side(.94,h,o),...side(l,h,o)],c);
    }else poly(g,[...q,...b,...side(m,h,o),...side(l,h,o)],c);
  }
  panel(0,carLength,.19,.91,'#0c1721',-.2);
  for(const j of axles){
    if(j<near-.5||j>far+.5)continue;
    const [x,y]=side(j,.385,-.15),k=d(j);
    const width=max(.003,abs(side(j-.33,0,-.15)[0]-side(j+.33,0,-.15)[0])*.52);
    ellipse(g,x,y,width,.385*k,'#111b24');
    ellipse(g,x,y,width*.71,.282*k,'#394346');
    ellipse(g,x,y,width*.42,.174*k,'#142934');
    ellipse(g,x,y,width*.23,.098*k,'#7a7260');
  }
  for(const j of [1.08,12.69]){
    panel(j,j+3.83,.37,.58,'#263738',-.092);
    panel(j,j+3.83,.49,.525,'#877e65',-.088);
  }
  for(const [y,h,c,o] of [[.64,3.33,cream,0],[.64,1.84,green,.002],[.64,.86,dark,.003],[.81,.827,'#927553',.006],[1.1,1.139,'#cdac70',.004],[1.73,1.792,'#de9040',.003],[1.792,1.858,'#ffe6a8',.003],[3.27,3.364,'#142933',.012],[3.324,3.46,'#455956',-.025],[3.413,3.502,'#283a3e',-.077]]){
    panel(0,carLength,y,h,c,o);
  }
  // Enameled panels take both a cool reflection of the platform and a thin
  // strip of reflected sky. Staggering keeps the seams clear of the doors.
  panel(0,carLength,.935,1.027,'#0a192635');
  panel(0,carLength,1.159,1.319,'#17344046');
  panel(0,carLength,1.572,1.69,'#88aa8c25');
  for(let j=0;j<15;j++){
    const l=.08+j*1.235;
    panel(l,l+.032,3.375,3.451,'#132a2b9a',-.02);
    panel(l,l+.016,.886,1.735,'#0b273333');
  }
  function glass(l,m,lit){
    const mid=(l+m)*.5,k=d(mid),[X,Y]=side(mid,3.11);
    panel(l-.033,m+.033,1.948,3.134,'#ece1bb',.004);
    panel(l,m,1.98,3.111,dark,.008);
    panel(l+.065,m-.065,2.041,3.045,grad(g,X,Y,X,Y+k,'#986842',lit?'#edb768':'#8b8772',lit?'#e5c989':'#597675','#244346'),.01);
    panel(l+.067,m-.067,2.907,2.966,lit?'#ffe8aa':'#cdd3b8',.011);
    panel(l+.151,l+.174,2.048,3.044,'#50483e',.012);
    panel(l+.15,m-.15,2.08,2.25,'#1c353b92',.014);
    if(k>67&&m>near+.09){
      const nearEdge=max(near,l+.073),farEdge=min(m-.073,far);
      if(farEdge>nearEdge){
        const corner=(l,y)=>side(l,y,.011);
        g.save();clip(g,[...corner(nearEdge,2.045),...corner(nearEdge,3.05),...corner(farEdge,3.05),...corner(farEdge,2.045)]);
        // Dark, reflected cedars and the station lamp in the moving glass.
        for(let n=0;n<12;n++){
          const a=l+.11+n*(m-l)/12;
          if(a<near-.03||a>far+.03)continue;
          const f=.5+.5*sin(2.81*(z+a))*.69+.24*cos(18.04*a);
          const h=2.327+.051*sin(a*21)+.32*f;
          poly(g,[...corner(a-.14,2.02),...corner(a-.052,h-.1),...corner(a-.085,h-.16),
            ...corner(a,h),...corner(a+.11,h-.25),...corner(a+.043,h-.19),...corner(a+.163,2.039)],'#183f4748');
        }
        for(const light of [2.21,4.95,8.78]){
          const [x,y]=corner(light-z,2.61);
          haze(g,x,y,.163*k,.301*k,'#ffbc64',.58,.25);
          ellipse(g,x,y,.022*k,.053*k,'#ffdf988d');
        }
        poly(g,[...corner(l+.02,3.17),...corner(l+.35,3.17),...corner(l+.91,2),...corner(l+.71,2)],'#fff4d123');
        for(let j=1;j<54;j++){
          const a=nearEdge+(farEdge-nearEdge)*(.5+.49*cos(5.18*j+l));
          const [X,Y]=corner(a,2.059+.968*((j*.2769+l)%1));
          const k=d(a);
          ellipse(g,X,Y,max(.17,.0014*k),.0038*k,'#fff3c37d');
          if(!(j%6))line(g,[X,Y,X-.003*k,Y+.05*k],'#dae1cb7a',.0017*k);
        }
        g.restore();
      }
    }
    panel(l,m,2.694,2.728,'#2e3940',.015);
    if(k>76){
      for(let h=l+.23;h<m-.1;h+=.39){
        const [x,y]=side(h,2.896,.013),w=abs(x-side(h+.09,2.897,.013)[0]);
        const swing=.015*sin(4.5*t+h)*clamp(speed*.31);
        line(g,[x,y,x+swing*k,y+.139*k],'#554739',max(.35,.009*k));
        g.beginPath();g.ellipse(x+swing*k,y+.167*k,w*.41,.037*k,0,0,Math.PI*2);
        g.lineWidth=max(.4,.009*k);g.strokeStyle='#ffe0a0';g.stroke();
      }
      panel(l+.24,l+.305,2.28,2.88,'#f3efc839',.02);
    }
  }
  for(const [l,m] of [[.24,1.29],[3.7,5.21],[5.4,6.91],[7.09,8.57],[8.75,10.26],[10.45,11.96],[12.15,13.65],[16.1,17.3]]){
    if(l>far||m<near)continue;
    glass(l,m,l>2&&l<16);
    panel(l-.106,l-.09,.88,3.28,'#443d364d',.014);
    panel(l,m,3.16,3.193,'#ffedbb',.009);
  }
  for(const l of [1.54,13.95]){
    const m=l+1.79,h=(l+m)*.5;
    panel(l-.036,m+.036,.763,3.25,'#142833',.008);
    panel(l,m,.806,3.19,'#7c593f',.01);
    panel(l+.17,m-.23,1.27,3.1,'#d19b5e',.013);
    panel(l+.17,m-.23,1.53,2.67,'#405152',.013);
    panel(l+.39,m-.27,2.84,3.051,'#ffe9ac',.015);
    panel(l,m,.897,1.29,'#1a2c33',.014);
    for(let j=0;j<3;j++)panel(l,m,.845+.1*j,.871+.1*j,'#e4bb78',.019);
    if(doors>0){
      panel(h-.035,h+.002,1.29,2.97,'#d1a770',.012);
      panel(h-.42,h+.47,2.97,3.09,'#ffeba6',.013);
    }
    const open=s<0?doors:0;
    for(const direction of [-1,1]){
      const off=.844*direction*open;
      const x=direction<0?l:h+.014,y=direction<0?h-.014:m;
      const A=max(l,x+off),B=min(m,y+off);
      panel(A,B,.857,3.173,cream,.02);panel(A,B,.856,1.843,green,.021);
      panel(A,B,1.778,1.832,'#f4d797',.024);
      panel(max(l,x+.11+off),min(m,y-.11+off),1.958,2.973,dark,.025);
      panel(max(l,x+.17+off),min(m,y-.17+off),2.036,2.895,'#786f55',.027);
      panel(max(l,x+.17+off),min(m,y-.17+off),2.721,2.801,'#d6b482',.027);
      const hand=(direction<0?y-.11:x+.08)+off;
      if(hand>l&&hand<m)panel(hand,hand+.034,1.32,1.67,'#ddc48d',.032);
    }
    panel(l-.08,m+.08,.791,.861,'#b3a27e',.036);
    panel(l-.08,m+.08,.782,.805,'#ffe4a9',.037);
  }
  for(const l of [4.04,12.41,16.64]){
    for(let j=0;j<6;j++)panel(l,l+.46,1.285+.052*j,1.31+.052*j,'#193737',.012);
  }
  for(const [l,h] of [[.16,3.24],[1.378,3.1],[3.51,3.11],[13.78,3.1],[16,3.11],[17.49,3.23]]){
    panel(l,l+.035,.816,h,'#0f2d33a0',.016);panel(l+.035,l+.052,.816,h,'#ffdf9977',.016);
    for(let j=0;j<6;j++)panel(l-.061,l-.041,.923+.153*j,.942+.153*j,'#cfa6799a',.019);
  }
  if(z<-.35){
    const [x,y]=side(carLength-.106,1.5,.012),w=d(carLength-.106);
    if(x<L.W+60&&z+carLength>.56){
      ellipse(g,x,y,.034*w,.088*w,'#4e2227');ellipse(g,x,y,.023*w,.065*w,'#ff3c26');
      haze(g,x,y,.27*w,.3*w,'#ff5432',.79,.2);
      haze(g,x-.18*w,y+1.51*w,.28*w,.85*w,'#d84b27',.19,.21,-.31);
    }
  }
  // Warm strips from the station lamp move along the travelling sheet metal.
  for(const off of [1.35,2.07,4.69,5.87,10.27]){
    panel(off-z,off-z+.075,.89,3.29,'#ffcd8021',.025);
    panel(off-z+.08,off-z+.39,.89,3.29,'#ffda9b13',.025);
  }
}

export function train(g,L,state,t,print){
  const st=state;
  if(!st){beacon(g,L);return}
  const {z,speed,clear,lamps,mist,beam}=st;
  const road=way(L),lens=1072*L.u,d=lens/max(.35,z);
  const before=z>lens/((L.q>.52?93:96)*L.u);
  if(!before)beacon(g,L,clear);
  if(lamps>0&&z+carLength>.324){
    castShadow(g,L,road,z,lens,mist);shine(g,L,road,st,lens,t);
    const [x,y]=road.p(0,d);
    g.save();g.globalAlpha=mist;
    if(mist>.002){
      flank(g,L,road,lens,st,t,1,print);flank(g,L,road,lens,st,t,-1,print);
      if(z>.35&&x-1.67*d<L.W){
        const bob=.005*clamp(speed/2)*sin(z*6.17);
        nose(g,x,y+bob*d,d,t,beam,print);
      }
    }
    g.restore();
    if(mist<1&&x<L.W){
      for(const s of [-1,1]){
        haze(g,x+s*.98*d,y-1.44*d,d*1.32,d,'#ffd36a',lamps*(1-mist)*.92,.4);
        ellipse(g,x+s*.98*d,y-1.44*d,.145*d,.145*d,ink('#fffad4',0,lamps*(1-mist)));
      }
    }
  }
  if(before)beacon(g,L,clear);
}

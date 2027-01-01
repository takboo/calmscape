import {rng} from '../../src/audio/rng.js';
import {burst,mode} from '../letters/rain.js';
import {shipPitch} from '../letters/foley.js';
const sr=24000;
const {round,PI,sin,cos,exp,sqrt,max,min}=Math;
// The two reeds in station/rail-audio.js at nominal pressure. Keep their
// little intonation difference. Neither the rail nor its whistle is retuned.
export const reeds=[323.1,405.8];
export function pitch(semi){
  const pc=(semi%12+12)%12;
  return pc===4?reeds[1]*2**((semi-4)/12):reeds[0]*2**(semi/12);
}

// Damped oscillators with a slow and a fast polarisation. One hammer
// excites both; the faster loss leaves the quiet, slightly moving unison.
function ring(a,f,v,tau,phase,delay=0,attack=.013){
  if(f>9050)return;
  const w=2*PI*f/sr,d=exp(-1/(sr*tau)),q=2*cos(w)*d,g=d*d;
  let y=v*sin(phase),z=v*sin(phase-w)/d;
  const start=round(sr*delay),end=min(a.length,start+round(sr*tau*9)),up=1-exp(-1/(sr*attack));
  let env=0;
  for(let i=start;i<end;i++){env+=up*(1-env);a[i]+=env*y;const k=q*y-g*z;z=y;y=k}
}
// Steel would hold these upper partials far longer. Here a soft nail sets
// the string moving, and the pad of the finger draws it up to pitch. The
// slide belongs to the string only. Its sympathetic neighbours stay put.
function string(a,f,r,pearl){
  const low=max(0,min(1,(346-f)/270));
  const life=pearl?1.05:1.024+low*.68;
  const release=exp(-1/(life*sr)),press=exp(-1/((pearl?.029:.171)*sr));
  const attack=1-exp(-1/((pearl?.006:.0024)*sr));
  let env=0,v=pearl?.56:.528,phi=0,bend=pearl?.008:-.0052-.014*low;
  for(let i=0;i<a.length;i++){
    env+=attack*(v-env);
    a[i]+=env*sin(phi);
    phi+=2*PI*f/sr*(1+bend);
    v*=release;bend*=press;
  }
  if(pearl){
    ring(a,f*.5,.15,.6,.61,.021,.019);
    ring(a,f*1.0016,.204,1.81,1.31,.018,.041);
    ring(a,f*2.0006,.34,.48,.88,.001,.008);
    ring(a,f*3.0011,.126,.201,1.15,.001,.008);
    ring(a,f*4.007,.082,.185,.23,.002,.005);
    ring(a,f*2.006,.112,1.36,1.04,.037,.055);
    mode(a,sr,.002,.87*f,.09,.034,.11);
  }else{
    ring(a,f*.9989,.142,1.938,.114,.081,.062);
    const pos=r.range(.133,.208);
    for(let j=2;j<=19;j++){
      const base=f*j*sqrt(1+.000058*(j*j-1));
      const amp=sin(PI*pos*j)*(.76+.26*low)/j**1.18;
      const theta=r.range(-.23,.39)+.451*j;
      ring(a,base,amp,life/(.55+.087*j*j),theta,.001,.0024);
      ring(a,base*1.0013,amp*.69,.176/j,theta+.34,.0007,.0011);
      ring(a,base*.9965,amp*.58,.1/j,theta+.66,.003,.0016);
    }
    ring(a,2*f,.102,.74,1.69,.014,.012);
    ring(a,3*f,.115,.358,.415,.005,.0038);
    ring(a,4*f,.076,.229,2.27,.002,.0016);
    for(const [hz,g] of [[96,.065],[173,.054],[359,.027],[683,.022]])
      mode(a,sr,.001,hz,g,.045,-.008);
    burst(a,sr,r,0,.384,2981,.017,.0009);burst(a,sr,r,.006,.32,1030,.023,.002);
  }
  return a;
}
// A long bow has to change direction. Vary the pressure and the speed
// together, with a small release of the hair at each change. The reed
// takes a single breath and comes up to pitch rather more slowly.
function sustain(a,f,r,bow){
  const rate=bow?r.range(4.39,5.08):r.range(.75,1.32),phase=r.range(0,6);
  const w=2*PI*f/sr,turn=r.range(3.4,4.3);
  let phi=0,wind=0,hiss=0,draw=0,step=w,amp=0,force=0;
  for(let i=0;i<a.length;i++){
    if(!(i%64)){
      const t=i/sr;
      const breath=1-exp(-t/(bow?.36:.81)),age=exp(-t/(bow?10.98:9.3));
      const vibrato=sin(2*PI*rate*t+phase+.28*sin(1.83*t));
      const wheel=sin(PI*(t+.093)/turn);
      const pressure=bow?.73+.27*min(1,7*wheel*wheel):.84+.16*sin(t*.96+phase);
      force=breath*age*pressure;
      step=w*(1-(bow?.011:.018)*exp(-t/.18)+breath*(bow?.00233:.00184)*vibrato+.00113*sin(2.41*t));
    }
    amp+=.0043*(force-amp);
    hiss+=.39*(r()-.5-hiss);wind+=.09*(hiss-wind);
    draw+=.033*(wind-draw);
    const u=sin(phi),v=cos(phi),side=2*u*v;
    const body=bow?.421*u+.251*side+.13*u*(3-4*u*u)+.052*side*(2-4*u*u):.49*u+.093*side+.046*u*(3-4*u*u);
    a[i]+=amp*(body+(bow?.044:.074)*(hiss-wind)+.07*(wind-draw));
    phi+=step;
  }
  ring(a,f*(bow?1.00121:.9978),bow?.097:.141,5.6,.3,.01,.71);
  if(bow)ring(a,f*3.998,.06,2.94,1.4,.03,.146);
  else ring(a,f*1.999,.076,6.6,1.83,.4,1.56);
}

// All partials are made on this visit. No instrument bank, recorded
// impulse response or one-shot from the original records is needed.
function roomVoice(note,part,f,r){
  const a=new Float32Array(sr*(part==='reed'?15:part==='bow'?12:9));
  if(part==='reed'||part==='bow')sustain(a,f,r,part==='bow');
  else if(part==='tine'){
    // A pickup hears both sides of the vibrating metal tongue.
    const low=max(0,min(1,-note/24)),life=1.98+.78*low;
    ring(a,f,.68,life,.3,.001,.009);
    ring(a,f*1.00127,.16,life*1.5,.69,.004,.071);
    ring(a,f*2.002,.29,life*.54,1.18,.002,.004);
    ring(a,f*3.013,.128,.45,.91,0,.0037);
    ring(a,f*5.976,.063,.113,.24,0,.0024);
    ring(a,f*7.039,.031,.075,.59,.001,.0019);
    burst(a,sr,r,0,.087,813,.022);
  }else if(part==='nylon'){
    const finger=r.range(.17,.24);
    const life=1.126+.53*max(0,-note/24);
    for(let j=1;j<=16;j++){
      const hz=f*j*sqrt(1+.000021*(j*j-1)),v=1.22*sin(PI*j*finger)/j**1.38;
      const tau=life/(.87+.132*j+.024*j*j);
      ring(a,hz,v,tau,.17*j,0,.0021);
      ring(a,hz*.99823,v*.27,tau*.77,.46*j,.006,.007);
    }
    for(const hz of [104,212,426])mode(a,sr,.0006,hz,.071,.063,-.027);
    burst(a,sr,r,0,.179,1160,.021);burst(a,sr,r,.001,.247,3250,.008);
  }else if(part==='wood'){
    ring(a,f,.83,.73,.41,0,.004);
    ring(a,f*3.971,.259,.22,1.23,.001,.0016);
    ring(a,f*9.16,.097,.042,1.7,0,.002);
    ring(a,f*.997,.17,1.06,.42,.01,.017);
    burst(a,sr,r,0,.21,827,.024);
  }else if(part==='glass'||part==='ash'||part==='stone'){
    const stone=part==='stone',glass=part==='glass';
    const tau=glass?2.14:stone?1.73:1.34;
    const top=glass?2.01:stone?2.396:2.982;
    ring(a,f,.59,tau,.33,.004,glass?.087:.009);
    ring(a,f+1.11,.249,tau*1.27,1.16,.01,glass?.071:.012);
    ring(a,f*top,stone?.162:.136,.48,.8,0,.007);
    ring(a,f*(glass?4.23:stone?4.01:5.53),.063,.185,2.46,0,.0031);
    if(stone){
      ring(a,f*.4996,.29,1.13,.28,.013,.029);
      burst(a,sr,r,.001,.148,1740,.028);
    }else if(!glass)burst(a,sr,r,0,.12,2480,.019);
  }else if(part==='upright'){
    // A quieter, slightly detuned pair of strings behind the bamboo.
    for(const [i,v] of [.64,.41,.209,.085,.076,.032,.021,.014].entries()){
      const j=i+1,hz=f*j*sqrt(1+.000179*(j*j-1)),p=r.range(0,.41)+.23*j;
      const tau=(1.51-.021*note)/(1+.25*i+.037*i*i);
      ring(a,hz*.9996,v*.78,tau,p,0,.0062);
      ring(a,hz*1.0038,v*.41,tau*.83,p+.76,.001,.0047);
      ring(a,hz,v*.27,.153/j,p,.002,.0026);
    }
    mode(a,sr,.0007,191,.036,.084,-.027);
    burst(a,sr,r,0,.114,1220,.021);
  }else throw Error('Unknown instrument '+part);
  return a;
}

// Gain, tone, attack and release of each player at the listening seat.
const voices={
  air:[.047,1360,.055,4.15],cup:[.104,3680,.004,1.35],
  silk:[.11,4050,.0017,1.35],pearl:[.095,3210,.004,1.35],
  tine:[.098,2630,.006,1.78],reed:[.096,1450,.065,3.5],
  glass:[.089,2950,.019,1.76],nylon:[.109,4120,.002,1.32],
  wood:[.089,2960,.003,1.19],bow:[.104,1880,.064,3.1],
  ash:[.091,2870,.006,1.67],stone:[.098,2470,.006,1.73],
  upright:[.105,2680,.005,1.72]
};
export function voicing(n){
  if(n.part==='felt')return [.108,1270+2700*n.v,.004+.021*min(1,max(0,-n.n/19)),1.35];
  return voices[n.part];
}
function prepare(note,part){
  const f=pitch(note),r=rng(731+note*113),bowl=part==='cup',air=part==='air';
  if(!air&&!bowl&&part!=='silk'&&part!=='pearl'&&part!=='felt'){
    const sea=['tine','reed','glass','nylon','wood'].includes(part);
    return roomVoice(note,part,sea?shipPitch*2**((note+17)/12):f,r);
  }
  const a=new Float32Array(sr*(air?22:11));
  if(part==='silk'||part==='pearl')return string(a,f,r,part==='pearl');
  if(air){
    for(const k of [-3.2,1.6,4.2,0]){
      const hz=f*2**(k/1200);
      ring(a,hz,.37,36,r.range(0,6),0,1.87);
      ring(a,2*hz,.132,12,r.range(0,6),0,1.03);
      ring(a,3.001*hz,.059,9,r.range(0,6),0,1.35);
    }
    return a;
  }
  if(bowl){
    // The second resonance takes its ratio from the tea cup in foley.js.
    for(const d of [0,1.77]){
      ring(a,917+d,.044,.19,0,.014,.003);
      ring(a,2311+d,.021,.089,0,.014,.003);
      ring(a,f+d,.382,1.57,r.range(.1,.46),0,.0065);
      ring(a,(f+d)*2311/917,.104,.44,r.range(.5,1.5),.006,.004);
      ring(a,f*4.16+d,.025,.22,r.range(0,4),.004,.0034);
      ring(a,f*.5+d*.25,.179,1.43,r.range(0,2),.009,.025);
    }
    burst(a,sr,r,.001,.10,1592,.021,.0022);
  }else{
    const bass=max(0,min(1,-note/24)),life=1.43+.94*bass;
    const stiff=.000088+.00023*(f/640)**1.63;
    const levels=[.83-bass*.27,.38+bass*.21,.148+bass*.14,.092,.045,.023,.011,.009,.002,.005,.004,.002];
    for(const [j,amp] of levels.entries()){
      const n=j+1,base=f*n*sqrt((1+stiff*n*n)/(1+stiff)),theta=r.range(-.32,.44)+j*.37;
      const t=life/(1+.29*j+.028*j*j);
      ring(a,base,.59*amp,t,theta,.001,.006+.004*bass);
      ring(a,base*1.00144,.26*amp,t*1.35,theta-.41,.0012,.008);
      ring(a,base*.99904,.18*amp,t*.94,theta+.74,0,.012);
      ring(a,base*1.00081,.34*amp,.104/(1+.18*j),theta+.22,.003,.0038);
    }
    for(const [hz,v] of [[84,.037],[131,.042],[341,.023]])mode(a,sr,.0008,hz,v,.041,-.006);
    burst(a,sr,r,0,.195,738,.034,.0018);burst(a,sr,r,.002,.066,2110,.014,.00092);
  }
  return a;
}
export function timbre(c,p,part){
  const a=prepare(p,part),pcm=c.createBuffer(1,a.length,sr);
  pcm.copyToChannel(a,0);
  return pcm;
}

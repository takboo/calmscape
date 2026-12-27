import {filter,gain,target} from '../nodes.js';
import {coloured} from './common.js';
// Each wave is one pre-computed automation curve: an accelerating build, a fast crest,
// then a long receding wash whose highs ("foam") lag the body. Size and distance act on
// separate static nodes so the sliders respond immediately instead of on the next wave.
const POINTS=256;
function waveCurves(rise,fall,height) {
  const total=rise+fall,peak=rise/total;
  const body=new Float32Array(POINTS),bright=new Float32Array(POINTS),foam=new Float32Array(POINTS);
  for(let i=0;i<POINTS;i++) {
    const x=i/(POINTS-1);
    if(x<peak) {
      const u=x/peak;
      body[i]=.16+(height-.16)*u**2.2;
      bright[i]=.08+.92*height*u**3;
      foam[i]=.04*u**4;
    } else {
      const v=(x-peak)/(1-peak),secs=v*fall;
      // Exponential tails re-normalised to land exactly on the trough (no step at the wave boundary).
      const tail=k=>(Math.exp(-v*k)-Math.exp(-k))/(1-Math.exp(-k));
      body[i]=.16+(height-.16)*tail(4.2);
      bright[i]=.08+.92*height*tail(7);
      foam[i]=height*(1-Math.exp(-secs/.35))*tail(3.2);
    }
  }
  // Start/end at the shared trough so consecutive waves join without a step.
  body[0]=body[POINTS-1]=.16;bright[0]=bright[POINTS-1]=.08;foam[0]=foam[POINTS-1]=0;
  return {body,bright,foam};
}
export function ocean(c,noise,dest,r) {
  const size=gain(c,1,dest),far=filter(c,'lowpass',5000);far.connect(size);
  const lp=filter(c,'lowpass',350),swell=gain(c,.16,far),wash=gain(c,0,far);
  noise.brown.connect(lp);noise.pink.connect(gain(c,.55,lp));lp.connect(swell);
  coloured(c,noise,'pink','highpass',1800,.707,wash,.16);
  const sweep=gain(c,0,lp.frequency);
  const base=new ConstantSourceNode(c,{offset:1});base.connect(sweep);base.start();
  let next=0;
  return {
    update(s,t,tau=.15){
      target(size.gain,.55+.9*s.size,t,tau);
      target(far.frequency,1800+6200*(1-s.distance),t,tau);
    },
    schedule(a,b){next=Math.max(next,a);while(next<b) {
      const rise=r.range(3,5),fall=r.range(5,9),height=r()<.2?r.range(.45,.7):r.range(.8,1);
      const {body,bright,foam}=waveCurves(rise,fall,height);
      for(const [param,curve,scale] of [[swell.gain,body,1],[sweep.gain,bright,3400],[wash.gain,foam,1]])
        param.setValueCurveAtTime(scale===1?curve:curve.map(v=>v*scale),next,rise+fall);
      next=Math.max(next,c.currentTime);
      next+=rise+fall+.002; // tiny gap: curves must not share a boundary instant
    }}
  };
}

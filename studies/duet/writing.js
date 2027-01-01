// Read the length of a stroke on the sand tray, not the number of pointer
// events. Two hands taking the same path at different speeds leave one tune.
// Only its notes and positions will be passed to the audio engine.
const pitches=[-12,-8,-5,-3,0,2,4,7,9,12];
const {max,min,round,hypot}=Math;
export function inscription(path,t){
  if(!path?.length)return null;
  const distances=[0];
  for(let i=2;i<path.length;i+=2){
    const d=hypot(path[i]-path[i-2],.47*(path[i+1]-path[i-1]));
    distances.push(distances.at(-1)+d);
  }
  const length=distances.at(-1),steps=min(8,round(length/.124));
  const tones=[];
  for(let i=0,j=0;i<=steps;i++){
    const d=i*length/max(1,steps);
    while(j<distances.length-1&&distances[j]<d)j++;
    const f=j?(d-distances[j-1])/(distances[j]-distances[j-1]||1):1;
    const value=k=>path[2*j+k]*f+path[max(0,2*j-2)+k]*(1-f);
    const u=value(0),v=value(1);
    const n=pitches[round((1-v)*(pitches.length-1))],x=round((u-.5)*130)/100;
    const last=tones.at(-1);
    // Longer spaces near a turn in the hand.
    const time=last?last.time+.58+min(1.07,.07*Math.abs(n-last.n)+.72*Math.abs(last.x-x)):0;
    tones.push({n,x,time});
  }
  return {t,tones};
}

// A timer can finish before the mixer has ever been started. Prime a short,
// synthesized media element on the timer gesture without waking the mixer's context.
export function timerChime() {
  let player;
  function build() {
    const rate=24000,frames=rate*3,bytes=new ArrayBuffer(44+frames*2),v=new DataView(bytes);
    const tag=(i,s)=>[...s].forEach((ch,j)=>v.setUint8(i+j,ch.charCodeAt(0)));
    tag(0,'RIFF');v.setUint32(4,bytes.byteLength-8,true);tag(8,'WAVE');tag(12,'fmt ');
    v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,rate,true);
    v.setUint32(28,rate*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);tag(36,'data');v.setUint32(40,frames*2,true);
    for(let i=rate/5;i<frames;i++){
      const t=i/rate-.2,phase=t*2*Math.PI;
      const sample=(.085*Math.sin(523.25*phase)+.032*Math.sin(783.99*phase)+.015*Math.sin(1046.5*phase))*(1-Math.exp(-t/.025))*Math.exp(-t/.5);
      v.setInt16(44+2*i,Math.round(sample*32767),true);
    }
    return new Audio(URL.createObjectURL(new Blob([bytes],{type:'audio/wav'})));
  }
  return {
    async prime(){player??=build();await player.play();player.pause();player.currentTime=0;},
    async ring(volume){if(!player)return;player.volume=volume;player.currentTime=0;await player.play();}
  };
}

const keys = [0,1,2,3,5,6,8,9,10];
const scales = {Major:[0,2,4,5,7,9,11],Dorian:[0,2,3,5,7,9,10],Minor:[0,2,3,5,7,8,10]};
const names = ['C','D♭','D','E♭','E','F','G♭','G','A♭','A','B♭','B'];
const major = [
  [[1,'m7'],[4,'9'],[0,'maj7'],[5,'m7']],
  [[0,'maj7'],[5,'m9'],[1,'m9'],[4,'13sus']],
  [[5,'m9'],[3,'maj7'],[0,'maj7'],[4,'7sus']]
];
const minor = [[0,'m9'],[3,'m9'],[6,'maj7'],[2,'maj7']];
const dorianQuality = (degree,quality) => {
  if(degree===5)return 'm7♭5';
  if([0,1,4].includes(degree))return quality.endsWith('9')?'m9':'m7';
  if(degree===3)return quality.endsWith('9')?'9':'7';
  return quality;
};
const intervals = {'m7♭5':[3,6,10],'7':[4,7,10],m7:[3,7,10],m9:[3,10,14],maj7:[4,7,11],maj9:[4,11,14],
  '9':[4,10,14],'13sus':[5,10,21],'7sus':[5,7,10]};
function voice(root,colors,prev) {
  const pcs = colors.map(i => (root+i)%12);
  let best,score=Infinity;
  // E3–B4: high enough to stay clear of the bass and the 200 Hz mud zone, low enough to stay mellow.
  const choices = pcs.map(pc => Array.from({length:20},(_,i)=>52+i).filter(n=>n%12===pc));
  for (const a of choices[0]) for (const b of choices[1]) for (const c of choices[2]) {
    const notes = [a,b,c].sort((x,y)=>x-y);
    if (notes.some((n,i)=>i && n-notes[i-1] < (notes[i-1]<55 ? 5 : 2))) continue;
    const movement = notes.reduce((s,n,i)=>s+Math.abs(n-(prev?.[i] ?? [55,60,65][i])),0);
    if (movement<score) {best=notes;score=movement;}
  }
  return best;
}
export function harmony(r) {
  let key=r.pick(keys), mode=r.pick(Object.keys(scales)), progression,previous,groupStart=0,length=0,bridge;
  return (bar,style) => {
    if (bar && bar%32===30 && r()<.4) bridge={key:(key+r.pick([5,7]))%12,start:bar};
    let root,quality;
    if (bridge && bar<bridge.start+2) {
      const second = bar!==bridge.start;
      root=(bridge.key+(second?7:2))%12; quality=second?'9':'m7';
    } else {
      if (bridge) {key=bridge.key;bridge=null;length=0;}
      if (!progression || bar-groupStart>=length) {
        groupStart=bar;length=r.pick([4,8]);
        progression=mode==='Minor' ? minor : style==='ambient-focus' && r()<.65 ?
          [[0,mode==='Dorian'?'m9':'maj9'],[3,'maj9']] : r.pick([major[0],major[0],major[1],major[2]]);
      }
      const [degree,q]=progression[Math.floor((bar-groupStart)*progression.length/length)];
      root=(key+scales[mode][degree])%12;quality=mode==='Dorian'?dorianQuality(degree,q):q;
    }
    // Some 9ths and 13ths force a semitone cluster inside the two-octave hand position.
    // In that case omit the colour tone, keeping the shell and fifth.
    previous=voice(root,intervals[quality],previous) ??
      voice(root,[intervals[quality][0],7,10],previous);
    const pent=(quality.startsWith('m') && !quality.startsWith('maj')) ? [0,3,5,7,10] : [0,2,4,7,9];
    return {notes:previous,bass:36+root,melody:Array.from({length:13},(_,i)=>72+i).filter(n=>pent.includes((n-root)%12)),
      label:names[key]+' '+mode+' · '+names[root]+quality};
  };
}

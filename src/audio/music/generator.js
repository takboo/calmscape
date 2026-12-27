import {harmony} from './theory.js';
import {gain,target} from '../nodes.js';
import {level} from '../../state.js';
import {epiano} from './instruments/epiano.js';
import {pad} from './instruments/pad.js';
import {bass} from './instruments/bass.js';
import {drums} from './instruments/drums.js';
import {melody} from './instruments/melody.js';

const patterns=[
  [[0,10],[4,12],[0,2,6,8,10,14]],[[0,7,10],[4,12],[2,6,10,14]],
  [[0,9],[4,12,15],[0,2,6,8,14]],[[0,6,10],[4,12],[2,4,6,10,14]]
];
export function generator(c,dry,wet,r) {
  const theory=harmony(r),voices={},mix={};
  for (const [id,factory,send] of [['epiano',epiano,.25],['pad',pad,.45],['bass',bass,0],['drums',drums,.06],['melody',melody,.35]]) {
    const fader=gain(c,0,dry),gate=gain(c,0,fader);
    if (send) fader.connect(gain(c,send,wet));
    mix[id]={fader,gate};voices[id]=factory(c,gate,r);
  }
  let chord,chordChanged=true,pattern=patterns[0],melodyStep=-1,fill=false;
  function update(m,t,release=1.2) {
    for (const [id,v] of Object.entries(m.voices)) {
      const {gate,fader}=mix[id];
      const enabled=v.on && m.volume>0 && m.mode!=='off' && !m.customId && !(id==='drums' && m.drumStrength==='off');
      target(gate.gain,+enabled,t,enabled?1.2:release);
      if(enabled)target(fader.gain,level(v.volume)*(id==='drums' && m.drumStrength==='standard'?2:1),t);
    }
  }
  function step(n,t,m) {
    const s=n%16,bar=Math.floor(n/16),beat=60/m.bpm;
    if (!s) {
      const prior=chord?.label;
      chord=theory(bar,m.mode);chordChanged=prior!==chord.label;
      if (!(bar%4)) pattern=r.pick(patterns);
      fill=bar%8===7 && r()<.45;
      melodyStep=r()<(m.mode==='ambient-focus'?.12:.25)?r.pick([4,6,10,14]):-1;
    }
    if (m.mode==='off'||m.customId) return chord.label;
    const start=()=>t+.013+Math.min(.012,Math.max(-.012,r.normal()*.005));
    const vel=()=>r.range(.88,1.12);
    if (((!s && (m.mode!=='ambient-focus' || chordChanged)) || (s===10 && m.mode!=='ambient-focus' && r()<.6)) && m.voices.epiano.on) {
      let attack=start();
      for (const note of chord.notes) {voices.epiano(note,attack,.68*vel(),beat*(s?1:2.7));attack+=r.range(.008,.022);}
    }
    // Ambient Focus: between chord changes, let the piano drop one or two soft chord tones
    // so the mode breathes instead of going silent for 10+ seconds.
    else if (m.mode==='ambient-focus' && m.voices.epiano.on && ((!s && r()<.6) || (s===8 && r()<.3))) {
      const picks=[...chord.notes].sort(()=>r()-.5).slice(0,r()<.4?2:1);
      let attack=start();
      for (const note of picks) {voices.epiano(note+(r()<.25?12:0),attack,.42*vel(),beat*3);attack+=r.range(.06,.18);}
    }
    if (!s && m.voices.pad.on) for (const note of chord.notes) voices.pad(note,start(),.6*vel(),4*beat);
    if (m.voices.bass.on && (!s || (s===10 && r()<.45))) voices.bass(chord.bass,start(),.7*vel());
    if (m.voices.drums.on && m.drumStrength!=='off') {
      ['kick','rim','hat'].forEach((kind,i)=>{
        if (pattern[i].includes(s)) voices.drums(kind,start(),(i===2?r.range(.3,.6):.8)*vel());
      });
      if (fill && s>=14) voices.drums('rim',start(),.18);
    }
    if (s===melodyStep && m.voices.melody.on) voices.melody(r.pick(chord.melody),start(),.55*vel());
    return chord.label;
  }
  return {step,update};
}

export const instruments = ['epiano', 'pad', 'bass', 'drums', 'melody'];
export const modes = ['ambient-focus', 'lofi-chill', 'piano-night', 'off'];
export const layerParams = {
  rain: { intensity: .5, proximity: .3 }, thunder: { frequency: 'occasional' },
  wind: { intensity: .5, pitch: .35 }, ocean: { size: .55, distance: .5 },
  fire: { intensity: .6, crackle: .45 }, stream: { flow: .5 },
  night: { population: .45, distance: .65 }, noise: { color: 'brown', brightness: .65 }
};
export const controls = { frequency: ['rare', 'occasional', 'frequent'], color: ['white', 'pink', 'brown'] };
export const sceneIds = ['rain-desk', 'fire-cabin', 'ocean-night', 'forest-stream', 'deep-focus', 'classic-lofi'];
export const db = d => 10 ** (d / 20);
export const level = v => v === 0 ? 0 : db(-50 + 50 * v);
export const sliderFor = g => g <= 0 ? 0 : Math.max(0, Math.min(1, 1 + 20 * Math.log10(g) / 50));
export function musicMode(mode) {
  const active = { 'ambient-focus': ['pad','epiano','melody'], 'lofi-chill': instruments, 'piano-night': ['epiano','bass'], off: [] }[mode];
  const levels = [-14,-18,-16,-22,-22];
  return { mode, volume: .4, bpm: { 'ambient-focus':56, 'lofi-chill':72,'piano-night':64,off:56 }[mode],
    swing:.56, warmth:.6, tape:.4, reverb:.55, drumStrength:'light', customId:'', customTape:true,
    voices:Object.fromEntries(instruments.map((id,i) => [id,{on:active.includes(id),volume:1+levels[i]/50}])) };
}
export function scene(id = sceneIds[0]) {
  const layers = Object.fromEntries(Object.entries(layerParams).map(([key,params]) => [key,{on:false,volume:.5,...params}]));
  const [mode,volume,active] = [
    ['ambient-focus',.42,{rain:.42,thunder:.4}], ['piano-night',.4,{fire:.45,wind:.15}],
    ['ambient-focus',.4,{ocean:.42,night:.3}], ['off',.4,{stream:.5,wind:.1}],
    ['off',.4,{noise:.45}], ['lofi-chill',.5,{rain:.25}]
  ][Math.max(0,sceneIds.indexOf(id))];
  for (const [key,v] of Object.entries(active)) Object.assign(layers[key],{on:true,volume:v});
  if (id === 'fire-cabin') layers.wind.pitch = .15;
  return { id,master:sliderFor(.7),muted:false,music:{...musicMode(mode),volume},layers,custom:[] };
}
// Merge only known settings. This also migrates partial local saves and render overrides.
export function merge(base,patch) {
  if (!patch || typeof patch !== 'object') return structuredClone(base);
  const out = structuredClone(base);
  for (const key of Object.keys(base)) {
    const v = patch[key], prior = base[key];
    if (Array.isArray(prior)) {
      if (key === 'custom' && Array.isArray(v)) out[key] = v.filter(x => typeof x?.id === 'string').map(x =>
        merge({id:'',name:'',on:false,volume:.5,distance:0},x));
    } else if (prior && typeof prior === 'object') out[key] = merge(prior,v);
    else if (typeof prior === typeof v) {
      if (typeof v === 'number') {
        if (Number.isFinite(v)) out[key] = Math.max(key === 'bpm' ? 50 : key === 'swing' ? .5 : 0,Math.min(key === 'bpm' ? 90 : key === 'swing' ? .62 : 1,v));
      } else if (!(key in controls) || controls[key].includes(v)) out[key] = v;
    }
  }
  if ('mode' in out && !modes.includes(out.mode)) out.mode = base.mode;
  return out;
}

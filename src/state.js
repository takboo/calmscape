export const instruments = ['epiano', 'pad', 'bass', 'drums', 'melody'];
export const modes = ['ambient-focus', 'lofi-chill', 'piano-night', 'off'];
export const layerParams = {
  rain: { intensity: .5, proximity: .3 }, thunder: { frequency: 'occasional' },
  wind: { intensity: .5, pitch: .35 }, ocean: { size: .55, distance: .5 },
  fire: { intensity: .6, crackle: .45 }, stream: { flow: .5 },
  night: { population: .45, distance: .65 }, noise: { color: 'brown', brightness: .65 }
};
export const controls = { frequency: ['rare', 'occasional', 'frequent'], color: ['white', 'pink', 'brown'] };
const rainyLayers = thunderOn => ({
  rain: {on:true,intensity:.69,proximity:.09}, thunder: {on:thunderOn,volume:.39},
  wind: {volume:.63,intensity:.56,pitch:.30}, ocean: {volume:.51,size:.54,distance:.58},
  fire: {volume:.46,crackle:.37}, stream: {volume:.42,flow:.42},
  night: {volume:.72,distance:.67}, noise: {volume:.36,brightness:.37}
});
const presets = {
  'rain-desk': {mode:'ambient-focus',volume:.47,ambience:.55,layers:rainyLayers(true)},
  'fire-cabin': {mode:'piano-night',layers:{fire:{on:true,volume:.45},wind:{on:true,volume:.15,pitch:.15}}},
  'ocean-night': {mode:'ambient-focus',volume:.42,layers:{ocean:{on:true,volume:.42},night:{on:true,volume:.3}}},
  'forest-stream': {mode:'off',layers:{stream:{on:true},wind:{on:true,volume:.1}}},
  'deep-focus': {mode:'off',layers:{noise:{on:true,volume:.45}}},
  'classic-lofi': {mode:'lofi-chill',volume:.47,ambience:.51,layers:rainyLayers(false)}
};
export const sceneIds = Object.keys(presets);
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
  const preset = presets[sceneIds.includes(id) ? id : sceneIds[0]];
  const music = musicMode(preset.mode);
  if (preset.volume !== undefined) music.volume = preset.volume;
  const layers = Object.fromEntries(Object.entries(layerParams).map(([key,params]) =>
    [key,{on:false,volume:.5,...params,...preset.layers[key]}]));
  return { id,master:sliderFor(.7),muted:false,spatial:false,ambience:preset.ambience??1,music,layers,custom:[] };
}
export function restoreMix(mix) {
  if (!mix || typeof mix !== 'object' || Array.isArray(mix)) return scene();
  const base = scene(typeof mix.id === 'string' ? mix.id : undefined);
  // Saved mixes predating the group slider already have their intended per-layer levels.
  if (!Object.hasOwn(mix,'ambience')) base.ambience = 1;
  return merge(base,mix);
}
export function readScenes(items) {
  if (!Array.isArray(items)) return [];
  return items.filter(x => typeof x?.key === 'string' && typeof x.name === 'string' && x.mix && typeof x.mix === 'object')
    .map(({key,name,mix}) => ({key,name,mix:restoreMix(mix)}));
}
export function activateScene(current,id,savedMix) {
  const next = savedMix ? structuredClone(savedMix) : scene(id);
  for (const old of current.custom) if (!next.custom.some(x => x.id === old.id)) next.custom.push({...old,on:false});
  return {...next,id,master:current.master,muted:current.muted,spatial:current.spatial};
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

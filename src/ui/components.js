const art={
 logo:'<path d="M2 17.5 9.1 6.4l5.2 8.2 3.5-5.2 4.3 7.8M3.6 20h17.6M6.9 15.5l2.2-3.3 2 3"/>',
 rain:'<path d="M6 14a4 4 0 0 1 .2-8 5.5 5.5 0 0 1 10.3 1.1A3.6 3.6 0 1 1 18 14M8 16l-1.3 3M13 16l-1.3 3M18 16l-1.3 3"/>',
 thunder:'<path d="M6 15a4.1 4.1 0 0 1 .4-8.2 5.3 5.3 0 0 1 10 .1 4.1 4.1 0 1 1 .7 8.1M12 12l-3 5h4l-2 5 7-9h-4l1-2"/>',
 wind:'<path d="M3 9h12a3 3 0 1 0-3-3M2 13h16a2.6 2.6 0 1 0-2.4-3.7M4 17h7a2.5 2.5 0 1 1-2.4 3"/>',
 ocean:'<path d="M2 9c3.5 0 4-3 6.5-3S12 9 15 9s4-3 7-3M2 14c3.5 0 4-3 6.5-3S12 14 15 14s4-3 7-3M2 19c3.5 0 4-3 6.5-3S12 19 15 19s4-3 7-3"/>',
 fire:'<path d="M12.6 2c2.5 5-2 6.5-.1 10 1.5-1 2.5-2.7 2.8-4.8 4.4 3 5.3 7.2 3.2 10.7-2.1 3.6-8.3 4.2-11.6 1.2-3.2-3-2.7-7.3.4-10.4-.2 2 .3 3.2 1.2 4.1-.3-4.8 3.3-6.2 4.1-10.8Z"/>',
 stream:'<path d="M5 4c8-2 13 2 7 6s-5 7 7 8M9 3c12-.6 11 4 6 8s-3 5 5 6M2 20c3-1 5-1 7 0s5 2 8 1"/>',
 night:'<path d="M19 16.3a8.3 8.3 0 0 1-11-11A8.5 8.5 0 1 0 19 16.3ZM17 3v4m-2-2h4m1.5 3.5v2m-1-1h2"/>',
 noise:'<path d="M3 10v4m3-7v10m3-13v16m3-12v8m3-11v14m3-12v10m3-7v4"/>',
 music:'<path d="M9 16V5l11-2v11M9 8l11-2"/><ellipse cx="6" cy="17.5" rx="3" ry="2.5"/><ellipse cx="17" cy="15.5" rx="3" ry="2.5"/>',
 layers:'<path d="m3 8 9-5 9 5-9 5-9-5Zm0 4 9 5 9-5M3 16l9 5 9-5"/>',
 scenes:'<rect x="3" y="4" width="18" height="16" rx="3"/><path d="m5 17 5-5 3 3 3-5 4 6"/><circle cx="8" cy="9" r="1"/>',
 mixer:'<path d="M5 3v6m0 4v8m7-18v11m0 4v3m7-18v3m0 4v11M2 9h6m1 5h6m1-8h6"/>',
 fold:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M15 4v16m-7-5 3-3-3-3"/>',
 clock:'<circle cx="12" cy="13" r="8"/><path d="M9 2h6m-3 3V2m6 5 2-2m-8 4v4l2 1"/>',
 sleep:'<path d="M19.8 15.1A8.5 8.5 0 0 1 8.9 4.2a8.4 8.4 0 1 0 10.9 10.9Z"/>',
 globe:'<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/>',
 right:'<path d="m9 6 6 6-6 6"/>',left:'<path d="m15 6-6 6 6 6"/>',down:'<path d="m6 9 6 6 6-6"/>',play:'<path d="m7 4 13 8-13 8Z"/>',pause:'<path d="M7 5h3v14H7zm7 0h3v14h-3z"/>',
 volume:'<path d="m11 5-5 4H3v6h3l5 4ZM15 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>',
 mute:'<path d="m11 5-5 4H3v6h3l5 4ZM16 9l5 6m0-6-5 6"/>',check:'<path d="m4 12 5 5L20 6"/>',
 plus:'<path d="M12 5v14M5 12h14"/>',close:'<path d="m6 6 12 12M18 6 6 18"/>',file:'<path d="M5 3h9l5 5v13H5zM14 3v6h5M8 16h2m2-3v5"/>',
 trash:'<path d="M4 6h16m-14 0 1 15h10l1-15M9 6V3h6v3m-5 4v7m4-7v7"/>',save:'<path d="M5 3h12l3 3v15H4V3Zm2 0v6h9V3M8 21v-8h8v8"/>',
 upload:'<path d="M12 16V3m-5 5 5-5 5 5M4 15v5h16v-5"/>',download:'<path d="M12 3v13m-5-5 5 5 5-5M4 17v3h16v-3"/>'
};
export function icon(id){return '<svg viewBox="0 0 24 24" aria-hidden="true">'+(art[id]??art.music)+'</svg>';}
const apertureArt={
 'rain-desk':'<rect x="4" y="1.8" width="6" height="10.4" rx="1"/><path d="M6.2 1.8v10.4M4 7.8h6"/>',
 'fire-cabin':'<path d="M2 11.2V6.6a5 3.8 0 0 1 10 0v4.6Z"/>',
 'ocean-night':'<rect x="1.2" y="4.8" width="11.6" height="4.4" rx="1"/>',
 'forest-stream':'<rect x="3.8" y="1.8" width="2.5" height="10.4" rx="0.6"/><rect x="7.7" y="1.8" width="2.5" height="10.4" rx="0.6"/>',
 'deep-focus':'<rect x="3.2" y="3.2" width="7.6" height="7.6" rx="0.6"/>',
 'classic-lofi':'<rect x="2.2" y="2.8" width="9.6" height="8.4" rx="1"/><path d="M3.2 5.4h7.6M3.2 7.4h7.6"/>'
};
export function apertureGlyph(id){return '<svg viewBox="0 0 14 14" aria-hidden="true">'+(apertureArt[id]??apertureArt['rain-desk'])+'</svg>';}
export const escapeHtml=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const esc=escapeHtml;
export function button(id,label,symbol='',cls='action') {
  return '<button type="button" data-act="'+esc(id)+'" class="'+cls+'" aria-label="'+esc(label)+'">'+(symbol?icon(symbol):'')+(cls==='icon-button'?'':esc(label))+'</button>';
}
export function slider(path,value,label,{min=0,max=1,step=.01,unit='%'}={}) {
  const display=unit==='%'?Math.round(value*100)+'%':String(Math.round(value*100)/100);
  const pct=100*(value-min)/(max-min);
  return '<input aria-label="'+esc(label)+'" aria-valuetext="'+display+'" type="range" data-key="'+esc(path)+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+value+'" style="--pct:'+pct+'%"><output>'+display+'</output>';
}
export function rangeControl(key,value,label,options){
  return '<div class="control"><div class="control-label"><span>'+esc(label)+'</span></div><div class="range-row">'+slider(key,value,label,options)+'</div></div>';
}
export function selectControl(key,value,label,options) {
  return '<label class="control control-label">'+esc(label)+'<select data-key="'+esc(key)+'" aria-label="'+esc(label)+'">'+options.map(([v,text])=>'<option value="'+esc(v)+'"'+(v===value?' selected':'')+'>'+esc(text)+'</option>').join('')+'</select></label>';
}
export function toggle(path,on,label) {
  return '<button type="button" role="switch" class="switch" aria-label="'+esc(label)+'" aria-checked="'+!!on+'" data-bool="'+esc(path)+'"></button>';
}

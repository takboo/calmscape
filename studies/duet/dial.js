// A number on the glass refers to a place. A pinned live performance can
// travel without carrying the weather, a visitor or the train timetable.
const names=['灯影','隔雾','南风','半句','回音','鱼书','围炉','一笔','晚归'];
export const inBand=n=>Number.isInteger(n)&&n>=0&&n<names.length;
export const active=s=>inBand(s.scene)&&(!!s.pure||!!s.live&&s.pin==null);
export const channel=s=>active(s)?(s.pin??s.scene):null;
export const here=s=>channel(s)===s.scene;
export const title=s=>names[channel(s)]??null;
export const following=s=>active(s)&&s.pin==null;

// In older envelopes "live" meant a preference, including in rooms
// where only a record existed. Keep the actual choice on those pages.
export function tuning(a,pure){
  const original=a.scene>=3&&a.scene<=5;
  const live=a.live&&(a.edition===9||original||a.pin!=null);
  const pin=!pure&&a.pure&&a.pin!=null?null:a.pin;
  return {pin,live:pure||live,pure};
}

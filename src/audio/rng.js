export function rng(seed) {
  let state = seed >>> 0;
  const next = () => {
    state = state + 0x6D2B79F5 | 0;
    let n = Math.imul(state ^ state >>> 15, 1 | state);
    n ^= n + Math.imul(n ^ n >>> 7, 61 | n);
    return ((n ^ n >>> 14) >>> 0) / 4294967296;
  };
  next.range = (a,b) => a+(b-a)*next();
  next.int = (a,b) => Math.floor(next.range(a,b+1));
  next.pick = list => list[next.int(0,list.length-1)];
  next.normal = () => Math.sqrt(-2*Math.log(1-next()))*Math.cos(2*Math.PI*next());
  next.wait = rate => -Math.log(1-next()) / rate;
  next.seed = () => next()*4294967296 >>> 0;
  return next;
}

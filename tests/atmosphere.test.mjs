import test from 'node:test';
import assert from 'node:assert/strict';
import { atmosphere, inkFor, inkRgbFor, baseFor } from '../src/ui/atmosphere.js';
import { sceneIds } from '../src/state.js';

function createHarness({ reduceMatches = false, shaderCompileOk = true } = {}) {
  const winListeners = new Map();
  const docListeners = new Map();
  const reduceListeners = [];
  const rafQueue = [];
  let rafId = 0;

  const makeEvents = () => {
    const map = new Map();
    return {
      addEventListener(type, fn) {
        if (!map.has(type)) map.set(type, []);
        map.get(type).push(fn);
      },
      dispatch(type, ev = {}) {
        for (const fn of map.get(type) ?? []) fn(ev);
      }
    };
  };

  const make2D = () => {
    const ops = [];
    return {
      ops,
      setTransform() {},
      clearRect(...args) { ops.push(['clearRect', ...args]); },
      fillRect(...args) { ops.push(['fillRect', ...args]); },
      createRadialGradient() { return { addColorStop() {} }; },
      createLinearGradient() { return { addColorStop() {} }; },
      beginPath() {}, moveTo() {}, lineTo() {}, quadraticCurveTo() {}, bezierCurveTo() {},
      arc() {}, ellipse() {}, closePath() {}, stroke() {}, fill() {},
      set fillStyle(v) { ops.push(['fillStyle', v]); },
      set strokeStyle(v) {},
      set lineWidth(v) {},
      set lineCap(v) {}
    };
  };

  const makeGL = () => {
    const ops = [];
    return {
      ops,
      VERTEX_SHADER: 1, FRAGMENT_SHADER: 2, COMPILE_STATUS: 3, LINK_STATUS: 4,
      ARRAY_BUFFER: 5, STATIC_DRAW: 6, FLOAT: 7, TRIANGLES: 8,
      createShader() { return {}; },
      shaderSource() {},
      compileShader() {},
      getShaderParameter() { return shaderCompileOk; },
      deleteShader() {},
      createProgram() { return {}; },
      attachShader() {},
      linkProgram() {},
      getProgramParameter() { return shaderCompileOk; },
      deleteProgram() {},
      createBuffer() { return {}; },
      bindBuffer() {},
      bufferData() {},
      getAttribLocation() { return 0; },
      enableVertexAttribArray() {},
      vertexAttribPointer() {},
      useProgram() {},
      getUniformLocation(_, name) { return name; },
      viewport(...args) { ops.push(['viewport', ...args]); },
      uniform1f(u, v) { ops.push(['uniform1f', u, v]); },
      uniform2f() {},
      uniform3f() {},
      drawArrays(...args) { ops.push(['drawArrays', ...args]); }
    };
  };

  const makeCanvas = (glFactory) => {
    const ev = makeEvents();
    let locked = null, gl = null, ctx2d = null;
    return {
      width: 0, height: 0,
      addEventListener: ev.addEventListener,
      dispatch: ev.dispatch,
      get gl() { return gl; },
      get ctx2d() { return ctx2d; },
      getContext(kind) {
        if (locked && locked !== kind) return null;
        locked = kind;
        if (kind === 'webgl') { gl ??= glFactory ? glFactory() : null; return gl; }
        if (kind === '2d') { ctx2d ??= make2D(); return ctx2d; }
        return null;
      }
    };
  };

  const reduce = {
    matches: reduceMatches,
    addEventListener(type, fn) { if (type === 'change') reduceListeners.push(fn); },
    set(next) {
      reduce.matches = next;
      for (const fn of reduceListeners) fn({ matches: next });
    }
  };

  const doc = {
    hidden: false,
    addEventListener(type, fn) {
      if (!docListeners.has(type)) docListeners.set(type, []);
      docListeners.get(type).push(fn);
    }
  };

  const prev = {
    innerWidth: globalThis.innerWidth,
    innerHeight: globalThis.innerHeight,
    devicePixelRatio: globalThis.devicePixelRatio,
    matchMedia: globalThis.matchMedia,
    requestAnimationFrame: globalThis.requestAnimationFrame,
    addEventListener: globalThis.addEventListener,
    document: globalThis.document,
    setTimeout: globalThis.setTimeout
  };

  const timers = [];
  Object.assign(globalThis, {
    innerWidth: 1200,
    innerHeight: 800,
    devicePixelRatio: 1,
    matchMedia: () => reduce,
    requestAnimationFrame: (fn) => { rafQueue.push(fn); return ++rafId; },
    addEventListener: (type, fn) => {
      if (!winListeners.has(type)) winListeners.set(type, []);
      winListeners.get(type).push(fn);
    },
    document: doc,
    setTimeout: (fn) => { timers.push(fn); return timers.length; }
  });

  const stepFrame = (now) => {
    const fn = rafQueue.shift();
    if (fn) fn(now);
  };
  const flushTimer = () => {
    const fn = timers.shift();
    if (fn) fn();
  };
  const restore = () => {
    for (const [k, v] of Object.entries(prev)) {
      if (v === undefined) delete globalThis[k];
      else globalThis[k] = v;
    }
  };

  return {
    sky: makeCanvas(makeGL),
    fx: makeCanvas(null),
    reduce,
    doc,
    rafQueue,
    stepFrame,
    flushTimer,
    restore
  };
}

test('palette helpers return valid hex, rgb tuple, and fallback for unknown scenes', () => {
  for (const id of sceneIds) {
    assert.match(inkFor(id), /^#[0-9a-f]{6}$/i);
    assert.match(baseFor(id), /^#[0-9a-f]{6}$/i);
    assert.match(inkRgbFor(id), /^\d+, \d+, \d+$/);
  }
  assert.equal(inkFor('unknown-scene'), inkFor('rain-desk'));
  assert.equal(baseFor('unknown-scene'), baseFor('rain-desk'));
});

test('2D sky fallback renders on separate #fx canvas after WebGL shader compile failure', () => {
  const h = createHarness({ shaderCompileOk: false });
  try {
    atmosphere(h.sky, () => ({ id: 'rain-desk', layers: {}, playing: false }), { fxCanvas: h.fx });
    assert.equal(h.sky.ctx2d, null, '#sky remains locked to WebGL per HTML canvas spec');
    h.stepFrame(16);
    const fxFills = h.fx.ctx2d.ops.filter(([op]) => op === 'fillRect');
    const fxClears = h.fx.ctx2d.ops.filter(([op]) => op === 'clearRect');
    assert.ok(fxFills.length >= 4, 'fallback draws opaque base + color fields on #fx');
    assert.equal(fxClears.length, 0, 'drawFX does not clear the 2D sky fallback');
  } finally {
    h.restore();
  }
});

test('two-argument atmosphere(canvas, read) renders 2D sky directly without locking canvas to WebGL', () => {
  const h = createHarness({ shaderCompileOk: false });
  try {
    atmosphere(h.sky, () => ({ id: 'rain-desk', layers: {}, playing: false }));
    assert.equal(h.sky.gl, null, '2-arg mode never acquires WebGL on #sky');
    assert.ok(h.sky.ctx2d, '2-arg mode acquires 2D context on #sky');
    h.stepFrame(16);
    const skyFills = h.sky.ctx2d.ops.filter(([op]) => op === 'fillRect');
    assert.ok(skyFills.length >= 4, '2-arg mode draws base + color fields directly on #sky');
  } finally {
    h.restore();
  }
});

test('shader u_time stays within [0, 2*PI) and all shader time harmonics are exact integers for seamless wrap', () => {
  const h = createHarness({ shaderCompileOk: true });
  try {
    let fragSrc = '';
    const origGetContext = h.sky.getContext.bind(h.sky);
    h.sky.getContext = (kind) => {
      const ctx = origGetContext(kind);
      if (kind === 'webgl' && ctx) {
        const origSource = ctx.shaderSource.bind(ctx);
        ctx.shaderSource = (sh, src) => { if (src.includes('u_time')) fragSrc = src; origSource(sh, src); };
      }
      return ctx;
    };
    atmosphere(h.sky, () => ({ id: 'rain-desk', layers: {}, playing: true }), { fxCanvas: h.fx });
    h.stepFrame(16);
    const uTimeOp = h.sky.gl.ops.filter(([op, u]) => op === 'uniform1f' && u === 'u_time').at(-1);
    assert.ok(uTimeOp[2] >= 0 && uTimeOp[2] < Math.PI * 2, 'u_time stays within [0, 2*PI)');
    assert.ok(fragSrc.includes('float t = u_time;'));
    const mults = [...fragSrc.matchAll(/\bt\s*\*\s*(\d+(?:\.\d+)?)/g)].map(m => Number(m[1]));
    assert.ok(mults.length >= 10, 'shader contains harmonic time multipliers');
    for (const k of mults) assert.ok(Number.isInteger(k), `time harmonic ${k} must be an integer for seamless 2*PI wrap`);
  } finally {
    h.restore();
  }
});

test('context loss falls back to #fx 2D sky and context restoration redraws under reduced motion', () => {
  const h = createHarness({ reduceMatches: true, shaderCompileOk: true });
  try {
    atmosphere(h.sky, () => ({ id: 'fire-cabin', layers: {}, playing: false }), { fxCanvas: h.fx });
    h.stepFrame(16);
    assert.equal(h.sky.gl.ops.filter(([op]) => op === 'drawArrays').length, 1);

    let prevented = false;
    h.fx.ctx2d.ops.length = 0;
    h.sky.dispatch('webglcontextlost', { preventDefault() { prevented = true; } });
    assert.equal(prevented, true);
    assert.equal(h.rafQueue.length, 1, 'context loss schedules one-shot fallback frame under reduced motion');
    h.stepFrame(32);
    assert.ok(h.fx.ctx2d.ops.some(([op]) => op === 'fillRect'), 'lost WebGL draws 2D sky onto #fx');

    h.sky.gl.ops.length = 0;
    h.sky.dispatch('webglcontextrestored');
    assert.equal(h.rafQueue.length, 1, 'context restoration queues one-shot redraw under reduced motion');
    h.stepFrame(48);
    assert.equal(h.sky.gl.ops.filter(([op]) => op === 'drawArrays').length, 1, 'restored WebGL draws immediately');
  } finally {
    h.restore();
  }
});

test('enabling reduced motion during playback clears audio energy and publishes zero --energy', () => {
  const h = createHarness({ reduceMatches: false, shaderCompileOk: true });
  try {
    const published = [];
    const energyTarget = { style: { setProperty(k, v) { if (k === '--energy') published.push(v); } } };
    const analyser = {
      frequencyBinCount: 64,
      getByteFrequencyData(arr) { arr.fill(220); }
    };
    let playing = true;
    atmosphere(h.sky, () => ({ id: 'rain-desk', layers: {}, playing }), {
      fxCanvas: h.fx,
      getAnalyser: () => analyser,
      energyTarget
    });

    h.stepFrame(100);
    h.flushTimer();
    h.stepFrame(200);
    assert.ok(published.length > 0 && Number(published.at(-1)) > 0.2, 'energy rises during playback');

    h.reduce.set(true);
    h.stepFrame(230);
    assert.equal(published.at(-1), '0.000', 'reduced motion immediately resets --energy to 0');
    const lastUniform = h.sky.gl.ops.filter(([op, u]) => op === 'uniform1f' && u === 'u_energy').at(-1);
    assert.equal(lastUniform[2], 0, 'shader u_energy is zero under reduced motion');
  } finally {
    h.restore();
  }
});

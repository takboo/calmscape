// Dual-layer generative Aperture atmosphere:
// 1. #sky — low-res WebGL organic mesh-gradient & silk-veil shader (with Canvas 2D fallback)
// 2. #fx  — architectural morphing window cutout, interior ambient micro-phenomena,
//           directional wall spill, cast thunder shadows, and event-driven dawn/shutter states.
const palettes = {
  'rain-desk':     { base: '#0f151d', fields: ['#283e56', '#192838', '#47617d'], ink: '#a9c1d9', light: [0.22, 0.14] },
  'fire-cabin':    { base: '#140e0b', fields: ['#5c321d', '#2b1810', '#8f542f'], ink: '#f2b27a', light: [0.54, 0.88] },
  'ocean-night':   { base: '#0a1318', fields: ['#153d4b', '#0d2530', '#2b616e'], ink: '#8cc9d4', light: [0.50, 0.54] },
  'forest-stream': { base: '#0d1410', fields: ['#22412c', '#142419', '#3d5c3f'], ink: '#b4d3a6', light: [0.46, 0.08] },
  'deep-focus':    { base: '#0c0c10', fields: ['#232230', '#14141c', '#353244'], ink: '#b9b4c9', light: [0.50, 0.14] },
  'classic-lofi':  { base: '#130e18', fields: ['#402a4b', '#21172a', '#70415c'], ink: '#e7b3c4', light: [0.78, 0.20] }
};

const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const rgba = (c, a = 1) => `rgba(${Math.round(c[0])},${Math.round(c[1])},${Math.round(c[2])},${clamp(a, 0, 1).toFixed(4)})`;
const rnd = (a, b) => a + Math.random() * (b - a);
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const easeInOut = t => {
  const x = clamp(t, 0, 1);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};

const VERT = `
attribute vec2 a_pos;
void main() { gl_Position = vec4(a_pos, 0.0, 1.0); }
`;

const FRAG = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 u_res;
uniform vec2 u_ptr;
uniform float u_time;
uniform float u_energy;
uniform vec3 u_base;
uniform vec3 u_f0;
uniform vec3 u_f1;
uniform vec3 u_f2;
uniform vec3 u_ink;

// Smooth low-frequency trigonometric harmonic field (100% mediump-safe; integer t harmonics for seamless 2*PI wrap).
float waveField(vec2 p, float t) {
  float a = sin(p.x * 2.1 + t * 4.0 + sin(p.y * 1.7 - t * 3.0) * 0.9);
  float b = cos(p.y * 2.3 - t * 4.0 + cos(p.x * 1.5 + t * 3.0) * 0.85);
  float c = sin((p.x + p.y) * 1.45 + t * 3.0);
  return (a + b + 0.65 * c) * 0.377;
}

// Interleaved gradient noise for banding-free dithering (max intermediate < 55, mediump-safe).
float ign(vec2 co) {
  vec2 m = mod(co, 64.0);
  return fract(52.9829189 * fract(dot(m, vec2(0.06711056, 0.00583715))));
}

void main() {
  vec2 uv = gl_FragCoord.xy / u_res;
  float aspect = u_res.x / max(u_res.y, 1.0);
  vec2 asp = vec2(mix(1.0, clamp(aspect, 0.72, 1.55), 0.42), 1.0);
  vec2 ptr = u_ptr * 0.045;
  vec2 suv = uv + ptr;

  // Single gentle low-frequency organic warp (all time multipliers are exact integers on [0, 2*PI)).
  float t = u_time;
  vec2 warp = vec2(
    waveField(suv * 1.15 + vec2(0.4, -0.7), t),
    waveField(suv * 1.15 + vec2(2.3, 1.6), -t)
  ) * 0.16;
  vec2 wuv = suv + warp;

  // 4 huge, slowly orbiting luminous color anchors blended over velvety u_base.
  vec2 c0 = vec2(0.24 + 0.16 * sin(t * 7.0 + 0.4), 0.70 + 0.13 * cos(t * 6.0 + 1.1)) + ptr * 0.35;
  vec2 c1 = vec2(0.78 + 0.14 * cos(t * 6.0 + 2.3), 0.28 + 0.14 * sin(t * 5.0 + 0.8)) - ptr * 0.25;
  vec2 c2 = vec2(0.70 + 0.18 * sin(t * 5.0 + 3.8), 0.74 + 0.14 * cos(t * 7.0 + 2.6)) + ptr * 0.55;
  vec2 c3 = vec2(0.34 + 0.18 * cos(t * 5.0 + 5.1), 0.38 + 0.15 * sin(t * 6.0 + 4.0)) + ptr * 0.75;

  vec2 d0 = (wuv - c0) * asp;
  vec2 d1 = (wuv - c1) * asp;
  vec2 d2 = (wuv - c2) * asp;
  vec2 d3 = (wuv - c3) * asp;

  float g0 = exp(-dot(d0, d0) * 2.15);
  float g1 = exp(-dot(d1, d1) * 1.90);
  float g2 = exp(-dot(d2, d2) * 2.55);
  float g3 = exp(-dot(d3, d3) * 3.15);

  vec3 col = u_base;
  col = mix(col, u_f1, g1 * 0.74);
  col = mix(col, u_f0, g0 * 0.82);
  col = mix(col, u_f2, g2 * (0.66 + 0.13 * u_energy));
  col = mix(col, u_ink, g3 * (0.14 + 0.08 * u_energy));

  // Ultra-soft, wide undulating silk light veil across the upper-middle canvas.
  float veilWave = 0.62
    + 0.085 * sin(suv.x * 2.5 + t * 7.0)
    + 0.055 * waveField(vec2(suv.x * 0.9, 0.7), t);
  float vd = (wuv.y - veilWave) * 3.0;
  float veilBand = exp(-(vd * vd));
  float veilFade = smoothstep(-0.08, 0.38, uv.x) * (1.0 - smoothstep(0.62, 1.08, uv.x));
  float veilMod = 0.78 + 0.22 * waveField(suv * 0.85 + vec2(1.2, -0.5), -t);
  float veil = veilBand * veilFade * veilMod * (0.075 + 0.085 * u_energy);
  col = mix(col, mix(u_f2, u_ink, 0.55), clamp(veil, 0.0, 0.22));

  // Gentle compositional lift around center stage + smooth vignette.
  vec2 cvec = (uv - vec2(0.5, 0.54)) * vec2(1.16, 1.0);
  float dist2 = dot(cvec, cvec);
  float stageGlow = exp(-dist2 * 3.0) * (0.042 + 0.052 * u_energy);
  col += u_ink * stageGlow;

  float breath = 0.965 + 0.035 * sin(t * 26.0) + 0.075 * u_energy;
  col *= breath * clamp(1.04 - 0.46 * dist2, 0.56, 1.04);

  // Triangular-PDF dithering to eliminate dark-mode 8-bit banding.
  float dither = (ign(gl_FragCoord.xy) + ign(gl_FragCoord.xy + vec2(7.0, 13.0)) - 1.0) / 255.0;
  gl_FragColor = vec4(clamp(col + dither, 0.0, 1.0), 1.0);
}
`;

function createGL(canvas) {
  let gl = null;
  try {
    gl = canvas.getContext('webgl', {
      alpha: false, antialias: false, depth: false, stencil: false,
      preserveDrawingBuffer: false, powerPreference: 'low-power'
    });
  } catch { return null; }
  if (!gl) return null;

  const compile = (type, src) => {
    const sh = gl.createShader(type);
    if (!sh) return null;
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) { gl.deleteShader(sh); return null; }
    return sh;
  };
  const vs = compile(gl.VERTEX_SHADER, VERT);
  const fs = compile(gl.FRAGMENT_SHADER, FRAG);
  if (!vs || !fs) {
    if (vs) gl.deleteShader(vs);
    if (fs) gl.deleteShader(fs);
    return null;
  }

  const prog = gl.createProgram();
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { gl.deleteProgram(prog); return null; }

  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'a_pos');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  gl.useProgram(prog);

  const u = {};
  for (const k of ['u_res', 'u_ptr', 'u_time', 'u_energy', 'u_base', 'u_f0', 'u_f1', 'u_f2', 'u_ink']) {
    u[k] = gl.getUniformLocation(prog, k);
  }
  return { gl, u };
}

// 48 isomorphic perimeter points clockwise from top-center for seamless scene morphing.
function aperturePoints(sceneId, w, h) {
  const N = 48;
  const mobile = w < 640;
  const kind = palettes[sceneId] ? sceneId : 'rain-desk';
  let cx = w * 0.5, cy = h * 0.44, aw, ah;

  if (kind === 'rain-desk') {
    aw = mobile ? clamp(w * 0.66, 220, 290) : clamp(w * 0.23, 230, 330);
    ah = mobile ? clamp(h * 0.46, 260, 370) : clamp(h * 0.56, 330, 500);
  } else if (kind === 'fire-cabin') {
    cy = h * 0.48;
    aw = mobile ? clamp(w * 0.84, 270, 360) : clamp(w * 0.44, 320, 580);
    ah = mobile ? clamp(h * 0.30, 180, 250) : clamp(h * 0.35, 220, 320);
  } else if (kind === 'ocean-night') {
    cy = h * 0.43;
    aw = mobile ? clamp(w * 0.88, 290, 370) : clamp(w * 0.66, 360, 900);
    ah = mobile ? clamp(h * 0.19, 120, 165) : clamp(h * 0.21, 136, 200);
  } else if (kind === 'forest-stream') {
    cy = h * 0.43;
    aw = mobile ? clamp(w * 0.58, 190, 260) : clamp(w * 0.21, 185, 290);
    ah = mobile ? clamp(h * 0.46, 260, 380) : clamp(h * 0.57, 330, 510);
  } else if (kind === 'deep-focus') {
    const side = mobile ? clamp(Math.min(w, h) * 0.64, 210, 300) : clamp(Math.min(w, h) * 0.41, 240, 390);
    aw = side; ah = side; cy = h * 0.43;
  } else {
    aw = mobile ? clamp(w * 0.82, 260, 345) : clamp(w * 0.42, 300, 550);
    ah = mobile ? clamp(h * 0.34, 210, 290) : clamp(h * 0.39, 250, 370);
  }

  const pts = [];
  const halfW = aw / 2, halfH = ah / 2;
  if (kind === 'fire-cabin') {
    const archR = halfH * 0.68;
    const wallTop = cy - halfH + archR;
    const botY = cy + halfH;
    for (let i = 0; i < N; i++) {
      if (i < 12) {
        const a = -Math.PI / 2 + (i / 12) * (Math.PI / 2);
        pts.push([cx + Math.cos(a) * halfW, wallTop + Math.sin(a) * archR]);
      } else if (i < 24) {
        const u = (i - 12) / 12;
        pts.push([cx + halfW, wallTop + u * (botY - wallTop)]);
      } else if (i < 36) {
        const u = (i - 24) / 12;
        pts.push([cx + halfW - u * aw, botY]);
      } else {
        const u = (i - 36) / 12;
        if (u < 0.5) {
          const v = u * 2;
          pts.push([cx - halfW, botY - v * (botY - wallTop)]);
        } else {
          const v = (u - 0.5) * 2;
          const ang = Math.PI + v * (Math.PI / 2);
          pts.push([cx + Math.cos(ang) * halfW, wallTop + Math.sin(ang) * archR]);
        }
      }
    }
    return { pts, cx, cy, aw, ah };
  }

  const radius = kind === 'deep-focus' ? 2 : kind === 'ocean-night' ? 4 : 8;
  const segs = [
    [cx, cy - halfH, cx + halfW - radius, cy - halfH],
    [cx + halfW - radius, cy - halfH, cx + halfW, cy - halfH + radius],
    [cx + halfW, cy - halfH + radius, cx + halfW, cy + halfH - radius],
    [cx + halfW, cy + halfH - radius, cx + halfW - radius, cy + halfH],
    [cx + halfW - radius, cy + halfH, cx - halfW + radius, cy + halfH],
    [cx - halfW + radius, cy + halfH, cx - halfW, cy + halfH - radius],
    [cx - halfW, cy + halfH - radius, cx - halfW, cy - halfH + radius],
    [cx - halfW, cy - halfH + radius, cx - halfW + radius, cy - halfH],
    [cx - halfW + radius, cy - halfH, cx, cy - halfH]
  ];
  let total = 0;
  const lens = segs.map(s => { const l = Math.hypot(s[2] - s[0], s[3] - s[1]); total += l; return l; });
  for (let i = 0; i < N; i++) {
    let d = (i / N) * total;
    for (let k = 0; k < segs.length; k++) {
      if (d <= lens[k] || k === segs.length - 1) {
        const u = lens[k] > 0 ? clamp(d / lens[k], 0, 1) : 0;
        const s = segs[k];
        pts.push([s[0] + (s[2] - s[0]) * u, s[1] + (s[3] - s[1]) * u]);
        break;
      }
      d -= lens[k];
    }
  }
  return { pts, cx, cy, aw, ah };
}

function traceSmoothPath(ctx, pts) {
  const n = pts.length;
  for (let i = 0; i < n; i++) {
    const p0 = pts[i], p1 = pts[(i + 1) % n];
    const mx = (p0[0] + p1[0]) * 0.5, my = (p0[1] + p1[1]) * 0.5;
    if (i === 0) ctx.moveTo((pts[n - 1][0] + p0[0]) * 0.5, (pts[n - 1][1] + p0[1]) * 0.5);
    ctx.quadraticCurveTo(p0[0], p0[1], mx, my);
  }
  ctx.closePath();
}

function buildSmoothPath(ctx, pts) {
  ctx.beginPath();
  traceSmoothPath(ctx, pts);
}

function buildOuterWallPath(ctx, vw, vh, pts) {
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(vw, 0);
  ctx.lineTo(vw, vh);
  ctx.lineTo(0, vh);
  ctx.closePath();
  traceSmoothPath(ctx, pts);
}

export function atmosphere(canvas, read, opts = {}) {
  const { fxCanvas = null, getAnalyser = null, energyTarget = null } = opts;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const SKY_SCALE = 0.38;

  const fg = fxCanvas ? fxCanvas.getContext('2d') : null;
  // Enable WebGL on #sky only when an independent 2D #fx canvas exists to guarantee a working
  // 2D fallback surface on shader compile/link failure or webglcontextlost; 2-arg callers without
  // #fx render directly on #sky's 2D context so the canvas is never locked into a failed WebGL state.
  let glState = fg ? createGL(canvas) : null, glLost = false;
  const sky2d = fg ? null : canvas.getContext('2d', { alpha: false });

  let sw = 2, sh = 2, vw = innerWidth, vh = innerHeight;
  let last = 0, raf = 0, pending = false, dirty = false, time = rnd(8, 48);
  let current = null, from = null, blend = 1;
  let activeSceneId = '', fromSceneId = '', fromShape = null, fromShapeW = 0, fromShapeH = 0, morph = 1;
  let playBlend = -1;
  let px = 0, py = 0, ptx = 0, pty = 0;
  let bins = null, energy = 0, lastPublished = -1;
  let bellTimer = 0;
  let dropClock = 0, emberClock = 0;

  // Restrained interior micro-phenomena pools
  const condDrops = [], embers = [], caustics = [], ribbons = [], pollens = [], flies = [], motes = [];
  // Event-driven thunder state (no spontaneous visual storm timer)
  const storm = { flash: 0, echoDelay: 0, echoPeak: 0, side: 0, dist: 0.5, peak: 0.7 };

  function fill(list, count, make) {
    while (list.length < count) list.push(make());
    if (list.length > count) list.length = count;
  }

  function size() {
    vw = Math.max(1, innerWidth);
    vh = Math.max(1, innerHeight);
    sw = canvas.width = Math.max(2, Math.round(vw * SKY_SCALE));
    sh = canvas.height = Math.max(2, Math.round(vh * SKY_SCALE));
    if (glState && !glLost) glState.gl.viewport(0, 0, sw, sh);
    if (fxCanvas && fg) {
      const dpr = Math.min(devicePixelRatio || 1, 1.5);
      fxCanvas.width = Math.max(2, Math.round(vw * dpr));
      fxCanvas.height = Math.max(2, Math.round(vh * dpr));
      fg.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
  }

  function paletteFor(id) {
    const p = palettes[id] ?? palettes['rain-desk'];
    return { base: hex(p.base), fields: p.fields.map(hex), ink: hex(p.ink), light: p.light };
  }

  function colours() {
    if (blend >= 1 || !from) return current;
    const t = easeInOut(blend);
    return {
      base: mix(from.base, current.base, t),
      fields: current.fields.map((f, i) => mix(from.fields[i], f, t)),
      ink: mix(from.ink, current.ink, t),
      light: [
        from.light[0] + (current.light[0] - from.light[0]) * t,
        from.light[1] + (current.light[1] - from.light[1]) * t
      ]
    };
  }

  function sampleEnergy(playing, dt) {
    if (reduce.matches) {
      energy = 0;
    } else {
      let raw = 0;
      if (playing && getAnalyser) {
        const an = getAnalyser();
        if (an && an.frequencyBinCount > 0) {
          if (!bins || bins.length !== an.frequencyBinCount) bins = new Uint8Array(an.frequencyBinCount);
          an.getByteFrequencyData(bins);
          const hi = Math.min(36, bins.length);
          let sum = 0;
          for (let i = 1; i < hi; i++) sum += bins[i];
          const mean = sum / (Math.max(1, hi - 1) * 255);
          raw = clamp(Math.pow(mean * 2.15, 0.85), 0, 1);
        }
      }
      const rate = raw > energy ? 4.0 : 1.9;
      energy += (raw - energy) * (1 - Math.exp(-dt * rate));
      if (!playing && energy < 0.002) energy = 0;
    }

    if (energyTarget) {
      const snapped = energy < 0.003 ? 0 : energy;
      if (Math.abs(snapped - lastPublished) >= 0.008 || (snapped === 0 && lastPublished !== 0)) {
        lastPublished = snapped;
        energyTarget.style.setProperty('--energy', snapped.toFixed(3));
      }
    }
  }

  function drawSkyGL(c) {
    const { gl, u } = glState;
    gl.uniform2f(u.u_res, sw, sh);
    gl.uniform2f(u.u_ptr, px, py);
    gl.uniform1f(u.u_time, (time * 0.0055) % (Math.PI * 2));
    gl.uniform1f(u.u_energy, energy);
    gl.uniform3f(u.u_base, c.base[0] / 255, c.base[1] / 255, c.base[2] / 255);
    gl.uniform3f(u.u_f0, c.fields[0][0] / 255, c.fields[0][1] / 255, c.fields[0][2] / 255);
    gl.uniform3f(u.u_f1, c.fields[1][0] / 255, c.fields[1][1] / 255, c.fields[1][2] / 255);
    gl.uniform3f(u.u_f2, c.fields[2][0] / 255, c.fields[2][1] / 255, c.fields[2][2] / 255);
    gl.uniform3f(u.u_ink, c.ink[0] / 255, c.ink[1] / 255, c.ink[2] / 255);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  function drawSky2D(ctx2d, w, h, c, playing) {
    if (!ctx2d) return;
    ctx2d.fillStyle = rgba(c.base);
    ctx2d.fillRect(0, 0, w, h);
    const R = Math.max(w, h);
    const ox = px * w * 0.04, oy = -py * h * 0.04;
    const spots = [
      [0.26, 0.30, 0.88, 0.72, 0.029, 0.0],
      [0.75, 0.60, 0.78, 0.62, 0.021, 2.1],
      [0.50, 0.90, 0.66, 0.48, 0.016, 4.2]
    ];
    for (let i = 0; i < spots.length; i++) {
      const [x, y, r, a, f, ph] = spots[i];
      const cx = w * (x + 0.09 * Math.sin(time * f * 6.283 + ph)) + ox * (i + 1) * 0.45;
      const cy = h * (y + 0.07 * Math.cos(time * f * 4.1 + ph)) + oy * (i + 1) * 0.45;
      const grad = ctx2d.createRadialGradient(cx, cy, 0, cx, cy, R * r);
      const breath = (playing ? 0.92 + 0.08 * Math.sin(time * 0.4 + i) : 0.82) + energy * 0.12;
      grad.addColorStop(0, rgba(c.fields[i], Math.min(1, a * breath)));
      grad.addColorStop(1, rgba(c.fields[i], 0));
      ctx2d.fillStyle = grad;
      ctx2d.fillRect(0, 0, w, h);
    }
    const veil = ctx2d.createRadialGradient(w * 0.5 + ox, h * 0.46 + oy, 0, w * 0.5, h * 0.46, R * 0.58);
    veil.addColorStop(0, rgba(c.ink, 0.06 + energy * 0.07));
    veil.addColorStop(1, rgba(c.ink, 0));
    ctx2d.fillStyle = veil;
    ctx2d.fillRect(0, 0, w, h);
  }

  function currentShape() {
    const target = aperturePoints(activeSceneId, vw, vh);
    if (morph >= 1) {
      fromShape = null;
      return target;
    }
    const prev = fromShape && fromShapeW === vw && fromShapeH === vh
      ? fromShape
      : (fromSceneId ? aperturePoints(fromSceneId, vw, vh) : null);
    if (!prev) return target;
    const t = easeInOut(morph);
    return {
      pts: target.pts.map((p, i) => [
        prev.pts[i][0] + (p[0] - prev.pts[i][0]) * t,
        prev.pts[i][1] + (p[1] - prev.pts[i][1]) * t
      ]),
      cx: prev.cx + (target.cx - prev.cx) * t,
      cy: prev.cy + (target.cy - prev.cy) * t,
      aw: prev.aw + (target.aw - prev.aw) * t,
      ah: prev.ah + (target.ah - prev.ah) * t
    };
  }

  function drawMullions(id, alpha, shape, left, top) {
    if (alpha < 0.02) return;
    if (id === 'rain-desk') {
      fg.strokeStyle = `rgba(9,11,15,${(0.58 * alpha).toFixed(3)})`;
      fg.lineWidth = 3;
      fg.beginPath();
      fg.moveTo(shape.cx - shape.aw * 0.12, top);
      fg.lineTo(shape.cx - shape.aw * 0.12, top + shape.ah);
      fg.moveTo(left, shape.cy + shape.ah * 0.12);
      fg.lineTo(left + shape.aw, shape.cy + shape.ah * 0.12);
      fg.stroke();
    } else if (id === 'forest-stream') {
      fg.fillStyle = `rgba(9,11,15,${(0.74 * alpha).toFixed(3)})`;
      fg.fillRect(shape.cx - 4, top, 8, shape.ah);
    } else if (id === 'classic-lofi') {
      fg.strokeStyle = `rgba(12,9,16,${(0.28 * alpha).toFixed(3)})`;
      fg.lineWidth = 2;
      for (let i = 1; i <= 5; i++) {
        const y = top + (shape.ah * 0.56 * i) / 6;
        fg.beginPath();
        fg.moveTo(left, y);
        fg.lineTo(left + shape.aw, y);
        fg.stroke();
      }
    }
  }

  function drawFX(c, s, dt, speed, hasSkyBg) {
    if (!fg) return;
    if (!hasSkyBg) fg.clearRect(0, 0, vw, vh);

    const L = s.layers || {};
    const amt = k => L[k]?.on ? clamp(0.22 + (L[k].volume ?? 0.5) * 0.85, 0, 1) : 0;
    const step = reduce.matches ? 0 : dt * speed;
    const shape = currentShape();
    const left = shape.cx - shape.aw / 2;
    const top = shape.cy - shape.ah / 2;
    const sleepProg = clamp(Number.isFinite(s.sleepProgress) ? s.sleepProgress : 0, 0, 1);
    const sleepDark = 1 - sleepProg;
    const bellWarm = bellTimer > 0 && !reduce.matches
      ? Math.sin(Math.pow(clamp(1 - bellTimer / 4, 0, 1), 0.72) * Math.PI)
      : 0;
    const playBoost = 0.62 + 0.38 * playBlend + energy * 0.14;

    if (s.muted || (L.thunder && L.thunder.on === false)) {
      storm.flash = 0;
      storm.echoDelay = 0;
      storm.echoPeak = 0;
    }

    // 1. Interior world clipped to the architectural aperture
    fg.save?.();
    buildSmoothPath(fg, shape.pts);
    fg.clip?.();

    // 1a. Ocean — calm translucent tidal light bands inside the aperture
    const oceanAmt = amt('ocean');
    if (oceanAmt || activeSceneId === 'ocean-night') {
      const seaWeight = oceanAmt || 0.35;
      const sz = L.ocean?.size ?? 0.55;
      const dist = L.ocean?.distance ?? 0.5;
      const baseY = top + shape.ah * (0.64 - dist * 0.08);
      for (let b = 0; b < 2; b++) {
        const phase = time * (0.36 + b * 0.14) + b * 2.2;
        const y0 = baseY + b * shape.ah * 0.14 + Math.sin(phase) * (2 + sz * 4);
        const bandH = shape.ah * (0.16 + sz * 0.08);
        const alpha = (0.045 + b * 0.015) * seaWeight * playBoost;
        const gr = fg.createLinearGradient(0, y0 - bandH * 0.5, 0, y0 + bandH);
        gr.addColorStop(0, rgba(c.ink, 0));
        gr.addColorStop(0.5, rgba(c.ink, alpha));
        gr.addColorStop(1, rgba(c.ink, 0));
        fg.fillStyle = gr;
        fg.fillRect(left, y0 - bandH * 0.5, shape.aw, bandH * 1.5);
      }
    }

    // 1b. Stream — restrained horizontal water-caustic ripples
    const streamAmt = amt('stream');
    const flow = L.stream?.flow ?? 0.5;
    fill(caustics, Math.round(6 * streamAmt), () => ({
      x: rnd(-0.2, 1.1), y: rnd(0.58, 0.92),
      len: rnd(0.18, 0.36), v: rnd(0.06, 0.14), p: rnd(0, 6.283), a: rnd(0.04, 0.09)
    }));
    if (caustics.length) {
      fg.lineCap = 'round';
      for (const r of caustics) {
        r.x += r.v * (0.55 + flow * 1.1) * step;
        if (r.x - r.len > 1.15) { r.x = -0.05; r.y = rnd(0.58, 0.92); }
        const rx = left + r.x * shape.aw, ry = top + r.y * shape.ah, rlen = r.len * shape.aw;
        const shimmer = r.a * streamAmt * (0.65 + 0.35 * Math.sin(time * (1.2 + flow) + r.p));
        const gr = fg.createLinearGradient(rx - rlen, ry, rx, ry);
        gr.addColorStop(0, rgba(c.ink, 0));
        gr.addColorStop(0.5, rgba(c.ink, shimmer));
        gr.addColorStop(1, rgba(c.ink, 0));
        fg.strokeStyle = gr;
        fg.lineWidth = 1.4;
        const dy = Math.sin(time * 0.9 + r.p) * 3.5;
        fg.beginPath();
        fg.moveTo(rx - rlen, ry);
        fg.quadraticCurveTo(rx - rlen * 0.5, ry + dy, rx, ry);
        fg.stroke();
      }
    }

    // 1c. Wind — sparse curved breeze wisps + tiny drifting pollen
    const windAmt = amt('wind');
    const wInt = L.wind?.intensity ?? 0.5, wPitch = L.wind?.pitch ?? 0.35;
    fill(ribbons, Math.round(3 * windAmt * (0.6 + wInt * 0.6)), () => ({
      x: rnd(-0.2, 1.1), y: rnd(0.18, 0.80),
      len: rnd(0.28, 0.55), v: rnd(0.09, 0.18), p: rnd(0, 6.283), a: rnd(0.032, 0.068)
    }));
    if (ribbons.length) {
      fg.lineCap = 'round';
      for (const b of ribbons) {
        b.x += b.v * (0.5 + wInt * 1.1) * step;
        if (b.x - b.len > 1.15) { b.x = -0.1; b.y = rnd(0.18, 0.80); }
        const bx = left + b.x * shape.aw, by = top + b.y * shape.ah, blen = b.len * shape.aw;
        const curve = (8 + wPitch * 14) * Math.sin(time * (0.6 + wPitch * 0.8) + b.p);
        const gr = fg.createLinearGradient(bx - blen, by, bx, by);
        gr.addColorStop(0, rgba(c.ink, 0));
        gr.addColorStop(0.45, rgba(c.ink, b.a * windAmt));
        gr.addColorStop(1, rgba(c.ink, 0));
        fg.strokeStyle = gr;
        fg.lineWidth = 1.0;
        fg.beginPath();
        fg.moveTo(bx - blen, by + curve * 0.3);
        fg.bezierCurveTo(bx - blen * 0.66, by - curve, bx - blen * 0.33, by + curve, bx, by - curve * 0.25);
        fg.stroke();
      }
    }
    fill(pollens, Math.round(6 * windAmt * (0.5 + wInt * 0.6)), () => ({
      x: rnd(0, 1), y: rnd(0.1, 0.9), v: rnd(0.04, 0.1), p: rnd(0, 6.283), r: rnd(0.8, 1.4)
    }));
    for (const m of pollens) {
      m.x += m.v * (0.5 + wInt) * step;
      m.y += Math.sin(time * (0.9 + wPitch) + m.p) * 0.025 * step;
      if (m.x > 1.05) { m.x = -0.05; m.y = rnd(0.1, 0.9); }
      fg.fillStyle = rgba(c.ink, 0.14 * windAmt * (0.6 + 0.4 * Math.sin(time * 1.5 + m.p)));
      fg.beginPath();
      fg.arc(left + m.x * shape.aw, top + m.y * shape.ah, m.r, 0, 6.283);
      fg.fill();
    }

    // 1d. Noise — sparse atmospheric dust motes floating in aperture light
    const noiseAmt = amt('noise');
    const nCol = L.noise?.color ?? 'brown', nBright = L.noise?.brightness ?? 0.65;
    const dustTint = nCol === 'white' ? [236, 240, 248] : nCol === 'pink' ? [238, 206, 208] : [214, 186, 152];
    const dustColor = mix(c.ink, dustTint, 0.55);
    fill(motes, Math.round(12 * noiseAmt), () => ({
      x: rnd(0.06, 0.94), y: rnd(0.06, 0.94), p: rnd(0, 6.283), f: rnd(0.18, 0.44), r: rnd(0.7, 1.5)
    }));
    for (const d of motes) {
      d.x += Math.sin(time * d.f + d.p) * 0.015 * step;
      d.y += Math.cos(time * d.f * 0.8 + d.p * 1.3) * 0.014 * step;
      if (d.x < 0) d.x = 1; else if (d.x > 1) d.x = 0;
      if (d.y < 0) d.y = 1; else if (d.y > 1) d.y = 0;
      const a = noiseAmt * (0.08 + 0.12 * nBright) * (0.55 + 0.45 * Math.sin(time * d.f * 2 + d.p));
      fg.fillStyle = rgba(dustColor, a);
      fg.beginPath();
      fg.arc(left + d.x * shape.aw, top + d.y * shape.ah, d.r * (0.75 + 0.35 * nBright), 0, 6.283);
      fg.fill();
    }

    // 1e. Fire — warm hearth glow from aperture base + restrained rising sparks
    const fireAmt = amt('fire');
    const fInt = L.fire?.intensity ?? 0.6, fCrackle = L.fire?.crackle ?? 0.45;
    if (fireAmt) {
      const flicker = reduce.matches ? 0.92 : 0.88 + 0.12 * Math.sin(time * (2.6 + fCrackle * 3.2)) * Math.cos(time * 1.4);
      const hg = fg.createRadialGradient(
        shape.cx, top + shape.ah * 1.02, 8,
        shape.cx, top + shape.ah * 0.9, Math.max(shape.aw, shape.ah) * (0.56 + fInt * 0.16)
      );
      hg.addColorStop(0, rgba([255, 198, 128], 0.42 * fireAmt * flicker * playBoost));
      hg.addColorStop(0.48, rgba([224, 108, 48], 0.22 * fireAmt * flicker * playBoost));
      hg.addColorStop(1, 'rgba(20,14,11,0)');
      fg.fillStyle = hg;
      fg.fillRect(left, top, shape.aw, shape.ah);
    }
    if (!reduce.matches) {
      if (fireAmt && s.playing) {
        emberClock += dt;
        const cap = Math.max(2, Math.round(6 * fireAmt * (0.5 + fInt * 0.7)));
        if (emberClock > (0.9 - fCrackle * 0.4) && embers.length < cap) {
          emberClock = 0;
          embers.push({ x: rnd(0.24, 0.76), y: rnd(0.88, 0.98), v: rnd(0.11, 0.22), p: rnd(0, 6.283), r: rnd(1.0, 1.8), life: 1 });
        }
      }
      for (let i = embers.length - 1; i >= 0; i--) {
        const e = embers[i];
        e.y -= e.v * (0.7 + fInt * 0.5) * dt;
        e.x += Math.sin(time * 1.8 + e.p) * 0.035 * dt;
        e.life -= dt / 2.6;
        if (e.life <= 0 || e.y < 0.06 || !fireAmt) embers.splice(i, 1);
      }
    } else {
      embers.length = 0;
    }
    for (const e of embers) {
      const a = clamp(e.life, 0, 1) * 0.62 * fireAmt;
      const ex = left + e.x * shape.aw, ey = top + e.y * shape.ah;
      fg.fillStyle = rgba([255, 152, 72], a * 0.28);
      fg.beginPath(); fg.arc(ex, ey, e.r * 2.6, 0, 6.283); fg.fill();
      fg.fillStyle = rgba([255, 224, 174], a);
      fg.beginPath(); fg.arc(ex, ey, e.r, 0, 6.283); fg.fill();
    }

    // 1f. Rain — sparse 1–3 slow glass condensation tracks with softly re-fogging trails
    const rainAmt = amt('rain');
    const rInt = L.rain?.intensity ?? 0.5;
    if (!reduce.matches) {
      if (rainAmt && s.playing) {
        dropClock += dt;
        const maxDrops = rInt > 0.68 ? 3 : rInt > 0.3 ? 2 : 1;
        if (dropClock > (3.4 - rInt * 1.3) && condDrops.length < maxDrops) {
          dropClock = 0;
          condDrops.push({
            x: rnd(0.16, 0.84), y: rnd(0.06, 0.26),
            v: rnd(0.032, 0.062) * (0.8 + rInt * 0.5),
            len: 3, life: 1
          });
        }
      }
      for (let i = condDrops.length - 1; i >= 0; i--) {
        const d = condDrops[i];
        d.y += d.v * dt;
        d.len = Math.min(shape.ah * 0.22, d.len + d.v * dt * shape.ah * 0.65);
        d.life -= dt / 6.5;
        if (d.life <= 0 || d.y > 0.96 || !rainAmt) condDrops.splice(i, 1);
      }
    } else {
      condDrops.length = 0;
    }
    if (condDrops.length) {
      fg.lineCap = 'round';
      for (const d of condDrops) {
        const dx = left + d.x * shape.aw;
        const dy = top + d.y * shape.ah;
        const trackTop = Math.max(top, dy - d.len);
        const tg = fg.createLinearGradient(dx, trackTop, dx, dy);
        tg.addColorStop(0, 'rgba(255,255,255,0)');
        tg.addColorStop(1, rgba(c.ink, 0.26 * clamp(d.life, 0, 1) * rainAmt));
        fg.strokeStyle = tg;
        fg.lineWidth = 1.4;
        fg.beginPath();
        fg.moveTo(dx, trackTop);
        fg.lineTo(dx, dy);
        fg.stroke();
        fg.fillStyle = rgba([230, 240, 250], 0.44 * clamp(d.life, 0, 1) * rainAmt);
        fg.beginPath();
        fg.arc(dx, dy, 1.7, 0, 6.283);
        fg.fill();
      }
    }

    // 1g. Night — sparse asynchronously pulsing fireflies
    const nightAmt = amt('night');
    const nPop = L.night?.population ?? 0.45, nDist = L.night?.distance ?? 0.65;
    fill(flies, Math.round(8 * nightAmt * (0.4 + nPop * 0.8)), () => ({
      x: rnd(0.1, 0.9), y: rnd(0.26, 0.88),
      p: rnd(0, 6.283), f: rnd(0.22, 0.50), r: rnd(1.0, 1.9)
    }));
    if (flies.length) {
      const flyCore = mix(c.ink, [238, 246, 210], 0.45);
      const scale = 1.15 - nDist * 0.4;
      for (const f of flies) {
        f.x += Math.sin(time * f.f + f.p) * 0.018 * step;
        f.y += Math.cos(time * f.f * 0.72 + f.p * 1.4) * 0.015 * step;
        const pulse = Math.pow(Math.max(0, Math.sin(time * f.f * 1.9 + f.p)), 3);
        const a = (reduce.matches ? 0.30 : pulse) * 0.58 * nightAmt;
        if (a < 0.012) continue;
        const fx = left + clamp(f.x, 0.04, 0.96) * shape.aw;
        const fy = top + clamp(f.y, 0.08, 0.92) * shape.ah;
        const r = f.r * scale;
        fg.fillStyle = rgba(c.ink, a * 0.16);
        fg.beginPath(); fg.arc(fx, fy, r * 4.2, 0, 6.283); fg.fill();
        fg.fillStyle = rgba(flyCore, a);
        fg.beginPath(); fg.arc(fx, fy, r * 0.9, 0, 6.283); fg.fill();
      }
    }

    // 1h. Paused frosted mist inside aperture (clears over 0.8s on playback)
    const mistAlpha = (1 - clamp(playBlend, 0, 1)) * 0.34;
    if (mistAlpha > 0.008) {
      fg.fillStyle = `rgba(14,17,23,${mistAlpha.toFixed(3)})`;
      fg.fillRect(left, top, shape.aw, shape.ah);
    }

    // 1i. Event-driven thunder cloud bloom inside aperture (biased to strike side, alpha <= 0.14)
    const thunderAmt = s.muted ? 0 : amt('thunder');
    const thunderBloom = reduce.matches
      ? (thunderAmt > 0 ? Math.min(0.06, 0.055 * thunderAmt) : 0)
      : (storm.flash > 0.004 ? Math.min(0.14, Math.pow(storm.flash, 1.25) * 0.14) : 0);
    if (thunderBloom > 0.003) {
      const fx = reduce.matches ? shape.cx : shape.cx + storm.side * shape.aw * 0.38;
      const fy = top + shape.ah * 0.22;
      const rad = Math.max(shape.aw, shape.ah) * 0.88;
      const tg = fg.createRadialGradient(fx, fy, 4, fx, fy, rad);
      const cloudCol = mix(c.ink, [226, 238, 252], 0.55);
      tg.addColorStop(0, rgba(cloudCol, thunderBloom));
      tg.addColorStop(0.55, rgba(c.ink, thunderBloom * 0.42));
      tg.addColorStop(1, rgba(cloudCol, 0));
      fg.fillStyle = tg;
      fg.fillRect(left, top, shape.aw, shape.ah);
    }

    // 1j. Pomodoro 4.0s Dawn wash inside aperture
    if (bellWarm > 0.004) {
      const dg = fg.createLinearGradient(0, top, 0, top + shape.ah);
      dg.addColorStop(0, rgba([248, 218, 168], 0.32 * bellWarm));
      dg.addColorStop(1, rgba([248, 218, 168], 0.06 * bellWarm));
      fg.fillStyle = dg;
      fg.fillRect(left, top, shape.aw, shape.ah);
    }

    // 1k. Architectural interior mullions / blind slats (crossfaded during morph)
    const mT = morph < 1 && fromSceneId ? easeInOut(morph) : 1;
    if (mT < 1 && fromSceneId) drawMullions(fromSceneId, 1 - mT, shape, left, top);
    drawMullions(activeSceneId, mT, shape, left, top);

    // 1l. Sleep fade matte roller blind descending smoothly from window top
    if (sleepProg > 0.002) {
      const blindH = shape.ah * sleepProg;
      fg.fillStyle = 'rgba(9,11,15,0.92)';
      fg.fillRect(left, top, shape.aw, blindH);
      fg.strokeStyle = rgba(c.ink, 0.25 * sleepDark);
      fg.lineWidth = 1;
      fg.beginPath();
      fg.moveTo(left, top + blindH);
      fg.lineTo(left + shape.aw, top + blindH);
      fg.stroke();
    }

    // 1m. Inner recessed bevel shadow along aperture perimeter
    fg.strokeStyle = 'rgba(0,0,0,0.48)';
    fg.lineWidth = 8;
    buildSmoothPath(fg, shape.pts);
    fg.stroke();
    fg.restore?.();

    // 2. Dark architectural room wall (#090b0f evenodd cutout masking #sky outside window)
    buildOuterWallPath(fg, vw, vh, shape.pts);
    fg.fillStyle = '#090b0f';
    fg.fill('evenodd');

    // 3. Directional room-wall ambient spill, dawn wall glow, & cast thunder shadow (clipped to wall)
    fg.save?.();
    buildOuterWallPath(fg, vw, vh, shape.pts);
    fg.clip?.('evenodd');

    const lx = (c.light[0] - 0.5) * -1;
    const ly = (c.light[1] - 0.5) * -1;
    const spillX = shape.cx + lx * shape.aw * 0.55;
    const spillY = shape.cy + ly * shape.ah * 0.62 + (activeSceneId === 'fire-cabin' ? -shape.ah * 0.1 : shape.ah * 0.26);
    const spillR = Math.max(shape.aw, shape.ah) * 1.15;
    const spillCol = bellWarm > 0.02 ? mix(c.ink, [246, 215, 167], bellWarm * 0.78) : c.ink;
    const spillAlpha = (0.075 + 0.065 * playBoost + bellWarm * 0.12) * sleepDark;
    if (spillAlpha > 0.002) {
      const wg = fg.createRadialGradient(spillX, spillY, shape.aw * 0.12, spillX, spillY, spillR);
      wg.addColorStop(0, rgba(spillCol, spillAlpha));
      wg.addColorStop(0.55, rgba(c.fields[0], spillAlpha * 0.42));
      wg.addColorStop(1, 'rgba(9,11,15,0)');
      fg.fillStyle = wg;
      fg.fillRect(0, 0, vw, vh);
    }

    if (bellWarm > 0.004) {
      const upperDawn = fg.createLinearGradient(0, 0, 0, top + shape.ah * 0.45);
      upperDawn.addColorStop(0, rgba([248, 214, 162], 0.16 * bellWarm));
      upperDawn.addColorStop(1, 'rgba(248,214,162,0)');
      fg.fillStyle = upperDawn;
      fg.fillRect(0, 0, vw, vh * 0.65);
    }

    // Cast diagonal window frame + mullion shadow projection on dark room wall during thunder
    if (storm.flash > 0.004 && !reduce.matches) {
      const castDirX = -storm.side * 1.35;
      const castAlpha = Math.min(0.14, storm.flash * 0.13);
      const castCol = mix(c.ink, [225, 236, 252], 0.6);
      const skewX = castDirX * vw * 0.28;
      const skewY = vh * 0.24;
      const topL = [shape.cx - shape.aw * 0.45, shape.cy - shape.ah * 0.42];
      const topR = [shape.cx + shape.aw * 0.45, shape.cy - shape.ah * 0.42];
      const botR = [topR[0] + skewX, shape.cy + shape.ah * 0.5 + skewY];
      const botL = [topL[0] + skewX, shape.cy + shape.ah * 0.5 + skewY];
      const lg = fg.createLinearGradient(shape.cx, shape.cy, shape.cx + skewX, shape.cy + shape.ah * 0.5 + skewY);
      lg.addColorStop(0, rgba(castCol, castAlpha));
      lg.addColorStop(1, rgba(castCol, 0));
      fg.fillStyle = lg;
      fg.beginPath();
      fg.moveTo(topL[0], topL[1]);
      fg.lineTo(topR[0], topR[1]);
      fg.lineTo(botR[0], botR[1]);
      fg.lineTo(botL[0], botL[1]);
      fg.closePath();
      fg.fill();

      if (activeSceneId === 'rain-desk' || activeSceneId === 'forest-stream' || activeSceneId === 'classic-lofi') {
        fg.strokeStyle = `rgba(9,11,15,${(castAlpha * 3.8).toFixed(3)})`;
        fg.lineWidth = Math.max(4, shape.aw * 0.025);
        fg.beginPath();
        const mx = activeSceneId === 'rain-desk' ? shape.cx - shape.aw * 0.12 : shape.cx;
        fg.moveTo(mx, shape.cy - shape.ah * 0.42);
        fg.lineTo(mx + skewX, shape.cy + shape.ah * 0.5 + skewY);
        fg.stroke();
      }
    }
    fg.restore?.();

    // 4. Crisp 1px Specular Highlight on aperture rim
    buildSmoothPath(fg, shape.pts);
    const rimGrad = fg.createLinearGradient(left, top, left + shape.aw, top + shape.ah);
    rimGrad.addColorStop(0, rgba(c.ink, (0.34 + 0.18 * playBoost) * sleepDark));
    rimGrad.addColorStop(0.5, `rgba(237,232,223,${(0.12 * sleepDark).toFixed(3)})`);
    rimGrad.addColorStop(1, rgba(c.ink, 0.08 * sleepDark));
    fg.strokeStyle = rimGrad;
    fg.lineWidth = 1.1;
    fg.stroke();
  }

  function needsLoop(s) {
    if (reduce.matches) return false;
    if (s.playing) return true;
    const playTarget = s.playing ? 1 : 0;
    const sleepProg = Number.isFinite(s.sleepProgress) ? s.sleepProgress : 0;
    return (
      blend < 1 ||
      morph < 1 ||
      Math.abs(playBlend - playTarget) > 0.002 ||
      energy > 0.002 ||
      storm.flash > 0.003 ||
      storm.echoDelay > 0 ||
      bellTimer > 0.003 ||
      sleepProg > 0.002 ||
      condDrops.length > 0 ||
      embers.length > 0
    );
  }

  function frame(now) {
    raf = 0;
    dirty = false;
    const s = read();
    const dt = last ? Math.min(0.1, Math.max(0, (now - last) / 1000)) : 0;
    last = now;

    const targetId = palettes[s.id] ? s.id : 'rain-desk';
    const pal = paletteFor(targetId);
    if (!current) {
      current = pal;
      activeSceneId = targetId;
      fromShape = null;
      blend = 1;
      morph = 1;
    } else if (targetId !== activeSceneId) {
      from = colours();
      fromShape = currentShape();
      fromShapeW = vw;
      fromShapeH = vh;
      current = pal;
      fromSceneId = activeSceneId;
      activeSceneId = targetId;
      blend = reduce.matches ? 1 : 0;
      morph = reduce.matches ? 1 : 0;
      condDrops.length = 0;
      embers.length = 0;
    }

    if (playBlend < 0) playBlend = s.playing ? 1 : 0;
    const playTarget = s.playing ? 1 : 0;

    if (reduce.matches) {
      blend = 1;
      morph = 1;
      playBlend = playTarget;
      storm.flash = 0;
      storm.echoDelay = 0;
      storm.echoPeak = 0;
      bellTimer = 0;
      px = 0;
      py = 0;
    } else {
      blend = Math.min(1, blend + dt / 0.9);
      morph = Math.min(1, morph + dt / 0.9);
      if (Math.abs(playBlend - playTarget) > 0.002) {
        const dir = playTarget > playBlend ? 1 : -1;
        playBlend = clamp(playBlend + dir * (dt / 0.8), 0, 1);
      } else {
        playBlend = playTarget;
      }

      if (storm.flash > 0) {
        storm.flash = Math.max(0, storm.flash - dt / 0.75);
        if (storm.flash < 0.003) storm.flash = 0;
      }
      if (storm.echoDelay > 0) {
        storm.echoDelay = Math.max(0, storm.echoDelay - dt);
        if (storm.echoDelay === 0 && storm.echoPeak > 0) {
          storm.flash = Math.max(storm.flash, storm.echoPeak);
          storm.echoPeak = 0;
        }
      }
      if (bellTimer > 0) {
        bellTimer = Math.max(0, bellTimer - dt);
        if (bellTimer < 0.003) bellTimer = 0;
      }

      const k = 1 - Math.exp(-dt * 2.4);
      px += (ptx - px) * k;
      py += (pty - py) * k;
    }

    sampleEnergy(s.playing, dt);

    const speed = s.playing ? 1 + energy * 0.42 : 0.34;
    if (!reduce.matches && (s.playing || blend < 1 || morph < 1)) time += dt * speed;
    const c = colours();

    const useGL = !!(glState && !glLost);
    const fxFallback = !useGL && !!fg;
    if (useGL) drawSkyGL(c);
    else if (fxFallback) drawSky2D(fg, vw, vh, c, s.playing);
    else drawSky2D(sky2d, sw, sh, c, s.playing);

    drawFX(c, s, dt, speed, fxFallback);
    if (needsLoop(s)) {
      schedule();
    } else {
      last = 0;
    }
  }

  function redrawOnce() {
    dirty = true;
    if (document.hidden) return;
    if (!raf) {
      if (!pending) last = 0;
      raf = requestAnimationFrame(frame);
    }
  }

  function schedule() {
    if (raf || pending || document.hidden || reduce.matches) return;
    // ~30 fps is plenty for serene drifting light and particles.
    pending = true;
    setTimeout(() => {
      pending = false;
      if (!raf && !document.hidden && !reduce.matches) raf = requestAnimationFrame(frame);
    }, 33);
  }

  if (fg) {
    canvas.addEventListener('webglcontextlost', e => {
      e.preventDefault();
      glLost = true;
      redrawOnce();
    });
    canvas.addEventListener('webglcontextrestored', () => {
      glState = createGL(canvas);
      glLost = !glState;
      size();
      redrawOnce();
    });
  }

  addEventListener('pointermove', e => {
    if (reduce.matches) return;
    ptx = clamp((e.clientX / Math.max(1, innerWidth) - 0.5) * 2, -1, 1);
    pty = clamp(-(e.clientY / Math.max(1, innerHeight) - 0.5) * 2, -1, 1);
  }, { passive: true });
  const resetPtr = () => { ptx = 0; pty = 0; };
  document.addEventListener('pointerleave', resetPtr);
  addEventListener('blur', resetPtr);

  addEventListener('resize', () => {
    size();
    redrawOnce();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      storm.flash = 0;
      storm.echoDelay = 0;
      storm.echoPeak = 0;
    } else {
      last = 0;
      redrawOnce();
    }
  });
  reduce.addEventListener?.('change', () => {
    last = 0;
    redrawOnce();
  });

  size();
  raf = requestAnimationFrame(frame);

  function refresh() {
    redrawOnce();
  }
  refresh.thunder = ({ dist = 0.5, side = 0, peak = 0.7 } = {}) => {
    if (document.hidden) return;
    if (reduce.matches) {
      storm.flash = 0;
      storm.echoDelay = 0;
      storm.echoPeak = 0;
      redrawOnce();
      return;
    }
    const d = clamp(Number.isFinite(dist) ? dist : 0.5, 0, 1);
    const sd = clamp(Number.isFinite(side) ? side : 0, -1, 1);
    const pk = clamp(Number.isFinite(peak) ? peak : 0.7, 0.1, 1.5);
    storm.dist = d;
    storm.side = sd;
    storm.peak = pk;
    const strength = clamp((0.42 + 0.58 * (1 - d)) * (0.7 + 0.3 * pk), 0.32, 1);
    storm.flash = Math.max(storm.flash, strength);
    if (d < 0.45) {
      storm.echoDelay = 0.36;
      storm.echoPeak = Math.min(0.68, strength * 0.65);
    } else {
      storm.echoDelay = 0;
      storm.echoPeak = 0;
    }
    redrawOnce();
  };
  refresh.bell = () => {
    bellTimer = reduce.matches ? 0 : 4.0;
    redrawOnce();
  };
  return refresh;
}

export const inkFor = id => (palettes[id] ?? palettes['rain-desk']).ink;
export const inkRgbFor = id => hex(inkFor(id)).join(', ');
export const baseFor = id => (palettes[id] ?? palettes['rain-desk']).base;

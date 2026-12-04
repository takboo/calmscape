// Dual-layer generative atmosphere:
// 1. #sky — low-res WebGL organic mesh-gradient & silk-veil shader (with Canvas 2D fallback)
// 2. #fx  — crisp 2D atmospheric micro-phenomena for all 8 ambient layers
// Driven smoothly by scene palettes, pointer parallax, and live audio energy; capped at ~30 fps.
const palettes = {
  'rain-desk':    { base: '#0f151d', fields: ['#283e56', '#192838', '#47617d'], ink: '#a9c1d9' },
  'fire-cabin':   { base: '#140e0b', fields: ['#5c321d', '#2b1810', '#8f542f'], ink: '#f2b27a' },
  'ocean-night':  { base: '#0a1318', fields: ['#153d4b', '#0d2530', '#2b616e'], ink: '#8cc9d4' },
  'forest-stream':{ base: '#0d1410', fields: ['#22412c', '#142419', '#3d5c3f'], ink: '#b4d3a6' },
  'deep-focus':   { base: '#0c0c10', fields: ['#232230', '#14141c', '#353244'], ink: '#b9b4c9' },
  'classic-lofi': { base: '#130e18', fields: ['#402a4b', '#21172a', '#70415c'], ink: '#e7b3c4' }
};

const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const rgba = (c, a = 1) => `rgba(${Math.round(c[0])},${Math.round(c[1])},${Math.round(c[2])},${a.toFixed(4)})`;
const rnd = (a, b) => a + Math.random() * (b - a);
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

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
  let px = 0, py = 0, ptx = 0, pty = 0;
  let bins = null, energy = 0, lastPublished = -1;

  // Particle & phenomena pools for all 8 ambient layers
  const drops = [], ripples = [], bokeh = [], ribbons = [], pollens = [];
  const embers = [], caustics = [], flies = [], motes = [];
  const storm = { timer: 4, flash: 0, echo: 0, x: 0.5, y: 0.16, r: 0.45 };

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
    return { base: hex(p.base), fields: p.fields.map(hex), ink: hex(p.ink) };
  }

  function colours() {
    if (blend >= 1 || !from) return current;
    const t = blend * blend * (3 - 2 * blend);
    return {
      base: mix(from.base, current.base, t),
      fields: current.fields.map((f, i) => mix(from.fields[i], f, t)),
      ink: mix(from.ink, current.ink, t)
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

  function drawFX(c, s, dt, speed, hasSkyBg) {
    if (!fg) return;
    if (!hasSkyBg) fg.clearRect(0, 0, vw, vh);
    const L = s.layers || {};
    const amt = k => L[k]?.on ? clamp(0.22 + L[k].volume * 0.85, 0, 1) : 0;
    const step = reduce.matches ? 0 : dt * speed;

    // 1. Thunder — rare, ultra-gentle distant cloud-horizon glow bloom (alpha <= 0.14)
    const thunderAmt = amt('thunder');
    if (thunderAmt) {
      const freq = L.thunder?.frequency ?? 'occasional';
      const [lo, hi] = freq === 'frequent' ? [5.5, 11] : freq === 'rare' ? [16, 28] : [9.5, 17];
      if (!reduce.matches) {
        storm.timer -= step;
        if (storm.timer <= 0) {
          storm.timer = rnd(lo, hi);
          storm.flash = 1;
          storm.echo = Math.random() < 0.45 ? 0.65 : 0;
          storm.x = rnd(0.18, 0.82);
          storm.y = rnd(0.06, 0.24);
          storm.r = rnd(0.36, 0.58);
        }
        if (storm.flash > 0) {
          storm.flash = Math.max(0, storm.flash - dt * 0.62);
          if (storm.echo > 0 && storm.flash < 0.42) {
            storm.flash = Math.max(storm.flash, storm.echo);
            storm.echo = 0;
          }
        }
      }
      const glow = (reduce.matches ? 0.28 : Math.pow(storm.flash, 1.6)) * Math.min(0.14, 0.13 * thunderAmt);
      if (glow > 0.004) {
        const cx = vw * storm.x, cy = vh * storm.y, rad = Math.max(vw, vh) * storm.r;
        const gr = fg.createRadialGradient(cx, cy, 0, cx, cy, rad);
        const cloudCol = mix(c.ink, [232, 240, 250], 0.45);
        gr.addColorStop(0, rgba(cloudCol, glow));
        gr.addColorStop(0.5, rgba(c.ink, glow * 0.42));
        gr.addColorStop(1, rgba(c.ink, 0));
        fg.fillStyle = gr;
        fg.fillRect(0, 0, vw, vh * 0.65);
      }
    } else {
      storm.flash = 0;
    }

    // 2. Ocean — layered translucent undulating tidal light bands + horizon shimmer
    const oceanAmt = amt('ocean');
    if (oceanAmt) {
      const sz = L.ocean?.size ?? 0.55;
      const dist = L.ocean?.distance ?? 0.5;
      const baseY = vh * (0.76 - dist * 0.06);
      const softness = 1 - dist * 0.35;
      for (let b = 0; b < 3; b++) {
        const phase = time * (0.42 + b * 0.14) + b * 2.1;
        const y0 = baseY + b * vh * 0.055 + Math.sin(phase) * vh * (0.012 + sz * 0.018);
        const amp = (8 + sz * 18) * (0.7 + b * 0.25);
        const bandH = vh * (0.09 + sz * 0.06);
        const alpha = (0.042 + b * 0.012) * oceanAmt * softness * (0.75 + 0.25 * Math.sin(phase * 0.8));
        const gr = fg.createLinearGradient(0, y0 - bandH * 0.6, 0, y0 + bandH);
        gr.addColorStop(0, rgba(c.ink, 0));
        gr.addColorStop(0.45, rgba(c.ink, alpha));
        gr.addColorStop(1, rgba(c.ink, 0));
        fg.fillStyle = gr;
        fg.beginPath();
        fg.moveTo(0, y0 + bandH);
        const segs = 14;
        for (let i = 0; i <= segs; i++) {
          const x = (vw * i) / segs;
          const wy = y0 + Math.sin(i * 0.65 + phase) * amp + Math.cos(i * 0.35 - phase * 0.7) * amp * 0.45;
          fg.lineTo(x, wy);
        }
        fg.lineTo(vw, y0 + bandH);
        fg.closePath();
        fg.fill();
      }
    }

    // 3. Stream — soft horizontal shimmering water-caustic ribbons
    const streamAmt = amt('stream');
    const flow = L.stream?.flow ?? 0.5;
    fill(caustics, Math.round(16 * streamAmt), () => ({
      x: rnd(-120, vw + 120), y: rnd(vh * 0.56, vh * 0.9),
      len: rnd(60, 170), v: rnd(18, 42), p: rnd(0, 6.283), a: rnd(0.035, 0.085)
    }));
    if (caustics.length) {
      fg.lineCap = 'round';
      for (const r of caustics) {
        r.x += r.v * (0.55 + flow * 1.15) * step;
        if (r.x - r.len > vw + 40) { r.x = -r.len - rnd(10, 80); r.y = rnd(vh * 0.56, vh * 0.9); }
        const shimmer = r.a * streamAmt * (0.65 + 0.35 * Math.sin(time * (1.2 + flow) + r.p));
        const gr = fg.createLinearGradient(r.x - r.len, r.y, r.x, r.y);
        gr.addColorStop(0, rgba(c.ink, 0));
        gr.addColorStop(0.5, rgba(c.ink, shimmer));
        gr.addColorStop(1, rgba(c.ink, 0));
        fg.strokeStyle = gr;
        fg.lineWidth = 1.6;
        const dy = Math.sin(time * 0.9 + r.p) * 5;
        fg.beginPath();
        fg.moveTo(r.x - r.len, r.y);
        fg.quadraticCurveTo(r.x - r.len * 0.5, r.y + dy, r.x, r.y);
        fg.stroke();
      }
    }

    // 4. Wind — delicate curved silk breeze ribbons + drifting pollen motes
    const windAmt = amt('wind');
    const wInt = L.wind?.intensity ?? 0.5, wPitch = L.wind?.pitch ?? 0.35;
    fill(ribbons, Math.round(7 * windAmt * (0.6 + wInt * 0.7)), () => ({
      x: rnd(-200, vw + 100), y: rnd(vh * 0.14, vh * 0.82),
      len: rnd(130, 260), v: rnd(38, 82), p: rnd(0, 6.283), a: rnd(0.032, 0.075)
    }));
    if (ribbons.length) {
      fg.lineCap = 'round';
      for (const b of ribbons) {
        b.x += b.v * (0.5 + wInt * 1.2) * step;
        if (b.x - b.len > vw + 60) { b.x = -b.len - rnd(20, 120); b.y = rnd(vh * 0.14, vh * 0.82); }
        const curve = (14 + wPitch * 26) * Math.sin(time * (0.6 + wPitch * 0.8) + b.p);
        const gr = fg.createLinearGradient(b.x - b.len, b.y, b.x, b.y);
        gr.addColorStop(0, rgba(c.ink, 0));
        gr.addColorStop(0.45, rgba(c.ink, b.a * windAmt));
        gr.addColorStop(1, rgba(c.ink, 0));
        fg.strokeStyle = gr;
        fg.lineWidth = 1.05;
        fg.beginPath();
        fg.moveTo(b.x - b.len, b.y + curve * 0.3);
        fg.bezierCurveTo(
          b.x - b.len * 0.66, b.y - curve,
          b.x - b.len * 0.33, b.y + curve,
          b.x, b.y - curve * 0.25
        );
        fg.stroke();
      }
    }
    fill(pollens, Math.round(16 * windAmt * (0.5 + wInt * 0.6)), () => ({
      x: rnd(0, vw), y: rnd(0, vh), v: rnd(22, 56), p: rnd(0, 6.283), r: rnd(0.8, 1.7)
    }));
    for (const m of pollens) {
      m.x += m.v * (0.5 + wInt) * step;
      m.y += Math.sin(time * (0.9 + wPitch) + m.p) * 14 * step;
      if (m.x > vw + 10) { m.x = -10; m.y = rnd(0, vh); }
      fg.fillStyle = rgba(c.ink, 0.16 * windAmt * (0.6 + 0.4 * Math.sin(time * 1.5 + m.p)));
      fg.beginPath(); fg.arc(m.x, m.y, m.r, 0, 6.283); fg.fill();
    }

    // 5. Noise — calm drifting atmospheric dust motes in slow Brownian float
    const noiseAmt = amt('noise');
    const nCol = L.noise?.color ?? 'brown', nBright = L.noise?.brightness ?? 0.65;
    const dustTint = nCol === 'white' ? [236, 240, 248] : nCol === 'pink' ? [238, 206, 208] : [214, 186, 152];
    const dustColor = mix(c.ink, dustTint, 0.55);
    fill(motes, Math.round(28 * noiseAmt), () => ({
      x: rnd(0, vw), y: rnd(0, vh), p: rnd(0, 6.283), f: rnd(0.18, 0.48), r: rnd(0.7, 1.8)
    }));
    for (const d of motes) {
      d.x += Math.sin(time * d.f + d.p) * 7 * step;
      d.y += Math.cos(time * d.f * 0.8 + d.p * 1.3) * 6 * step;
      if (d.x < -8) d.x = vw + 8; else if (d.x > vw + 8) d.x = -8;
      if (d.y < -8) d.y = vh + 8; else if (d.y > vh + 8) d.y = -8;
      const a = noiseAmt * (0.08 + 0.14 * nBright) * (0.55 + 0.45 * Math.sin(time * d.f * 2 + d.p));
      fg.fillStyle = rgba(dustColor, a);
      fg.beginPath(); fg.arc(d.x, d.y, d.r * (0.75 + 0.4 * nBright), 0, 6.283); fg.fill();
    }

    // 6. Fire — warm hearth radiance from bottom center + rising haloed embers
    const fireAmt = amt('fire');
    const fInt = L.fire?.intensity ?? 0.6, fCrackle = L.fire?.crackle ?? 0.45;
    if (fireAmt) {
      const flicker = 0.87 + 0.13 * Math.sin(time * (3.0 + fCrackle * 4.2)) * Math.cos(time * 1.6);
      const warm = mix(c.ink, [255, 152, 78], 0.65);
      const hr = Math.max(vw * 0.46, vh * 0.52) * (0.82 + fInt * 0.35);
      const hg = fg.createRadialGradient(vw * 0.5, vh * 1.06, 0, vw * 0.5, vh * 1.06, hr);
      hg.addColorStop(0, rgba(warm, 0.21 * fireAmt * (0.68 + fInt * 0.42) * flicker));
      hg.addColorStop(0.48, rgba(warm, 0.075 * fireAmt * flicker));
      hg.addColorStop(1, rgba(warm, 0));
      fg.fillStyle = hg;
      fg.fillRect(0, vh * 0.34, vw, vh * 0.66);
    }
    fill(embers, Math.round(32 * fireAmt * (0.55 + fInt * 0.65)), () => ({
      x: rnd(vw * 0.18, vw * 0.82), y: rnd(vh * 0.34, vh * 1.06),
      v: rnd(22, 60), p: rnd(0, 6.283), r: rnd(1.1, 2.4)
    }));
    if (embers.length) {
      const emberCore = mix(c.ink, [255, 236, 198], 0.8);
      const emberMid = mix(c.ink, [255, 184, 104], 0.75);
      const emberHalo = mix(c.ink, [255, 134, 58], 0.72);
      for (const e of embers) {
        e.y -= e.v * (0.65 + fInt * 0.7) * step;
        e.x += Math.sin(time * 1.3 + e.p) * 14 * step;
        if (e.y < vh * 0.18) { e.y = vh * rnd(1.0, 1.08); e.x = rnd(vw * 0.2, vw * 0.8); }
        const life = clamp((e.y - vh * 0.18) / (vh * 0.82), 0, 1);
        const tw = 0.7 + 0.3 * Math.sin(time * (5.2 + fCrackle * 5.8) + e.p);
        const a = (0.18 + 0.56 * Math.pow(life, 0.8)) * fireAmt * tw;
        fg.fillStyle = rgba(emberHalo, a * 0.22);
        fg.beginPath(); fg.arc(e.x, e.y, e.r * 4.2, 0, 6.283); fg.fill();
        fg.fillStyle = rgba(emberMid, a * 0.42);
        fg.beginPath(); fg.arc(e.x, e.y, e.r * 2.0, 0, 6.283); fg.fill();
        fg.fillStyle = rgba(emberCore, Math.min(0.9, a * 1.12));
        fg.beginPath(); fg.arc(e.x, e.y, e.r * 0.95, 0, 6.283); fg.fill();
      }
    }

    // 7. Rain — two-depth parallax diagonal streaks + bottom ripple rings + proximity bokeh
    const rainAmt = amt('rain');
    const rInt = L.rain?.intensity ?? 0.5, rProx = L.rain?.proximity ?? 0.3;
    const rainCol = mix(c.ink, [226, 238, 250], 0.28);
    fill(drops, Math.round(108 * rainAmt * (0.48 + rInt * 0.85)), () => {
      const near = Math.random() < 0.36;
      return {
        x: rnd(0, vw * 1.15), y: rnd(0, vh), near,
        v: near ? rnd(540, 760) : rnd(300, 440),
        l: near ? rnd(18, 32) : rnd(10, 18),
        a: near ? rnd(0.13, 0.24) : rnd(0.06, 0.12)
      };
    });
    if (drops.length) {
      fg.lineCap = 'round';
      for (const d of drops) {
        const sp = d.v * (0.75 + rInt * 0.45) * step;
        d.y += sp;
        d.x -= sp * 0.11;
        if (d.y > vh + 20) { d.y = rnd(-60, -10); d.x = rnd(0, vw * 1.15); }
        const proxBoost = d.near ? 0.82 + rProx * 0.42 : 0.9;
        fg.lineWidth = d.near ? 1.05 : 0.65;
        fg.strokeStyle = rgba(rainCol, d.a * rainAmt * proxBoost);
        fg.beginPath();
        fg.moveTo(d.x, d.y);
        fg.lineTo(d.x + d.l * 0.11, d.y - d.l);
        fg.stroke();
      }
    }
    fill(ripples, Math.round(15 * rainAmt * (0.55 + rInt * 0.65)), () => ({
      x: rnd(vw * 0.08, vw * 0.92), y: rnd(vh * 0.8, vh * 0.96),
      t: rnd(0, 1), maxR: rnd(18, 42), sp: rnd(0.42, 0.76)
    }));
    for (const rp of ripples) {
      rp.t += rp.sp * step;
      if (rp.t >= 1) { rp.t = 0; rp.x = rnd(vw * 0.08, vw * 0.92); rp.y = rnd(vh * 0.8, vh * 0.96); }
      const rad = 2.5 + rp.t * rp.maxR;
      const a = Math.sin(rp.t * Math.PI) * 0.18 * rainAmt * (0.75 + rProx * 0.35);
      if (a < 0.005) continue;
      fg.strokeStyle = rgba(rainCol, a);
      fg.lineWidth = 0.9;
      fg.beginPath();
      fg.ellipse(rp.x, rp.y, rad, rad * 0.24, 0, 0, 6.283);
      fg.stroke();
      if (rp.t > 0.22) {
        fg.strokeStyle = rgba(rainCol, a * 0.45);
        fg.lineWidth = 0.65;
        fg.beginPath();
        fg.ellipse(rp.x, rp.y, rad * 0.62, rad * 0.15, 0, 0, 6.283);
        fg.stroke();
      }
    }
    const bokehCount = rainAmt && rProx > 0.25 ? Math.round(12 * rainAmt * rProx) : 0;
    fill(bokeh, bokehCount, () => ({
      x: rnd(0, vw), y: rnd(0, vh * 0.85), r: rnd(3.5, 9), p: rnd(0, 6.283), v: rnd(4, 12)
    }));
    for (const b of bokeh) {
      b.y += b.v * step;
      if (b.y > vh + 12) { b.y = -12; b.x = rnd(0, vw); }
      const a = 0.045 * rainAmt * rProx * (0.65 + 0.35 * Math.sin(time * 0.8 + b.p));
      fg.fillStyle = rgba(c.ink, a);
      fg.beginPath(); fg.arc(b.x, b.y, b.r, 0, 6.283); fg.fill();
    }

    // 8. Night — organic asynchronously pulsing fireflies with dual-layer bokeh halos
    const nightAmt = amt('night');
    const nPop = L.night?.population ?? 0.45, nDist = L.night?.distance ?? 0.65;
    fill(flies, Math.round(24 * nightAmt * (0.35 + nPop * 0.85)), () => ({
      x: rnd(vw * 0.05, vw * 0.95), y: rnd(vh * 0.28, vh * 0.92),
      p: rnd(0, 6.283), f: rnd(0.22, 0.52), r: rnd(1.1, 2.2)
    }));
    if (flies.length) {
      const flyCore = mix(c.ink, [238, 246, 210], 0.45);
      const scale = 1.25 - nDist * 0.45;
      for (const f of flies) {
        f.x += Math.sin(time * f.f + f.p) * 10 * step;
        f.y += Math.cos(time * f.f * 0.72 + f.p * 1.4) * 7 * step;
        const pulse = Math.pow(Math.max(0, Math.sin(time * f.f * 1.9 + f.p)), 3);
        const a = (reduce.matches ? 0.35 : pulse) * 0.62 * nightAmt;
        if (a < 0.012) continue;
        const r = f.r * scale;
        fg.fillStyle = rgba(c.ink, a * 0.14);
        fg.beginPath(); fg.arc(f.x, f.y, r * 5.2, 0, 6.283); fg.fill();
        fg.fillStyle = rgba(flyCore, a * 0.32);
        fg.beginPath(); fg.arc(f.x, f.y, r * 2.3, 0, 6.283); fg.fill();
        fg.fillStyle = rgba(flyCore, a);
        fg.beginPath(); fg.arc(f.x, f.y, r * 0.85, 0, 6.283); fg.fill();
      }
    }
  }

  function frame(now) {
    raf = 0;
    dirty = false;
    const s = read();
    const dt = Math.min(0.1, (now - (last || now)) / 1000);
    last = now;

    const pal = paletteFor(s.id);
    if (!current) current = pal;
    else if (pal.base.join() !== current.base.join()) {
      from = colours();
      current = pal;
      blend = reduce.matches ? 1 : 0;
    }
    blend = reduce.matches ? 1 : Math.min(1, blend + dt / 2.4);

    sampleEnergy(s.playing, dt);

    if (reduce.matches) {
      px = 0; py = 0;
    } else {
      const k = 1 - Math.exp(-dt * 2.4);
      px += (ptx - px) * k;
      py += (pty - py) * k;
    }

    const speed = s.playing ? 1 + energy * 0.42 : 0.34;
    if (!reduce.matches) time += dt * speed;
    const c = colours();

    const useGL = !!(glState && !glLost);
    const fxFallback = !useGL && !!fg;
    if (useGL) drawSkyGL(c);
    else if (fxFallback) drawSky2D(fg, vw, vh, c, s.playing);
    else drawSky2D(sky2d, sw, sh, c, s.playing);

    drawFX(c, s, dt, speed, fxFallback);
    schedule();
  }

  function redrawOnce() {
    dirty = true;
    if (document.hidden) return;
    last = 0;
    if (!raf) raf = requestAnimationFrame(frame);
  }

  function schedule() {
    if (raf || pending || document.hidden) return;
    if (reduce.matches) {
      if (blend < 1 || !current) raf = requestAnimationFrame(frame);
      return;
    }
    // ~30 fps is plenty for serene drifting light and particles.
    pending = true;
    setTimeout(() => {
      pending = false;
      if (!raf && !document.hidden) raf = requestAnimationFrame(frame);
    }, 33);
  }

  if (fg) {
    canvas.addEventListener('webglcontextlost', e => {
      e.preventDefault();
      glLost = true;
      if (reduce.matches) redrawOnce();
      else schedule();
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
    if (reduce.matches) redrawOnce();
    else schedule();
  });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) {
      if (dirty) redrawOnce();
      else { last = 0; schedule(); }
    }
  });
  reduce.addEventListener?.('change', () => {
    if (reduce.matches) redrawOnce();
    else { last = 0; schedule(); }
  });

  size();
  raf = requestAnimationFrame(frame);
  return () => {
    if (reduce.matches) redrawOnce();
  };
}

export const inkFor = id => (palettes[id] ?? palettes['rain-desk']).ink;
export const inkRgbFor = id => hex(inkFor(id)).join(', ');
export const baseFor = id => (palettes[id] ?? palettes['rain-desk']).base;

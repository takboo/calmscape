// The two garden views share the same arch, but the tea set moves closer in portrait.
const opening = `M268 668 V390 Q268 260 388 234 Q446 224 478 192
  Q565 115 715 109 Q847 107 886 70 Q914 102 1028 108
  Q1187 115 1261 188 Q1295 221 1356 234 Q1445 258 1445 380
  V665 H1124 V714 H885 V690 Q850 607 734 651 L700 698 V714 H591 V668 Z`;
const shape = `M52 6 Q55 17 59 22 Q38 16 18 15 L43 27
  Q27 26 17 34 L4 37 Q28 38 46 34 L34 51 Q57 40 62 34 L73 46
  Q74 36 71 31 L96 35 L70 28 L86 18 L66 27 Q66 16 52 6`;
const clamp = n => Math.min(1, Math.max(0, n));
const tau = Math.PI * 2;

function glow(g, color) {
  const light = g.createRadialGradient(0, 0, 0, 0, 0, 1);
  light.addColorStop(0, color);
  light.addColorStop(1, 'transparent');
  return (x, y, w, h, alpha) => {
    g.save();
    g.translate(x, y);
    g.scale(w, h);
    g.globalAlpha = alpha;
    g.fillStyle = light;
    g.fillRect(-1, -1, 2, 2);
    g.restore();
  };
}

function garden(g, arch, t, amber) {
  g.clip(arch);
  g.strokeStyle = '#dcebed';
  for (let layer = 0; layer < 2; layer++) {
    g.globalAlpha = .12 + layer * .074;
    g.lineWidth = .95 + layer * .4;
    g.beginPath();
    for (let i = 1; i <= 124 - layer * 75; i++) {
      const y = (i * 417.8 + t * (278 + 147 * layer + i % 11 * 6)) % 740;
      const x = 260 + (i * 313.42 + layer * 92) % 1225 - y * .043;
      g.moveTo(x, y);
      g.lineTo(x - .6, y + 8 + i % 6 + 5 * layer);
    }
    g.stroke();
  }
  for (const [x, y, delay] of [[534, 157, 0], [1120, 118, 1.7], [1340, 230, 3.8]]) {
    const u = (t + delay) % 5.4;
    if (u > 1.22) continue;
    const d = Math.max(0, u - .46);
    g.globalAlpha = .45 * clamp(u * 4) * clamp((1.22 - u) * 4);
    g.fillStyle = '#deeae6';
    g.beginPath();
    g.ellipse(x - d * 9, y + 590 * d * d, 1.8, 3 + 12 * d, .02, 0, tau);
    g.fill();
  }
  amber(1260, 445, 97, 85, .16 + .06 * Math.sin(t * 1.48) + .02 * Math.sin(t * 3.3));
  for (let i = 0; i < 14; i++) {
    const y = 574 + i * 10.6;
    const x = 1000 + 4.6 * i + 11 * Math.sin(i * 4.4 + t * 1.6);
    amber(x, y, 19 + i % 5 * 5, 2.6, .19 + .16 * Math.sin(t * 2.5 + i * 5));
  }
}

function drift(g, leaf, plate, tall, u, wind, opacity = 1) {
  if (u <= 0 || u >= 1 || !opacity) return;
  const wave = Math.sin(9 * u);
  g.save();
  g.globalAlpha = opacity * .95 * clamp(u * 9) * clamp((1 - u) * 6);
  g.translate(925 + 49 * wave + wind * 121 * u, 387 + 244 * u - 11 * Math.sin(u * 14));
  g.rotate(1.2 + wave * .98 + u * 4);
  g.scale(.36, .5 * (.7 + .3 * Math.cos(u * 17)));
  g.translate(-59, -28);
  g.clip(leaf);
  // Borrow the painted leaf from the table, including the fine veins.
  const crop = tall ? [567, 1072, 70, 40] : [1028, 826, 104, 56];
  g.drawImage(plate, ...crop, 0, 0, 104, 56);
  g.restore();
}

function steam(mist, x, y, size, t, heat, bend, lift) {
  for (let i = 0; i < 64; i++) {
    const u = (i + 1) / 64;
    const phase = u * 9 - t * 1.64;
    const sway = Math.sin(phase) * 13 + Math.sin(phase * 1.6 + t * .52) * 6;
    const dx = u * (sway - 15 + heat * bend * (1.45 - u * .65));
    const dy = -u * (141 + heat * lift);
    const a = Math.sin(Math.PI * u ** .8) * (.082 + .108 * heat);
    const radius = 4 + 14 * u;
    mist(x + dx * size, y + dy * size, radius * size, 10 * size, a);
    mist(x + (dx + u * 17 * Math.sin(phase + 2)) * size, y + dy * size, radius * size * .65, 7 * size, a * .58);
  }
}

export function maple({cue, hint}) {
  const arch = new Path2D(opening), leaf = new Path2D(shape);
  let touched = -Infinity, released = -Infinity, falling = -Infinity;
  let dragging = false, bend = 0, lift = 0, wind = 1;

  function input(action, x, y, c, f) {
    if (action === 'up' || action === 'cancel') {
      if (dragging) released = f.now;
      dragging = false;
      return;
    }
    const [l, top, r, b] = c.pane;
    const key = action === 'key';
    if (key) { x = (l + r) / 2; y = (top + b) / 2; }
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    if (key || action === 'down') {
      if (x < l || x > r || y < top || y > b) return;
      dragging = !key;
      touched = released = f.now;
      const pot = x < l + .65 * (r - l);
      if (f.reduced || f.now - falling > 3.45) {
        falling = f.now;
        wind = f.reduced ? -wind : pot ? 1 : -1;
      }
      cue('tea', pot ? .56 : .36);
      hint('茶烟轻散，庭中落下一片枫叶');
    } else if (action !== 'move' || !dragging) return;
    bend = 185 * (clamp((x - l) / (r - l)) - .6);
    lift = 30 + 66 * clamp((b - y) / (b - top));
  }

  function draw(g, c, f) {
    const tall = c.format === 'Tall';
    const t = f.reduced ? 0 : f.t;
    const active = dragging && f.held;
    const heat = f.reduced ? +(touched > -Infinity)
      : active ? 1 : clamp(1 - (f.now - released) / 2.25) ** 2;
    const age = f.now - falling;
    const amber = glow(g, '#ffb44f');
    g.save();
    if (tall) { g.translate(-29, 470); g.scale(.58, .72); }
    garden(g, arch, t, amber);
    // Fade through any leaf already in flight, even when playback is paused.
    const ambient = clamp(1 - age * 3) + clamp((age - 3.1) * 3);
    drift(g, leaf, c.plate, tall, (t % 21 - 6) / 6, 1, ambient);
    drift(g, leaf, c.plate, tall, f.reduced ? heat * .6 : age / 3.45, wind);
    g.restore();

    const mist = glow(g, '#fff2da');
    const [x, y, cx, cy, scale] = tall ? [370, 1009, 523, 1034, .7] : [693, 747, 911, 782, 1];
    const ripple = f.reduced ? 1 : clamp((f.now - touched) / .88);
    if (ripple < 1) {
      g.globalAlpha = .54 * (1 - ripple);
      g.strokeStyle = '#ffdc9b';
      g.beginPath();
      g.ellipse(cx, cy, 28 * scale * ripple, 3.2 * scale * ripple, 0, 0, tau);
      g.stroke();
    }
    amber(cx, cy, 28 * scale, 5 * scale, heat * .42);
    steam(mist, x, y, scale, t, heat, bend, lift);
    steam(mist, cx, cy, scale * .73, t + 1.5, heat, bend, lift);
  }

  return {label: '轻叩茶壶，拂过热气', draw, input};
}

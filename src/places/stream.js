import {rng} from '../audio/rng.js';
// Cut just inside the moss, ferns and the things on the veranda.
const banks = {
  Wide: [[95,393],[250,333],[365,312],[595,278],[1070,272],[1370,318],[1350,370],[1395,422],
    [1334,573],[1321,598],[1321,622],[1300,633],[1054,635],[1039,706],[553,706],[532,621],[251,620],[193,517],[86,498]],
  Tall: [[30,724],[125,708],[280,694],[527,686],[733,670],[767,760],[794,792],[764,857],
    [746,943],[709,965],[716,982],[556,982],[548,1036],[324,1036],[301,973],[136,965],[121,943],[139,926],[130,878],[30,850]]
};
const {sin, cos, exp, hypot, atan2, PI} = Math;
const clamp = x => Math.max(0, Math.min(x, 1));

function minnow(g, x, y, angle, size, beat, light, gold = false) {
  g.save();
  g.translate(x, y);
  g.scale(size, size * .73);
  g.rotate(angle);
  const tail = 6 * sin(beat), bend = 2.4 * sin(beat + 1);
  const body = new Path2D();
  body.moveTo(20, 0);
  body.bezierCurveTo(14, -9, -3, -4, -15, bend - 1);
  body.lineTo(-24, tail - 4);
  body.lineTo(-21, tail);
  body.lineTo(-25, tail + 4);
  body.lineTo(-15, bend + 1);
  body.bezierCurveTo(0, 4, 13, 8, 20, 0);
  g.fillStyle = '#0d3831';
  g.globalAlpha = .23 * light;
  g.save();
  g.translate(5 * sin(angle), 5 * cos(angle));
  g.fill(body);
  g.restore();
  g.globalAlpha = light;
  g.fillStyle = gold ? '#c58231' : '#153833';
  g.fill(body);
  g.globalAlpha = light * .5;
  g.beginPath();
  g.moveTo(10,-2);
  g.lineTo(2,-7);
  g.lineTo(4,6);
  g.lineTo(11,2);
  g.fill();
  g.globalAlpha = light;
  g.fillStyle = gold ? '#ffe691' : '#a5bd85';
  g.beginPath();
  g.moveTo(-13, bend);
  g.quadraticCurveTo(9, -6, 18, -1);
  g.quadraticCurveTo(12, -2, -13, bend);
  g.fill();
  g.restore();
}

// A narrow strip of the painted riverbed bends under each crest.
function ripple(g, plate, {x, y, power, moving}, age) {
  const life = age / (2.2 + power);
  if (life < 0 || life >= 1) return;
  const fade = (1 - life) ** 1.7 * (.56 + .44 * power) * (moving ? .55 : 1);
  for (let k = 0; k < (moving ? 2 : 3); k++) {
    const r = 9 + (115 + 106 * power) * life ** .76 - k * (11 + 13 * life);
    if (r < 4) break;
    const band = new Path2D(), shine = new Path2D(), shade = new Path2D();
    const n = 40 + Math.floor(r * .61), phase = x + k * 3 - age;
    const width = 3 + power * 2 - k, inside = [];
    for (let i = 0; i <= n; i++) {
      const a = i * 2 * PI / n, u = cos(a), v = sin(a);
      const swell = sin(5 * a + phase) + .6 * sin(13 * a - phase) + .42 * cos(22 * a + x);
      const d = r + swell * Math.min(1.7, .024 * r);
      const px = x + u * d, py = y + .42 * v * d + .5 * swell;
      band.lineTo(px, py);
      const glint = Math.max(0, .52 + swell + .36 * v) * (1 - .18 * k);
      shine.lineTo(px + u * glint, py + .76 * v * glint);
      inside.push([px - u * glint, py - .76 * v * glint]);
      if (i && swell < .9) shade.lineTo(px, py + 2);
      else shade.moveTo(px, py + 2);
    }
    for (let j = n; j >= 0; j--) shine.lineTo(...inside[j]);
    band.closePath();
    band.ellipse(x, y, r - width * .7, (r - width * .7) * .42, 0, 0, PI * 2);
    const strength = fade * (1 - .29 * k);
    g.save();
    g.clip(band, 'evenodd');
    g.globalAlpha = .93 * strength;
    const l = x - r - 6, t = y - r * .46 - 6, w = 2 * r + 12, h = r * .92 + 12;
    g.drawImage(plate, l, t, w, h, l + 2, t + (k % 2 ? -4 : 4), w, h);
    g.restore();
    g.globalAlpha = strength * .48;
    g.strokeStyle = '#0f4a3f';
    g.lineWidth = 2.6;
    g.stroke(shade);
    g.globalAlpha = strength * .9;
    g.fillStyle = '#fffad1';
    g.fill(shine);
  }
}

export function stream({cue, hint}) {
  const shoal = [[.24,.36,.91],[.36,.51,1.18],[.43,.67,.9],[.55,.29,.74],[.59,.59,1.08],[.73,.4,.84]]
    .map(([u,v,size]) => ({u,v,size, dx:0, dy:0, vx:0, vy:0}));
  const r = rng(5790);
  const glints = Array.from({length:112}, () => ({u:r(), v:r(), phase:r()*2*PI, rate:.8+r()*1.26}));
  let waves = [], last, start, end, clock = 0;

  function input(action, x, y, c, f) {
    const [l,t,r,b] = c.pane;
    if (action === 'key') { x = (l+r)/2; y = (t+b)/2; }
    if (action === 'up' || action === 'cancel' || x < l || y < t || x > r || y > b) {
      if (last) end = f.now;
      last = null;
      return;
    }
    const moving = action === 'move';
    if (moving && !f.held) return;
    const distance = moving && last ? hypot(x - last.x, y - last.y) : Infinity;
    if (moving && distance < 17) return false;
    const power = moving && last ? .26 + .74 * clamp(distance / (650 * Math.max(.045, f.now - last.when))) : .77;
    const wave = {x,y,u:(x-l)/(r-l),v:(y-t)/(b-t),power,moving,when:f.now};
    start = f.now;
    end = action === 'key' ? start + 2.9 : Infinity;
    last = action === 'key' ? null : wave;
    waves = f.reduced ? [wave] : waves.slice(-6).concat(wave);
    if (!moving) hint('水纹散开了。手指停一停，等小鱼游来。');
    cue('drop', power * .72);
    if (f.reduced) return;
    for (const fish of shoal) {
      const dx = (fish.x ?? l + fish.u * (r-l)) - x, dy = (fish.y ?? t + fish.v * (b-t)) - y;
      const d = hypot(dx, 1.8 * dy);
      const room = clamp(1 - hypot(fish.dx, 1.8 * fish.dy) / 85);
      const push = (160 + power * 370) * clamp(1 - d / ((r-l) * .42)) * room;
      if (push > 10) {
        fish.vx = d > 1 ? dx * push / d : push * (fish.u < .5 ? -1 : 1);
        fish.vy = dy * push / Math.max(1,d);
      }
    }
  }

  function draw(g, c, f) {
    const [l,t,r,b] = c.pane, scale = c.format === 'Wide' ? 1 : .84;
    const dt = Math.max(0, f.now - clock), time = f.reduced ? 0 : f.t;
    clock = f.now;
    g.beginPath();
    for (const [x,y] of banks[c.format]) g.lineTo(x,y);
    g.clip();
    // A few short glints drift with the surface in the gaps between the leaves.
    if (!f.reduced) {
      g.fillStyle = '#fff7b1';
      for (const {u,v,phase,rate} of glints) {
        const a = time*rate + phase, light = Math.max(0, cos(a))**7;
        if (light < .02) continue;
        g.globalAlpha = light * .45;
        g.beginPath();
        g.ellipse(l + u*(r-l) + 8*sin(a), t + v*(b-t) + 2*sin(a*1.7),
          (2 + 4*light)*scale, (.8 + .6*light)*scale, sin(phase)*.18, 0, PI*2);
        g.fill();
      }
      g.globalAlpha = 1;
    }
    for (const wave of waves) {
      wave.x = l + wave.u*(r-l);
      wave.y = t + wave.v*(b-t);
    }
    shoal.forEach((fish, i) => {
      // Critically damped return, evaluated at the stage clock's actual interval.
      const loss = exp(-3 * dt);
      for (const [offset,speed] of [['dx','vx'],['dy','vy']]) {
        const drift = (fish[speed] + 3 * fish[offset]) * dt;
        fish[offset] = (fish[offset] + drift) * loss;
        fish[speed] = (fish[speed] - 3 * drift) * loss;
      }
      const rate = .19 + .012 * i, a = rate * time + i * 2.31;
      const w = .104 * (r-l), h = .13 * (b-t);
      fish.x = l + fish.u * (r-l) + w * sin(a) + (f.reduced ? 0 : fish.dx);
      fish.y = t + fish.v * (b-t) + h * cos(a) + (f.reduced ? 0 : fish.dy);
      const vx = w * rate * cos(a) + (f.reduced ? 0 : fish.vx);
      const vy = -h * rate * sin(a) + (f.reduced ? 0 : fish.vy);
      const facing = atan2(vy, .73 * vx);
      const turn = facing - (fish.angle ?? facing);
      fish.angle = f.reduced ? facing : facing - atan2(sin(turn), cos(turn)) * exp(-10 * dt);
      const beat = f.reduced ? i : time * 6 + i + .055 * fish.dx;
      minnow(g, fish.x, fish.y, fish.angle, scale * fish.size, beat, .59 + .13 * cos(a + i));
    });
    const point = waves.at(-1);
    if (point) {
      const age = f.reduced ? 2.8 : f.now - start;
      const light = f.reduced ? 1 : clamp((Math.min(f.now,end) - start - .88) * 1.5) * clamp((end - f.now + .75) / .75);
      const side = point.x > (l+r)/2 ? -1 : 1;
      const offset = 25 + 104 * exp(-1.8 * Math.max(0,age - .88));
      if (light) minnow(g, point.x + side * offset, point.y + 9 * cos(age * 1.6),
        (side > 0 ? PI : 0) + .28 * sin(age * 1.6), scale * 1.14, 7 * age, .92 * light, true);
    }
    if (f.reduced) {
      if (point) ripple(g, c.plate, point, .47);
    } else {
      for (const wave of waves) ripple(g, c.plate, wave, f.now - wave.when);
    }
  }

  return {label:'点水，按住等鱼来', input, draw};
}

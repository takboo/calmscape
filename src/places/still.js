import {rng} from '../audio/rng.js';
// The same 680 × 320 garden seen across two slightly different rims.
const trays = {
  Wide: {x:396, y:566, w:753, h:151, left:70, right:79, stone:[496,650],
    cut:'M451 652 C452 626 518 619 538 641 Q550 658 527 666 C507 674 452 676 451 652 Z',
    rake:[1121,573,1195,697]},
  Tall: {x:78, y:825, w:669, h:165, left:72, right:83, stone:[177,916],
    cut:'M132 919 C135 896 179 886 208 899 Q233 914 215 930 C189 943 133 944 132 919 Z',
    rake:[710,833,786,969]}
};
const {cos, sin, hypot, PI} = Math;

function locate(s, x, y) {
  const d = (y - s.y) / s.h, width = s.w - (1 - d) * (s.left + s.right);
  const u = (x - s.x - s.left * (1 - d)) / width;
  if (u >= 0 && u <= 1 && d >= 0 && d <= 1) return [680 * u, 320 * d];
}

function ring([x,y]) {
  return Array.from({length:64}, (_, i) => {
    const a = PI * i / 32, r = 87 + 1.7 * sin(3 * a) + .7 * cos(7 * a);
    return [x + r * cos(a), y + r * sin(a)];
  });
}

// Freshly moved sand catches the light from the left. Add grit at the
// painting's scale, with the same soft falloff under the rim and pebble.
function sand(g, s) {
  const w = s.w, h = 320;
  const tray = Object.assign(document.createElement('canvas'),{width:w,height:h});
  const bed = tray.getContext('2d'), image = bed.createImageData(w,h);
  const data = image.data;
  const random = rng(1709);
  for (let y = 0, i = 0; y < h; y++) {
    const top = 40 * Math.exp(-y/44);
    const dy = (y*s.h/h + s.y - s.stone[1] - 10)/15;
    for (let x = 0; x < w; x++,i+=4) {
      const dx = (x + s.x - s.stone[0] - 24)/54;
      const grain = 37 * (random() - .5);
      const value = 231 - 22*x/w - top + grain - 66*Math.exp(-dx*dx - dy*dy);
      data[i] = value; data[i+1] = value-19; data[i+2] = value-38; data[i+3] = 228;
    }
  }
  bed.putImageData(image,0,0);
  return g.createPattern(tray,'repeat');
}

function comb(g, s, points, loop = false) {
  const n = points.length;
  const teeth = new Path2D();
  const smooth = loop ? points : points.map((p, i) => {
    if (!i || i === n-1) return p;
    let x = 0, y = 0;
    for (let j = -5; j <= 5; j++) {
      const [u,v] = points[Math.min(n-1, Math.max(0, i+j))];
      const weight = (6 - Math.abs(j)) / 36;
      x += u * weight;
      y += v * weight;
    }
    return [x,y];
  });
  const normal = smooth.map(([x,y], i) => {
    const a = smooth[loop ? (i+n-1)%n : Math.max(0,i-4)];
    const b = smooth[loop ? (i+1)%n : Math.min(n-1,i+4)];
    const len = hypot(x-a[0], y-a[1]) + hypot(x-b[0], y-b[1]) || 1;
    return [x, y, (a[1]-b[1])/len, (b[0]-a[0])/len];
  });
  function trace(path, offset) {
    const line = normal.map(([x,y,nx,ny], i) => {
      const d = offset + .45 * sin(x * .38 + y * .19 + offset * .4);
      // Stagger the tooth ends by a few grains as the rake touches down.
      const tip = loop ? 0 : (i===0 ? -1 : i===n-1 ? 1 : 0) * (3.6*cos(offset*.28) + 3);
      const v = y + ny*d - nx*tip, u = (x + nx*d + ny*tip)/680;
      return [s.w * u + (1-v/320) * (s.left - u * (s.left+s.right)), v];
    });
    const [x,y] = line[0], [ex,ey] = line[n-1];
    if (loop) path.moveTo((x+ex)/2, (y+ey)/2);
    else path.moveTo(x,y);
    for (let i = 0; i < n; i++) {
      const [ax,ay] = line[i], [bx,by] = line[(i+1)%n];
      if (!loop && i === n-1) path.lineTo(ax,ay);
      else path.quadraticCurveTo(ax, ay, (ax+bx)/2, (ay+by)/2);
    }
    if (loop) path.closePath();
  }
  for (let j = -3; j <= 3; j++) trace(teeth, j * 12);

  g.save();
  g.scale(1, s.h/320);
  g.lineJoin = 'round';
  g.lineCap = 'round';
  function stroke(path, width, color) {
    g.strokeStyle = color;
    g.lineWidth = width;
    g.stroke(path);
  }
  // Level the previous ridges, then leave a dim hollow and its sunlit lip.
  g.globalCompositeOperation = 'destination-out';
  stroke(teeth, 13, '#000');
  g.globalCompositeOperation = 'source-over';
  s.grit ??= sand(g,s);
  g.globalAlpha = .39;
  stroke(teeth, 17, s.grit);
  g.globalAlpha = 1;
  stroke(teeth, 12.6, s.grit);
  stroke(teeth, 8.8, '#77533524');
  stroke(teeth, 4, '#60412d47');
  g.save();
  g.translate(1.65, 3.6);
  stroke(teeth, 3.5, '#fff7e59a');
  g.setLineDash([1.7, 4.3, 3, 5.4, .5, 6.1]);
  stroke(teeth, 2.3, '#fff7df43');
  g.restore();
  // The last grains settle back under the teeth when the rake lifts.
  if (!loop) for (const i of [0,n-1]) {
    const [u,y,nx,ny] = normal[i], side = i ? -1 : 1;
    const x = s.w*u/680 + (1-y/320)*(s.left-u*(s.left+s.right)/680);
    const dx = ny*side, dy = -nx*side;
    const end = g.createLinearGradient(x-8*dx,y-8*dy,x+15*dx,y+15*dy);
    end.addColorStop(0,'#000c'); end.addColorStop(1,'#0000');
    g.save();
    g.beginPath(); g.arc(x,y,54,0,2*PI); g.clip();
    g.globalCompositeOperation = 'destination-out';
    stroke(teeth, 14, end);
    g.restore();
  }
  g.restore();
}

function dust(g, s, t) {
  g.fillStyle = '#fffbe6';
  for (let i = 0; i < 22; i++) {
    const a = t * (.14 + i % 5 * .023) + 5.7 * i;
    const x = s.x - 36 + (i * 117) % 384 + 20 * cos(a);
    const y = s.y - 80 - (i * 187) % 412 + 25 * sin(a * .7);
    g.globalAlpha = .36 * sin(a) ** 2;
    g.beginPath();
    g.arc(x, y, .72 + i % 3 * .38, 0, 2 * PI);
    g.fill();
  }
}

export function still({cue, hint, onTouch}) {
  let layers = {}, hand, marked = false;

  // Only the current stroke stays as points. Closed strokes use two small rasters.
  function imprint(points, loop) {
    for (const [format,s] of Object.entries(trays)) {
      const layer = layers[format] ??= Object.assign(document.createElement('canvas'),{width:s.w,height:s.h}).getContext('2d');
      comb(layer, s, points, loop);
    }
  }

  function finish() {
    if (hand?.line.length > 1) imprint(hand.line, false);
    hand = null;
  }

  function brush(strength) {
    if (!marked) {
      marked = true;
      onTouch(1);
      hint('沙纹留在盘中，轻点卵石抚平');
    }
    cue('sand', strength);
  }

  function level() {
    layers = {};
    marked = false;
    onTouch(0);
    cue('sand', .42);
    hint('沙面已抚平');
  }

  function input(action, x, y, c, f) {
    const s = trays[c.format];
    if (action === 'cancel') return finish();
    if (action === 'key') {
      finish();
      if (marked) return level();
      imprint(ring([352,158]), true);
      return brush(.6);
    }
    const p = locate(s,x,y);
    const stone = hypot((x-s.stone[0])/49, (y-s.stone[1])/25) < 1;
    const [a,b,u,v] = s.rake;
    const rake = Math.abs(x - a - (y-b)*(u-a)/(v-b)) < 17 && y >= b && y <= v+9
      || Math.abs(x-a) < 28 && Math.abs(y-b) < 14;
    if (action === 'down') {
      finish();
      if (p || rake) hand = {stone, rake, line:p ? [p] : []};
      return;
    }
    if (!hand || (action !== 'move' && action !== 'up')) return;
    if (hand.stone || hand.rake) {
      if (!f.tap || hand.stone && !stone || hand.rake && !rake) return finish();
      if (action === 'up') {
        if (hand.stone) level();
        else {
          imprint(ring(locate(s,...s.stone)), true);
          brush(.7);
        }
        finish();
      }
      return;
    }
    // Never draw a tail back to a stale release coordinate.
    if (!p || action === 'up' && (hand.line.length > 1 || !f.tap)) return finish();
    const line = hand.line, [px,py] = line.at(-1);
    const dx = p[0]-px, dy = p[1]-py, distance = hypot(dx, dy*.5);
    if (distance > (line.length === 1 ? 7 : 5)) {
      // Limit the distance covered by the smoothing kernel, even for fast swipes.
      const length = hypot(dx,dy), steps = Math.ceil(length/12);
      const last = line.at(-3);
      if (length > 22 && last) {
        const a = px-last[0], b = py-last[1];
        if (dx*a + dy*b < -.65 * length * hypot(a,b)) {
          imprint(line, false);
          line.splice(0, line.length-1);
        }
      }
      for (let i = 1; i <= steps; i++) line.push([px+dx*i/steps, py+dy*i/steps]);
      brush(Math.min(.8, .28 + distance/68));
      if (line.length >= 144) {
        imprint(line, false);
        hand.line = line.slice(-2);
      }
    }
    if (action === 'up') {
      imprint(ring(p), true);
      brush(.6);
      finish();
    }
  }

  function draw(g, c, f) {
    const s = trays[c.format], layer = layers[c.format];
    if (layer || hand?.line.length > 1) {
      g.save();
      const mask = new Path2D(s.cut);
      const {x,y,w,h} = s;
      mask.moveTo(x+s.left+1,y);
      mask.lineTo(x+w-s.right-1,y);
      mask.lineTo(x+w-1,y+h);
      mask.lineTo(x+1,y+h);
      mask.closePath();
      g.clip(mask,'evenodd');
      g.translate(x,y);
      if (layer) g.drawImage(layer.canvas,0,0);
      if (hand?.line.length > 1) comb(g, s, hand.line);
      g.restore();
    }
    if (!f.reduced) dust(g, s, f.t);
  }

  return {label:'划沙留纹，轻点卵石抚平', draw, input, duration:0};
}

// The five brushes and the accent lines.
// b has: person, field (the flow lines follow), ownField (the person's own flow), noise, random
import { SIZE as A } from './rules.js';
import { TAU, CLOSE, lerp, rgb, inkAt } from './shared.js';
import { trace, traceBoth, smooth } from './field.js';

// ----- watercolor (Caring) -----
// Moves the middle of every edge a little. Doing this many times makes a wobbly edge.
export function deform(random, points, depth, spread) {
  let pts = points;
  for (let d = 0; d < depth; d++) {
    pts = pts.flatMap((a, i) => {
      const next = pts[(i + 1) % pts.length];
      const len = Math.hypot(next.x - a.x, next.y - a.y);
      return [a, { x: (a.x + next.x) / 2 + random.gaussian() * len * spread, y: (a.y + next.y) / 2 + random.gaussian() * len * spread }];
    });
  }
  return pts;
}

// the shape of the hills, from lifestyle and future plans
function ridgeWave(person) {
  const L = person.life;
  const dense = lerp(0.45, 3.2, person.future);
  const tall = lerp(1.4, 0.6, person.future);
  if (person.flow === 'diagonal') return { kind: 'sharp', freq: 0.006 * lerp(0.8, 2.4, L) * dense, amp: 150 * tall, sharp: lerp(1.4, 3.6, L) };
  if (person.flow === 'vertical') return { kind: 'regular', freq: 0.0035 * lerp(0.7, 1.5, L) * dense, amp: 110 * lerp(0.55, 1.25, L) * tall, reg: L };
  return { kind: 'soft', freq: 0.004 * lerp(1.4, 0.45, L) * dense, amp: 150 * lerp(0.6, 1.6, L) * tall };
}

function ridgeAt(noise, w, x, k) {
  if (w.kind === 'sharp') return Math.pow(1 - Math.abs(noise(x * w.freq, k * 3) * 2 - 1), w.sharp) * w.amp;
  if (w.kind === 'regular') return (0.5 + 0.5 * Math.sin(x * w.freq * 6 + k * 1.7)) * w.amp * 0.9 + noise(x * 0.02, k) * 30 * (1 - w.reg);
  return Math.pow(noise(x * w.freq, k * 3), 1.4) * w.amp;
}

// one shape for each layer: rings (Homebody, Outgoing) or hills (the others)
function layerShape(b, k, t) {
  const { person, ownField: field, noise, random } = b;
  const outward = person.flow === 'outward';
  if (field.ringed) {
    const r = A * (0.72 - 0.6 * t) + random(-15, 15);
    const verts = outward ? 30 : 10;
    const lobeFreq = outward ? lerp(0.9, 1.6, person.life) : lerp(0.35, 0.18, person.life);
    const lobeAmp = outward ? lerp(0.08, 0.16, person.life) : lerp(0.2, 0.38, person.life);
    return Array.from({ length: verts }, (_, i) => {
      const a = (i / verts) * TAU;
      const rr = r * (1 - lobeAmp / 2 + noise(i * lobeFreq, k) * lobeAmp);
      return { x: field.centre.x + Math.cos(a) * rr, y: field.centre.y + Math.sin(a) * rr };
    });
  }
  const D = A * 0.8;
  const { open } = person.depth;
  const level = -D + 2 * D * (open + (1 - open) * (0.12 + 0.82 * t));
  const w = ridgeWave(person);
  const pts = [];
  for (let x = -D; x <= D; x += 40) pts.push({ x, y: level - ridgeAt(noise, w, x, k) });
  for (let x = D; x >= -D; x -= 50) pts.push({ x, y: D + 80 });
  const c = Math.cos(field.base);
  const s = Math.sin(field.base);
  return pts.map((v) => ({ x: A / 2 + v.x * c - v.y * s, y: A / 2 + v.x * s + v.y * c }));
}

// layerOf(k) says where to paint layer k (the motion needs each layer on its own)
export function washBrush(layerOf, b, strength, level) {
  const { person, random } = b;
  const { layers, dark } = person.depth;
  const passes = Math.floor((8 + 34 * level) * (0.5 + 0.5 * strength));
  const edge = lerp(0.05, 0.12, level);
  for (let k = 0; k < layers; k++) {
    const t = layers === 1 ? 1 : k / (layers - 1);
    const shape = deform(random, layerShape(b, k, t), 1, edge + 0.03);
    const tone = person.flow === 'outward' ? 1 - t : t;
    const opacity = (tone > 0.8 ? 12 * dark + 4 : 11) * (0.4 + 0.6 * strength);
    const g = layerOf(k);
    g.noStroke();
    g.fill(...inkAt(person.palette, tone), opacity);
    for (let i = 0; i < passes; i++) {
      g.beginShape();
      for (const v of deform(random, shape, 2, edge)) g.vertex(v.x, v.y);
      g.endShape(CLOSE);
    }
  }
}

// ----- clouds (Stability) -----
// Round dabs along the flow make a cloud. Small, medium and big clouds are mixed.
export function cloudBrush(g, b, strength, level) {
  const { person, field, random } = b;
  const count = Math.round((10 + 8 * level) * (0.45 + 0.55 * strength));
  const paper = rgb(person.palette.paper);
  for (let n = 0; n < count; n++) {
    const sx = random(-A * 0.05, A * 1.05);
    const sy = random(-A * 0.05, A * 1.05);
    const roll = random();
    const size = (roll < 0.35 ? random(20, 40) : roll < 0.75 ? random(45, 85) : random(95, 160)) * (0.7 + 0.3 * strength);
    const line = traceBoth(field, sx, sy, Math.floor(random(2, 5) + size / 40), size * 0.32);
    const ink = inkAt(person.palette, random(0.15, 0.9));
    for (let i = 0; i < line.length; i++) {
      const pt = line[i];
      const a = i > 0 ? Math.atan2(pt.y - line[i - 1].y, pt.x - line[i - 1].x) : 0;
      const swell = 0.5 + 0.5 * Math.sin((Math.PI * i) / Math.max(1, line.length - 1)); // bigger in the middle of the cloud
      // two puffs each step so the cloud is round, not thin
      for (let j = 0; j < 2; j++) {
        const side = random(-0.45, 0.45) * size;
        const x = pt.x - Math.sin(a) * side;
        const y = pt.y + Math.cos(a) * side;
        const puff = size * swell * random(0.7, 1.15);
        g.noStroke();
        [1, 0.82, 0.62].forEach((ring, r) => {
          g.fill(...ink, (14 + r * 10) * strength);
          g.circle(x + random(-3, 3), y + random(-3, 3), puff * 2 * ring);
        });
        g.noFill();
        const marks = Math.floor(random(8, 16) * (0.6 + puff / 80));
        for (let m = 0; m < marks; m++) {
          const start = random(TAU);
          const rr = puff * random(0.55, 1);
          g.stroke(...(random() < 0.35 ? paper : ink), random(30, 90) * strength);
          g.strokeWeight(random(0.6, 1.8));
          g.arc(x, y, rr * 2, rr * 2, start, start + random(0.3, 0.9));
        }
      }
    }
  }
}

// ----- ribbons (Honest) and braids (Teamwork) -----
export function ribbonBrush(g, b, strength, braided) {
  const { person, field, random } = b;
  const inward = person.flow === 'inward';
  const outward = person.flow === 'outward';
  const count = Math.max(2, Math.round(9 * strength * (inward ? 0.5 : outward ? 1.8 : 1)));
  const widthScale = inward ? 1.7 : outward ? 0.45 : 1;
  for (let r = 0; r < count; r++) {
    const half = random([25, 45, 70, 100, 140]);
    const sx = random(A * 0.05, A * 0.95);
    const sy = random(A * 0.05, A * 0.95);
    const w = random(40, 110) * (0.6 + 0.4 * strength) * widthScale;
    // the curve can never be tighter than the ribbon is wide, so its edges never fold over
    const path = traceBoth(field, sx, sy, half, 5, Math.PI * 0.6, Math.max(60, w * 0.65));
    const ribbon = { b, g, path, strength, seed: r, bristles: outward ? 0.5 : 1, bristleWeight: inward ? 1.3 : 1 };
    if (braided) {
      // braid: two thin ribbons that cross over each other
      for (const phase of [0, Math.PI]) {
        drawRibbon({ ...ribbon, w: w * 0.5, seed: r + phase, shift: (i) => Math.sin(i * 0.045 + phase) * w * 0.42 });
      }
    } else {
      drawRibbon({ ...ribbon, w, shift: () => 0 });
    }
  }
}

// one ribbon = a soft band + lots of thin lines (bristles)
function drawRibbon({ b, g, path, w, strength, seed, shift, bristles, bristleWeight }) {
  const { person, random } = b;
  // the ribbon gets thinner at both ends, like a real brush stroke
  const ends = Math.max(1, Math.round(path.length * 0.15));
  const taper = (i) => { const t = Math.min(1, Math.min(i, path.length - 1 - i) / ends); return 0.08 + 0.92 * t * t * (3 - 2 * t); };
  const across = (i) => w * (0.75 + 0.3 * Math.sin(i * 0.05 + seed)) * taper(i);
  const normals = path.map((_, i) => {
    const a = path[Math.max(0, i - 1)];
    const c = path[Math.min(path.length - 1, i + 1)];
    const m = Math.hypot(c.x - a.x, c.y - a.y) + 1e-6;
    return { x: -(c.y - a.y) / m, y: (c.x - a.x) / m };
  });
  const line = smooth(path.map((pt, i) => ({ x: pt.x + normals[i].x * shift(i), y: pt.y + normals[i].y * shift(i) })), 2);
  const at = (i, side) => ({ x: line[i].x + normals[i].x * across(i) * side, y: line[i].y + normals[i].y * across(i) * side });
  const ink = inkAt(person.palette, random(0.2, 1));
  const highlight = rgb(person.palette.paper);

  g.noStroke();
  g.fill(...ink, 26 * strength);
  for (let pass = 0; pass < 3; pass++) {
    g.beginShape();
    for (let i = 0; i < line.length; i++) { const v = at(i, -0.45); g.vertex(v.x, v.y); }
    for (let i = line.length - 1; i >= 0; i--) { const v = at(i, 0.45); g.vertex(v.x, v.y); }
    g.endShape(CLOSE);
  }

  // sometimes a bristle stops for a bit, like a dry brush
  g.noFill();
  const count = Math.floor(random(50, 90) * strength * bristles) + 10;
  for (let n = 0; n < count; n++) {
    const off = random(-0.5, 0.5);
    if (random() < 0.15) g.stroke(...highlight, random(80, 170));
    else g.stroke(...ink.map((v) => v + random(-25, 25)), random(20, 120) * (0.5 + 0.5 * strength));
    g.strokeWeight(random(0.5, 2.3) * bristleWeight);
    let gap = 0;
    // each bristle starts and stops at a slightly different place, so the ends look soft
    const first = Math.floor(random(0, ends * 0.6));
    const last = line.length - Math.floor(random(0, ends * 0.6));
    g.beginShape();
    for (let i = first; i < last; i++) {
      if (gap > 0) {
        gap--;
        if (gap === 0) g.beginShape();
      } else if (random() < 0.02) {
        g.endShape();
        gap = Math.floor(random(2, 6));
      } else {
        const v = at(i, off);
        g.vertex(v.x, v.y);
      }
    }
    g.endShape();
  }
}

// ----- swirl lines (Growth) -----
export function swirlBrush(g, b, strength) {
  const { person, field, noise, random } = b;
  const inks = [...person.palette.inks, person.palette.paper].map(rgb);
  const steps = Math.floor(50 + (1 - person.art.speed) * 40);
  const count = Math.floor(1600 * strength);
  g.noFill();
  for (let n = 0; n < count; n++) {
    const x = random(-20, A + 20);
    const y = random(-20, A + 20);
    const pick = Math.floor(noise(x * 0.006, y * 0.006, 7) * inks.length * 1.3) % inks.length; // noise makes the colors come in patches
    g.stroke(...inks[pick], random(50, 130) * strength);
    g.strokeWeight(random(1.2, 4.5) * (0.5 + 0.5 * strength));
    g.beginShape();
    for (const pt of trace(field, x, y, steps, 2.5, Infinity, 40)) g.vertex(pt.x, pt.y);
    g.endShape();
  }
}

// ----- accent lines (tastes) -----
// each line is drawn twice: a wide faint one, then a thin one on top
export function accentLines(g, b, lines) {
  const { field, random } = b;
  g.noFill();
  for (const { hex, weight, opacity } of lines) {
    const pts = smooth(traceBoth(field, random(A * 0.2, A * 0.8), random(A * 0.2, A * 0.8), 120, 4, Math.PI * 0.6, 110), 3);
    for (const [w, o] of [[weight * 2.6, opacity * 0.22], [weight, opacity]]) {
      g.stroke(...rgb(hex), o);
      g.strokeWeight(w);
      g.beginShape();
      for (const pt of pts) g.vertex(pt.x, pt.y);
      g.endShape();
    }
  }
}

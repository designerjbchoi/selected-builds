// The flow that every brush follows.
import { SIZE as A } from './rules.js';
import { TAU, lerp, clamp } from './shared.js';

// lifestyle picks the direction, personality makes it rough or smooth
export function makeField(person, random, noise) {
  const { art, flow, life } = person;
  const centre = { x: A / 2 + random(-80, 80), y: A / 2 + random(-80, 80) };
  const turbulence = 1 - art.smoothness;
  const hasSwirl = person.brushes.some((b) => b.brush === 'swirl');
  const vortices = [];
  const count = Math.floor(turbulence * 3) + (hasSwirl ? 2 : 0);
  for (let i = 0; i < count; i++) {
    vortices.push({
      x: random(A * 0.15, A * 0.85), y: random(A * 0.15, A * 0.85),
      spin: random([1, -1]) * random(0.8, 1.3), r: random(70, 160),
    });
  }
  const base = { horizontal: 0, vertical: TAU / 4, diagonal: -TAU / 8 }[flow] ?? 0;
  const ringed = flow === 'inward' || flow === 'outward';
  // a stronger keyword makes the wave stronger
  const wave = {
    horizontal: { amp: lerp(0.4, 0.04, life), freq: lerp(0.008, 0.004, life), zigzag: false },
    diagonal: { amp: lerp(0.45, 1.0, life), freq: lerp(0.012, 0.024, life), zigzag: true },
    vertical: { amp: lerp(0.2, 0.6, life), freq: 0.011, zigzag: false },
  }[flow];
  const wobble = (0.35 + turbulence * 1.2) * (flow === 'vertical' ? 0.5 : 1);
  const freq = 0.0018 + art.rhythm * 0.004;
  const tilt = lerp(0.2, 0.55, life);

  const at = (x, y) => {
    let a = base;
    if (ringed) {
      a = Math.atan2(y - centre.y, x - centre.x) + TAU / 4 + (flow === 'inward' ? tilt : -tilt);
    } else {
      const phase = (x * Math.cos(base) + y * Math.sin(base)) * wave.freq;
      a += wave.amp * (wave.zigzag ? (Math.sin(phase) + 0.18 * Math.sin(3 * phase)) / 1.18 : Math.sin(phase));
    }
    a += (noise(x * freq, y * freq) - 0.5) * 2 * wobble;
    let vx = Math.cos(a);
    let vy = Math.sin(a);
    for (const v of vortices) {
      const dx = x - v.x;
      const dy = y - v.y;
      const d = Math.hypot(dx, dy) + 1;
      const w = v.spin * Math.exp(-d / v.r) * 1.8;
      vx += (-dy / d) * w;
      vy += (dx / d) * w;
    }
    const m = Math.hypot(vx, vy) + 1e-6;
    return [vx / m, vy / m];
  };
  return { at, centre, base, ringed };
}

// for two people: add the two directions together
export function joinFields(a, b) {
  const at = (x, y) => {
    const [ax, ay] = a.at(x, y);
    const [bx, by] = b.at(x, y);
    const m = Math.hypot(ax + bx, ay + by);
    return m < 1e-3 ? [ax, ay] : [(ax + bx) / m, (ay + by) / m];
  };
  return { at };
}

export function reversed(field) {
  return { at: (x, y) => field.at(x, y).map((v) => -v) };
}

// Walks along the flow and returns the points.
// It only turns a little each step, and the turn itself changes slowly,
// so the line bends smoothly instead of making sudden corners.
// minRadius is the tightest curve the line may make.
// maxTurn stops the line before it curls into a circle.
export function trace(field, x, y, steps, stepLength, maxTurn = Infinity, minRadius = 45) {
  const points = [];
  const turnLimit = Math.min(0.5, stepLength / minRadius);
  let dir = null;
  let spin = 0;
  let turned = 0;
  for (let i = 0; i < steps && turned <= maxTurn; i++) {
    points.push({ x, y });
    const [vx, vy] = field.at(x, y);
    let a = Math.atan2(vy, vx);
    if (dir !== null) {
      let da = a - dir;
      while (da > Math.PI) da -= TAU;
      while (da < -Math.PI) da += TAU;
      spin = lerp(spin, clamp(da * 0.5, -turnLimit, turnLimit), 0.35);
      a = dir + spin;
      turned += Math.abs(spin);
    }
    dir = a;
    x += Math.cos(a) * stepLength;
    y += Math.sin(a) * stepLength;
  }
  return points;
}

// same as trace, but goes both ways from (x, y)
export function traceBoth(field, x, y, half, stepLength, maxTurn = Infinity, minRadius = 45) {
  const back = trace(reversed(field), x, y, half, stepLength, maxTurn, minRadius).reverse();
  return smooth(back.concat(trace(field, x, y, half, stepLength, maxTurn, minRadius).slice(1)), 2);
}

// evens out small bumps by averaging each point with its neighbors (the ends stay put)
export function smooth(points, passes = 2) {
  let pts = points;
  for (let n = 0; n < passes; n++) {
    pts = pts.map((pt, i) => {
      if (i === 0 || i === pts.length - 1) return pt;
      const a = pts[i - 1];
      const c = pts[i + 1];
      return { x: (a.x + 2 * pt.x + c.x) / 4, y: (a.y + 2 * pt.y + c.y) / 4 };
    });
  }
  return pts;
}

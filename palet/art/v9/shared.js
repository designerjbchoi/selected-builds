// Small helpers: numbers, colors, random numbers and noise.
// I don't use p5's random() or noise() here, so two sketches on one page don't mix up.
import { hashString, seededRandom } from '../../js/util.js';

export { seededRandom }; // motion.js takes it from here

export const TAU = Math.PI * 2;
export const CLOSE = 'close'; // same as p5's CLOSE

export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

// colors are [r, g, b] lists
export function rgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function mixRgb(a, b, t) {
  return a.map((v, i) => lerp(v, b[i], t));
}

// t = 0 gives the lightest ink, t = 1 gives the darkest
export function inkAt(palette, t) {
  const inks = palette.inks.map(rgb);
  const f = clamp(t, 0, 1) * (inks.length - 1);
  const i = Math.min(Math.floor(f), inks.length - 2);
  return mixRgb(inks[i], inks[i + 1], f - i);
}

// the seed can be a persona id like 'p01' or a number
export function toSeed(seed) {
  return typeof seed === 'number' ? seed >>> 0 : hashString(String(seed));
}

// works like p5's random(): random(), random(10), random(5, 10), random([a, b])
function createRandom(seed) {
  const next = seededRandom(seed);
  let spare = null;
  const random = (a, b) => {
    if (Array.isArray(a)) return a[Math.floor(next() * a.length)];
    if (a === undefined) return next();
    if (b === undefined) return next() * a;
    return a + next() * (b - a);
  };
  random.gaussian = () => {
    if (spare !== null) {
      const value = spare;
      spare = null;
      return value;
    }
    let x;
    let y;
    let w;
    do {
      x = next() * 2 - 1;
      y = next() * 2 - 1;
      w = x * x + y * y;
    } while (w >= 1 || w === 0);
    w = Math.sqrt((-2 * Math.log(w)) / w);
    spare = y * w;
    return x * w;
  };
  return random;
}

// Every part (each brush, the particles, the grain...) gets its own random numbers.
// So if I change one part, the other parts stay where they were.
export function randomFor(seed, part) {
  return createRandom(hashString(`${seed}:${part}`));
}

// Smooth noise, made the same way as p5's noise(),
// but each picture has its own copy.
const SIZE = 4095;
const YWRAP = 16;
const ZWRAP = 256;
const smooth = (t) => 0.5 * (1 - Math.cos(t * Math.PI));

export function createNoise(seed) {
  const next = seededRandom(seed);
  const table = Array.from({ length: SIZE + 1 }, next);
  return (x, y = 0, z = 0) => {
    let xi = Math.floor(Math.abs(x));
    let yi = Math.floor(Math.abs(y));
    let zi = Math.floor(Math.abs(z));
    let xf = Math.abs(x) - xi;
    let yf = Math.abs(y) - yi;
    let zf = Math.abs(z) - zi;
    let sum = 0;
    let amp = 0.5;
    for (let octave = 0; octave < 4; octave++) {
      let at = xi + (yi << 4) + (zi << 8);
      const rx = smooth(xf);
      const ry = smooth(yf);
      const cell = (o) => lerp(table[o & SIZE], table[(o + 1) & SIZE], rx);
      const near = lerp(cell(at), cell(at + YWRAP), ry);
      at += ZWRAP;
      const far = lerp(cell(at), cell(at + YWRAP), ry);
      sum += lerp(near, far, smooth(zf)) * amp;
      amp *= 0.5;
      xi <<= 1;
      xf *= 2;
      yi <<= 1;
      yf *= 2;
      zi <<= 1;
      zf *= 2;
      if (xf >= 1) { xi++; xf--; }
      if (yf >= 1) { yi++; yf--; }
      if (zf >= 1) { zi++; zf--; }
    }
    return sum;
  };
}

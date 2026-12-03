// Paper grain (tastes). It is one see-through layer on top of everything.
import { SIZE as A } from './rules.js';
import { TAU, rgb } from './shared.js';

// how much lighter (+) or darker (-) each pixel gets
function grainAt(type, amount, x, y, random, noise) {
  if (type === 'mottled') {
    // Cozy: soft warm blotches
    const m = (noise(x * 0.015, y * 0.015, 9) - 0.5) * amount * 2.4 + random(-1, 1) * amount * 0.3;
    return [m * 1.15, m, m * 0.85, 0];
  }
  if (type === 'chromatic') {
    // Vibrant: tiny colored dots
    const a = amount * 1.6 + 4;
    return [random(-a, a), random(-a, a), random(-a, a), 0];
  }
  if (type === 'film') {
    // Nostalgic: film grain and dark corners
    const n = (noise(x * 0.55, y * 0.55, 5) - 0.5) * amount * 3.2;
    const d = Math.hypot(x - A / 2, y - A / 2) / Math.hypot(A / 2, A / 2);
    return [n + 3, n + 1, n - 2, 0.3 * d * d];
  }
  if (type === 'sand') {
    // Earthy: sand (specks are added later)
    const n = random(-amount, amount) * 0.5;
    return [n, n, n, 0];
  }
  // Urban: a soft dot pattern with very thin lines (small, light dots, so it reads as a gentle print texture)
  const dx = (x % 6) - 3;
  const dy = (y % 6) - 3;
  const n = dx * dx + dy * dy < 2 ? -amount * 0.45 : amount * 0.12;
  const scan = y % 3 === 0 ? -amount * 0.1 : 0;
  return [n + scan, n + scan, n + scan + 1, 0];
}

export function paintGrain(g, grain, random, noise) {
  const { type, amount } = grain;
  const warm = type === 'mottled' || type === 'film';
  g.clear();
  g.loadPixels();
  const px = g.pixels;
  for (let y = 0; y < A; y++) {
    for (let x = 0; x < A; x++) {
      const i = 4 * (y * A + x);
      const [r, gr, b, edge] = grainAt(type, amount, x, y, random, noise);
      const mean = (r + gr + b) / 3;
      let colour;
      let alpha;
      if (type === 'chromatic') {
        colour = [r > 0 ? 255 : 0, gr > 0 ? 255 : 0, b > 0 ? 255 : 0];
        alpha = ((Math.abs(r) + Math.abs(gr) + Math.abs(b)) / 3) * 2.2;
      } else if (mean < 0 || edge > 0) {
        colour = type === 'film' ? [40, 25, 10] : [0, 0, 0];
        alpha = Math.min(255, Math.max(0, -mean) * 2.2 + edge * 255);
      } else {
        colour = warm ? [255, 246, 232] : [255, 252, 250];
        alpha = mean * 2.2;
      }
      px[i] = colour[0];
      px[i + 1] = colour[1];
      px[i + 2] = colour[2];
      px[i + 3] = alpha;
    }
  }
  g.updatePixels();
  if (type === 'sand') sandMarks(g, rgb(grain.ink), amount, random);
  return g;
}

// Earthy: sand specks and little fibers
function sandMarks(g, deep, amount, random) {
  g.noStroke();
  const specks = Math.floor((1800 * amount) / 14);
  for (let i = 0; i < specks; i++) {
    g.fill(...(random() < 0.6 ? deep : [255, 250, 240]), random(50, 120));
    g.circle(random(A), random(A), random(0.8, 2.4));
  }
  g.noFill();
  g.stroke(...deep, 22);
  g.strokeWeight(0.7);
  for (let i = 0; i < 90; i++) {
    const x = random(A);
    const y = random(A);
    const a = random(TAU);
    const bend = () => random(-4, 4);
    g.bezier(x, y, x + Math.cos(a) * 8 + bend(), y + Math.sin(a) * 8 + bend(),
      x + Math.cos(a) * 16 + bend(), y + Math.sin(a) * 16 + bend(), x + Math.cos(a) * 24, y + Math.sin(a) * 24);
  }
}

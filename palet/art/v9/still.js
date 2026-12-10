// The still picture: paper, brushes, particles, accent lines, grain.
import { SIZE, BRUSH_ORDER } from './rules.js';
import { washBrush, cloudBrush, ribbonBrush, swirlBrush, accentLines } from './brushes.js';
import { drawParticle } from './particles.js';
import { paintGrain } from './grain.js';

// parts: which layers to paint. Every screen paints all of them unless it asks for fewer
export const PARTS = ['wash', 'cloud', 'ribbons', 'swirl', 'particles', 'accent', 'grain'];
const PART_OF_BRUSH = { watercolor: 'wash', cloud: 'cloud', ribbons: 'ribbons', braid: 'ribbons', swirl: 'swirl' };

// hidden 600 x 600 layers. I reuse them because removing them breaks p5 1.11
const LAYERS = new WeakMap();
// sharpness: pixels per art pixel. Drawing on it still uses the 600 x 600 numbers
export function layerFor(p, key, sharpness = 1) {
  if (!LAYERS.has(p)) LAYERS.set(p, {});
  const layers = LAYERS.get(p);
  if (!layers[key]) {
    layers[key] = p.createGraphics(SIZE, SIZE);
    layers[key].pixelDensity(sharpness);
    // pictures moved or made bigger on this layer (the wiggle strips, the watercolor layers) use the smooth method.
    // Safari's default is a rough one, so on an iPhone the moving art broke into small steps
    layers[key].drawingContext.imageSmoothingEnabled = true;
    layers[key].drawingContext.imageSmoothingQuality = 'high';
  }
  layers[key].clear();
  return layers[key];
}

// paints every brush in order
export function paintBrushes(pic, washLayer, g, parts = PARTS) {
  for (const brush of BRUSH_ORDER) {
    if (!parts.includes(PART_OF_BRUSH[brush])) continue;
    for (const person of pic.people) {
      const use = person.brushes.find((b) => b.brush === brush);
      if (!use) continue;
      const b = pic.brushContext(person, brush);
      if (brush === 'watercolor') washBrush((k) => washLayer(person, k), b, use.strength, use.level);
      else if (brush === 'cloud') cloudBrush(g, b, use.strength, use.level);
      else if (brush === 'swirl') swirlBrush(g, b, use.strength);
      else ribbonBrush(g, b, use.strength, brush === 'braid');
    }
  }
}

export function paintAccents(pic, g) {
  for (const person of pic.people) accentLines(g, pic.brushContext(person, 'accent'), person.accentLines);
}

// Making the grain takes a while (every pixel of 600 x 600), and the same picture always gets the same grain.
// So I make each grain once, keep its pixels, and copy them the next time. Only the last few are kept.
const GRAINS = new Map(); // seed and grain -> the finished pixels
const GRAINS_KEPT = 12;
export function grainLayer(p, pic) {
  const g = layerFor(p, 'grain');
  const { type, amount, ink } = pic.grain;
  const key = `${pic.seed}:${type}:${amount}:${ink}`;
  const saved = GRAINS.get(key);
  if (saved) {
    g.drawingContext.putImageData(saved, 0, 0);
    return g;
  }
  paintGrain(g, pic.grain, pic.random('grain'), pic.noise);
  GRAINS.set(key, g.drawingContext.getImageData(0, 0, SIZE, SIZE));
  if (GRAINS.size > GRAINS_KEPT) GRAINS.delete(GRAINS.keys().next().value); // forget the oldest one
  return g;
}

export function drawStill(p, pic, parts = PARTS) {
  p.background(...pic.paper);
  paintBrushes(pic, () => p, p, parts);
  if (parts.includes('particles')) for (const q of pic.particles) drawParticle(p, q);
  if (parts.includes('accent')) paintAccents(pic, p);
  if (parts.includes('grain')) p.image(grainLayer(p, pic), 0, 0);
}

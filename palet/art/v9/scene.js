// For the motion: paint each part on its own layer so each part can move.
import { LOOP } from './rules.js';
import { TAU, lerp } from './shared.js';
import { trace, reversed } from './field.js';
import { layerFor, paintBrushes, paintAccents, grainLayer } from './still.js';

export function buildScene(p, pic) {
  const wash = [];
  const curves = layerFor(p, 'curves');
  paintBrushes(pic, (person, k) => {
    const key = `wash${person.index}-${k}`;
    let layer = wash.find((w) => w.key === key);
    if (!layer) {
      layer = { key, g: layerFor(p, key), field: person.ownField };
      wash.push(layer);
    }
    return layer.g;
  }, curves);

  // every particle gets its own speed and timing so they don't all move together
  const random = pic.random('motion');
  const particles = pic.particles.map((q) => {
    const m = q.person.motion;
    const moving = {
      ...q,
      dir: random() < 0.5 ? -1 : 1,
      f: 0.35 + random() * 0.85, // how far, compared to the person's reach
      k: 1 + Math.floor(random() * m.cycles), // how many laps in 5 seconds
      a: random(TAU),
      b: random(TAU),
    };
    if (q.type === 'pollen') {
      // Outdoorsy: a path along the flow that it follows
      const step = lerp(0.25, 2.7, Math.pow(m.roam, 1.3)) * moving.f;
      moving.start = Math.floor(random() * LOOP);
      const back = trace(reversed(pic.field), q.x, q.y, moving.start + 1, step).reverse();
      moving.path = back.concat(trace(pic.field, q.x, q.y, LOOP - moving.start, step).slice(1));
    }
    if (q.type === 'clusters') moving.spin = random() < 0.5 ? -1 : 1;
    return moving;
  });

  const accent = layerFor(p, 'accent');
  paintAccents(pic, accent);

  return {
    p,
    pic,
    wash,
    curves,
    particles,
    accent,
    grain: grainLayer(p, pic),
    phase: random(TAU),
    washTmp: layerFor(p, 'washTmp'),
    warpTmp: layerFor(p, 'warpTmp'),
    warpOut: layerFor(p, 'warpOut'), // the wiggled picture, made at 600 x 600 and then drawn bigger in one go
  };
}

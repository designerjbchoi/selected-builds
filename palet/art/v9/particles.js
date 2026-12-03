// Particles (hobbies). I save each particle as data first,
// so the still picture and the motion draw exactly the same ones.
import { SIZE as A } from './rules.js';
import { TAU, CLOSE, lerp, clamp, rgb, mixRgb } from './shared.js';
import { trace } from './field.js';

// Picks a place for a particle. Some areas are busy and some are almost empty.
function spreader(random, noise) {
  const offset = random(1000);
  const freq = random(0.004, 0.007);
  const spots = Array.from({ length: Math.floor(random(2, 4)) }, () => ({
    x: random(A * 0.1, A * 0.9), y: random(A * 0.1, A * 0.9), r: random(55, 110),
  }));
  return () => {
    for (let tries = 0; tries < 30; tries++) {
      const spot = random() < 0.6 ? random(spots) : null; // 60% go near a busy spot
      const x = spot ? spot.x + random.gaussian() * spot.r : random(A);
      const y = spot ? spot.y + random.gaussian() * spot.r : random(A);
      if (x < 0 || x > A || y < 0 || y > A) continue;
      const dense = Math.pow(clamp((noise(x * freq + offset, y * freq + offset) - 0.35) / 0.35, 0, 1), 3);
      if (random() < 0.08 + 0.92 * dense) return { x, y };
    }
    return { x: random(A), y: random(A) };
  };
}

// mostly small, sometimes big
const mixedSize = (random, min, max) => lerp(min, max, Math.pow(random(), 1.7));

// share is 1, or 0.5 when there are two people
export function makeParticles(b, share = 1) {
  const { person, field, noise, random } = b;
  const type = person.particles;
  const count = Math.floor((32 + person.art.particles * 141) * share);
  const spot = spreader(random, noise);
  // 4 out of 5 use the person's own colors.
  // Every color is mixed a little with the paper, so the particles stay soft.
  // The taste colors are mixed more, because they are a detail, not the main color.
  const { paper, inks } = person.palette;
  const soft = (hex, t) => mixRgb(rgb(hex), rgb(paper), t);
  const own = type === 'sparkles' ? inks.slice(1) : [paper, ...inks.slice(1)];
  const colour = () => {
    const r = random();
    if (r < 0.12) return soft(person.accent[0], 0.25);
    if (r < 0.2) return soft(person.accent[1], 0.25);
    return soft(own[Math.min(own.length - 1, Math.floor(((r - 0.2) / 0.8) * own.length))], 0.08);
  };

  if (type === 'clusters') {
    // Sociable: linked rings in 7 groups
    return Array.from({ length: 7 }, () => spot()).flatMap((centre) =>
      Array.from({ length: Math.floor(count / 7) }, () => {
        const c = colour();
        const x = centre.x + random.gaussian() * 40;
        const y = centre.y + random.gaussian() * 40;
        return { type, person, x, y, cx: centre.x, cy: centre.y, colour: c, alpha: 210, size: mixedSize(random, 2.5, 11) * 1.2, angle: random(TAU) };
      }));
  }

  return Array.from({ length: count }, () => {
    const { x, y } = spot();
    const q = { type, person, x, y, colour: colour() };
    if (type === 'specks') {
      // Creative: paint flakes
      q.alpha = random(150, 230);
      const size = mixedSize(random, 1.2, 8);
      q.points = Array.from({ length: 6 }, (_, i) => {
        const a = (i / 6) * TAU + random(-0.3, 0.3);
        const r = size * (0.75 + random(0.5));
        return { x: x + Math.cos(a) * r, y: y + Math.sin(a) * r };
      });
    } else if (type === 'sparkles') {
      // Curious: little stars
      q.alpha = random(170, 255);
      q.size = mixedSize(random, 2, 9) * 1.05;
      q.flare = random() < 0.06;
    } else if (type === 'splatter') {
      // Active: paint drops
      q.alpha = 210;
      q.size = random() < 0.1 ? mixedSize(random, 10, 26) : mixedSize(random, 1.5, 9);
      q.drops = Array.from({ length: Math.floor(q.size / 3) }, () => ({
        x: x + random.gaussian() * q.size, y: y + random.gaussian() * q.size, size: random(2, 4.5),
      }));
    } else if (type === 'pollen') {
      // Outdoorsy: short strokes along the flow
      q.alpha = 170;
      q.weight = mixedSize(random, 1, 6);
      q.points = trace(field, x, y, 8, 4);
    }
    return q;
  });
}

// draws one particle
export function drawParticle(g, q) {
  const { type, x, y, colour, alpha } = q;
  if (type === 'clusters') {
    const dx = Math.cos(q.angle) * q.size * 0.28;
    const dy = Math.sin(q.angle) * q.size * 0.28;
    g.noFill();
    g.stroke(...colour, alpha);
    g.strokeWeight(Math.max(1, q.size * 0.18));
    g.circle(x - dx, y - dy, q.size);
    g.circle(x + dx, y + dy, q.size);
    return;
  }
  if (type === 'pollen') {
    g.noFill();
    g.stroke(...colour, alpha);
    g.strokeWeight(q.weight);
    g.beginShape();
    for (const pt of q.points) g.vertex(pt.x, pt.y);
    g.endShape();
    return;
  }
  g.noStroke();
  g.fill(...colour, alpha);
  if (type === 'specks') {
    g.beginShape();
    for (const pt of q.points) g.vertex(pt.x, pt.y);
    g.endShape(CLOSE);
  } else if (type === 'sparkles') {
    g.beginShape();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU - TAU / 4;
      const r = i % 2 === 0 ? q.size : q.size * 0.32;
      g.vertex(x + Math.cos(a) * r, y + Math.sin(a) * r);
    }
    g.endShape(CLOSE);
    if (q.flare) {
      g.fill(...rgb(q.person.palette.paper), 240);
      g.quad(x - 14, y, x, y - 2.5, x + 14, y, x, y + 2.5);
      g.quad(x, y - 14, x + 2.5, y, x, y + 14, x - 2.5, y);
    }
  } else if (type === 'splatter') {
    g.circle(x, y, q.size);
    for (const d of q.drops) g.circle(d.x, d.y, d.size);
  }
}

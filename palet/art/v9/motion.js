// Draws one frame of the motion. There are 120 frames and then it starts again.
// Everything goes round a whole number of times in 120 frames, so there is no jump.
import { SIZE as A, LOOP } from './rules.js';
import { TAU, seededRandom } from './shared.js';
import { drawParticle } from './particles.js';

// t goes from 0 to 119
export function renderFrame(scene, t) {
  const { p, pic } = scene;
  const M = pic.motion;
  const phi = (TAU * t) / LOOP;
  p.background(...pic.paper);
  if (scene.wash.length) moveWash(scene, phi);
  // the curves wiggle like water. No wave moves a strip farther than its amp, and the accent lines move up to k times that
  const [cx, cy] = liquidWaves(scene, phi, M.liquid.amp, M.liquid.freq);
  const k = accentStrength(M);
  const reach = M.liquid.amp * Math.max(1, k); // curves and accents share one size, so the accents stay on their curves
  warpDraw(scene, scene.curves, cx, cy, reach);
  moveParticles(scene, t, phi);
  moveAccent(scene, phi, cx, cy, k, reach);
  moveGrain(scene, t, phi);
}

// ----- the wiggle -----
// Cut the layer into 2 px strips. Move each row left or right, then each column up or down.
// Both steps happen on hidden 600 x 600 layers, and the finished picture is made bigger only once.
// (Making every small strip bigger on a large phone screen left steps and thin lines between the strips.)
// reach is the farthest a strip can move. The picture is drawn that much bigger on every side, so a strip that moved
// away from an edge never shows the paper behind it
const STRIP = 2;
function warpDraw(scene, src, waveX, waveY, reach) {
  const tmp = scene.warpTmp;
  const out = scene.warpOut;
  tmp.clear();
  out.clear();
  for (let y = 0; y < A; y += STRIP) tmp.image(src, waveX(y), y, A, STRIP, 0, y, A, STRIP);
  for (let x = 0; x < A; x += STRIP) out.image(tmp, x, waveY(x), STRIP, A, x, 0, STRIP, A);
  scene.p.image(out, -reach, -reach, A + 2 * reach, A + 2 * reach);
}

// returns two waves: how far to move each row, and each column
function liquidWaves(scene, phi, amp, freq) {
  const s = scene.phase;
  const sin = Math.sin;
  const style = scene.pic.motion.liquid.style;
  if (style === 'steady') {
    // Stability: one slow sway
    return [(y) => amp * sin(y * freq + phi + s), (x) => amp * sin(x * freq + phi + s * 2)];
  }
  if (style === 'stream') {
    // Honest: waves go along the flow
    const base = scene.pic.motion.flowBase;
    const across = 0.4 + 0.6 * Math.abs(Math.sin(base));
    const along = 0.4 + 0.6 * Math.abs(Math.cos(base));
    return [(y) => amp * sin(y * freq - phi + s) * across, (x) => amp * sin(x * freq - phi + s * 2) * along];
  }
  if (style === 'together') {
    // Teamwork: two waves that cross
    return [(y) => amp * 0.5 * (sin(y * freq + phi + s) + sin(y * freq * 1.2 - phi)),
      (x) => amp * 0.5 * (sin(x * freq + phi + s * 2) + sin(x * freq * 1.2 - phi))];
  }
  if (style === 'unfurl') {
    // Growth: waves open out from the middle
    return [(y) => amp * sin(Math.abs(y - A / 2) * freq - phi + s), (x) => amp * sin(Math.abs(x - A / 2) * freq - phi + s * 2)];
  }
  // Caring: wide soft waves
  return [(y) => amp * (0.85 * sin(y * freq + phi + s) + 0.15 * sin(y * freq * 1.8 - phi)),
    (x) => amp * (0.85 * sin(x * freq * 0.9 + phi + s * 2) + 0.15 * sin(x * freq * 1.7 - phi))];
}

// ----- watercolor layers (future plans) -----
// the washes also drift inside their own layer, so they keep the 3% margin (9 px a side) they always had
const WASH_REACH = A * 0.015;
function moveWash(scene, phi) {
  const { pic, wash } = scene;
  const M = pic.motion;
  const w = scene.washTmp;
  w.clear();
  wash.forEach(({ g, field }, layer) => {
    const u = wash.length > 1 ? layer / (wash.length - 1) : 0; // 0 = back layer, 1 = front layer
    let off;
    let grow = 0;
    if (M.layers === 'unison') off = Math.sin(phi); // LongTerm: all together
    else if (M.layers === 'gather') off = Math.sin(phi) * (u - 0.5) * 2; // FamilyMinded: come together and move apart
    else if (M.layers === 'advance') off = Math.sin(phi - u * 2.5); // CareerDriven: a wave goes through the layers
    else if (M.layers === 'spread') { off = Math.sin(phi + layer) * (0.5 + u); grow = Math.sin(phi) * u; } // Explorer: drift apart
    else off = 0.6 * Math.sin(phi); // HomeBuilder: moves the least
    const amp = M.layerAmp;
    if (field.ringed) {
      // rings get a bit bigger and smaller
      const c = field.center;
      w.push();
      w.translate(c.x, c.y);
      w.scale(1.03 + 0.004 * amp * (off + grow));
      w.translate(-c.x, -c.y);
      w.image(g, 0, 0);
      w.pop();
    } else {
      // hills move up and down
      const [cos, sin] = [Math.cos(field.base), Math.sin(field.base)];
      const dx = -sin * amp * off + cos * amp * 2 * grow;
      const dy = cos * amp * off + sin * amp * 2 * grow;
      w.image(g, -12 + dx, -12 + dy, A + 24, A + 24);
    }
  });
  const [wx, wy] = liquidWaves(scene, phi, Math.max(1.8, M.liquid.amp * 0.35), M.liquid.freq * 0.8);
  warpDraw(scene, w, wx, wy, WASH_REACH);
}

// ----- accent lines (tastes) -----
// how much more than the curves the accent lines wiggle. Earthy moves the least
const accentStrength = ({ shimmer, shimmerLevel }) => (shimmer === 'still' ? 0.7 : 1 + shimmerLevel * 0.5);

function moveAccent(scene, phi, cx, cy, k, reach) {
  const { p } = scene;
  const { shimmer } = scene.pic.motion;
  p.push();
  if (shimmer === 'glow') p.drawingContext.globalAlpha = 0.75 + 0.25 * Math.sin(phi); // Cozy: slow glow
  else if (shimmer === 'sparkle') p.drawingContext.globalAlpha = 0.7 + 0.3 * Math.abs(Math.sin(phi * 4)); // Vibrant: quick flicker
  warpDraw(scene, scene.accent, (y) => cx(y) * k, (x) => cy(x) * k, reach);
  p.drawingContext.globalAlpha = 1;
  p.pop();
}

// ----- grain (tastes) -----
function moveGrain(scene, t, phi) {
  const { p, grain } = scene;
  const { shimmer, shimmerLevel } = scene.pic.motion;
  p.push();
  if (shimmer === 'memory') {
    // Nostalgic: fades in and out slowly, like an old memory
    p.tint(255, 175 + 80 * (0.5 + 0.5 * Math.sin(phi)));
    p.image(grain, 1.5 * Math.sin(phi), 1.5 * Math.cos(phi));
  } else if (shimmer === 'scan') {
    // Urban: the dots drift down slowly. In one loop they move 24 to 48 pixels, a whole number of 6-pixel dots,
    // so the loop still joins up without a jump
    const travel = 6 * (4 + Math.round(shimmerLevel * 4));
    const off = ((t * travel) / LOOP) % A;
    p.image(grain, 0, off - A);
    p.image(grain, 0, off);
  } else if (shimmer === 'sparkle') {
    // Vibrant: twinkles. The twinkle is mostly the light changing. The dots only shake a tiny bit, less than
    // one pixel, so on a big phone screen they shimmer instead of jumping in steps
    const random = seededRandom(t * 104729 + 3);
    p.tint(255, 170 + 85 * random());
    p.image(grain, (random() - 0.5) * 0.8, (random() - 0.5) * 0.8);
  } else if (shimmer === 'glow') {
    // Cozy: breathes slowly
    p.tint(255, 200 + 55 * Math.sin(phi));
    p.image(grain, 0, 0);
  } else {
    // Earthy: moves in a small circle, smoothly (not in whole-pixel jumps, which showed as steps on a phone)
    p.image(grain, 2 * Math.sin(phi), 2 * Math.cos(phi));
  }
  p.pop();
}

// ----- particles -----
// hobbies pick how they move. Each particle keeps its own person's way of moving.
function moveParticles(scene, t, phi) {
  const { p } = scene;
  for (const q of scene.particles) {
    const M = q.person.motion;
    const R = M.reach;
    const hl = 0.6 + 0.8 * M.hobbyLevel; // stronger hobby = bigger movement
    const k = q.k;
    let tt = k * phi;
    if (M.rhythm === 'burst') tt += 0.5 * Math.sin(2 * k * phi + q.b); // Spontaneous: sudden little jumps
    let dx = 0;
    let dy = 0;
    let rot = 0;
    let size = 1;
    let alpha = 1;
    if (q.type === 'specks') {
      // Creative: turns and moves in a figure 8
      dx = R * q.f * Math.sin(tt + q.a);
      dy = 0.6 * R * q.f * Math.sin(2 * tt + q.b);
      rot = q.dir * k * phi * hl;
    } else if (q.type === 'sparkles') {
      // Curious: goes round in a circle and twinkles
      const ang = q.a + q.dir * tt;
      dx = 0.7 * R * q.f * (Math.cos(ang) - Math.cos(q.a));
      dy = 0.7 * R * q.f * (Math.sin(ang) - Math.sin(q.a));
      const twinkle = 0.5 + 0.5 * Math.sin(2 * tt + q.b);
      size = 1 - 0.45 * hl * twinkle;
      alpha = 1 - 0.6 * hl * twinkle;
    } else if (q.type === 'splatter') {
      // Active: hops
      dx = 0.35 * R * q.f * Math.sin(tt + q.a);
      dy = -Math.abs(Math.sin(tt + q.b)) * 0.8 * R * q.f * hl;
    } else if (q.type === 'pollen') {
      // Outdoorsy: floats along the flow
      const i = Math.floor(q.start + t) % q.path.length; // t can be between two frames while the art starts to move
      dx = q.path[i].x - q.x;
      dy = q.path[i].y - q.y;
      alpha = Math.pow(Math.sin((Math.PI * i) / (q.path.length - 1)), 0.6);
    } else if (q.type === 'clusters') {
      // Sociable: goes round the middle of its group
      const ang = Math.atan2(q.y - q.cy, q.x - q.cx) + q.spin * tt;
      const r = Math.hypot(q.x - q.cx, q.y - q.cy) * (1.15 - 0.3 * M.hobbyLevel);
      const gx = q.cx + 0.15 * R * (Math.sin(phi + q.cx) - Math.sin(q.cx));
      const gy = q.cy + 0.15 * R * (Math.cos(phi + q.cy) - Math.cos(q.cy));
      dx = gx + Math.cos(ang) * r - q.x;
      dy = gy + Math.sin(ang) * r - q.y;
    }
    if (M.rhythm === 'outward') {
      // Outgoing: also moves out from the middle and back
      const ox = q.x - A / 2;
      const oy = q.y - A / 2;
      const d = Math.hypot(ox, oy) + 1;
      const out = 0.25 * R * q.f * (0.5 - 0.5 * Math.cos(k * phi + q.b));
      dx += (ox / d) * out;
      dy += (oy / d) * out;
    } else if (M.rhythm === 'settle') {
      // Homebody: always comes back home
      const ease = 0.5 - 0.5 * Math.cos(k * phi + q.b);
      dx *= ease;
      dy *= ease;
    }
    p.push();
    p.translate(q.x + dx, q.y + dy);
    p.rotate(rot);
    p.scale(size);
    p.translate(-q.x, -q.y);
    p.drawingContext.globalAlpha = alpha;
    drawParticle(p, q);
    p.drawingContext.globalAlpha = 1;
    p.pop();
  }
}

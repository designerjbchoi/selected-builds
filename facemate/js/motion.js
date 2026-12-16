// Motion for the moments that matter: the opening, reading a face, moving to the
// second face, the reveal and its hearts. Each one is skipped for people who ask
// their device for less motion, and every function still ends in the same state.

import { LOGO_OUTLINES } from "./logo-outline.js?v=4f08746f";

export const calm = matchMedia("(prefers-reduced-motion: reduce)");

const LOGO_SOURCE_WIDTH = 753; // the logo image's own width, in pixels
const ROSE_MATE = 346 / LOGO_SOURCE_WIDTH; // where "Mate" starts, as a share of the logo width
const LOGO_DRAWN = 240; // the logo width the opening's sizes were set for, in px
const LIME_GLOW = "rgba(140, 255, 90, .95)";
// The brand colors, read from style.css so each one is set in a single place.
const brandColors = () => {
  const css = getComputedStyle(document.documentElement);
  const [brand, lime, rose, white] = ["--brand", "--accent", "--rose", "--white"].map((name) => css.getPropertyValue(name).trim());
  return { brand, lime, rose, white };
};
const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const seg = (t, a, b) => clamp((t - a) / (b - a));
const lerp = (a, b, k) => a + (b - a) * k;
const outCubic = (k) => 1 - (1 - k) ** 3;
const inOut = (k) => (k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2);
const POP = "cubic-bezier(.34, 1.56, .64, 1)"; // a small overshoot past the end, then back

// Calls frame(t) every animation frame for `seconds`, then resolves.
function play(seconds, frame) {
  if (calm.matches) { frame(seconds); return Promise.resolve(); }
  return new Promise((resolve) => {
    const start = performance.now();
    const tick = (now) => {
      const t = Math.min((now - start) / 1000, seconds);
      frame(t);
      if (t < seconds) requestAnimationFrame(tick); else resolve();
    };
    requestAnimationFrame(tick);
  });
}

// A canvas drawn at the screen's pixel density, in CSS pixels.
function sharp(canvas) {
  const { width, height } = canvas.getBoundingClientRect();
  const ratio = devicePixelRatio || 1;
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  const ctx = canvas.getContext("2d");
  ctx.scale(ratio, ratio);
  return { ctx, width, height };
}

const seeded = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

/* Opening: grains in the logo's two colors fly in from off screen and settle
   evenly into the logo. Deep green goes along the letter outlines, lime inside.
   They light up once with the scan's lime glow, then pop like paint balloons on
   a fixed beat. Each color spreads as a crisp circle at one steady speed and
   reveals the logo. Even and digital, not organic. Then the text comes in. */

// The letters on screen: each outline with its holes, and a test for "inside the lime".
function letters(box) {
  const inside = ([x, y], poly) => {
    let hit = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const [xi, yi] = poly[i], [xj, yj] = poly[j];
      if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) hit = !hit;
    }
    return hit;
  };
  const loops = LOGO_OUTLINES.map((o) => ({ ...o, pts: o.pts.map(([u, v]) => [box.left + u * box.width, box.top + v * box.width]) }));
  return loops.filter((o) => !o.hole).map((o) => {
    const holes = loops.filter((h) => h.hole && inside(h.pts[0], o.pts)).map((h) => h.pts);
    return { loops: [o.pts, ...holes], has: (p) => inside(p, o.pts) && !holes.some((h) => inside(p, h)) };
  });
}

// Where the grains sit: evenly along the middle of each outline, and on an even
// triangle grid inside the letters. Sizes are in px for a 240px logo, scaled by u.
function grains(box, rnd) {
  const u = box.width / LOGO_DRAWN;
  const outline = (8 / LOGO_SOURCE_WIDTH) * box.width;
  const [step, gap] = [5.2 * u, 4.7 * u];
  const out = [];
  for (const letter of letters(box)) {
    for (const loop of letter.loops) {
      const next = (i) => loop[(i + 1) % loop.length];
      const length = loop.reduce((sum, p, i) => sum + Math.hypot(p[0] - next(i)[0], p[1] - next(i)[1]), 0);
      const even = length / Math.max(3, Math.round(length / step)); // the same gap all the way round
      let since = even;
      loop.forEach((p, i) => {
        const before = loop[(i - 1 + loop.length) % loop.length];
        if (i) since += Math.hypot(p[0] - before[0], p[1] - before[1]);
        if (since < even * 0.999) return;
        since = 0;
        let [nx, ny] = [next(i)[1] - before[1], before[0] - next(i)[0]];
        const n = Math.hypot(nx, ny) || 1;
        [nx, ny] = [nx / n, ny / n];
        if (letter.has([p[0] + nx, p[1] + ny])) [nx, ny] = [-nx, -ny]; // step out of the lime, onto the outline
        out.push({ x: p[0] + (nx * outline) / 2, y: p[1] + (ny * outline) / 2, lime: false, r: (1.45 + rnd() * 0.35) * u });
      });
    }
    for (let row = 0, y = box.top; y < box.bottom; y += gap * 0.866, row++) {
      for (let x = box.left + ((row % 2) * gap) / 2; x < box.right; x += gap) {
        const clear = letter.loops.every((loop) => loop.every((q) => Math.hypot(q[0] - x, q[1] - y) >= 2.6 * u));
        if (clear && letter.has([x, y])) out.push({ x, y, lime: true, rose: x > box.left + ROSE_MATE * box.width, r: (1.4 + rnd() * 0.4) * u });
      }
    }
  }
  return out;
}

export async function playIntro(section) {
  const { brand, lime, rose } = brandColors();
  const logo = section.querySelector(".logo");
  const [lead, button] = [section.querySelector(".lead"), section.querySelector(".pill")];
  const canvas = section.querySelector(".splash");
  const reveal = () => { canvas.remove(); document.documentElement.classList.remove("intro-wait"); };
  if (calm.matches) return reveal();
  await logo.decode().catch(() => {});
  // The 4 s timer in index.html already showed the screen: it stays as it is.
  if (!document.documentElement.classList.contains("intro-wait")) return canvas.remove();
  const { ctx, width, height } = sharp(canvas);
  if (!width || !height) return reveal(); // a page drawn at no size (a hidden frame) has nothing to animate
  const box = logo.getBoundingClientRect();
  // A font that lands mid-animation moves the logo a few px. The dots glide after it.
  document.fonts.ready.then(() => {
    const now = logo.getBoundingClientRect();
    canvas.animate({ translate: ["0 0", `${now.left - box.left}px ${now.top - box.top}px`] }, { duration: 400, easing: "ease-out", fill: "forwards" });
  });
  const u = box.width / LOGO_DRAWN;
  const rnd = seeded(71);
  const BEAT = 0.06; // pops land in four groups, this far apart
  const dots = grains(box, rnd).map((d) => {
    const angle = rnd() * Math.PI * 2, far = Math.hypot(width, height) * (0.6 + rnd() * 0.3);
    return {
      ...d,
      from: [width / 2 + Math.cos(angle) * far, height / 2 + Math.sin(angle) * far],
      at: 0.05 + rnd() * 0.45, len: 0.8 + rnd() * 0.3, curve: (rnd() - 0.5) * 120,
      lit: 1.5 + rnd() * 0.4, pop: 2.2 + Math.floor(rnd() * 4) * BEAT,
    };
  });
  // The pops reveal the logo through a mask of growing circles.
  const mask = document.createElement("canvas");
  [mask.width, mask.height] = [canvas.width, canvas.height];
  const m = mask.getContext("2d");
  const ratio = canvas.width / width;

  await play(2.6, (t) => {
    ctx.clearRect(0, 0, width, height);
    m.setTransform(ratio, 0, 0, ratio, 0, 0);
    m.globalCompositeOperation = "source-over";
    m.clearRect(0, 0, width, height);
    let popped = false;
    for (const d of dots) {
      const k = seg(t, d.at, d.at + d.len);
      if (!k) continue;
      const e = outCubic(k), [dx, dy] = [d.x - d.from[0], d.y - d.from[1]], len = Math.hypot(dx, dy);
      const bend = Math.sin(e * Math.PI) * d.curve; // a gentle arc on the way in
      const [x, y] = [d.from[0] + dx * e - (dy / len) * bend, d.from[1] + dy * e + (dx / len) * bend];
      const spread = seg(t, d.pop, d.pop + 0.15); // linear: one steady speed
      if (spread) {
        popped = true;
        m.beginPath(); m.arc(x, y, d.r * 1.3 + spread * 5.5 * u, 0, 7); m.fill();
        continue;
      }
      const swell = 1 + 0.3 * seg(t, d.pop - 0.14, d.pop); // the balloon fills up just before it pops
      const lit = Math.sin(seg(t, d.lit, d.lit + 0.3) * Math.PI);
      ctx.globalAlpha = Math.min(1, k * 2.5);
      ctx.shadowColor = d.rose ? "rgba(240, 160, 185, .95)" : LIME_GLOW;
      ctx.shadowBlur = 8 * lit * ratio; // blur ignores the canvas scale
      ctx.fillStyle = d.rose ? rose : d.lime ? lime : brand;
      ctx.beginPath(); ctx.arc(x, y, d.r * swell, 0, 7); ctx.fill();
    }
    ctx.shadowBlur = 0;
    ctx.globalAlpha = 1;
    if (popped) {
      m.globalCompositeOperation = "source-in";
      m.drawImage(logo, box.left, box.top, box.width, box.height);
      ctx.drawImage(mask, 0, 0, width, height);
    }
    ctx.globalAlpha = seg(t, 2.5, 2.6); // the last edges the circles missed
    ctx.drawImage(logo, box.left, box.top, box.width, box.height);
    ctx.globalAlpha = 1;
  });
  reveal();
  lead.animate([{ opacity: 0, transform: "translateY(12px)" }, { opacity: 1, transform: "none" }], { duration: 500, delay: 150, easing: "ease-out", fill: "backwards" });
  button.animate([{ transform: "scale(0)" }, { transform: "scale(1)" }], { duration: 450, delay: 550, easing: POP, fill: "backwards" });
}

/* Reading a face: a few points light up from the nose outward, thin outlines
   draw through them, then both fade. White with a lime glow, to stand out on skin. */

const OUTLINES = [
  [10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109, 10],
  [70, 63, 105, 66, 107], [336, 296, 334, 293, 300],
  [33, 160, 158, 133, 153, 144, 33], [263, 387, 385, 362, 380, 373, 263],
  [168, 6, 197, 195, 5, 4], [98, 2, 327],
  [61, 40, 37, 0, 267, 270, 291, 321, 314, 17, 84, 91, 61],
];

export const SCAN_SIZE = 600; // the width of the photo scan()'s points are given for
const SCAN_DRAWN = 544; // the frame width the line and dot sizes were set for, in px

export function scan(frame, points) {
  if (calm.matches) return Promise.resolve();
  const canvas = document.createElement("canvas");
  canvas.className = "scan";
  frame.append(canvas);
  const { ctx, width, height } = sharp(canvas);
  const k = width / SCAN_SIZE;
  const s = width / SCAN_DRAWN;
  const nose = points[4];
  const dots = points.filter((_, i) => i % 5 === 0).map((p) => [p.x * k, p.y * k, Math.hypot(p.x - nose.x, p.y - nose.y)]);
  const far = Math.max(...dots.map((d) => d[2]));
  ctx.strokeStyle = ctx.fillStyle = brandColors().white;
  ctx.shadowColor = LIME_GLOW;
  ctx.lineCap = ctx.lineJoin = "round";
  ctx.shadowBlur = 8 * s * (devicePixelRatio || 1); // blur ignores the canvas scale
  return play(2.5, (t) => {
    ctx.clearRect(0, 0, width, height);
    const fade = 1 - seg(t, 2.0, 2.5);
    const draw = outCubic(seg(t, 0.8, 1.9));
    ctx.globalAlpha = fade * 0.95;
    ctx.lineWidth = 2.4 * s;
    for (const line of OUTLINES) {
      const n = Math.floor((line.length - 1) * draw);
      if (!n) continue;
      ctx.beginPath();
      line.slice(0, n + 1).forEach((i, j) => ctx[j ? "lineTo" : "moveTo"](points[i].x * k, points[i].y * k));
      ctx.stroke();
    }
    ctx.globalAlpha = fade * (1 - 0.5 * draw);
    for (const [x, y, d] of dots) {
      const r = outCubic(seg(t, 0.2 + d / far * 0.7, 0.45 + d / far * 0.7)) * 2.8 * s;
      if (r) { ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); }
    }
  }).then(() => canvas.remove());
}

/* Step 1 to step 2: your photo flies up into the left circle of the pair at the
   top. The empty frame for their face slides in from the right. */

export function flyInto(photo, from, slot, frame) {
  if (calm.matches) return Promise.resolve();
  const to = slot.getBoundingClientRect();
  const ghost = document.createElement("canvas");
  ghost.className = "ghost";
  ghost.width = ghost.height = photo.width;
  ghost.getContext("2d").drawImage(photo, 0, 0);
  Object.assign(ghost.style, { left: `${from.left}px`, top: `${from.top}px`, width: `${from.width}px`, height: `${from.height}px` });
  document.body.append(ghost);
  frame.animate([{ opacity: 0, transform: "translateX(360px)" }, { opacity: 1, transform: "none" }], { duration: 700, delay: 500, easing: "cubic-bezier(.33, 1, .68, 1)", fill: "backwards" });
  slot.parentElement.animate([{ transform: "scale(1)" }, { transform: "scale(1.12)" }, { transform: "scale(1)" }], { duration: 300, delay: 800 });
  const k = to.width / from.width;
  return ghost.animate([
    { transform: "none", borderRadius: "20px", borderWidth: "3px" },
    { transform: `translate(${to.left - from.left}px, ${to.top - from.top}px) scale(${k})`, borderRadius: `${from.width / 2}px`, borderWidth: `${3 / k}px` },
  ], { duration: 800, easing: "cubic-bezier(.65, 0, .35, 1)", fill: "forwards" }).finished.then(() => ghost.remove());
}

/* The reveal: the faces fly in, touch, bounce off twice, lean in like a hug,
   then rise to the top and step apart. The score follows. */

export const HUG_APART_MS = 2350; // the faces step apart from 2.2 s to 2.6 s: the score comes in between

export function hug(a, b) {
  if (calm.matches) return Promise.resolve();
  const ra = a.getBoundingClientRect();
  const rb = b.getBoundingClientRect();
  const u = ra.width / 84; // the moves were set for 84px faces
  const mid = (ra.left + rb.right) / 2;
  const homeA = ra.left + ra.width / 2 - mid;
  const homeB = rb.left + rb.width / 2 - mid;
  const big = 110 / 84;
  const enter = innerWidth / 2 + ra.width * big;
  const bounces = [[0.55, 0.27, 16], [0.82, 0.2, 6]];
  const hugAt = 1.02;
  [a, b].forEach((el) => { el.style.transformOrigin = "50% 100%"; });
  a.style.zIndex = 1;
  return play(2.6, (t) => {
    const fly = outCubic(seg(t, 0, 0.55));
    const half = ra.width * big / 2;
    let ax = lerp(-enter, -half, fly);
    let bx = lerp(enter, half, fly);
    let sway = 6 * Math.sin(seg(t, 0.1, 0.55) * Math.PI) * (1 - seg(t, 0.45, 0.55));
    for (const [start, length, amp] of bounces) {
      const k = seg(t, start, start + length);
      if (k > 0 && k < 1) { const off = Math.sin(k * Math.PI) * amp * u; ax -= off; bx += off; sway -= off / u * 0.55; }
    }
    const hold = outCubic(seg(t, hugAt, hugAt + 0.35));
    const lap = 26 * u * hold;
    ax += lap / 2; bx -= lap / 2;
    const squeeze = 1 + 0.05 * Math.sin(seg(t, hugAt, hugAt + 0.45) * Math.PI);
    const up = inOut(seg(t, 1.75, 2.25));
    const apart = inOut(seg(t, 2.2, 2.6));
    const drop = 240 * u - Math.sin(seg(t, 0, 0.55) * Math.PI) * 70 * u;
    const lean = 7 * hold * (1 - apart) + sway * (1 - up);
    const size = lerp(big, 1, up) * squeeze;
    const place = (el, x, home, sign) => {
      const end = lerp(home - sign * 21 * u, home, apart); // still overlapping when they arrive, then apart
      el.style.transform = `translate(${lerp(x, end, up) - home}px, ${lerp(drop, 0, up)}px) rotate(${-sign * lean}deg) scale(${size})`;
    };
    place(a, ax, homeA, -1);
    place(b, bx, homeB, 1);
  }).then(() => { [a, b].forEach((el) => { el.style.transform = ""; }); a.style.zIndex = ""; });
}

/* Hearts carry the tier: a gentle float at the lowest, a double burst near 100. */

function heartPath(ctx, x, y, s) {
  ctx.beginPath();
  ctx.moveTo(x, y + s * 0.35);
  ctx.bezierCurveTo(x - s * 1.1, y - s * 0.35, x - s * 0.55, y - s * 1.15, x, y - s * 0.55);
  ctx.bezierCurveTo(x + s * 0.55, y - s * 1.15, x + s * 1.1, y - s * 0.35, x, y + s * 0.35);
  ctx.closePath();
}

export function celebrate(origin, { hearts, mode, power = 1 }) {
  if (calm.matches) return Promise.resolve();
  const canvas = document.createElement("canvas");
  canvas.className = "confetti";
  document.body.append(canvas);
  const { ctx } = sharp(canvas);
  const box = origin.getBoundingClientRect();
  const [cx, cy] = [box.left + box.width / 2, box.top + box.height / 2];
  const rnd = seeded(3 + hearts);
  const { brand, lime, rose, white } = brandColors();
  const colors = [lime, rose, lime, rose, brand, white];
  const float = mode === "float";
  const bits = Array.from({ length: hearts }, (_, i) => ({
    angle: -Math.PI / 2 + (rnd() - 0.5) * (float ? 1.4 : 2.8), speed: (150 + rnd() * 220) * power,
    size: 7 + rnd() * 8, heart: float || rnd() < 0.6, color: colors[Math.floor(rnd() * colors.length)],
    spin: (rnd() - 0.5) * 6, wave: rnd() * 6, late: mode === "double" && i % 2 ? 0.55 : 0, dx: (rnd() - 0.5) * 120,
  }));
  origin.animate(mode === "double"
    ? [{ transform: "scale(1)" }, { transform: "scale(1.22)" }, { transform: "scale(1)", offset: 0.55 }, { transform: "scale(1.1)", offset: 0.8 }, { transform: "scale(1)" }]
    : [{ transform: "scale(1)" }, { transform: `scale(${1 + 0.1 * power})` }, { transform: "scale(1)" }], { duration: mode === "double" ? 900 : 400 });
  ctx.strokeStyle = brand;
  ctx.lineWidth = 1.2;
  return play(2.6, (t) => {
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    for (const bit of bits) {
      const tt = t - 0.1 - bit.late;
      if (tt <= 0) continue;
      const [x, y, alpha] = float
        ? [cx + bit.dx * 0.6 + Math.sin(tt * 3 + bit.wave) * 10, cy - tt * (60 + bit.speed * 0.12), Math.min(1, tt * 3) * clamp(1 - (tt - 1.6) / 0.8)]
        : [cx + Math.cos(bit.angle) * bit.speed * tt, cy + Math.sin(bit.angle) * bit.speed * tt + 280 * tt * tt, clamp(1 - (tt - 1.2) / 0.7)];
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(x, y);
      ctx.rotate(float ? Math.sin(tt * 2 + bit.wave) * 0.3 : bit.spin * tt);
      ctx.fillStyle = bit.color;
      if (bit.heart) {
        heartPath(ctx, 0, 0, bit.size * (float ? 1.1 : 0.9));
        ctx.fill();
        if (bit.color !== brand) ctx.stroke(); // light hearts get a green edge, so they show on the mint background
      } else {
        ctx.beginPath(); ctx.arc(0, 0, bit.size / 3, 0, 7); ctx.fill();
      }
      ctx.restore();
    }
  }).then(() => canvas.remove());
}

// The "Just for fun" sticker slaps on with a little spin.
export function slap(note, delay = 0) {
  if (calm.matches) return;
  note.animate([
    { opacity: 0, transform: "translateY(40px) rotate(-12deg) scale(.85)" },
    { opacity: 1, transform: "rotate(-2deg)" },
  ], { duration: 500, delay, easing: POP, fill: "backwards" });
}

// The verdict pops in once the count is done.
export function pop(el, delay = 0) {
  if (calm.matches) return;
  el.animate([{ opacity: 0, transform: "scale(.6)" }, { opacity: 1, transform: "scale(1)" }], { duration: 350, delay, easing: POP, fill: "backwards" });
}

export const wait = (ms) => new Promise((resolve) => setTimeout(resolve, calm.matches ? 0 : ms));

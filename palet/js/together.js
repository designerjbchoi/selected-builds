// The merged art surprise, the first time a chat room opens.
//   1. "Your palette and {name}'s palette become one"
//   2. A blank sheet of paper shows, and the merged art is painted on it little by little, one part at a time.
//      Each new part spreads in slowly like wet paint over what is already there. Each part says which
//      keyword made it: both palettes (personality), the flow (lifestyle), each brush (values), each person's
//      particles (hobbies), each line (tastes), the paper grain, and at the end the art starts to move.
//   3. When it is finished and moving: "Save to Photos" (or "Download Our Art", a still picture and a 10-second
//      video) and "Start Chatting".
//   4. "Start Chatting" lays the paper color over the art while the chat shows, so it turns into the chat background.
// The parts are drawn with the same art code as everywhere else, so the last picture is exactly the merged art.
import { compose, drawStill, SIZE } from '../art/v9/index.js';
import { paintBrushes, paintAccents, PARTS, grainLayer } from '../art/v9/still.js';
import { makeParticles, drawParticle } from '../art/v9/particles.js';
import { BRUSH_BY_VALUE, PARTICLES_BY_HOBBY, GRAIN_BY_TASTE, MERGE } from '../art/v9/rules.js';
import { traceBoth } from '../art/v9/field.js';
import { mergeSeed } from './util.js';
import { drawMergedLoop, motionToggle, removeSketch, releaseArt } from './art.js';
import { el, button, wait, phone } from './ui.js';
import { keepArtButton, saveLabel } from './keepArt.js';
import { NATURE_WORDS, DAYS_WORDS, VALUE_WORDS, BRUSH_WORDS, HOBBY_WORDS, PARTICLE_WORDS, TASTE_WORDS, capital, mainKeyword } from './artWords.js';

// Short, friendly words for each keyword and what it paints (artWords.js). Each caption is a few words, so it can be
// read in the 2 seconds it shows: a short title and an even shorter line under it.
const GRAIN_WORDS = { mottled: 'a soft, mottled texture', chromatic: 'a colorful texture', film: 'an old-film texture', sand: 'a sandy texture', halftone: 'a dotted texture' };
const keyOf = (table, value) => Object.keys(table).find((key) => table[key] === value);
// the line under each caption starts with a capital letter, like every other line in the app (capital, artWords.js).
// The word lists stay in small letters, so they can still be joined into lines like "Even more specks!"
// "Warm meets calm", or "Calm, times two" when both are the same
const meets = (a, b) => (a === b ? `${a}, times two` : `${a} meets ${b.toLowerCase()}`);

// The steps, one part at a time, taking turns between you and the other person
function makeSteps(pic, me, them, theirName) {
  const who = (person) => (person === me ? 'Your' : `${theirName}’s`);
  // each person's word for a group, from the keyword their part of the art really used
  const pair = (words, category, fallback) => [me, them].map((person) => words[mainKeyword(person, category)] ?? fallback);
  const big = (word) => (word ? capital(word) : word);
  const [myNature, theirNature] = pair(NATURE_WORDS, 'personality', 'you').map(big);
  const [myDays, theirDays] = pair(DAYS_WORDS, 'lifestyle', 'easy').map(big);
  const [myTaste, theirTaste] = pair(TASTE_WORDS, 'tastes', 'own');
  const steps = [
    { title: meets(myNature, theirNature), sub: 'your colors meet' },
    { title: meets(myDays, theirDays), sub: 'the way it all flows' },
  ];
  for (const person of [me, them]) {
    steps.push({ title: `${who(person)} ${VALUE_WORDS[keyOf(BRUSH_BY_VALUE, person.brushes[0].brush)] ?? 'values'}`,
      sub: BRUSH_WORDS[person.brushes[0].brush], brushes: person });
  }
  for (const person of [me, them]) {
    steps.push({ title: `${who(person)} ${HOBBY_WORDS[keyOf(PARTICLES_BY_HOBBY, person.particles)] ?? 'hobbies'}`,
      sub: PARTICLE_WORDS[person.particles], particles: person });
  }
  steps.push({ title: `Your ${myTaste} taste`, sub: 'a line of color', accent: me });
  steps.push({ title: `${theirName}’s ${theirTaste} taste`, sub: myTaste === theirTaste ? 'a matching line' : 'another line of color', accent: them });
  // the paper texture comes from the stronger taste of the two
  const grainTaste = TASTE_WORDS[keyOf(GRAIN_BY_TASTE, pic.grain.type)] ?? myTaste;
  // the words never say that one person "wins": the texture is simply the finish of the shared paper
  steps.push({ title: myTaste === theirTaste ? `${capital(grainTaste)}, together` : `${/^[aeiou]/.test(grainTaste) ? 'An' : 'A'} ${grainTaste} finish`,
    sub: GRAIN_WORDS[pic.grain.type] ?? 'the paper texture', last: true });
  // when the other person has the same keyword as you, their caption says "too", and the line under it says "more"
  for (let i = 3; i <= 7; i += 2) {
    const yours = steps[i - 1].title.replace(/^Your /, '');
    const theirs = steps[i].title.replace(`${theirName}’s `, '');
    if (yours === theirs) steps[i] = { ...steps[i], title: `${steps[i].title}, too`, sub: i === 5 ? `even more ${steps[i].sub.replace(/^(tiny|little|happy|floating) /, '')}!` : steps[i].sub };
  }
  // each step keeps everything the steps before it painted. The palette spots and the flow lines are only guides,
  // so they get a little fainter with every brush and are gone by the time the particles come
  const SPOTS = [1, 0.7, 0.4, 0.18];
  const FLOW = [0, 1, 0.5, 0.2];
  return steps.map((step, i) => ({ ...step, upTo: steps.slice(0, i + 1), spots: SPOTS[i] ?? 0, flow: FLOW[i] ?? 0 }));
}

// the first step: each person's four ink colors (from their personality) as big soft spots of watercolor,
// yours from the left and theirs from the right, melting together in the middle on the shared paper.
// strength makes them fainter in the later steps. It also remembers where each spot is on the screen,
// so the first step can let the color spread out from the middle of each spot
let spotsOnScreen = [];
function paintPalettes(p, pic, me, them, strength = 1) {
  const ctx = p.drawingContext;
  const random = pic.random('palettes');
  const spot = (x, y, r, hex) => {
    const c = p.color(hex);
    const rgb = `${p.red(c)},${p.green(c)},${p.blue(c)}`;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(${rgb},${0.75 * strength})`);
    g.addColorStop(0.55, `rgba(${rgb},${0.35 * strength})`);
    g.addColorStop(1, `rgba(${rgb},0)`);
    const m = ctx.getTransform(); // from the 600 x 600 picture to real pixels on the canvas
    spotsOnScreen.push({ x: m.a * x + m.e, y: m.d * y + m.f, r: m.a * r });
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  };
  [me, them].forEach((person, side) => {
    person.palette.inks.forEach((hex, i) => {
      for (let n = 0; n < 3; n++) {
        // on a phone only the middle of the 600-wide picture shows, so the spots stay near the middle
        const x = side === 0 ? random(SIZE * 0.2, SIZE * 0.52) : random(SIZE * 0.48, SIZE * 0.8);
        spot(x, random(-20, SIZE + 20), random(110, 200) - i * 14, hex);
      }
    });
  });
}

// faint lines that show which way the art flows, drawn along the same flow the brushes follow
function paintFlow(p, pic, strength = 1) {
  const random = pic.random('guide');
  p.push();
  p.noFill();
  p.stroke(70, 70, 80, 70 * strength);
  p.strokeWeight(1.4);
  for (let n = 0; n < 46; n++) {
    const points = traceBoth(pic.field, random(SIZE), random(SIZE), 34, 7);
    p.beginShape();
    for (const pt of points) p.vertex(pt.x, pt.y);
    p.endShape();
  }
  p.pop();
}

// paints one step: the paper, then every part added so far
function paintStep(p, pic, step, me, them) {
  spotsOnScreen = [];
  if (step.last) {
    drawStill(p, pic); // the finished picture, exactly the merged art
    // the texture is faint in the finished art, so while its caption shows, it is laid on three more times. It is colored
    // with the deepest ink of the taste that made it (a color from the art itself, not gray), so it is easy to see.
    // Then it settles back to the real strength (playTogether)
    if (step.showTexture) {
      const layer = grainLayer(p, pic).elt;
      const tinted = Object.assign(document.createElement('canvas'), { width: layer.width, height: layer.height });
      const t = tinted.getContext('2d');
      t.drawImage(layer, 0, 0);
      t.globalCompositeOperation = 'source-atop';
      // the ink mixed a little with the paper, so the texture stays soft and in the art's own colors
      const ink = p.color(pic.grain.ink);
      const mix = (a, b) => Math.round(a * 0.7 + b * 0.3);
      t.fillStyle = `rgb(${mix(p.red(ink), pic.paper[0])}, ${mix(p.green(ink), pic.paper[1])}, ${mix(p.blue(ink), pic.paper[2])})`;
      t.fillRect(0, 0, tinted.width, tinted.height);
      for (let n = 0; n < 3; n += 1) p.drawingContext.drawImage(tinted, 0, 0, SIZE, SIZE); // three times: easy to see, not too strong
    }
    return;
  }
  p.background(...pic.paper);
  const brushPeople = step.upTo.filter((s) => s.brushes).map((s) => s.brushes);
  if (brushPeople.length) paintBrushes({ ...pic, people: brushPeople }, () => p, p, PARTS);
  // the fading palette spots and flow lines go on top of the brushes, so the brushes cannot hide them all at once
  if (step.spots) paintPalettes(p, pic, me, them, step.spots);
  if (step.flow) paintFlow(p, pic, step.flow);
  for (const s of step.upTo.filter((x) => x.particles)) {
    for (const q of makeParticles(pic.brushContext(s.particles, 'particles'), MERGE.particles)) drawParticle(p, q);
  }
  const accentPeople = step.upTo.filter((s) => s.accent).map((s) => s.accent);
  if (accentPeople.length) paintAccents({ ...pic, people: accentPeople }, p);
}

// Shows a new picture over the old one little by little, like wet paint spreading on paper: soft round patches
// open up one after another until the whole new picture is there. "spots" (optional) are the places the patches
// start from. Without them the patches sit all over the screen and open in a slow sweep.
function spreadIn(show, target, spots, duration) {
  const ctx = show.getContext('2d');
  if (duration <= 0) { ctx.drawImage(target, 0, 0); return Promise.resolve(); }
  const { width: w, height: h } = show;
  const makeCanvas = () => Object.assign(document.createElement('canvas'), { width: w, height: h });
  const before = makeCanvas(), mask = makeCanvas(), next = makeCanvas();
  before.getContext('2d').drawImage(show, 0, 0);
  const m = mask.getContext('2d'), n = next.getContext('2d');
  // where each patch is, when it starts to open (0 to 1 of the time) and how big it gets
  let patches;
  if (spots?.length) {
    patches = spots.map((s, i) => ({ x: s.x, y: s.y, r: s.r * 1.3, start: (i / spots.length) * 0.45 }));
  } else {
    const cols = 5, rows = 9, cw = w / cols, ch = h / rows;
    const angle = Math.random() * Math.PI * 2, dx = Math.cos(angle), dy = Math.sin(angle);
    const reach = Math.abs(dx) * w + Math.abs(dy) * h;
    patches = [];
    for (let c = 0; c < cols; c++) {
      for (let r = 0; r < rows; r++) {
        const x = (c + 0.2 + Math.random() * 0.6) * cw, y = (r + 0.2 + Math.random() * 0.6) * ch;
        // the patches open roughly in one direction, a little out of order, like a brush moving over the paper
        const along = ((x - w / 2) * dx + (y - h / 2) * dy) / reach + 0.5;
        patches.push({ x, y, r: Math.hypot(cw, ch) * 1.15, start: 0.4 * along + 0.18 * Math.random() });
      }
    }
  }
  const ease = (t) => t * t * (3 - 2 * t);
  return new Promise((resolve) => {
    const began = performance.now();
    const frame = (now) => {
      const t = Math.min(1, (now - began) / duration);
      m.clearRect(0, 0, w, h);
      for (const patch of patches) {
        const k = ease(Math.min(1, Math.max(0, (t - patch.start) / 0.42)));
        if (k <= 0) continue;
        const radius = patch.r * k;
        const g = m.createRadialGradient(patch.x, patch.y, 0, patch.x, patch.y, radius);
        g.addColorStop(0, 'rgba(0,0,0,1)');
        g.addColorStop(0.6, `rgba(0,0,0,${0.85 * k + 0.15})`);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        m.fillStyle = g;
        m.beginPath();
        m.arc(patch.x, patch.y, radius, 0, Math.PI * 2);
        m.fill();
      }
      // near the end the last gaps fill in, so nothing of the old picture is left
      m.fillStyle = `rgba(0,0,0,${ease(Math.max(0, (t - 0.75) / 0.25))})`;
      m.fillRect(0, 0, w, h);
      n.globalCompositeOperation = 'copy';
      n.drawImage(target, 0, 0);
      n.globalCompositeOperation = 'destination-in';
      n.drawImage(mask, 0, 0);
      ctx.drawImage(before, 0, 0);
      ctx.drawImage(next, 0, 0);
      if (t < 1) requestAnimationFrame(frame);
      else { ctx.drawImage(target, 0, 0); resolve(); }
    };
    requestAnimationFrame(frame);
  });
}

// plays the whole surprise on top of the chat screen. When the user taps "Start Chatting" it gives back finish(),
// which turns the art into the chat background. Call it once the chat is ready under the art.
export async function playTogether({ myAnalysis, mySeed, theirAnalysis, theirSeed, theirName, makeFiles, isCurrent }) {
  const pic = compose([myAnalysis.categories, theirAnalysis.categories], mergeSeed(mySeed, theirSeed));
  const mine = JSON.stringify(myAnalysis.categories);
  const me = pic.people.find((person) => JSON.stringify(person.categories) === mine) ?? pic.people[0];
  const them = pic.people.find((person) => person !== me);
  const steps = makeSteps(pic, me, them, theirName);
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const intro = el('p', { class: 'together-intro' }, `Your palette and ${theirName}’s palette become one`);
  const artBox = el('div', { class: 'together-art' });
  const title = el('p', { class: 'together-title' });
  const sub = el('p', { class: 'together-sub' });
  const caption = el('div', { class: 'together-caption', role: 'status', 'aria-live': 'polite' }, title, sub);
  const veil = el('div', { class: 'together-veil' });
  const actions = el('div', { class: 'together-actions' });
  let skipped = false;
  const skip = el('button', { type: 'button', class: 'together-skip', onclick: () => { skipped = true; } }, 'Skip');
  const node = el('div', { class: 'together', role: 'dialog', 'aria-label': `Your art and ${theirName}’s, together` },
    artBox, veil, intro, caption, actions, skip);
  veil.style.background = `rgba(${MERGE.veilColor.join(',')}, ${MERGE.veil / 255})`; // the same white layer as the chat background
  phone().append(node);

  // a still p5 sketch that paints whichever step it is told to
  const W = phone().offsetWidth, H = phone().offsetHeight;
  const scale = Math.max(W, H) / SIZE;
  let current = steps[0];
  const sketch = new window.p5((p) => {
    p.setup = () => {
      p.pixelDensity(Math.min(window.devicePixelRatio || 1, 2));
      p.createCanvas(W, H).elt.classList.add('together-work'); // drawn here first, then spread onto the shown canvas
      p.noLoop();
    };
    p.draw = () => {
      p.push();
      p.translate((W - SIZE * scale) / 2, (H - SIZE * scale) / 2);
      p.scale(scale);
      paintStep(p, pic, current, me, them);
      p.pop();
    };
  }, artBox);
  await wait(60);
  const canvas = artBox.querySelector('canvas');
  // the canvas people see. It starts as a blank sheet of the shared paper color
  const shown = el('canvas', { class: 'together-show' });
  shown.width = canvas.width;
  shown.height = canvas.height;
  const paper = shown.getContext('2d');
  paper.fillStyle = `rgb(${pic.paper.join(',')})`;
  paper.fillRect(0, 0, shown.width, shown.height);
  artBox.append(shown);
  const show = (n) => n.classList.add('on');
  const hide = (n) => n.classList.remove('on');

  // 1. the opening line, then the blank paper
  show(intro);
  const introStart = performance.now();
  // the finished moving art is made now, hidden and still, while only the opening line is on the screen.
  // Making it takes a moment, and on a phone, making it at the end held up "Now it's alive!" for a while.
  // Here the wait is hidden behind the line (which shows for the same time as before)
  await wait(calm ? 0 : 650); // the line has faded in
  const moving = el('div', { class: 'together-moving' });
  node.insertBefore(moving, veil);
  const loop = drawMergedLoop(moving, myAnalysis, mySeed, theirAnalysis, theirSeed, { held: true });
  // takes the surprise away: both sketches and the whole layer
  const stop = () => { removeSketch(loop); sketch.remove(); node.remove(); };
  await wait(Math.max(0, (calm ? 1600 : 1300) - (performance.now() - introStart)));
  hide(intro);
  await wait(350);
  if (!isCurrent()) { stop(); return; }
  show(shown);
  await wait(calm ? 0 : 450);

  // 2. the steps. Each part spreads in slowly over what is already painted, so the art grows on the paper
  const order = calm || skipped ? [steps[steps.length - 1]] : steps;
  for (const step of order) {
    if (skipped) break;
    current = step;
    sketch.redraw();
    title.textContent = step.title;
    sub.textContent = capital(step.sub);
    show(caption);
    const spots = step === steps[0] ? spotsOnScreen : null;
    if (step.last && !calm) {
      // the texture step: the texture spreads in strongly first, so the change can be seen, then softens
      current = { ...step, showTexture: true };
      sketch.redraw();
      await spreadIn(shown, canvas, null, 1300);
      await wait(600);
      current = step;
      sketch.redraw();
      await spreadIn(shown, canvas, null, 700);
      await wait(250);
      if (!isCurrent()) { stop(); return; }
      continue;
    }
    // quick enough to keep the surprise moving, slow enough to see each part spread in
    await spreadIn(shown, canvas, spots, calm ? 0 : step === steps[0] ? 1700 : 1300);
    await wait(calm ? 0 : 450);
    if (!isCurrent()) { stop(); return; }
  }
  if (skipped || current !== steps[steps.length - 1]) {
    current = steps[steps.length - 1];
    sketch.redraw();
    await spreadIn(shown, canvas, null, calm ? 0 : 900);
  }
  skip.remove();

  // 3. the finished art (made during the opening line) shows and starts to move, with the stop button
  moving.append(motionToggle());
  releaseArt(loop);
  requestAnimationFrame(() => moving.classList.add('on'));
  // the picture and the video for saving are made only when the save button is tapped (keepArt.js), so the
  // moving art keeps moving smoothly until then
  title.textContent = 'Now it’s alive!';
  sub.textContent = 'One of a kind, like you two';
  show(caption);
  await wait(calm ? 1200 : 1700);
  if (!isCurrent()) { stop(); return; }
  hide(caption);
  await wait(400);

  // 4. keep the art, or start chatting
  const saveButton = keepArtButton(saveLabel('Download Our Art'), makeFiles);
  await new Promise((resolve) => {
    actions.append(saveButton, button('Start Chatting', resolve));
    show(actions);
  });

  // 5. the chat is built under the art first (chat.js), then finish() is called. The paper color comes over the art
  // and, at the same time, the art fades away to show the chat that is already there. Its background is the same
  // art under the same paper color, so the art just seems to turn into the chat background while the chat appears
  hide(actions);
  moving.querySelector('.motion-toggle')?.remove();
  return async function finish() {
    show(veil);
    node.classList.add('leaving');
    await wait(calm ? 300 : 1400);
    stop();
  };
}

// Draws the artworks with the finished art code in art/v9.
// An artwork is either a still picture or keeps moving (loop), such as on Today's Palet and in the large art view.
// A small button stops and starts moving art.
import { createArtwork, createMergedArtwork } from '../art/v9/index.js';
import { LOOP, FPS } from '../art/v9/rules.js';
import { hashString, mergeSeed, prefersLessMotion } from './util.js';
import { layoutSize } from './ui.js';

// sketches still running on this screen, so they can be removed when the screen changes
let live = [];
// the sketches that keep moving, so the stop button can stop and start all of them
const looping = new Set();
// people who ask their phone for less motion start with the art stopped
let motionPaused = prefersLessMotion();

// runs every time the screen changes (also for the next person on Today's Palet).
// A new screen's art always starts moving again, even if the last one was stopped.
export function clearArt() {
  live.forEach((sketch) => sketch.remove());
  live = [];
  looping.clear();
  motionPaused = prefersLessMotion();
}

// true while the user has stopped the moving art with the stop button
export const isMotionPaused = () => motionPaused;

// stops or starts every moving artwork, and updates every stop button on the screen
function setMotionPaused(paused) {
  motionPaused = paused;
  looping.forEach((sketch) => (paused ? sketch.noLoop() : sketch.loop()));
  document.querySelectorAll('.motion-toggle').forEach(drawToggle);
}

const PAUSE_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1" fill="#13110b"/><rect x="14" y="5" width="4" height="14" rx="1" fill="#13110b"/></svg>';
const PLAY_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10-6.5a1 1 0 0 0 0-1.72l-10-6.5A1 1 0 0 0 8 5.5z" fill="#13110b"/></svg>';

function drawToggle(button) {
  button.innerHTML = motionPaused ? PLAY_ICON : PAUSE_ICON;
  button.setAttribute('aria-label', motionPaused ? 'Play the art’s motion' : 'Pause the art’s motion');
}

// a small round button that stops and starts the moving art. It shows ❚❚ while moving and ▶ while stopped.
export function motionToggle() {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'motion-toggle';
  button.addEventListener('click', (event) => {
    event.stopPropagation(); // so tapping it never counts as a tap on the card
    setMotionPaused(!motionPaused);
  });
  drawToggle(button);
  return button;
}

function track(sketch) {
  live.push(sketch);
  return sketch;
}

// an art made ahead for the next screen: it is set aside, so the screen change does not remove it (clearArt)
function setAside(sketch) {
  live = live.filter((s) => s !== sketch);
  return sketch;
}

// the next screen takes the art made ahead: from now on it belongs to this screen and goes when the screen goes
function bringBack(sketch) {
  if (!live.includes(sketch)) live.push(sketch);
  return sketch;
}

export const personaSeed = (id) => hashString(id);

// one person's artwork in a box. move = play the motion once, then rest on the still picture.
// loop = keep moving (it can be stopped with motionToggle)
// held = make a moving art now but keep it still (and away from the stop button) until releaseArt(sketch).
// density = how sharp the canvas is (leave it out to follow the screen).
// from = the picture of the motion to start at (pauseArtIn gives it), so a bigger view goes on where a smaller one was
export function drawArt(box, analysis, seed, { move = true, loop = false, held = false, density, from } = {}) {
  const { width, height } = layoutSize(box);
  // what is in the box now (usually the still picture) stays on top until the new art has drawn its first
  // picture. Taking it away first left the box empty for a moment, and on an iPhone that showed as a black flash
  const old = [...box.children].filter((node) => !node.classList.contains('motion-toggle')); // the stop button stays
  if (old.length && getComputedStyle(box).position === 'static') box.style.position = 'relative';
  // a still picture already has its place (fitStill). Anything else is laid over the whole box
  old.forEach((node) => { if (node.style.position !== 'absolute') { node.style.position = 'absolute'; node.style.inset = '0'; } });
  let first = true;
  const onFrame = () => {
    if (!first) return;
    first = false;
    requestAnimationFrame(() => old.forEach((node) => node.remove()));
  };
  const keepsMoving = move && loop;
  const sketch = track(createArtwork(box, analysis, seed, {
    width: Math.round(width), height: Math.round(height), animate: move, playOnce: !keepsMoving,
    paused: keepsMoving && (motionPaused || held), from, density, onFrame,
  }));
  if (keepsMoving && !held) looping.add(sketch);
  return sketch;
}

// ---------- ready-made still pictures ----------
// Drawing an artwork takes a moment, and on a phone it made every screen slow to show its art. So the still
// picture of each person's art is drawn once (while the wait screens play) and kept here. A screen then shows
// a copy at once. The picture is a 600 x 600 square, a little sharper than the art itself (density 1.5).
// It is shown like "cover", the same way the moving art fills its box, so the moving art can take over without a jump.
const stills = new Map(); // seed (persona id or the user's seed) -> canvas
const STILL_SIDE = 600;
const STILL_DENSITY = 1.5;

// places a picture of the art (width x height, the square still picture if left out) the way the moving art
// fills a box: its longer side as long as the box's longer side, in the middle. This is done by measuring the box,
// not with object-fit, because on an iPhone the still picture sat a little differently and the art jumped when the
// moving art took over. It runs again whenever the box changes size, and before the screen is drawn, so the first
// picture is right
function fitStill(box, copy, width = STILL_SIDE, height = width) {
  const fit = () => {
    if (!copy.isConnected) { if (seen) observer.disconnect(); return; }
    seen = true;
    const w = box.clientWidth, h = box.clientHeight;
    if (!w || !h) return;
    if (getComputedStyle(box).position === 'static') box.style.position = 'relative';
    box.style.overflow = 'hidden'; // the parts of the picture outside the box are cut off
    const k = Math.max(w, h) / Math.max(width, height);
    Object.assign(copy.style, { position: 'absolute', width: `${width * k}px`, height: `${height * k}px`,
      left: `${(w - width * k) / 2}px`, top: `${(h - height * k) / 2}px`, maxWidth: 'none' });
  };
  let seen = false;
  const observer = new ResizeObserver(fit);
  observer.observe(box);
}

// a new canvas with the same picture as this one
function copyCanvas(source) {
  const copy = document.createElement('canvas');
  copy.width = source.width;
  copy.height = source.height;
  copy.getContext('2d').drawImage(source, 0, 0);
  return copy;
}

function makeStill(analysis, seed) {
  const key = String(seed);
  if (stills.has(key)) return stills.get(key);
  const holder = document.createElement('div');
  holder.style.cssText = `position:fixed;left:-20000px;top:0;width:${STILL_SIDE}px;height:${STILL_SIDE}px`;
  document.body.append(holder);
  const sketch = createArtwork(holder, analysis, seed, { width: STILL_SIDE, height: STILL_SIDE, animate: false, density: STILL_DENSITY });
  const drawn = holder.querySelector('canvas');
  if (!drawn) { sketch.remove(); holder.remove(); return null; } // not drawn yet: the screen draws it the usual way
  const copy = copyCanvas(drawn);
  sketch.remove();
  holder.remove();
  stills.set(key, copy);
  return copy;
}

// draws the still pictures of these people ahead of time, one at a time with a short break in between,
// so the wait screen keeps moving. people: [{ analysis, id }] (or { analysis, seed } for the user)
export function preloadStills(people) {
  const queue = people.filter((x) => x && x.analysis && !stills.has(String(x.seed ?? x.id)));
  return new Promise((done) => {
    const next = () => {
      const one = queue.shift();
      if (!one) { done(); return; }
      try { makeStill(one.analysis, one.seed ?? one.id); } catch { /* it is drawn later, when it is shown */ }
      setTimeout(next, 30);
    };
    setTimeout(next, 0);
  });
}

// puts the still picture into the box at once (drawing it now if it is not ready yet)
export function showStill(box, analysis, seed) {
  const source = makeStill(analysis, seed);
  if (!source) {
    // right after the page opens, the art library is not ready to draw at once: draw it the usual way, a moment later
    requestAnimationFrame(() => setTimeout(() => { if (box.isConnected && !box.firstChild) drawArt(box, analysis, seed, { move: false }); }, 0));
    return null;
  }
  const copy = copyCanvas(source);
  copy.className = 'still-art';
  copy.setAttribute('aria-hidden', 'true');
  box.replaceChildren(copy);
  fitStill(box, copy);
  return copy;
}

// ---------- moving art made ahead of time ----------
// Making a moving art takes a moment, and on a phone the art on Today's Palet showed still for a while and then
// started. So the first person's moving art is made during the wait screen before it, held still, and kept here
const readyMoving = new Map(); // seed -> { sketch, holder }

// makes a moving art now (held still) in a hidden box of this size, to be put into a box later (takeMovingArt).
// name: which one it is, when the same art is made for more than one place (it is the seed if left out)
export function prepareMovingArt(analysis, seed, width, height, name = seed) {
  const key = String(name);
  if (readyMoving.has(key)) return;
  const holder = document.createElement('div');
  holder.style.cssText = `position:fixed;left:-20000px;top:0;width:${width}px;height:${height}px`;
  document.body.append(holder);
  readyMoving.set(key, { sketch: setAside(drawArt(holder, analysis, seed, { move: true, loop: true, held: true })), holder });
}

// the size a moving art made ahead of time was made at (or null if there is none)
export function madeAheadSize(name) {
  const ready = readyMoving.get(String(name));
  if (!ready) return null;
  return { width: parseFloat(ready.holder.style.width), height: parseFloat(ready.holder.style.height) };
}

// throws away a moving art made ahead of time (for example when it was made at the wrong size)
export function dropMovingArt(name) {
  const ready = readyMoving.get(String(name));
  if (!ready) return;
  ready.sketch.remove();
  ready.holder.remove();
  readyMoving.delete(String(name));
}

// puts the moving art made ahead of time into the box, and starts it. Gives back the sketch, or null if there is none.
// Its first picture is the same as the still picture, so the still picture is taken away on the next frame
export function takeMovingArt(box, name) {
  const key = String(name);
  const ready = readyMoving.get(key);
  if (!ready) return null;
  readyMoving.delete(key);
  const old = [...box.children].filter((node) => !node.classList.contains('motion-toggle'));
  box.append(...ready.holder.children); // the art's canvas (and its hidden layers)
  ready.holder.remove();
  bringBack(ready.sketch);
  releaseArt(ready.sketch);
  requestAnimationFrame(() => old.forEach((node) => node.remove()));
  return ready.sketch;
}

// ---------- an art kept for the whole day ----------
// The user's own art in the large view (Your art) is the same all day. Making its moving art each time the view
// opened made it stand still for a moment on a phone and then start. So it is made once, kept in a hidden box
// (away from the screen changes), lent to the view while it is open, and put back when it closes
// The same is done for the other person's art, made while their profile is on the screen. Each one takes some
// of the phone's memory, so only the last few are kept
const keptArt = new Map(); // which art -> { sketch, holder, lent }, the oldest first
const KEEP_AT_MOST = 3;
// the largest art view in a sheet (330 x 412). In a smaller sheet the canvas is shown smaller (styles.css)
const VIEW_W = 330, VIEW_H = 412;

// makes the kept moving art now, held still, if it is not made yet
export function keepArtReady(analysis, seed, width = VIEW_W, height = VIEW_H) {
  const key = artKey(analysis, seed);
  const old = keptArt.get(key);
  // still good if its canvas is in its hidden box or lent out right now
  if (old && (old.lent || old.holder.querySelector('canvas'))) { keptArt.delete(key); keptArt.set(key, old); return; }
  if (old) { old.sketch.remove(); old.holder.remove(); keptArt.delete(key); }
  for (const [k, art] of keptArt) {
    if (keptArt.size < KEEP_AT_MOST) break;
    if (!art.lent) { art.sketch.remove(); art.holder.remove(); keptArt.delete(k); }
  }
  const holder = document.createElement('div');
  holder.style.cssText = `position:fixed;left:-20000px;top:0;width:${width}px;height:${height}px`;
  document.body.append(holder);
  keptArt.set(key, { sketch: setAside(drawArt(holder, analysis, seed, { move: true, loop: true, held: true })), holder });
}

// lends the kept moving art to the box and starts it (making it first if needed).
// Gives back a function that puts it back in its hidden box, still, for the next time
export function lendKeptArt(box, analysis, seed) {
  keepArtReady(analysis, seed);
  const kept = keptArt.get(artKey(analysis, seed));
  const old = [...box.children].filter((node) => !node.classList.contains('motion-toggle'));
  const canvases = [...kept.holder.children];
  box.append(...canvases);
  kept.lent = true;
  releaseArt(kept.sketch);
  requestAnimationFrame(() => old.forEach((node) => node.remove())); // its first picture is the same as the still picture
  return () => {
    kept.sketch.noLoop();
    looping.delete(kept.sketch);
    kept.holder.append(...canvases);
    kept.lent = false;
  };
}

// makes the kept art a moment after the screen is shown and still (used where a small art can be tapped to see
// it larger). Not on screens where art is moving: making it there would stop that art for a moment
export function keepArtSoon(node, analysis, seed) {
  setTimeout(() => { if (node.isConnected) keepArtReady(analysis, seed); }, 500);
}

// starts a held art: it joins the stop button and moves, unless the user has stopped the motion
export function releaseArt(sketch) {
  looping.add(sketch);
  if (!motionPaused) sketch.loop();
}

// stops the moving art in this box while a bigger view of it is open (so the phone draws only one art at a time).
// Gives back what the view needs to go on from the same picture: showIn(box) puts a copy of the picture there,
// frame is its place in the motion, and resume() starts the art again. null if the box has no moving art
export function pauseArtIn(box) {
  const sketch = [...looping].find((s) => box.contains(s.canvas));
  if (!sketch) return null;
  looping.delete(sketch);
  sketch.noLoop();
  return {
    get frame() { return sketch.artFrame; }, // read when it is needed: the art can still draw one picture after it stops
    showIn(view) {
      const copy = copyCanvas(sketch.canvas);
      view.replaceChildren(copy);
      fitStill(view, copy, sketch.width, sketch.height);
    },
    resume() { if (sketch.canvas.isConnected) releaseArt(sketch); }, // not if the screen has changed since
  };
}

// the merged artwork of two people. mode: 'reveal' for the surprise, 'background' for the chat.
// seconds = how long it moves before it stops (0 = one 5-second loop)
export function drawMerged(box, analysisA, seedA, analysisB, seedB, mode, { move = true, seconds = 0 } = {}) {
  return mergedInBox(box, analysisA, seedA, analysisB, seedB, { animate: move, playOnce: true, seconds, mode });
}

// the merged artwork that keeps moving (used at the end of the surprise, before the chat opens).
// It has the same stop button as the other looping art.
// held = make it now but keep it still (and away from the stop button) until releaseArt(sketch)
export function drawMergedLoop(box, analysisA, seedA, analysisB, seedB, { held = false } = {}) {
  const sketch = mergedInBox(box, analysisA, seedA, analysisB, seedB, { animate: true, playOnce: false, paused: motionPaused || held });
  if (!held) looping.add(sketch);
  return sketch;
}

// the merged artwork, as big as its box
function mergedInBox(box, analysisA, seedA, analysisB, seedB, options) {
  const { width, height } = layoutSize(box);
  box.replaceChildren();
  return track(createMergedArtwork(box, analysisA, analysisB, mergeSeed(seedA, seedB),
    { width: Math.round(width), height: Math.round(height), ...options }));
}

// a name made safe for a file name: letters, numbers and dashes only (spaces become dashes)
const fileWord = (text) => String(text).trim().replace(/\s+/g, '-').replace(/[^\p{L}\p{N}-]/gu, '') || 'Them';

// makes a still picture of one person's art as a JPEG file (1080 x 1350 in shape, a phone photo shape,
// drawn at double sharpness), so the user can keep it. The art is drawn in a hidden box, then the box is removed.
// The download names: Palet_My-Art_2026-11-17.jpg, Palet_My-Art_Video_2026-11-17.mp4,
// Palet_Art-with-Zoe_2026-11-17.jpg, Palet_Art-with-Zoe_Video_2026-11-17.mp4
function artImageFile(analysis, seed, { width = 1080, height = 1350 } = {}) {
  return pictureFile((box) => createArtwork(box, analysis, seed, { width, height, animate: false }), 'Palet_My-Art', width, height);
}

// the same, for the merged art of two people (the one in the chat room, without the paper veil)
// partner: the other person's name, so the file says who the art is with (Palet_Art-with-Zoe_2026-11-17.jpg)
function mergedImageFile(analysisA, seedA, analysisB, seedB, { width = 1080, height = 1350, partner = 'Them' } = {}) {
  return pictureFile((box) => createMergedArtwork(box, analysisA, analysisB, mergeSeed(seedA, seedB), { width, height, animate: false }),
    `Palet_Art-with-${fileWord(partner)}`, width, height);
}

function pictureFile(makeSketch, name, width, height) {
  return new Promise((resolve, reject) => {
    const box = document.createElement('div');
    box.style.cssText = `position:fixed;left:-20000px;top:0;width:${width}px;height:${height}px;`;
    document.body.append(box);
    const sketch = makeSketch(box);
    const day = new Date().toISOString().slice(0, 10);
    let framesWithCanvas = 0;
    const check = (tries) => {
      const canvas = box.querySelector('canvas');
      if (canvas) framesWithCanvas += 1;
      // wait a little after the canvas appears, so the still picture is surely drawn
      if (framesWithCanvas < 3) {
        if (tries > 300) { sketch.remove(); box.remove(); reject(new Error('art did not draw')); return; }
        setTimeout(() => check(tries + 1), 30);
        return;
      }
      canvas.toBlob((blob) => {
        sketch.remove();
        box.remove();
        if (blob) resolve(new File([blob], `${name}_${day}.jpg`, { type: 'image/jpeg' }));
        else reject(new Error('no picture'));
      }, 'image/jpeg', 0.92);
    };
    setTimeout(() => check(0), 30);
  });
}

// Making the files takes a while (the video takes 10 seconds), and on a phone it slows down the screen.
// The art is the same all day, so the files are made only once and kept here. Opening the same art again
// gives the same files at once
const madeFiles = new Map(); // which art -> the promise of its files
function onceFor(key, make) {
  if (!madeFiles.has(key)) madeFiles.set(key, make());
  return madeFiles.get(key);
}
const artKey = (analysis, seed) => `${seed}:${JSON.stringify(analysis.categories)}`;

// the still picture and the 10-second video of one person's art, ready to keep. A file that fails is null
export function myArtFiles(analysis, seed) {
  return onceFor(artKey(analysis, seed),
    () => Promise.all([artImageFile(analysis, seed).catch(() => null), artVideoFile(analysis, seed).catch(() => null)]));
}

// the same, for the merged art of two people. partner: the other person's name, for the file names
export function ourArtFiles(analysisA, seedA, analysisB, seedB, partner) {
  return onceFor(`${artKey(analysisA, seedA)}+${artKey(analysisB, seedB)}`, () => Promise.all([
    mergedImageFile(analysisA, seedA, analysisB, seedB, { partner }).catch(() => null),
    mergedVideoFile(analysisA, seedA, analysisB, seedB, { partner }).catch(() => null),
  ]));
}

// the moving art as a video file. It is the 5-second loop played VIDEO_LOOPS times (10 seconds), starting and
// ending on the same picture, so it also loops smoothly when a phone plays it again and again.
const VIDEO_LOOPS = 2;

// one person's moving art as a video, the same size as the still picture
function artVideoFile(analysis, seed, { width = 1080, height = 1350 } = {}) {
  return videoFile((box, onFrame, timeline) => createArtwork(box, analysis, seed,
    { width, height, animate: true, paused: true, density: 1, onFrame, timeline }), 'Palet_My-Art_Video');
}

// the same, for the merged art of two people (without the paper veil)
function mergedVideoFile(analysisA, seedA, analysisB, seedB, { width = 1080, height = 1350, partner = 'Them' } = {}) {
  return videoFile((box, onFrame, timeline) => createMergedArtwork(box, analysisA, analysisB, mergeSeed(seedA, seedB),
    { width, height, animate: true, paused: true, density: 1, onFrame, timeline }), `Palet_Art-with-${fileWord(partner)}_Video`);
}

// records the art while it moves in a hidden box. MP4 when the browser can make it (Safari, new Chrome),
// otherwise WebM. The picture shown always follows the clock, so the video is exactly 10 seconds and moves
// at the right speed even on a slow phone (a slow phone just skips a few pictures).
// Making it takes as long as the video (10 seconds), so start it early.
// iPhone Safari made blocky videos at 4 Mbps (a laptop did not), because the fine paper grain and the many thin
// strokes need many bits. 16 Mbps keeps them clean. A 10-second video is then about 20 MB
const VIDEO_BITS_PER_SECOND = 16_000_000;

function videoFile(makeSketch, name) {
  // the High profile (avc1.640028) first: it keeps more detail than the Baseline one (avc1.42E028) at the same size
  const kinds = ['video/mp4;codecs=avc1.640028', 'video/mp4;codecs=avc1.42E028', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'];
  const kind = window.MediaRecorder && kinds.find((k) => MediaRecorder.isTypeSupported(k));
  if (!kind || !HTMLCanvasElement.prototype.captureStream) return Promise.reject(new Error('this browser cannot make videos'));
  return new Promise((resolve, reject) => {
    const box = document.createElement('div');
    box.style.cssText = 'position:fixed;left:-20000px;top:0;';
    document.body.append(box);
    const day = new Date().toISOString().slice(0, 10);
    const chunks = [];
    const lastFrame = LOOP * VIDEO_LOOPS;
    let frame = 0, videoTrack = null;
    const done = () => { sketch.remove(); box.remove(); };
    // the art is drawn only when asked (it starts paused), always the picture for "frame"
    const sketch = makeSketch(box, () => videoTrack?.requestFrame?.(), () => frame);
    const start = (tries) => {
      const canvas = box.querySelector('canvas');
      if (!canvas) {
        if (tries > 300) { done(); reject(new Error('art did not draw')); return; }
        setTimeout(() => start(tries + 1), 30);
        return;
      }
      let stream = canvas.captureStream(0);
      videoTrack = stream.getVideoTracks()[0];
      if (!videoTrack.requestFrame) { stream = canvas.captureStream(FPS); videoTrack = stream.getVideoTracks()[0]; }
      const recorder = new MediaRecorder(stream, { mimeType: kind, videoBitsPerSecond: VIDEO_BITS_PER_SECOND });
      recorder.ondataavailable = (event) => { if (event.data.size) chunks.push(event.data); };
      recorder.onerror = () => { done(); reject(new Error('video failed')); };
      recorder.onstop = () => {
        done();
        const type = kind.split(';')[0];
        if (!chunks.length) { reject(new Error('empty video')); return; }
        resolve(new File(chunks, `${name}_${day}.${type === 'video/mp4' ? 'mp4' : 'webm'}`, { type }));
      };
      recorder.start();
      videoTrack.requestFrame?.(); // the first picture is already drawn
      const began = performance.now();
      const tick = () => {
        const now = Math.floor(((performance.now() - began) * FPS) / 1000);
        if (now >= lastFrame) { recorder.stop(); return; } // 10 seconds, back at the first picture
        if (now !== frame) {
          frame = now;
          sketch.redraw();
        }
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    };
    setTimeout(() => start(0), 30);
  });
}

export function removeSketch(sketch) {
  if (!sketch) return;
  sketch.remove();
  live = live.filter((s) => s !== sketch);
  looping.delete(sketch);
}

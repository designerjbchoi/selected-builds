// The two functions the app uses. Call .remove() on the result when the screen closes.
//
//   createArtwork(container, analysis, seed, { width, height, animate, playOnce })
//   createMergedArtwork(container, analysisA, analysisB, seed, { width, height, animate, playOnce, mode })
//
// The art is always drawn at 600 x 600 and then made bigger or smaller to fill the canvas.
// playOnce plays the motion one time (5 seconds) and then stops on the still picture.
// seconds (with playOnce) plays for that long instead of one loop, then stops right where it is, so it never jumps.
// paused (only when it keeps moving) starts on the still picture. Call .loop() on the result to start it.
// from (only when it keeps moving) starts the motion at this picture, so a bigger view can go on where a smaller
// one was. The picture shown now is in .artFrame.
// density sets how sharp the canvas is (leave it out to follow the screen). onFrame(frame) runs after each
// picture is drawn, so a video recorder knows when a new picture is ready. timeline() (optional) says which
// picture of the motion to draw, so a video recorder can keep to the clock even on a slow phone.
// The same 5-second rule is used for everyone, whatever the phone's motion setting is.
// The loop ends where it starts, so the stop is smooth.
import { SIZE, LOOP, FPS, MERGE } from './rules.js';
import { compose } from './picture.js';
import { drawStill } from './still.js';
import { buildScene } from './scene.js';
import { renderFrame } from './motion.js';

const MAX_PIXEL_DENSITY = 2;

// a moving art that keeps going starts slowly and reaches its normal speed after 0.6 seconds (14 pictures).
// Most of the motion is a wave that is at its fastest at the first picture. Going straight from the still
// picture to full speed looked like a jerk, as if the art was lagging. While it speeds up it shows pictures in
// between the normal ones. After that it is exactly the usual loop, only 7 pictures behind.
// (Speeding up over 1.5 seconds looked on a phone as if the art stopped and then rushed)
const EASE_IN_FRAMES = 14;
const easeIn = (n) => (n < EASE_IN_FRAMES ? (n * n) / (2 * EASE_IN_FRAMES) : n - EASE_IN_FRAMES / 2);

export function createArtwork(container, analysis, seed, options) {
  return run(container, compose([analysis.categories], seed), options);
}

// mode 'background' puts a soft white veil on top so the chat text is easy to read
export function createMergedArtwork(container, analysisA, analysisB, seed, options) {
  return run(container, compose([analysisA.categories, analysisB.categories], seed), options);
}

function run(container, pic, { width, height, animate = false, playOnce = false, seconds = 0, paused = false, from = 0, mode, density, onFrame, timeline }) {
  const lastFrame = seconds ? Math.round(seconds * FPS) : 0; // 0 means one loop
  const scale = Math.max(width, height) / SIZE;
  return new window.p5((p) => {
    let scene = null;
    p.setup = () => {
      const sharpness = density ?? Math.min(window.devicePixelRatio || 1, MAX_PIXEL_DENSITY);
      p.pixelDensity(sharpness);
      const canvas = p.createCanvas(width, height);
      // p5 hides the canvas if the page isn't ready yet, so show it again
      canvas.elt.style.visibility = '';
      // the 600 x 600 art is made bigger to fill the canvas. Safari makes pictures bigger with a rough, blocky
      // method unless it is asked for the smooth one, so the art looked broken on an iPhone
      p.drawingContext.imageSmoothingEnabled = true;
      p.drawingContext.imageSmoothingQuality = 'high';
      if (animate) {
        // the motion's layers are 600 x 600. Made more than twice bigger on the screen (the art on the whole screen),
        // their pixels showed as blocks, so there they are made twice as sharp
        scene = buildScene(p, pic, scale * sharpness > 2 ? 2 : 1);
        p.frameRate(FPS);
        if (paused) p.noLoop(); // draw runs one time, so the first picture still shows
      } else {
        p.noLoop();
      }
    };
    p.draw = () => {
      p.push();
      p.translate((width - SIZE * scale) / 2, (height - SIZE * scale) / 2);
      p.scale(scale);
      const frame = timeline ? timeline() : p.frameCount - 1;
      const shown = !timeline && !playOnce ? from + easeIn(frame) : frame; // only art that keeps moving speeds up slowly
      p.artFrame = shown;
      if (scene && playOnce && lastFrame && frame >= lastFrame) {
        renderFrame(scene, lastFrame % LOOP); // stop on the picture it is showing now
        p.noLoop();
      } else if (scene && playOnce && !lastFrame && frame >= LOOP) {
        renderFrame(scene, 0); // back where it started, the same as the still picture
        p.noLoop();
      } else if (scene) renderFrame(scene, shown % LOOP);
      else drawStill(p, pic);
      p.pop();
      if (mode === 'background') p.background(...MERGE.veilColor, MERGE.veil);
      onFrame?.(frame);
    };
  }, container);
}

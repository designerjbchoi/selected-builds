// Palet art (v9.1). Start reading here.
//
// The app only needs createArtwork and createMergedArtwork.
//
// The files, in the order a picture is made:
//   rules.js      what each keyword does (only tables)
//   plan.js       one person's keywords -> a plan
//   picture.js    one or two people -> one picture
//   field.js      the flow
//   brushes.js    the five brushes and the accent lines
//   particles.js  the particles
//   grain.js      the paper grain
//   still.js      the still picture
//   scene.js      splits the picture into layers for the motion
//   motion.js     one frame of the motion
//   shared.js     small helpers
export { SIZE, LOOP, FPS } from './rules.js';
export { compose } from './picture.js';
export { drawStill, PARTS } from './still.js';
export { buildScene } from './scene.js';
export { renderFrame } from './motion.js';
export { createArtwork, createMergedArtwork } from './artwork.js';

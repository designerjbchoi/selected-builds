// Palet art (v9.1). Start reading here.
//
// Most screens only need createArtwork and createMergedArtwork. The merged-art reveal (js/together.js)
// also paints the parts one by one, so it takes them from the files below directly.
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
export { SIZE } from './rules.js';
export { compose } from './picture.js';
export { drawStill } from './still.js';
export { createArtwork, createMergedArtwork } from './artwork.js';

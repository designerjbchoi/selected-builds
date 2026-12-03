// What each keyword does to the picture and to the motion.
// The scores are worked out in derive.js, one folder up (art/derive.js). This file only has the tables.

export const SIZE = 600; // I always draw at 600 x 600 and scale it to the screen
export const LOOP = 120; // 120 frames = 5 seconds
export const FPS = 24;

// personality: paper color and 4 inks, light to dark
export const PALETTES = {
  Warm: { paper: '#fff9ee', inks: ['#ffecd0', '#fed79f', '#fdbf73', '#f6a253'] },
  Playful: { paper: '#f6f6ef', inks: ['#cdeee3', '#f6c1d0', '#f6df9c', '#4fae9c'] },
  Calm: { paper: '#f4fafd', inks: ['#dcf0fb', '#b2ddf5', '#84c5ec', '#4ea3d8'] },
  Expressive: { paper: '#fdf6fb', inks: ['#f5e4f4', '#e9c5ea', '#d5a4dc', '#b281cb'] },
  Reserved: { paper: '#fbf8f1', inks: ['#e8f2e4', '#c8e6cf', '#a2d3b4', '#78bc9a'] },
};
// core values: which brush paints
export const BRUSH_BY_VALUE = { Caring: 'watercolour', Stability: 'cloud', Honest: 'ribbons', Teamwork: 'braid', Growth: 'swirl' };
export const BRUSH_ORDER = ['watercolour', 'cloud', 'ribbons', 'braid', 'swirl']; // the order they are painted
export const SECOND_STRENGTH = 0.6;
// a light watercolor under everyone whose values do not paint one, so future plans always show
export const BASE_STRENGTH = 0.3;
// lifestyle: which way everything flows
export const FLOW_BY_LIFESTYLE = { SlowPaced: 'horizontal', Spontaneous: 'diagonal', Planned: 'vertical', Homebody: 'inward', Outgoing: 'outward' };
// hobbies: the small things on top
export const PARTICLES_BY_HOBBY = { Creative: 'specks', Curious: 'sparkles', Active: 'splatter', Outdoorsy: 'pollen', Sociable: 'clusters' };
// future plans: how many watercolor layers
export const DEPTH_BY_PLAN = {
  Explorer: { layers: 2, dark: 0.5, open: 0.45 },
  CareerDriven: { layers: 3, dark: 1, open: 0.25 },
  FamilyMinded: { layers: 5, dark: 0.6, open: 0.15 },
  LongTerm: { layers: 7, dark: 0.8, open: 0.1 },
  HomeBuilder: { layers: 9, dark: 0.7, open: 0.04 },
};
// tastes: colors of the two lines, and the paper grain
export const TASTE_COLORS = {
  Cozy: ['#D9863F', '#F6D9A8'], Vibrant: ['#F0326B', '#FFD21F'], Nostalgic: ['#B87A9E', '#E9D3B4'],
  Earthy: ['#7C8A3A', '#C9B27C'], Urban: ['#3FA9C9', '#D8E2E8'],
};
export const GRAIN_BY_TASTE = { Cozy: 'mottled', Vibrant: 'chromatic', Nostalgic: 'film', Earthy: 'sand', Urban: 'halftone' };

// how fast it moves (0 slow, 1 fast)
export const TEMPO = {
  personality: { Calm: 0.05, Reserved: 0.12, Warm: 0.45, Playful: 0.85, Expressive: 0.95 },
  lifestyle: { Homebody: 0.05, SlowPaced: 0.1, Planned: 0.45, Spontaneous: 0.85, Outgoing: 1 },
};
// how far the particles go, and how they move
export const ROAM = { Homebody: 0.06, SlowPaced: 0.22, Planned: 0.45, Spontaneous: 0.8, Outgoing: 1 };
export const RHYTHM = { Homebody: 'settle', SlowPaced: 'smooth', Planned: 'regular', Spontaneous: 'burst', Outgoing: 'outward' };
// how the curves wiggle
export const LIQUID = {
  Caring: { amp: 4.5, freq: 0.01, style: 'embrace' },
  Stability: { amp: 2.2, freq: 0.007, style: 'steady' },
  Honest: { amp: 3.5, freq: 0.013, style: 'stream' },
  Teamwork: { amp: 4, freq: 0.016, style: 'together' },
  Growth: { amp: 6, freq: 0.014, style: 'unfurl' },
};
// how the watercolor layers move
export const LAYERS = { LongTerm: 'unison', FamilyMinded: 'gather', CareerDriven: 'advance', Explorer: 'spread', HomeBuilder: 'settled' };
// how the lines and the grain move
export const SHIMMER = { Cozy: 'glow', Vibrant: 'sparkle', Nostalgic: 'memory', Earthy: 'still', Urban: 'scan' };

// Only these keywords are used. Anything else is ignored so the art does not break.
export const KEYWORDS = {
  personality: Object.keys(PALETTES),
  coreValues: Object.keys(BRUSH_BY_VALUE),
  hobbies: Object.keys(PARTICLES_BY_HOBBY),
  tastes: Object.keys(TASTE_COLORS),
  lifestyle: Object.keys(FLOW_BY_LIFESTYLE),
  futurePlans: Object.keys(DEPTH_BY_PLAN),
};

// for the merged art of two people
export const MERGE = {
  strength: 0.75, // each person only uses their main brush
  particles: 0.5, // half of each person's particles
  veil: 179, // a white layer on top of the chat background (179 of 255 = 70%), so the colors are softer behind the chat
  veilColor: [255, 255, 255], // the color of that layer: white
};

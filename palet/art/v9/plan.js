// Turns one person's keywords into a plan for their picture.
import { deriveArt } from '../derive.js';
import { hashString, lerp, clamp } from './shared.js';
import * as R from './rules.js';

// remove unknown keywords and keep scores between 1 and 3
function cleanCategories(categories = {}) {
  const clean = {};
  for (const [name, known] of Object.entries(R.KEYWORDS)) {
    clean[name] = (categories[name] ?? [])
      .filter((row) => known.includes(row?.keyword))
      .map((row) => ({ ...row, score: clamp(Math.round(Number(row.score) || 1), 1, 3) }));
  }
  return clean;
}

// strongest keyword first (same order as derive.js)
function strongestFirst(rows) {
  const tieBreak = (row) => hashString(`${row.keyword}${row.words ?? ''}`);
  return [...rows].sort((a, b) => b.score - a.score || tieBreak(a) - tieBreak(b));
}

// score 1, 2, 3 becomes 0, 0.5, 1
function topLevel(rows) {
  return rows.length ? (Math.max(...rows.map((row) => row.score)) - 1) / 2 : 0.5;
}

function tempoOf(rows, table) {
  if (!rows.length) return 0.5;
  const total = rows.reduce((sum, row) => sum + row.score, 0);
  const mean = rows.reduce((sum, row) => sum + table[row.keyword] * row.score, 0) / total;
  return clamp(0.5 + (mean - 0.5) * (0.7 + 0.5 * topLevel(rows)), 0, 1);
}

export function makePlan(input) {
  const categories = cleanCategories(input);
  const art = deriveArt({ categories });
  const level = (name) => topLevel(categories[name]);

  const lead = R.BRUSH_BY_VALUE[art.coreShape];
  const secondValue = strongestFirst(categories.coreValues)[1]?.keyword;
  const second = secondValue && R.BRUSH_BY_VALUE[secondValue] !== lead ? R.BRUSH_BY_VALUE[secondValue] : null;
  const brushes = [{ brush: lead, strength: 1, level: level('coreValues') }];
  if (second) brushes.push({ brush: second, strength: R.SECOND_STRENGTH, level: 0.5 });
  // everyone gets watercolor layers, so future plans always show
  if (!brushes.some((b) => b.brush === 'watercolour')) brushes.push({ brush: 'watercolour', strength: R.BASE_STRENGTH, level: 0.5, base: true });

  const tempo = 0.45 * tempoOf(categories.personality, R.TEMPO.personality) + 0.55 * tempoOf(categories.lifestyle, R.TEMPO.lifestyle);
  const roam = clamp(0.5 + (R.ROAM[art.layout] - 0.5) * (0.7 + 0.5 * level('lifestyle')), 0, 1);
  const liquid = R.LIQUID[art.coreShape];

  return {
    categories,
    art,
    palette: R.PALETTES[art.mood],
    brushes,
    flow: R.FLOW_BY_LIFESTYLE[art.layout],
    life: level('lifestyle'),
    future: level('futurePlans'),
    particles: R.PARTICLES_BY_HOBBY[art.motion],
    depth: R.DEPTH_BY_PLAN[art.frame],
    accent: R.TASTE_COLORS[art.accent],
    accentTwo: R.TASTE_COLORS[art.accentTwo],
    grain: R.GRAIN_BY_TASTE[art.accent],
    grainAmount: 4 + art.texture * 10,
    motion: {
      tempo,
      cycles: 1 + Math.floor(tempo * 1.99), // 1 or 2 laps every 5 seconds
      roam,
      reach: lerp(6, 40, Math.pow(roam, 1.3)), // between 6 and 40 px
      rhythm: R.RHYTHM[art.layout],
      hobbyLevel: level('hobbies'),
      liquid: {
        style: liquid.style,
        amp: Math.max(2.5, liquid.amp * (0.6 + 0.8 * level('coreValues')) * (0.7 + 0.4 * tempo)), // at least 2.5 px so it always moves
        freq: liquid.freq * lerp(0.8, 1.25, tempo),
      },
      layers: R.LAYERS[art.frame],
      layerAmp: Math.max(2, lerp(1, 5, level('futurePlans')) * (0.5 + tempo)), // at least 2 px so it always moves
      shimmer: R.SHIMMER[art.accent],
      shimmerLevel: level('tastes'),
    },
  };
}

// for two people: who has the stronger keyword in this category
export function strongerIn(people, name) {
  return people.reduce((best, person) => (topLevel(person.categories[name]) > topLevel(best.categories[name]) ? person : best));
}

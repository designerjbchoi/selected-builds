// Turns the keywords and scores into numbers for the artwork. My code does this, not the AI, so everyone gets the same rules.
// In each category, the keywords are mixed by their scores to set how strong it is, and the strongest keyword chooses the type.
import { hashString } from '../js/util.js';

const RULES = {
  personality: {
    fields: ['warmth', 'smoothness'],
    keywords: { Warm: [0.9, 0.8], Playful: [0.72, 0.3], Calm: [0.32, 0.98], Expressive: [0.62, 0.1], Reserved: [0.08, 0.7] },
  },
  coreValues: {
    fields: ['symmetry', 'aura'],
    keywords: { Caring: [0.72, 1], Honest: [0.95, 0.3], Teamwork: [0.6, 0.72], Growth: [0.15, 0.55], Stability: [1, 0.85] },
  },
  hobbies: {
    fields: ['particles', 'bounce', 'orbit'],
    keywords: {
      Creative: [0.8, 0.6, 0.45], Curious: [0.55, 0.3, 1], Active: [0.72, 1, 0.1],
      Outdoorsy: [0.35, 0.45, 0.7], Sociable: [1, 0.75, 0.3],
    },
  },
  lifestyle: {
    fields: ['speed', 'rhythm'],
    keywords: { SlowPaced: [0.06, 0.15], Spontaneous: [0.85, 1], Planned: [0.42, 0], Homebody: [0.2, 0.35], Outgoing: [0.95, 0.6] },
  },
  futurePlans: {
    fields: ['ring', 'harmony'],
    keywords: { LongTerm: [0.6, 0.85], FamilyMinded: [0.42, 1], CareerDriven: [0.78, 0.25], Explorer: [1, 0.45], HomeBuilder: [0.25, 0.9] },
  },
};
const TEXTURE_BY_TASTE = { Cozy: 0.3, Vibrant: 0.05, Nostalgic: 0.75, Earthy: 0.95, Urban: 0.5 };
const MIDDLE = 0.5;
const MAX_SCORE = 3;
// A low score moves the value back toward the middle.
const FAINTEST_REACH = 0.5;
// Mixing keywords pulls values toward the middle, so they are spread out again to keep pictures different.
const CONTRAST = 1.6;

function totalScore(rows) {
  return rows.reduce((sum, row) => sum + row.score, 0);
}

function mix(rows, valueOf) {
  if (rows.length === 0) return MIDDLE;
  const mean = rows.reduce((sum, row) => sum + valueOf(row) * row.score, 0) / totalScore(rows);
  const strongest = Math.max(...rows.map((row) => row.score));
  const reach = FAINTEST_REACH + (1 - FAINTEST_REACH) * ((strongest - 1) / (MAX_SCORE - 1));
  return Math.min(1, Math.max(0, MIDDLE + (mean - MIDDLE) * reach * CONTRAST));
}

// If two keywords have the same score, their words decide. Alphabetical order would always pick the same early keywords.
export function strongestFirst(rows) {
  const tieBreak = (row) => hashString(`${row.keyword}${row.words ?? ''}`);
  return [...rows].sort((a, b) => b.score - a.score || tieBreak(a) - tieBreak(b));
}

function strongest(rows, fallback) {
  return strongestFirst(rows ?? [])[0]?.keyword ?? fallback;
}

function deriveTastes(rows) {
  const [first, second = first] = strongestFirst(rows);
  return {
    accent: first?.keyword ?? 'Cozy',
    accentTwo: second?.keyword ?? 'Cozy',
    accentMix: first && second ? second.score / (first.score + second.score) : 0.5,
    texture: mix(rows, (row) => TEXTURE_BY_TASTE[row.keyword]),
  };
}

export function deriveArt({ categories }) {
  const art = deriveTastes(categories.tastes ?? []);
  art.mood = strongest(categories.personality, 'Calm');
  art.coreShape = strongest(categories.coreValues, 'Caring');
  art.motion = strongest(categories.hobbies, 'Curious');
  art.layout = strongest(categories.lifestyle, 'Homebody');
  art.frame = strongest(categories.futurePlans, 'LongTerm');
  for (const [category, { fields, keywords }] of Object.entries(RULES)) {
    const rows = categories[category] ?? [];
    fields.forEach((field, index) => {
      art[field] = mix(rows, (row) => keywords[row.keyword][index]);
    });
  }
  return art;
}

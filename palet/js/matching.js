// Matching. My code works out the similarity, not the AI.
import { hashString, seededRandom, plainWords } from './util.js';
import { capital } from './artWords.js';

const MATCH_COUNT = 6;
const MAX_SCORE = 3;
const KEYWORDS_PER_CATEGORY = 5;

function scoresByKeyword(rows = []) {
  return Object.fromEntries(rows.map((row) => [row.keyword, row.score]));
}

// In each category, the smaller the difference in scores, the closer the result is to 1.
function categoryScore(rowsA, rowsB) {
  const a = scoresByKeyword(rowsA);
  const b = scoresByKeyword(rowsB);
  const keywords = new Set([...Object.keys(a), ...Object.keys(b)]);
  const difference = [...keywords].reduce((sum, key) => sum + Math.abs((a[key] ?? 0) - (b[key] ?? 0)), 0);
  return 1 - difference / KEYWORDS_PER_CATEGORY / MAX_SCORE;
}

export function similarity(a, b) {
  const names = Object.keys(a.categories);
  const total = names.reduce((sum, key) => sum + categoryScore(a.categories[key], b.categories[key]), 0);
  return Math.round((100 * total) / names.length);
}

// The persona saves "has children" as true or false. The filters use "yes" and "no".
function valueOf(persona, key) {
  if (key === 'hasChildren') return persona.hasChildren ? 'yes' : 'no';
  return persona[key];
}

// Show Me must work both ways: I want to see them, and they want to see me. An empty Show Me means "everyone".
function showMeBothWays(profile, filters, persona) {
  const iWantThem = !filters.interestedIn.length || filters.interestedIn.includes(persona.gender);
  return iWantThem && persona.interestedIn.includes(profile.gender);
}

// an empty box means no limit on that side: from 18, and no top age
function fitsAge(filters, persona) {
  return persona.age >= (filters.ageMin ?? 18) && persona.age <= (filters.ageMax ?? 99);
}

// A dealbreaker leaves people out. A filter that is not a dealbreaker is only a preference.
function passesDealbreakers(filters, persona) {
  if (filters.ageDealbreaker && !fitsAge(filters, persona)) return false;
  for (const [key, rule] of Object.entries(filters)) {
    if (!rule || !Array.isArray(rule.pick) || !rule.dealbreaker || !rule.pick.length) continue;
    if (!rule.pick.includes(valueOf(persona, key))) return false;
  }
  return true;
}

// How many preferences (not dealbreakers) a person fits. Used only when two people are equally similar.
function preferenceFit(filters, persona) {
  let fit = fitsAge(filters, persona) ? 1 : 0;
  for (const [key, rule] of Object.entries(filters)) {
    if (rule && Array.isArray(rule.pick) && rule.pick.includes(valueOf(persona, key))) fit += 1;
  }
  return fit;
}

// Only the public fields go to the first match screen: no photos, age, motto or journal answers. Only the short quote behind each keyword comes along, for the art.
function publicCard(persona, myAnalysis) {
  return {
    id: persona.id,
    name: persona.name,
    similarity: similarity(myAnalysis, persona.analysis),
    tags: persona.analysis.tags,
    analysis: { categories: persona.analysis.categories },
  };
}

// Shuffle with a fixed seed, so the order is not a ranking but stays the same after a refresh.
function shuffle(list, seed) {
  const random = seededRandom(seed);
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// Most similar first. Preferences that are not dealbreakers only break ties, then a hash of the id keeps the order fixed.
function rankBySimilarity(list, filters, myAnalysis) {
  return list
    .map((p) => ({ p, sim: similarity(myAnalysis, p.analysis), fit: preferenceFit(filters, p) }))
    .sort((a, b) => b.sim - a.sim || b.fit - a.fit || hashString(a.p.id) - hashString(b.p.id))
    .map(({ p }) => p);
}

export function findMatches(profile, filters, myAnalysis, personas, seed) {
  // 1. Show Me, both ways
  const open = personas.filter((p) => showMeBothWays(profile, filters, p));
  // 2. dealbreakers leave people out
  const allowed = open.filter((p) => passesDealbreakers(filters, p));
  // 3 and 4. the six most similar, or the closest one if none pass step 2
  const chosen = allowed.length
    ? rankBySimilarity(allowed, filters, myAnalysis).slice(0, MATCH_COUNT)
    : rankBySimilarity(open, filters, myAnalysis).slice(0, 1);
  // 5. shuffled, so the first card is not simply the top score
  return shuffle(chosen.map((p) => publicCard(p, myAnalysis)), seed);
}

// every keyword that is in both journals, in the same order as my keywords: its category, and both scores
function keywordsInBoth(myAnalysis, persona) {
  const both = [];
  for (const [category, rows] of Object.entries(myAnalysis.categories)) {
    for (const row of rows) {
      const theirs = persona.analysis.categories[category]?.find((r) => r.keyword === row.keyword);
      if (theirs) both.push({ category, keyword: row.keyword, mine: row.score, theirs: theirs.score });
    }
  }
  return both;
}

// Up to two keywords that were found in both journals, strongest first, for the profile.
// "SlowPaced" is shown as "Slow paced". If there are none, the list is empty.
export function sharedKeywords(myAnalysis, persona, count = 2) {
  const found = [];
  for (const k of keywordsInBoth(myAnalysis, persona)) {
    if (!found.some((f) => f.keyword === k.keyword)) {
      found.push({ keyword: k.keyword, weak: Math.min(k.mine, k.theirs), both: k.mine + k.theirs });
    }
  }
  found.sort((a, b) => b.weak - a.weak || b.both - a.both || a.keyword.localeCompare(b.keyword));
  return found.slice(0, count).map((f) => capital(plainWords(f.keyword)));
}

// The strongest keyword both people share, for the icebreaker. A tie is broken by a hash of the persona's id.
export function sharedTopic(myAnalysis, persona) {
  const shared = keywordsInBoth(myAnalysis, persona).map((k) => ({ category: k.category, keyword: k.keyword, score: Math.min(k.mine, k.theirs) }));
  if (!shared.length) {
    // no shared keyword: use the category of the user's strongest keyword
    const mine = Object.entries(myAnalysis.categories)
      .flatMap(([category, rows]) => rows.map((row) => ({ category, keyword: row.keyword, score: row.score })))
      .sort((a, b) => b.score - a.score);
    return { ...mine[0], shared: false };
  }
  const best = Math.max(...shared.map((s) => s.score));
  const top = shared.filter((s) => s.score === best);
  return { ...top[hashString(persona.id) % top.length], shared: true };
}

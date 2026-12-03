// The "Where you two might click" card on a profile: three short, friendly points from both journals.
// The AI writes them while the wait screen plays. If it can't, the app makes simple points itself.
import { state, save } from './state.js';
import { createPoints } from './ai/index.js';
import { loadPersona } from './personas.js';
import { sharedKeywords } from './matching.js';
import { journalAnswers, plainWords } from './util.js';

const waiting = new Map(); // person id -> the points that are still being made
// "SlowPaced" -> "slow paced", "#PancakeArt" -> "pancake art"
const plain = (word) => plainWords(word.replace('#', ''));

// simple points made without the AI, from the keywords both journals already have
export function simplePoints(persona) {
  const name = persona.name;
  const shared = state.analysis ? sharedKeywords(state.analysis, persona, 1) : [];
  const mineLife = state.analysis?.categories.lifestyle?.[0]?.keyword;
  const theirLife = persona.analysis.categories.lifestyle?.[0]?.keyword;
  const tag = persona.analysis.tags?.[0];
  return [
    { kind: 'shared', text: shared.length
      ? `“${shared[0]}” showed up in your journal and in ${name}’s. That’s a good place to start.`
      : `You and ${name} both took the same Saturday and made it completely your own.` },
    { kind: 'different', text: mineLife && theirLife && mineLife !== theirLife
      ? `Your days lean ${plain(mineLife)}, and ${name}’s lean ${plain(theirLife)}. Could be a nice balance.`
      : `You and ${name} tell a weekend in very different ways, which should make for good stories.` },
    { kind: 'ask', text: tag ? `the story behind “${plain(tag)}”.` : `their idea of a great Saturday.` }, // shown after "Ask {name} about…"
  ];
}

// the points for one person: saved ones, ones already being made, or new ones
export function pointsFor(persona) {
  const saved = state.points?.[persona.id];
  if (saved) return Promise.resolve(saved);
  if (!waiting.has(persona.id)) {
    const job = createPoints(persona.name, journalAnswers(state.journal), journalAnswers(persona.journal))
      .catch(() => [])
      .then((points) => {
        const list = points.length === 3 ? points : simplePoints(persona);
        save({ points: { ...(state.points ?? {}), [persona.id]: list } });
        waiting.delete(persona.id);
        return list;
      });
    waiting.set(persona.id, job);
  }
  return waiting.get(persona.id);
}

// start making the points for everyone at once (used while the wait screen plays)
export function preparePoints(ids) {
  for (const id of ids) loadPersona(id).then(pointsFor).catch(() => {});
}

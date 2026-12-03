// Says what shapes your art, with the same words the shared art uses when it is painted at a match (together.js).
// A small link under the hashtags on "Your art today" opens the list: which part of you made which part of the art.
import { el, sheet } from './ui.js';
import { sheetCloseButton } from './fullArt.js';
import { makePlan } from '../art/v9/plan.js';
import { BRUSH_BY_VALUE, PARTICLES_BY_HOBBY } from '../art/v9/rules.js';
import { NATURE_WORDS, DAYS_WORDS, VALUE_WORDS, BRUSH_WORDS, HOBBY_WORDS, PARTICLE_WORDS, TASTE_WORDS, mainKeyword } from './artWords.js';

// the words for each part, from the keywords the art really used (the art plan), so they always match the picture
function parts(analysis) {
  const plan = makePlan(analysis.categories);
  const word = (table, group) => table[mainKeyword(plan, group)];
  const value = mainKeyword(plan, 'coreValues');
  const hobby = mainKeyword(plan, 'hobbies');
  return {
    nature: word(NATURE_WORDS, 'personality') ?? 'own', days: word(DAYS_WORDS, 'lifestyle') ?? 'easy',
    value: VALUE_WORDS[value] ?? 'values', brush: BRUSH_WORDS[BRUSH_BY_VALUE[value]] ?? 'soft strokes',
    hobby: HOBBY_WORDS[hobby] ?? 'hobbies', specks: PARTICLE_WORDS[PARTICLES_BY_HOBBY[hobby]] ?? 'little specks',
    taste: word(TASTE_WORDS, 'tastes') ?? 'own',
  };
}

export function artMeaning(analysis) {
  const p = parts(analysis);
  const rows = [['Colors', `your ${p.nature} nature`], ['Flow', `your ${p.days} days`], [p.brush[0].toUpperCase() + p.brush.slice(1), `your ${p.value}`],
    [p.specks[0].toUpperCase() + p.specks.slice(1), `your ${p.hobby}`], ['A line of color', `your ${p.taste} taste`]];
  const open = () => {
    // it closes by tapping outside it, and also with a round X at its top right
    let close = null;
    close = sheet([sheetCloseButton(() => close()), el('h2', { class: 'similar-title' }, 'What shapes your art'),
      el('ul', { class: 'meaning-list' }, ...rows.map(([k, v]) => el('li', {}, el('b', {}, k), el('span', {}, v))))]);
  };
  return el('button', { type: 'button', class: 'btn text art-meaning-link', onclick: open }, 'What shapes my art?');
}

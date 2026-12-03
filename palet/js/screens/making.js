// Making your art, in three steps:
// 1. A colorful wait screen while the journal is read. Its motion shows words turning into color:
//    three lines of writing grow like typing, turn into coral, aqua and blue paint drops, and melt together.
// 2. The user's own art shows in a big rounded box and keeps moving (with a stop button). The user can keep a still
//    picture and a 10-second video of it (to Photos on a phone, to the Downloads folder on a laptop). "Continue" goes on.
// 3. A different colorful wait screen while today's people are found. Its motion shows the user's palette
//    sending out soft rings, and small drops of other palettes drifting in to meet it.
import { state, save } from '../state.js';
import { artMeaning } from '../artMeaning.js';
import { zoomButton, tapToEnlarge } from '../fullArt.js';
import { el, page, button, wait, backIcon, afterPaint, phone, layoutSize } from '../ui.js';
import { analyzeJournal } from '../ai/index.js';
import { loadPersonas } from '../personas.js';
import { findMatches } from '../matching.js';
import { journalSeed, journalAnswers } from '../util.js';
import { drawArt, motionToggle, myArtFiles, preloadStills, showStill, prepareMovingArt, takeMovingArt } from '../art.js';
import { prepareFirstCard } from './firstMatch.js';
import { keepArtButton, saveLabel } from '../keepArt.js';

const MIN_MS = 1200; // each wait screen stays at least this long, so the motion can be seen

// the words go in a moment after the screen shows, so screen readers notice and read them
function speakLater(node, text) {
  setTimeout(() => { node.textContent = text; }, 50);
}

// wait screen 1: words become color
function writingToColor(text) {
  const title = el('h1', { class: 'loading-title' });
  speakLater(title, text);
  return el('div', { class: 'screen loading-screen' },
    el('div', { class: 'loading-stage ink-stage', 'aria-hidden': 'true' },
      // each line of writing has three parts: the line, the round drop it becomes, and the soft drop it melts into.
      // Only their place, size and see-through change, which phones can draw smoothly (a moving blur looked broken on an iPhone)
      ...['i1', 'i2', 'i3'].map((n) => el('span', { class: `ink ${n}` }, el('span', { class: 'ink-line' }, el('span', { class: 'ink-fill' }, el('span', { class: 'ink-cream' }), el('span', { class: 'ink-color' }))), el('span', { class: 'ink-drop' }), el('span', { class: 'ink-soft' })))),
    el('div', { class: 'loading-words', role: 'status', 'aria-live': 'polite' }, title));
}

// wait screen 3: your palette reaches out, and other palettes drift in
function findingKindred(text, subText) {
  const title = el('h1', { class: 'loading-title' });
  const sub = el('p', { class: 'loading-sub' });
  speakLater(title, text);
  speakLater(sub, subText);
  const drops = [1, 2, 3, 4, 5, 6, 7, 8].map((i) => el('span', { class: `drop d${i}` }));
  return el('div', { class: 'screen loading-screen' },
    el('div', { class: 'loading-stage kin-stage', 'aria-hidden': 'true' },
      el('span', { class: 'ring r1' }), el('span', { class: 'ring r2' }), el('span', { class: 'ring r3' }),
      ...drops,
      el('span', { class: 'me' })),
    el('div', { class: 'loading-words', role: 'status', 'aria-live': 'polite' }, title, sub));
}

// The button that keeps the art: a still picture and a 10-second video of it moving (keepArt.js).
// They are made when the button is tapped, so the art on the screen keeps moving smoothly until then.
function saveArtButton() {
  return keepArtButton(saveLabel('Download My Art'), () => myArtFiles(state.analysis, state.seed));
}

// shown when a step fails. Try Again repeats only the step that failed
function problem(root, go, error, title, retry) {
  root.replaceChildren(page({
    body: [el('div', { class: 'center' },
      el('h1', { class: 'display' }, title),
      el('p', { class: 'sub' }, error.limit
        ? 'We’ve reached today’s limit. Your writing is safe. Please try again in a few minutes.'
        : 'Your writing is safe on this phone. Nothing was lost.'))],
    actions: [
      button('Back to My Journal', () => go('journal'), 'secondary'),
      button('Try Again', retry),
    ],
  }));
}

export async function render(root, { go, isCurrent }) {
  const seed = journalSeed(state.journal);
  let ready = null; // the moving art made ahead for "Your art today": { name, width, height }

  // step 1: the wait screen plays every time Create My Art is pressed.
  // The journal is read again only if the answers changed. The same answers keep the same art.
  // A refresh on the art screen (no button press) goes straight back to the art.
  const sameJournal = state.analysis && state.seed === seed;
  if (state.showMaking || !sameJournal) {
    root.append(writingToColor('Reading your journal and creating art that feels like you…'));
    const started = Date.now();
    try {
      if (!sameJournal) {
        const analysis = await analyzeJournal(journalAnswers(state.journal));
        if (!isCurrent()) return;
        save({ analysis, seed, matches: [], matchIndex: 0, asked: [], seen: [], points: {} });
      }
      // the still picture of the new art is drawn while the wait screen still shows, so the next screen has it at once.
      // Its moving art is made here too (held still), so it moves from the moment the next screen shows
      await Promise.all([wait(Math.max(0, MIN_MS - (Date.now() - started))),
        preloadStills([{ analysis: state.analysis, seed: state.seed }]).then(() => { if (isCurrent()) prepareArtScreen(); })]);
      save({ showMaking: false });
    } catch (error) {
      if (isCurrent()) problem(root, go, error, 'We couldn’t read your journal just now', () => go('making'));
      return;
    }
    if (!isCurrent()) return;
  }

  // step 2: your art in a big rounded box, moving until the stop button is pressed.
  // The words sit above the box and the buttons below it, so nothing covers the art.
  // Back goes to the last journal question (the answers are kept).
  const { screen, art } = artScreen();
  root.replaceChildren(screen);
  // the still picture shows at once (no empty, dark box on a phone). The moving art made during the wait screen
  // takes over right away. If there is none (for example after a refresh), it is made now
  showStill(art, state.analysis, state.seed);
  const { width, height } = layoutSize(art);
  const made = ready && ready.width === Math.round(width) && ready.height === Math.round(height) && takeMovingArt(art, ready.name);
  ready = null;
  if (!made) afterPaint(() => { if (isCurrent()) drawArt(art, state.analysis, state.seed, { loop: true }); });

  // the "Your art today" screen
  function artScreen() {
    const art = el('div', { class: 'my-art-box' });
    const artCard = el('div', { class: 'my-art-card' }, art, zoomButton('your art', state.analysis, state.seed), motionToggle());
    tapToEnlarge(artCard, 'your art', state.analysis, state.seed);
    const screen = page({
      top: [el('button', { class: 'back', 'aria-label': 'Back to your journal', onclick: () => go('journal') }, backIcon())],
      body: [
        el('div', { class: 'title-block' },
          el('h1', { class: 'display' }, 'Your art today'),
          el('p', { class: 'sub' }, 'Made from what you wrote.'),
          el('p', { class: 'tag-text art-tags' }, state.analysis.tags.join(' ')),
          artMeaning(state.analysis)),
        artCard,
      ],
      actions: [saveArtButton(), button('Continue', () => findPeople())],
      className: 'art-reveal',
    });
    return { screen, art };
  }

  // makes the moving art for "Your art today" ahead, at the exact size of its box. The size depends on the phone
  // and on the hashtags, so the screen is built out of sight for a moment to measure the box
  function prepareArtScreen() {
    const { screen, art } = artScreen();
    const holder = el('div', { 'aria-hidden': 'true', style: 'position:absolute;inset:0;visibility:hidden;pointer-events:none;z-index:-1' }, screen);
    phone().append(holder);
    const { width, height } = layoutSize(art);
    holder.remove();
    if (!width || !height) return;
    const name = `today:${state.seed}`;
    prepareMovingArt(state.analysis, state.seed, Math.round(width), Math.round(height), name);
    ready = { name, width: Math.round(width), height: Math.round(height) };
  }

  // step 3: find today's people, then go to Today's Palet
  async function findPeople() {
    root.replaceChildren(findingKindred('Looking for your kind of people…', 'Their art is coming up next.'));
    const started = Date.now();
    try {
      const personas = await loadPersonas();
      const matches = findMatches(state.profile, state.filters, state.analysis, personas, state.seed);
      if (!isCurrent()) return;
      save({ matches, matchIndex: 0, asked: [], seen: [] });
      // while this wait screen plays, the still pictures of everyone's art (and the user's) are drawn ahead,
      // so Today's Palet, the picks and the profiles show their art at once
      const people = [{ analysis: state.analysis, seed: state.seed }, ...matches.map((m) => ({ analysis: m.analysis, id: m.id }))];
      // the user, the first person and the next one are waited for, and the first person's moving art and
      // mix pictures are made too, so the first card moves at once. Each card then makes the next person's still picture
      await Promise.all([wait(Math.max(0, MIN_MS - (Date.now() - started))),
        preloadStills(people.slice(0, 3)).then(() => { if (isCurrent()) prepareFirstCard(matches[0]); })]);
      if (isCurrent()) go('firstMatch');
    } catch (error) {
      if (isCurrent()) problem(root, go, error, 'We couldn’t find people just now', findPeople);
    }
  }
}

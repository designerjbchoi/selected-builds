// Today's Palet: one person per screen. Their art is shown large and keeps moving (the stop button is at its top right,
// the magnifier next to it opens it on the whole screen). Under it: their name, hashtags, how similar you are,
// what was found in both journals, and your own art. Not Now and Ask to Match stay at the bottom.
// The real merged artwork stays hidden until the final match.
import { state, save } from '../state.js';
import { el, page, button, backIcon, similarLine, afterPaint } from '../ui.js';
import { sharedKeywords } from '../matching.js';
import { zoomButton, tapToEnlarge } from '../fullArt.js';
import { drawArt, motionToggle, showStill, preloadStills, prepareMovingArt, takeMovingArt, keepArtReady } from '../art.js';
import { meButton, openMyArtLarge } from './me.js';

// the card's art at its largest size: the full width of the screen, in the 4:5 shape of a photo
const CARD_W = 350, CARD_H = 438;

// the first person's moving art, made during the wait screen before Today's Palet,
// so the art moves from the moment the screen shows
let madeAhead = null;
export function prepareFirstCard(person) {
  if (!person) return;
  madeAhead = person.id;
  prepareMovingArt(person.analysis, person.id, CARD_W, CARD_H);
  keepArtReady(state.analysis, state.seed); // your art for the larger view (Your art)
}

export function render(root, { go, isCurrent }) {
  const matches = state.matches;
  const index = Math.min(state.matchIndex, matches.length - 1);
  const person = matches[index];

  const artBox = el('div', { class: 'art', role: 'img', 'aria-label': `${person.name}’s artwork` });
  const zoom = zoomButton(`${person.name}’s art`, person.analysis, person.id);
  const card = el('div', { class: 'card big' }, artBox, zoom, motionToggle());
  tapToEnlarge(card, `${person.name}’s art`, person.analysis, person.id);
  const myThumb = el('div', { class: 'thumb' });
  const myArtButton = el('button', { type: 'button', class: 'my-art-btn', onclick: () => openMyArtLarge('Your art today', 'Made from what you wrote.') },
    myThumb, el('div', {}, el('b', {}, 'Your art'), el('span', {}, 'Tap to see it larger')));
  const shared = state.analysis ? sharedKeywords(state.analysis, person) : [];
  const back = index === 0
    ? el('span', { class: 'back-space', 'aria-hidden': 'true' })
    : el('button', { class: 'back', 'aria-label': 'Previous person', onclick: () => go('firstMatch', { matchIndex: index - 1 }) }, backIcon());

  const choose = (ask) => {
    const asked = ask ? [...new Set([...state.asked, person.id])] : state.asked.filter((id) => id !== person.id);
    const seen = [...new Set([...state.seen, person.id])];
    save({ asked, seen });
    if (index + 1 < matches.length) return go('firstMatch', { matchIndex: index + 1 });
    go('review'); // after the last person, all of today's artworks are shown together for the final picks
  };

  const screen = page({
    className: 'match-screen first-look',
    top: [back, el('h1', { class: 'display grow' }, 'Today’s Palet'), meButton(go)],
    body: [
      el('p', { class: 'step person-label' }, `Someone for you · ${index + 1} of ${matches.length}`),
      card,
      el('p', { class: 'art-caption' }, `Art made from ${person.name}’s journal answers`),
      el('div', { class: 'first-look-info' },
        el('h2', { class: 'name' }, person.name),
        el('p', { class: 'tags' }, person.tags.join(' ')),
        similarLine(person.similarity),
        shared.length ? el('p', { class: 'found-both' }, el('span', {}, `Found in your journal and ${person.name}’s`), el('b', {}, shared.join(' · '))) : null),
      myArtButton,
    ],
    // the two choices stay at the bottom of the screen, like on a profile of someone who picked you too
    actions: [button('Not Now', () => choose(false), 'secondary'), button('Ask to Match', () => choose(true))],
  });
  root.append(screen);
  showStill(artBox, person.analysis, person.id);
  showStill(myThumb, state.analysis, state.seed);
  afterPaint(async () => {
    if (!isCurrent()) return;
    let sketch = madeAhead === person.id ? takeMovingArt(artBox, person.id) : null;
    madeAhead = null;
    if (!sketch) {
      keepArtReady(state.analysis, state.seed);
      sketch = drawArt(artBox, person.analysis, person.id, { loop: true });
    }
    // the next person's still picture is drawn only after this art has started to move. It is still moving
    // slowly then (it speeds up over 0.6 seconds), so the short pause it makes on a phone is hard to see.
    // (Drawing it first kept this art standing still for a moment every time the screen opened)
    const next = matches[index + 1];
    if (next) setTimeout(() => { if (isCurrent()) preloadStills([{ analysis: next.analysis, id: next.id }]); }, 150);
  });
}

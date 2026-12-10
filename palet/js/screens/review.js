// Your picks: after the last person on Today's Palet, all of today's artworks are shown together,
// two in a row, so the user can make the final choice in one place.
// Each card shows only the art, the name, how similar they are and the hashtags (no photos yet).
// Tap a card to pick it (a colored edge and a check mark), tap again to unpick.
// The people picked on the decision cards ("Ask to Match") start picked.
import { state, save } from '../state.js';
import { el, page, button, confirmSheet, wait, backIcon, ICONS } from '../ui.js';
import { showStill } from '../art.js';
import { preparePoints } from '../points.js';
import { loadPersonas, preloadPhotos } from '../personas.js';

// how long the wait screen before "The feeling is mutual" stays. The motion plays once in this time
// (under 5 seconds, so it does not need a stop button)
const REVEAL_MS = 3400;
const FADE_MS = 400; // the last part of it, when the wait screen fades out (styles.css .loading-screen.leaving)
const REVEAL_TITLE = 'Two palettes, one feeling.';
const REVEAL_SUB = 'Let’s see whose art reached out to yours too.';
const TRAIL = 10; // how many faint copies make the trail behind each palette

// the wait screen before "The feeling is mutual": a slow dance.
// Your palette (warm) and their palette (cool) turn around one middle point and come closer,
// each with a fading trail. When they touch, each color spreads out softly around them, and then it all fades out.
function likedBack() {
  const title = el('h1', { class: 'loading-title' });
  const sub = el('p', { class: 'loading-sub' });
  setTimeout(() => { title.textContent = REVEAL_TITLE; sub.textContent = REVEAL_SUB; }, 50); // filled a moment later so screen readers read it
  const pair = () => [el('span', { class: 'pal mine' }), el('span', { class: 'pal theirs' })];
  const trail = [];
  for (let k = TRAIL; k >= 1; k--) trail.push(el('span', { class: 'orbit ghost', style: `--k: ${k}` }, ...pair())); // the faintest copy goes at the back
  return el('div', { class: 'screen loading-screen' },
    el('div', { class: 'loading-stage meet-stage', 'aria-hidden': 'true' },
      ...trail,
      el('span', { class: 'orbit' }, el('span', { class: 'bloom mine' }), el('span', { class: 'bloom theirs' }), ...pair())),
    el('div', { class: 'loading-words', role: 'status', 'aria-live': 'polite' }, title, sub));
}

export function render(root, { go, isCurrent }) {
  const matches = state.matches;
  let picked = state.asked.filter((id) => matches.some((m) => m.id === id));

  const cards = matches.map((person) => {
    const art = el('div', { class: 'pick-art' });
    const check = el('span', { class: 'pick-check', innerHTML: ICONS.check });
    const card = el('button', {
      type: 'button', class: 'pick-card',
      onclick: () => {
        picked = picked.includes(person.id) ? picked.filter((id) => id !== person.id) : [...picked, person.id];
        save({ asked: picked });
        drawPicks();
      },
    },
    el('div', { class: 'pick-frame' }, art, check),
    el('b', { class: 'pick-name' }, person.name),
    el('span', { class: 'pick-sim' }, `${person.similarity}% similar`),
    el('span', { class: 'tag-text pick-tags' }, person.tags.join(' ')));
    return { person, card, art };
  });

  const confirmButton = button('Confirm Match Requests', () => confirm());

  // shows which cards are picked, and how many on the button line
  function drawPicks() {
    for (const { person, card } of cards) {
      const on = picked.includes(person.id);
      card.classList.toggle('on', on);
      card.setAttribute('aria-pressed', String(on));
      card.setAttribute('aria-label', `${person.name}, ${person.similarity}% similar. ${on ? 'Picked' : 'Not picked'}`);
    }
    countLine.textContent = picked.length ? `${picked.length} picked` : 'No one picked yet';
  }

  const countLine = el('p', { class: 'pick-count', 'aria-live': 'polite' });

  root.append(page({
    // back goes to the last person on Today's Palet
    top: [el('button', { class: 'back', 'aria-label': 'Back to Today’s Palet', onclick: () => go('firstMatch', { matchIndex: matches.length - 1 }) }, backIcon())],
    body: [
      el('div', { class: 'title-block' },
        el('h1', { class: 'display' }, 'Your picks today'),
        el('p', { class: 'sub' }, 'Tap an art to pick or unpick someone. Your match requests go only to the people you pick.')),
      el('div', { class: 'pick-grid' }, ...cards.map((c) => c.card)),
    ],
    actions: [countLine, confirmButton],
    className: 'review-screen',
  }));
  drawPicks();

  // the art is shown still (not moving), so six of them on one screen stay light and calm.
  // They are the ready-made still pictures, so they show at once
  for (const { person, art } of cards) showStill(art, person.analysis, person.id);

  async function confirm() {
    if (!picked.length) {
      confirmSheet({
        title: 'Finish without asking?',
        lines: ['That’s completely fine. Nobody is told, and you can stop here for today.'],
        cancel: 'Keep Looking',
        ok: 'Finish for Today',
        onOk: () => go('end'),
      });
      return;
    }
    // chat requests to people who are no longer picked are dropped, so the next screen shows only the new picks
    save({ asked: picked, chatRequests: state.chatRequests.filter((id) => picked.includes(id)) });
    // In the prototype, every persona the user asks always asks back.
    const waitScreen = likedBack();
    root.replaceChildren(waitScreen);
    // the AI writes each person's profile points while the wait screen plays
    preparePoints(matches.filter((m) => picked.includes(m.id)).map((m) => m.id));
    // their first photos are loaded while the wait screen plays, so the next list shows them at once.
    // If the phone is slow, the wait screen waits for them, but never more than 2 seconds longer
    const photos = loadPersonas().then((all) => {
      const people = all.filter((p) => picked.includes(p.id));
      const firsts = preloadPhotos(people.map((p) => p.photos[0]));
      firsts.then(() => preloadPhotos(people.flatMap((p) => p.photos.slice(1)))); // the rest, for the profiles
      return firsts;
    }).catch(() => {});
    await Promise.all([wait(REVEAL_MS - FADE_MS), Promise.race([photos, wait(REVEAL_MS - FADE_MS + 2000)])]);
    waitScreen.classList.add('leaving');
    await wait(FADE_MS);
    if (isCurrent()) go('secondMatch', { mutual: matches.filter((m) => picked.includes(m.id)).map((m) => m.id), viewing: null });
  }
}

// Moves between screens. The current step is saved, so a refresh brings you back to the same screen.
import { state, save, startOver, EDIT_LINK } from './state.js';
import { clearArt } from './art.js';
import { el, phone } from './ui.js';
import * as welcome from './screens/welcome.js';
import * as profile from './screens/profile.js';
import * as filters from './screens/filters.js';
import * as photos from './screens/photos.js';
import * as journal from './screens/journal.js';
import * as making from './screens/making.js';
import * as firstMatch from './screens/firstMatch.js';
import * as review from './screens/review.js';
import * as secondMatch from './screens/secondMatch.js';
import * as chat from './screens/chat.js';
import * as end from './screens/end.js';
import { me, myProfile, preferences } from './screens/me.js';
import { editStart } from './dev/editStart.js';
import { showFinalScreen } from './finalScreen.js';
import { REVEAL_LINK, revealOnly } from './dev/revealOnly.js';

// when the app goes into the background (the app switcher picture), other people's photos, profile and journal
// are blurred (styles.css .covered), so they can't be seen there
document.addEventListener('visibilitychange', () => document.body.classList.toggle('covered', document.hidden));

const SCREENS = { welcome, profile, filters, photos, journal, making, firstMatch, review, secondMatch, chat, end, me, myProfile, preferences };
const root = document.getElementById('app');
let renderCount = 0;

function show() {
  clearArt();
  // pop-ups of the old screen go away too: sheets and a profile opened over the chat
  document.querySelectorAll('.sheet-backdrop, .profile-overlay').forEach((node) => (node.close ? node.close() : node.remove()));
  root.replaceChildren();
  renderCount += 1;
  const thisRender = renderCount;
  window.scrollTo(0, 0);
  root.scrollTop = 0;
  const screen = SCREENS[state.step] ?? welcome;
  screen.render(root, { go, isCurrent: () => thisRender === renderCount });
}

function go(step, patch = {}) {
  // remember which screen the last screen was opened from, so its back button can go there
  if (step === 'end' && state.step !== 'end') {
    patch = { endFrom: { step: state.step, room: state.room ?? null, viewing: state.viewing ?? null }, ...patch };
  }
  save({ ...patch, step });
  show();
}

// Each time the app is opened, Palet starts fresh from the logo splash. A refresh in the same tab keeps the
// current screen. Reset on the last screen also starts again from the splash.
function startScreen() {
  if (sessionStorage.getItem('palet.splash')) return;
  startOver();
  sessionStorage.setItem('palet.splash', '1');
  splash();
}

// The splash plays when Palet opens. Tap it to skip.
function splash() {
  const node = el('div', { class: 'splash', role: 'img', 'aria-label': 'Palet' },
    el('span', { class: 'wash' }),
    el('span', { class: 'blob b1' }), el('span', { class: 'blob b2' }),
    el('span', { class: 'dot d1' }), el('span', { class: 'dot d2' }),
    el('div', { class: 'mark' },
      el('div', { class: 'word' }, 'Palet'),
      el('div', { class: 'tag' }, 'Two palettes, the art of us')));
  const done = () => node.remove();
  node.addEventListener('click', done);
  node.addEventListener('animationend', (event) => { if (event.target === node) done(); });
  phone().append(node);
}

// On a laptop, show the phone a little smaller than a real iPhone (90% of 390 x 844), never bigger, in the middle of the screen.
// If the window is too short, it first uses a slightly shorter phone shape (down to 390 x 720, like a smaller iPhone).
// Only then does it make the whole phone smaller, so it always fits with some space around it.
const PHONE_W = 390;
const PHONE_H_MAX = 844;
const PHONE_H_MIN = 720;
const ROOM = 24; // space left around the frame
const LAPTOP_SIZE = 0.9; // the phone on a laptop is 10% smaller than a real iPhone
// the same rule as in styles.css: a wide window, or a screen used with a mouse or trackpad
const LAPTOP = '(min-width: 700px), (hover: hover) and (pointer: fine)';
function fitPhone() {
  const box = phone();
  if (!window.matchMedia(LAPTOP).matches) {
    box.style.removeProperty('--fit');
    box.style.removeProperty('--app-h');
    return;
  }
  const freeH = window.innerHeight - ROOM;
  const freeW = window.innerWidth - ROOM;
  const scale = Math.min(freeH / PHONE_H_MIN, freeW / PHONE_W, LAPTOP_SIZE); // never bigger than 90% of a real iPhone
  const height = Math.max(PHONE_H_MIN, Math.min(PHONE_H_MAX, freeH / scale));
  box.style.setProperty('--fit', String(scale));
  box.style.setProperty('--app-h', `${Math.round(height)}px`);
}
window.addEventListener('resize', fitPhone);
fitPhone();

// on a phone the keyboard covers the bottom of the screen, and the phone pushes the whole page up to show the
// reply box. That left an empty space under the reply box. So the chat screen is always made exactly as tall as
// the part of the screen you can see, and it moves with it. Only the messages scroll, never the page
function fitChatToKeyboard() {
  const chat = document.querySelector('.chat-screen');
  const view = window.visualViewport;
  if (!chat || !view) return;
  if (window.matchMedia(LAPTOP).matches) { chat.style.removeProperty('height'); chat.style.removeProperty('transform'); return; }
  chat.style.height = `${Math.round(view.height)}px`;
  chat.style.transform = view.offsetTop ? `translateY(${Math.round(view.offsetTop)}px)` : '';
}
window.visualViewport?.addEventListener('resize', fitChatToKeyboard);
window.visualViewport?.addEventListener('scroll', fitChatToKeyboard);
new MutationObserver(fitChatToKeyboard).observe(root, { childList: true });

// after the prototype has ended, a refresh shows the last screen again (with Reset)
function testEndedCheck() {
  if (state.testEnded) showFinalScreen();
}

if (REVEAL_LINK !== null) {
  // ?reveal=Name only plays the merged art surprise (revealOnly.js)
  revealOnly(root);
} else if (EDIT_LINK) {
  // the edit link skips the splash, and always starts before "Ask {name} to Chat"
  sessionStorage.setItem('palet.splash', '1');
  document.title = 'Palet (edit: from Ask to Chat)';
  // every back button goes back to the start instead of the screen before
  document.addEventListener('click', (event) => {
    // (the back buttons inside Me keep working as usual, so Me can be checked here too)
    if (!event.target.closest('.back:not([data-own-back])')) return;
    event.preventDefault();
    event.stopPropagation();
    editStart().then(show);
  }, true);
  // a refresh stays on the screen it was on. Only the very first visit (nothing saved yet) starts fresh
  if (!state.mutual?.length) await editStart();
  // a refresh in a chat room starts it again from just after it opened: Palet types its message again and the
  // other person is typing again. The art surprise and Palet's first line are kept, so they are not made again
  else if (state.step === 'chat') {
    const rooms = Object.fromEntries(Object.entries(state.rooms ?? {}).map(([id, room]) =>
      [id, { revealed: room.revealed, opening: room.opening, question: room.question, category: room.category }]));
    save({ rooms });
  }
  // on the edit link the last screen can be seen again: a refresh goes back into the chat instead
  if (state.testEnded) save({ testEnded: false });
  show();
} else {
  startScreen();
  show();
  testEndedCheck();
}

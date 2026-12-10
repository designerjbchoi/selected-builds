// The end of the Palet prototype.
// After the other person's first message in the chat, the user can keep writing for 20 seconds (chat.js).
// Then this last screen shows: a thank-you in Palet's colors, on warm paper like the art's paper, with Reset.
// Reset clears everything this prototype saved on the phone and starts again from the logo splash.
import { state, save, resetParticipant } from './state.js';
import { el, phone, button } from './ui.js';

// shows the last screen once the demo is over, either 20 seconds after the other person's first message
// or when the user has unmatched everyone
export function finishPrototype() {
  if (document.querySelector('.final-end')) return;
  save({ testEnded: true }); // a refresh now opens this last screen again
  showFinalScreen();
}

// the last screen itself (also shown after a refresh once the prototype has ended)
export function showFinalScreen() {
  if (document.querySelector('.final-end')) return;
  const reset = button('Reset', resetParticipant);
  const node = el('div', { class: 'final-end', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'final-end-title', tabIndex: -1 },
    // soft washes of the three brand colors coming in from the corners
    el('span', { class: 'wash w1', 'aria-hidden': 'true' }), el('span', { class: 'wash w2', 'aria-hidden': 'true' }),
    el('span', { class: 'wash w3', 'aria-hidden': 'true' }),
    el('div', { class: 'final-logo' }, el('div', { class: 'final-word' }, 'Palet'), el('div', { class: 'final-tag' }, 'Two palettes, the art of us')),
    el('div', { class: 'final-body', role: 'status', 'aria-live': 'polite' },
      el('h1', { id: 'final-end-title' }, 'Thank you!'),
      el('p', {}, 'That’s the end of the Palet demo.')),
    reset);
  phone().append(node);
  // the screen itself takes the focus, not Reset: it can open while the user is typing in the chat, and an Enter
  // meant for a message pressed Reset and cleared everything. Tab still reaches Reset
  node.focus();
}

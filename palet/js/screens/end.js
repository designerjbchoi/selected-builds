// The end of the day when the user chose nobody on Your picks today.
import { state, resetParticipant } from '../state.js';
import { el, page, button, backIcon } from '../ui.js';

export function render(root, { go }) {
  // back goes to the screen this one was opened from (a chat, The feeling is mutual, or Your picks today)
  const from = state.endFrom ?? { step: 'chat', room: null, viewing: null };
  root.append(page({
    top: [el('button', { class: 'back', 'aria-label': 'Back', onclick: () => go(from.step, { room: from.room, viewing: from.viewing }) }, backIcon())],
    body: [el('div', { class: 'center' },
      el('p', { class: 'logo end-logo' }, 'Palet'),
      el('h1', { class: 'display' }, 'That’s all for today'),
      el('p', { class: 'sub' }, 'Stopping here is a perfectly good choice. Thanks for writing.'))],
    actions: [button('Start Over', resetParticipant, 'secondary')],
  }));
}

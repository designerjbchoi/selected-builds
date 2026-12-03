// Your photos: up to four selfies, taken with the camera inside the app.
// The photo library is never opened. Photos are taken in the app.
// Photos are made smaller and kept only on this phone.
import { state, save } from '../state.js';
import { el, page, button, backIcon } from '../ui.js';
import { photoGrid } from '../profileParts.js';

export function render(root, { go }) {
  // a photo can be tapped to take it again. Every change is saved right away
  const grid = photoGrid(() => state.photos, (photos) => save({ photos }), { retake: true });

  root.append(page({
    top: [el('button', { class: 'back', 'aria-label': 'Back', onclick: () => go('filters') }, backIcon())],
    body: [
      el('div', { class: 'title-block' },
        el('h1', { class: 'display' }, 'Add your photos'),
        // the same kind of short line under the title as on the "Who you want to meet" screen
        el('p', { class: 'sub' }, 'You can skip this if you’d rather not add photos.')),
      grid,
    ],
    actions: [
      button('Skip', () => go('journal'), 'secondary'),
      button('Continue', () => go('journal')),
    ],
    className: 'photo-screen',
  }));
}

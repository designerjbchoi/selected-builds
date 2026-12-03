// Who you want to meet: Show Me, age range, and the other filters with a "dealbreaker" box.
import { state, save } from '../state.js';
import { el, page, button, backIcon } from '../ui.js';
import { preferenceFields } from '../profileParts.js';

export function render(root, { go }) {
  // every change is saved right away
  const { list, ageRangeOk } = preferenceFields(() => state.filters, (patch) => save({ filters: { ...state.filters, ...patch } }));

  root.append(page({
    top: [el('button', { class: 'back', 'aria-label': 'Back', onclick: () => go('profile') }, backIcon())],
    body: [
      el('div', { class: 'title-block' },
        el('h1', { class: 'display' }, 'Who you want to meet'),
        // every question on this screen can be left empty, so one short note under the title is enough
        el('p', { class: 'sub' }, 'Skip anything you don’t have a preference for.')),
      ...list,
    ],
    actions: [button('Continue', () => { if (ageRangeOk()) go('photos'); })],
  }));
}

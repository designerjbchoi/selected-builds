// About you: the basic profile. Everything fits on one screen, and it is saved as you go.
import { state, save } from '../state.js';
import { el, page, button, backIcon } from '../ui.js';
import { aboutYouFields, aboutYouProblems, showProblems } from '../profileParts.js';

export function render(root, { go }) {
  const { fields, list } = aboutYouFields(state.profile, (key, value) => save({ profile: { ...state.profile, [key]: value } }));

  const next = () => {
    const first = showProblems(fields, aboutYouProblems(state.profile, true));
    if (first) return first.scrollIntoView({ behavior: 'smooth', block: 'center' });
    go('filters');
  };

  root.append(page({
    top: [el('button', { class: 'back', 'aria-label': 'Back', onclick: () => go('welcome') }, backIcon())],
    body: [el('div', { class: 'title-block' }, el('h1', { class: 'display' }, 'About you')), ...list],
    actions: [button('Continue', next)],
  }));
}

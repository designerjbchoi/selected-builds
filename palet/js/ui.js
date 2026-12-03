// Small helpers that build the same pieces on every screen: the page, chips, buttons and sheets.
import { el } from './util.js';

export { el };

// A screen: an optional top bar, a scrolling body, and a bar at the bottom for the main buttons.
// The bottom bar stays in view, so the main button is always easy to reach.
export function page({ top = null, body = [], actions = [], className = '' }) {
  return el('div', { class: `screen ${className}` },
    top ? el('header', { class: 'topbar' }, ...[].concat(top)) : null,
    el('div', { class: 'body' }, ...body),
    actions.length ? el('footer', { class: 'actions' }, ...actions) : null,
  );
}

// a small icon drawn with SVG. markup is what goes inside the 24 x 24 box
export function svgIcon(markup, className = '') {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  if (className) svg.setAttribute('class', className);
  svg.innerHTML = markup;
  return svg;
}

// the same kind of icon as text, for places that set innerHTML (the ✕ on a photo, the fold arrow, the check mark)
export const ICONS = {
  cross: '<svg viewBox="0 0 24 24" width="12" height="12" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" fill="none"/></svg>',
  chevron: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10l5 5 5-5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  check: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12.5l4 4 8-9" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
};

// the arrow inside every back button. It is drawn as one line with round ends and a round corner,
// and it sits in the exact middle of the circle (a text "‹" sat a little off the middle)
export const backIcon = () => svgIcon('<path d="M15 5.5L8.5 12L15 18.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>');

// a simple download icon: an arrow going down into a tray
export const downloadIcon = () => svgIcon('<path d="M12 4.5v10M7.5 10.5L12 15l4.5-4.5M5 17.5v1.5a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-1.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>');

// a simple close icon: an ×
export const closeIcon = () => svgIcon('<path d="M6.5 6.5l11 11M17.5 6.5l-11 11" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>');

// the arrow that points right on a row you can open: the back arrow turned around,
// drawn the same way (one line with round ends and a round corner), instead of a text "›"
export const nextIcon = () => svgIcon('<path d="M9 5.5L15.5 12L9 18.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>', 'next-icon');

export function button(label, onclick, kind = 'primary', extra = {}) {
  return el('button', { type: 'button', class: `btn ${kind}`, onclick, ...extra }, label);
}

// a new id for linking a label or a hint to its box (screen readers read them together)
let lastId = 0;
export const newId = (name) => { lastId += 1; return `${name}-${lastId}`; };

// A row of choice chips. "many" lets the user pick more than one.
// "clearable" (only for one choice) lets the user tap the picked chip again to pick nothing.
export function chips(options, picked, onChange, { many = false, label = '', clearable = false } = {}) {
  // each chip is a button that is on or off (aria-pressed), so the row is a plain group, also when only one can be picked
  const group = el('div', { class: 'chips', role: 'group', 'aria-label': label });
  const draw = () => {
    group.replaceChildren(...options.map(([value, text]) => {
      const on = many ? picked.includes(value) : picked === value;
      return el('button', {
        type: 'button', class: `chip${on ? ' on' : ''}`, 'aria-pressed': String(on),
        onclick: () => {
          if (many) picked = on ? picked.filter((v) => v !== value) : [...picked, value];
          else picked = on && clearable ? '' : value;
          onChange(picked);
          draw();
        },
      }, text); // no check mark: picking only fills the chip, so its size never changes and nothing jumps to the next line
    }));
  };
  draw();
  return group;
}

// A labeled field: the label, an optional hint, the control, and a place for an error message.
// A text box is linked to its label, hint and error, so a screen reader says all of them when the box is reached
export function field(labelText, control, hint = null) {
  const label = el('label', { class: 'label', id: newId('label') }, labelText);
  const hintNode = hint ? el('p', { class: 'hint', id: newId('hint') }, hint) : null;
  const error = el('p', { class: 'field-error', role: 'alert', id: newId('error') });
  if (['INPUT', 'TEXTAREA', 'SELECT'].includes(control.tagName)) {
    control.id ||= newId('box');
    label.htmlFor = control.id;
    control.setAttribute('aria-describedby', [hintNode?.id, error.id].filter(Boolean).join(' '));
  } else {
    control.setAttribute('aria-labelledby', label.id); // a row of chips: its name is the label above it
  }
  const wrap = el('div', { class: 'field' }, label, hintNode, control, error);
  wrap.showError = (text) => { error.textContent = text ? `⚠ ${text}` : ''; };
  return wrap;
}

// A short message that shows for a moment above the bottom of the screen, then fades away.
export function toast(text) {
  document.querySelectorAll('.toast').forEach((node) => node.remove());
  const node = el('div', { class: 'toast', role: 'status', 'aria-live': 'polite' }, text);
  phone().append(node);
  setTimeout(() => node.classList.add('away'), 2200);
  setTimeout(() => node.remove(), 2700);
}

// A sheet that slides up from the bottom. Returns a function that closes it.
// Its title names it for screen readers, Tab stays inside it while it is open,
// and when it closes, the keyboard goes back to the button that opened it
export function sheet(content, { onClose = null } = {}) {
  const opener = document.activeElement;
  const backdrop = el('div', { class: 'sheet-backdrop' });
  const box = el('div', { class: 'sheet', role: 'dialog', 'aria-modal': 'true' }, ...content);
  const heading = box.querySelector('h2');
  if (heading) {
    heading.id ||= newId('sheet-title');
    box.setAttribute('aria-labelledby', heading.id);
  }
  const close = () => {
    backdrop.remove();
    document.removeEventListener('keydown', onKey);
    if (onClose) onClose();
    if (opener?.isConnected && !document.querySelector('.sheet-backdrop')) opener.focus({ preventScroll: true });
  };
  const onKey = (event) => {
    if (event.key === 'Escape') close();
    if (event.key !== 'Tab' || !backdrop.isConnected) return;
    // Tab past the last button goes back to the first one (and Shift+Tab the other way)
    const stops = [...box.querySelectorAll('button:not([disabled]), input:not([disabled]), textarea, a[href]')].filter((n) => n.tabIndex !== -1);
    if (!stops.length) return;
    const first = stops[0], last = stops[stops.length - 1];
    if (event.shiftKey && (document.activeElement === first || !box.contains(document.activeElement))) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && (document.activeElement === last || !box.contains(document.activeElement))) { event.preventDefault(); first.focus(); }
  };
  backdrop.close = close; // a screen change closes it the same way (main.js)
  backdrop.addEventListener('click', (event) => { if (event.target === backdrop) close(); });
  document.addEventListener('keydown', onKey);
  backdrop.append(box);
  phone().append(backdrop);
  box.querySelector('button')?.focus();
  return close;
}

// a sheet that asks "are you sure?": a title, a line or two, and two buttons. The main button is the last one.
// lines: text for each line under the title, or an element for a line with its own look
export function confirmSheet({ title: heading, lines = [], cancel, ok, onOk }) {
  let close = null;
  close = sheet([
    el('h2', {}, heading),
    ...lines.map((line) => (typeof line === 'string' ? el('p', { class: 'muted' }, line) : line)),
    el('div', { class: 'row' }, button(cancel, () => close(), 'secondary'), button(ok, () => { close(); onOk(); })),
  ]);
  return close;
}

export function progress(stepNumber, total) {
  return el('div', { class: 'progress', 'aria-label': `Step ${stepNumber} of ${total}` },
    ...Array.from({ length: total }, (_, i) => el('span', { class: i < stepNumber ? 'done' : '' })));
}

export function wordCount(text) {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

export const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// The box the app lives in. Pop-ups go inside it, so on a laptop they stay inside the phone frame.
export const phone = () => document.getElementById('phone');

// Where the phone box is on the page, and how much it is shrunk to fit a small laptop window.
// The size of a box as the app laid it out, before the laptop frame zooms it.
// Art is drawn at this size, because the frame then zooms the drawing together with its box.
export const layoutSize = (node) => ({ width: node.offsetWidth, height: node.offsetHeight });

export function phoneBox() {
  const rect = phone().getBoundingClientRect();
  return { rect, scale: rect.width / phone().offsetWidth || 1 };
}

// "83% similar  What does this mean?": "83% similar" in aqua (the main part), and a small quiet text button that opens
// the popup explaining what "similar" means. Used on the decision card and on the profile, so both are the same
export function similarLine(similarity) {
  return el('p', { class: 'sim' }, el('b', {}, `${similarity}%`), ' similar',
    button('What does this mean?', explainSimilar, 'text'));
}

export function explainSimilar() {
  let close = null;
  close = sheet([
    el('h2', { class: 'similar-title' }, 'What “similar” means'),
    // this popup is mostly reading, so its words are cream (the main text color), not the dimmer muted color
    el('p', {}, 'It shows how much your answers have in common across personality, values, hobbies, tastes, daily life and future plans. Being alike doesn’t always mean being right for each other, so treat it as a hint.'),
    button('Got It', () => close()),
  ]);
}

// small line icons with round ends, drawn like the other icons (used in Me and in the chat)
const LINE_ICONS = {
  more: '<circle cx="5" cy="12" r="1.6" fill="currentColor"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/><circle cx="19" cy="12" r="1.6" fill="currentColor"/>',
  eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
  pencil: '<path d="M4 20h4L19 9l-4-4L4 16v4z"/><path d="M13.5 6.5l4 4"/>',
  sliders: '<path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/>',
  unmatch: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 1.2-.3 2.3-.8 3.3"/><path d="M15 16l5 5M20 16l-5 5"/>',
  lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
};
export function lineIcon(name, className = '') {
  return svgIcon(`<g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${LINE_ICONS[name]}</g>`, className);
}

// a short message after an action ("Profile saved", "You unmatched Zoe"), with bigger words.
// middle: where the middle of the message sits, in pixels from the top of the phone
export function bigNote(text, middle) {
  toast(text);
  const note = document.querySelector('.toast');
  if (!note) return;
  note.classList.add('big-toast');
  note.style.bottom = 'auto';
  note.style.top = `${Math.round(middle - note.offsetHeight / 2)}px`;
}

// runs fn just after the browser has shown the new screen. Drawing art takes a moment. A screen that draws its
// art this way changes at once when a button is pressed, and the art fills in right after. So a phone
// never shows a frozen screen while the art is made
export const afterPaint = (fn) => requestAnimationFrame(() => setTimeout(fn, 0));

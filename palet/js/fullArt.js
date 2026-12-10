// An artwork on the whole screen, moving. Two ways back: a round X at the top right, and Close at the bottom.
// Next to the X is the same stop button as on the art, so the art can be stopped and started here too.
// Used for their art on Today's Palet and for your own art on "Your art today", so both work the same way.
import { el, phone, button, svgIcon, afterPaint } from './ui.js';
import { drawArt, removeSketch, showStill, motionToggle, pauseArtIn } from './art.js';

// the magnifier: a round light button with a magnifying glass, left of the stop button on the art
const zoomIcon = () => svgIcon('<circle cx="10.5" cy="10.5" r="6" fill="none" stroke="#13110b" stroke-width="2.4"/><path d="M15 15l5 5" stroke="#13110b" stroke-width="2.6" stroke-linecap="round"/>');
const crossIcon = () => svgIcon('<path d="M6 6l12 12M18 6L6 18" stroke="#13110b" stroke-width="2.6" stroke-linecap="round"/>');

export function zoomButton(label, analysis, seed) {
  return el('button', { type: 'button', class: 'art-zoom', 'aria-label': `See ${label} on the whole screen`,
    onclick: (event) => openFullArt(label, analysis, seed, event.currentTarget.parentElement) }, zoomIcon());
}

// card: where the art is now. Its art stops behind the view, and the view goes on from the same picture
// (making it start again from its first picture looked like a stop and a rush)
export function openFullArt(label, analysis, seed, card) {
  const opener = document.activeElement; // the keyboard goes back here when the view closes
  const small = card ? pauseArtIn(card) : null;
  const box = el('div', { class: 'full-art-box', role: 'img', 'aria-label': label });
  const cross = el('button', { type: 'button', class: 'full-art-close', 'aria-label': 'Close' }, crossIcon());
  let sketch = null;
  let closing = false;
  const view = el('div', { class: 'full-art', role: 'dialog', 'aria-modal': 'true', 'aria-label': label }, box, motionToggle(), cross);
  const shut = () => {
    if (closing) return;
    closing = true;
    document.removeEventListener('keydown', onKey);
    view.classList.remove('in');
    setTimeout(() => { removeSketch(sketch); view.remove(); small?.resume(); }, 250);
    if (opener?.isConnected && opener !== document.body) opener.focus({ preventScroll: true });
  };
  // the same keys as a sheet: Escape closes it, and Tab stays inside it while it is open
  const onKey = (event) => {
    if (event.key === 'Escape') shut();
    if (event.key !== 'Tab') return;
    const stops = [...view.querySelectorAll('button')];
    const first = stops[0], last = stops[stops.length - 1];
    if (event.shiftKey && (document.activeElement === first || !view.contains(document.activeElement))) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && (document.activeElement === last || !view.contains(document.activeElement))) { event.preventDefault(); first.focus(); }
  };
  view.append(el('div', { class: 'full-art-actions' }, button('Close', shut, 'secondary')));
  cross.addEventListener('click', shut);
  document.addEventListener('keydown', onKey);
  phone().append(view);
  requestAnimationFrame(() => view.classList.add('in'));
  afterPaint(() => {
    if (small) small.showIn(box);
    else showStill(box, analysis, seed);
    sketch = drawArt(box, analysis, seed, { loop: true, from: small?.frame });
  });
  cross.focus();
}

// tapping the art itself opens it too (the magnifier and the stop button keep their own jobs)
export function tapToEnlarge(card, label, analysis, seed) {
  card.classList.add('tap-to-enlarge');
  card.addEventListener('click', (event) => {
    if (event.target.closest('button')) return;
    openFullArt(label, analysis, seed, card);
  });
}

// a round X at the top right of a sheet that has no button of its own
export function sheetCloseButton(close) {
  return el('button', { type: 'button', class: 'sheet-x', 'aria-label': 'Close', onclick: () => close() }, crossIcon());
}

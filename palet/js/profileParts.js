// Pieces that look the same in more than one place:
//   - parts of a profile: the photos, the details, the art box, the big art and the folded journal
//     (your own profile in Me, and other people's profiles on The feeling is mutual and in the chat)
//   - the boxes of "About you" and "Who you want to meet" (the first time, and again in Me)
import { el, field, chips, sheet, ICONS, newId } from './ui.js';
import { motionToggle, showStill, lendKeptArt, keepArtSoon } from './art.js';
import { takeSelfie } from './camera.js';
import { GENDERS, GOALS, YES_NO_UNSURE, YES_NO, SMOKING, SHOW_ME, FILTERS, QUESTION } from './content.js';

// the words the user sees for a saved value, for example 'unsure' -> 'Not sure'
export const nameOf = (list, value) => (list.find(([v]) => v === value) ?? [value, value])[1];

// ---------- parts of a profile ----------

// the photos with the bars at the top. Tap the left or right half to go back or forward
export function gallery(name, photos) {
  if (!photos.length) return el('div', { class: 'gallery empty' }, el('p', { class: 'muted' }, 'No photos yet'));
  let i = 0;
  const img = el('img', { alt: '' });
  const bars = el('div', { class: 'bars' });
  const paint = () => {
    img.src = photos[i];
    img.alt = `${name}, photo ${i + 1} of ${photos.length}`;
    bars.replaceChildren(...photos.map((_, j) => el('span', { class: j === i ? 'on' : '' })));
  };
  paint();
  return el('div', { class: 'gallery' }, img, bars,
    el('button', { class: 'prev', 'aria-label': 'Previous photo', onclick: () => { i = Math.max(0, i - 1); paint(); } }),
    el('button', { class: 'next', 'aria-label': 'Next photo', onclick: () => { i = Math.min(photos.length - 1, i + 1); paint(); } }));
}

// the details in two columns, always in the same order. extra: more [title, words] boxes at the end.
// "Has children" is 'yes' or 'no' for the user and true or false for the personas
export function facts(p, extra = []) {
  const children = typeof p.hasChildren === 'boolean' ? (p.hasChildren ? 'Yes' : 'No') : nameOf(YES_NO, p.hasChildren);
  const rows = [
    ['Gender', nameOf(GENDERS, p.gender)],
    ['Location', p.location || 'London'],
    ['Looking for', nameOf(GOALS, p.relationshipGoal)],
    ['Wants to get married', nameOf(YES_NO_UNSURE, p.wantsMarriage)],
    ['Has children', children],
    ['Wants children', nameOf(YES_NO_UNSURE, p.wantsChildren)],
    ['Smoking', nameOf(SMOKING, p.smokes)],
    ...extra,
  ];
  // a third value 'wide' makes that box fill the whole row (for a longer label)
  return el('dl', { class: 'facts' }, ...rows.map(([k, v, wide]) => el('div', wide ? { class: 'wide' } : {}, el('dt', {}, k), el('dd', {}, v || '–'))));
}

// a small box with someone's art (the ready-made still picture). Tap it to see it larger
// The moving art for the larger view is made a moment after the screen shows, so it moves at once when tapped
export function artThumbButton(label, analysis, seed, onclick) {
  const thumb = el('div', { class: 'thumb' });
  const box = el('button', { type: 'button', class: 'my-art-btn their-art-btn', onclick },
    thumb, el('div', {}, el('b', {}, label), el('span', {}, 'Tap to see it larger')));
  showStill(thumb, analysis, seed);
  keepArtSoon(box, analysis, seed);
  return box;
}

// someone's art, large and moving, in a sheet: the title, a short line, the hashtags, the art, then the buttons.
// buttons(close) makes the buttons at the bottom.
// The moving art is the one kept ahead of time (art.js), so it moves the moment the sheet opens
export function bigArtSheet({ title, sub = null, analysis, seed, buttons }) {
  const big = el('div', { class: 'big-art' });
  let close = null;
  let giveBack = null;
  close = sheet([
    el('h2', {}, title),
    sub ? el('p', { class: 'muted small' }, sub) : null,
    el('p', { class: 'small tag-text tag-line' }, analysis.tags.join(' ')),
    big,
    buttons(() => close()),
  ].filter(Boolean), { onClose: () => giveBack?.() });
  // the sheet shows first with the still picture (no empty, dark box on a phone), and the moving art takes over right after
  // the stop button is in its place from the start. Adding it a moment later made it fly in from the top right on an iPhone
  showStill(big, analysis, seed);
  big.append(motionToggle());
  giveBack = lendKeptArt(big, analysis, seed);
}

// a journal as [question, answer] pairs: today's question first, then each follow-up
export function journalPairs(journal) {
  return [[QUESTION, journal.main], ...(journal.followUps ?? []).map((f) => [f.question, f.answer])];
}

// a journal, folded until the user opens it. answers: [[question, answer], ...]
export function journalFold(answers, id, closedLabel, openLabel) {
  const label = el('span', {}, closedLabel);
  const inside = el('div', { class: 'journal-inside', id, hidden: true },
    ...answers.map(([q, a]) => el('div', { class: 'qa' }, el('h3', {}, q), el('p', {}, a))));
  const toggle = el('button', {
    type: 'button', class: 'journal-toggle', 'aria-expanded': 'false', 'aria-controls': id,
    onclick: () => {
      const open = inside.hidden;
      inside.hidden = !open;
      toggle.setAttribute('aria-expanded', String(open));
      label.textContent = open ? openLabel : closedLabel;
    },
  }, label, el('span', { class: 'chevron', innerHTML: ICONS.chevron }));
  return el('div', { class: 'journal-fold' }, toggle, inside);
}

// ---------- the four photo boxes ("Add your photos", and Edit in Me) ----------

export const MAX_PHOTOS = 4;

// the photo boxes. getPhotos() gives the photos now, setPhotos(list) keeps a new list.
// Every empty box opens the camera, so all four boxes show at once. ✕ removes a photo.
// retake: a photo can be tapped to take it again (on the photo screen)
export function photoGrid(getPhotos, setPhotos, { retake = false } = {}) {
  const grid = el('div', { class: 'photo-grid' });
  const draw = () => {
    const change = (list) => { setPhotos(list); draw(); };
    const slots = getPhotos().map((src, i) => {
      const img = el('img', { src, alt: `Your photo ${i + 1}` });
      return el('div', { class: 'photo-slot filled' },
        retake ? el('button', {
          type: 'button', class: 'retake', 'aria-label': `Take photo ${i + 1} again`,
          onclick: () => takeSelfie((photo) => change(getPhotos().map((p, j) => (j === i ? photo : p)))),
        }, img) : img,
        el('button', { type: 'button', class: 'remove', 'aria-label': `Remove photo ${i + 1}`, innerHTML: ICONS.cross, onclick: () => change(getPhotos().filter((_, j) => j !== i)) }));
    });
    for (let i = slots.length; i < MAX_PHOTOS; i++) {
      slots.push(el('button', {
        type: 'button', class: 'photo-slot',
        onclick: () => takeSelfie((photo) => change([...getPhotos(), photo].slice(0, MAX_PHOTOS))),
      }, el('span', { class: 'plus', 'aria-hidden': 'true' }, '+'), ' Add your photo'));
    }
    grid.replaceChildren(...slots);
  };
  draw();
  return grid;
}

// ---------- boxes for "About you" and "Who you want to meet" ----------

// "Location  London only for now"
export const locationNote = () => el('p', { class: 'small muted' }, el('b', { style: 'color:var(--color-label)' }, 'Location  '), 'London only for now');

// keeps only numbers in a box, at most 2 of them (the boxes for ages)
const twoDigits = (input) => { input.value = input.value.replace(/\D/g, '').slice(0, 2); return input.value; };

// the boxes of "About you". values: the profile to start from. onSet(key, value) runs on every change.
// Gives back the boxes one by one (to show an error under one) and the whole list in screen order
export function aboutYouFields(values, onSet) {
  const input = (key, extra) => el('input', { class: 'input', type: 'text', value: values[key], oninput: (e) => onSet(key, e.target.value), ...extra });
  const choice = (key, label, options) => field(label, chips(options, values[key], (v) => onSet(key, v), { label }));
  const fields = {
    name: field('Nickname', input('name', { maxLength: 20, autocomplete: 'off', placeholder: 'Your nickname' }), 'Please use a nickname, not your real name.'),
    // a plain text box that only takes numbers. A number box has tiny up and down arrows that are hard to tap.
    // inputMode 'numeric' still opens the number keypad on a phone.
    age: field('Age', input('age', {
      inputMode: 'numeric', pattern: '[0-9]*', autocomplete: 'off', placeholder: '18 or older',
      oninput: (e) => onSet('age', twoDigits(e.target)),
    })),
    gender: choice('gender', 'I am', GENDERS),
    relationshipGoal: choice('relationshipGoal', 'Looking for', GOALS),
    wantsMarriage: choice('wantsMarriage', 'Want to get married', YES_NO_UNSURE),
    hasChildren: choice('hasChildren', 'Have children', YES_NO),
    wantsChildren: choice('wantsChildren', 'Want children', YES_NO_UNSURE),
    smokes: choice('smokes', 'Smoking', SMOKING),
    motto: field('Your life motto', input('motto', { maxLength: 80, placeholder: 'One line about you' })),
  };
  const list = [
    fields.name,
    fields.age, // the age sits under the nickname, each on its own line
    fields.gender,
    locationNote(),
    el('div', { class: 'group' }, el('p', { class: 'group-title' }, 'Lifestyle & plans'),
      fields.relationshipGoal, fields.wantsMarriage, fields.hasChildren, fields.wantsChildren, fields.smokes),
    fields.motto,
  ];
  return { fields, list };
}

// what is missing in "About you", box by box in screen order (false when the box is fine).
// withChoices: also ask for every choice (the first time). Me only checks the boxes you type in
export function aboutYouProblems(q, withChoices) {
  const choose = (key) => (withChoices ? { [key]: !q[key] && 'Please choose one.' } : {});
  return {
    name: !q.name.trim() && 'Please add a nickname.',
    age: !(Number(q.age) >= 18) && 'Palet is for people aged 18 or older.',
    ...choose('gender'), ...choose('relationshipGoal'), ...choose('wantsMarriage'),
    ...choose('hasChildren'), ...choose('wantsChildren'), ...choose('smokes'),
    motto: !q.motto.trim() && 'Please write one line.',
  };
}

// shows each problem under its box (and clears the others). Gives back the first box with a problem, or null
export function showProblems(fields, problems) {
  let first = null;
  for (const [key, problem] of Object.entries(problems)) {
    fields[key].showError(problem || '');
    if (problem && !first) first = fields[key];
  }
  return first;
}

// the boxes of "Who you want to meet": Show me, the age range, and each filter with a dealbreaker box.
// get() gives the filters as they are now, set(patch) changes some of them
export function preferenceFields(get, set) {
  const f = get();
  // Show me is optional too. Leaving it empty means "show me everyone" (see matching.js).
  const showMe = field('Show me', chips(SHOW_ME, f.interestedIn, (v) => set({ interestedIn: v }), { many: true, label: 'Show me' }));
  // the age error is read out by screen readers as soon as it shows (role alert), like the errors on "About you"
  const ageError = el('p', { class: 'field-error', role: 'alert', id: newId('error') });
  // the age range is optional, so an empty box is kept as null (no limit), not as 0
  const ageInput = (key, placeholder) => el('input', {
    class: 'input', type: 'text', inputMode: 'numeric', pattern: '[0-9]*', autocomplete: 'off', value: f[key] ?? '', placeholder,
    'aria-label': key === 'ageMin' ? 'Youngest age' : 'Oldest age', 'aria-describedby': ageError.id,
    oninput: (e) => { const digits = twoDigits(e.target); set({ [key]: digits ? Number(digits) : null }); ageBox.refresh(hasAge()); },
  });
  const hasAge = () => get().ageMin != null || get().ageMax != null;
  // a dealbreaker box only works after something is chosen above it. With nothing chosen there is nothing to filter
  // people by, so the box is grayed out and can't be checked. Choosing something turns it on. Clearing the
  // choice turns it off again and unchecks it. refresh(hasChoice) is called whenever the choice above changes.
  // When the boxes are first drawn, only the box on the screen changes, not what is kept: so opening Preferences
  // and leaving without changing anything never asks to save. Once something is chosen, what is kept follows the box
  const dealbreaker = (checked, onChange, hasChoice) => {
    const box = el('input', { type: 'checkbox', checked, onchange: (e) => onChange(e.target.checked) });
    const label = el('label', { class: 'check' }, box, 'This is a dealbreaker');
    label.refresh = (on, firstTime = false) => {
      box.disabled = !on;
      label.classList.toggle('off', !on);
      if (!on && box.checked) { box.checked = false; if (!firstTime) onChange(false); }
      else if (on && !firstTime) onChange(box.checked);
    };
    label.refresh(hasChoice, true);
    return label;
  };
  // each title names the boxes under it for screen readers (the title stays a label, so it looks and taps the same)
  const title = (text) => el('label', { class: 'label', id: newId('label') }, text);
  const ageTitle = title('Age range');
  const ageBox = dealbreaker(f.ageDealbreaker, (v) => set({ ageDealbreaker: v }), f.ageMin != null || f.ageMax != null);
  const ageField = el('div', { class: 'field' }, ageTitle,
    el('div', { class: 'row', role: 'group', 'aria-labelledby': ageTitle.id }, ageInput('ageMin', '18'), el('span', { class: 'muted', style: 'flex:none' }, 'to'), ageInput('ageMax', 'Any')),
    ageBox, ageError);
  // one answer only. Tap it again to have no preference. It is still kept as a list ([] or [one value]) for the matching code.
  const group = (rule) => {
    const ruleTitle = title(rule.label);
    const box = dealbreaker(f[rule.key].dealbreaker, (v) => set({ [rule.key]: { ...get()[rule.key], dealbreaker: v } }), f[rule.key].pick.length > 0);
    const row = chips(rule.options, f[rule.key].pick[0] ?? '', (v) => {
      set({ [rule.key]: { ...get()[rule.key], pick: v ? [v] : [] } });
      box.refresh(Boolean(v));
    }, { label: rule.label, clearable: true });
    row.setAttribute('aria-labelledby', ruleTitle.id);
    return el('div', { class: 'field' }, ruleTitle, row, box);
  };
  const list = [showMe, ageField, locationNote(), el('div', { class: 'group' }, ...FILTERS.map(group))];

  // the age range is optional. If it is filled in, the youngest age must be 18 or more and not bigger than the oldest.
  // Shows the problem under the age boxes and gives back false when the ages are wrong
  const ageRangeOk = () => {
    const now = get();
    const bad = (now.ageMin != null && now.ageMin < 18) || (now.ageMax ?? 99) < (now.ageMin ?? 18);
    ageError.textContent = bad ? '⚠ Please choose ages from 18, with the first number smaller.' : '';
    if (bad) ageField.scrollIntoView({ behavior: 'smooth', block: 'center' });
    return !bad;
  };
  return { list, ageRangeOk };
}

// Me: your own profile, like the profile tab in Hinge, Bumble and Tinder.
// It opens from your photo at the top right of Today's Palet, The feeling is mutual and Your conversations.
// Three screens live here:
//   me          your photo, name, motto and hashtags, and three rows to open
//   myProfile   Edit | Preview. Edit changes your photos, details and motto. Preview shows what others see
//               on Today's Palet and once it's mutual
//   preferences the same boxes as "Who you want to meet", to change later
// Changes are kept in a draft until Save. New preferences are only used for the next matches.
import { state, save } from '../state.js';
import { el, page, button, backIcon, nextIcon, sheet, phone, phoneBox, lineIcon, bigNote, downloadIcon, afterPaint, layoutSize } from '../ui.js';
import { drawArt, motionToggle, myArtFiles, isMotionPaused, showStill, prepareMovingArt, takeMovingArt, madeAheadSize, dropMovingArt } from '../art.js';
import { keepArtButton, saveLabel, saveArtSheet } from '../keepArt.js';
import {
  gallery, facts, artThumbButton, bigArtSheet, journalFold, journalPairs, photoGrid, aboutYouFields, aboutYouProblems, showProblems, preferenceFields,
} from '../profileParts.js';

const copy = (value) => JSON.parse(JSON.stringify(value));

// your photo in a small circle (or the first letter of your nickname when there is no photo)
function myPhoto() {
  return state.photos?.[0] ? el('img', { src: state.photos[0], alt: '' }) : el('span', { class: 'me-initial' }, (state.profile.name || '?')[0].toUpperCase());
}

// the small photo button at the top right. It remembers where it was opened, so back on Me goes there again
export function meButton(go) {
  return el('button', {
    type: 'button', class: 'me-btn', 'aria-label': 'Me: your profile and preferences',
    onclick: () => go('me', { meFrom: { step: state.step, room: state.room ?? null, viewing: state.viewing ?? null } }),
  }, myPhoto());
}

// a back button for these screens. In the edit link, other back buttons go back to its start. These do not
const backTo = (label, onclick) => {
  const node = el('button', { class: 'back', 'aria-label': label, onclick }, backIcon());
  node.setAttribute('data-own-back', '');
  return node;
};

// leaving with changes that are not saved yet: save them and go back (the main button), or throw them away
function askToSave(text, saveAndLeave, discard) {
  let close = null;
  close = sheet([
    el('h2', {}, 'Save your changes?'),
    el('p', { class: 'muted' }, text),
    el('div', { class: 'row' },
      button('Discard', () => { close(); discard(); }, 'secondary'),
      button('Save Changes', () => { close(); saveAndLeave(); })),
  ]);
}

// "Profile saved" back on Me, in the middle of the empty space under the menu
function savedOnMe(text) {
  const card = document.querySelector('.menu-card');
  if (!card) return;
  const { rect: box, scale } = phoneBox(); // the laptop frame is zoomed
  const below = (card.getBoundingClientRect().bottom - box.top) / scale;
  bigNote(text, (below + phone().offsetHeight) / 2);
}

// ---------- Me ----------
export const me = {
  render(root, { go }) {
    const p = state.profile;
    const from = state.meFrom ?? { step: 'chat', room: null, viewing: null };
    const row = (icon, title, hint, onclick) => el('button', { type: 'button', class: 'menu-row', onclick },
      lineIcon(icon, 'menu-icon'), el('span', { class: 'menu-text' }, el('b', {}, title), el('span', {}, hint)), nextIcon());
    root.append(page({
      className: 'me-screen',
      top: [backTo('Back', () => go(from.step, { room: from.room, viewing: from.viewing }))],
      body: [
        el('div', { class: 'me-head' }, myPhoto(),
          el('h1', { class: 'display' }, `${p.name}, ${p.age}`),
          p.motto ? el('p', { class: 'motto' }, `“${p.motto}”`) : null,
          state.analysis ? el('p', { class: 'small tag-text' }, state.analysis.tags.join(' ')) : null),
        el('div', { class: 'menu-card' },
          row('eye', 'Preview My Profile', 'See what others see at each step', () => go('myProfile', { meTab: 'preview', meStage: 1 })),
          row('pencil', 'Edit Profile', 'Photos, details and life motto', () => go('myProfile', { meTab: 'edit' })),
          row('sliders', 'Preferences', 'Who you want to meet and your dealbreakers', () => go('preferences'))),
      ],
    }));
    // While this menu shows (nothing moves here), the moving art for "Preview My Profile" is made ahead, held
    // still. Made when the preview opened, the art stood still for a moment on a phone and then started.
    // Its box is as wide as this menu, and 4:5 in shape
    afterPaint(() => setTimeout(() => {
      const menu = root.querySelector('.menu-card');
      if (!menu || !menu.isConnected || !state.analysis) return;
      const width = layoutSize(menu).width;
      prepareMovingArt(state.analysis, state.seed, width, Math.round((width * 5) / 4), previewArtName());
    }, 300));
  },
};

// the name of the moving art made ahead for the preview (art.js)
const previewArtName = () => `preview:${state.seed}`;

// ---------- My Profile: Edit | Preview ----------
// Every part is made once. Changing Edit/Preview or Today's Palet/Once it's mutual only shows one part and hides
// the others. So the switch answers at once, with no flash (making the whole screen again was slow on a phone)
export const myProfile = {
  render(root, { go, isCurrent }) {
    // the draft: what you change here, kept until Save Changes
    const draft = { profile: copy(state.profile), photos: [...(state.photos ?? [])] };
    let tab = state.meTab ?? 'edit';
    let stage = state.meStage ?? 1;
    const dirty = () => JSON.stringify(draft) !== JSON.stringify({ profile: state.profile, photos: state.photos ?? [] });
    const leave = () => (dirty() ? askToSave('You haven’t saved your changes yet.', () => saveChanges(), () => go('me')) : go('me'));

    // a switch made of two halves. pick(key) runs when a half is tapped
    const switcher = (className, label, options, pick) => {
      const box = el('div', { class: className, role: 'tablist', 'aria-label': label });
      box.buttons = options.map(([key, text]) => el('button', { type: 'button', role: 'tab', onclick: () => pick(key) }, text));
      box.buttons.forEach((b, i) => { b.dataset.key = String(options[i][0]); box.append(b); });
      box.mark = (key) => box.buttons.forEach((b) => b.setAttribute('aria-selected', String(b.dataset.key === String(key))));
      return box;
    };
    const mainSwitch = switcher('segmented', 'Edit or preview', [['edit', 'Edit'], ['preview', 'Preview']], (key) => { tab = key; show(true); });
    const stageSwitch = switcher('segmented small', 'Which step', [[1, 'Today’s Palet'], [2, 'Once it’s mutual']], (key) => { stage = Number(key); show(false); });

    // ----- Edit: the same boxes as "About you", with the four photo boxes at the top -----
    // the same photo boxes as the photo screen. Changes stay in the draft until Save Changes
    const grid = photoGrid(() => draft.photos, (photos) => { draft.photos = photos; });
    const { fields, list } = aboutYouFields(draft.profile, (key, value) => { draft.profile[key] = value; });
    const editPart = el('div', { class: 'tab-part' },
      el('div', { class: 'field' }, el('p', { class: 'label' }, 'Photos'), grid), // no note here, the same as the photo screen
      ...list);

    // ----- Preview, step 1: Today's Palet. The art, then the nickname and hashtags under it, then what stays hidden -----
    const art = el('div', { class: 'art' });
    const cardBox = el('div', { class: 'stage1-card' }, art);
    // a round download button next to the pause button, like the one at the top of the chat.
  // It opens the same small "Want to save?" sheet as the chat
    const saveIcon = el('button', { type: 'button', class: 'art-save', 'aria-label': 'Save your art', onclick: () => saveArtSheet('Want to save your art?', 'A still picture and a 10-second video.', 'Download My Art', () => myArtFiles(state.analysis, state.seed)) }, downloadIcon());
    const toggle = motionToggle();
    const nameNode = el('p', { class: 'stage1-name' });
    const stage1 = el('div', { class: 'tab-part' },
      // each line sits close to the thing it explains, with more room between the two pairs
      el('div', { class: 'preview-pair' }, el('p', { class: 'preview-note' }, 'Your art is the first thing they see.'), cardBox),
      el('div', { class: 'preview-pair' },
        el('p', { class: 'preview-note' }, 'Under your art, they also see your nickname, hashtags, how similar you two are and what you both wrote about.'),
        el('div', { class: 'stage1-info' }, nameNode, el('p', { class: 'small tag-text' }, state.analysis.tags.join(' ')))),
      // everything that stays hidden, named one by one (the same items as the profile)
      el('div', { class: 'hidden-box' },
        el('p', { class: 'hidden-line' }, lineIcon('lock'), el('b', {}, 'Hidden until you both pick each other')),
        el('p', { class: 'hidden-list' }, 'Photos, age, life motto, gender, location, relationship goal, marriage, children, smoking and your journal')));

    // ----- Preview, step 2: once it's mutual. Similarity and the points card are made for each person, so they are
    // not shown on your own profile. The photos and details follow the draft, so they are made again when shown -----
    const fromDraft = el('div', { class: 'tab-part' });
    const stage2 = el('div', { class: 'tab-part' },
      el('p', { class: 'preview-note' }, 'When you both pick each other, they see ', el('b', {}, 'everything below'), '. Your chat partner sees the same profile.'),
      fromDraft,
      // your art in a small box. Tap it to see it larger, and save it from there
      artThumbButton('Your art', state.analysis, state.seed, () => openMyArtLarge()),
      myJournalFold());
    const previewPart = el('div', { class: 'tab-part' }, stageSwitch, stage1, stage2);

    const screen = page({
      top: [backTo('Back to Me', leave), el('h2', { class: 'topbar-title' }, 'My Profile'), el('span', { class: 'topbar-space' })],
      body: [mainSwitch, editPart, previewPart],
      actions: [button('Save Changes', () => saveChanges())],
    });
    const footer = screen.querySelector('.actions');
    root.append(screen);

    // shows the chosen parts. The art only moves while it can be seen
    function show(toTop) {
      if (!isCurrent()) return;
      mainSwitch.mark(tab);
      stageSwitch.mark(stage);
      editPart.hidden = tab !== 'edit';
      previewPart.hidden = tab !== 'preview';
      // saving only happens on Edit. Preview is just for looking. The changes made on Edit stay while you look
      footer.style.display = tab === 'edit' ? '' : 'none';
      screen.classList.toggle('private-view', tab === 'preview');
      const showArt = tab === 'preview' && stage === 1;
      stage1.hidden = stage !== 1;
      stage2.hidden = stage !== 2;
      if (showArt) {
        nameNode.textContent = draft.profile.name || 'Your nickname';
        if (!art.sketch) {
          if (!art.firstChild) showStill(art, state.analysis, state.seed); // the still picture first, then it moves
          // the moving art made ahead on the Me screen, if it is the right size: it moves at once
          const { width, height } = layoutSize(art);
          const ahead = madeAheadSize(previewArtName());
          if (ahead && Math.abs(ahead.width - width) < 1 && Math.abs(ahead.height - height) < 1) {
            art.sketch = takeMovingArt(art, previewArtName());
            cardBox.append(saveIcon, toggle);
          } else if (ahead) dropMovingArt(previewArtName());
        }
        if (!art.sketch) {
          // the user may have switched away in this moment: then the art is made the next time it shows
          // (made while hidden, its box has no size, so the art would stay empty)
          afterPaint(() => {
            if (!isCurrent() || art.sketch || stage1.hidden || previewPart.hidden) return;
            art.sketch = drawArt(art, state.analysis, state.seed, { loop: true });
            cardBox.append(saveIcon, toggle);
          });
        } else if (!isMotionPaused()) art.sketch.loop();
      } else art.sketch?.noLoop();
      if (tab === 'preview' && stage === 2) {
        const q = draft.profile;
        fromDraft.replaceChildren(
          gallery(q.name, draft.photos),
          el('div', { class: 'profile-head' },
            el('h2', {}, `${q.name || 'Your nickname'}, ${q.age}`),
            el('p', { class: 'motto' }, `“${q.motto}”`),
            el('p', { class: 'small tag-text tag-line' }, state.analysis.tags.join(' '))),
          facts(q));
      }
      if (toTop) root.scrollTop = 0;
    }

    function saveChanges() {
      const first = showProblems(fields, aboutYouProblems(draft.profile, false));
      if (first) { tab = 'edit'; show(false); first.scrollIntoView({ block: 'center' }); return; }
      save({ profile: copy(draft.profile), photos: [...draft.photos] });
      go('me');
      savedOnMe('Profile saved');
    }

    show(true);
  },
};

// your art, large, with Close and a save button (a still picture and a 10-second video)
export function openMyArtLarge(title = 'Your art', sub = null) {
  const files = () => myArtFiles(state.analysis, state.seed); // made when the save button is tapped
  bigArtSheet({
    title, sub, analysis: state.analysis, seed: state.seed,
    // the main button is the last one, closest to the thumb
    buttons: (close) => el('div', { class: 'row' }, button('Close', close, 'secondary'),
      keepArtButton(saveLabel('Download My Art'), files, 'primary', { onDone: close })),
  });
}

// your journal, folded until you open it. It says which journal, because it changes every day
function myJournalFold() {
  return journalFold(journalPairs(state.journal),
    'my-journal', 'Read your journal for today’s matches', 'Hide your journal');
}

// ---------- Preferences ----------
export const preferences = {
  render(root, { go }) {
    const f = copy(state.filters);
    const dirty = () => JSON.stringify(f) !== JSON.stringify(state.filters);
    // changes stay in this copy until Save Preferences
    const { list, ageRangeOk } = preferenceFields(() => f, (patch) => Object.assign(f, patch));
    const leave = () => (dirty() ? askToSave('You haven’t saved your new preferences yet.', () => savePreferences(), () => go('me')) : go('me'));
    const savePreferences = () => {
      if (!ageRangeOk()) return;
      save({ filters: copy(f) }); // used from the next matches. Today's matches stay as they are
      go('me');
      savedOnMe('Preferences saved');
    };
    root.append(page({
      top: [backTo('Back to Me', leave)],
      body: [
        el('div', { class: 'title-block' }, el('h1', { class: 'display' }, 'Who you want to meet'),
          el('p', { class: 'sub' }, 'Skip anything you don’t have a preference for. New preferences are used from your next matches.')),
        ...list,
      ],
      actions: [button('Save Preferences', savePreferences)],
    }));
  },
};

// The second match: people who chose you too. Now you can see their photos, profile and journal,
// and ask as many of them to chat as you like, or no one.
import { state, save } from '../state.js';
import { prefersLessMotion } from '../util.js';
import { el, page, button, wait, backIcon, nextIcon, similarLine } from '../ui.js';
import { loadPersona } from '../personas.js';
import { gallery, facts, artThumbButton, bigArtSheet, journalFold, journalPairs } from '../profileParts.js';
import { sharedKeywords } from '../matching.js';
import { pointsFor, preparePoints } from '../points.js';
import { meButton } from './me.js';

// Privacy: other people's photos, profile and journal can't be selected, copied, dragged or saved here,
// and when the app goes into the background (the app switcher picture) the screen is blurred (main.js).
// This happens quietly, with no message about it.
export const guard = (screen) => {
  screen.addEventListener('contextmenu', (event) => event.preventDefault());
  screen.addEventListener('copy', (event) => event.preventDefault());
  screen.addEventListener('dragstart', (event) => event.preventDefault());
  return screen;
};

// the card with three friendly points from both journals, and a note at the end
function pointsCard(persona) {
  const labels = { shared: 'Something you share', different: 'A fun difference', ask: `Ask ${persona.name} about…` };
  const list = el('div', { class: 'points-list', 'aria-live': 'polite' },
    el('p', { class: 'thinking' }, el('span', { class: 'dots' }, el('span'), el('span'), el('span')), 'Reading both journals…'));
  pointsFor(persona).then((points) => {
    list.replaceChildren(...points.map((point) => el('div', { class: `point ${point.kind}` },
      el('p', { class: 'point-label' }, labels[point.kind]),
      el('p', { class: 'point-text' }, point.text))));
  });
  return el('section', { class: 'points-card' },
    el('h3', { class: 'points-title' }, 'Where you two might click'),
    el('p', { class: 'points-sub' }, 'Spotted in both of your journals.'),
    list,
    el('p', { class: 'points-note' }, 'Just a few sparks to get you talking. The rest is for you two to find out.'));
}

// a small box with their art (the same design as "Your art" on Today's Palet), in case the user
// wonders what this person's art looked like. Tap it to see it larger. The two artworks stay apart until the chat
function theirArt(persona) {
  return artThumbButton(`${persona.name}’s art`, persona.analysis, persona.id, () => bigArtSheet({
    title: `${persona.name}’s art`, sub: `Made from what ${persona.name} wrote.`, analysis: persona.analysis, seed: persona.id,
    buttons: (close) => button('Close', close, 'secondary'),
  }));
}

// The bird and the brush are soft, rounded shapes (only their outline, no details). Inside, a few big blurred
// spots of the brand colors melt into each other like watercolor, so the color flows instead of sitting in bands.
// The bird is mostly coral, cream and soft blue. The brush mostly aqua, soft blue and coral, so they look a little different.
const BIRD_BODY = 'M4 21 C6 19.5 9 18.8 11 18.2 C13 12.5 19 10.5 24 12.8 C29 15 34 16.8 41 17.6 C48 18.4 55 16.5 61 13.5 '
  + 'C62.5 12.8 63.4 14 62.6 15.4 C59.8 20.5 56 25 51.5 29.5 C46.5 36 38.5 39.5 30 39.5 C20.5 39.5 13 34.5 10.6 25.8 '
  + 'C8.6 24.8 6 23.4 4.2 22.6 C3.4 22.2 3.4 21.4 4 21 Z';
const BIRD_WING = 'M25 25.5 C29 15 37 7.5 46.5 8.2 C50.5 8.6 51.8 11.6 49.6 14.2 C44.5 19.8 36.5 24.4 25 25.5 Z';
const BIRD = `<svg viewBox="0 0 64 48" aria-hidden="true"><defs>
<filter id="birdSoft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="5"/></filter>
<clipPath id="birdBody"><path d="${BIRD_BODY}"/></clipPath><clipPath id="birdWing"><path d="${BIRD_WING}"/></clipPath></defs>
<g clip-path="url(#birdBody)"><rect width="64" height="48" fill="var(--brand-text)"/><g filter="url(#birdSoft)">
<circle cx="12" cy="20" r="12" fill="var(--brand-accent)"/><circle cx="52" cy="22" r="13" fill="var(--brand-primary)"/>
<circle cx="32" cy="40" r="11" fill="var(--splash-mid)"/><circle cx="40" cy="14" r="7" fill="var(--brand-secondary)"/></g></g>
<g class="wing" clip-path="url(#birdWing)"><rect width="64" height="48" fill="var(--brand-primary)"/><g filter="url(#birdSoft)">
<circle cx="30" cy="22" r="10" fill="var(--brand-text)"/><circle cx="46" cy="9" r="9" fill="var(--brand-secondary)"/></g></g></svg>`;
const BRUSH_SHAPE = 'M1.5 6.4 C1 5.6 1.6 5 2.6 4.9 C10 4.6 18 4.2 25 3.8 C28 3.6 30 3.2 32.5 3 C37.5 2.7 42 4.6 43.4 6.2 '
  + 'C42.2 7.6 37.8 9.4 32.6 9.2 C30 9.1 28 8.6 25 8.3 C18 7.9 10 7.5 2.6 7.3 C2 7.2 1.7 6.9 1.5 6.4 Z';
const BRUSH = `<svg viewBox="0 0 44 12" aria-hidden="true"><defs>
<filter id="brushSoft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="4"/></filter>
<clipPath id="brushShape"><path d="${BRUSH_SHAPE}"/></clipPath></defs>
<g clip-path="url(#brushShape)"><rect width="44" height="12" fill="var(--brand-primary)"/><g filter="url(#brushSoft)">
<circle cx="4" cy="6" r="9" fill="var(--brand-secondary)"/><circle cx="24" cy="6" r="8" fill="var(--brand-text)"/>
<circle cx="40" cy="6" r="8" fill="var(--brand-accent)"/></g></g></svg>`;

// where the beak is, for the bird at (x, y) turned by deg degrees, so the brush can sit right in it.
// The bird box is 72 x 54 and turns around its middle. The beak tip is at (66, 24.5) inside the box.
const BIRD_MIDDLE = { x: 36, y: 27 };
const BEAK = { x: 66, y: 24.5 };
const BRUSH_MIDDLE = { x: 22, y: 6 }; // the bird holds the brush in the middle
function beakAt(x, y, deg) {
  const a = (deg * Math.PI) / 180;
  const dx = BEAK.x - BIRD_MIDDLE.x, dy = BEAK.y - BIRD_MIDDLE.y;
  return { x: x + BIRD_MIDDLE.x + dx * Math.cos(a) - dy * Math.sin(a), y: y + BIRD_MIDDLE.y + dx * Math.sin(a) + dy * Math.cos(a) };
}

// the box the words of these elements really take up on the screen (a heading box is often wider than its text)
function textRect(nodes) {
  const rects = nodes.flatMap((node) => { const range = document.createRange(); range.selectNodeContents(node); return [...range.getClientRects()]; });
  return { left: Math.min(...rects.map((q) => q.left)), right: Math.max(...rects.map((q) => q.right)),
    top: Math.min(...rects.map((q) => q.top)), bottom: Math.max(...rects.map((q) => q.bottom)) };
}

// "Your request is with {name}": a little bird in the brand colors flies down from the top left, and the words appear with a small
// brush. Then the bird lands on the words, picks the brush up in its beak and flies away, and the screen fades out.
// About 3.3 seconds. People who ask for less motion just see the words for a moment.
async function requestSent(root, person, isCurrent) {
  const title = el('h1', { class: 'display' }, `Your request is with ${person.name}`);
  // "your chat room opens" starts on its own line, so the sentence never breaks in an odd place
  const sub = el('p', { class: 'sub' }, `As soon as ${person.name} says yes,`, el('br'), 'your chat room opens.');
  const bird = el('div', { class: 'sent-bird', innerHTML: BIRD });
  const brush = el('div', { class: 'sent-brush', innerHTML: BRUSH });
  const screen = page({ className: 'request-sent', body: [el('div', { class: 'center' }, title, sub)] });
  screen.append(bird, brush);
  root.replaceChildren(screen);
  if (prefersLessMotion()) {
    bird.remove();
    brush.remove();
    await wait(1500);
    return;
  }
  await new Promise((resolve) => requestAnimationFrame(resolve));
  // positions are measured inside the screen, so the bird lands right on the title on any phone size
  const box = screen.getBoundingClientRect();
  const scale = box.width / screen.offsetWidth || 1; // the laptop frame is zoomed
  // the box of the words themselves (the heading box is wider than its text)
  const t = textRect([title]);
  const x = (v) => (v - box.left) / scale;
  const y = (v) => (v - box.top) / scale;
  const right = x(t.right), top = y(t.top);
  const brushRest = { x: right - 44, y: top - 34 };   // the brush lies above the title, at its right end, with some room
  // the bird stands just left of the brush. It is placed so that its beak reaches the middle of the brush when it bends
  const BEND = { dx: 10, dy: 4, deg: -14 };
  const reach = beakAt(0, 0, BEND.deg);
  const perch = { x: brushRest.x + BRUSH_MIDDLE.x - reach.x - BEND.dx, y: brushRest.y + BRUSH_MIDDLE.y - reach.y - BEND.dy - 10 };
  const W = box.width / scale;
  const away = { x: W + 90, y: -120 };
  const ease = 'cubic-bezier(.35,.1,.25,1)';
  const opt = (duration, delay = 0) => ({ duration, delay, easing: ease, fill: 'both' });
  // 1. the bird flies down from the top left, flapping
  bird.classList.add('flying');
  bird.animate([
    { transform: `translate(-90px, -80px) rotate(8deg)` },
    { transform: `translate(${perch.x - 30}px, ${perch.y - 30}px) rotate(4deg)`, offset: 0.75 },
    { transform: `translate(${perch.x}px, ${perch.y}px) rotate(0deg)` },
  ], opt(1050));
  // 2. the words and the brush fade in where they are (the brush does not move until the bird takes it)
  title.animate([{ opacity: 0 }, { opacity: 1 }], opt(490, 280));
  sub.animate([{ opacity: 0 }, { opacity: 1 }], opt(490, 455));
  brush.animate([
    { transform: `translate(${brushRest.x}px, ${brushRest.y}px)`, opacity: 0 },
    { transform: `translate(${brushRest.x}px, ${brushRest.y}px)`, opacity: 1 },
  ], opt(490, 280));
  await wait(1050);
  if (!isCurrent()) return;
  // 3. it lands: the wings fold, the legs show, a small hop
  bird.classList.remove('flying');
  bird.classList.add('perched');
  bird.animate([
    { transform: `translate(${perch.x}px, ${perch.y}px)` },
    { transform: `translate(${perch.x}px, ${perch.y - 6}px)`, offset: 0.4 },
    { transform: `translate(${perch.x}px, ${perch.y}px)` },
    { transform: `translate(${perch.x + BEND.dx}px, ${perch.y + BEND.dy + 10}px) rotate(${BEND.deg}deg)` }, // bends down to the brush
  ], opt(600));
  await wait(600);
  if (!isCurrent()) return;
  // 4. it flies away with the brush in its beak, and the whole screen fades out
  bird.classList.remove('perched');
  bird.classList.add('flying');
  // the brush moves with the beak, keyframe by keyframe, so it stays in the bird's mouth
  const poses = [
    { x: perch.x + BEND.dx, y: perch.y + BEND.dy + 10, deg: BEND.deg, offset: 0 },
    { x: perch.x + 40, y: perch.y - 60, deg: -10, offset: 0.35 },
    { x: away.x, y: away.y, deg: -16, offset: 1 },
  ];
  bird.animate(poses.map((q) => ({ transform: `translate(${q.x}px, ${q.y}px) rotate(${q.deg}deg)`, offset: q.offset })), opt(800));
  brush.animate(poses.map((q) => {
    const m = beakAt(q.x, q.y, q.deg);
    return { transform: `translate(${m.x - BRUSH_MIDDLE.x}px, ${m.y - BRUSH_MIDDLE.y}px) rotate(${q.deg}deg)`, offset: q.offset };
  }), opt(800));
  screen.animate([{ opacity: 1 }, { opacity: 0 }], opt(455, 490));
  await wait(950);
}

// The celebration on "You and {name} matched!": round drops of the brand colors shoot up from the bottom
// left, the bottom middle and the bottom right, and spread evenly over the whole screen. They fall a little,
// then spread and soften like watercolor paint until they are gone. Where a drop passes over the words it turns
// see-through, so the words stay easy to read. It plays once in about 3.6 seconds, behind the words.
// People who ask for less motion don't see it.
// The drops are made once the screen is on the page, so each one can aim at a spot somewhere on the whole screen
function fireDrops(screen, fx, words) {
  const colors = ['var(--brand-accent)', 'var(--brand-secondary)', 'var(--brand-primary)', 'var(--brand-text)', 'var(--splash-mid)'];
  const W = screen.offsetWidth, H = screen.offsetHeight;
  const origins = [0.12, 0.5, 0.88];
  // the screen is split into a few big areas (4 across, 5 down) so no part stays empty. Inside each area the
  // drops land anywhere, a little over the edges too, so they never line up like a grid
  const cols = 4, rows = 5;
  for (let n = 0; n < 108; n++) {
    const from = origins[Math.floor(Math.random() * 3)];
    const cell = n % (cols * rows);
    const col = cell % cols, row = Math.floor(cell / cols);
    const tx = Math.min(W - 6, Math.max(6, ((col - 0.15 + Math.random() * 1.3) / cols) * W));
    const ty = Math.max(6, ((row - 0.15 + Math.random() * 1.3) / rows) * H * 0.88);
    const node = el('i');
    const set = (name, value) => node.style.setProperty(name, value);
    set('--ox', `${from * 100}%`);
    set('--oy', '102%');
    set('--x', `${tx - from * W}px`);
    set('--y', `${ty - H * 1.02}px`);
    // many small drops, some middle ones and a few big ones
    set('--s', `${5 + Math.pow(Math.random(), 2.2) * 30}px`);
    set('--c', colors[Math.floor(Math.random() * colors.length)]);
    set('--bloom', `${1.6 + Math.random() * 2.4}`);
    set('--d', `${Math.random() * 0.45}s`);
    fx.append(node);
  }
  // over the words the drops are see-through (20%), and they turn solid again softly further out
  const box = screen.getBoundingClientRect();
  const scale = box.width / W || 1;
  const r = textRect(words);
  const cx = ((r.left + r.right) / 2 - box.left) / scale;
  const cy = ((r.top + r.bottom) / 2 - box.top) / scale;
  const w = ((r.right - r.left) / scale / 2) * 1.4 + 20;
  const h = ((r.bottom - r.top) / scale / 2) * 1.6 + 30;
  const mask = `radial-gradient(${w}px ${h}px at ${cx}px ${cy}px, rgba(0,0,0,.2) 60%, #000 100%)`;
  fx.style.webkitMaskImage = mask;
  fx.style.maskImage = mask;
}

// the details, then one last box across the whole row: up to two keywords found in your journal and theirs.
// With none, Smoking takes the whole last row
function theirFacts(persona) {
  const shared = state.analysis ? sharedKeywords(state.analysis, persona) : [];
  return facts(persona, shared.length ? [[`Found in your journal and ${persona.name}’s`, shared.join(' · '), 'wide']] : []);
}

// the inside of a person's profile: photos, name, motto, hashtags, similarity, facts, their art, the points card
// and the folded journal. Used here and when the profile is opened from the chat
export function profileContent(p) {
  const c = state.matches.find((m) => m.id === p.id) ?? { tags: p.analysis.tags, similarity: 0 };
  return [
    gallery(p.name, p.photos),
    el('div', { class: 'profile-head' },
      el('h2', {}, `${p.name}, ${p.age}`),
      el('p', { class: 'motto' }, `“${p.motto}”`),
      el('p', { class: 'small tag-text tag-line' }, c.tags.join(' ')),
      similarLine(c.similarity)), // the same line and popup as on the decision card
    theirFacts(p),
    theirArt(p),
    pointsCard(p),
    // the full journal stays folded until the user asks to read it
    journalFold(journalPairs(p.journal),
      `journal-${p.id}`, `Read ${p.name}’s full journal`, `Hide ${p.name}’s journal`),
  ];
}

export async function render(root, { go, isCurrent }) {
  // people the user unmatched are not on the list anymore
  const people = await Promise.all(state.mutual.filter((id) => !(state.unmatched ?? []).includes(id)).map((id) => loadPersona(id)));
  if (!isCurrent()) return;
  // the list always shows first, even with one person, so back from a profile always goes to the list
  const viewing = state.viewing ?? null;
  preparePoints(state.mutual); // in case the wait screen did not start them (for example after a refresh)

  const viewed = viewing && people.find((p) => p.id === viewing);
  if (!viewed) return list();
  return profile(viewed);

  function list() {
    const done = state.chatRequests.length > 0;
    root.append(guard(page({
      className: 'private-view',
      // no back button: the match requests are already sent and these are the answers, so there is no step
      // to go back to. (Going back to the picks would let the user change them after seeing who picked them too)
      top: [meButton(go)],
      body: [
        el('div', { class: 'title-block' },
          // how many people are on the list, so nobody misses the ones further down
          el('p', { class: 'step' }, `${people.length} ${people.length === 1 ? 'person' : 'people'} felt the same`),
          el('h1', { class: 'display' }, 'The feeling is mutual'),
          // the second sentence starts on a new line, so "Tap" is not left alone at the end of the first line
          el('p', { class: 'sub' }, 'It’s time to choose who you’d like to chat with.', el('br'),
            'Tap someone to see their photos, profile and journal. Ask as many as you like.')),
        el('div', { class: 'people' }, ...people.map((p) => el('button', { class: 'person-row', onclick: () => go('secondMatch', { viewing: p.id }) },
          el('img', { src: p.photos[0], alt: '' }),
          // only the name, age and life motto, so the list stays calm (hashtags and similarity are on the profile)
          el('div', { class: 'person-info' },
            el('b', {}, `${p.name}, ${p.age}`),
            el('span', { class: 'motto row-motto' }, `“${p.motto}”`)),
          el('span', { class: 'state' }, state.chatRequests.includes(p.id) ? 'Matched' : nextIcon())))),
      ],
      // In the demo every user asks at least one person and reaches a chat, because the demo ends in the chat.
      // So there is no way to finish here before asking someone (the real app would allow it).
      // After asking, this button means "no more requests": it opens the conversations
      actions: done ? [button('Go to My Chats', () => go('chat', { room: null }))] : [],
    })));
  }

  function profile(p) {
    const asked = state.chatRequests.includes(p.id);
    // back and "Not Now" both go back to the list of people who felt the same. "Not Now" is the same word as on
    // Today's Palet: nothing is taken away, and you can still ask this person later today
    const backButton = el('button', { class: 'back', 'aria-label': 'Back to The feeling is mutual', onclick: () => go('secondMatch', { viewing: null }) }, backIcon());
    const notNow = button('Not Now', () => go('secondMatch', { viewing: null }), 'secondary');

    root.append(guard(page({
      top: [backButton], // only the back button, so the photos start right under it
      className: 'private-view',
      body: profileContent(p),
      actions: asked
        ? [button('Open Chat', () => go('chat', { room: p.id }))]
        : [notNow, button(`Ask ${p.name} to Chat`, () => askToChat(p))],
    })));
  }

  async function askToChat(p) {
    // the "request sent" screen with the little bird. The words make no promise about time, so they fit
    // the real app (the other person may reply hours later) and the prototype (the persona says yes at once)
    await requestSent(root, p, isCurrent);
    if (!isCurrent()) return;
    // In the prototype, the persona always says yes.
    save({ chatRequests: [...new Set([...state.chatRequests, p.id])] });
    const others = people.filter((x) => x.id !== p.id && !state.chatRequests.includes(x.id));
    const screen = page({
      className: 'celebrate',
      body: [el('div', { class: 'center' },
        el('h1', { class: 'display' }, `You and ${p.name} matched!`),
        // a palette emoji instead of the period. Screen readers skip it, because it is only for fun
        el('p', { class: 'sub' }, 'Your chat room is ready, and a little surprise is waiting inside ', el('span', { 'aria-hidden': 'true' }, '🎨')))],
      actions: [
        others.length ? button('See the Others', () => go('secondMatch', { viewing: null }), 'secondary') : null,
        button('Open Chat', () => go('chat', { room: p.id })),
      ].filter(Boolean),
    });
    // the drops of the celebration, behind the words. People who ask for less motion don't see it
    const fx = el('div', { class: 'celebrate-fx', 'aria-hidden': 'true' });
    screen.prepend(fx);
    root.replaceChildren(screen);
    fireDrops(screen, fx, [...screen.querySelectorAll('.center h1, .center .sub')]);
  }
}

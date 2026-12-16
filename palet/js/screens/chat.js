// The final match: chat rooms. The first time a room opens, the merged artwork appears as a surprise
// and then becomes the background. The chat in the prototype is one exchange. Palet's opening is typed out
// letter by letter, with a small line saying Palet only starts the chat. Then come the persona's prepared reply
// (after "{name} is typing…") and the user's replies. Palet says nothing after that.
import { state, save } from '../state.js';
import { prefersLessMotion } from '../util.js';
import { el, page, button, wait, phone, phoneBox, backIcon, nextIcon, sheet, confirmSheet, downloadIcon, closeIcon, lineIcon, bigNote, afterPaint } from '../ui.js';
import { meButton } from './me.js';
import { profileContent, guard } from './secondMatch.js';
import { loadPersona, loadTopics } from '../personas.js';
import { sharedTopic } from '../matching.js';
import { createOpeningLine } from '../ai/index.js';
import { drawMerged, personaSeed, ourArtFiles } from '../art.js';
import { playTogether } from '../together.js';
import { saveArtSheet } from '../keepArt.js';
import { finishPrototype } from '../finalScreen.js';
import { FIXED_OPENING } from '../content.js';

// the prototype ends 20 seconds after the other person's first message shows: until then the user can send
// as many messages as they like. Then the last screen comes, with Reset (finalScreen.js)
const TIME_UP_MS = 20000;
// after the user unmatches the last person there is no chat left, so the last screen comes this long after
const ALL_UNMATCHED_END_MS = 3000;

// how long the chat background moves before it rests on the still picture.
// With reduce motion on, it does not move at all.
const CHAT_MOTION_SECONDS = 10;

const NO_SHARED_LINE = 'Here’s a question to start with.';
// the sheet from the download button at the top right of the chat
const KEEP_TITLE = 'Want to save the art you made together?';
const KEEP_SUB = 'A still picture and a 10-second video, just for you two.';
// the small line under Palet's first message
const HOST_NOTE = 'Palet only starts the chat. From here, it’s all yours.';
// "You unmatched {name}" always shows at the same height: the middle of the gap between the 2nd and 3rd rows of a full list
const UNMATCH_NOTE_MIDDLE = 487;
const SWIPE_OPEN = 96; // how far a conversation row slides to the left to show Unmatch

// the other person's prepared reply for this topic. It greets the user by name ({name} in the prepared message)
const replyFor = (p, category) => p.icebreakerReplies[category].replaceAll('{name}', state.profile?.name || 'there');

// the line under a name in the list of conversations: the last message, like other chat apps.
// Your reply ("You: …") once you have answered. The other person's first message once the room has opened.
// before that, a short note that Palet has started the chat
function lastMessage(p) {
  const room = state.rooms[p.id] ?? {};
  if (room.reply) return `You: ${room.reply}`;
  if (room.category && p.icebreakerReplies?.[room.category]) return replyFor(p, room.category);
  return 'Palet started your chat';
}

export async function render(root, { go, isCurrent }) {
  // people the user unmatched are gone from the conversations
  const ids = state.chatRequests.filter((id) => !(state.unmatched ?? []).includes(id));
  // with no room chosen, the list of conversations shows, even when there is only one
  const roomId = ids.includes(state.room) ? state.room : null;
  if (!roomId) return rooms();
  const persona = await loadPersona(roomId);
  if (!isCurrent()) return;
  return room(persona);

  async function rooms() {
    const people = await Promise.all(ids.map((id) => loadPersona(id)));
    if (!isCurrent()) return;
    root.append(page({
      // back goes to "The feeling is mutual"
      top: [el('button', { class: 'back', 'aria-label': 'Back to The feeling is mutual', onclick: () => go('secondMatch', { viewing: null }) }, backIcon()), meButton(go)],
      body: [
        el('div', { class: 'title-block' }, el('h1', { class: 'display' }, 'Your conversations'), el('p', { class: 'sub' }, 'New chats start when you open them. Everyone replies in their own time.')),
        // push a row to the left to show Unmatch behind it, like Hinge and Bumble
        people.length ? el('div', { class: 'people room-list' }, ...people.map((p) => swipeRow(
          el('button', { class: 'person-row', onclick: () => go('chat', { room: p.id }) },
            el('img', { src: p.photos[0], alt: '' }),
            el('div', { class: 'room-info' }, el('b', {}, p.name), el('span', { class: 'small muted room-preview' }, lastMessage(p))),
            el('span', { class: 'state' }, nextIcon())),
          p, go)))
          : el('p', { class: 'empty-note' }, 'No conversations right now.'),
      ],
    }));
  }

  async function room(p) {
    const saved = state.rooms[p.id] ?? {};
    // the still picture and the 10-second video of the art the two of them made
    const ourFiles = () => ourArtFiles(state.analysis, state.seed, p.analysis, personaSeed(p.id), p.name);
    const keep = (patch) => save({ rooms: { ...state.rooms, [p.id]: { ...(state.rooms[p.id] ?? {}), ...patch } } });

    let finishTogether = null;
    // the surprise, only the first time: the two artworks are painted together part by part (together.js)
    if (!saved.revealed) {
      finishTogether = await playTogether({
        myAnalysis: state.analysis, mySeed: state.seed, theirAnalysis: p.analysis, theirSeed: personaSeed(p.id), theirName: p.name,
        // the still picture and the 10-second video of the merged art, made while the art starts to move
        makeFiles: ourFiles,
        isCurrent,
      });
      keep({ revealed: true });
      if (!isCurrent()) { finishTogether?.(); return; }
    }

    const bg = el('div', { class: 'art' });
    const thread = el('div', { class: 'body' });
    const composer = el('div', { class: 'composer' });
    const actions = el('footer', { class: 'actions' }, composer);
    // back: to "The feeling is mutual" while some people who chose you too are not asked yet, so they can be asked.
    // otherwise to the list of conversations (even when there is only one)
    const notAskedYet = state.mutual.some((id) => !state.chatRequests.includes(id) && !(state.unmatched ?? []).includes(id));
    const [backLabel, goBack] = notAskedYet
      ? ['Back to The feeling is mutual', () => go('secondMatch', { viewing: null })]
      : ['Back to conversations', () => go('chat', { room: null })];
    const backButton = el('button', { class: 'back', 'aria-label': backLabel, onclick: goBack }, backIcon());
    root.append(el('div', { class: 'screen chat-screen' },
      el('div', { class: 'chat-bg' }, bg),
      el('header', { class: 'topbar' }, backButton,
        // their photo in a small circle next to the name, like other chat apps. Tap either to see their profile
        el('button', { type: 'button', class: 'chat-who grow', 'aria-label': `See ${p.name}’s profile`, onclick: () => openProfile() },
          el('img', { src: p.photos[0], alt: '' }), el('b', {}, p.name)),
        // the download button: a small sheet asks if they want to keep their art. Then it saves a still picture
        // and a 10-second video, the same as after the surprise
        el('button', { class: 'keep-art', 'aria-label': 'Keep the art you two made', onclick: () => saveArtSheet(KEEP_TITLE, KEEP_SUB, 'Download', ourFiles) }, downloadIcon()),
        // ⋯ : more options for this person (Unmatch)
        el('button', { class: 'more-btn', 'aria-label': `More options for ${p.name}`, onclick: () => chatMenu() }, lineIcon('more'))),
      thread, actions));
    // the chat background moves for a while each time the room opens, then stops on the still picture.
    // The chat shows first, then its background art is drawn. Right after the surprise, the art turns into the
    // background only once that background is painted under it
    afterPaint(() => {
      if (!isCurrent()) { finishTogether?.(); return; }
      drawMerged(bg, state.analysis, state.seed, p.analysis, personaSeed(p.id), 'background', { move: !prefersLessMotion(), seconds: CHAT_MOTION_SECONDS });
      if (finishTogether) requestAnimationFrame(() => requestAnimationFrame(() => finishTogether()));
    });

    // shows the last screen 20 seconds after the other person's message shows, however many messages were sent.
    // It starts once, when that message is on the screen, and nothing stops it (only leaving the room)
    let timeUpTimer = null;
    const startTimeUp = () => {
      clearTimeout(timeUpTimer);
      timeUpTimer = setTimeout(() => { if (isCurrent()) finishPrototype(); }, TIME_UP_MS);
    };

    // their profile over the chat, the same as on "The feeling is mutual", with × at the top right and Close at the bottom
    function openProfile() {
      const close = () => { overlay.remove(); document.removeEventListener('keydown', onKey); };
      const onKey = (event) => { if (event.key === 'Escape') close(); };
      const overlay = guard(el('div', { class: 'profile-overlay', role: 'dialog', 'aria-modal': 'true', 'aria-label': `${p.name}’s profile` },
        page({
          top: [el('span', { class: 'grow' }), el('button', { class: 'overlay-close', 'aria-label': 'Close', onclick: close }, closeIcon())],
          className: 'private-view',
          // a quiet Unmatch link at the end of the profile, like Hinge
          body: [...profileContent(p),
            el('div', { class: 'safety-links' }, button(`Unmatch ${p.name}`, () => confirmUnmatch(p, go), 'text'))],
          actions: [button('Close', close)],
        })));
      overlay.close = close; // so Unmatch and a screen change close it the same way (and stop listening for Escape)
      document.addEventListener('keydown', onKey);
      phone().append(overlay);
      overlay.querySelector('.overlay-close').focus();
    }

    // the ⋯ menu: Unmatch, with a short hint (report and block are only in the real app)
    function chatMenu() {
      let close = null;
      close = sheet([
        el('h2', {}, p.name),
        el('div', { class: 'menu-card' },
          el('button', { type: 'button', class: 'menu-row', onclick: () => { close(); confirmUnmatch(p, go); } },
            lineIcon('unmatch', 'menu-icon'), el('span', { class: 'menu-text' }, el('b', {}, 'Unmatch'), el('span', {}, 'End this chat quietly')))),
        button('Cancel', () => close(), 'secondary'),
      ]);
    }

    // only the list of messages scrolls to the newest one. (Scrolling the message into view moved the whole
    // screen up too, which left an empty space under the reply box)
    const toEnd = (smooth = true) => thread.scrollTo({ top: thread.scrollHeight, behavior: smooth ? 'smooth' : 'auto' });
    const add = (node) => { thread.append(node); toEnd(); };
    const bubble = (who, text, kind) => el('div', { class: `bubble ${kind}` }, who ? el('span', { class: 'who' }, who) : null, text);
    const calm = prefersLessMotion();
    // "{name} is typing…" with three round dots, like a real person writing
    const typing = (who, kind) => el('div', { class: `typing ${kind}`, role: 'status' },
      el('span', { class: 'dots', 'aria-hidden': 'true' }, el('i'), el('i'), el('i')), el('span', {}, `${who} is typing…`));
    // writes the text into the bubble one letter at a time, from left to right. Every letter is in its own
    // little box from the start, hidden until it is "typed". So the line breaks and spacing never change, and
    // no letter moves. The bubble grows one line at a time as the letters come.
    // Screen readers get the whole message at once
    async function typeInto(node, text) {
      const letters = [...text].map((letter) => el('span', { class: 'letter' }, letter));
      const lines = el('span', { class: 'typed-lines', 'aria-hidden': 'true' }, ...letters);
      node.append(lines, el('span', { class: 'sr-only' }, text));
      if (calm) { letters.forEach((letter) => letter.classList.add('on')); return; }
      const lineHeight = parseFloat(getComputedStyle(node).lineHeight) || 22;
      lines.style.height = `${lineHeight}px`; // starts as one line, before the first letter
      let lineCount = 1;
      let lastTop = null;
      for (let i = 0; i < letters.length; i += 1) {
        letters[i].classList.add('on');
        // a new line starts when this letter sits lower than the one before (this also works when the phone frame is zoomed)
        const top = letters[i].getBoundingClientRect().top;
        if (lastTop !== null && top > lastTop + 2) lineCount += 1;
        lastTop = top;
        lines.style.height = `${lineCount * lineHeight}px`;
        if (i % 6 === 0) toEnd(false);
        await wait(11); // fast, but still easy to read as it comes
        if (!isCurrent()) return;
      }
      lines.style.height = '';
      toEnd();
    }

    // the first time the room opens, the messages come one by one like a live chat. After that they show at once
    const fresh = !saved.played;

    // the host's opening: a first line from the AI and a prepared question
    let { opening, question, category } = saved;
    if (!opening) {
      const topics = await loadTopics();
      const topic = sharedTopic(state.analysis, p);
      category = topic.category;
      question = topics[category];
      const dots = typing('Palet', 'host');
      add(dots);
      try {
        opening = topic.shared ? await createOpeningLine(topic.keyword, topic.category) : NO_SHARED_LINE;
      } catch {
        opening = topic.shared ? FIXED_OPENING : NO_SHARED_LINE;
      }
      dots.remove();
      keep({ opening, question, category });
      if (!isCurrent()) return;
    }
    // the user's messages so far (when they come back to the room)
    const sentBefore = saved.replies ?? (saved.reply ? [saved.reply] : []);
    // "{name} is typing…" while the other person writes their first message (null when they are not typing)
    let theyAreTyping = null;

    // the reply box opens as soon as Palet's first message starts. So the user can write at the same time as
    // the other person, like a real chat. They can send as many messages as they like until the demo ends
    // (20 seconds after the other person's message). The reply box stays open after each message
    function openReplyBox() {
      const input = el('textarea', { rows: 1, placeholder: `Reply to ${p.name}…`, 'aria-label': `Reply to ${p.name}` });
      const fitHeight = () => { input.style.height = 'auto'; input.style.height = `${Math.min(160, input.scrollHeight)}px`; };
      input.addEventListener('input', fitHeight);
      // on a computer, Enter sends and Shift+Enter starts a new line, like WhatsApp and iMessage there. The text box
      // stays ready for the next message. On a phone, return starts a new line, Send sends, and the keyboard goes away,
      // so the whole chat with the new message shows
      const realKeyboard = matchMedia('(hover: hover) and (pointer: fine)').matches;
      input.addEventListener('keydown', (event) => {
        // isComposing: Enter that finishes a Korean or Japanese word only finishes the word
        if (realKeyboard && event.key === 'Enter' && !event.shiftKey && !event.isComposing) { event.preventDefault(); send.click(); }
      });
      const send = button('Send', () => {
        const text = input.value.trim();
        if (!text) return;
        if (!realKeyboard) input.blur();
        const sent = [...(state.rooms[p.id]?.replies ?? sentBefore), text];
        keep({ reply: text, replies: sent }); // reply: the last one, shown in the list of conversations
        add(bubble(null, text, 'me'));
        // "{name} is typing…" always stays the last line, under the user's new message
        if (theyAreTyping?.isConnected) { thread.append(theyAreTyping); toEnd(); }
        input.value = '';
        fitHeight();
      });
      composer.append(input, send);
    }

    const hostText = `${/[.!]$/.test(opening) ? opening : `${opening}.`} ${question}`;
    openReplyBox();
    const hostBubble = bubble('Palet', fresh ? '' : hostText, 'host');
    add(hostBubble);
    if (fresh) {
      await typeInto(hostBubble, hostText);
      if (!isCurrent()) return;
    }
    // a small line under it: Palet only starts the chat and does not join in after this.
    // It goes right under Palet's message, even when the user already sent something while Palet was writing
    const hostNote = el('p', { class: 'host-note' }, HOST_NOTE);
    hostBubble.after(hostNote);
    // a first visit that was left before the other person answered plays again from the start. Messages the user
    // sent in that visit are shown again here, under Palet's message, where they were sent (before any new ones)
    if (fresh && sentBefore.length) hostNote.after(...sentBefore.map((text) => bubble(null, text, 'me')));
    toEnd();

    // the persona answers first, from their prepared replies. The first time, "{name} is typing…" shows before it
    const theirReply = replyFor(p, category);
    if (fresh) {
      await wait(calm ? 300 : 800);
      theyAreTyping = typing(p.name, 'them');
      add(theyAreTyping);
      await wait(calm ? 600 : Math.min(4200, 2200 + theirReply.length * 22)); // a short reply about 2.5 seconds, a long one up to 4.2
      theyAreTyping.remove();
      theyAreTyping = null;
      if (!isCurrent()) return;
    }
    add(bubble(p.name, theirReply, 'them'));
    if (fresh) keep({ played: true });
    startTimeUp(); // 20 seconds from now the last screen comes

    // the user's messages so far (when they come back to the room), all of them, in order
    if (!fresh) sentBefore.forEach((text) => add(bubble(null, text, 'me')));
  }
}

// "Unmatch {name}?": the chat ends and the person leaves every list. They are never told
function confirmUnmatch(p, go) {
  document.querySelectorAll('.profile-overlay').forEach((node) => (node.close ? node.close() : node.remove()));
  confirmSheet({
    title: `Unmatch ${p.name}?`,
    lines: [
      el('p', {}, `Your chat ends and you won’t see each other again. ${p.name} won’t get a message about it.`),
      el('p', { class: 'muted small' }, 'Any art you saved stays in your Photos.'),
    ],
    cancel: 'Cancel',
    ok: 'Unmatch',
    onOk: () => {
      save({ unmatched: [...new Set([...(state.unmatched ?? []), p.id])], viewing: null });
      go('chat', { room: null });
      bigNote(`You unmatched ${p.name}`, UNMATCH_NOTE_MIDDLE);
      // nobody is left to chat with: the demo ends a moment later (the note can still be read)
      const left = state.chatRequests.filter((id) => !state.unmatched.includes(id));
      if (!left.length && !state.testEnded) setTimeout(() => finishPrototype(), ALL_UNMATCHED_END_MS);
    },
  });
}

// a conversation row that can be pushed to the left to show an Unmatch button behind it.
// It works with a finger or a mouse. The ⋯ menu in the chat does the same, for people who can't swipe
function swipeRow(row, p, go) {
  const action = el('button', { type: 'button', class: 'swipe-action', 'aria-label': `Unmatch ${p.name}`, tabIndex: -1, onclick: () => confirmUnmatch(p, go) }, 'Unmatch');
  const wrap = el('div', { class: 'swipe-row' }, action, row);
  let startX = 0, startY = 0, base = 0, x = 0, dragging = false, moved = false, down = false;
  const place = (value, animate) => {
    x = value;
    row.style.transition = animate ? 'transform .2s ease' : 'none';
    row.style.transform = `translateX(${x}px)`;
    action.tabIndex = x < 0 ? 0 : -1;
  };
  wrap.close = () => place(0, true);
  const closeOthers = () => document.querySelectorAll('.swipe-row').forEach((other) => { if (other !== wrap) other.close?.(); });
  row.addEventListener('pointerdown', (e) => { down = true; dragging = false; moved = false; startX = e.clientX; startY = e.clientY; base = x; });
  row.addEventListener('pointermove', (e) => {
    if (!down) return;
    const { scale } = phoneBox(); // the laptop frame is zoomed
    const dx = (e.clientX - startX) / scale, dy = (e.clientY - startY) / scale;
    if (!dragging && Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy)) { dragging = true; moved = true; closeOthers(); try { row.setPointerCapture(e.pointerId); } catch { /* the moves still come to the row */ } }
    if (dragging) place(Math.max(-SWIPE_OPEN - 24, Math.min(0, base + dx)), false);
  });
  const end = () => {
    if (!down) return;
    down = false;
    if (dragging) place(x < -SWIPE_OPEN / 2 ? -SWIPE_OPEN : 0, true); // past halfway it stays open, otherwise it closes
    dragging = false;
  };
  row.addEventListener('pointerup', end);
  row.addEventListener('pointercancel', end);
  // the tap at the end of a swipe does nothing. A tap on an open row only closes it (it does not open the chat)
  row.addEventListener('click', (e) => {
    if (moved) { e.stopImmediatePropagation(); e.preventDefault(); moved = false; return; }
    if (x < 0) { e.stopImmediatePropagation(); e.preventDefault(); place(0, true); }
  }, true);
  return wrap;
}

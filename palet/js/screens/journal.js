// The daily journal: today's question, then two follow-up questions from the AI, one at a time.
import { state, save } from '../state.js';
import { el, page, button, progress, wordCount, phone, backIcon, wait } from '../ui.js';
import { createFollowUp } from '../ai/index.js';
import { QUESTION, MIN_WORDS } from '../content.js';
import { journalAnswers } from '../util.js';

// Today's question is about daily life, so the follow-ups ask about other things.
const QUESTION_CATEGORY = 'lifestyle';

// The wait screen stays at least this long, so it does not just flash when the AI answers fast.
const MIN_WAIT_MS = 600;

// While the next question is being made, the screen goes a little dark
// and a short message shows in the middle, with three moving dots.
// It is a "status" area, so screen readers read the message out loud too.
function showWaiting() {
  const title = el('p', { class: 'waiting-title' });
  const sub = el('p', { class: 'waiting-sub' });
  const layer = el('div', { class: 'waiting', role: 'status', 'aria-live': 'polite' },
    el('div', { class: 'dots', 'aria-hidden': 'true' }, el('span', {}), el('span', {}), el('span', {})),
    title, sub);
  phone().append(layer);
  // the words go in a moment later, so screen readers notice the change and read it
  setTimeout(() => {
    title.textContent = 'Reading your answer…';
    sub.textContent = 'Your next question is on its way.';
  }, 50);
  return layer;
}

// the answers written so far, cleaned up a little, to see if anything was changed
const answersNow = (journal) => journalAnswers(journal).map((a) => a.trim());
const sameAnswers = (a, b) => JSON.stringify(a) === JSON.stringify(b);

export function render(root, { go, isCurrent }) {
  const j = state.journal;
  const stage = j.followUps.length; // 0 = today's question, 1 or 2 = a follow-up
  const onMain = stage === 0;
  const current = onMain ? null : j.followUps[stage - 1];

  const box = el('textarea', {
    class: `journal-box${onMain ? '' : ' short'}`,
    placeholder: onMain ? 'Write in your own words, just like a diary.' : 'Write in your own words. The more, the better.',
    value: onMain ? j.main : current.answer,
    maxLength: 4000, // the server reads up to 4,000 characters of an answer, far more than any tester wrote
    'aria-label': 'Your answer',
  });
  // this line is empty until there is a warning to show (too short, or the AI could not be reached).
  // The writing is still saved on the phone as the user types.
  const note = el('p', { class: 'save-note' });
  box.addEventListener('input', () => {
    note.className = 'save-note';
    note.textContent = '';
    if (onMain) save({ journal: { ...state.journal, main: box.value } });
    else {
      const followUps = state.journal.followUps.map((f, i) => (i === stage - 1 ? { ...f, answer: box.value } : f));
      save({ journal: { ...state.journal, followUps } });
    }
  });

  const label = el('p', { class: 'step' }, onMain ? 'Today’s Journal' : `Follow-up Question ${stage} of 2`);

  const isLast = stage === 2;
  const nextButton = button(isLast ? 'Create My Art' : 'Next', async () => {
    const min = onMain ? MIN_WORDS.main : MIN_WORDS.followUp;
    if (wordCount(box.value) < min) {
      note.className = 'save-note warn';
      note.textContent = `⚠ Please write at least ${min} words.`; // says how much is enough
      box.focus();
      // the warning sits right under the box. Scroll so it is above the Next button, never under it
      requestAnimationFrame(() => note.scrollIntoView({ block: 'nearest', behavior: 'smooth' }));
      return;
    }
    if (isLast) return go('making', { showMaking: true }); // the wait screen always plays after Create My Art
    // Coming forward again after going back: if the answers before are the same as when the next
    // question was made, the same next question comes back with its answer still in it.
    // If something was changed, a new question is made (it depends on the answers), and the kept ones are dropped.
    const parked = state.journal.parked ?? [];
    if (parked.length && sameAnswers(parked[0].basedOn, answersNow(state.journal))) {
      return go('journal', { journal: { ...state.journal, followUps: [...state.journal.followUps, parked[0]], parked: parked.slice(1) } });
    }
    // the screen under the dark layer can't be tapped or typed in while the next question is made
    const waiting = showWaiting();
    root.inert = true;
    const stopWaiting = () => { waiting.remove(); root.inert = false; };
    try {
      const answers = journalAnswers(state.journal);
      const skip = [QUESTION_CATEGORY, ...state.journal.followUps.map((f) => f.category)];
      const used = state.journal.followUps.map((f) => f.refersTo).filter(Boolean);
      const [followUp] = await Promise.all([createFollowUp(answers, skip, used), wait(MIN_WAIT_MS)]);
      stopWaiting();
      if (!isCurrent()) return;
      const made = { ...followUp, answer: '', basedOn: answersNow(state.journal) }; // basedOn: the answers this question was made from
      go('journal', { journal: { ...state.journal, followUps: [...state.journal.followUps, made], parked: [] } });
    } catch {
      stopWaiting();
      note.className = 'save-note warn';
      note.textContent = '⚠ We couldn’t reach the AI just now. Your writing is safe. Please try again.';
      requestAnimationFrame(() => note.scrollIntoView({ block: 'nearest', behavior: 'smooth' })); // above the button too
    }
  });

  // you can go back on every screen until the journal is sent, and from the first person on Today's Palet.
  // From today's question you go back to the photos. From a follow-up you go back one question.
  // The questions after it are kept to the side with their answers, so they come back if nothing is changed.
  const back = el('button', {
    class: 'back', 'aria-label': 'Back',
    onclick: () => {
      if (onMain) return go('photos');
      const j = state.journal;
      return go('journal', { journal: { ...j, followUps: j.followUps.slice(0, stage - 1), parked: [...j.followUps.slice(stage - 1), ...(j.parked ?? [])] } });
    },
  }, backIcon());

  root.append(page({
    top: [back, progress(stage + 1, 3)],
    body: [
      // the label, the question and the hint are kept close together, like a title and its subtitle
      el('div', { class: 'journal-head' },
        label,
        el('h1', { class: 'question' }, onMain ? QUESTION : current.question),
        onMain ? el('p', { class: 'write-more' }, 'Write as much as you can. The more you share, the better your chances of matching with someone who suits you. Only people you match with will read it.') : null,
        // one short line on what the AI does with the journal, so nobody has to guess
        onMain ? el('p', { class: 'ai-note' }, 'Palet’s AI reads it for your art and doesn’t keep it.') : null),
      // the box and its warning stay together, the warning close under the box
      el('div', { class: 'journal-answer' }, box, note),
    ],
    actions: [nextButton],
  }));
}

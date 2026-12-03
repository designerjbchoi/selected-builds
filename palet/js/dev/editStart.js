// The edit link: open the app with ?start=ask (for example http://localhost:8000/?start=ask).
// It is only for working on the screens from "Ask {name} to Chat" to the last screen. It is not part of
// the normal app. It always starts on the first person's profile in "The feeling is mutual",
// before asking, with a fixed user (the persona Maya) and three people who chose them back.
// Every back button goes back to that same start, so a change can be checked again and again.
// A refresh stays on the screen it was on, so a change on that screen can be seen right away.
// In a chat room, a refresh starts the chat again from just after the room opened (main.js).
import { state, save, freshState } from '../state.js';
import { loadPersonas } from '../personas.js';
import { similarity } from '../matching.js';
import { testerFrom } from './sampleTester.js';

const TESTER = 'Maya';
const PEOPLE = ['Zoe', 'Rosa', 'Chloe']; // the first one is the profile that opens

export async function editStart() {
  const all = await loadPersonas();
  const me = all.find((p) => p.name === TESTER);
  const people = PEOPLE.map((name) => all.find((p) => p.name === name)).filter(Boolean);
  const points = state.points ?? {}; // keep the AI points, so the AI is not asked again on every reset
  Object.keys(state).forEach((key) => delete state[key]);
  save({
    ...freshState(),
    step: 'secondMatch',
    // the whole profile and photos of the persona, so Me can be checked here too
    ...testerFrom(me),
    journal: { main: me.journal.main, followUps: me.journal.followUps, parked: [] },
    analysis: me.analysis,
    seed: 4242,
    matches: people.map((p) => ({ id: p.id, name: p.name, similarity: similarity(me.analysis, p.analysis), tags: p.analysis.tags, analysis: { categories: p.analysis.categories } })),
    asked: people.map((p) => p.id),
    seen: people.map((p) => p.id),
    mutual: people.map((p) => p.id),
    viewing: people[0].id,
    chatRequests: [],
    rooms: {},
    points,
  });
}

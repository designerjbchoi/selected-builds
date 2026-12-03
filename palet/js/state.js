// Keeps all of the user's progress in one place in localStorage.
// There is no server database, so after a refresh everything comes back from here.

// Raise this number when the saved format changes. Old saved data is then ignored and the app starts again.
// The edit link (?start=ask) keeps its own copy, so working on screens never touches a user's progress.
export const EDIT_LINK = new URLSearchParams(location.search).get('start') === 'ask';
const STORAGE_KEY = EDIT_LINK ? 'palet.edit.v3' : 'palet.state.v3';

export function freshState() {
  return {
    step: 'welcome',
    accessCode: '',
    profile: {
      name: '', age: '', gender: '', location: 'London',
      relationshipGoal: '', wantsMarriage: '', hasChildren: '', wantsChildren: '', smokes: '', motto: '',
    },
    // Show Me, the age range, and for every other filter: the chosen options and the dealbreaker box
    filters: {
      interestedIn: [], ageMin: null, ageMax: null, ageDealbreaker: false, // empty age range means everyone 18 or older
      relationshipGoal: { pick: [], dealbreaker: false },
      wantsMarriage: { pick: [], dealbreaker: false },
      hasChildren: { pick: [], dealbreaker: false },
      wantsChildren: { pick: [], dealbreaker: false },
      smokes: { pick: [], dealbreaker: false },
    },
    photos: [],
    journal: { main: '', followUps: [], parked: [] }, // followUps: [{ question, refersTo, category, answer, basedOn }]. parked: later questions kept after going back
    analysis: null,
    seed: null,
    showMaking: false, // true right after Create My Art, so the wait screen plays even if the art is already made
    // first match: only public fields are kept (no photos, journal text or basic info)
    matches: [],
    matchIndex: 0,
    asked: [], // ids the user asked to match
    seen: [], // ids the user has decided on
    mutual: [],
    chatRequests: [],
    unmatched: [], // ids the user unmatched: they leave the list of conversations and The feeling is mutual
    rooms: {}, // id -> { revealed, opening, question, category, played, reply }
    points: {}, // id -> the three points on that person's profile card
  };
}

function load() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? { ...freshState(), ...JSON.parse(saved) } : freshState();
  } catch {
    // even if storage is blocked or broken, the app must still start
    return freshState();
  }
}

export const state = load();

export function save(patch = {}) {
  Object.assign(state, patch);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (error) {
    // photos can fill up the storage, so tell the console instead of breaking the app
    console.warn('Could not save progress', error);
  }
}

// Clears everything this app saved and starts again from the first screen.
export function startOver() {
  clearSaved();
  Object.keys(state).forEach((key) => delete state[key]);
  save(freshState());
}

// removes everything this app saved on the phone
export function clearSaved() {
  Object.keys(localStorage)
    .filter((key) => key.startsWith('palet.'))
    .forEach((key) => localStorage.removeItem(key));
}

// clears the phone and starts Palet again from the logo splash
export function resetParticipant() {
  clearSaved();
  sessionStorage.clear();
  location.reload();
}

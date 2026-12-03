// A pretend AI, used when the real AI is not connected. It does not understand the words.
// It picks things in a fixed way from the text, so the same answers always give the same result.
import { hashString } from '../util.js';
import { BACKUP_QUESTIONS, FIXED_OPENING } from '../content.js';

const DELAY_MS = 700;
const KEYWORDS = {
  personality: ['Warm', 'Playful', 'Calm', 'Expressive', 'Reserved'],
  coreValues: ['Caring', 'Honest', 'Teamwork', 'Growth', 'Stability'],
  hobbies: ['Creative', 'Curious', 'Active', 'Outdoorsy', 'Sociable'],
  tastes: ['Cozy', 'Vibrant', 'Nostalgic', 'Earthy', 'Urban'],
  lifestyle: ['SlowPaced', 'Spontaneous', 'Planned', 'Homebody', 'Outgoing'],
  futurePlans: ['LongTerm', 'FamilyMinded', 'CareerDriven', 'Explorer', 'HomeBuilder'],
};
const TAGS = ['#SlowMornings', '#LongWalks', '#HomeCooking', '#LiveMusic', '#QuietWeekends', '#OldFilms', '#SundayMarket', '#BookshopDates', '#CanalRuns', '#BakingBadly'];
const LINES = {
  personality: 'You both bring a similar kind of energy to a room.',
  coreValues: 'You both care about how people treat each other.',
  hobbies: 'You both love spending free time on something you enjoy.',
  tastes: 'You both have a similar feel for places and things you love.',
  lifestyle: 'You both like your days to move at a similar pace.',
  futurePlans: 'You both have a similar picture of the years ahead.',
};

// Add ?mockFail to the address and the first journal reading fails once. This is for checking the try-again screen.
let failedOnce = false;

const pause = (ms = DELAY_MS) => new Promise((resolve) => setTimeout(resolve, ms));
const pick = (list, key) => list[hashString(key) % list.length];

// a short piece of the writing, so the pretend question can point at real words
function snippet(text) {
  const words = text.trim().split(/\s+/);
  const start = hashString(text) % Math.max(1, words.length - 4);
  return words.slice(start, start + 4).join(' ').replace(/[.,!?]+$/, '');
}

export async function createFollowUp(answers, skip) {
  await pause();
  const category = ['coreValues', 'futurePlans', 'hobbies'].find((c) => !skip.includes(c)) ?? 'hobbies';
  return { question: BACKUP_QUESTIONS[category], refersTo: snippet(answers[answers.length - 1]), category };
}

export async function analyzeJournal(answers) {
  await pause();
  if (new URLSearchParams(location.search).has('mockFail') && !failedOnce) {
    failedOnce = true;
    throw new Error('Pretend failure');
  }
  const text = answers.join(' ');
  const categories = {};
  for (const [category, list] of Object.entries(KEYWORDS)) {
    categories[category] = [{ keyword: pick(list, category + text), score: 1 + (hashString(`s${category}${text}`) % 3), words: snippet(text) }];
  }
  const start = hashString(text) % TAGS.length;
  return { schemaVersion: 2, tags: [0, 3, 6].map((step) => TAGS[(start + step) % TAGS.length]), categories };
}

export async function createOpeningLine(keyword, category) {
  await pause();
  return LINES[category] ?? FIXED_OPENING;
}

// the pretend AI does not write points, so the app uses its own simple points
export async function createPoints() {
  await pause(600);
  return [];
}

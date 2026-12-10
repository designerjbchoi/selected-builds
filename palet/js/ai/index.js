// The screens only use this file to talk to the AI.
// If the server (tools/serve_app.py locally, the api/ functions on Vercel) has an AI key, the real AI is used. If not, the pretend AI is used.
import * as pretend from './mock.js';
import { settleRuns } from './settle.js';
import { state } from '../state.js';
import { QUESTION } from '../content.js';

const TIMEOUT_MS = 45000; // the server may retry, but nobody should wait on a frozen screen for minutes
const NO_AI = { ai: false, needsCode: false };
let config = null;

// Only a clear answer is kept. If the network drops for a moment, the pretend AI is used for now
// and the server is asked again next time
export async function getConfig() {
  if (config) return config;
  try {
    const response = await fetch('api/config');
    if (response.ok) return (config = await response.json());
    if (response.status === 404) return (config = NO_AI); // a host with no server, such as a plain file server
  } catch {
    // offline for a moment
  }
  return NO_AI;
}

export async function checkCode(code) {
  const response = await fetch('api/check-code', { method: 'POST', body: JSON.stringify({ code }) });
  // too many tries in an hour also lands here, so it reads as "try again" and not as a wrong code
  if (!response.ok) throw new Error('Code check failed');
  return (await response.json()).ok;
}

async function callServer(task, payload) {
  const response = await fetch(`api/${task}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Palet-Code': state.accessCode || '' },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout?.(TIMEOUT_MS), // older phones without it simply wait as before
  });
  if (!response.ok) {
    const error = new Error(`AI ${task} failed`);
    error.limit = response.status === 429;
    throw error;
  }
  return response.json();
}

async function useRealAi() {
  return (await getConfig()).ai;
}

// One follow-up question. skip = categories already asked about.
// used = phrases earlier follow-ups already picked up, so the next one starts from something new
export async function createFollowUp(answers, skip, used = []) {
  if (!(await useRealAi())) return pretend.createFollowUp(answers, skip);
  return callServer('followup', { question: QUESTION, answers, skip, used });
}

// Reads the three answers three times and keeps what most runs agree on.
export async function analyzeJournal(answers) {
  if (!(await useRealAi())) return pretend.analyzeJournal(answers);
  const { runs } = await callServer('analyse', { answers });
  const settled = settleRuns(runs);
  settled.tags = runs.find((run) => run.tags.length === 3)?.tags ?? settled.tags;
  return settled;
}

export async function createOpeningLine(keyword, category) {
  if (!(await useRealAi())) return pretend.createOpeningLine(keyword, category);
  return (await callServer('opening', { keyword, category })).line;
}

// Three short points from both journals for the profile card: [{ kind, text }].
// An empty list means the AI could not write good ones, and the app uses its own simple points.
export async function createPoints(name, mine, theirs) {
  if (!(await useRealAi())) return pretend.createPoints();
  return (await callServer('points', { name, mine, theirs })).points ?? [];
}

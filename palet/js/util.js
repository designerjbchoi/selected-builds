// Turns text into a number. The same text always gives the same number (FNV-1a).
// Math.random is not used, so every result can be made again.
export function hashString(text) {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

// Makes random numbers from a seed (mulberry32). p5's noise shares one table between
// sketches, so this keeps every picture the same even when several are on screen.
export function seededRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 2 ** 32;
  };
}

// Makes the user's seed from their journal, so the same words make the same artwork. It comes only from the
// questions and answers, so keeping questions to the side (after going back) never changes the art
export function journalSeed(journal) {
  return hashString(JSON.stringify([journal.main, ...journal.followUps.map((f) => [f.question, f.answer])]));
}

// the answers of a journal in order: today's answer, then each follow-up answer
export function journalAnswers(journal) {
  return [journal.main, ...journal.followUps.map((f) => f.answer)];
}

// a keyword written as one word, as plain small words: "SlowPaced" -> "slow paced"
export function plainWords(keyword) {
  return keyword.replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase();
}

// true when the person asked their phone or computer for less motion
export const prefersLessMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// XOR gives the same number in either order, so A + B and B + A get the same seed.
export function mergeSeed(seedA, seedB) {
  return (seedA ^ seedB) >>> 0;
}

// A small helper that adds what the user typed to the page without using innerHTML.
export function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (key === 'class') node.className = value;
    else if (key.startsWith('on')) node.addEventListener(key.slice(2), value);
    else if (key.startsWith('aria-')) node.setAttribute(key, value);
    else node[key] = value;
  }
  node.append(...children.filter((child) => child !== null));
  return node;
}

// Reads the same journal three times and keeps what most of the runs agree on. Each run can be a little different.
const CATEGORIES = ['personality', 'coreValues', 'hobbies', 'tastes', 'lifestyle', 'futurePlans'];
const MAX_KEYWORDS = 2;

function middleScore(rows) {
  const sorted = rows.map((row) => row.score).sort((a, b) => a - b);
  return sorted[Math.floor((sorted.length - 1) / 2)];
}

function settleCategory(runs, category) {
  const seen = new Map();
  for (const run of runs) {
    for (const row of run.categories[category] ?? []) {
      seen.set(row.keyword, [...(seen.get(row.keyword) ?? []), row]);
    }
  }
  const ranked = [...seen.values()].sort((a, b) => b.length - a.length || middleScore(b) - middleScore(a));
  const agreed = ranked.filter((rows) => rows.length * 2 > runs.length);
  return (agreed.length ? agreed : ranked.slice(0, 1)).slice(0, MAX_KEYWORDS).map((rows) => ({
    keyword: rows[0].keyword,
    score: middleScore(rows),
    words: rows[0].words,
  }));
}

export function settleRuns(runs) {
  const categories = {};
  for (const category of CATEGORIES) categories[category] = settleCategory(runs, category);
  return { ...runs[0], categories };
}

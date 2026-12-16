import { chinTilt, compareFaces, FAIR_TILT_GAP, isMouthOpen, LABELS, strangerShare } from "./score.js?v=fb9b21e3";
import { FaceError, faceThumb, loadModel, loadPhoto, photoPoints, readFaces, thumbPoints } from "./face.js?v=ac016bd9";
import { CameraError, closeCamera, hasCamera, takePhoto } from "./camera.js?v=3edb4051";
import { calm, celebrate, flyInto, hug, HUG_APART_MS, playIntro, pop, scan, SCAN_SIZE, slap, wait } from "./motion.js?v=307b993f";
import { writeSentences } from "./text.js?v=2e1f6d5f";
import { load, packFace, save, unpackFace } from "./session.js?v=5251ea9b";
import { canShareFile, makeCard, shareCard } from "./share.js?v=4cfbcb85";
import { ABOUT_THE_SCORE, BAND_STARTS, LINES, MESSAGES, partText, RARITY_LINES, SHARE_LINES, TAGS } from "./copy.js?v=fb949a60";

// Five tiers, set from the stranger pairs in score.js. Two photos of the same
// person score 88 on average. The hearts grow with the tier.
const TIERS = [
  { min: 85, verdict: "Almost like twins!", hearts: 64, mode: "double", power: 1.25 },
  { min: 75, verdict: "Strikingly alike!", hearts: 38, mode: "burst", power: 1 },
  { min: 60, verdict: "Clearly alike", hearts: 24, mode: "burst", power: 0.8 },
  { min: 45, verdict: "A little alike", hearts: 14, mode: "burst", power: 0.6 },
  { min: 0, verdict: "Different faces, and that's fine", hearts: 7, mode: "float" },
];
const COUNT_MS = 900;

// One step screen per face: "you" (step 1) and "them" (step 2).
const faces = { you: null, them: null };
const steps = Object.fromEntries([...document.querySelectorAll(".step")].map((el) => [el.dataset.slot, el]));
// Ready needs the face itself too: Back swaps both faces before it resets each step.
const ready = (key) => Boolean(faces[key]) && steps[key].dataset.state?.startsWith("ready");

const saved = load();
let current = "intro";
let chosen = "none";  // the relationship picked on What it means
let band = 0;         // which score band the total lands in (BAND_STARTS in copy.js): 0 lowest, 11 highest
let closest = [];     // the closest part and its score
let shown = [];       // the two faces the result screen was built for
let scored = {};      // what the share card shows: score, verdict, tier and closest part
let shareFile = null; // the share card, drawn on the first touch of Share and kept until the result changes
let reveal = 0;       // counts reveals, so one that Back interrupted stops before the score

const remember = () => save({
  screen: current,
  who: chosen,
  you: ready("you") ? packFace(faces.you) : null,
  them: ready("them") ? packFace(faces.them) : null,
});

// The faces each screen needs. Without them it falls back to the step that is missing one.
const NEEDS = { them: ["you"], result: ["you", "them"], insight: ["you", "them"] };
const RESULT_SCREENS = ["result", "insight"]; // built from both faces by fillResult

// Every screen, and every face read into a step, is a step in the browser's history. So Back (the
// browser's, or the round arrow) returns to exactly what was there before. A step with a photo goes
// back to the same step empty. The result goes back to step 2 with its photo. After Try Someone Else,
// the earlier result comes back. Each entry names its faces by a random id, and the faces stay
// here for the visit. After a reload the faces on screen keep their ids, older ones come back empty.
const kept = new Map();
const faceId = (key) => {
  if (!ready(key)) return null;
  faces[key].id ??= Math.random().toString(36).slice(2);
  kept.set(faces[key].id, faces[key]);
  return faces[key].id;
};
const entry = () => ({ screen: current, you: faceId("you"), them: faceId("them") });

const back = document.querySelector(".back");
back.addEventListener("click", () => history.back());
history.scrollRestoration = "manual";
addEventListener("popstate", (event) => {
  document.querySelectorAll("dialog[open]").forEach((dialog) => dialog.close()); // the camera or the share card
  document.querySelector(".ghost")?.remove(); // your photo still flying up to step 2
  reveal++;
  delete steps.you.dataset.together; // a photo of both still being read is dropped below
  const state = event.state ?? { screen: "intro" };
  const want = Object.fromEntries(Object.keys(steps).map((key) => [key, kept.get(state[key]) ?? null]));
  Object.assign(faces, want); // both first, so each tip compares with the right other face
  for (const [key, face] of Object.entries(want)) {
    steps[key].ticket = null; // a photo still being read is dropped
    setFace(key, face ? readyState(key, face) : "empty", face);
  }
  showYourFace();
  show(state.screen, "replace");
});

// Your face in the left circle at the top of step 2.
const yourSlot = steps.them.querySelector(".slot");
function showYourFace() {
  if (yourSlot.face === faces.you) return;
  yourSlot.face = faces.you;
  yourSlot.replaceChildren(...(ready("you") ? [faceThumb(faces.you, 120)] : []));
}

function show(id, how = "push") {
  id = (NEEDS[id] ?? []).find((key) => !ready(key)) ?? id;
  if (RESULT_SCREENS.includes(id) && (shown[0] !== faces.you || shown[1] !== faces.them)) fillResult();
  const moved = id !== current;
  current = id;
  if (how === "push" && moved) history.pushState(entry(), "");
  else history.replaceState(entry(), "");
  for (const screen of document.querySelectorAll(".screen")) screen.hidden = screen.id !== id;
  document.getElementById(id).prepend(back);
  back.hidden = id === "intro";
  document.querySelector(`#${id} [tabindex="-1"]`)?.focus({ preventScroll: true });
  if (moved) scrollTo(0, 0); // every screen opens at its top, Back included (scrollRestoration below)
  remember();
}

// Problems show in red, everything else in the normal tone.
const say = (key, text, tone = "") => {
  const status = steps[key].querySelector(".status");
  writeSentences(status, text);
  status.dataset.tone = tone;
};

// Once a face is found, Next becomes the main button and the camera steps back. Next waits, dimmed,
// while the face is scanned. A new photo for a step keeps this layout, so only the photo changes.
function setFace(key, state, face = null) {
  const step = steps[key];
  faces[key] = face;
  step.dataset.state = state;
  say(key, MESSAGES[state] ?? "");
  const next = step.querySelector("[data-next]");
  next.hidden = !face;
  next.disabled = state === "scanning";
  const done = Boolean(face);
  const camera = step.querySelector("[data-camera]");
  // Switched at once: a fade here would blur its label while it changes.
  camera.style.transition = "none";
  camera.classList.toggle("pill-outline", done);
  camera.offsetWidth; // applies the switch before the fade comes back for hover
  camera.style.transition = "";
  // Once a face is in, "Use a different photo?" sits above and the two ways shorten to their names.
  camera.querySelector("span").textContent = done ? "Camera" : "Take a Selfie";
  step.querySelector("label.pill span").textContent = done ? "Photos" : "Choose a Photo";
  const frame = step.querySelector(".frame");
  if (frame.face !== face) { // the photo stays put from scanning to ready
    frame.face = face;
    frame.querySelector(".photo")?.remove();
    if (face) frame.append(faceThumb(face, 600));
  }
  remember();
}

// Ready, with a tip when the score could be fairer: an open mouth, or a camera held at a different
// height from the other photo's.
function readyState(key, face) {
  if (isMouthOpen(face.points)) return "readyOpen";
  const other = faces[key === "you" ? "them" : "you"];
  return other && Math.abs(chinTilt(face.points) - chinTilt(other.points)) > FAIR_TILT_GAP ? "readyTilt" : "ready";
}

const messageFor = (error) => {
  if (error instanceof FaceError || error instanceof CameraError) return error.message;
  console.error(error);
  return "failed";
};

// Reads a photo into one step, or a photo of both people into both steps.
// A newer photo for the same step wins over one still being read.
// A photo of both shows whole on step 1, and both faces are scanned on it at once.
// That way neither person is cast as the first.
const wide = steps.you.querySelector(".frame.wide");
async function read(keys, source) {
  const ticket = Symbol("read");
  const both = keys.length === 2;
  if (both) {
    steps.you.dataset.together = "";
    wide.style.setProperty("--ratio", source.width / source.height); // 16:9 from a laptop camera, about 3:4 from a phone, any shape from the album
    wide.replaceChildren(source);
  }
  keys.forEach((key) => { steps[key].ticket = ticket; steps[key].querySelector("[data-next]").disabled = true; });
  // A step shows "reading" only once that takes a moment, so a quick read never blinks the old photo
  // and the buttons away. A photo of both shows at once, whole.
  const reading = () => keys.forEach((key) => steps[key].ticket === ticket && setFace(key, "reading"));
  if (both) { reading(); say("you", MESSAGES.readingBoth); }
  const slow = both ? null : setTimeout(reading, 250);
  try {
    const found = await readFaces(source, keys.length).finally(() => { clearTimeout(slow); closeCamera(); });
    const live = keys.filter((key) => steps[key].ticket === ticket);
    live.forEach((key) => setFace(key, "scanning", found[keys.indexOf(key)]));
    if (both) say("you", MESSAGES.scanningBoth);
    await Promise.all(both
      ? found.map((face) => scan(wide, photoPoints(face, SCAN_SIZE)))
      : live.map((key) => scan(steps[key].querySelector(".frame"), thumbPoints(faces[key], SCAN_SIZE))));
    keys.forEach((key, i) => {
      if (steps[key].ticket === ticket) setFace(key, readyState(key, found[i]), found[i]);
    });
    // One face read into its step is a history step of its own, so Back empties the step again.
    // A newer photo for a step that already had one takes that step's place.
    if (!both && steps[keys[0]].ticket === ticket) history[history.state?.[keys[0]] ? "replaceState" : "pushState"](entry(), "");
    return keys.every((key) => steps[key].ticket === ticket);
  } catch (error) {
    const live = keys.filter((key) => steps[key].ticket === ticket);
    // A step that still shows its earlier face keeps it. Otherwise it is empty again.
    live.forEach((key) => setFace(key, ready(key) ? steps[key].dataset.state : "empty", ready(key) ? faces[key] : null));
    if (live.length) say(keys[0], MESSAGES[messageFor(error)], "error");
    return false;
  } finally {
    if (both && steps.you.ticket === ticket) delete steps.you.dataset.together; // the result is next, or step 1 is back to one face
  }
}

// A photo of both from the album, read like a selfie of both. It is opened first, since step 1
// shows it whole while it is read. A HEIC file can take a few seconds to open.
async function fromAlbum(file) {
  try {
    say("you", MESSAGES.readingBoth);
    return await read(["you", "them"], await loadPhoto(file));
  } catch (error) {
    say("you", MESSAGES[messageFor(error)], "error");
    return false;
  }
}

async function fromCamera(keys) {
  try {
    const photo = await takePhoto(keys);
    return photo ? await read(keys, photo) : false;
  } catch (error) {
    say(keys[0], MESSAGES[messageFor(error)], "error");
    return false;
  }
}

// Count every number up and grow every bar together.
function countUp(targets) {
  if (calm.matches) return targets.forEach(({ set, value }) => set(value));
  const start = performance.now();
  const step = (now) => {
    const t = Math.min((now - start) / COUNT_MS, 1);
    const eased = 1 - (1 - t) ** 3;
    targets.forEach(({ set, value }) => set(Math.round(value * eased)));
    if (t < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

// Builds the result and What it means for the two faces, with every number at its final value.
const resultHeart = document.querySelector("#result .pair-heart"); // sits between the two photos

function fillResult() {
  shown = [faces.you, faces.them];
  const { parts, total } = compareFaces(faces.you.points, faces.them.points);
  const tier = TIERS.find(({ min }) => total >= min);
  const result = document.querySelector("#result");
  const pair = [faceThumb(faces.you, 280), faceThumb(faces.them, 280)];
  result.querySelector(".faces").replaceChildren(pair[0], resultHeart, pair[1], shareButton);

  const totalLabel = result.querySelector(".score-value");
  const verdict = result.querySelector(".score-label");
  verdict.textContent = tier.verdict;
  const targets = [{ value: total, set: (v) => { totalLabel.textContent = `${v}%`; } }];
  const rows = Object.entries(parts).map(([name, value]) => {
    const row = document.createElement("li");
    row.innerHTML = `<span class="bar-label">${LABELS[name]}</span>
      <span class="bar" role="presentation"><span class="bar-fill"></span></span>
      <span class="bar-value">0%</span>`;
    const fill = row.querySelector(".bar-fill");
    const label = row.querySelector(".bar-value");
    targets.push({ value, set: (v) => { fill.style.width = `${v}%`; label.textContent = `${v}%`; } });
    return row;
  });
  result.querySelector(".bars").replaceChildren(...rows);

  const ranked = Object.entries(parts).sort((a, b) => b[1] - a[1]);
  const [best, worst] = [ranked[0], ranked[ranked.length - 1]];
  // The part and its score never split across lines ("face shape (91%)").
  const part = ([name, value]) => `${LABELS[name].toLowerCase()} (${value}%)`.replaceAll(" ", "\u00a0");
  const takeaways = best[1] === worst[1]
    ? [`Every part scores ${best[1]}%.`]
    : [`Your closest match is the ${part(best)}.`, `Your biggest difference is the ${part(worst)}.`];
  result.querySelector(".summary").replaceChildren(...takeaways.map((text) => {
    const line = document.createElement("span");
    writeSentences(line, text);
    return line;
  }));

  scored = { score: `${total}%`, verdict: tier.verdict, tier: TIERS.indexOf(tier), closest: `${LABELS[best[0]]} ${best[1]}%` };
  fillInsight(total, best);
  targets.forEach(({ set, value }) => set(value));
  return { tier, pair, targets, totalLabel, verdict, result };
}

// The faces meet and hug first. The score arrives as they step apart.
async function showResult() {
  const { tier, pair, targets, totalLabel, verdict, result } = fillResult();
  targets.forEach(({ set }) => set(0));
  result.dataset.phase = "meeting";
  show("result");
  hug(...pair);
  const run = ++reveal;
  await wait(HUG_APART_MS);
  delete result.dataset.phase;
  if (run !== reveal) return targets.forEach(({ set, value }) => set(value)); // Back came first: no show
  countUp(targets);
  // The verdict pops just as the count lands, the hearts burst on it, and the note slaps on a second later.
  pop(verdict, COUNT_MS - 50);
  wait(COUNT_MS).then(() => run === reveal && celebrate(totalLabel, tier));
  slap(result.querySelector(".note"), COUNT_MS + 1000);
}

const insight = document.querySelector("#insight");
function fillInsight(total, best) {
  band = BAND_STARTS.findLastIndex((start) => total >= start);
  closest = best;
  insight.querySelector(".rarity-value").textContent = Math.min(99, Math.max(1, Math.round(strangerShare(total))));
  insight.querySelector(".part-name").textContent = `${LABELS[best[0]]} · ${best[1]}%`;
  showResearch("none");
}

const chips = document.querySelectorAll(".chip");
// Picking a relationship rewords all three cards for it.
function showResearch(who) {
  chosen = who;
  shareFile = null; // the card's punchline follows the relationship
  insight.querySelector(".tier-message").textContent = RARITY_LINES[who][band];
  insight.querySelector(".part-text").textContent = partText(...closest, who);
  chips.forEach((chip) => chip.setAttribute("aria-pressed", String(chip.dataset.who === who)));
  const { text, source } = LINES[who]?.[band] ?? { text: ABOUT_THE_SCORE };
  const card = document.querySelector(".research");
  card.dataset.who = who;
  const line = (className, textContent) => Object.assign(document.createElement("p"), { className, textContent });
  card.replaceChildren(line("card-tag", source ? TAGS.study : TAGS.about), line("", text));
  if (source) card.append(line("source", `Source: ${source}`));
  remember();
}
// Tapping the chosen chip again goes back to the measurement card.
chips.forEach((chip) => chip.addEventListener("click", () =>
  showResearch(chip.getAttribute("aria-pressed") === "true" ? "none" : chip.dataset.who)));

// Share shows the card first, and the preview's own button sends it. That opens the phone's share
// sheet, or saves the picture where a browser can't share files (most laptops). The card is drawn on
// the first touch of Share, so the preview opens at once. The punchline matches the relationship
// picked on What it means.
const shareButton = document.querySelector(".share");
const preview = document.querySelector("#share-preview");
const previewImage = preview.querySelector("img");
const sendButton = preview.querySelector("#share-send");
const drawCard = () => makeCard({
  ...scored,
  faces: shown,
  logo: document.querySelector(".logo"),
  line: chosen === "none" ? SHARE_LINES.none[scored.tier] : SHARE_LINES[chosen][band],
});
// A card that failed to draw is dropped, so the next touch tries again.
const card = () => (shareFile ??= drawCard().catch((error) => { shareFile = null; throw error; }));
shareButton.addEventListener("pointerdown", () => card().catch(() => {})); // the click handler reports any failure
shareButton.addEventListener("click", async () => {
  const file = await card();
  previewImage.src = URL.createObjectURL(file);
  await previewImage.decode();
  sendButton.textContent = canShareFile(file) ? "Share" : "Save Image";
  preview.showModal();
  preview.focus(); // the window itself, not Cancel, so no focus ring shows on a button nobody chose
});
sendButton.addEventListener("click", async () => {
  await shareCard(await card());
  preview.close();
});
preview.addEventListener("close", () => URL.revokeObjectURL(previewImage.src));

// Hands each photo picked in a hidden file input to `pick`.
// After a photo is picked with the mouse or a finger, focus stays on that input.
// The browser then draws the keyboard ring around its button. Keep that ring for keyboard users only.
function onPhoto(input, pick) {
  document.querySelectorAll(`label[for="${input.id}"]`).forEach((label) => {
    label.addEventListener("pointerdown", () => { input.dataset.pointer = ""; });
  });
  input.addEventListener("blur", () => delete input.dataset.pointer);
  input.addEventListener("change", () => {
    const file = input.files[0];
    input.value = ""; // so picking the same file again still fires
    if (file) pick(file);
  });
}

for (const [key, step] of Object.entries(steps)) {
  setFace(key, "empty");
  onPhoto(step.querySelector("input"), (file) => read([key], file));
  const camera = step.querySelector("[data-camera]");
  camera.hidden = !hasCamera;
  camera.addEventListener("click", () => fromCamera([key]));
}
// Your photo flies into the left circle at the top of step 2.
steps.you.querySelector("[data-next]").addEventListener("click", async () => {
  const photo = steps.you.querySelector(".photo");
  const from = photo.getBoundingClientRect();
  yourSlot.replaceChildren();
  yourSlot.face = null;
  show("them");
  await flyInto(photo, from, yourSlot, steps.them.querySelector(".frame"));
  showYourFace();
});
steps.them.querySelector("[data-next]").addEventListener("click", showResult);

// One photo of both, chosen or taken, fills both steps and goes straight to the result.
onPhoto(document.querySelector("#photo-both"), async (file) => { if (await fromAlbum(file)) showResult(); });
const together = document.querySelector("[data-together]");
together.hidden = !hasCamera;
together.addEventListener("click", async () => { if (await fromCamera(["you", "them"])) showResult(); });

for (const button of document.querySelectorAll("[data-go]")) {
  button.addEventListener("click", () => {
    for (const key of button.dataset.reset?.split(" ") ?? []) setFace(key, "empty");
    show(button.dataset.go);
  });
}

// After a reload, the faces come back and the visit resumes on the screen it was on.
async function restore() {
  for (const key of ["you", "them"]) {
    if (!saved[key]) continue;
    try {
      const face = await unpackFace(saved[key]);
      face.id = history.state?.[key]; // so Back still finds it
      setFace(key, readyState(key, face), face);
    } catch {} // a photo that won't decode just means that step starts empty
  }
  showYourFace();
  show(saved.screen ?? "intro", "replace");
  if (RESULT_SCREENS.includes(current) && saved.who) showResearch(saved.who); // the cards exist only once a result is built
}

// Start loading the model right away, so it is ready by the first photo.
loadModel().catch(() => {});
restore().then(() => {
  if (current === "intro") playIntro(document.querySelector("#intro"));
  else document.documentElement.classList.remove("intro-wait");
  // A resumed screen shows once it is built and drawn, with its transitions off until then.
  requestAnimationFrame(() => requestAnimationFrame(() => document.documentElement.classList.remove("resuming")));
});

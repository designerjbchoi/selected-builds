// The share card: the result drawn as a 1080 x 1920 picture (Instagram Story and TikTok size), on the
// device, then handed to the phone's share sheet. Nothing is uploaded.
// Words and photos sit around the middle, about y 110 to 1740 for a two-line punchline. A longer
// punchline keeps every gap and grows the block up and down by half a line each.
import { faceThumb } from "./face.js?v=7ec6626b";
import { seeded } from "./motion.js?v=28ab13ac";

const [W, H] = [1080, 1920];
const TEXT_WIDTH = 800; // the widest a line of words may run, 140px in from each side
const PUNCH_FONT = "500 52px Fredoka", PUNCH_LEADING = 72; // the punchline's letters and line spacing
const VERDICT_WIDTH = 720; // the verdict's widest, so its sticker keeps 132px from each side
const FUN_LINE = "Just for fun. Faces are the trailer, not the movie.";

// The pops: [x, y, radius, color], plain lime and rose circles of many sizes at the corners and along
// the edges, all clear of the words, and a few deep green dots.
const POPS = [
  [70, 70, 250, "accent"], [1010, 190, 130, "rose"], [850, 44, 40, "accent"],
  [1050, 700, 66, "accent"], [16, 1110, 84, "rose"], [1046, 1560, 46, "accent"],
  [40, 1930, 170, "rose"], [1060, 1940, 190, "accent"], [620, 1900, 46, "rose"],
  [776, 32, 10, "brand"], [1040, 470, 18, "brand"], [50, 800, 18, "brand"], [1050, 1220, 15, "brand"], [300, 1830, 18, "brand"],
];
// Each lime or rose circle's shade: its brand color as is, or part of the way toward white (lighter) or the
// mint background (softer). Never darker or stronger than the brand color itself.
const TONES = [[0, "white"], [0.3, "white"], [0.25, "bg"], [0.45, "white"], [0.45, "bg"], [0.15, "white"]];
const HEART = new Path2D("M0 7C-14-3-7-16 0-8 7-16 14-3 0 7Z");

// The punchline in as few lines as fit, broken as evenly as possible. A break after a sentence counts
// as 60px narrower, so a sentence ends its line whenever the lines stay about even.
function splitLines(ctx, line) {
  const words = line.split(" ");
  const width = (from, to) => ctx.measureText(words.slice(from, to).join(" ")).width;
  for (let count = 1; count < words.length; count++) {
    // best[i][k]: the narrowest way to set the words from i on in k lines, as [widest line, breaks].
    const best = (i, k, memo = {}) => {
      if (k === 1) return [width(i, words.length), []];
      let pick = [Infinity, []];
      for (let j = i + 1; j <= words.length - k + 1; j++) {
        const [rest, breaks] = memo[j + "," + (k - 1)] ??= best(j, k - 1, memo);
        const cost = Math.max(width(i, j), rest) - (/[.!?:]$/.test(words[j - 1]) ? 60 : 0);
        if (cost < pick[0]) pick = [Math.max(width(i, j), rest), [j, ...breaks]];
      }
      return pick;
    };
    const [widest, breaks] = best(0, count);
    if (widest <= TEXT_WIDTH) return [0, ...breaks].map((from, i, all) => words.slice(from, all[i + 1]).join(" "));
  }
  return words;
}

// faces: the two read faces. score: "79%". verdict: "Strikingly alike!". line: the punchline.
// closest: "Mouth 95%". Returns the card as a PNG file.
export async function makeCard({ faces, logo, score, verdict, line, closest }) {
  const css = getComputedStyle(document.documentElement);
  const c = (name) => css.getPropertyValue(`--${name}`).trim();
  const rgb = (name) => { // a brand color's hex as [r, g, b], three-digit hex included
    const hex = c(name).slice(1);
    return (hex.length === 3 ? [...hex].map((h) => h + h) : hex.match(/../g)).map((h) => parseInt(h, 16));
  };
  const shade = (name, [t, toward]) => {
    const to = rgb(toward);
    return `rgb(${rgb(name).map((v, i) => Math.round(v + (to[i] - v) * t))})`;
  };
  const canvas = Object.assign(document.createElement("canvas"), { width: W, height: H });
  const ctx = canvas.getContext("2d");
  const circle = (x, y, r, fill) => { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fillStyle = fill; ctx.fill(); };
  const heart = (x, y, scale, fill) => {
    ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale);
    ctx.fillStyle = fill; ctx.fill(HEART); ctx.lineWidth = 1.7; ctx.strokeStyle = c("brand"); ctx.stroke(HEART);
    ctx.restore();
  };
  // A fixed seed, so the same result always makes the same card.
  const rnd = seeded(11);
  await Promise.all([logo.decode(), document.fonts.ready]);

  // The punchline is set first: each line past two moves everything above it up and below it down by
  // half a line.
  ctx.font = PUNCH_FONT;
  const lines = splitLines(ctx, line);
  const lift = (lines.length - 2) * PUNCH_LEADING / 2;

  // The background: the pops, then the grains they pop from, thicker toward the edges and never over the
  // words, the logo or the pops. About one grain in five is a deep green dot.
  ctx.fillStyle = c("bg"); ctx.fillRect(0, 0, W, H);
  POPS.forEach(([x, y, r, color], i) => circle(x, y, r, color === "brand" ? c(color) : shade(color, TONES[i % TONES.length])));
  for (let i = 0; i < 450; i++) {
    const x = rnd() * W, y = rnd() * H;
    const overWords = x > 120 && x < 960 && y > 90 - lift && y < 1760 + lift
      || x > 311 && x < 769 && y < 221 - lift; // the logo, 40px clear on every side
    if (overWords || POPS.some(([px, py, r]) => Math.hypot(x - px, y - py) < r + 10)) continue;
    if (rnd() < Math.min(x, W - x, y, H - y) / 300) continue;
    if (rnd() < 0.2) circle(x, y, 4 + rnd() * 8, c("brand"));
    else circle(x, y, 5 + rnd() * 9, shade(rnd() < 0.5 ? "accent" : "rose", TONES[Math.floor(rnd() * TONES.length)]));
  }

  const logoWidth = 378;
  ctx.drawImage(logo, (W - logoWidth) / 2, 110 - lift, logoWidth, logoWidth * logo.naturalHeight / logo.naturalWidth);

  // The two photos as stickers, tilted toward each other: lime for you, rose for them, a heart between.
  // Each has a 9px ring in its color inside a 5px green edge. 132px apart, so the heart has about 18px clear on each side.
  const size = 380, top = 315 - lift, gap = 132;
  const photo = (face, cx, tilt, ring) => {
    ctx.save();
    ctx.translate(cx, top + size / 2); ctx.rotate(tilt);
    ctx.beginPath(); ctx.roundRect(-size / 2 - 14, -size / 2 - 14, size + 28, size + 28, 50); ctx.fillStyle = c("brand"); ctx.fill();
    ctx.beginPath(); ctx.roundRect(-size / 2 - 9, -size / 2 - 9, size + 18, size + 18, 46); ctx.fillStyle = ring; ctx.fill();
    ctx.beginPath(); ctx.roundRect(-size / 2, -size / 2, size, size, 36); ctx.clip();
    ctx.drawImage(faceThumb(face, size), -size / 2, -size / 2);
    ctx.restore();
  };
  photo(faces[0], W / 2 - (size + gap) / 2, -0.06, c("accent"));
  photo(faces[1], W / 2 + (size + gap) / 2, 0.06, c("rose"));
  heart(W / 2, top + size / 2 + 8, 3, c("rose"));

  // The score: lime letters in a green outline, like the app (0.06em, half of it shows; 0.06em between letters).
  ctx.textAlign = "center"; ctx.lineJoin = "round";
  // Centered on its ink, not its letter boxes: the spacing after the last letter and each number's own
  // side spaces would otherwise pull it a few px off the middle.
  ctx.font = "600 248px Fredoka"; ctx.letterSpacing = "15px";
  const ink = ctx.measureText(score), scoreX = W / 2 + (ink.actualBoundingBoxLeft - ink.actualBoundingBoxRight) / 2;
  ctx.lineWidth = 15; ctx.strokeStyle = c("brand"); ctx.strokeText(score, scoreX, 976 - lift);
  ctx.fillStyle = c("accent"); ctx.fillText(score, scoreX, 976 - lift);
  ctx.letterSpacing = "0px";

  // The verdict on a rose sticker, set smaller for the longest verdict so the sticker stays inside the margins.
  for (let size = 56; ; size--) {
    ctx.font = `500 ${size}px Fredoka`;
    if (ctx.measureText(verdict).width <= VERDICT_WIDTH) break;
  }
  const verdictWidth = ctx.measureText(verdict).width + 96;
  ctx.beginPath(); ctx.roundRect((W - verdictWidth) / 2, 1070 - lift, verdictWidth, 100, 50);
  ctx.fillStyle = c("rose"); ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = c("brand"); ctx.stroke();
  ctx.fillStyle = c("brand"); ctx.fillText(verdict, W / 2, 1139 - lift);

  // The punchline, each line on a lime highlighter stroke, next lines tilted opposite ways.
  ctx.font = PUNCH_FONT;
  let y = 1312 - lift;
  lines.forEach((text, i) => {
    const w = ctx.measureText(text).width + 44;
    ctx.save(); ctx.translate(W / 2, y - 17); ctx.rotate(i % 2 ? 0.018 : -0.018);
    ctx.beginPath(); ctx.roundRect(-w / 2, -23, w, 46, 23); ctx.fillStyle = c("accent"); ctx.fill();
    ctx.restore();
    ctx.fillStyle = c("brand"); ctx.fillText(text, W / 2, y);
    if (i < lines.length - 1) y += PUNCH_LEADING;
  });

  // The closest part on a green chip: the label in small white capitals, the part and its score in rose.
  y += 108;
  const label = "CLOSEST MATCH", labelFont = "600 30px Fredoka", valueFont = "500 46px Fredoka";
  ctx.font = labelFont; ctx.letterSpacing = "4px";
  const labelWidth = ctx.measureText(label).width;
  ctx.font = valueFont; ctx.letterSpacing = "0px";
  const chipWidth = labelWidth + ctx.measureText(closest).width + 28 + 96;
  const x0 = (W - chipWidth) / 2;
  ctx.beginPath(); ctx.roundRect(x0, y, chipWidth, 92, 46); ctx.fillStyle = c("brand"); ctx.fill();
  ctx.textAlign = "left";
  ctx.font = labelFont; ctx.letterSpacing = "4px"; ctx.fillStyle = c("white"); ctx.fillText(label, x0 + 48, y + 57);
  ctx.font = valueFont; ctx.letterSpacing = "0px"; ctx.fillStyle = c("rose"); ctx.fillText(closest, x0 + 48 + labelWidth + 28, y + 62);
  ctx.textAlign = "center";

  // The just-for-fun line between two small hearts.
  y += 92 + 124;
  ctx.font = "500 38px Fredoka"; ctx.fillStyle = c("ink");
  ctx.fillText(FUN_LINE, W / 2, y);
  const half = ctx.measureText(FUN_LINE).width / 2 + 38;
  heart(W / 2 - half, y - 13, 1.55, c("accent"));
  heart(W / 2 + half, y - 13, 1.55, c("rose"));

  const blob = await new Promise((done, fail) => canvas.toBlob((b) => (b ? done(b) : fail(new Error("The card could not be drawn"))), "image/png"));
  return new File([blob], "facemate.png", { type: "image/png" });
}

// The phone's share sheet with the picture alone, so it lands in a Story or a chat as is.
// Where a browser can't share files (most laptops), the picture downloads instead.
export const canShareFile = (file) => Boolean(navigator.canShare?.({ files: [file] }));

export async function shareCard(file) {
  if (canShareFile(file)) {
    try { await navigator.share({ files: [file] }); } catch {} // closing the sheet is not an error
    return;
  }
  const link = Object.assign(document.createElement("a"), { href: URL.createObjectURL(file), download: file.name });
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

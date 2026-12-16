// The share card: the result drawn on the device as a 1080 x 1920 picture (Instagram Story and
// TikTok size). It then goes to the phone's share sheet. Nothing is uploaded.
// Words and photos sit around the middle, about y 110 to 1740 for a two-line punchline. A longer
// punchline keeps every gap and grows the block up and down by half a line each.
import { faceThumb } from "./face.js?v=3c412170";

const [W, H] = [1080, 1920];
const TEXT_WIDTH = 800; // the widest a line of words may run, 140px in from each side
const PUNCH_FONT = "500 52px Fredoka", PUNCH_LEADING = 72; // the punchline's letters and line spacing
const VERDICT_WIDTH = 720; // the verdict's widest, so its sticker keeps 132px from each side
const FUN_LINE = "Just for fun. Faces are the trailer, not the movie.";

// The circles behind the words, placed by hand in a layout editor on a sample card. Back to front:
// lime and rose circles of many sizes along the edges, some running off them, two of them over opposite
// corners. [x, y, radius, color, shade], the shade as a place in TONES.
const CIRCLES = [
  [31, 78, 250, "accent", 0], [1010, 190, 145.9, "rose", 1], [2, 458, 10.1, "accent", 2], [1050, 700, 66, "accent", 3],
  [1046, 1560, 46, "accent", 5], [620, 1900, 46, "rose", 0], [1060, 1940, 190, "accent", 1], [0, 858, 5.4, "rose", 2],
  [105, 1172, 7.9, "rose", 0], [864, 1820, 14, "rose", 2], [29, 1768, 8.2, "rose", 0], [765, 1837, 11.1, "rose", 5],
  [1078, 817, 9.6, "accent", 0], [533, 1804, 12.4, "accent", 5], [717, 1891, 11.8, "accent", 3], [15, 1506, 5.2, "rose", 2],
  [1078, 1443, 6.7, "rose", 3], [1073, 603, 9.2, "rose", 4], [90, 1007, 13.9, "rose", 5], [449, 698, 11.3, "rose", 0],
  [328, 188, 13.9, "rose", 5], [101, 1521, 13.3, "accent", 2], [963, 532, 8.8, "accent", 5], [119, 1566, 5.2, "rose", 2],
  [967, 1640, 10.9, "accent", 2], [1045, 1192, 9.5, "rose", 4], [20, 1798, 5.6, "accent", 3], [70, 1322, 8.8, "rose", 5],
  [821, 1849, 6.1, "accent", 0], [14, 1897, 11.9, "rose", 4], [69, 851, 12.1, "rose", 3], [967, 479, 13.3, "accent", 5],
  [98, 1050, 5.9, "accent", 4], [20, 803, 6.4, "accent", 2], [88, 949, 7, "rose", 5], [102, 760, 27.1, "rose", 0],
  [1016, 888, 12.7, "rose", 2], [70, 1257, 12.6, "accent", 3], [6, 804, 13.2, "rose", 1], [365, 1859, 12.4, "rose", 2],
  [1065, 1388, 9, "rose", 4], [976, 1466, 12.7, "rose", 2], [17, 1247, 9, "accent", 2], [106, 1640, 7.4, "accent", 4],
  [92, 335, 11, "rose", 4], [533, 1912, 9.1, "rose", 4], [348, 1840, 6.3, "accent", 1], [54, 395, 11.5, "rose", 2],
  [1025, 1282, 8.1, "accent", 4], [1038, 546, 10.7, "rose", 1], [398, 1883, 5.3, "accent", 4], [1079, 439, 11.1, "accent", 3],
  [0, 838, 5, "accent", 2], [86, 529, 10.9, "accent", 0], [931, 309, 10.4, "accent", 1], [278, 1883, 11.2, "accent", 1],
  [60, 590, 8.8, "accent", 3], [32, 487, 6.3, "rose", 2], [73, 1862, 31.7, "accent", 2], [63, 1229, 5.3, "accent", 3],
  [966, 761, 7.9, "rose", 2], [-144, 1477, 206.9, "rose", 1], [-15, 984, 73.3, "accent", 5], [34, 704, 13.9, "accent", 2],
  [644, 2, 13.9, "rose", 5], [567, 694, 15, "accent", 2], [889, 937, 17.8, "rose", 2], [183, 949, 21.3, "accent", 2],
  [950, 870, 15, "accent", 2], [137, 1362, 15.8, "rose", 0], [160, 1197, 13.9, "accent", 2], [181, 1827, 15.8, "rose", 0],
  [715, 30, 18.8, "accent", 2], [826, 158, 16.4, "accent", 2], [1071, 400, 11.4, "accent", 2], [60, 1856, 13.2, "accent", 2],
  [358, -15, 31.3, "rose", 5], [1082, 1062, 31.5, "accent", 2], [957, 1272, 26.4, "rose", 2], [1080, 1676, 15, "accent", 2],
  [1036, 1328, 15, "accent", 2],
];
// Deep green dots on top of them: [x, y, radius].
const DOTS = [
  [818, 1892, 8.4], [37, 1164, 10.1], [54, 37, 5.4], [1038, 720, 7.9], [999, 1216, 8.5], [436, 1846, 10.7],
  [1018, 954, 10.9], [114, 1451, 7.3], [1048, 443, 8.3], [921, 1494, 5.7], [886, 28, 9], [897, 778, 5.6],
  [29, 367, 5.9], [26, 605, 7.2], [73, 1290, 5.8], [19, 1625, 10], [1023, 1394, 11.8], [111, 898, 8.7],
  [171, 90, 11.8], [977, 164, 7.2], [1027, 32, 6.6], [145, 1868, 5.7], [1034, 1864, 5.7], [171, 783, 5.1],
];
// Each lime or rose circle's shade: its brand color as is, or part of the way toward white (lighter) or the
// mint background (softer). Never darker or stronger than the brand color itself.
const TONES = [[0, "white"], [0.3, "white"], [0.25, "bg"], [0.45, "white"], [0.45, "bg"], [0.15, "white"]];
const HEART = new Path2D("M0 7C-14-3-7-16 0-8 7-16 14-3 0 7Z");

// The punchline in as few lines as fit, read in phrases. Every way to break it is tried (a dozen or so
// words, so a few hundred at most) and scored by its widest line, lower is better. A break after a sentence
// counts 180px off and one after a comma 100px, so lines end where the reader pauses. A line under 55% of the
// widest counts the shortfall on top, so no phrase is left on its own.
const PAUSE = { stop: 180, comma: 100 }, SHORT_LINE = 0.55;
function splitLines(ctx, line) {
  const words = line.split(" ");
  const width = (from, to) => ctx.measureText(words.slice(from, to).join(" ")).width;
  const pause = (word) => (/[.!?:]$/.test(word) ? PAUSE.stop : word.endsWith(",") ? PAUSE.comma : 0);
  // Every way to set the words from `from` on in k lines, as the word each line starts with.
  const ways = (from, k) => (k === 1 ? [[from]] : Array.from({ length: words.length - k + 1 - from }, (_, n) => from + 1 + n)
    .flatMap((next) => ways(next, k - 1).map((rest) => [from, ...rest])));
  for (let count = 1; ; count++) {
    let pick, low = Infinity;
    for (const starts of ways(0, count)) {
      const widths = starts.map((from, i) => width(from, starts[i + 1]));
      const widest = Math.max(...widths);
      if (widest > TEXT_WIDTH && count < words.length) continue;
      const score = widest + widths.reduce((sum, w) => sum + Math.max(0, SHORT_LINE * widest - w), 0)
        - starts.slice(1).reduce((sum, from) => sum + pause(words[from - 1]), 0);
      if (score < low) [pick, low] = [starts, score];
    }
    if (pick) return pick.map((from, i) => words.slice(from, pick[i + 1]).join(" "));
  }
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
  await Promise.all([logo.decode(), document.fonts.ready]);

  // The punchline is set first: each line past two moves everything above it up and below it down by
  // half a line.
  ctx.font = PUNCH_FONT;
  const lines = splitLines(ctx, line);
  const lift = (lines.length - 2) * PUNCH_LEADING / 2;

  // The background: the mint, the circles back to front, then the deep green dots. The words and photos
  // go on top, so a circle under a longer punchline only peeks out around it.
  ctx.fillStyle = c("bg"); ctx.fillRect(0, 0, W, H);
  CIRCLES.forEach(([x, y, r, color, tone]) => circle(x, y, r, shade(color, TONES[tone])));
  DOTS.forEach(([x, y, r]) => circle(x, y, r, c("brand")));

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

  // The score: lime letters in a green outline, like the app (0.06em, half of it shows, and 0.06em between letters).
  ctx.textAlign = "center"; ctx.lineJoin = "round";
  // Centered on its ink, not its letter boxes. Otherwise the spacing after the last letter and each
  // number's own side spaces would pull it a few px off the middle.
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

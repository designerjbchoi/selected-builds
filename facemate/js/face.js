// Finds the faces in a photo, checks that each can be compared fairly, and
// returns their landmarks on a straightened crop of a fixed size. The crop is
// only for measuring. The screen shows a looser portrait from the photo itself.
// Everything runs in the browser. Photos never leave the device.

import { chinTilt, EYE_LEVEL_TILT, FAIR_TILT_GAP, isMouthOpen, PARTS } from "./score.js?v=fb9b21e3";

const MAX_SIDE = 1600;     // big phone photos are scaled down first
const CROP_SIZE = 512;     // every face is measured on a crop this size
const CROP_SPAN = 4.2;     // crop width, in eye gaps
const MIN_EYE_GAP = 30;    // px. Smaller faces give unsteady landmarks
const MAX_TURN = 0.35;     // 0 is facing the camera, 1 is a side view
const PORTRAIT_SPAN = 4.6; // on-screen portrait width, in eye gaps: hair to shoulders
const CLOSE_SPAN = 3.2;    // the closest a portrait from a photo of two zooms in: the whole face, a little hair
// Fills the crop where it runs past the photo. Not a brand color: the fill shifts
// the landmarks slightly, so it stays the value the score was calibrated with.
const FILL = "#d2e6ff";

export class FaceError extends Error {}

let model;
let queue = Promise.resolve();

export function loadModel() {
  model ??= (async () => {
    const mesh = ml5.faceMesh({ maxFaces: 3 }); // one more than the app uses, to catch extra faces
    await mesh.ready;
    return mesh;
  })();
  return model;
}

// The model keeps the last face position to speed up video. For separate
// photos that leaks one photo into the next, so reset before every call and
// run calls one at a time.
function detect(source) {
  const run = queue.then(async () => {
    const mesh = await loadModel();
    mesh.model.reset();
    return mesh.detect(source);
  });
  queue = run.catch(() => {});
  return run;
}

function makeCanvas(width, height) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

async function drawPhoto(blob) {
  const url = URL.createObjectURL(blob);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const scale = Math.min(1, MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = makeCanvas(Math.round(img.naturalWidth * scale), Math.round(img.naturalHeight * scale));
    canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas;
  } finally {
    URL.revokeObjectURL(url);
  }
}

// iPhones save photos as HEIC. Only Safari opens it, and an iPhone turns it into a JPG when the
// photo is picked. A HEIC file picked in another browser, say one sent to a laptop, goes through
// heic-to instead. It turns the file into a JPG on the device, and loads (about 3MB) only the
// first time one is picked.
const HEIC_TO = {
  src: "https://unpkg.com/heic-to@1.6.7/dist/iife/heic-to.js",
  integrity: "sha384-f0j56i/85T2+bZ9Y5sSaw7lvxHImEr3LuncAm2tNkfvJdhfcNBPj7ES//QWvXCYC",
  crossOrigin: "anonymous",
};
let heicTo;
function loadHeicTo() {
  heicTo ??= new Promise((resolve, reject) => {
    const script = Object.assign(document.createElement("script"), HEIC_TO);
    script.onload = () => resolve(window.HeicTo);
    script.onerror = () => { heicTo = null; reject(new Error("heic-to failed to load")); }; // try again next time
    document.head.append(script);
  });
  return heicTo;
}
const isHeic = (file) => /^image\/hei[cf]/.test(file.type) || /\.hei[cf]$/i.test(file.name ?? "");

export async function loadPhoto(file) {
  try {
    return await drawPhoto(file);
  } catch {
    if (!isHeic(file)) throw new FaceError("badFile");
  }
  try {
    const convert = await loadHeicTo();
    return await drawPhoto(await convert({ blob: file, type: "image/jpeg", quality: 0.92 }));
  } catch {
    throw new FaceError("badFile");
  }
}

const eyeLine = (k) => ({
  angle: Math.atan2(k[263].y - k[33].y, k[263].x - k[33].x),
  gap: Math.hypot(k[263].x - k[33].x, k[263].y - k[33].y),
  x: (k[33].x + k[263].x) / 2,
  y: (k[33].y + k[263].y) / 2,
});

// How far the nose tip sits from the middle of the cheeks, along the eye line.
function headTurn(k, eyes) {
  const along = (p) => (p.x - eyes.x) * Math.cos(eyes.angle) + (p.y - eyes.y) * Math.sin(eyes.angle);
  const left = along(k[234]);
  const right = along(k[454]);
  return Math.abs((along(k[1]) - (left + right) / 2) / ((right - left) / 2));
}

// Throws when a face can't be compared fairly, returns its eye line when it can.
function checkFace(k, photo) {
  const eyes = eyeLine(k);
  const inside = (p) => p.x >= 0 && p.y >= 0 && p.x <= photo.width && p.y <= photo.height;
  if (!PARTS.faceShape.every((i) => inside(k[i]))) throw new FaceError("cutOff");
  if (eyes.gap < MIN_EYE_GAP) throw new FaceError("tooSmall");
  if (headTurn(k, eyes) > MAX_TURN) throw new FaceError("turned");
  return eyes;
}

// The landmarks of exactly `count` faces, ordered left to right.
function countFaces(faces, count) {
  if (faces.length < count) throw new FaceError(count === 1 ? "noFace" : "needTwo");
  if (faces.length > count) throw new FaceError(count === 1 ? "manyFaces" : "extraFaces");
  return faces.map((face) => face.keypoints).sort((a, b) => a[1].x - b[1].x);
}

// Checks the photo holds exactly `count` usable faces, and returns their eye lines left to right.
const pickFaces = (faces, photo, count) => countFaces(faces, count).map((k) => checkFace(k, photo));

// The measuring crop's middle on the photo: a little below the eyes.
function cropCenter(eyes) {
  const drop = 0.55 * eyes.gap;
  return [eyes.x - drop * Math.sin(eyes.angle), eyes.y + drop * Math.cos(eyes.angle)];
}

// Rotate the photo so the eyes are level and scale it so every face has the
// same eye gap. The model then sees nearly the same input for the same face.
function straighten(photo, eyes) {
  const crop = makeCanvas(CROP_SIZE, CROP_SIZE);
  const ctx = crop.getContext("2d");
  const [cx, cy] = cropCenter(eyes);
  ctx.fillStyle = FILL;
  ctx.fillRect(0, 0, CROP_SIZE, CROP_SIZE);
  ctx.translate(CROP_SIZE / 2, CROP_SIZE / 2);
  ctx.rotate(-eyes.angle);
  ctx.scale(CROP_SIZE / (CROP_SPAN * eyes.gap), CROP_SIZE / (CROP_SPAN * eyes.gap));
  ctx.translate(-cx, -cy);
  ctx.drawImage(photo, 0, 0);
  return crop;
}

const nearestToCenter = (faces) => faces.reduce((best, face) => {
  const off = (f) => Math.hypot(f.keypoints[1].x - CROP_SIZE / 2, f.keypoints[1].y - CROP_SIZE / 2);
  return off(face) < off(best) ? face : best;
});

// `left` and `right` keep the on-screen portrait to this person's side of a
// photo of two.
async function measure(photo, eyes, left, right) {
  const crop = straighten(photo, eyes);
  const faces = await detect(crop);
  if (faces.length === 0) throw new FaceError("noFace");
  return { points: nearestToCenter(faces).keypoints, photo, eyes, left, right };
}

// Reads `count` faces from a photo file or a canvas, left to right.
export async function readFaces(source, count = 1) {
  const photo = source instanceof Blob ? await loadPhoto(source) : source;
  const found = pickFaces(await detect(photo), photo, count);
  const between = (i) => (found[i].x + found[i + 1].x) / 2;
  const faces = [];
  for (const [i, eyes] of found.entries()) {
    faces.push(await measure(photo, eyes, i > 0 ? between(i - 1) : 0, i < found.length - 1 ? between(i) : photo.width));
  }
  // In a photo of two, each person has only their side of it. Both portraits zoom in by the same amount,
  // so the faces stay the same size, until each face sits in the middle of its square with photo on both
  // sides. Never closer than CLOSE_SPAN: past that, portraitBox moves the square off center instead.
  if (faces.length > 1) {
    const room = faces.map(({ eyes, left, right }) => (2 * Math.min(eyes.x - left, right - eyes.x)) / eyes.gap);
    const span = Math.max(CLOSE_SPAN, Math.min(PORTRAIT_SPAN, ...room));
    for (const face of faces) face.span = span;
  }
  return faces;
}

// The two tips a photo can still be taken with: it scores, just less fairly.
export const TIPS = ["level", "relax"];

// One face's problem code, a tip ("level" for a chin tipped up or down, "relax" for an open
// mouth), or null if it is ready.
function faceIssue(k, photo) {
  try {
    checkFace(k, photo);
  } catch (error) {
    if (error instanceof FaceError) return error.message;
    throw error;
  }
  if (Math.abs(chinTilt(k) - EYE_LEVEL_TILT) > FAIR_TILT_GAP) return "level";
  return isMouthOpen(k) ? "relax" : null;
}

// A quick pass for the live camera. `faces` holds each face's issue, left to right, once the
// photo has the right number of faces. `problem` is the one to fix first: a face that can't be
// used, then a tip, or null if the photo is ready.
export async function inspect(photo, count) {
  let points;
  try {
    points = countFaces(await detect(photo), count);
  } catch (error) {
    if (error instanceof FaceError) return { problem: error.message, faces: [] };
    throw error;
  }
  const faces = points.map((k) => faceIssue(k, photo));
  const problem = faces.find((issue) => issue && !TIPS.includes(issue)) ?? faces.find(Boolean) ?? null;
  return { problem, faces };
}

// The square on the photo that the on-screen portrait shows: hair to shoulders
// (closer in a photo of two, see readFaces), the eyes just above the middle. It
// fits the photo's height and this person's width. Their half of an upright
// photo of two is narrow, so it zooms in there rather than leave a thin strip of
// photo. Sideways it stays centered on the face, unless that would leave an
// empty strip: then it moves just enough to stay on this person's side.
function portraitBox({ photo, eyes, left, right, span = PORTRAIT_SPAN }) {
  const side = Math.min(span * eyes.gap, photo.height, right - left);
  const x = Math.min(Math.max(eyes.x - side / 2, left), right - side);
  const y = Math.min(Math.max(eyes.y + 0.25 * eyes.gap - side / 2, 0), photo.height - side);
  return { x, y, side };
}

// Only the part inside the photo, and inside this person's half of a two-person
// selfie, is drawn.
export function faceThumb(face, size) {
  const { x, y, side } = portraitBox(face);
  const { photo, left, right } = face;
  const [x0, x1] = [Math.max(x, left), Math.min(x + side, right)];
  const [y0, y1] = [Math.max(y, 0), Math.min(y + side, photo.height)];
  const thumb = makeCanvas(size, size);
  thumb.className = "photo";
  const k = size / side;
  thumb.getContext("2d").drawImage(photo, x0, y0, x1 - x0, y1 - y0, (x0 - x) * k, (y0 - y) * k, (x1 - x0) * k, (y1 - y0) * k);
  return thumb;
}

// The landmarks moved from the measuring crop onto a square of the photo (x, y, side)
// shown `size` px wide, for the scan marks. This undoes straighten().
function scanMarks({ eyes, points }, size, { x, y, side }) {
  const [cx, cy] = cropCenter(eyes);
  const [cos, sin, k] = [Math.cos(eyes.angle), Math.sin(eyes.angle), (CROP_SPAN * eyes.gap) / CROP_SIZE];
  return points.map((p) => {
    const [dx, dy] = [(p.x - CROP_SIZE / 2) * k, (p.y - CROP_SIZE / 2) * k];
    return { x: (cx + dx * cos - dy * sin - x) * size / side, y: (cy + dx * sin + dy * cos - y) * size / side };
  });
}

// On the portrait, cropped like portraitBox().
export const thumbPoints = (face, size) => scanMarks(face, size, portraitBox(face));

// On the whole photo, for a photo of both scanned at once.
export const photoPoints = (face, size) => scanMarks(face, size, { x: 0, y: 0, side: face.photo.width });

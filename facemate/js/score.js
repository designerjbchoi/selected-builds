// Face similarity math. Pure functions with no DOM, so the scoring can be
// tested on its own. Points are MediaPipe Face Mesh landmarks ({x, y, z}).

import { AVERAGE_FACES } from "./crowd.js?v=c7c98537";

export const PARTS = {
  forehead: [10, 109, 67, 103, 338, 297, 332, 151, 108, 69, 337, 299],
  eyebrows: [70, 63, 105, 66, 107, 55, 65, 52, 53, 46, 300, 293, 334, 296, 336, 285, 295, 282, 283, 276],
  eyes: [33, 7, 163, 144, 145, 153, 154, 155, 133, 173, 157, 158, 159, 160, 161, 246,
    263, 249, 390, 373, 374, 380, 381, 382, 362, 398, 384, 385, 386, 387, 388, 466],
  // Bridge, tip and base only. The nostril wings move when someone smiles.
  nose: [168, 6, 197, 195, 5, 4, 1, 19, 94, 2],
  mouth: [61, 146, 91, 181, 84, 17, 314, 405, 321, 375, 291, 409, 270, 269, 267, 0, 37, 39, 40, 185, 13, 14, 78, 308],
  faceShape: [10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377,
    152, 148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109],
};

export const LABELS = {
  forehead: "Forehead", eyebrows: "Eyebrows", eyes: "Eyes",
  nose: "Nose", mouth: "Mouth", faceShape: "Face Shape",
};

// Eyes, nose, forehead and the face edges barely move when someone smiles,
// so they decide how the two faces are lined up.
const ANCHORS = [...new Set([...PARTS.eyes, ...PARTS.nose, ...PARTS.forehead, 234, 454, 152, 10])];


const mean = (values) => values.reduce((sum, v) => sum + v, 0) / values.length;
const centerOf = (points) => ({ x: mean(points.map((p) => p.x)), y: mean(points.map((p) => p.y)) });

const add = (p, q) => ({ x: p.x + q.x, y: p.y + q.y, z: p.z + q.z });
const sub = (p, q) => ({ x: p.x - q.x, y: p.y - q.y, z: p.z - q.z });
const times = (p, k) => ({ x: p.x * k, y: p.y * k, z: p.z * k });
const dot = (p, q) => p.x * q.x + p.y * q.y + p.z * q.z;
const unit = (p) => times(p, 1 / Math.sqrt(dot(p, p)));

// The face's own directions, from the depth of each point: across is the eye line,
// down is forehead to chin.
function faceAxes(points) {
  const across = unit(sub(add(points[263], points[454]), add(points[33], points[234])));
  const chin = sub(points[152], points[10]);
  return { across, down: unit(sub(chin, times(across, dot(chin, across)))) };
}

// Selfies are rarely taken straight on. View the face from its own front, so a head
// turned or tipped a little stops mattering.
function faceForward(points) {
  const { across, down } = faceAxes(points);
  return points.map((p) => ({ x: dot(p, across), y: dot(p, down) }));
}

// How far the chin tips toward or away from the camera, in degrees. This one the math can't undo:
// a camera held higher or lower reshapes the nose and chin in the photo. Two photos of the same
// person score 95 on average when their tilts are within 3 degrees, 74 when 5 to 10 apart.
export const chinTilt = (points) => Math.asin(faceAxes(points).down.z) * 180 / Math.PI;
export const EYE_LEVEL_TILT = 6; // a straight-on face with the camera at eye level (the forehead leans back a little)
export const FAIR_TILT_GAP = 5;  // degrees of tilt the score takes in its stride

// Move the face to the origin and scale it to size 1, so photo size and
// position stop mattering.
function normalize(points) {
  const c = centerOf(ANCHORS.map((i) => points[i]));
  const moved = points.map((p) => ({ x: p.x - c.x, y: p.y - c.y }));
  const size = Math.sqrt(mean(ANCHORS.map((i) => moved[i].x ** 2 + moved[i].y ** 2)));
  return moved.map((p) => ({ x: p.x / size, y: p.y / size }));
}

// Turn face b to the angle that fits face a best, so a tilted head
// stops mattering.
function rotateOnto(a, b) {
  let cross = 0;
  let dot = 0;
  for (const i of ANCHORS) {
    cross += b[i].x * a[i].y - b[i].y * a[i].x;
    dot += b[i].x * a[i].x + b[i].y * a[i].y;
  }
  const angle = Math.atan2(cross, dot);
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
  return b.map((p) => ({ x: p.x * cos - p.y * sin, y: p.x * sin + p.y * cos }));
}

// Shape difference of one part, plus half of how far its center has moved.
function partDistance(a, b, ids) {
  const ca = centerOf(ids.map((i) => a[i]));
  const cb = centerOf(ids.map((i) => b[i]));
  const shape = Math.sqrt(mean(ids.map((i) =>
    (a[i].x - ca.x - (b[i].x - cb.x)) ** 2 + (a[i].y - ca.y - (b[i].y - cb.y)) ** 2)));
  return shape + 0.5 * Math.hypot(ca.x - cb.x, ca.y - cb.y);
}

// 100 for the same face, 50 at the typical distance, close to 0 far beyond it.
const toScore = (distance, typical) => 100 * 2 ** -((distance / typical) ** 2);

// Lip gap in eye gaps. Above this the mouth reads as open. An open mouth or a
// big smile lowers the mouth and nose scores, even for the same person.
const OPEN_MOUTH = 0.08;
export const isMouthOpen = (k) =>
  Math.hypot(k[13].x - k[14].x, k[13].y - k[14].y) / Math.hypot(k[33].x - k[263].x, k[33].y - k[263].y) > OPEN_MOUTH;

// A face seen front-on, centered and scaled to size 1.
const shapeOf = (points) => normalize(faceForward(points));

// Distance per part between two shapes, after turning b to fit a.
function partGaps(a, b) {
  const turned = rotateOnto(a, b);
  return Object.fromEntries(Object.entries(PARTS).map(([name, ids]) => [name, partDistance(a, turned, ids)]));
}

// The yardstick that makes the score fair to every face. Some faces sit in a crowded part of face
// space, where strangers' shapes vary less. A single fixed distance made them look alike too easily.
// So each face gets its own: per part, the mean distance to its nearest few average faces in a
// balanced crowd (crowd.js). It is scaled so a typical pair of strangers still scores about 50.
// In tests on FairFace's seven groups, it cut the gap between the groups' typical stranger scores
// from almost 8 points to under 3. Accuracy stayed about the same. It never looks at anyone's group.
const NEAREST = 4;
const CROWD_SCALE = 1.698;
function yardstick(shape) {
  const gaps = AVERAGE_FACES.map((average) => partGaps(shape, average));
  return Object.fromEntries(Object.keys(PARTS).map((name) => {
    const nearest = gaps.map((g) => g[name]).sort((x, y) => x - y).slice(0, NEAREST);
    return [name, CROWD_SCALE * mean(nearest)];
  }));
}

export function compareFaces(pointsA, pointsB) {
  const [a, b] = [shapeOf(pointsA), shapeOf(pointsB)];
  const [yardA, yardB] = [yardstick(a), yardstick(b)];
  const parts = {};
  for (const [name, distance] of Object.entries(partGaps(a, b))) {
    parts[name] = Math.round(toScore(distance, (yardA[name] + yardB[name]) / 2));
  }
  const total = Math.round(mean(Object.values(parts)));
  return { parts, total };
}

// What share of 27,966 pairs of strangers scored below 0, 5, 10 and so on up to 100. The pairs come
// from 237 well-taken FairFace portraits, 28 to 35 from each of its seven groups, none of them in
// the crowd. Half score under 47, 1 in 35 reach 75 and 1 in 400 reach 85.
const BELOW = [0, 0, 0, 1, 3, 7, 13, 21, 32, 44, 57, 69, 80, 88, 94, 97, 99, 100, 100, 100, 100];

// The share of those stranger pairs (0 to 100) that scored below a total.
export function strangerShare(total) {
  const i = Math.min(Math.floor(total / 5), 19);
  return BELOW[i] + (BELOW[i + 1] - BELOW[i]) * (total / 5 - i);
}

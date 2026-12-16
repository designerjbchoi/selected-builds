// Selfie camera. Shows the front camera, coaches the pose while it runs, and
// returns the photo as a canvas, or null if the person cancels.

import { inspect, TIPS } from "./face.js?v=3c412170";
import { writeSentences } from "./text.js?v=2e1f6d5f";
import { COACHING, FACE_TAGS, MISSED } from "./copy.js?v=fb949a60";

const CHECK_EVERY_MS = 400;
// A phone held upright. Its front camera gives a portrait picture. Asked for 16:9, it cuts off the
// sensor's sides, so the app asks for the sensor's whole 4:3 instead. Zoom is left as the camera
// sets it: zooming out shrinks the picture inside the view on some iPhones. Laptops keep their 16:9 webcam.
const phone = matchMedia("(max-width: 639px)");

export class CameraError extends Error {}
export const hasCamera = Boolean(navigator.mediaDevices?.getUserMedia);

const dialog = document.querySelector("#camera");
const video = dialog.querySelector("video");
const hint = dialog.querySelector(".camera-hint");
const shutter = dialog.querySelector("#shutter");
const tags = [...dialog.querySelectorAll(".face-tag")];
// iPhones draw the camera's first frames, and the frames after the phone turns, small in the middle of
// the view until the picture settles at its new size. The video stays hidden until its size has held
// this long, then fades in (style.css), so the view goes from empty to the full picture in one step.
const SETTLE_MS = 300;
let reveal;
const settle = () => { clearTimeout(reveal); reveal = setTimeout(() => video.classList.add("live"), SETTLE_MS); };
function showWhenSettled() {
  video.classList.remove("live");
  clearTimeout(reveal);
  reveal = setTimeout(settle, 500); // a picture that keeps its size sends no resize
}
video.addEventListener("resize", () => { if (!video.classList.contains("live")) settle(); }); // it took its new size
matchMedia("(orientation: portrait)").addEventListener("change", () => { if (dialog.open) showWhenSettled(); });

// Paces the pose checks. Unlike the wait in motion.js, it keeps its timing when motion is reduced.
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// One frame of exactly what the preview shows. The video is cut to the
// preview's shape at the edges, then flipped like a mirror.
function grab() {
  const shape = video.clientWidth / video.clientHeight;
  const [width, height] = [video.videoWidth, video.videoHeight];
  const [cutWidth, cutHeight] = width / height > shape ? [height * shape, height] : [width, width / shape];
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(cutWidth);
  canvas.height = Math.round(cutHeight);
  const ctx = canvas.getContext("2d");
  ctx.translate(canvas.width, 0);
  ctx.scale(-1, 1);
  ctx.drawImage(video, (width - cutWidth) / 2, (height - cutHeight) / 2, cutWidth, cutHeight, 0, 0, canvas.width, canvas.height);
  return canvas;
}

// A tag under each oval says what that face needs, so two people know who should move.
// Hidden until the camera sees the right number of faces.
function tag(faces) {
  tags.forEach((el, i) => {
    el.hidden = i >= faces.length;
    el.dataset.ready = !faces[i];
    el.textContent = FACE_TAGS[faces[i] ?? "ready"];
  });
}

// The live line. After a missed shot it stays red until the pose is fixed.
function tell(problem) {
  const missed = hint.dataset.tone === "error";
  if (missed && problem && !TIPS.includes(problem)) return;
  hint.dataset.tone = "";
  writeSentences(hint, COACHING[problem ?? "ok"]);
}

function warn(problem) {
  hint.dataset.tone = "error";
  writeSentences(hint, MISSED[problem] ?? COACHING[problem]);
}

async function coach(count, isOpen) {
  while (isOpen()) {
    if (video.classList.contains("live")) { // once it shows: the slow first check would stall the fade
      const seen = await inspect(grab(), count).catch(() => null); // the model failed: the last line stays
      if (seen && isOpen()) {
        tag(seen.faces);
        tell(seen.problem);
      }
    }
    await wait(CHECK_EVERY_MS);
  }
}

// keys: whose photo this is ("you", "them" or both), so the ovals take that person's color.
export const closeCamera = () => dialog.close();

export async function takePhoto(keys) {
  const count = keys.length;
  let stream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: "user", width: { ideal: 1920 }, height: { ideal: phone.matches ? 1440 : 1080 } },
      audio: false,
    });
  } catch (error) {
    throw new CameraError({ NotAllowedError: "cameraBlocked", NotReadableError: "cameraBusy" }[error.name] ?? "noCamera");
  }

  let open = true;
  const done = new Promise((resolve) => {
    // Checks the shot before closing. A tip still lets the photo through, anything else asks for another try.
    shutter.onclick = async () => {
      shutter.disabled = true;
      const photo = grab();
      const { problem } = await inspect(photo, count).catch(() => ({ problem: null })); // the model failed: reading the photo says so
      if (!open) return;
      if (problem && !TIPS.includes(problem)) { shutter.disabled = false; return warn(problem); }
      resolve(photo); // the camera stays up until the photo is read (closeCamera), so the step never shows empty first
    };
    dialog.addEventListener("close", () => {
      open = false;
      stream.getTracks().forEach((track) => track.stop());
      video.srcObject = null;
      resolve(null);
    }, { once: true });
  });

  shutter.disabled = false;
  dialog.dataset.count = count;
  dialog.dataset.who = keys.join(" ");
  hint.dataset.tone = "";
  tag([]);
  writeSentences(hint, COACHING[count === 1 ? "noFace" : "needTwo"]);
  showWhenSettled();
  video.srcObject = stream;
  dialog.showModal();
  dialog.focus(); // the window itself, not Cancel, so no focus ring shows on a button nobody chose
  try {
    await video.play();
  } catch (error) {
    dialog.close(); // which stops the camera
    throw error;
  }
  coach(count, () => open);
  return done;
}

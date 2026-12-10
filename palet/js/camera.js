// The selfie camera for the photo screen. The photo library is never opened.
// takeSelfie(onUse) opens a camera screen. After a photo is taken, the user can
// use it, take it again, or cancel. onUse(photo) gets the photo as a small JPEG text.
//
// Two ways to open the camera:
// 1. Inside the app (getUserMedia). The browser only allows this on https or on localhost.
// 2. If that is not allowed (for example http on a phone over Wi-Fi), a file box with
//    capture="user" opens the phone's front camera right away, without the photo library.
import { el, button, phone } from './ui.js';

const MAX_SIDE = 900;   // pixels on the long side. LocalStorage is small, so photos are made smaller
const QUALITY = 0.8;    // JPEG quality
const RATIO = 4 / 5;    // photo shape: width / height, the same as the photo boxes and the camera box (styles.css)

// draws a picture (video or image) into a 4:5 photo, cut from the middle like "cover"
function toPhoto(source, width, height, mirror) {
  const cutW = Math.min(width, height * RATIO);
  const cutH = cutW / RATIO;
  const outH = Math.min(MAX_SIDE, Math.round(cutH));
  const outW = Math.round(outH * RATIO);
  const canvas = document.createElement('canvas');
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext('2d');
  if (mirror) { ctx.translate(outW, 0); ctx.scale(-1, 1); } // a selfie is saved the way the user saw it
  ctx.drawImage(source, (width - cutW) / 2, (height - cutH) / 2, cutW, cutH, 0, 0, outW, outH);
  return canvas.toDataURL('image/jpeg', QUALITY);
}

function fileToPhoto(file) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => { resolve(toPhoto(img, img.naturalWidth, img.naturalHeight, false)); URL.revokeObjectURL(img.src); };
    img.onerror = reject;
    img.src = URL.createObjectURL(file);
  });
}

export function takeSelfie(onUse) {
  const canLive = window.isSecureContext && navigator.mediaDevices?.getUserMedia;
  const screen = el('div', { class: 'camera', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Snap a selfie' });
  const frame = el('div', { class: 'camera-frame' });
  const controls = el('div', { class: 'camera-controls' });
  let stream = null;

  const close = () => {
    if (stream) stream.getTracks().forEach((track) => track.stop()); // turn the camera off
    document.removeEventListener('keydown', onKey);
    screen.remove();
  };
  const onKey = (event) => { if (event.key === 'Escape') close(); };
  document.addEventListener('keydown', onKey);

  const cancelButton = () => button('Cancel', close, 'secondary');

  // after a photo is taken: use it, take it again, or cancel (the main button is at the bottom)
  const review = (photo, retake) => {
    frame.replaceChildren(el('img', { src: photo, alt: 'The photo you just took' }));
    controls.replaceChildren(
      cancelButton(),
      button('Retake', retake, 'secondary'),
      button('Use Photo', () => { close(); onUse(photo); }),
    );
  };

  const problem = (text, tryAgain) => {
    frame.replaceChildren(el('p', { class: 'camera-message' }, text));
    controls.replaceChildren(cancelButton(), button('Try Again', tryAgain));
  };

  // way 1: the camera picture shows inside the app
  const live = async () => {
    const video = el('video', { autoplay: true, muted: true, playsInline: true, 'aria-label': 'Camera' });
    video.setAttribute('playsinline', ''); // needed on iPhone so the video stays inside the page
    frame.replaceChildren(video);
    const shutter = el('button', { type: 'button', class: 'shutter', 'aria-label': 'Take photo', disabled: true });
    controls.replaceChildren(el('div', { class: 'camera-shoot' }, shutter), cancelButton());
    try {
      if (!stream) stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 1920 } }, audio: false }); // only a size wish, no shape, so the phone gives its normal selfie view
      // if the phone gives its zoom range, use the widest view, like the phone's own selfie camera
      const track = stream.getVideoTracks()[0];
      const zoom = track?.getCapabilities?.().zoom;
      if (zoom && typeof zoom.min === 'number') await track.applyConstraints({ advanced: [{ zoom: zoom.min }] }).catch(() => {});
      video.srcObject = stream;
      await video.play();
      shutter.disabled = false;
      shutter.onclick = () => review(toPhoto(video, video.videoWidth, video.videoHeight, true), live);
    } catch {
      problem('We couldn’t open the camera. Please allow camera access and try again.', live);
    }
  };

  // way 2: the phone's own camera opens, then the photo comes back here
  const native = () => {
    const input = el('input', { type: 'file', accept: 'image/*', capture: 'user', hidden: true });
    input.setAttribute('capture', 'user');
    input.addEventListener('change', async () => {
      const file = input.files[0];
      input.remove();
      if (!file) return;
      try { review(await fileToPhoto(file), native); } catch { problem('That photo didn’t work. Please try again.', native); }
    });
    screen.append(input);
    input.click();
  };

  screen.append(el('p', { class: 'camera-title' }, 'Snap a selfie'), el('div', { class: 'camera-stage' }, frame), controls);
  phone().append(screen);
  if (canLive) live();
  else {
    frame.replaceChildren(el('p', { class: 'camera-message' }, 'Opening the camera…'));
    controls.replaceChildren(button('Open Camera', native), cancelButton());
    native();
  }
}

// The selfie camera for the photo screen. The photo library is never opened.
// takeSelfie(onUse) opens a camera screen. After a photo is taken, the user can
// use it, take it again, or cancel. onUse(photo) gets the photo as a small JPEG text.
//
// Two ways to open the camera:
// 1. Inside the app (getUserMedia). The browser only allows this on https or on localhost.
// 2. If that is not allowed (for example http on a phone over Wi-Fi), a file box with capture="user"
//    is used. It opens the phone's front camera right away, without the photo library.
import { el, button, phone } from './ui.js';

const MAX_SIDE = 900;   // pixels on the long side. LocalStorage is small, so photos are made smaller
const QUALITY = 0.8;    // JPEG quality
const RATIO = 4 / 5;    // photo shape: width / height, the same as the photo boxes and the camera box (styles.css)

// draws the middle 4:5 part of a picture (video or image, width x height) over the whole 4:5 canvas, like "cover".
// The live camera picture and the saved photo are both drawn here, so the photo is exactly what the user saw.
// (On an iPhone, the video's own "cover" cut showed less than the photo, so the photo looked zoomed out)
function drawCut(canvas, source, width, height, mirror) {
  const cutW = Math.min(width, height * RATIO);
  const cutH = cutW / RATIO;
  const ctx = canvas.getContext('2d');
  ctx.setTransform(mirror ? -1 : 1, 0, 0, 1, mirror ? canvas.width : 0, 0); // a selfie works like a mirror
  ctx.drawImage(source, (width - cutW) / 2, (height - cutH) / 2, cutW, cutH, 0, 0, canvas.width, canvas.height);
}

function toPhoto(source, width, height, mirror) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(Math.min(width, height * RATIO, MAX_SIDE * RATIO));
  canvas.height = Math.round(canvas.width / RATIO);
  drawCut(canvas, source, width, height, mirror);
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

  // way 1: the camera picture shows inside the app. The video plays hidden, and each picture of it is drawn
  // on the screen the same way the photo will be cut (drawCut)
  const live = async () => {
    const video = el('video', { autoplay: true, muted: true, playsInline: true });
    video.setAttribute('playsinline', ''); // needed on iPhone so the video stays inside the page
    const view = el('canvas', { role: 'img', 'aria-label': 'Camera' });
    const show = () => {
      if (!view.isConnected) return; // the photo was taken or the camera closed
      const width = Math.round(frame.clientWidth * (window.devicePixelRatio || 1));
      if (view.width !== width) Object.assign(view, { width, height: Math.round(width / RATIO) });
      if (video.videoWidth) drawCut(view, video, video.videoWidth, video.videoHeight, true);
      requestAnimationFrame(show);
    };
    frame.replaceChildren(video, view);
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
      show();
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

// The button that keeps the art: a still picture and a 10-second video of the art moving.
// On a phone it opens the share sheet, where "Save 2 Items" puts both in Photos.
// On a laptop it downloads both files into the Downloads folder.
// The files are made only when the button is first tapped. Making them takes a while (the video takes 10 seconds)
// and draws the art again and again, which made the moving art on the screen stop and stutter on a phone.
// Once made, they are kept for the day (art.js), so the next tap saves at once.
import { el, button, toast, sheet, wait } from './ui.js';

// true on a phone or tablet (a finger, not a mouse)
export const onPhone = () => window.matchMedia('(pointer: coarse)').matches;

// the words on a save button: "Save to Photos" on a phone, and the laptop words (for example "Download My Art") otherwise
export const saveLabel = (laptopLabel) => (onPhone() ? 'Save to Photos' : laptopLabel);

// a small sheet that asks if they want to keep the art: Cancel, and the save button (it closes the sheet when done)
export function saveArtSheet(title, sub, laptopLabel, files) {
  let close = null;
  close = sheet([
    el('h2', {}, title),
    el('p', { class: 'muted small' }, sub),
    el('div', { class: 'row' }, button('Cancel', () => close(), 'secondary'),
      keepArtButton(saveLabel(laptopLabel), files, 'primary', { onDone: () => close() })),
  ]);
}

// files: a function that makes the files to keep (it gives back a promise of, for example, [picture, video]).
// A file that failed is null and is left out.
// kind: 'secondary' (outlined) or 'primary' (filled).
// onDone (optional) runs after the files are saved, for example to close the sheet the button is in.
// When saving is done, a short "Download complete" message shows.
export function keepArtButton(label, files, kind = 'secondary', { onDone = null } = {}) {
  const phone = onPhone();
  let ready = null;
  let making = null;
  let next = 0; // on a phone without the share sheet, one file is saved per tap. This is the next one
  // the files start being made at the first tap
  const startMaking = () => (making ??= Promise.resolve().then(files).then((list) => (ready = list.filter(Boolean)), () => (ready = [])));
  const showLabel = (text, ms = 0) => {
    saveButton.textContent = text;
    if (ms) setTimeout(() => { saveButton.textContent = label; }, ms);
  };
  const saveButton = button(label, async () => {
    if (!ready) {
      startMaking();
      // still making the video. Phones only open the share sheet right after a tap, so on a phone the user taps again
      showLabel('Getting your video ready…');
      saveButton.disabled = true;
      await making;
      saveButton.disabled = false;
      if (phone && ready.length) { showLabel('Ready! Tap to save'); return; }
    }
    if (!ready.length) { showLabel('Couldn’t save. Try again', 2500); return; }
    if (phone && navigator.canShare?.({ files: ready })) {
      try {
        await navigator.share({ files: ready });
        showLabel(label);
        toast('Saved');
        onDone?.();
        return;
      } catch (error) {
        if (error.name === 'AbortError') { showLabel(label); return; } // the user closed the share sheet
      }
    }
    // a phone without the share sheet (an http address): a phone only lets one download happen for each tap.
    // So the picture is saved on this tap and the video on the next one
    if (phone) {
      downloadFile(ready[next], 60000); // a phone may ask first, so the file stays available for a minute
      next += 1;
      if (next < ready.length) { showLabel('Tap again to save the video'); return; }
      next = 0;
      showLabel(label);
      toast(ready.length > 1 ? 'Download complete' : 'Picture saved. This phone couldn’t make the video');
      onDone?.();
      return;
    }
    // download the files one after another (laptop)
    for (const file of ready) {
      downloadFile(file, 1000);
      await wait(400);
    }
    showLabel(label);
    toast('Download complete');
    onDone?.();
  }, kind);
  return saveButton;
}

// starts the download of one file. keepMs: how long the file stays available after the tap
export function downloadFile(file, keepMs) {
  const url = URL.createObjectURL(file);
  const link = el('a', { href: url, download: file.name });
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), keepMs);
}

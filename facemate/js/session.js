// Keeps this visit in the tab's own storage: the faces read so far, the screen and the
// chosen relationship. A reload then picks up where it left off. The storage stays on the
// device and is cleared when the tab closes.
const KEY = "facemate";

export const load = () => {
  try {
    return JSON.parse(sessionStorage.getItem(KEY)) ?? {};
  } catch {
    return {};
  }
};

// A full tab storage only means a reload starts over.
export function save(visit) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(visit));
  } catch {}
}

// A face is its landmarks plus the photo they were read from, kept as a JPEG.
// Packed once per face, since the same face is saved again on every screen change.
const packed = new WeakMap();
export function packFace(face) {
  if (!packed.has(face)) packed.set(face, { ...face, photo: face.photo.toDataURL("image/jpeg", 0.92) });
  return packed.get(face);
}

export async function unpackFace(data) {
  const photo = new Image();
  photo.src = data.photo;
  await photo.decode();
  const face = { ...data, photo };
  packed.set(face, data);
  return face;
}

// Loads the 50 personas once.
const PERSONAS_URL = 'data/personas.json';
const TOPICS_URL = 'data/icebreaker-topics.json';

let personas = null;
let topics = null;

export async function loadPersonas() {
  if (!personas) {
    const response = await fetch(PERSONAS_URL);
    if (!response.ok) throw new Error(`Could not load personas: ${response.status}`);
    personas = await response.json();
  }
  return personas;
}

export async function loadPersona(id) {
  return (await loadPersonas()).find((persona) => persona.id === id);
}

export async function loadTopics() {
  if (!topics) topics = await (await fetch(TOPICS_URL)).json();
  return topics;
}

// Downloads and unpacks photos ahead of time, because a phone takes a while to load a big photo. Then a screen
// can show them at once instead of an empty dark box for a moment. The pictures are kept here so the phone keeps them ready.
const readyPhotos = new Map();
export function preloadPhotos(urls) {
  return Promise.all(urls.filter(Boolean).map((url) => {
    if (!readyPhotos.has(url)) {
      const image = new Image();
      image.src = url;
      readyPhotos.set(url, image.decode().catch(() => {}).then(() => image));
    }
    return readyPhotos.get(url);
  }));
}

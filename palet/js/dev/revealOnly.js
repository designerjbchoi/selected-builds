// A link that only plays the merged art surprise, to check it again and again:
//   http://localhost:8000/?reveal=Karim
// It uses the user saved in this browser (their journal art) and the persona named in the link.
// With no user saved, it uses the persona Maya as the user. With no name, it uses the second person
// the user asked to chat (or the first). It never changes the saved progress. "Play Again" plays it once more.
import { state } from '../state.js';
import { el, button } from '../ui.js';
import { loadPersonas } from '../personas.js';
import { playTogether } from '../together.js';
import { drawMerged, personaSeed, ourArtFiles, clearArt } from '../art.js';

export const REVEAL_LINK = new URLSearchParams(location.search).get('reveal');

export async function revealOnly(root) {
  sessionStorage.setItem('palet.splash', '1'); // no splash here
  const all = await loadPersonas();
  const maya = all.find((p) => p.name === 'Maya');
  const me = state.analysis ? { analysis: state.analysis, seed: state.seed } : { analysis: maya.analysis, seed: 4242 };
  const wanted = REVEAL_LINK.trim().toLowerCase();
  const asked = state.chatRequests ?? [];
  const them = all.find((p) => p.name.toLowerCase() === wanted)
    ?? all.find((p) => p.id === (asked[1] ?? asked[0]))
    ?? all.find((p) => p.name === 'Karim');
  document.title = `Palet (merged art: ${them.name})`;

  async function play() {
    clearArt();
    root.replaceChildren();
    let current = true;
    const finish = await playTogether({
      myAnalysis: me.analysis, mySeed: me.seed, theirAnalysis: them.analysis, theirSeed: personaSeed(them.id), theirName: them.name,
      makeFiles: () => ourArtFiles(me.analysis, me.seed, them.analysis, personaSeed(them.id), them.name),
      isCurrent: () => current,
    });
    // after "Start Chatting": the chat background under the art, and a button to play it again
    const bg = el('div', { class: 'art' });
    root.append(el('div', { class: 'screen chat-screen reveal-only' },
      el('div', { class: 'chat-bg' }, bg),
      el('div', { class: 'reveal-only-box' },
        el('p', {}, `Merged art with ${them.name}`),
        button('Play Again', () => { current = false; play(); }))));
    requestAnimationFrame(() => drawMerged(bg, me.analysis, me.seed, them.analysis, personaSeed(them.id), 'background', { seconds: 10 }));
    if (finish) requestAnimationFrame(() => requestAnimationFrame(() => finish()));
  }
  play();
}

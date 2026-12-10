// The first screen: how Palet works, a note that everyone in it is fictional, and an access code field if one is set.
import { state } from '../state.js';
import { el, page, button, field } from '../ui.js';
import { getConfig, checkCode } from '../ai/index.js';

// Only what a new user needs to know. The surprises (the art and the merged art) are not told here.
const STEPS = [
  ['Write', 'Answer today’s question and two short follow-ups.'],
  ['Look', 'Pick who you’d like to meet, based on your art and theirs.'],
  ['Choose', 'See the profiles of those who picked you too, then choose who to chat with.'],
  ['Talk', 'Chat with the people you chose.'],
];

export async function render(root, { go }) {
  const config = await getConfig();
  const codeInput = el('input', { class: 'input', type: 'text', autocomplete: 'off', placeholder: 'Access code', value: state.accessCode });
  const codeField = config.needsCode ? field('Access code', codeInput, 'Enter the code you were given.') : null;

  const start = async () => {
    // the first check may have failed (offline for a moment), so ask again. Skipping a code the server wants
    // would get every AI call refused later. A code field appears instead
    if (!config.needsCode && (await getConfig()).needsCode) return go('welcome');
    if (config.needsCode) {
      const code = codeInput.value.trim();
      let ok = false;
      try {
        ok = await checkCode(code);
      } catch {
        // the server could not be reached (for example the Wi-Fi dropped), so say so instead of doing nothing
        return codeField.showError('We couldn’t check the code just now. Check the connection and try again.');
      }
      if (!ok) return codeField.showError('That code didn’t work. Check it and try again.');
      return go('profile', { accessCode: code });
    }
    go('profile');
  };

  const logo = el('p', { class: 'logo' }, 'Palet');
  root.append(page({
    body: [
      logo,
      el('p', { class: 'sub' }, 'Here’s how it works.'),
      el('ol', { class: 'how' },
        ...STEPS.map(([name, text], i) => el('li', {}, el('span', { class: 'num' }, String(i + 1)),
          el('div', {}, el('b', {}, name), el('span', {}, text))))),
      el('p', { class: 'small welcome-note' }, 'A prototype. Everyone you meet is fictional, and their photos are AI-generated.'),
      codeField,
    ],
    actions: [button('Get Started', start)],
    className: 'welcome-screen',
  }));
}

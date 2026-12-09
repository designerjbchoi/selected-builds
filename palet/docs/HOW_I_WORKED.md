# How I worked

I made Palet on my own, from research to a working prototype that runs on a phone with a live AI. This page covers the parts I designed, how I tracked decisions and how I checked the work.

## What I designed

- **Product scope:** the reveal order, and what each stage may show.
- **AI boundaries:** the AI reads and labels text, and code decides the art and the matching. Every keyword needs a quote from the user's words, some topics are banned, and the AI never speaks as a person.
- **The content:** the 30 journal questions, the 30-keyword list and its scoring, and the voice and journals of all 50 personas.
- **Art rules:** which category controls which part of the picture, the palettes and the merge rules.

## The decision log

I kept a log of 292 decisions. Each entry records what was decided and why. When a decision changed, the old entry stayed, marked with the entry that replaced it. For example, my first plan had personas accept a chat by chance, with better odds for higher similarity. A later entry replaced it with personas that always say yes, and the first entry still shows the reason for the change. The decisions that shaped the product most are in [KEY_DECISIONS.md](KEY_DECISIONS.md).

## Checks on every change

Before I kept a change, I checked four things:

- The app runs at 390 px width with no console errors.
- The first-match screen receives only the allowed fields, with no photos.
- The reveal order still holds: words and art first, photos after a mutual match, merged art at the chat.
- The flow I planned to test stays the same.

## Measuring the AI

I measured the model's output against the rules and changed the prompts until the numbers improved.

- **One-word follow-ups:** questions that could be answered in one word went down to 0 in 20 tries after a prompt fix.

The keyword spread and opening-line results are in [AI_PIPELINE.md](AI_PIPELINE.md).

A test page also confirmed that the same input always gives the same pixels, and that merged art is the same in either order.

## Testing on a real iPhone

I used the prototype as a home-screen app on my iPhone. That found problems a laptop browser never showed, and led to 15 iPhone-specific fixes before the user test. Two examples:

- **Slow start:** moving art now starts in 0.10 seconds instead of 0.23.
- **Blocky art:** Safari enlarged the 600 x 600 drawing roughly, so every hidden drawing layer now uses smooth scaling.

## Testing with people

Five testers used the prototype, and all five reached the first chat. Their sessions changed the design. See [USER_TESTING.md](USER_TESTING.md).

## What I would do next

- Log every fallback during testing, so a backup path can never hide a failure (one did once, see [AI_PIPELINE.md](AI_PIPELINE.md#where-it-fails)).
- Turn the four checks above into automated browser tests that run on every change.

# How I worked

I made Palet on my own, from research to a working prototype that runs on a phone with a live AI. This page covers what I decided, how I tracked it and how I checked the work.

## What I decided

- **Product scope:** the reveal order, and what each stage may show.
- **AI boundaries:** the AI reads and labels text, and code decides the art and the matching. Every keyword needs a quote from the user's words, some topics are banned, and the AI never speaks as a person.
- **The content:** the 30 journal questions, the 30-keyword list and its scoring, and the voice and journals of all 50 personas.
- **Art rules:** which category controls which part of the picture, the palettes and the merge rules.

## The decision log

Alongside a weekly weblog, I kept a log of 292 decisions. Each entry records what was decided and why. When a decision changed, the old entry stayed, marked with the entry that replaced it. The decisions that shaped the product most are in [KEY_DECISIONS.md](KEY_DECISIONS.md). Three examples:

- **Code computes similarity, not the AI:** the same writing always gives the same result, and every match can be explained.
- **Personas always say yes:** the first plan had personas accept by chance. A fictional person turning down a real tester would hurt for no reason and cut the test short. The trade-off is that rejection and waiting stayed untested.
- **No build tools:** plain HTML, CSS and JavaScript, so every file can be opened and read as it is. Code comments are in plain English, so people outside engineering can follow a file too.

## Checks on every change

Every change had to pass the same written checks:

- The app runs at 390 px width with no console errors.
- The first-match screen receives only the allowed fields, with no photos.
- The reveal order still holds.
- The change stays in scope and does not affect the research.

## Code reviews

I ran three full code reviews of the app and one of the art engine.

- **First review:** it found 7 bugs, 8 groups of duplicated code and 4 groups of dead code. All were fixed.
- **A hidden failure:** it also found a fallback that quietly hid a failed AI step. The points card had been showing backup text all along. I fixed it before the user test.
- **Last review:** the full flow ran in headless Chrome at 390 x 844 with no console errors.

## Measuring the AI

I measured the model's output against the rules and changed the prompts until the numbers improved.

- **One-word follow-ups:** questions that could be answered in one word went down to 0 in 20 tries after a prompt fix.
- **Keyword spread:** "Warm" was the top personality keyword for 37 of 50 personas. A few rounds of prompt changes brought it down to 12, so the art became more varied.
- **Opening lines:** in a final test, 56 of 56 passed the checks on the first try.
- **Model setting:** a faster setting was available, but it found fewer keywords, so I kept the slower, more careful one.

A test page also confirmed that the same input always gives the same pixels, and that merged art is the same in either order.

## Testing on a real iPhone

I used the prototype as a home-screen app on my iPhone. That found problems a laptop browser never showed, and led to 15 iPhone-specific fixes before the user test. Two examples:

- **Slow start:** moving art now starts in 0.10 seconds instead of 0.23.
- **Blocky art:** Safari enlarged the 600 x 600 drawing roughly, so every hidden drawing layer now uses smooth scaling.

## Testing with people

Five testers used the prototype, and all five reached a chat. Their sessions changed the design. See [USER_TESTING.md](USER_TESTING.md).

## What I would do next

- Log every fallback during testing, so a backup path can never hide a failure again.
- Turn the written checks into automated browser tests that run on every change.

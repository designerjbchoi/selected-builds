# How I worked

Palet is a working product. People use it on their own phone, with a live AI. I made it on my own, and five testers went from the first journal to the first chat.

This document covers what I decided, how I kept track of those decisions, and how I checked that the product did what it should.

## What I decided and made

- **Product scope.** The three-stage reveal order, and what each stage may show.
- **AI boundaries.** The AI reads and labels text, and code decides the art and the matching. Every keyword needs quoted evidence, some topics are banned, and the AI never speaks as a person.
- **The writing.** The 30 journal questions, and the 30-keyword list with its scoring rules.
- **Art rules.** Which category controls which part of the picture, the palettes and the merge rules.
- **The design system.** IA, wireframes, screens, brand, tokens and accessibility targets.
- **The 50 personas.** Who they are, how each one writes, and the final text of every journal and reply.
- **The user study.** The testing plan, the sessions and the analysis.

Two technical choices keep the code easy to read and review. There are no build tools, only plain HTML, CSS and JavaScript, so every file can be opened and read as it is. And every code comment is in very plain English, so anyone on a team, not only engineers, can follow a file.

## The decision log

I kept a log of 292 decisions during the build. Each entry records what was decided and why. When a decision changed, the old entry stayed, marked with the one that replaced it. The decisions that shaped the product most are in [KEY_DECISIONS.md](KEY_DECISIONS.md). Three examples:

- **Code computes similarity, not the AI.** The same writing always gives the same result, and every match can be explained.
- **Personas always say yes.** The first plan had personas accept by chance. I changed it so that no tester would be rejected by a fictional person, and every tester could reach every stage of the test.
- **No build tools.** Plain files that can be read and explained one by one.

## How I checked the work

**Acceptance checks on every change.** Each change had to pass the same written checks:

- The app runs in a browser at 390 px width with no console errors.
- The first-match screen receives only the allowed fields, with no photos.
- The reveal order still holds.
- The change does not interfere with the research, and it stays in scope.

**Code reviews.** I ran three full code reviews of the app and one of the art engine. The first one found 7 bugs, 8 groups of duplicated code and 4 groups of dead code, and all of them were fixed. It also found a fallback that had been quietly hiding a failed AI step on the points card. The last review ran the full flow in headless Chrome at 390 x 844 with no console errors.

**Testing how the AI behaves.** I measured the model's output against the rules and changed the prompts until the numbers improved:

- One-word follow-up questions went down to 0 in 20 tries after a prompt fix.
- "Warm" had been the top personality keyword for 37 of 50 personas. A few rounds of prompt changes brought it down to 12, so the art became more varied.
- In a final test, 56 of 56 opening lines passed the checks on the first try.

**Checking the art.** A test page confirmed that the same input always gives the same pixels, and that merged art is the same in either order.

**Using it on a real phone.** I used the app on an iPhone as a home-screen app. That found problems a desktop browser never showed, and led to 15 iPhone-specific fixes.

**Testing with people.** Five testers used the prototype, and I changed the design based on what they did. See [USER_TESTING.md](USER_TESTING.md).

## What I would do next

- Log every fallback during testing, so a backup path can never hide a failure again.
- Turn the acceptance checks into automated browser tests that run on every change.

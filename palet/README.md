# Palet

A dating app prototype where people meet through what they write, and through art made from it, before they see any photos.

**Solo project.** MSc Creative Computing, University of the Arts London, 2026.<br>
**Result:** tested with five people. All five reached the first chat, and ease of use scored 4.6 out of 5.

![Six Palet screens: the journal, your art, Today's Palet, a profile, the merged art and the first chat](docs/images/flow.jpg)

## The problem

Swipe apps ask people to judge a face in a second or two, and more choice does not make it easier. In one study, 31 profiles already felt as overwhelming as 91 (Thomas, Binder and Matthes, 2026). I wanted to know what changes when people meet through what they write first.

## The idea

- Each day you answer one journal question and two short follow-ups.
- An AI reads your answers and picks keywords. Code turns them into a watercolor artwork that is yours alone.
- You meet at most six people a day, through their art, name and three hashtags.
- Photos and full profiles open only after you both pick each other. Then your two artworks merge into the background of your first chat.

<img src="docs/images/merged-art.jpg" alt="Two people's artworks merged into one" width="360">

## What I did

Product strategy, UX, UI and visual design, the brand, the rules for the art and for the AI, all 50 fictional personas, and the user testing. [HOW_I_WORKED.md](docs/HOW_I_WORKED.md) shows how I made the decisions and checked the work.

## How it works

- The AI (gpt-oss-120b on Groq) only labels writing with keywords from a fixed list of 30, and each keyword must quote the user's own words.
- Code draws the art with p5.js and computes similarity, so the same writing always gives the same picture and the same match.
- Only text goes to the AI. Photos stay on the phone. If the AI fails, the app uses safe defaults.

![The layers of one artwork: paper, wash, brush, particles, lines and the finished piece](docs/images/art-layers.jpg)

## What testing changed

Five people tested the prototype. All five reached the chat screen, and ease of use scored 4.6 out of 5. Three of five stopped at the swipe-and-heart preview because it looked like a way to choose someone, so I replaced it with two clear buttons. [USER_TESTING.md](docs/USER_TESTING.md) has the full results.

<img src="docs/images/before-after.jpg" alt="Today's Palet before testing, with swipe and heart, and after, with Not Now and Ask to Match" width="475">

## Try it

The live prototype link will be added here soon. To try it now, run it locally (below).

- Enter an age between 20 and 35, and keep the age range you want to meet between 20 and 35. The personas are 20 to 35.
- The demo ends 20 seconds after the other person's first message in the chat. Reset starts it again.
- The AI allows about 120 requests an hour across all visitors.

## Run it locally

```
python3 tools/serve_app.py
```

Then open http://localhost:8000. You only need Python 3.9 or newer. Without a Groq key the app uses a pretend AI, so every screen still works. To use the real AI, copy `.env.example` to `.env` and add a key from [console.groq.com](https://console.groq.com/keys).

## Read more

- For designers: [DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md), [USER_TESTING.md](docs/USER_TESTING.md)
- For engineers: [ARCHITECTURE.md](docs/ARCHITECTURE.md), [AI_PIPELINE.md](docs/AI_PIPELINE.md), [ART_ENGINE.md](docs/ART_ENGINE.md)
- Process: [HOW_I_WORKED.md](docs/HOW_I_WORKED.md), [KEY_DECISIONS.md](docs/KEY_DECISIONS.md)

## Credits and disclosure

- All 50 people in the app are fictional. Their photos were made with the FLUX.2 Klein image model on Cloudflare Workers AI.
- Language model: openai/gpt-oss-120b on Groq, with Zero Data Retention turned on.
- [p5.js](https://p5js.org) 1.11.13, LGPL-2.1 (`vendor/`).
- DM Serif Display, SIL Open Font License, through Google Fonts.

## License

The code is MIT licensed (see the LICENSE file at the root of this repository). The persona photos, persona writing and artwork are not licensed for reuse.

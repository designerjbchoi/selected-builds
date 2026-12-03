# Palet

A dating app prototype where people meet through what they write, and through art made from it, before they see any photos.

- **Role:** solo project. Product strategy, UX, UI, visual design, brand, the rules for the AI and the art, front-end and server, user testing
- **Context:** MSc Creative Computing thesis, University of the Arts London, 2026
- **Result:** all five testers reached the first chat. Ease of use averaged 4.6 out of 5, and no rating was below 3.
- **Live prototype:** [palet-omega.vercel.app](https://palet-omega.vercel.app) (best on a phone)

![Six Palet screens: the journal, your art, Today's Palet, a profile, the merged art and the first chat](docs/images/flow.jpg)

## The problem

Swipe apps ask people to judge a face in a second or two. More choice does not help: when people swipe on gut feeling, 31 profiles feel as overwhelming as 91 (Thomas, Binder and Matthes, 2026). Palet tests what changes when people meet through their words first.

## How it works

- **Write:** each day you answer one journal question and two short follow-ups from the AI.
- **See your art:** the AI picks keywords from your answers. My code turns them into a moving watercolor that is yours alone.
- **Choose:** you meet up to six people a day, through their art, nickname and three hashtags.
- **Talk:** photos and full profiles open only after you both pick each other. Then your two artworks merge into one, and the chat opens.

The AI reads, and code paints. The AI (gpt-oss-120b on Groq) picks keywords from a fixed list of 30, each backed by a quote from the user's own words, and writes a few short texts. Code checks every AI answer before anyone sees it, draws the art with p5.js and computes the matches, so the same writing always gives the same picture and the same match. Only text goes to the AI. Photos never leave the phone.

![The layers of one artwork: paper, wash, brush, particles, lines and the finished piece](docs/images/art-layers.jpg)

## What testing changed

Three of five testers stopped at the swipe-and-heart preview on Today's Palet. On other apps a swipe means choosing someone, so the preview read as a choice. I replaced it with one calm screen and two clear buttons, Not Now and Ask to Match.

<img src="docs/images/before-after.jpg" alt="Today's Palet before testing, with swipe and heart, and after, with Not Now and Ask to Match" width="475">

## Read more

- **How I worked:** [HOW_I_WORKED.md](docs/HOW_I_WORKED.md), decision log, checks, code reviews, iPhone testing
- **Key decisions:** [KEY_DECISIONS.md](docs/KEY_DECISIONS.md)
- **User testing:** [USER_TESTING.md](docs/USER_TESTING.md)
- **Design system:** [DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md)
- **For engineers:** [ARCHITECTURE.md](docs/ARCHITECTURE.md), [AI_PIPELINE.md](docs/AI_PIPELINE.md), [ART_ENGINE.md](docs/ART_ENGINE.md)

The full thesis is available on request.

## Try it

- Everyone you meet is fictional, and their photos are AI-generated.
- Keep the age range you want to meet between 20 and 35.
- The demo ends 20 seconds after the other person's first message in the chat. Reset starts it again.

## Run it locally

From this folder:

```
python3 tools/serve_app.py
```

Then open http://localhost:8000. You only need Python 3.9 or newer. Without a Groq key the app uses a pretend AI, so every screen still works. To use the real AI, copy `.env.example` to `.env` and add a key from [console.groq.com](https://console.groq.com/keys).

## Credits

- **Personas:** all 50 are fictional. I wrote every profile and journal. The photos were made with the FLUX.2 Klein image model on Cloudflare Workers AI.
- **Language model:** openai/gpt-oss-120b on Groq, with Zero Data Retention turned on.
- **Libraries:** [p5.js](https://p5js.org) 1.11.13, LGPL-2.1 (`vendor/`).
- **Font:** DM Serif Display, SIL Open Font License, through Google Fonts.

## License

The code is MIT licensed (see the LICENSE file at the root of this repository). The persona photos, persona writing and artwork are not licensed for reuse.

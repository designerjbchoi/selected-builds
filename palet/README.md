# Palet

A dating app prototype where people meet through what they write, and through art made from it, before they see any photos.

- **Role:** solo project. Research, product strategy, UX/UI design, brand, design system, AI and art rules, front-end and server, user testing
- **Context:** MSc Creative Computing thesis, University of the Arts London, 2026
- **Tools:** Figma, HTML, CSS, JavaScript, p5.js, Python on Vercel, gpt-oss-120b on Groq, FLUX.2 Klein on Cloudflare Workers AI for sample profile photos, AI coding assistance
- **Result:** all five testers reached the first chat. Ease of use averaged 4.6 out of 5, and no rating was below 3.
- **Live prototype:** [palet-omega.vercel.app](https://palet-omega.vercel.app), best on a phone
- **Case study:** [designerjbchoi.github.io/portfolio/projects_html/palet.html](https://designerjbchoi.github.io/portfolio/projects_html/palet.html)

![Six Palet screens: the journal, your art, Today's Palet, a profile, the merged art and the first chat](docs/images/flow.jpg)

## The problem

Swipe apps ask people to judge a face in a second or two. More choice does not help: when people swipe on gut feeling, 31 profiles feel as overwhelming as 91 (Thomas, Binder and Matthes, 2026). Palet tests what changes when people meet through their words first.

## How it works

- **Write:** each day you answer one journal question and two short follow-ups from the AI.
- **See your art:** the AI picks keywords from your answers. My code turns them into a moving watercolor that is yours alone.
- **Choose:** on Today's Palet, you meet up to six people a day, one at a time, through their art, nickname, three hashtags and a similarity percentage.
- **Talk:** photos and full profiles open only after you both pick each other. When you ask to chat and they say yes, your two artworks merge into one, and the chat opens.

**The AI reads, and code paints.** The AI (gpt-oss-120b on Groq) picks keywords from a fixed list of 30, each backed by a quote from the user's own words. It also writes the follow-up questions, the hashtags and one opening line in the first chat. Each match gets a points card from it too: something you share, a fun difference and something to ask about. Code checks every AI answer before anyone sees it. It draws the art with p5.js and computes the matches by fixed rules, so every picture and every match can be explained. Only text goes to the AI. In the prototype, photos never leave the phone.

![The layers of one artwork: paper, wash, brush, particles, lines and grain, and the finished piece](docs/images/art-layers.jpg)

## Where to look

Five files show how the design decisions became working code.

| File | What it shows |
|---|---|
| [prompts/analysis.md](prompts/analysis.md) | What the AI may do: pick from 30 fixed keywords, score each 1 to 3, and copy the user's exact words as proof. |
| [art/v9/rules.js](art/v9/rules.js) | The art's design rules as plain tables. Each keyword picks one part of the picture, such as the palette, the brush, the particles or the paper grain. So a design change is a one-line change. |
| [js/matching.js](js/matching.js) | My own similarity rule, not the AI's. The closer two people's keyword scores, the higher the percentage, so every match can be explained. |
| [api/_palet.py](api/_palet.py) | The server between the app and the AI. It checks every AI answer and asks again if a follow-up can be answered in one word or a points card uses a banned topic. Hourly limits and size caps keep the public demo safe. |
| [tokens.css](tokens.css) | The design system in code: brand colors with measured WCAG 2.2 AA contrast, and rules for which colors may sit together. |

## What testing changed

On test day, each person on Today's Palet had a heart and a swipe up. Either one played a preview of your art mixed with theirs, without choosing anyone. Three of five testers stopped there and asked what to do, because on other apps a swipe means choosing someone. I replaced it with **one calm screen per person and two clear buttons**, Not Now and Ask to Match.

<img src="docs/images/before-after.jpg" alt="Today's Palet before testing, with swipe and heart, and after, with Not Now and Ask to Match" width="475">

Today's Palet on test day (left) and after testing (right).

## Read more

- **Key decisions:** [KEY_DECISIONS.md](docs/KEY_DECISIONS.md)
- **User testing:** [USER_TESTING.md](docs/USER_TESTING.md)
- **Design system:** [DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md)
- **How I worked:** [HOW_I_WORKED.md](docs/HOW_I_WORKED.md), decision log, checks, iPhone testing
- **For engineers:** [ARCHITECTURE.md](docs/ARCHITECTURE.md), [AI_PIPELINE.md](docs/AI_PIPELINE.md), [ART_ENGINE.md](docs/ART_ENGINE.md)

The full thesis is available on request.

## Run it locally

To try it without installing anything, open the [live prototype](https://palet-omega.vercel.app). To run it on your own computer, from this folder:

```
python3 tools/serve_app.py
```

Then open http://localhost:8000. You only need Python 3.9 or newer. Without a Groq key the app uses a pretend AI, so every screen still works. To use the real AI, copy `.env.example` to `.env` and add a key from [console.groq.com](https://console.groq.com/keys).

## Tips for the demo

- Everyone you meet is fictional, and their photos are AI-generated.
- The personas are 20 to 35. If you make age a dealbreaker, let your range cover most of 20 to 35, so enough people fit.
- The demo ends 20 seconds after the other person's first message in the chat. Reset starts it again.

## Credits

- **Personas:** all 50 are fictional. I wrote every profile, motto and journal answer. The photos were made with the FLUX.2 Klein image model on Cloudflare Workers AI.
- **Language model:** openai/gpt-oss-120b on Groq, with Zero Data Retention turned on.
- **Libraries:** [p5.js](https://p5js.org) 1.11.13, LGPL-2.1 (`vendor/`).
- **Font:** DM Serif Display, SIL Open Font License, through Google Fonts.

## License

© 2026 Junbae(JB) Choi. All rights reserved. The code, images, persona photos, persona writing and artwork may not be copied or reused without my written permission. p5.js in `vendor/` keeps its own LGPL-2.1 license.

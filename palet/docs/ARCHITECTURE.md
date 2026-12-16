# Architecture

Palet is a mobile web app with a very small server. The browser does almost everything: screens, storage, matching and the generative art. The server holds the AI key, passes text to the model and checks every answer. The key never reaches the phone.

## The system in one picture

```mermaid
flowchart LR
  subgraph Browser["Browser (phone or laptop)"]
    Screens["Screens<br/>js/screens/*"]
    Client["AI client<br/>js/ai/index.js"]
    Settle["settle.js<br/>majority of 3 readings"]
    Mock["mock.js<br/>pretend AI"]
    Match["matching.js<br/>similarity and top 6"]
    Art["Art engine (p5.js)<br/>art/derive.js + art/v9"]
    Store[("localStorage<br/>progress, journal, photos")]
    Personas["data/personas.json<br/>50 fictional personas"]
  end
  subgraph Server["Server functions in /api (Vercel)<br/>or tools/serve_app.py (local)"]
    Tasks["followup, analyse,<br/>points, opening"]
    Checks["Output checks, retries,<br/>fallbacks, 120 calls per hour<br/>per server instance"]
  end
  Groq["Groq<br/>openai/gpt-oss-120b"]

  Screens --> Client
  Client -- "text only" --> Tasks
  Tasks --> Checks
  Checks --> Groq
  Client -. "no key" .-> Mock
  Client --> Settle
  Settle --> Art
  Personas --> Match
  Settle --> Match
  Match --> Screens
  Art --> Screens
  Screens <--> Store
```

## What runs where

| Part | Runs in | Notes |
| :--- | :--- | :--- |
| Screens and routing | Browser | One file per screen in `js/screens/`. The current step is saved, so a refresh returns to the same screen. |
| Storage | Browser | One `localStorage` entry. There is no database and no account. |
| Photos | Browser only | Cropped to 4:5, at most 900 px on the long side, saved as JPEG at quality 0.8 so they fit in `localStorage`. Never sent to the server or the AI. |
| Matching and similarity | Browser | `js/matching.js`. Plain code, no AI. |
| Generative art | Browser | p5.js 1.11.13 in instance mode, so many artworks can share one screen. |
| AI key, prompts, output checks | Server | `api/_palet.py`, used by six small Vercel functions and by `tools/serve_app.py` locally. |
| Language model | Groq | `openai/gpt-oss-120b` in JSON mode. |

## Folder map

```
index.html, styles.css, tokens.css   the page, screen styles, design tokens (see DESIGN_SYSTEM.md)
js/            the app: screens, AI client, matching, art placement
art/           derive.js (keywords to numbers) and v9/, the watercolor engine (see ART_ENGINE.md)
data/          50 personas, chat topics, persona photos
prompts/       the four prompts the server sends to the model
api/           the server logic and the Vercel functions
tools/         serve_app.py, the local server
vendor/        p5.js and its license
icons/, manifest.webmanifest   home screen icons and app settings
docs/          these design docs
vercel.json, robots.txt   no-index and security headers, search rules
.vercelignore  keeps the local .env, the local server and the docs out of the Vercel upload
.env.example   the empty key file to copy
```

## Data flow: from journal to art to matching

1. **Profile and filters.** The user fills in a short profile and who they want to meet. Show Me always applies, and any other filter can be marked as a dealbreaker. Everything stays in `localStorage`.
2. **Journal.** One main answer of at least 20 words, then two AI follow-up questions, one at a time, each answered in at least 10 words. Each follow-up starts from a phrase the user wrote.
3. **Analysis.** The three answers go to `/api/analyse`. The server runs three readings in parallel, cleans each one and returns all three. The browser keeps only what most readings agree on. Details are in [AI_PIPELINE.md](AI_PIPELINE.md).
4. **Art.** The settled keywords and scores go to `art/derive.js` and then to the v9 engine, which paints a moving watercolor. The seed is a hash of the questions and answers, so once the keywords are settled, the same journal always gives the same picture.
5. **Matching.** `matching.js` compares the user's keywords with the 50 personas. Show Me must work both ways, and dealbreakers remove people. The rest are ranked by similarity. Filters that are not dealbreakers only break ties. The top 6 are then shuffled with the journal seed, so the first card is not simply the best score. The order also survives a refresh.
6. **Today's Palet.** One artwork per screen with a nickname, three hashtags, a similarity percentage and up to two keywords both journals share. This screen receives only a public card. Photos, age, motto and the journal answers are left out before it is built. Only each keyword's short quote comes along, for tie-breaks in the art.
7. **Mutual match.** Personas always choose back in the prototype. Photos and the full profile open. During a short wait screen, `/api/points` writes the points card from both journals: one thing they share, one fun difference and one thing to ask about.
8. **Chat.** The two artworks merge into one picture. Code picks the shared keyword that is strongest in both journals (the lower of the two scores counts). `/api/opening` writes one line about it, and a prepared question for that category follows. With no shared keyword, the user's strongest keyword sets the topic and the AI is not called.

Similarity is plain arithmetic. For each category it is `1 - (sum of score differences) / (5 keywords x top score 3)`, with a missing keyword counted as 0. The six results are averaged. It measures how alike two journals read, not whether two people will get along. The app says this in the "What does this mean?" sheet.

If nobody passes the dealbreakers, the prototype still shows the closest person, so everyone can finish the flow.

## No build step

There is no framework, no bundler and no package install. The app is plain HTML, CSS and ES modules. p5.js is vendored, and the server uses only the Python standard library.

I chose this on purpose. Every file can be read as it is, with nothing to compile, and anyone can run the app with one command. The cost is some repetition that a build step would remove.

All server logic lives in `api/_palet.py`. Each other file in `api/` is a few lines that hand one address to it. Vercel does not turn files that start with an underscore into addresses, so `_palet.py` is shared code, not a route. The local server uses the same module, and both read the prompts from `prompts/`, so an AI rule changes in one place.

## Security and privacy boundaries

- **AI key:** lives in a local `.env` file or in Vercel environment settings. The browser never sees it. `.vercelignore` keeps the local `.env` out of any upload.
- **Local server:** refuses to serve hidden files and its own Python code.
- **Smallest input:** only text reaches the model, and each job gets only what it needs. The opening line gets just the shared keyword, its category and its one-line meaning. The server cuts each answer to 4,000 characters (1,500 for each answer the points card reads). It refuses a request over 64 KB without reading it, so one request cannot run up a big bill.
- **Access code:** an optional `PALET_ACCESS_CODE` can gate the AI routes. After 60 wrong codes in an hour from one visitor, that visitor's checks are refused, so a guesser cannot lock out anyone else. The live prototype does not use one.
- **Not indexed:** `vercel.json` and `robots.txt` ask search engines not to list the site.
- **Browser limits:** `vercel.json` lets only this site use the camera, for the selfie, and turns off the microphone and location.

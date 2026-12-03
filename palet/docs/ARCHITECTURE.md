# Architecture

Palet is a mobile web app with a very small server. The browser does almost everything: screens, storage, matching and the generative art. The server has one job. It holds the AI key and passes text to the model, so the key never reaches the phone.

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
    Checks["Output checks, retries,<br/>fallbacks, 120 calls per hour"]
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
| Screens and routing | Browser | One file per screen in `js/screens/`. `main.js` keeps the current step, so a refresh returns to the same screen. |
| Storage | Browser | One `localStorage` entry (`palet.state.v3`). There is no database and no account. |
| Selfie photos | Browser only | Cropped to 4:5, at most 900 px on the long side, saved as JPEG at quality 0.8. Photos are never sent to the server or the AI. |
| Matching and similarity | Browser | `matching.js`. Plain code, no AI. |
| Generative art | Browser | p5.js 1.11.13 in instance mode, so many artworks can share one screen. |
| AI key, prompts, output checks | Server | `tools/serve_app.py` locally, six Python functions in `api/` on Vercel. |
| Language model | Groq | `openai/gpt-oss-120b` in JSON mode. |

## Folder map

```
index.html            loads tokens.css, styles.css, p5.js and js/main.js
tokens.css            every color, font size, space and radius (see DESIGN_SYSTEM.md)
styles.css            screen styles and motion
js/                   the app
  screens/            one file per screen
  ai/                 index.js (the only door to the AI), settle.js, mock.js
  matching.js         similarity, dealbreakers, top 6
  points.js           the "Where you two might click" card and its fallback
  art.js              puts artworks on screens, pause control, stills cache, export
  together.js         the merged-art reveal when a chat first opens
art/
  derive.js           keywords and scores become numbers
  v9/                 the watercolor engine (see ART_ENGINE.md)
data/                 personas.json, icebreaker-topics.json, persona photos
prompts/              the four prompts the server sends to the model
api/                  six Vercel functions
tools/serve_app.py    local server and AI proxy
vendor/               p5.js and its license
```

## Data flow: from journal to art to matching

1. **Profile and filters.** The user fills in a short profile and who they want to meet. Everything stays in `localStorage`.
2. **Journal.** The user answers one daily question in at least 20 words. The server asks the model for a follow-up question that quotes the user's own words. This happens twice, one question at a time, and each answer needs at least 10 words.
3. **Analysis.** The three answers go to `/api/analyse`. The server runs three readings in parallel, cleans each one, and returns all three. The browser keeps only the keywords most readings agree on (`settle.js`). Details are in [AI_PIPELINE.md](AI_PIPELINE.md).
4. **Art.** The settled keywords and scores go to `art/derive.js` and then to the v9 engine, which paints a moving watercolor in the browser. The seed comes from a hash of the questions and answers, so the same journal always gives the same picture.
5. **Matching.** `matching.js` compares the user's keywords with the 50 personas. Show Me must work both ways, and dealbreakers remove people. The rest are ranked by similarity. The top 6 are then shuffled with a fixed seed, so the first card is not simply the best score.
6. **Today's Palet.** The user sees one artwork per screen with a name, three hashtags and a similarity percentage. This screen only receives public fields. Photos, age, motto and journal are not passed to it.
7. **Mutual match.** Personas always pick back in the prototype. Photos and the full profile open. During a short wait screen, `/api/points` writes the points card from both journals.
8. **Chat.** The two artworks merge into one picture, painted part by part. Code picks the strongest shared keyword. `/api/opening` writes one opening line about it, and a prepared question follows.

Similarity is plain arithmetic. For each of the six categories it is `1 - (sum of score differences) / (5 keywords x max score 3)`, and the six results are averaged. It measures how alike two journals read, not whether two people will get along. The app says this in the "What does this mean?" sheet.

## No build step

There is no framework, no bundler and no package install. The app is plain HTML, CSS and ES modules. p5.js is vendored in `vendor/`, and the server uses only the Python standard library.

I chose this on purpose. I wanted to be able to read and explain every file myself, and I wanted anyone to run the app with one command. The cost is some repetition that a build step would remove.

The server logic lives in one file, `api/_palet.py`. Vercel turns each other file in `api/` into an address, so each of those is a few lines that hand the request to the shared logic. Vercel does not turn files that start with an underscore into addresses. `tools/serve_app.py` uses the same module, and both read the prompts from `prompts/`, so an AI rule is changed in one place.

## Design QA links

Three links jump straight to a screen, so a change can be checked without going through the whole flow:

- `?start=ask` opens the chat steps with a fixed sample user (`js/dev/editStart.js`). It keeps its own saved state.
- `?reveal=Name` plays only the merged-art reveal with that persona (`js/dev/revealOnly.js`).
- `?mockFail` makes the pretend AI fail, to check the error screens (`js/ai/mock.js`).

## Security and privacy boundaries

- The Groq key lives in `.env` locally or in Vercel environment settings. The browser never sees it.
- The local server refuses to serve hidden files and its own Python code.
- Only text reaches the model. Each job gets the smallest input it needs. The opening line, for example, gets only the shared keyword, its category and its one-line meaning.
- An optional access code (`PALET_ACCESS_CODE`) can gate the AI routes. The live prototype does not use one.
- `vercel.json` and `robots.txt` ask search engines not to list the site.

## Run it locally

You need Python 3.9 or newer and nothing else. See the [README](../README.md) for the commands. Without a Groq key the app uses its pretend AI, and every screen still works.

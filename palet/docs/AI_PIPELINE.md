# AI pipeline: AI reads, code paints

The rule behind Palet's AI is short. The language model reads text and labels it. My code makes every decision after that: the art, the similarity score, the matching and the choice of chat topic. The model never draws, never ranks people and never sees a photo.

Code gives the same result for the same input, so every picture and every match can be explained and repeated. A fixed boundary also makes the AI's part easy to describe to users.

## The four AI jobs

| Job | When | Model gets | Model returns | Temperature |
| :--- | :--- | :--- | :--- | :--- |
| Follow-up question | After the main answer, then after follow-up 1 | The question, answers so far, categories to skip, phrases already used | `{question, refersTo, category}` | 0.7 |
| Keyword analysis | On "Create My Art" | The three answers | 1 or 2 keywords per category, each with a score and quoted words, plus 3 hashtags | 0.3, three runs with seeds 11, 12, 13 |
| Points card | While the mutual-match wait screen plays | The other person's name and both journals | Exactly three points: shared, different, ask | 0.8 |
| Chat opening line | When a chat room first opens | Only the shared keyword, its category and its meaning | One line that starts "You both" | 0.7 |

Every call goes from the browser to `/api/{job}` and then to Groq (`openai/gpt-oss-120b`, JSON mode). The prompts are in [`prompts/`](../prompts).

## A fixed list of 30 keywords

The model may only use these keywords, five in each of six categories.

| Category | Keywords |
| :--- | :--- |
| Personality | Warm, Playful, Calm, Expressive, Reserved |
| Core values | Caring, Honest, Teamwork, Growth, Stability |
| Hobbies | Creative, Curious, Active, Outdoorsy, Sociable |
| Tastes | Cozy, Vibrant, Nostalgic, Earthy, Urban |
| Lifestyle | SlowPaced, Spontaneous, Planned, Homebody, Outgoing |
| Future plans | LongTerm, FamilyMinded, CareerDriven, Explorer, HomeBuilder |

One set of labels drives the art, the similarity score and the shared keywords on each card, so any two people are compared in the same terms. Each keyword has a one-line meaning in the prompt. The opening-line job gets that meaning as its only input.

Scores run from 1 to 3. A 1 is a faint sign, a 2 is clearly shown, and a 3 is the center of the writing. Only one or two keywords in total may get a 3.

## Quoted evidence

Every keyword must come with a short phrase copied exactly from the user's answers. The server checks this with a literal text match and drops any keyword whose quote is not in the answers. Follow-up questions have the same rule: `refersTo` must be an exact phrase the user wrote.

This lets the user, and me, check each label against the writing. It also stops the model from inventing a trait.

## Three readings and a majority

The same model can read the same journal a little differently each time. So the server runs the analysis three times in parallel, each with its own fixed seed, cleans each run and sends all three to the browser. `js/ai/settle.js` then settles them, category by category:

- A keyword is kept if more than half of the runs found it (`rows.length * 2 > runs.length`, so two of three).
- Its score is the median of the runs that found it.
- At most two keywords are kept per category.
- If no keyword reaches a majority, the most common one is kept, so no category is ever empty.

The hashtags come from the first run that returned exactly three.

## Output checks, retries and fallbacks

Code checks every reply before it reaches a screen. If a check fails, the server asks again. If it still fails, a fixed fallback takes over.

| Job | Checks | Tries | Fallback |
| :--- | :--- | :--- | :--- |
| Follow-up | Must need sentences (a pattern rejects "Which...", "What's your favorite..." and similar). `refersTo` must be in the answers and must not repeat an earlier topic. Category must be valid | 3 | A prepared question for the first category not yet asked |
| Analysis | Only listed keywords, scores 1 to 3, quote must be in the text, at most 2 per category | 1 per reading | An empty category gets the first keyword on its list at score 1 |
| Points | Kinds in order (shared, different, ask). Word limits 32, 32 and 14. A banned-topic pattern. The "ask" point may not say "you" or ask a question. No run of 5 words copied from either journal | 3 | The browser writes three simple points from shared keywords, lifestyle keywords and a hashtag |
| Opening line | Starts with "You both", 15 words or fewer, no "?" or "#", no banned words | 2 | "You both have something in common here." With no shared keyword, the AI is not called at all |

On a Groq 429 or 5xx error the server waits and retries, up to three times, with a 60 second timeout per call. In the points card and the opening line, long dashes become commas, because people rarely type them on a phone and they read as machine writing.

If the analysis fails completely, the user sees "We couldn't read your journal just now" and "Your writing is safe on this phone. Nothing was lost." with buttons to go back or try again. The points card and the opening line fall back silently.

## Pretend AI

With no key on the server, `/api/config` reports `ai: false` and the app switches to `js/ai/mock.js`. It does not understand the words. It hashes the text to pick keywords, tags and a quoted snippet, so the same text always gives the same result and every screen works without a key. Adding `?mockFail` to the address makes the first analysis fail once, which is how I tested the error screen.

## Data handling

- **Rate limit:** 120 AI calls per hour. One analysis counts as three calls.
- **Zero Data Retention:** I turned on Groq's Zero Data Retention setting before user testing. It is an account setting, so it is not in this code.
- **Photos never go to the AI.** Only text is sent.
- **Banned topics:** the prompts tell the model to avoid looks, income, health, religion, politics and sexual orientation. Code enforces part of this for the points card and the opening line.
- **AI text is Palet's voice.** The opening line sits in Palet's own chat bubble, in a different serif font, followed by "Palet only starts the chat. From here, it's all yours." The AI never writes as the other person. Under the journal box, one line says "Palet's AI reads it for your art and doesn't keep it."

## One example, start to finish

Maya is one of the 50 fictional personas. Her analysis was made ahead of time with the same prompt and is stored in `data/personas.json`. From her main answer:

> I usually make toast and tea for my flatmate before her shift since she forgets to eat otherwise, and I check in on Mr Lewis next door. After that I read my mushroom book on the floor (it started as a joke, I'm now very invested) and walk the long way through the park. It's a slow day, and I like it muddy.

| Category | Keywords (score) | Quoted evidence | What the art does |
| :--- | :--- | :--- | :--- |
| Personality | Warm 2, Calm 1 | "make toast and tea for my flatmate before her shift..." | Warm palette: cream paper `#fff9ee` and four orange inks |
| Core values | Caring 2, Growth 2 | "...and I check in on Mr Lewis next door" and "I try to get a bit better at something each month..." | A tie, broken by a hash of each keyword and its quote. Caring leads with the watercolor brush. Growth adds a swirl brush at 0.6 strength |
| Hobbies | Creative 2, Curious 1 | "I'm learning to sew, badly" | 139 small specks moving in figure eights |
| Tastes | Earthy 2 | "I like it muddy." | Olive accent lines (`#7C8A3A`) and a sandy grain |
| Lifestyle | SlowPaced 2, Homebody 1 | "It's a slow day, and I like it muddy." | A horizontal flow with a smooth rhythm. Particles roam only about 11 px |
| Future plans | HomeBuilder 2 | "I'd like a little house near people I care about, with a garden I can ruin." | Nine watercolor layers, the deepest setting |

Her tempo comes to about 0.2, which gives one slow lap every five seconds. Her hashtags are `#MuddyWalk`, `#SewingJourney` and `#NeighbourCheck`.

## Where it fails

- **Quoted evidence only proves the words are there.** The check confirms the quoted words exist. It cannot confirm they support the keyword. In Maya's case, one sentence is the evidence for both Warm and Caring.
- **The model leaned Warm.** In early runs, Warm was the top personality keyword for 37 of 50 personas. I changed the prompt to read how people write as well as what they say, and the count fell to 12. I measured this during development, and the test scripts are not included. Agreement with the keywords I had planned for each persona rose from 235 of 300 to 263 of 300. The bias is smaller, but it is still there.
- **The empty-category fallback is biased.** If a reading finds nothing valid for a category, the server uses the first keyword on that list. The art keeps working, but that keyword gets a small unfair push.
- **Fallbacks can hide bugs.** A code review found that `BANNED_IN_POINTS` had never been defined in the server. Every points request had failed, and the fallback points covered it so well that I did not notice. Fallbacks should be visible during testing.
- **The rate limit is soft on Vercel.** Each function keeps its counter in memory, and the counter resets when a new instance starts. The cap keeps costs down. It is not a strict global limit.
- **Banned topics are pattern-based and English only.** A paraphrase may not be caught. The prompt is the first defense, and the code is a weaker second one.
- **It is slower than I wanted.** Analysis to finished art takes about 5 to 6 seconds against a goal of 3. A low-reasoning mode was faster but found fewer keywords, so I kept the slower mode and designed a wait screen around it.
- **Some users stay uneasy.** 3 of the 4 testers who answered felt uneasy about an AI reading private writing, though all of them still wrote. The AI note helps explain, but it does not remove the concern.

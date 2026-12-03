# Art engine

Every Palet user gets a moving watercolor made from their journal. The AI only names keywords and scores. Everything visual is decided by fixed code rules, and the rules are the same for everyone.

I set four goals before writing any art code. The art should show feelings and habits, not looks. It should feel personal. It should be calm and fair, so no artwork looks better than another. And all artworks should look like one family while each person still looks different.

## From keywords to a plan

The engine reads one rule above all others. **The strongest keyword in a category picks the type, and its score sets the strength.**

| Category | Controls | Keyword to visual (`art/v9/rules.js`) |
| :--- | :--- | :--- |
| Personality | Paper and 4 ink colors, how smooth or rough the flow is | Warm: cream and oranges. Playful: mint, pink, yellow, teal. Calm: sky blues. Expressive: lilacs. Reserved: sage greens. |
| Core values | The main brush and how curves wiggle | Caring: watercolor. Stability: round clouds. Honest: ribbons. Teamwork: braids. Growth: swirls. |
| Lifestyle | Flow direction, rhythm, how far particles roam | SlowPaced: horizontal. Spontaneous: diagonal. Planned: vertical. Homebody: inward rings. Outgoing: outward rings. |
| Future plans | Depth of the watercolor | Explorer 2 layers, CareerDriven 3, FamilyMinded 5, LongTerm 7, HomeBuilder 9. |
| Hobbies | Small floating particles | Creative: specks. Curious: sparkles. Active: splatter. Outdoorsy: pollen that drifts along the flow. Sociable: clusters. |
| Tastes | Two accent lines and the paper grain | Cozy: mottled. Vibrant: chromatic dots. Nostalgic: film grain with soft dark corners. Earthy: sand. Urban: halftone. |

The steps in code:

1. **`art/derive.js`** turns keywords into numbers between 0 and 1, such as `warmth`, `smoothness`, `speed` and `particles`. Keywords in a category are mixed by their scores. A low top score pulls the value toward the middle. Mixing also pulls values toward the middle, so a contrast factor of 1.6 spreads them out again and keeps pictures distinct.
2. **Ties** are broken by a hash of the keyword plus its quoted words. Alphabetical order would always favor the same early keywords, such as Caring over Growth.
3. **`art/v9/plan.js`** builds one person's plan. It drops unknown keywords and clamps scores to 1 to 3, so bad input cannot break the art. A second core value adds a second brush at 0.6 strength.
4. **`art/v9/picture.js`** composes one or two plans into one picture: the flow field, particles, paper color, grain and motion settings.
5. **`still.js`** paints the still image. **`scene.js`** and **`motion.js`** paint each part on its own layer so each part can move.

One rule came from looking at all 50 personas side by side. For 28 of them, the main brush was not watercolor, so their future-plans layers did not show at all. Now everyone gets a light watercolor base at 0.3 strength.

## The layers, in painting order

| Order | Layer | How it is made |
| :--- | :--- | :--- |
| 1 | Paper | A flat color from the personality palette. |
| 2 | Wash | Start from a simple shape. Move the middle of every edge by 5 to 12 percent of its length in a random direction, and repeat. Paint up to about 40 thin, almost see-through copies per layer. Color builds up where they overlap and fades at the edges. Future plans set the number of layers. |
| 3 | Brushes | Clouds, ribbons, braids and swirls follow a flow field. Lifestyle sets the field's direction, and personality sets how turbulent it is. |
| 4 | Particles | 32 to 173 per artwork, depending on the hobby keywords and their scores. They are stored as data, so the still image and the moving frames match. |
| 5 | Accent lines | Two lines in the colors of the top taste keywords. |
| 6 | Grain | One see-through layer computed pixel by pixel over the 600 x 600 canvas. |

The engine always draws at 600 x 600 and scales the result to fit the screen.

## Motion

Quiet, home-loving people move slowly, and lively, outgoing people move faster.

- One loop is 120 frames at 24 fps, which is 5 seconds. Every movement completes a whole number of cycles in 120 frames, so the loop ends exactly where it starts.
- Tempo is `0.45 x personality tempo + 0.55 x lifestyle tempo`. It decides one or two laps per loop.
- The "liquid" wiggle cuts the brush layer into 2 px strips. Each row shifts left or right, then each column shifts up or down. The style of the wave comes from core values. Growth, for example, sends waves out from the center.
- Watercolor layers breathe, particles each move their own way, accent lines shimmer and the grain animates. Particles roam between 6 and 40 px.
- Art that keeps looping eases in over 1.5 seconds. The main wave is at its fastest on the first frame, and starting at full speed looked like a stutter.

## Merged art for two people

When two people match and open a chat, their artworks become one. The rule is that both people should be in the picture and each should still be easy to recognize. A 50/50 blend made both palettes muddy, so I did not use one.

- The paper is halfway between the two paper colors.
- The two flow fields are added together.
- Each person keeps only their main brush, at 0.75 strength, in their own colors.
- Each person contributes half of their particles and one accent line.
- Grain, wiggle and layer motion come from whoever has the stronger keyword in that category.

On first open, `js/together.js` paints the merged art part by part with short captions, such as "Playful meets warm". The captions never say one person "wins". The art then becomes the chat background under a 70 percent white veil, which keeps text contrast at 8.8:1 or better.

## Same input, same art

Every artwork can be made again exactly.

- **Seeds.** A user's seed is a hash (FNV-1a) of their questions and answers. A persona's seed is a hash of its id. The merged seed is `seedA XOR seedB`, which gives the same number in either order. The two people are also sorted before composing, so A + B and B + A produce the same picture.
- **Random numbers.** The engine uses its own seeded generator (mulberry32) and its own noise function. It never calls p5's `random()` or `noise()`. p5 shares one noise table between sketches, so two artworks on one screen would disturb each other.
- **Separate streams.** Each part (each brush, the particles, the grain) gets its own random stream from `seed + part name`. If I change the particles, the brushes stay exactly where they were.
- **No needless re-reading.** The app only re-runs the AI analysis if the journal changed, so going back and forward cannot produce a new reading or a new picture.

The AI reading itself can vary between runs. That is why the analysis uses three readings and a majority (see [AI_PIPELINE.md](AI_PIPELINE.md)). Once the keywords are settled, the picture is fixed.

During development, a test page checked the engine. The same input gave the same pixels, merged art was the same in either order, and strange input did not crash it.

## Performance

Most of this work came from testing on a real iPhone.

- **Still images first.** The app paints still images ahead of time during wait screens and caches them. The moving version takes over once it is ready. Its first frame equals the still image, so the swap cannot be seen.
- **Grain cache.** The grain touches every pixel, so it is the slowest part. Each finished grain is cached by seed, and the 12 most recent are kept. This cut still-image time by about two thirds, with identical output.
- **Warp once, scale once.** The wiggle runs on hidden 600 x 600 layers, and the result is scaled up in one step. Scaling each 2 px strip separately left thin lines between strips on large screens.
- **Safari details.** The engine asks for high-quality image smoothing, because Safari scales canvas images roughly by default. Pixel density is capped at 2, and hidden layers are created once and reused.

The app can also save the art as a 1080 x 1350 still image and a 10-second video, recorded from the canvas in the browser.

## Accessibility

- **Pause control.** Art on Today's Palet loops, so it has a round pause button. One button pauses all moving art on the screen (WCAG 2.2.2).
- **Reduced motion.** If the phone asks for less motion, art starts paused and the merged-art reveal jumps to the finished picture.
- **Short by default.** Most artworks move once for 5 seconds and then rest on the still image. The Nostalgic grain fades instead of flickering.
- **Words for the picture.** Each artwork has `role="img"` and a label. A "What shapes my art?" sheet explains each part in plain words. It reads the keyword the art actually used, so it stays correct when scores tie.
- **One declared exception.** The chat background moves for 10 seconds with no pause button. See [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md).

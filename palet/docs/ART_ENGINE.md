# Art engine

Every Palet user gets a moving watercolor made from their journal. The AI only names keywords and scores. Everything visual is decided by fixed code rules, and the rules are the same for everyone.

The art replaces a face photo at the first meeting, so I set four goals before writing any art code. The art should show feelings and habits, not looks. It should feel personal. It should be calm and fair, so no artwork looks better than another. And all artworks should look like one family while each person still looks different.

The engine runs on p5.js. The code is in [`art/v9/`](../art/v9/), and the keyword math is in [`art/derive.js`](../art/derive.js).

## From keywords to a plan

The engine reads one rule above all others. **The strongest keyword in a category picks the type, and its score (1 to 3) sets the strength.**

| Category | Controls | Keyword to visual (`art/v9/rules.js`) |
| :--- | :--- | :--- |
| Personality | Paper and 4 ink colors, how smooth or rough the flow is | Warm: cream and oranges. Playful: mint, pink, yellow, teal. Calm: sky blues. Expressive: lilacs. Reserved: sage greens. |
| Core values | The main brush and how curves wiggle | Caring: watercolor. Stability: round clouds. Honest: ribbons. Teamwork: braids. Growth: swirls. |
| Lifestyle | Flow direction, rhythm, how far particles roam | SlowPaced: horizontal. Spontaneous: diagonal. Planned: vertical. Homebody: inward rings. Outgoing: outward rings. |
| Future plans | Depth of the watercolor | Explorer 2 layers, CareerDriven 3, FamilyMinded 5, LongTerm 7, HomeBuilder 9. |
| Hobbies | Small floating particles | Creative: specks. Curious: sparkles. Active: splatter. Outdoorsy: pollen that drifts along the flow. Sociable: linked rings in clusters. |
| Tastes | Two accent lines and the paper grain | Cozy: mottled. Vibrant: colored dots. Nostalgic: film grain with soft dark corners. Earthy: sand. Urban: halftone. |

How a journal becomes a picture:

1. **Numbers.** `derive.js` turns keywords into values between 0 and 1, such as `warmth`, `smoothness`, `speed` and `particles`. Keywords in a category are mixed by their scores. A low top score pulls the value toward the middle. Mixing also pulls values toward the middle, so a contrast factor of 1.6 spreads them out again and keeps pictures distinct.
2. **Ties.** Two keywords with the same score are ordered by a hash of the keyword plus the user's own words for it. Alphabetical order would always favor the same early keywords, such as Caring over Growth.
3. **Plan.** `plan.js` builds one person's plan. It drops unknown keywords and clamps scores to 1 to 3, so bad AI output cannot break the art. A second core value adds a second brush at 0.6 strength.
4. **Picture.** `picture.js` composes one or two plans into one picture: the flow field, particles, paper color, grain and motion settings.
5. **Paint.** `still.js` paints the still image. `scene.js` and `motion.js` paint each part on its own layer so each part can move.

One rule came from looking at all 50 personas side by side. 28 of them had no watercolor brush at all, so their future plans never showed in the picture. Now everyone without one gets a light watercolor base at 0.3 strength.

## The layers, in painting order

![The layers of one artwork: paper, wash, brush, particles, lines and grain, and the finished piece](images/art-layers.jpg)

| Order | Layer | How it is made |
| :--- | :--- | :--- |
| 1 | Paper | A flat color from the personality palette. |
| 2 | Wash | Start from a simple shape. Move the middle of every edge by 5 to 12 percent of its length in a random direction, and repeat. Paint up to about 40 thin, almost see-through copies per layer. Color builds up where they overlap and fades at the edges. Future plans set the number of layers. |
| 3 | Brushes | Clouds, ribbons, braids and swirls follow a flow field. Lifestyle sets the field's direction, and personality sets how turbulent it is. |
| 4 | Particles | 32 to 173 per artwork, depending on the hobby keywords and their scores. They are stored as data, so the still image and the moving frames match. |
| 5 | Accent lines | Two lines in the colors of the top two taste keywords. Each is drawn twice: a wide faint stroke, then a thin one on top. |
| 6 | Grain | One see-through layer computed pixel by pixel over the 600 x 600 canvas. |

The engine always draws at 600 x 600 and scales the result to fit the screen.

Brush details that make the strokes feel painted:

- **Ribbons and braids:** a soft band plus dozens of thin bristles that taper at both ends and sometimes break, like a dry brush. A ribbon never curves tighter than it is wide, so its edges never fold over. A braid is two thin ribbons crossing.
- **Swirls:** up to 1,600 short strokes. A noise pattern picks the ink, so colors come in patches, not confetti.

## Motion

Quiet, home-loving people move slowly, and lively, outgoing people move faster.

- **Loop:** 120 frames at 24 fps, which is 5 seconds. Every movement completes a whole number of cycles in 120 frames, so the loop ends exactly where it starts.
- **Tempo:** `0.45 x personality tempo + 0.55 x lifestyle tempo`. It decides one or two laps per loop.
- **Liquid wiggle:** the brush layer is cut into 2 px strips. Each row shifts left or right, then each column shifts up or down. Core values set the style of the wave. Growth, for example, sends waves out from the center.
- **Each part its own way:** watercolor layers breathe, particles each move on their own path, accent lines shimmer and the grain shifts. Particles roam between 6 and 40 px.
- **Ease-in:** art that keeps looping speeds up over 0.6 seconds. The main wave is at its fastest on the first frame, and starting at full speed looked like a stutter. A longer speed-up (1.5 seconds) looked on a phone like a stop and then a rush.

## Merged art for two people

When two people match and open a chat, their artworks become one. Both people should be in the picture, and each should still be easy to recognize. A 50/50 blend made both palettes muddy, so I did not use one.

![One merged artwork from two fictional personas. Each person's brush, colors and particles stay visible.](images/merged-art.jpg)

- **Paper:** halfway between the two paper colors.
- **Flow:** the two flow fields added together.
- **Brushes:** each person keeps only their main brush, at 0.75 strength, in their own colors. A light watercolor base stays under any brush that is not watercolor.
- **Particles:** half of each person's.
- **Accent lines:** one from each person.
- **Grain, wiggle and layer motion:** from whoever has the stronger keyword in that category.

On first open, [`js/together.js`](../js/together.js) paints the merged art part by part on blank paper, with short captions such as "Playful meets warm". The captions never say one person "wins". The art then becomes the chat background under a 70 percent white veil, which keeps text contrast at 8.8:1 or better.

## Same input, same art

Every artwork can be made again exactly.

- **Seeds:** a user's seed is a hash (FNV-1a) of their journal questions and answers. A persona's seed is a hash of its id. The merged seed is `seedA XOR seedB`, which gives the same number in either order. The two people are also sorted before composing, so A + B and B + A produce the same picture.
- **Random numbers:** the engine uses its own seeded generator (mulberry32) and its own noise function. It never calls p5's `random()` or `noise()`. p5 shares one noise table between sketches, so two artworks on one screen would disturb each other.
- **Separate streams:** each part (each brush, the particles, the grain) gets its own random stream from `seed:part`. If I change the particles, the brushes stay exactly where they were.
- **Checked:** during development, a test page (not in this repo) confirmed that the same input always gives the same pixels. It also confirmed that merged art is the same in either order.
- **No needless re-reading:** the app only runs the AI analysis again if the journal changed, so going back and forward cannot produce a new reading or a new picture.

The AI reading itself can vary between runs. That is why the analysis uses three readings and keeps what most of them agree on (see [AI_PIPELINE.md](AI_PIPELINE.md)). Once the keywords are settled, the picture is fixed.

## Performance

Most of this work came from testing on a real iPhone.

- **Still images first:** the app paints still images ahead of time during wait screens and keeps them. The moving version takes over once it is ready. Its first frame equals the still image, so the swap cannot be seen.
- **Grain cache:** the grain touches all 360,000 pixels, so it is the slowest part. Each finished grain is kept by seed, up to the 12 most recent, and copied back with identical output.
- **Warp once, scale once:** the wiggle runs on hidden 600 x 600 layers, and the result is scaled up in one step. Scaling each 2 px strip separately left thin lines between strips on large screens. When the art is shown more than twice that size (the art on the whole screen), the hidden layers get twice the pixels, so it stays sharp.
- **Safari:** the engine asks for high-quality image smoothing, because Safari scales canvas images roughly by default. Pixel density is capped at 2, and hidden layers are created once and reused.
- **Saving the art:** users can keep a 1080 x 1350 still image and a 10-second video of two full loops, so it repeats cleanly on a phone. Frames follow the clock, so a slow phone skips frames instead of stretching the video. It records at 16 Mbps, because the fine grain turned blocky at 4 Mbps on iPhone Safari.

## Accessibility

- **Pause control:** art that keeps looping (Today's Palet, your own art, the large art view and the end of the merged-art reveal) has a round pause button. One tap pauses all moving art on the screen (WCAG success criterion 2.2.2).
- **Reduced motion:** if the phone asks for less motion, looping art starts paused and the merged-art reveal jumps to the finished picture.
- **No flicker:** the Nostalgic grain fades in and out instead of flickering.
- **Words for the picture:** the Today's Palet card and the large art view have `role="img"` and a name such as "Maya's artwork". A "What shapes my art?" sheet explains each part in plain words. It reads the keyword the art actually used, so it stays correct when scores tie.

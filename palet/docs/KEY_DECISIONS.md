# Key decisions

I kept a log of 292 decisions while building Palet, and these shaped the product most. Most entries below note what each one was chosen over, why, and what the test showed or what it cost.

## Words and art before photos

On Today's Palet, people see only a person's art, nickname, three hashtags, a similarity percentage and up to two keywords they share. Photos, profile details and the full journal open only after both people pick each other.

- **Why a nickname:** it helps people remember someone, and it reveals far less than a photo.
- **Evidence:** four of five testers found meeting people through words first calmer than the apps they knew. One put it as "less pressure." Photos still mattered once they appeared. Putting words first did not remove looks. It changed when they came in.

## Six people a day

Palet shows at most six people a day, one per screen. All six then appear together, so people can compare before confirming.

- **Instead of:** an endless feed, or a grid of six still cards from the start. That grid invites ranking people side by side before reading anyone.
- **Why:** when people swipe on gut feeling, 31 profiles feel as overwhelming as 91 (Thomas, Binder and Matthes, 2026). Six stays well below that and gives the day an end.
- **Evidence:** choosing took about one to one and a half minutes for every tester. "Choosing from six people felt easy and calm" was one of the two highest ratings, at 4.6.

## Similarity is only a hint

People see a similarity percentage, but cards come shuffled, with a note that being alike does not always mean being right for each other.

- **Evidence:** no tester mentioned the percentage when explaining a choice. Two chose people below the top, one of them the lowest. That is the role I wanted it to have, so I kept it after the test.

## The AI reads. Code paints and matches.

For the art and the matching, the model only labels writing with keywords. My code draws the art, scores similarity and finds the six people.

- **Instead of:** my first plan, where the AI chose the colors, shapes and speed of the art directly. I also turned down letting the AI return the similarity percentage, or using an image model for the art.
- **Why:** the same input always gives the same result. Every picture and every match can be explained, and the art stays true to the person's words.

## A fixed list of 30 keywords, each backed by the user's words

The model can use only 30 keywords, five in each of six categories. Each keyword must quote the user's own writing, and the server drops any keyword whose quote is not in the text. The journal is read three times at once, and only keywords that at least two readings agree on are kept (if none do, the most common one stays).

- **Instead of:** six value scales combined with a weighted formula.
- **Why:** one list drives the art, the matching and the shared keywords on each card, so any two people are compared the same way. The quotes let a user, or me, check every label.
- **More:** [AI_PIPELINE.md](AI_PIPELINE.md)

## The AI speaks as Palet, never as a person

When a chat opens, code picks the topic the two people share and a prepared question for it. The AI writes one short line about what they share, in Palet's own bubble and font. After that, the AI never writes again.

- **Instead of:** an AI playing the persona in the chat, or an AI that rewrote the whole opener. The rewrites sometimes claimed things the two people did not share.
- **Trade-off:** most testers found the opener less genuine, and one said it read as AI-written. I kept the label on purpose, because the harm comes when AI text passes as a person's.

## The merged art stays a surprise

Two people's art merges only after both agree to chat, and it becomes the background of their chat. It is never shown before.

- **Instead of:** my first plan, which showed the merged art before the chat request.
- **Why:** shown early, it could become one more thing to compare people by. Kept for the chat, it is a one-time reward, not a repeated one.
- **Evidence:** all five testers watched it paint to the end, and nobody used Skip.

## Fields I left out

Palet does not ask for height, job, income, education, religion or sexual orientation. Show Me works both ways instead, and every gender gets the same profile layout.

- **Why:** each removed field is one less way to judge someone before reading them. Leaving out sexual orientation also protects people who are not open about it.

## Personas that always say yes

The 50 fictional personas always choose the tester back and accept every chat request.

- **Instead of:** my first plan, where personas said yes by chance, with better odds for higher similarity.
- **Why:** a fictional person turning down a real tester would hurt for no reason and cut the test short. This way, every tester could reach every stage.
- **Trade-off:** rejection and waiting stayed untested. See the limits in [USER_TESTING.md](USER_TESTING.md#limits).

## Testing changed the main screen

On test day, a swipe up or a heart on Today's Palet only previewed the two artworks mixed. Three of five testers read it as "choose this person" and stopped to ask what to do. I considered adding a hint, but removed the gesture and the mix instead. Each person now gets one calm screen with the art and two clear choices, Not Now and Ask to Match.

- **More:** [USER_TESTING.md](USER_TESTING.md#the-failure-a-familiar-gesture-with-a-new-meaning)

## Everyone's art shows their future plans

Future plans set the depth of the watercolor layers. Checking all 50 persona artworks side by side, I found that 28 had no watercolor brush, because their core values chose a different one. Their future plans never showed. Now every artwork without a watercolor brush gets a light watercolor base under its main brush, so that part of the art works for everyone.

Decisions about accessibility, motion and the build setup are in [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md) and [ARCHITECTURE.md](ARCHITECTURE.md).

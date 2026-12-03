# User testing

I tested the working prototype with five people to learn how it feels to meet someone through words and art before seeing a photo. This was a small qualitative study, not an experiment. Its job was to find what worked, what confused people and what to change.

## Method

**Participants.** Five testers, aged 20 to 26, recruited in person in a campus cafeteria. Each had used, or might use, dating apps. They are called P1 to P5 here.

**Sessions.** One session per person, all on the same day, in a quiet, empty room nearby on the same campus. Each tester used the prototype on my iPhone, opened from the home-screen icon. The 50 people in the app are fictional personas with AI-generated photos, and testers were told this before they started. Sessions lasted about 5 to 13 minutes.

**Tasks.** I did not read the tasks aloud. Testers got one short written instruction: use the app like your own dating app, and if you get stuck, try first, then ask me. I observed five tasks and scored each one as done alone, done after a hint, or not done.

1. Set up a profile and filters.
2. Write the journal and two follow-up answers.
3. Choose people on Today's Palet.
4. Open the profile of someone who chose them back, and ask to chat.
5. Open the chat.

**Evidence.**

- Observation notes on where people stopped, went back or smiled.
- A screen recording of the phone.
- The app's own records: profile without photos, journal, keywords and picks.
- A short interview with a printed rating sheet (five statements, 1 to 5) and five open questions.

I timed each part from the screen recording. Interviews were transcribed offline and analyzed with reflexive thematic analysis (Braun and Clarke). I rated each usability problem by severity: high if it stopped someone, medium if it slowed them down, low if it was minor.

**Consent and data.** Each tester signed a consent form with a separate checkbox for each kind of recording. Only journal text went to the AI, with Groq's Zero Data Retention setting on. Recordings were used only for my own analysis and are never published. Only anonymized results are shared, so this document uses no names, and quotes are anonymous.

## Results

All 5 testers reached the chat screen.

| Task | Done alone | Done after a hint |
| :--- | :---: | :---: |
| 1. Profile and filters | 5 | 0 |
| 2. Journal and two follow-ups | 5 | 0 |
| 3. Choose people on Today's Palet | 2 | 3 |
| 4. Open a mutual profile and ask to chat | 5 | 0 |
| 5. Open the chat | 5 | 0 |

Writing the journal took 2:44 to 6:05, which was 41 to 57 percent of each session. That was expected. Slowing down is the point of the design, and nobody gave up on the writing.

| Statement (1 = strongly disagree, 5 = strongly agree) | Mean |
| :--- | :---: |
| The app was easy to use. | 4.6 |
| Choosing from six people felt easy and calm. | 4.6 |
| The art made the app more fun and meaningful. | 4.4 |
| The first chat felt easy to start. | 4.2 |
| I liked getting to know people through their words and art before their photos. | 4.0 |

No rating was below 3. Two scores did not match what the tester said. One tester rated the art 3 but said it "really helped me decide". Another rated words-first 3 but spoke warmly about it in the interview.

What people did and said:

- **Words first felt calmer.** Four of five said it felt different in a good way. P1 said "you can just focus on what that person has to say." Photos still mattered once they appeared. Putting words first changed when looks came in. Looks still counted.
- **Art and hashtags decided.** Every tester who explained a choice mentioned the art or the hashtags. Nobody mentioned the similarity percentage.
- **The AI opener helped but felt less genuine.** All five talked about it. Some liked help with the awkward first line. Others noticed it was written by AI.
- **AI reading private writing caused unease.** Three of the four who answered this question felt some unease. All of them still wrote the full journal.

## The failure: a familiar gesture with a new meaning

The one task that needed help was choosing people on Today's Palet. It was also the most important problem I found.

**The test-day design.** Each person appeared on their own screen with a large artwork and a heart. Swiping up, or tapping the heart, played a short "first look" that painted the user's palette over the other person's art. Then a card appeared with the person's name, hashtags and two buttons: Not Now and Ask to Match. The swipe and the heart decided nothing. They were only a preview.

**What happened.**

- 3 of 5 testers stopped at the first artwork and asked me what to do.
- 2 of 5 tapped Not Now on all six people, then made their real choices on the final picks screen.
- People glanced at the mix and moved on. It gave little joy.
- The mix gave away part of the merged-art surprise that comes later, at the match.
- Six swipes in a row felt slow.

The cause was clear from the sessions. People who use dating apps every day read a swipe or a heart as "choose this person". P1 described it well: "So it's a different meaning in this app."

**The redesign.** I rebuilt Today's Palet as one calm screen per person:

- The artwork comes first, full width in a 4:5 card. It keeps moving, with a pause button, and opens full screen on tap.
- Below it are the name, hashtags and similarity percentage.
- A new box, "Found in your journal and {name}'s", shows up to two shared keywords.
- Not Now and Ask to Match sit at the bottom, in the same place as on profiles.
- There is no heart, no swipe and no mix. The two artworks never meet before the match, so the surprise stays intact.

The lesson I took from this: test what a gesture means to people, as well as whether they can perform it.

## Other fixes

| What testers showed | Change |
| :--- | :--- |
| One tester wanted to know why their art looked the way it did before choosing anyone | A "What shapes my art?" link and sheet that explain each part of the art, plus a full-screen view |
| The picked edge almost disappeared on pale blue and green art | A double edge: a thin dark line inside a light aqua line (see [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md)) |
| "Please write a little more" made two testers pause | The warning now states the number: "Please write at least 20 words." (10 for follow-ups) |
| Unease about the AI reading the journal | One line under the journal: "Palet's AI reads it for your art and doesn't keep it." |
| A long press on a button opened the copy menu | Buttons and chips can no longer be text-selected |

I also made two fixes I found myself during the review. Leaving unsaved edits now offers "Save your changes?" as the main button. Profiles now use "Not Now", the same label as Today's Palet.

**Kept on purpose:**

- **The AI opener.** It stays visibly Palet's own message. Research suggests the harm comes when AI text passes as a person's.
- **The similarity number.** People already treated it as a hint, which is its intended role.
- **The writing time.** Slowing down is the point of Palet.
- **Instant replies.** Testers noticed personas replied at once, but that comes from the test setup.

## Limits

- **Five people, one session each.** Interview studies usually need more people before new themes stop appearing. These are likely the strongest themes, not all of them.
- **A narrow group.** Testers were young, mostly women and mostly art and design students, who may care more about art than most people.
- **No rejection or waiting.** Personas always said yes and replied at once, so the study did not test how rejection or slow replies feel.
- **The session ended at the chat.** The test build ended each session shortly after the persona's first message, so the study covers reaching the chat, not a conversation.
- **Response bias.** Testers knew I made the app, and they used my phone instead of their own.
- **Not retested.** The changes above came directly from the sessions, but I have not tested them with new users.

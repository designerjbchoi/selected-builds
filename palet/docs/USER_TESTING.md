# User testing

On 19 November 2026, I tested the working prototype with five people. This was a small qualitative study, not an experiment. Its job was to find what worked, what confused people and what to change.

## Method

- **Participants:** five people aged 20 to 26 who use, have used or might use dating apps. I recruited them on the spot in the cafeteria of the UAL Peckham campus. My aim was six with a gender balance, but most men I asked declined. In the app, four chose Woman and one chose Man.
- **Setting:** one session each, in a quiet, empty room on the same campus. Each tester used Palet on my iPhone, opened from its home screen icon so it felt like a real app. Testers knew that the 50 people in the app are fictional.
- **Pilot:** the first session was planned as a pilot. Nothing needed to change, so it counts like the others.
- **Instruction:** I did not read out tasks, so I could see whether people found their own way. They got one instruction, spoken and printed: "Use this app like your own dating app. Keep going until you send a message to someone you matched with. Pick as many people as you like. If you get stuck, try first, then ask me."
- **Tasks:** for my notes, I tracked five tasks in the order of a real first day. Each was scored as done alone, done after a hint or not done. A session counted as finished when the chat opened.
- **Interview:** five ratings from 1 to 5, then five open questions: words before photos, what helped people decide, AI reading their writing, the AI opener, and anything confusing or slow.

### Evidence and analysis

I combined several sources, so I could check what people said against what they did:

- **Notes:** where people stopped, went back or smiled.
- **Screen recording:** I timed each part of the session from it.
- **App records:** each tester's journal, keywords, choices and chat.
- **Ratings and interview:** a printed rating sheet and a recorded interview.

I analyzed the interviews with six-phase thematic analysis (Braun and Clarke, 2021) and checked every theme against the recordings and app records. With five people, ratings are not statistics, so I read them next to what each person said. My severity scale for usability problems was high if it stopped someone, medium if it slowed them down and low if it was minor.

**Privacy.** Testers used a nickname, and photos never left my phone. Only journal text and keywords went to the AI, with Groq's Zero Data Retention setting on. All recordings were deleted within three days, and only the anonymized analysis was kept.

## Results

All five testers reached the first chat.

| Task | Done alone | Done after a hint | Time it took |
| :--- | :---: | :---: | :--- |
| 1. Set up a profile and filters | 5 | 0 | 34 s to 3 min 1 s |
| 2. Write the journal and two follow-up answers | 5 | 0 | 2 min 44 s to 6 min 5 s |
| 3. Choose people on Today's Palet | 2 | 3 | 59 s to 1 min 33 s |
| 4. Open a mutual profile and ask to chat | 5 | 0 | 5 s to 57 s |
| 5. Open the chat | 5 | 0 | 16 s to 29 s |

Writing took 41% to 57% of the time in the app, which ran from 5 min 26 s to 12 min 38 s. Palet asks people to slow down here. They did, and nobody gave up on the writing.

| Statement (1 = strongly disagree, 5 = strongly agree) | Mean |
| :--- | :---: |
| The app was easy to use. | 4.6 |
| Choosing from six people felt easy and calm. | 4.6 |
| The art made the app more fun and meaningful. | 4.4 |
| The first chat felt easy to start. | 4.2 |
| I liked getting to know people through their words and art before their photos. | 4.0 |

No rating was below 3. Two scores did not match what the tester said. One tester gave the art a 3 but said it "really helped me decide", so it may have helped more with choosing than with fun. Another gave words before photos a 3 but spoke about it warmly, so that 3 may mean "not sure yet".

### Six themes

The number after each theme is how many testers showed or spoke about it.

- **Less pressure when words come first (4 of 5):** one tester said, "You feel like less pressure because you can just focus on what that person has to say." Photos still mattered once they appeared. Putting words first changed when looks came in. It did not remove them.
- **Art and hashtags decide (5 of 5):** everyone who explained a choice mentioned the art or the hashtags. Nobody mentioned the similarity percentage. The app records agree. Two testers chose the highest percentage, and one chose one of two people tied at the top. The other two chose people below the top, one of them the lowest.
- **A familiar gesture with a new meaning (3 of 5):** see the next section.
- **The AI opener helps, but feels less genuine (5 of 5):** all five talked about it. It removes the hard first line. But most also found it less natural than a person's message, and one tester said it read as AI-written.
- **Mixed views on AI reading journals (4 of the 4 who answered):** three of the four felt some unease, but everyone still wrote the journal and both follow-ups.
- **It suits creative people (2 of 5):** a strength at an art school, and also a sign of who the test reached.

## The failure: a familiar gesture with a new meaning

Choosing people on Today's Palet was the only task where anyone needed help. It was also the most important problem I found.

**The test-day design.** Each person appeared on their own screen with a large artwork and a heart. Swiping up, or tapping the heart, played a short "first look" that painted the two artworks together. Then a card showed the person's name and hashtags, with Not Now and Ask to Match. The swipe and the heart chose no one. They were only a preview.

**What happened.**

- Three of five testers stopped at the first artwork and asked me what to do.
- Two of five tapped Not Now for all six people, then made their real choices on the final picks screen, where all six appear together.
- People glanced at the mix and moved on.
- The mix gave away part of the merged-art surprise that comes later, when the chat opens.

**Why.** On other apps, a swipe means choosing someone. One tester put it this way: "Maybe because we already know that the code of swipe right and left. So it's a different meaning in this app."

**What I chose.** Keeping the gesture and adding a hint was an option. I removed the gesture instead, because the mix added little and spent part of the surprise. Today's Palet is now one calm screen per person:

- The artwork comes first, full width in a 4:5 card. It keeps moving, with a pause button, and opens full screen on tap.
- Below it are the name, hashtags and similarity percentage.
- A new box, such as "Found in your journal and Mateo's", shows up to two keywords the two people share.
- Not Now and Ask to Match sit at the bottom, in the same place as on profiles.
- There is no heart, swipe or mix. The two artworks never meet before the chat.

The swipe looked harmless in my designs, but for people who swipe every day it meant "choose." Now I check what a gesture means to people, as well as whether they can use it.

## Smaller fixes

| What I saw | People | Level | Change |
| :--- | :---: | :---: | :--- |
| One tester wanted to know why their art looked that way before choosing | 1 of 5 | Medium | A "What shapes my art?" link and sheet explain each part, with a full-screen view of the art |
| A light blue border nearly vanished on light blue and green art | 1 of 5 | Medium | A double border, one dark line and one light line (see [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md)) |
| "Please write a little more" and "Please choose one" appeared for two testers, who fixed their answers alone | 2 of 5 | Low | The warning gives the number: "Please write at least 20 words." (10 for follow-ups) |
| A long press on a button opened the phone's copy menu | 1 of 5 | Low | Buttons and chips no longer allow text selection |

The unease about AI reading private words led to one more line, under the journal question: "Palet's AI reads it for your art and doesn't keep it." It names the AI, not Palet, on purpose. Palet itself does keep the journal, on the phone, and shows it to mutual matches.

## Kept on purpose

- **The AI opener:** it stays clearly labeled as Palet's own message. The harm comes when AI text passes as a person's.
- **The similarity number:** people already used it as a hint, which is its job.
- **The writing time:** slowing down is the point of Palet.
- **Instant replies:** one tester noticed that personas replied at once. That comes from the test setup, so a real app would not have it.

## Limits

- **Five people, one session each:** interview studies usually need 9 to 17 people before new themes stop appearing (Hennink and Kaiser, 2022). These are likely the strongest themes, not all of them.
- **A narrow group:** four of the five chose Woman, while 65% of adult visitors to UK dating services are men (Ofcom, 2024). All five were young art and design students, who likely care about art more than most people.
- **No rejection or waiting:** personas always said yes and replied at once. Choices without consequences may also get less care.
- **Kind answers:** testers knew I made the app, which tends to make people kinder about a design.
- **Leading follow-ups:** some of my follow-up questions in the interviews hinted at an answer, so I read those answers with care.
- **Not retested:** every change above came from the sessions, but none has been tested with new users yet.

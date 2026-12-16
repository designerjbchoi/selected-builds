# FaceMate

A web app that compares two faces part by part and gives a playful similarity score. Everything runs in the browser, so photos never leave the phone.

- **Role:** solo project. Concept, UX/UI design, brand, motion, the scoring method, fairness testing, front-end
- **Context:** one of the projects in MSc Creative Computing 2025/26, University of the Arts London. I later rebuilt it from the prototype into Final Product v1.0
- **Tools:** Figma, HTML, CSS, JavaScript, ml5.js face landmarks, Python for the tests, AI coding assistance
- **Result:** a fairness fix made the score treat face groups alike. In a test with 1,206 faces from seven groups, the gap between groups fell from 7.7 points to 2.7. No photo is uploaded.
- **Live app:** [facemate-jb.vercel.app](https://facemate-jb.vercel.app), best on a phone

![Seven FaceMate screens on a phone: the opening, your face, their face, the score, the share card, what the score means and the camera for two](docs/images/screens.jpg)

<img src="docs/images/qr.png" alt="QR code that opens the live FaceMate app" width="140">

Scan to open it on your phone.

## Why

People like to ask whether a couple, two friends or a parent and child look alike. Research gives a modest answer: couples tend to look a little alike from the start, and it does not grow over the years (Tea-makorn and Kosinski, 2020). FaceMate turns the question into a light game with honest wording. It never claims to predict a relationship.

Face data needs care. In a 2019 Pew Research Center survey of 4,272 US adults, only 36% trusted tech companies to use facial recognition responsibly. So **the whole comparison runs on the device**, with no server and no account.

## How it works

- **Two faces:** take a selfie or choose a photo of each person, or use one photo of you both, taken or chosen. iPhone HEIC photos open in any browser. A live camera guide coaches the pose and tags each face when it is ready.
- **Read:** ml5.js finds 468 points on each face, in the browser. The app checks that each face is whole, big enough and facing the camera. It also says when an open mouth or a camera held high or low would lower the score.
- **Compare:** six parts are scored from 0 to 100 (forehead, eyebrows, eyes, nose, mouth and face shape). The total is their average.
- **Explain:** the result names the closest part and the biggest difference. What it means shows how rare the score is among strangers and what studies say for the relationship you pick: couple, friends or family.
- **Share:** a 1080 x 1920 card for Instagram Stories and TikTok, drawn on the device and handed to the phone's share sheet.

## How the score works

A similarity score is only fair if it means the same for every face. Four steps get there.

1. **Straighten:** each face is viewed from its own front and scaled to one size, so a turned head, photo size and position stop mattering.
2. **Compare by part:** for each part, the shape difference between the two faces, plus half of how far the part has moved.
3. **A fair yardstick:** a fixed distance made faces from some groups look alike too easily. Now each face is measured against its nearest average faces in a balanced crowd of 22, built from 420 FairFace portraits. A typical pair of strangers scores about 50. The score never looks at anyone's group.
4. **Honest ranges:** the result lines come from 27,966 pairs of strangers. A score of 75 or more happens for about 1 pair in 35, so the app can say "rare" and mean it.

## Where to look

| File | What it shows |
|---|---|
| [js/score.js](js/score.js) | The whole score as small pure functions with no screen code, so it can be tested on its own. All four steps live here: straighten, compare by part, the fair yardstick and the stranger ranges. |
| [js/crowd.js](js/crowd.js) | The 22 average faces the yardstick uses. Each is the average of a look-alike group of 8 or more faces, never one real person. |
| [js/face.js](js/face.js) | Reads the faces in the browser and checks that each can be compared fairly. Each reason a photo can't be used gets its own plain message. |
| [js/camera.js](js/camera.js) | The live selfie guide. It checks the pose every 0.4 seconds while the camera runs and tags each face when it is ready. |
| [js/copy.js](js/copy.js) | Every line the app writes. Each study line matches its source, and no line is at anyone's expense. |
| [css/style.css](css/style.css) | The design system in code: brand colors with AA contrast for all text, a 4px spacing grid and 44px touch targets. It also has a calmer version for people who ask for less motion. |

## What testing changed

- **Fairness:** before the fix, the typical stranger score inside each of FairFace's seven groups ran from 31.0 to 38.7. After it, from 40.8 to 43.5. Telling the same person from strangers stayed about as accurate (AUC 0.93).
- **Camera height:** two photos of the same person score 95 on average when their chin tilts are within 3 degrees. When the tilts are 5 to 10 degrees apart, the average drops to 74. The math cannot undo this. So the camera guide asks for eye level, and the app says when two photos were taken from very different heights.
- **Everyday use:** friends and acquaintances used it on their own phones while I built it. That caught bugs and showed where the flow needed work.

To check the score with your own portraits, open [tools/calibrate.html](tools/calibrate.html) through the local server below. It reports how often the same person scores higher than two strangers.

## Run it locally

To try it without installing anything, open the [live app](https://facemate-jb.vercel.app). To run it on your own computer, from this folder:

```
python3 -m http.server 8000
```

Then open http://localhost:8000. You only need Python 3. The first load needs the internet for ml5.js and the font. The camera works on localhost, and anywhere else browsers need HTTPS.

## Credits

- **Face landmarks:** [ml5.js](https://ml5js.org) 1.5.1 (MIT) with the MediaPipe Face Mesh model (Apache-2.0), loaded from unpkg.
- **iPhone photos:** [heic-to](https://github.com/hoppergee/heic-to) 1.6.7 (LGPL-3.0) turns a HEIC file into a JPG on the device. It loads from unpkg only when one is picked.
- **Average faces:** built from FairFace (Kärkkäinen and Joo, WACV 2021), CC BY 4.0. Only averages are stored.
- **Font:** Fredoka, SIL Open Font License, through Google Fonts.
- **Sample faces:** the screens show my own photo, AI-generated faces and a still from a free Pexels video.

## License

© 2026 Junbae(JB) Choi. All rights reserved. The code, images and writing may not be copied or reused without my written permission. ml5.js, MediaPipe, heic-to and FairFace keep their own licenses.

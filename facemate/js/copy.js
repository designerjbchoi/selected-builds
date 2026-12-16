// Every line the app writes on screen, apart from the fixed words in index.html.
// The voice: playful and friendly, never at anyone's expense, and every claim true
// (each study line matches its source in SOURCES.md).

export const MESSAGES = {
  // What made the score most reliable in testing: a straight-on face, both photos from the same
  // height, a closed mouth and good light. A tipped chin lowers even the same person's score.
  empty: "Face the camera straight on, at eye level. Good light, mouth closed.",
  reading: "Looking for a face…",
  scanning: "Reading the face…",
  readingBoth: "Looking for both faces…",
  scanningBoth: "Reading the faces…",
  ready: "Got it! Looking good.",
  readyOpen: "Got it! A closed mouth gives a fairer score.",
  readyTilt: "Got it! A photo from eye\u00a0level gives a fairer score.", // "eye level" stays on one line
  badFile: "Hmm, that file won't open. Try a JPG or PNG.",
  noFace: "Hmm, where did the face go? Try a clearer, brighter photo.",
  manyFaces: "We see more than one face. Pick a photo of just one person.",
  cutOff: "Part of the face is cut off. Try one that shows the whole face.",
  tooSmall: "The face is a bit small. Try a closer photo.",
  turned: "The head is turned. Try one looking straight at the camera.",
  needTwo: "We need both of you! Try a photo where both faces are clear.",
  extraFaces: "That's a crowd! Try a photo of just the two of you.",
  cameraBlocked: "The camera is blocked. Allow it in your browser settings, or choose a photo.",
  cameraBusy: "Another app is using the camera. Close it, or choose a photo.",
  noCamera: "No camera found. You can choose a photo instead.",
  failed: "Oops, something went wrong. Check your connection and reload the page.",
};

// The camera's live coaching line, while it checks the pose.
export const COACHING = {
  ok: "Perfect! Snap it.",
  noFace: "Look at the camera.",
  needTwo: "Both faces in the frame, please.",
  manyFaces: "Just one face, please.",
  extraFaces: "Just the two of you, please.",
  cutOff: "Step back a little so your whole face fits.",
  tooSmall: "Come a little closer.",
  turned: "Face the camera straight on.",
  level: "Bring the camera to eye level.",
  relax: "Relax your face and close your mouth.",
};

// The tag under each face's oval: what that face needs, in a word or two.
export const FACE_TAGS = {
  ready: "Ready!",
  cutOff: "Step back",
  tooSmall: "Come closer",
  turned: "Face front",
  level: "Chin level",
  relax: "Close mouth",
};

// When the shutter is pressed but the photo can't be used, the dialog stays open
// and says why in red. Fixes that need a new pose reuse the live coaching line.
export const MISSED = {
  noFace: "We can't see your face. Try again.",
  needTwo: "We can't see both faces. Try again.",
};

// The bold line on the stranger card: one per relationship ("none" until one is picked) and score
// band (BAND_STARTS below). Each says where the band sits among stranger pairs, plus a joke.
// Nothing here says what a score means for a relationship: no study links looking alike to getting along.
export const RARITY_LINES = {
  none: [
    "Total opposites, and that's a fun result too. Most stranger pairs land closer.",
    "Plenty of contrast! Your faces mix it up more than most stranger pairs ever do.",
    "More different than alike. About three in four stranger pairs land a bit closer.",
    "A little below the middle, right where plenty of stranger pairs land too.",
    "Just shy of the middle. One small nudge and you'd be dead center.",
    "Smack in the middle. That's where most stranger pairs land.",
    "Just past the middle! You edge out more than half of the stranger pairs.",
    "More alike than most strangers in our tests. Not bad at all!",
    "Top 20%! Strangers rarely line up this well, so take a bow, you two.",
    "Top 10%! Only a few stranger pairs in our tests scored this high.",
    "Top 3%! Only a handful of stranger pairs in our tests got this close.",
    "Mirror territory! Two photos of the same person usually land around here.",
  ],
  couple: [
    "Opposites on the face chart. Good news: there's no face test for love.",
    "Plenty of contrast! Your couple photos will never look like a copy and paste.",
    "More different than alike. Two faces, two styles, one shared photo album.",
    "A little below the middle, so nobody will mistake you two for siblings.",
    "Just shy of the middle. Matching outfits could push you over the line.",
    "Dead center. A perfectly balanced couple, at least on the face chart.",
    "Just past the middle! You two edge out more than half of the stranger pairs.",
    "More alike than most stranger pairs. Your couple photos could pass as a set.",
    "Top 20%! Someone may ask if you two are related. Just smile and nod.",
    "Top 10%! Few stranger pairs look this alike. Couple selfies have a theme now.",
    "Top 3%! Strangers rarely get this close, so your matching faces are a rare set.",
    "Rarer than 1 in 100 stranger pairs! Are you sure this isn't one selfie, twice?",
  ],
  friends: [
    "Total opposites, which makes every group photo more interesting.",
    "Plenty of contrast! Nobody's mixing you two up at the door.",
    "More different than alike. Friends come in all shapes, faces included.",
    "A little below the middle. Clearly this friendship isn't running on looks.",
    "Just shy of the middle. One matching haircut and you're there.",
    "Dead center, like two friends splitting the bill right down the middle.",
    "Just past the middle! You edge out over half of the stranger pairs. Teamwork!",
    "More alike than most stranger pairs. Your group chat may have noticed.",
    "Top 20%! Someone will call you by the wrong name soon. Answer anyway.",
    "Top 10%! Few stranger pairs look this alike. Twin costumes next Halloween?",
    "Top 3%! Strangers rarely get this close. You're basically a matching set.",
    "Rarer than 1 in 100 stranger pairs! Separated at birth? Sounds about right.",
  ],
  family: [
    "Total opposites! Every family has its own mix, and yours went for variety.",
    "Plenty of contrast. The family resemblance is hiding in the laugh.",
    "More different than alike, so your family photos get a little extra variety.",
    "A little below the middle. Faces can skip around in families, so no worries.",
    "Just shy of the middle. The family look is playing hard to get.",
    "Dead center. A little family look, and a lot of your very own style.",
    "Just past the middle! A hint of the family look is starting to show.",
    "More alike than most stranger pairs. Relatives might spot it before you do.",
    "Top 20%! That's the family look. Strangers rarely line up this well.",
    "Top 10%! That's the family face, clear as day, and strangers rarely match it.",
    "Top 3%! Strangers rarely get this close. Family photos must look like a series.",
    "Rarer than 1 in 100 stranger pairs! Did someone copy the family face?",
  ],
};

// The closest part, worded by its own score on the verdict scale: strikingly alike (75+),
// clearly alike (60+) or only a little. So the words never claim more than the number.
// Each part has a strong and a softer ending per relationship. Family endings name the parts
// that a study of 952 twins found most shaped by family (Tsagkrasoulis et al., see SOURCES.md).
const PART_TEXT = {
  forehead: {
    what: "width and curve",
    none: ["so great minds must think alike!", "so maybe great minds think alike?"],
    couple: ["so you two could share one hat size!", "so you two might just share a hat size!"],
    friends: ["perfect for matching bucket hats!", "close enough for matching bucket hats!"],
    family: ["so the family forehead is front and center!", "with a hint of the family forehead!"],
  },
  eyebrows: {
    what: "arch and length",
    none: ["so nobody's raising an eyebrow here!", "so your brows are nearly in sync!"],
    couple: ["so your raised eyebrows come in pairs!", "so your raised eyebrows almost match!"],
    friends: ["so your side-eye is perfectly in sync!", "so your side-eye is nearly in sync!"],
    family: ["so the family eyebrow raise is official!", "so the family eyebrow raise is nearly there!"],
  },
  eyes: {
    what: "shape and spacing",
    none: ["so you two really see eye to eye!", "so you two nearly see eye to eye!"],
    couple: ["so locking eyes is like looking in a mirror!", "so locking eyes is almost like a mirror!"],
    friends: ["so your eye rolls land in perfect sync!", "so your eye rolls nearly sync up!"],
    family: ["and the space between the eyes is one of the most family-shaped there is!", "and that spacing is a known family trait!"],
  },
  nose: {
    what: "bridge and tip",
    none: ["so this one is right on the nose!", "so it's nearly right on the nose!"],
    couple: ["so your nose boops are perfectly matched!", "so your nose boops nearly match!"],
    friends: ["so you two have the same nose for fun!", "so you share a similar nose for fun!"],
    family: ["and nose tips are among the face parts that run in families the most!", "and nose tips are a known family trait!"],
  },
  mouth: {
    what: "lip shape and width",
    none: ["making for a matching pout!", "so your pouts nearly match!"],
    couple: ["so your smiles come as a matching set!", "so your smiles nearly match!"],
    friends: ["so your inside-joke grins match perfectly!", "so your inside-joke grins nearly match!"],
    family: ["so the family smile is clearly in there!", "so the family smile is peeking through!"],
  },
  faceShape: {
    what: "outline, forehead to chin",
    none: ["like one frame, two pictures!", "so the frames look pretty similar!"],
    couple: ["so your couple photos frame up perfectly!", "so your couple photos frame up nicely!"],
    friends: ["so you'd fit the same photo booth cutout!", "so one photo cutout nearly fits both!"],
    family: ["and chins are among the face parts most shaped by family genes!", "so the family frame is showing through!"],
  },
};
// The ending when the closest part is only a little alike.
const PART_LOW = {
  none: "but still your closest match.",
  couple: "but still where you two match best.",
  friends: "and a best match still counts!",
  family: "but here the family look shows most.",
};
export const partText = (part, value, who = "none") => {
  const { what, [who]: [strong, soft] } = PART_TEXT[part];
  if (value >= 75) return `Strikingly alike in ${what}, ${strong}`;
  if (value >= 60) return `Clearly alike in ${what}, ${soft}`;
  return `Only a little alike in ${what}, ${PART_LOW[who]}`;
};

// The research card's tag: before a relationship is picked, and after.
export const TAGS = { about: "Good to know", study: "What studies say" };

// Before a relationship is picked, the card explains the measurement.
export const ABOUT_THE_SCORE = "We compare face shapes point by point. Whether other people see a resemblance? That's another story.";

// The first score of each band. Up to 66, each band holds about a tenth of the stranger pairs in score.js.
// The top tenth is split by score. Scores of 67 to 74 are the top 10%, 75 to 80 the top 3%,
// and 81 to 100 rarer than 1 in 100.
export const BAND_STARTS = [0, 28, 34, 39, 43, 47, 51, 55, 60, 67, 75, 81];

// What it means, after a relationship is picked: one line per relationship and score band.
// Every line is checked against its study (see SOURCES.md).
// No line says what a score means for a relationship: no study links looking alike to getting along.
const S = {
  tea: "Tea-makorn & Kosinski (2020), Scientific Reports",
  wong: "Wong et al. (2018), PLOS ONE",
  joel: "Joel et al. (2020), PNAS",
  weid: "Weidmann et al. (2017), Journal of Research in Personality",
  cisc: "Ciscato et al. (2020), Journal of Political Economy",
  pew: "Pew Research Center (2025)",
  park: "Parkinson et al. (2018), Nature Communications",
  bahns: "Bahns et al. (2017), Journal of Personality and Social Psychology",
  bryant: "Bryant et al. (2016), PNAS",
  tsag: "Tsagkrasoulis et al. (2017), Scientific Reports",
  fas: "Fasolt et al. (2019), Journal of Vision",
  gol: "Golombok et al. (2023), Developmental Psychology",
};
export const LINES = {
  couple: [
    { text: "Your faces are about as different as faces get, and that's no red flag. In a study of 237 couples, being alike in personality barely mattered for happiness.", source: S.weid },
    { text: "Not much alike, and that's fine. In 11,196 couples, how people saw their relationship predicted their happiness far better than their own traits did.", source: S.joel },
    { text: "Different faces, and that's okay. Across 43 studies of couples, facts like being married or living together barely predicted how happy people were.", source: S.joel },
    { text: "Just below the middle, which is normal: even real couples in one study were rated only about 3 out of 7 for looking alike.", source: S.wong },
    { text: "Right around the middle. And if you hope to grow alike, don't hold your breath: in 517 couples, faces didn't get more alike over decades of marriage.", source: S.tea },
    { text: "Just above the middle! Partners tend to match on age, and in one survey that held for gay, lesbian and straight couples.", source: S.cisc },
    { text: "More alike than most strangers! In 43 studies, feeling appreciated was one of the clearest signs of a happy relationship.", source: S.joel },
    { text: "Top 30%! Real couples get rated more alike than random pairs even with hair and ears hidden, so you're in good company.", source: S.wong },
    { text: "Look at that! Married couples in one study looked a bit more alike than strangers from day one, and you two look more alike than most stranger pairs.", source: S.tea },
    { text: "Top 10%! Looks aside, here's what partners are really for: 74% of US adults would turn to theirs for emotional support.", source: S.pew },
    { text: "Top 3%! Strangers rarely get this far, but couples do a little better: in a study of 517 marriages, people ranked spouses' faces as more alike than chance.", source: S.tea },
    { text: "Rarer than 1 in 100 stranger pairs! If your personalities differ more, that's normal: in a study of 237 couples, partners were only a little alike in personality.", source: S.weid },
  ],
  friends: [
    { text: "About as different as faces get, and it doesn't matter one bit: listeners in 24 societies could pick out friends from a shared laugh alone.", source: S.bryant },
    { text: "Not much alike, and that's fine. In one study, being alike mattered most when people first met, then trust and sharing took over as friendships grew.", source: S.bahns },
    { text: "Different faces, but here's a happier number: 81% of US adults have at least one close friend, and you found yours.", source: S.pew },
    { text: "A little below the middle. Most people with a close friend stay in touch a lot: 74% connect at least a few times a week.", source: S.pew },
    { text: "Right in the middle. Friends tend to see the world alike: in one study, their brains even reacted alike to the same videos.", source: S.park },
    { text: "Just above the middle! Friends tend to share values from the start, and in one study that stayed the same over time.", source: S.bahns },
    { text: "More alike than most strangers! In a study of 1,523 pairs, mostly friends, the two were alike on 86% of the values and habits measured overall.", source: S.bahns },
    { text: "Top 30%! In one study, the more alike two people's brains reacted to videos, the more likely they were to be friends.", source: S.park },
    { text: "Look at you two! Friendship shows up in more than faces, though: people in 24 societies could hear it in a shared laugh.", source: S.bryant },
    { text: "Top 10%! Expect a few people to ask whether you two are related. Your group chat may agree: texting is the most common way close friends keep in touch.", source: S.pew },
    { text: "Top 3%! And it's not from years of hanging out: in a study of 1,523 pairs, friends were just as alike no matter how long they'd known each other.", source: S.bahns },
    { text: "Rarer than 1 in 100 stranger pairs, so you could pass for family! And like family, friends show up: 46% of US adults would turn to a friend for emotional support.", source: S.pew },
  ],
  family: [
    { text: "As different as faces get! Faces are a tricky test of family: in one study, people missed almost 4 in 10 sibling pairs.", source: S.fas },
    { text: "Not much alike? Mouths and eyes vary the most between faces, partly because they move so much, so the same calm look on both of you can help.", source: S.tsag },
    { text: "Different faces, same family. Looks fool people both ways: in one study, about 4 in 10 pairs of unrelated kids were called siblings from face shape alone.", source: S.fas },
    { text: "A little below the middle. Face shape runs in families, but every face mixes it up its own way, so no two turn out the same.", source: S.tsag },
    { text: "Right in the middle. Family runs deeper than faces: in a 20-year study, families were just as close with or without a genetic link at all.", source: S.gol },
    { text: "Just above the middle! Faces carry some family signal: in one study, people called 62% of real sibling pairs related, but only 36% of strangers.", source: S.fas },
    { text: "More alike than most strangers! Shape on its own can give family away: people spotted siblings from 3D face shapes without any skin color.", source: S.fas },
    { text: "Well above the middle! In a study of 952 twins, the nose tip and the spot between the eyes were some of the face parts that run in families the most.", source: S.tsag },
    { text: "Look at you two! The space between the inner eye corners was the most family-shaped distance in a study of 952 twins.", source: S.tsag },
    { text: "Top 10%! That's a strong family look. In a study of 952 twins, chins, nose tips and inner eye corners were among the parts most shaped by family.", source: S.tsag },
    { text: "Top 3%! Strangers rarely look this alike. Faces really do run in families: a study of 952 twins called the face a trait under strong genetic control.", source: S.tsag },
    { text: "Rarer than 1 in 100 stranger pairs, and that's on face shape alone! People in one study spotted siblings best when they saw shape and skin color together.", source: S.fas },
  ],
};

// The card's punchline: a playful take on the What it means line for the relationship and score band
// (bands as in BAND_STARTS above). The same study stands behind it. Before a relationship is picked,
// there is one line per verdict tier, highest first (TIERS in app.js), from my own test pairs.
export const SHARE_LINES = {
  couple: [
    "Opposite faces, zero red flags. Being alike barely mattered for happiness.",
    "Different faces, same team. How you see your bond beats who you each are.",
    "Different faces, still a team. Even being married barely predicted happiness.",
    "Real couples score here too. Even true partners get about 3 out of 7 for looking alike.",
    "Dead center. And no, faces don't merge over time. 517 couples checked.",
    "A little alike, a lot of fun. Partners tend to match on age, one survey found.",
    "More alike than most strangers. Now say thanks: feeling appreciated counts.",
    "Top 30%. Real couples look more alike than random pairs, even with hair hidden.",
    "Alike from day one, apparently. Newlyweds already look a bit alike.",
    "Top 10% lookalikes. And 74% of US adults lean on their partner for support.",
    "Top 3%. Couple goals, face edition. Strangers rarely get this far.",
    "Twin faces. Personalities sold separately: couples are only a little alike there.",
  ],
  friends: [
    "Different faces, same laugh. People in 24 societies could hear friendship in one.",
    "Faces differ, trust doesn't. As friendships grow, trust and sharing take over.",
    "Not twins, still your person. 81% of US adults have a close friend. You found yours.",
    "A bit below the middle. The group chat won't mind: most close friends talk every week.",
    "Dead center, same wavelength. Friends' brains react alike to videos.",
    "Same values, same vibe. Friends tend to share values from the very start.",
    "Birds of a feather, faces included. Friends matched on 86% of values and habits.",
    "Top 30%. Your brains might match too: friends' brains react alike to videos.",
    "Matching faces. Matching laughs next? People can hear friendship in one.",
    "Top 10%. Get ready for \"Are you two related?\" from everyone you meet.",
    "Top 3%. No years required: new and old friends are just as alike.",
    "Rarer than 1 in 100. Basically family, and 46% of US adults turn to a friend for support.",
  ],
  family: [
    "Different faces, still family, obviously. People miss almost 4 in 10 real siblings.",
    "Tip: try matching straight faces. Mouths and eyes move most, so they vary most.",
    "Looks fool people both ways: 4 in 10 unrelated kids got called siblings in one study.",
    "Every face mixes the family recipe its own way, so no two turn out the same.",
    "Family runs deeper than faces. Families are just as close without shared genes.",
    "A hint of family, right there. People call most real siblings related from faces alone.",
    "Face shape alone gives you away. People spot siblings from 3D shape alone.",
    "Same nose, same crew. Nose tips are among the parts that run in families the most.",
    "Eye to eye, literally. Inner eye corners run in families the most, one twin study found.",
    "Top 10%. The family look is strong, right down to chins and nose tips.",
    "Top 3%. Copy, paste, family. A study of 952 twins found faces run strongly in families.",
    "Rarer than 1 in 100. Twinning, and that's on face shape alone.",
  ],
  none: [
    "Mirror territory! Two photos of the same person usually land around here.",
    "Few strangers get this close. Only a handful of pairs in our tests did.",
    "More alike than most strangers in our tests. Not bad at all!",
    "Plenty of company here! About a third of stranger pairs land in this range.",
    "Different faces, still a great pair. Plenty of close pairs look nothing alike.",
  ],
};

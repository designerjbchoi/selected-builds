// Plain words for what each keyword paints. "What shapes my art?" (artMeaning.js) and the captions of the shared
// art at a match (together.js) both take their words from here, so they always say the same thing.
// When two keywords in a group have the same score, the art picks one of them in its own way. So the main keyword
// is read from the art plan itself (mainKeyword), and the words always match what the art really shows.

export const NATURE_WORDS = { Warm: 'warm', Playful: 'playful', Calm: 'calm', Expressive: 'expressive', Reserved: 'quiet' };
export const DAYS_WORDS = { SlowPaced: 'slow', Spontaneous: 'spontaneous', Planned: 'planned', Homebody: 'homebody', Outgoing: 'outgoing' };
export const VALUE_WORDS = { Caring: 'caring heart', Stability: 'steady side', Honest: 'honesty', Teamwork: 'team spirit', Growth: 'drive to grow' };
export const BRUSH_WORDS = { watercolor: 'soft watercolor', cloud: 'fluffy clouds', ribbons: 'long ribbons', braid: 'braided strokes', swirl: 'swirly strokes' };
export const HOBBY_WORDS = { Creative: 'creative side', Curious: 'curious mind', Active: 'active side', Outdoorsy: 'outdoorsy side', Sociable: 'social side' };
export const PARTICLE_WORDS = { specks: 'tiny specks', sparkles: 'little sparkles', splatter: 'happy splashes', pollen: 'floating pollen', clusters: 'little clusters' };
export const GRAIN_WORDS = { mottled: 'a soft, mottled texture', chromatic: 'a colorful texture', film: 'an old-film texture', sand: 'a sandy texture', halftone: 'a dotted texture' };
export const TASTE_WORDS = { Cozy: 'cozy', Vibrant: 'bright', Nostalgic: 'nostalgic', Earthy: 'earthy', Urban: 'city' };

// the first letter made big: "warm" -> "Warm"
export const capital = (text) => text.charAt(0).toUpperCase() + text.slice(1);

// which part of the art plan holds the keyword the art used for each group
const ART_PART = { personality: 'mood', coreValues: 'coreShape', hobbies: 'motion', tastes: 'accent', lifestyle: 'layout' };

// the keyword the art really used for this group. plan: one person's art plan (art/v9/plan.js).
// Nothing (undefined) when the person has no keyword in that group, so the words can fall back to a plain word
export function mainKeyword(plan, group) {
  return plan.categories[group]?.length ? plan.art[ART_PART[group]] : undefined;
}

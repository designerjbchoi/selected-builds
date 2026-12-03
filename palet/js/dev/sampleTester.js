// A sample user (a persona's profile, preferences, photos and journal).
// Users never see it. Only the edit link (editStart.js) uses it, to open the later screens for checking.

import { freshState } from '../state.js';

// the sample user's profile, preferences and photos, in the same shape as the app saves them
// (also used by the edit link, editStart.js)
export function testerFrom(p) {
  return {
    profile: {
      ...freshState().profile, name: p.name, age: String(p.age), gender: p.gender, location: 'London',
      relationshipGoal: p.relationshipGoal, wantsMarriage: p.wantsMarriage, hasChildren: p.hasChildren ? 'yes' : 'no',
      wantsChildren: p.wantsChildren, smokes: p.smokes, motto: p.motto,
    },
    filters: { ...freshState().filters, interestedIn: [...p.interestedIn] },
    photos: [...p.photos],
  };
}

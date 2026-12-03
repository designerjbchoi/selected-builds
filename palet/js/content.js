// All the fixed words and choices the app shows, kept in one place so they are easy to change.

export const QUESTION = 'It is Saturday morning with zero alarms set. What time do you naturally wake up, how does the rest of your day unfold, and what is mandatory for it to feel like a 10/10 weekend?';

// what the server says when the AI cannot write a good follow-up or opening line. The pretend AI uses the
// same words. Keep them the same as BACKUP_QUESTIONS and FIXED_OPENING in api/_palet.py
export const BACKUP_QUESTIONS = {
  personality: 'When a plan goes a bit wrong, how do you usually handle that moment?',
  coreValues: 'Think of a small moment when someone earned your trust. What happened?',
  hobbies: 'When nobody expects anything from you, how do you like to spend the time, and why?',
  tastes: 'Tell me about a place, song or food that always lifts your mood. Why does it work for you?',
  lifestyle: 'Walk me through a really good ordinary weekday, from morning to night.',
  futurePlans: 'How do you hope your life will look in a few years, and how are you getting there?',
};
export const FIXED_OPENING = 'You both have something in common here.';

export const MIN_WORDS = { main: 20, followUp: 10 }; // a follow-up answer needs at least 10 words, so it is more than a one-word reply

// the choices for the profile and the filters (value, what the user sees)
export const GENDERS = [['woman', 'Woman'], ['man', 'Man'], ['nonbinary', 'Non-binary']];
export const SHOW_ME = [['woman', 'Women'], ['man', 'Men'], ['nonbinary', 'Non-binary people']];
export const GOALS = [['serious', 'Serious'], ['casual', 'Casual'], ['unsure', 'Not sure']];
export const YES_NO_UNSURE = [['yes', 'Yes'], ['no', 'No'], ['unsure', 'Not sure']];
export const YES_NO = [['yes', 'Yes'], ['no', 'No']];
export const SMOKING = [['no', 'No'], ['sometimes', 'Sometimes'], ['yes', 'Yes']];

// each filter: which profile field it looks at, its label, and its choices
export const FILTERS = [
  { key: 'relationshipGoal', label: 'Relationship goal', options: GOALS },
  { key: 'wantsMarriage', label: 'Wants to get married', options: YES_NO_UNSURE },
  { key: 'hasChildren', label: 'Has children', options: YES_NO },
  { key: 'wantsChildren', label: 'Wants children', options: YES_NO_UNSURE },
  { key: 'smokes', label: 'Smoking', options: SMOKING },
];


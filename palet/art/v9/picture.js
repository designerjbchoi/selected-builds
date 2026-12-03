// Makes the picture for one person, or one picture for two people.
import { MERGE, BASE_STRENGTH } from './rules.js';
import { rgb, mixRgb, toSeed, randomFor, createNoise } from './shared.js';
import { makePlan, strongerIn } from './plan.js';
import { makeField, joinFields } from './field.js';
import { makeParticles } from './particles.js';

// two people: only the main brush, a bit weaker, and the light watercolor if the main brush is not the watercolor
function mergedBrushes(person) {
  const lead = { ...person.brushes[0], strength: MERGE.strength };
  return lead.brush === 'watercolour' ? [lead] : [lead, { brush: 'watercolour', strength: BASE_STRENGTH, level: 0.5, base: true }];
}

// analyses: one person [a] or two people [a, b]
export function compose(analyses, seed) {
  const s = toSeed(seed);
  const noise = createNoise(s);
  let people = analyses.map(makePlan);
  const merged = people.length === 2;
  // sort them so A + B and B + A look the same
  if (merged) people.sort((a, b) => JSON.stringify(a.categories).localeCompare(JSON.stringify(b.categories)));

  people = people.map((person, i) => {
    const random = (part) => randomFor(s, `${part}${i}`);
    const ownField = makeField(person, random('field'), noise);
    return {
      ...person,
      index: i,
      random,
      ownField,
      brushes: merged ? mergedBrushes(person) : person.brushes,
      accentLines: merged
        ? [{ hex: person.accent[0], weight: 4.2, opacity: 230 }]
        : [{ hex: person.accent[0], weight: 4.2, opacity: 230 }, { hex: person.accentTwo[0], weight: 2.4, opacity: 190 }],
    };
  });
  const field = merged ? joinFields(people[0].ownField, people[1].ownField) : people[0].ownField;
  const brushContext = (person, part) => ({ person, field, ownField: person.ownField, noise, random: person.random(part) });
  const particles = people.flatMap((person) => makeParticles(brushContext(person, 'particles'), merged ? MERGE.particles : 1));

  // for things only one person can choose, the stronger keyword wins
  const taste = strongerIn(people, 'tastes');
  const values = strongerIn(people, 'coreValues');
  const plans = strongerIn(people, 'futurePlans');
  return {
    seed: s,
    merged,
    people,
    noise,
    field,
    particles,
    brushContext,
    paper: merged ? mixRgb(rgb(people[0].palette.paper), rgb(people[1].palette.paper), 0.5) : rgb(people[0].palette.paper),
    grain: { type: taste.grain, amount: taste.grainAmount, ink: taste.palette.inks[3] },
    motion: {
      liquid: values.motion.liquid,
      flowBase: values.ownField.base,
      layers: plans.motion.layers,
      layerAmp: plans.motion.layerAmp,
      shimmer: taste.motion.shimmer,
      shimmerLevel: taste.motion.shimmerLevel,
    },
    random: (part) => randomFor(s, part),
  };
}

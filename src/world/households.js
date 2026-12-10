import { NPCS } from '../data/npcs.js';
import { AGE_GROUPS, ANIMALS, DREAM_JOBS, FAREWELLS, FAV_COLORS, FIRST_NAMES, FLOWERS, GRAY_HAIR, GREETINGS, HAIR_COLORS, INTERESTS, PET_NAMES, PROFESSIONS, RUMORS, SKIN_TONES, STORIES, SURNAMES, TEMPERAMENTS, TREES, VEGETABLES, ageGroup } from '../data/villagers.js';
import { between, pick, rand, randInt, weightedPick } from './common.js';

// ============================================================
//  HOUSEHOLDS — generate a family for a house
// ============================================================
const surnamePool = [...SURNAMES].sort(() => rand() - 0.5);
const usedFirstNames = new Set(NPCS.map(n => n.name));

function makePerson(age, sex, h) {
  const group = ageGroup(age);
  let first = pick(FIRST_NAMES[sex]);
  for (let i = 0; i < 8 && usedFirstNames.has(first); i++) first = pick(FIRST_NAMES[sex]);
  usedFirstNames.add(first);

  const p = { first, surname: h.surname, age, sex, group, interests: [],
              temperament: pick(TEMPERAMENTS[group]), favColor: pick(FAV_COLORS) };

  if (group === 'adult' || group === 'elder') {
    p.profession = weightedPick(Object.entries(PROFESSIONS).map(([k, v]) => [k, v.weight[sex]]));
    p.retired = group === 'elder' && rand() < 0.6;
  }
  const prof = p.profession && !p.retired ? PROFESSIONS[p.profession] : null;

  // 1–2 interests; some jobs bring one along (beekeeper -> bees...)
  if (prof?.interest) p.interests.push(prof.interest);
  const wanted = rand() < 0.5 ? 1 : 2;
  while (p.interests.length < wanted) {
    p.interests.push(weightedPick(Object.entries(INTERESTS).map(([k, v]) =>
      [k, p.interests.includes(k) ? 0 : (v[group] ?? 0) * (v[sex] ?? 1)])));
  }

  // favorites
  p.flower = pick(Object.keys(FLOWERS));
  p.tree = pick(Object.keys(TREES));
  p.veg = pick(Object.keys(VEGETABLES));
  p.animal = prof?.animal ?? pick(Object.keys(ANIMALS));
  p.petName = pick(PET_NAMES);
  return p;
}

export function makeHousehold() {
  const h = { surname: surnamePool.pop() ?? pick(SURNAMES), members: [],
              skin: pick(SKIN_TONES), hair: pick(HAIR_COLORS) };
  const sexOf = () => rand() < 0.5 ? 'm' : 'f';
  const person = (minAge, maxAge, sex, rel) => {
    const p = makePerson(randInt(minAge, maxAge), sex, h);
    p.rel = rel;
    h.members.push(p);
  };
  switch (weightedPick([['family', 30], ['couple', 20], ['single', 15], ['elders', 15], ['generations', 20]])) {
    case 'family':
      person(24, 48, 'm', 'adult'); person(22, 46, 'f', 'adult');
      for (let i = randInt(1, 3); i > 0; i--) person(6, 17, sexOf(), 'kid');
      break;
    case 'couple':  person(20, 54, 'm', 'adult'); person(20, 54, 'f', 'adult'); break;
    case 'single':  person(19, 54, sexOf(), 'adult'); break;
    case 'elders':  person(58, 84, sexOf(), 'elder'); if (rand() < 0.6) person(58, 84, h.members[0].sex === 'm' ? 'f' : 'm', 'elder'); break;
    case 'generations':
      person(26, 50, 'm', 'adult'); person(24, 48, 'f', 'adult');
      person(6, 16, sexOf(), 'kid'); person(62, 84, sexOf(), 'elder');
      break;
  }
  return h;
}

// How person a refers to person b of the same household
function relationWord(a, b) {
  const g = (m, f) => b.sex === 'm' ? m : f;
  if (a.rel === b.rel) return a.rel === 'kid' ? g('brother', 'sister') : g('husband', 'wife');
  if (a.rel === 'adult') return b.rel === 'kid' ? g('son', 'daughter') : g('father', 'mother');
  if (a.rel === 'kid') return b.rel === 'adult' ? g('father', 'mother') : g('grandpa', 'grandma');
  return b.rel === 'adult' ? g('son', 'daughter') : g('grandson', 'granddaughter');
}

export const cap = (s) => s[0].toUpperCase() + s.slice(1);
const INTEREST_LINES = {
  flowers:    (p) => `Those are my ${FLOWERS[p.flower].label}. ${FLOWERS[p.flower].fact}`,
  trees:      (p) => `See the ${TREES[p.tree].label} tree? ${TREES[p.tree].fact}`,
  topiary:    () => "Took me three summers to shape those bushes. Please don't lean on them.",
  vegetables: (p) => `${cap(VEGETABLES[p.veg].label)} are my pride. ${VEGETABLES[p.veg].fact}`,
  herbs:      () => 'Sage, thyme, rue and mint. A garden that heals is worth two that only look pretty.',
  animals:    (p) => `Have you met ${p.petName}, my ${ANIMALS[p.animal].single}? ${ANIMALS[p.animal].fact}`,
  bees:       () => 'The bees are calm today. When they get restless, something is coming. They always know.',
  games:      () => pick(['I have a swing! It goes SO high.', "I'm the fastest on this road. Ask anyone. Except Pip."]),
  stories:    () => pick(STORIES),
};
const ACTIVITY = {
  flowers:    (p) => `fusses over the ${FLOWERS[p.flower].label} all day`,
  trees:      (p) => `talks to the ${TREES[p.tree].label} tree when nobody is looking`,
  topiary:    () => 'trims the bushes into shapes. One is supposed to be a swan',
  vegetables: (p) => `is very serious about ${VEGETABLES[p.veg].label}`,
  herbs:      () => 'knows every herb in the valley by smell',
  animals:    (p) => `won't stop talking to the ${ANIMALS[p.animal].plural}`,
  bees:       () => 'says the bees sing in the mornings',
  games:      () => 'never sits still for more than a minute',
  stories:    () => 'tells the same three stories. Every. Single. Day',
};

export function roleLabel(p) {
  if (p.group === 'child') return 'Child';
  if (p.group === 'teen') return 'Youth';
  const label = PROFESSIONS[p.profession].label;
  return p.retired ? `Retired ${label}` : label;
}

export function residentDialogue(p, h) {
  const first = [pick(GREETINGS[p.temperament]).replace('{surname}', p.surname)];
  if (p.group === 'child') first.push(`When I grow up I'm going to be ${pick(DREAM_JOBS)}!`);
  else if (p.group === 'teen') {
    const parent = h.members.find(m => m.rel === 'adult' && !m.retired);
    first.push(parent
      ? `I'm learning to be a ${PROFESSIONS[parent.profession].label.toLowerCase()}, like my ${relationWord(p, parent)}. Mostly I sweep.`
      : 'Nobody lets me do anything interesting around here.');
  } else if (p.retired) first.push(`I was a ${PROFESSIONS[p.profession].label.toLowerCase()} for forty years. Now my hands only work the garden.`);
  else first.push(pick(PROFESSIONS[p.profession].lines));

  first.push(INTEREST_LINES[p.interests[0]](p));
  const other = h.members.find(m => m !== p);
  if (other && rand() < 0.8) first.push(`My ${relationWord(p, other)} ${other.first} ${ACTIVITY[other.interests[0]](other)}.`);
  if (p.temperament === 'gossip') first.push(pick(RUMORS));

  const second = [p.interests[1] ? INTEREST_LINES[p.interests[1]](p) : pick(FAREWELLS[p.temperament])];
  return [first, second];
}

export function lookFor(p, h) {
  const prof = p.profession && !p.retired ? PROFESSIONS[p.profession] : null;
  const old = p.group === 'elder';
  const look = {
    skin: h.skin,
    shirt: p.favColor,
    pants: pick([0x3a3a3a, 0x4a3a2a, 0x5a4a3a, 0x2d2d3a]),
    hair: old ? pick(GRAY_HAIR) : (rand() < 0.7 ? h.hair : pick(HAIR_COLORS)),
    dress: p.sex === 'f' && rand() < 0.85,
    apron: !!prof?.apron,
    scale: between(...AGE_GROUPS[p.group].scale),
  };
  if (p.sex === 'm' && ((p.group === 'adult' && rand() < 0.45) || (old && rand() < 0.6))) look.beard = look.hair;
  if (prof?.hat) { look.hat = prof.hat; look.hatColor = prof.hatColor; }
  else if (old && p.sex === 'f' && rand() < 0.5) { look.hat = 'hood'; look.hatColor = pick([0x6a5a7a, 0x7a6a5a, 0x5a6a7a]); }
  else if (p.group !== 'child' && rand() < 0.15) { look.hat = 'cap'; look.hatColor = pick([0x6b4a2b, 0x4a4a4a]); }
  return look;
}

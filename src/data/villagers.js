

// ============================================================
//  VILLAGERS — every road house gets a generated family.
//  Age and sex shape looks, jobs and interests; interests and jobs
//  shape the house: flower beds, fruit trees, animal pens, beehives,
//  workshops... and what each villager talks about.
//  Everything below is plain data: tweak names, weights and lines freely.
// ============================================================
export const FIRST_NAMES = {
  m: ['Alden', 'Bertram', 'Cedric', 'Dunstan', 'Edric', 'Falk', 'Godwin', 'Hal', 'Ivo', 'Jory', 'Leofric', 'Merek',
      'Noll', 'Osbert', 'Piers', 'Quentin', 'Rowan', 'Stellan', 'Tobin', 'Ulric', 'Wat', 'Aldo', 'Benno', 'Emmet',
      'Garrick', 'Hob', 'Lorne', 'Mattias', 'Odo', 'Reyn'],
  f: ['Ada', 'Brida', 'Cressa', 'Dora', 'Edda', 'Fenna', 'Gilla', 'Hester', 'Ida', 'Jessa', 'Kat', 'Linnet', 'Maud',
      'Nessa', 'Odile', 'Perrin', 'Rosa', 'Sabine', 'Tilda', 'Una', 'Wenna', 'Yara', 'Agnes', 'Bryony',
      'Clemence', 'Elsbeth', 'Greta', 'Iselda', 'Margery', 'Sibyl'],
};
export const SURNAMES = ['Thatcher', 'Ashdown', 'Brookfield', 'Fennick', 'Holloway', 'Marsh', 'Underhill', 'Wickham',
  'Copperbrook', 'Dunmore', 'Elderby', 'Greaves', 'Hawthorne', 'Larkin', 'Mossley', 'Pennywhistle', 'Redfern',
  'Stonebridge', 'Tallow', 'Whitlock', 'Ambrose', 'Burrows', 'Crane', 'Dimble', 'Fairweather', 'Oakes'];

export const AGE_GROUPS = {
  child: { scale: [0.62, 0.7],  speed: 2.6 },
  teen:  { scale: [0.85, 0.92], speed: 1.8 },
  adult: { scale: [0.96, 1.05], speed: 1.4 },
  elder: { scale: [0.88, 0.95], speed: 0.9 },
};
export const ageGroup = (age) => age < 13 ? 'child' : age < 18 ? 'teen' : age < 55 ? 'adult' : 'elder';

// Favorite colors (used for clothes, shutters, laundry). No blue: Millbrook superstition.
export const FAV_COLORS = [0xb33a3a, 0x4a7a3a, 0xd8b03a, 0x7a4a8a, 0xd8803a, 0x7a5a3a, 0xe8e2d0, 0xd87a9a];
export const SKIN_TONES = [0xf1c27d, 0xe0ac69, 0xc68642, 0xe8c39e, 0xd9a066, 0x8d5524];
export const HAIR_COLORS = [0x2a1a10, 0x5a3a1a, 0x8a5a2b, 0xd9b36a, 0x9a3a1a, 0x1a1a1a];
export const GRAY_HAIR = [0xdedede, 0xbdbdbd, 0xeeeeee];

// Jobs for adults. weight: how likely for each sex. prop: what appears beside the house.
export const PROFESSIONS = {
  farmer:     { label: 'Farmer',      weight: { m: 3, f: 3 }, prop: 'cart', hat: 'wide', hatColor: 0xd9c27a,
    lines: ["Up before the sun, to bed after it. That's farming.",
            'Rain last week, sun this week. If the weather holds, we eat well this winter.'] },
  carpenter:  { label: 'Carpenter',   weight: { m: 3, f: 1 }, prop: 'lumber', sign: true, apron: true,
    lines: ['I built half the doors on this road. The other half squeak. Not mine.',
            'Measure twice, cut once. Then measure again, just to be sure.'] },
  woodcutter: { label: 'Woodcutter',  weight: { m: 3, f: 1 }, prop: 'logs', hat: 'hood', hatColor: 0x4a5a2a,
    lines: ['The forest gives, I take a little. Never more than it can spare.',
            "Some trees past the east road... I don't cut those. They don't like it."] },
  weaver:     { label: 'Weaver',      weight: { m: 1, f: 3 }, prop: 'clothline', sign: true,
    lines: ['Every thread tells a story. Most of them are about sheep.',
            "I can weave any color you want. Except blue. Don't ask."] },
  potter:     { label: 'Potter',      weight: { m: 2, f: 2 }, prop: 'pots', sign: true, apron: true,
    lines: ['Clay remembers every touch. That is why my early pots are so ugly.',
            "The kiln's been running hot lately. Hotter than the fire should allow."] },
  hunter:     { label: 'Hunter',      weight: { m: 2, f: 1 }, prop: 'hides', hat: 'hood', hatColor: 0x3a4a2a,
    lines: ["Deer are scarce this season. Something's spooked them out of the deep woods.",
            "Lately I've been finding tracks I can't name."] },
  fisher:     { label: 'Fisher',      weight: { m: 2, f: 1 }, prop: 'nets', hat: 'cap', hatColor: 0x5a6a5a,
    lines: ["The river's been generous. Strange, for this time of year.",
            'Caught a fish with silver scales last week. It looked at me. I let it go.'] },
  beekeeper:  { label: 'Beekeeper',   weight: { m: 1, f: 2 }, prop: 'hives', interest: 'bees', hat: 'wide', hatColor: 0xe8e2d0,
    lines: ['Honey, wax, and a sting or two. Fair trade.',
            'My bees dance toward the north hill every morning. They never used to.'] },
  shepherd:   { label: 'Shepherd',    weight: { m: 2, f: 2 }, prop: null, interest: 'animals', animal: 'sheep', hat: 'wide', hatColor: 0x8a6a3a,
    lines: ['Sheep are simple. Feed them, count them, count them again.',
            'One of my ewes keeps wandering to the standing stones. Every night.'] },
  healer:     { label: 'Healer',      weight: { m: 1, f: 3 }, prop: 'herbrack', sign: true, interest: 'herbs', hat: 'hood', hatColor: 0x6a7a5a,
    lines: ['Rest, warm broth and willow bark. Fixes most things.',
            "Wren and I disagree on remedies. Hers work faster. That worries me."] },
  cobbler:    { label: 'Cobbler',     weight: { m: 2, f: 1 }, prop: 'boots', sign: true, apron: true,
    lines: ['Good boots are the difference between a journey and a disaster.',
            "You walk funny. Your left boot, I'd wager. Come by and I'll fix it."] },
  chandler:   { label: 'Candlemaker', weight: { m: 1, f: 2 }, prop: 'candles', sign: true, apron: true,
    lines: ['Candles for the chapel, the inn, and every window on this road.',
            'Some nights the candles burn green for no reason. I just make more.'] },
};

// Hobbies. Numbers = weight per age group; m / f = multiplier per sex (default 1).
export const INTERESTS = {
  flowers:    { child: 1, teen: 2,   adult: 2, elder: 3,   f: 1.4, m: 0.8 },
  trees:      { child: 0, teen: 1,   adult: 2, elder: 2,   m: 1.2 },
  topiary:    { child: 0, teen: 0,   adult: 1, elder: 1.5 },
  vegetables: { child: 0, teen: 1,   adult: 2, elder: 2 },
  herbs:      { child: 0, teen: 1,   adult: 1, elder: 2,   f: 1.3 },
  animals:    { child: 4, teen: 3,   adult: 2, elder: 1 },
  bees:       { child: 0, teen: 0.5, adult: 1, elder: 2 },
  games:      { child: 4, teen: 1,   adult: 0, elder: 0 },
  stories:    { child: 0, teen: 0,   adult: 0, elder: 3 },
};

// shape: how the flower is drawn (see plantFlower)
export const FLOWERS = {
  roses:      { label: 'roses',      shape: 'bush',   colors: [0xc0392b, 0xe86a8a, 0xf6f6f6],
    fact: 'Roses need patience. And a few thorns in your thumbs.' },
  sunflowers: { label: 'sunflowers', shape: 'tall',   colors: [0xf2c12e],
    fact: "They follow the sun all day. I like to think they're curious." },
  lavender:   { label: 'lavender',   shape: 'spike',  colors: [0x9a7ad8, 0x7a5ab8],
    fact: 'Keeps the moths away and smells like summer.' },
  tulips:     { label: 'tulips',     shape: 'cup',    colors: [0xe84a5f, 0xffd166, 0xff8c42, 0xf6f6f6, 0xb565d8],
    fact: 'I grow every color there is. Well. Every color but blue.' },
  daisies:    { label: 'daisies',    shape: 'disc',   colors: [0xf6f6f6],
    fact: 'Daisies are humble. They grow anywhere, like good people.' },
  lilies:     { label: 'lilies',     shape: 'bigcup', colors: [0xf6f6f6, 0xff9a52],
    fact: 'Lilies for remembrance. My mother grew them, and hers before her.' },
};

export const TREES = {
  // keys: canopy color through the year [month, color]: blossom in spring, gold in autumn, bare in winter
  apple:  { label: 'apple',  leaf: 0x4b8b40, fruit: 0xc0392b,
    keys: [[0, 0x7a6a5a], [0.4, 0xf4d6de], [1.3, 0xf4d6de], [2, 0x4b8b40], [6.4, 0x4b8b40], [7.4, 0xd89a3a], [8.4, 0xb8642a], [9.2, 0x7a6a5a]], fact: "Best cider on the road comes from that tree. Don't tell the inn." },
  pear:   { label: 'pear',   leaf: 0x56923f, fruit: 0xc8d84a,
    keys: [[0, 0x7a6a5a], [0.3, 0xf4f2ea], [1.2, 0xf4f2ea], [1.9, 0x56923f], [6.4, 0x56923f], [7.4, 0xe0b840], [8.4, 0xc8802a], [9.2, 0x7a6a5a]], fact: "Planted it the day I moved in. It's been dropping pears on my head ever since." },
  cherry: { label: 'cherry', leaf: 0xf2a7c3, fruit: null,     fact: "It blooms pink all year round. It's not supposed to do that." },
  plum:   { label: 'plum',   leaf: 0x3e7b3b, fruit: 0x6a3a8a,
    keys: [[0, 0x7a6a5a], [0.5, 0xf0e4f0], [1.4, 0xf0e4f0], [2.1, 0x3e7b3b], [6.6, 0x3e7b3b], [7.6, 0xc0582a], [8.6, 0x9a3a2a], [9.3, 0x7a6a5a]], fact: 'The plums are sweetest after the first frost. Patience is the secret.' },
};

export const VEGETABLES = {
  cabbages: { label: 'cabbages', fact: 'Cabbage soup, cabbage pie, cabbage stew. You get the idea.' },
  pumpkins: { label: 'pumpkins', fact: 'One grew so big last year it took three of us to move it.' },
  carrots:  { label: 'carrots',  fact: 'Pull one up and see. Some of them come out in very funny shapes.' },
  leeks:    { label: 'leeks',    fact: 'Leeks keep the evil spirits away. Or was that garlic? Either way.' },
};

export const ANIMALS = {
  chicken: { plural: 'chickens', single: 'hen',    colors: [0xf2f2f2, 0x8a5a2b, 0xd8b07a], speed: 0.7, hop: true, count: [4, 6],
    fact: 'She lays the best eggs on the road and she knows it.' },
  goose:   { plural: 'geese',    single: 'goose',  colors: [0xf2f2f2, 0x9a9a9a], speed: 0.6, count: [2, 3],
    fact: 'Geese make better guards than dogs. Ask anyone who has tried to steal from us.' },
  rabbit:  { plural: 'rabbits',  single: 'rabbit', colors: [0x9a8a7a, 0xe8e2d8, 0x5a4a3a], speed: 1.1, hop: true, count: [3, 5],
    fact: "Rabbits multiply. That's not a joke, it's a warning." },
  pig:     { plural: 'pigs',     single: 'pig',    colors: [0xe8a8a0, 0xc88878], speed: 0.5, count: [2, 3],
    fact: 'Smartest animal in the village. Smarter than some people, too.' },
  sheep:   { plural: 'sheep',    single: 'sheep',  colors: [0xeeeae0, 0xd8d0c0], speed: 0.5, count: [3, 4],
    fact: 'Wool for the weaver, and the best listener I know.' },
  goat:    { plural: 'goats',    single: 'goat',   colors: [0x9a7a5a, 0xd8d0c0, 0x5a4a3a], speed: 0.8, count: [2, 3],
    fact: 'Eats everything. Fences, hats, once a whole letter from my cousin.' },
};
export const PET_NAMES = ['Bessie', 'Old Grumble', 'Duchess', 'Turnip', 'Pudding', 'Biscuit', 'Sir Feathers', 'Mabel',
  'Clover', 'Pickles', 'Nutmeg', 'Lord Wobble', 'Butter', 'Thistle'];

export const TEMPERAMENTS = {
  child: ['playful', 'curious', 'shy'],
  teen:  ['cheerful', 'shy', 'dreamy', 'grumpy'],
  adult: ['cheerful', 'grumpy', 'shy', 'gossip', 'proud', 'dreamy'],
  elder: ['wise', 'grumpy', 'nostalgic', 'cheerful', 'gossip'],
};
export const GREETINGS = {
  cheerful:  ['Good day to you, stranger!', "Well hello there! Lovely weather, isn't it?"],
  grumpy:    ['Hmph. What do you want?', "If you're selling something, I'm not buying."],
  shy:       ["Oh! H-hello. I didn't see you there.", '...Hello.'],
  gossip:    ["Psst! You're new here. Have you heard the news?", 'Oh, a new face! Wait until I tell everyone.'],
  proud:     ["This is the {surname} house, traveler. Finest on this road.", 'Admiring the house? Everyone does.'],
  dreamy:    ['Do you ever look at the clouds and think they are looking back?', 'Oh. Hello. I was miles away.'],
  playful:   ["Hi! Bet you can't catch me!", 'Are you a knight? You look like a knight. Sort of.'],
  curious:   ['Where are you from? Is it far? Are there dragons?', 'What is in your bag? Can I see?'],
  wise:      ['Ah. Another traveler on the old road. Rest, if your legs are tired.', 'The road brings all sorts. Welcome.'],
  nostalgic: ['In my day, this road was nothing but mud and geese.', 'You remind me of someone. Long ago.'],
};
export const FAREWELLS = {
  cheerful: ['Come by anytime!'], grumpy: ['Still here? Hmph.'], shy: ['...Bye.'],
  gossip: ['Tell me if you hear anything juicy!'], proud: ['Do admire the house on your way out.'],
  dreamy: ['The clouds are moving east today. Interesting.'], playful: ["Tag! You're it! ...Again!"],
  curious: ['Did you see a dragon yet? Tell me if you do!'], wise: ['Walk carefully, young one.'],
  nostalgic: ['Things were simpler once. Or maybe I was.'],
};
export const RUMORS = [
  'They say Wren talks to her plants. And that they answer.',
  "Old Tom's orchard bloomed twice. Twice! Mark my words, something's stirring.",
  'Someone saw lights in the woods past the east road. Green ones.',
  "Osric won't sell blue cloth. Ask him why. He won't tell you either.",
];
export const STORIES = [
  'Before the chapel was built, people left bread on the standing stones. Nobody remembers why. I think the stones do.',
  'My grandmother said Millbrook was founded by a woman who walked out of the river. Dry as a bone.',
  'There used to be a tower on the north hill. One night it was gone. Not fallen. Gone.',
];
export const DREAM_JOBS = ['a knight', 'a wizard', 'a dragon tamer', 'the best baker in the world', 'a bard, like Finn'];

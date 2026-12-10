

// ============================================================
//  ROADS OUT — the four neighboring towns, the carts that come and go
//  between them and Millbrook, and the horses the traveler can buy.
//  road: 0 north, 1 south, 2 east, 3 west. hours: travel time on foot.
// ============================================================
export const TOWNS = {
  thornwick: {
    name: 'Thornwick', road: 1, kind: 'Walled market town on the river, south', hours: 7, fare: 6, inn: 4, work: [6, 10],
    about: ['Barges, bells and a market three times the size of Millbrook\'s. Half the town wears blue, and laughs at Millbrook for not doing it.',
            'The bishop of the Light keeps his seat here, in a cathedral that took ninety years to build and is still not finished.'],
    goods: [['a blue ribbon', 3], ['a jar of river salt', 4], ['a printed almanac', 30], ['a pair of spectacles', 60]],
    news: ['The bishop has sent two monks north to look for the tower that vanished from Highcairn hill. They have not written back.',
           'A barge came downriver with no crew, only a cargo of cherries. In winter.',
           'Grain prices are up. Thornwick merchants say Millbrook farmers are getting rich. Millbrook farmers say otherwise.',
           'They hanged no one this month. The magistrate is said to be in a very bad mood about it.'],
  },
  highcairn: {
    name: 'Highcairn', road: 0, kind: 'Hill town of shepherds and stonecutters, north', hours: 9, fare: 8, inn: 3, work: [5, 8],
    about: ['Grey stone houses climb a bare hill. The wind never stops, and the sheep never seem to mind.',
            'On the hilltop there is a ring of short grass where a tower stood until forty years ago. Nobody saw it fall. One morning it was simply gone.'],
    goods: [['a wheel of hill cheese', 6], ['a wool scarf', 12], ['a chip of stone from the tower ring', 2]],
    news: ['Snow never settles inside the ring where the tower stood. The shepherds keep their flocks away from it.',
           'A stonecutter found a carved step in the quarry, deep in solid rock. It leads down.',
           'The wool was thick this year. Old folk say that means a long winter, or nothing at all.'],
  },
  ironhollow: {
    name: 'Ironhollow', road: 2, kind: 'Mining town under the Iron Hills, east', hours: 8, fare: 9, inn: 4, work: [8, 14],
    about: ['Smoke, slag heaps and the clatter of ore carts. Everyone here has black under their nails and coin in their boots.',
            'The mine owner, a woman called Mother Gaunt, owns most of the town and all of its debts.'],
    goods: [['a miner\'s lamp', 18], ['a lump of green-veined ore', 12], ['a sack of coal', 5]],
    news: ['The seventh shaft is closed. The miners say something down there sings back when they sing.',
           'Green ore turned up in the deep seams. It is warm to the touch and the smiths will not work it.',
           'Mother Gaunt is buying every horse she can find. Nobody knows what for.'],
  },
  fernwatch: {
    name: 'Fernwatch', road: 3, kind: 'Woodland hamlet at the edge of the Greenwood, west', hours: 5, fare: 5, inn: 2, work: [4, 7],
    about: ['A ring of timber houses on stilts, half swallowed by ferns. The Greenwood starts where the last fence ends.',
            'Charcoal burners and woodcutters live here, and they all keep a lantern lit in the window that faces the forest.'],
    goods: [['a bundle of charcoal', 3], ['a carved wooden fox', 8], ['a jar of forest honey', 5]],
    news: ['The burners will not work past the third ridge any more. The green lights came closer last month.',
           'A child walked into the Greenwood and walked out a week later, taller, and not hungry at all.',
           'There is an old cherry tree in the deep wood that blooms all year. Like the one in Millbrook, they say.'],
  },
};
export const TOWN_BY_ROAD = Object.fromEntries(Object.entries(TOWNS).map(([k, t]) => [t.road, k]));

// What carters haul. kind: deliver (a villager buys from the town) or collect (the town buys from a villager).
// who: a named villager or a job; stop: where the cart parks; cargo: what sits on the cart; seasons: when it happens.
export const HAUL = [
  { town: 'ironhollow', kind: 'deliver', what: 'iron bars and coal',     who: 'Gerrit',     stop: 'forge',  cargo: 'ore',     price: [30, 50] },
  { town: 'ironhollow', kind: 'deliver', what: 'a barrel of salt',       who: 'Nell',       stop: 'market', cargo: 'barrels', price: [8, 14] },
  { town: 'thornwick',  kind: 'deliver', what: 'sacks of flour',         who: 'Marta',      stop: 'market', cargo: 'sacks',   price: [12, 22] },
  { town: 'thornwick',  kind: 'deliver', what: 'casks of ale',           who: 'Hilda',      stop: 'tavern', cargo: 'barrels', price: [20, 34] },
  { town: 'thornwick',  kind: 'deliver', what: 'bolts of dyed cloth',    who: 'Osric',      stop: 'market', cargo: 'crates',  price: [30, 60] },
  { town: 'highcairn',  kind: 'deliver', what: 'bales of wool',          who: 'Osric',      stop: 'market', cargo: 'sacks',   price: [24, 44] },
  { town: 'highcairn',  kind: 'deliver', what: 'wheels of hill cheese',  who: 'Hilda',      stop: 'tavern', cargo: 'crates',  price: [10, 20] },
  { town: 'highcairn',  kind: 'deliver', what: 'casks of black stout',   who: 'Hilda',      stop: 'tavern', cargo: 'barrels', price: [14, 24] },
  { town: 'thornwick',  kind: 'deliver', what: 'casks of red wine',      who: 'Hilda',      stop: 'tavern', cargo: 'barrels', price: [18, 30] },
  { town: 'fernwatch',  kind: 'deliver', what: 'crocks of mead',         who: 'Hilda',      stop: 'tavern', cargo: 'barrels', price: [12, 22] },
  { town: 'ironhollow', kind: 'deliver', what: 'jugs of firewater',      who: 'Hilda',      stop: 'tavern', cargo: 'crates',  price: [14, 24] },
  { town: 'fernwatch',  kind: 'deliver', what: 'seasoned timber',        who: 'carpenter',  stop: 'home',   cargo: 'logs',    price: [24, 44] },
  { town: 'fernwatch',  kind: 'deliver', what: 'charcoal',               who: 'Gerrit',     stop: 'forge',  cargo: 'sacks',   price: [14, 26] },
  { town: 'fernwatch',  kind: 'deliver', what: 'oats and hay',           who: 'Tamsin',     stop: 'stable', cargo: 'hay',     price: [10, 20] },
  { town: 'thornwick',  kind: 'collect', what: 'the harvest',            who: 'farmer',     stop: 'home',   cargo: 'sacks',   price: [30, 70], seasons: ['summer', 'autumn'] },
  { town: 'highcairn',  kind: 'collect', what: 'grain',                  who: 'farmer',     stop: 'home',   cargo: 'sacks',   price: [24, 50], seasons: ['autumn'] },
  { town: 'thornwick',  kind: 'collect', what: 'honey',                  who: 'beekeeper',  stop: 'home',   cargo: 'barrels', price: [12, 24], seasons: ['summer', 'autumn'] },
  { town: 'thornwick',  kind: 'collect', what: 'fleeces',                who: 'shepherd',   stop: 'home',   cargo: 'sacks',   price: [24, 46], seasons: ['spring', 'summer'] },
  { town: 'ironhollow', kind: 'collect', what: 'firewood',               who: 'woodcutter', stop: 'home',   cargo: 'logs',    price: [12, 24], seasons: ['autumn', 'winter'] },
  { town: 'ironhollow', kind: 'collect', what: 'pots and jars',          who: 'potter',     stop: 'home',   cargo: 'crates',  price: [10, 22] },
  { town: 'thornwick',  kind: 'collect', what: 'linen',                  who: 'weaver',     stop: 'home',   cargo: 'crates',  price: [16, 30] },
  { town: 'ironhollow', kind: 'collect', what: 'candles',                who: 'chandler',   stop: 'home',   cargo: 'crates',  price: [8, 16],  seasons: ['autumn', 'winter'] },
  { town: 'highcairn',  kind: 'collect', what: 'hinges, nails and tools', who: 'Gerrit',    stop: 'forge',  cargo: 'ore',     price: [24, 44] },
  { town: 'fernwatch',  kind: 'collect', what: 'bread and pies',         who: 'Marta',      stop: 'market', cargo: 'crates',  price: [6, 12] },
  { town: 'thornwick',  kind: 'collect', what: 'apples and pears',       who: 'Old Tom',    stop: 'market', cargo: 'crates',  price: [10, 24], seasons: ['summer', 'autumn'] },
  { town: 'fernwatch',  kind: 'collect', what: 'remedies and salves',    who: 'healer',     stop: 'home',   cargo: 'crates',  price: [10, 20] },
];

// Horses the traveler can buy from Tamsin. walk/run: speed; travel: share of the walking time on the road
export const HORSES = {
  cob:     { label: 'an old cob',       price: 96,  walk: 6,   run: 10.5, travel: 0.7,  colors: [0x8a6a4a, 0x9a8a7a] },
  pony:    { label: 'a hill pony',      price: 180, walk: 6.5, run: 12.5, travel: 0.55, colors: [0x9a5a2a, 0xb08a5a] },
  courser: { label: 'a riding courser', price: 480, walk: 7.5, run: 16,   travel: 0.4,  colors: [0x2a2420, 0x7a4a2a] },
};
export const HORSE_NAMES = ['Clover', 'Bramble', 'Duke', 'Pepper', 'Moss', 'Barley', 'Sorrel', 'Ash', 'Thistle', 'Biscuit', 'Juniper', 'Rook'];
export const HORSE_COLORS = [0x7a4a2a, 0x9a5a2a, 0x2a2420, 0x9a9a94, 0xd8d4c8, 0xb08a5a, 0x5a3a22];

// Riders on the roads. stops: where they may stop (null = straight through)
export const RIDERS = {
  knight:   { role: 'Knight', title: 'Sir', look: { hat: 'helmet', shirt: 0x3b5a8a, pants: 0x5a5a5a }, speed: 5.5, stops: ['tavern', 'stable', null],
              lines: ["Stand aside, traveler. ...I jest. Mostly.", 'The roads are safe while the knights of Thornwick ride them. Or so the bishop says.',
                      "Blue? Of course it is blue. Ah, you're in Millbrook. They look at my tabard like it bites."] },
  courier:  { role: 'Courier', look: { hat: 'cap', hatColor: 0x8a3b2e, shirt: 0x8a3b2e }, speed: 7.5, stops: [null, null, 'tavern'],
              lines: ['Letters for the Counting House, the chapel and a very worried mother on the North Road. No time!',
                      'If the roads are dry I make Ironhollow by nightfall. They are never dry.'] },
  merchant: { role: 'Traveling Merchant', look: { hat: 'wide', hatColor: 0x6a3a5a, shirt: 0x6a3a5a }, speed: 4.2, stops: ['tavern', 'tavern', null],
              lines: ['Pepper from the south, needles from the north. Nobody in Millbrook buys pepper. I keep coming anyway.',
                      'Every town has a secret. Millbrook has more than most, and talks about them less.'] },
  pilgrim:  { role: 'Pilgrim', look: { hat: 'hood', hatColor: 0x8a7a5a, shirt: 0x8a7a5a, dress: true }, speed: 3.6, stops: ['chapel', 'chapel', null],
              lines: ['I ride to every chapel of the Light between the hills and the sea. Yours has a good roof, at least.',
                      'In Highcairn they say the Light took the tower. In Thornwick they say it was something else.'] },
};

export const MONEY_LINES = {
  debt:   ['The Counting House wants its money back. I want a lot of things.', 'Between you and me, I owe more than I own. Don\'t tell my neighbors.'],
  rich:   ['Business is good. Very good, in fact.', 'Some of us planned ahead, traveler. Coin likes people who plan.'],
  broke:  ['Not a copper to my name until the end of the week.', 'If you see a copper on the road, it is mine. Probably.'],
  banked: ['Just came from the Counting House. Corwin counts every copper twice.', 'Coin is safer in the vault than in my boot.'],
  rent:   ['Rent is due on the first. Again. It is always the first.'],
  queue:  ['Waiting my turn at the Counting House.'],
};

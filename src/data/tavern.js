// ============================================================
//  THE SLEEPY BOAR — hours, menu, the stew of the day, Finn's songs,
//  gossip, and the strangers who stop in for a drink
// ============================================================

// When the door is open (hours of the day). Past midnight counts as 24+.
// On Lightsday Hilda opens after the service. Last orders half an hour before closing.
export const HOURS = { open: 10, restDayOpen: 12, lastOrders: 24.5, close: 25 };

// What Hilda serves. price in copper. Effects on the traveler, in game hours:
//   fed (walk and run a little faster), warm (the cold doesn't slow you down),
//   tipsy (+1 per drink, wears off: past 2 you wobble), sober (takes tipsy away).
// stock: what it uses up from the cellar (see CELLAR). seasons / below: when it's on the menu.
// kind: 'drink' or 'food' (two lists when you ask Hilda).
export const MENU = [
  { id: 'ale', kind: 'drink', label: 'a mug of ale', price: 1, stock: 'ale', tipsy: 1,
    lines: ['Brown, foamy and only a little cloudy. You feel braver already.', 'Thornwick hops, Millbrook water. Hilda swears by the water.'] },
  { id: 'stout', kind: 'drink', label: 'a pint of Highcairn black stout', price: 2, stock: 'stout', tipsy: 1, fed: 1,
    lines: ['Black as a moonless night and thick enough to stand a spoon in. The shepherds call it supper.', 'Bitter, then sweet, then bitter again. Like Highcairn folk.'] },
  { id: 'mead', kind: 'drink', label: 'a horn of mead', price: 2, stock: 'mead', tipsy: 1.5, warm: 1,
    lines: ['Golden and slow, like summer poured into a horn. The Fernwatch hives make the best of it.', 'Sweet enough to fool you. The second horn is the one that bites.'] },
  { id: 'wine', kind: 'drink', label: 'a cup of Thornwick red', price: 3, stock: 'wine', tipsy: 1,
    lines: ['Dark, soft and a little sour at the end. Thornwick folk drink it with everything, even breakfast.', 'Hilda pours it from a jug she keeps under the bar for "people with manners".'] },
  { id: 'firewater', kind: 'drink', label: 'a nip of Ironhollow firewater', price: 4, stock: 'firewater', tipsy: 2, warm: 4,
    lines: ['The miners distil it from barley and spite. Your eyes water, your ears ring, your toes are warm for hours.', 'One swallow and you can see the colour of your own breath.'] },
  { id: 'cider', kind: 'drink', label: 'a cup of cider', price: 1, stock: 'cider', tipsy: 1, seasons: ['autumn', 'winter'],
    lines: ["Old Tom's apples, pressed in the yard out back. Sharp enough to make your eyes water.", 'Cloudy, sour, wonderful.'] },
  { id: 'mulled', kind: 'drink', label: 'a cup of mulled wine', price: 3, tipsy: 1, warm: 6, below: 6,
    lines: ['Hot wine, cloves and a curl of orange peel all the way from Thornwick. Your fingers come back to life.', 'It warms you from the ears down.'] },
  { id: 'stew', kind: 'food', label: "a bowl of the day's stew", price: 3, fed: 8, warm: 2,
    lines: ['A deep bowl and a heel of bread to wipe it clean. You could walk to Highcairn on this.', 'Hot, thick and salty. Exactly right.'] },
  { id: 'cheese', kind: 'food', label: 'bread and hill cheese', price: 2, stock: 'cheese', fed: 5,
    lines: ['Highcairn cheese: it smells like a wet sheep and tastes like a feast.', 'Crusty bread, crumbly cheese, a pickled onion on the side.'] },
  { id: 'cake', kind: 'food', label: 'a slice of honey cake', price: 2, fed: 2, seasons: ['spring', 'summer', 'autumn'],
    lines: ["Sticky with the beekeeper's honey. Hilda's one weakness, she says.", 'Sweet enough to make you forgive the weather.'] },
  { id: 'tea', kind: 'drink', label: "a pot of Wren's herb tea", price: 1, warm: 1, sober: 0.5,
    lines: ['Mint, nettle and something Wren refuses to name. Your head feels clearer.', 'It smells like a garden after rain.'] },
  { id: 'milk', kind: 'drink', label: 'a cup of warm milk', price: 1, warm: 1, sober: 1.5,
    lines: ["Hilda gives you a look. Then she gives you the milk. Your head clears a little.", 'Warm milk with a pinch of nutmeg. Your mother would approve.'] },
];

// The cellar at the start of the game. Ale and cheese come in on the carts
// (the Thornwick ale casks and the Highcairn cheese, see HAUL); Hilda brews a
// little of her own and presses cider in autumn.
export const CELLAR = { ale: 70, cheese: 14, cider: 20, stout: 24, mead: 18, wine: 16, firewater: 10 };
export const RESTOCK = {
  'casks of ale': ['ale', 70], 'wheels of hill cheese': ['cheese', 16], 'casks of black stout': ['stout', 30],
  'crocks of mead': ['mead', 24], 'casks of red wine': ['wine', 24], 'jugs of firewater': ['firewater', 14],
};
export const HOUSE_BREW = { ale: 18, cider: 8 }; // per day (cider only in autumn and winter). The village drinks ~30 mugs a day.

// The stew of the day: a different pot each day, from what the season gives
export const STEWS = {
  spring: ['nettle and barley', 'spring lamb and mint', 'wild garlic and bean', 'river trout chowder'],
  summer: ['pea and ham', 'river trout chowder', 'chicken and summer greens', 'bean and onion'],
  autumn: ['rabbit and turnip', 'mushroom and leek', 'mutton and barley', 'pumpkin and sage'],
  winter: ['mutton and barley', 'pork and dried apple', 'onion and black bread', 'smoked sausage and cabbage'],
};

// Finn's songs. key: how the tune is played (see game/tavern.js): a root note
// (MIDI), a scale, and a tempo. The words are what he tells you about them.
export const SONGS = [
  { title: 'The Well at Midsummer', root: 62, scale: 'minor', bpm: 92,
    about: "About the year the well glowed so bright you could read by it. Granny Agna says that verse is true. I added the rhymes." },
  { title: "The Carter's Wife", root: 67, scale: 'major', bpm: 128,
    about: 'A carter who loved his horse more than his wife. Thornwick folk sing it louder than we do. I wonder why.' },
  { title: 'Green Lights on the Ridge', root: 60, scale: 'dorian', bpm: 84,
    about: 'The charcoal burners taught me this one. They stop singing it after dark.' },
  { title: 'Never Wear Blue to a Wedding', root: 65, scale: 'major', bpm: 140,
    about: "A silly song. Everyone laughs, and then nobody wears blue. Funny how that works." },
  { title: 'The Tower That Walked Away', root: 57, scale: 'minor', bpm: 76,
    about: "Highcairn had a tower. Then it didn't. The song has nine verses and none of them explain it." },
  { title: 'Hilda Pours a Short One', root: 69, scale: 'major', bpm: 116,
    about: "Don't let her hear me play this one. ...She always hears me play this one." },
];

// Rumors about the mysteries, told late at night by those who have had a few
export const MYSTERY_RUMORS = [
  "The cherry tree by the chapel hasn't dropped a petal in sixty years. Brother Aldric won't talk about it.",
  'Old Tom swears his orchard flowered twice the year his wife was ill. She got better. He never says more than that.',
  'Charcoal burners see green lights moving between the trees. Never on the same night twice.',
  'My grandmother said you never wear blue in Millbrook because blue is what they wear. She never said who they were.',
  "The well glows on midsummer nights. Not every year. Agna keeps a list of the years. She won't show it to anyone.",
  "There was a tower on Highcairn hill. One morning, gone. Not fallen. Gone. Not a stone left in the grass.",
];

// Hilda, when things go wrong at the bar
export const BAR_LINES = {
  out: { ale: "The ale's run dry. Not a drop until the Thornwick cart comes. Don't look at me like that.",
         stout: 'No stout till the Highcairn cart. The shepherds drank the last of it like water.',
         mead: "Out of mead. Fernwatch sends it when the bees feel generous.",
         wine: 'The Thornwick red is gone. I have vinegar, if you want something that tastes the same.',
         firewater: "No firewater left, and thank the Light for that. The Ironhollow cart brings more.",
         cheese: "No cheese till the Highcairn cart comes. The mice had the last of it, and I let them.",
         cider: 'No cider left. Old Tom will bring more apples when Old Tom feels like it.' },
  cutOff: ["That's enough for tonight, love. Have some milk.", "No more. You're leaning on my bar like it owes you money."],
  broke: ['Coin first, dear. Then ale.', "You're a few coppers short. I don't do tabs. Not since Bert."],
  round: ["A round for the house! You've just made a lot of friends, traveler.", 'Everybody drinks! On the stranger!'],
};
// What a patron says when you buy them a drink, before the gossip
export const THANKS = ["Oh, that's kind of you. Sit, sit. Have you heard...", 'To your health! Now, between you and me...', "Well, I won't say no. Listen..."];
export const DICE_LINES = {
  win: ["Bah! Beginner's luck.", 'Again? Fine. Fine!', 'You blew on those, I saw it.'],
  lose: ['Ha! The bones love me tonight.', "Better luck next time. Or don't come back. Either's fine.", 'Thank you kindly. That pays for my ale.'],
  tie: ['A tie. The bones are undecided.', 'Even. Again?'],
  refuse: ["Dice? With you? I've seen how strangers play.", 'Not tonight, my purse is too light to lose.'],
};

// Closing time, as Hilda says it
export const CLOSING_LINES = {
  lastOrders: ['Last orders! Last orders, my lovelies!', 'Last orders! If you want one more, it is now or tomorrow.'],
  closing: ["Time! Off home with you. I've beds to make and mugs to wash.", "That's it, we're closed. Mind the step on your way out."],
  shut: 'The door is barred. A painted board says: "OPEN FROM TEN IN THE MORNING TILL ONE AT NIGHT. ON LIGHTSDAY FROM NOON. NO DOGS. NO BLUE."',
};

// ============================================================
//  STRANGERS — travelers who stop in for a drink and a seat by the fire.
//  They come more often in the evening, on market days, when it rains,
//  on festival days and when a rider stops at the inn. Each kind has a
//  look (clothes from these colors), a purse and things to say.
//  from: the towns they might come from (see towns.js).
// ============================================================
export const GUEST_KINDS = [
  { role: 'Drover', from: ['highcairn', 'fernwatch'], shirt: [0x6a5a3a, 0x5a4a32], hat: 'wide', purse: [6, 16], drinks: ['ale', 'stout'],
    lines: [['Forty sheep, two dogs and one idiot nephew, all the way from the hills. Only the dogs did any work.'], ['The road from Highcairn is all mud this time of year. My boots are half the road now.']] },
  { role: 'Pilgrim', from: ['thornwick', 'highcairn'], shirt: [0x8a8070, 0x6a6458], hat: 'hood', purse: [2, 6], drinks: ['tea', 'ale'],
    lines: [['I walk to the old shrine past Fernwatch every year. My knees walk there slower every year.'], ['They say your well glows on midsummer nights. I came to see it. Hilda says I am a month early. Or eleven late.']] },
  { role: 'Tinker', from: ['ironhollow', 'thornwick'], shirt: [0x7a3a2a, 0x5a4a3a], hat: 'cap', purse: [5, 14], drinks: ['ale', 'firewater'],
    lines: [['Pots mended, knives sharpened, gossip carried, two coppers each. The gossip I do for free.'], ['Ironhollow has a new seam of iron. Nobody in Ironhollow is happy about it. Figure that out.']] },
  { role: 'Peddler', from: ['thornwick', 'fernwatch'], shirt: [0x7a5a8a, 0x4a6a4a], hat: 'wide', purse: [8, 24], drinks: ['wine', 'mead'],
    lines: [['Ribbons, needles, a little pepper from the coast. Not blue ribbons. I learned that the first time.'], ['Thornwick prices are robbery. I should know, I sell there too.']] },
  { role: 'Sellsword', from: ['ironhollow', 'highcairn'], shirt: [0x4a4a4a, 0x5a3a2a], hat: 'helmet', purse: [10, 30], drinks: ['firewater', 'stout'],
    lines: [['Guarding wool carts. Nobody robs wool carts. Easiest work there is, and the worst paid.'], ['I was at Highcairn when the tower went. One morning, gone. I stopped drinking for a month after.']] },
  { role: 'Charcoal burner', from: ['fernwatch'], shirt: [0x3a3a32, 0x4a4238], hat: 'cap', purse: [3, 9], drinks: ['ale', 'mead'],
    lines: [['We sleep by the kilns in the forest. You see things there. Lights, sometimes. Green ones.'], ['Wood smoke in your hair for a month. Even the ale tastes of it.']] },
  { role: 'Carter', from: ['thornwick', 'ironhollow', 'highcairn', 'fernwatch'], shirt: [0x6a4a2a, 0x8a6a3a], hat: 'cap', purse: [6, 18], drinks: ['ale', 'stout', 'wine'],
    lines: [['One mug, then back on the road. My horse knows the way home better than I do.'], ['Millbrook ale is better than Thornwick ale. Do not tell anybody in Thornwick I said that.']] },
  { role: 'Minstrel', from: ['thornwick', 'fernwatch'], shirt: [0x8a3a5a, 0x3a6a5a], hat: 'wide', purse: [2, 8], drinks: ['mead', 'wine'],
    lines: [['Your Finn plays well. Too well. I will be moving on in the morning.'], ['Do you know the song about the tower that walked away? Nine verses. I know a tenth.']] },
];
export const GUEST_NAMES = {
  m: ['Aldwin', 'Berold', 'Cuthbert', 'Dagny', 'Eustace', 'Garth', 'Hamon', 'Jasper', 'Kester', 'Lambert', 'Mungo', 'Orrin', 'Radulf', 'Sim', 'Tybalt', 'Wystan'],
  f: ['Aveline', 'Beatrix', 'Cecily', 'Dulcie', 'Emeline', 'Gisela', 'Hawise', 'Joan', 'Mabyn', 'Petronel', 'Rohesia', 'Thea'],
};
// What a stranger says when they leave, or when you ask what brings them
export const GUEST_LINES = {
  thanks: ['Kind of you, stranger. One traveler to another.', 'Ha! The roads are long, and you are a good sort.'],
  leaving: ['Well, the road will not walk itself.', 'One more? No. No. ...No.'],
};

// Bess, Hilda's niece: she carries mugs to the tables while the inn is open
export const SERVER = {
  name: 'Bess', role: 'Serving girl', schedule: 'server',
  look: { shirt: 0x8a6a3a, pants: 0x5a3a2a, hair: 0x9a3a1a, skin: 0xf1c27d, apron: true, dress: true, scale: 0.95 },
  dialogue: [
    ['Sit anywhere you like, love. Not that one, that is Old Tom\'s. Or that one. Anywhere else!', 'Want something? I can bring it over.'],
    ['Auntie Hilda says I am the fastest pair of hands in Millbrook. I think she means the cheapest.'],
    ['Six trips to the cellar tonight. Six! My legs will fall off before the Ironhollow cart comes.'],
  ],
};

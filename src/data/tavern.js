// ============================================================
//  THE SLEEPY BOAR — menu, the stew of the day, Finn's songs, gossip
// ============================================================

// What Hilda serves. price in copper. Effects on the traveler, in game hours:
//   fed (walk and run a little faster), warm (the cold doesn't slow you down),
//   tipsy (+1 per drink, wears off: past 2 you wobble), sober (takes tipsy away).
// stock: what it uses up from the cellar (see CELLAR). seasons / below: when it's on the menu.
export const MENU = [
  { id: 'ale', label: 'a mug of ale', price: 1, stock: 'ale', tipsy: 1,
    lines: ['Brown, foamy and only a little cloudy. You feel braver already.', 'Thornwick hops, Millbrook water. Hilda swears by the water.'] },
  { id: 'cider', label: 'a cup of cider', price: 1, stock: 'cider', tipsy: 1, seasons: ['autumn', 'winter'],
    lines: ["Old Tom's apples, pressed in the yard out back. Sharp enough to make your eyes water.", 'Cloudy, sour, wonderful.'] },
  { id: 'mulled', label: 'a cup of mulled wine', price: 3, tipsy: 1, warm: 6, below: 6,
    lines: ['Hot wine, cloves and a curl of orange peel all the way from Thornwick. Your fingers come back to life.', 'It warms you from the ears down.'] },
  { id: 'stew', label: "a bowl of the day's stew", price: 3, fed: 8, warm: 2,
    lines: ['A deep bowl and a heel of bread to wipe it clean. You could walk to Highcairn on this.', 'Hot, thick and salty. Exactly right.'] },
  { id: 'cheese', label: 'bread and hill cheese', price: 2, stock: 'cheese', fed: 5,
    lines: ['Highcairn cheese: it smells like a wet sheep and tastes like a feast.', 'Crusty bread, crumbly cheese, a pickled onion on the side.'] },
  { id: 'cake', label: 'a slice of honey cake', price: 2, fed: 2, seasons: ['spring', 'summer', 'autumn'],
    lines: ["Sticky with the beekeeper's honey. Hilda's one weakness, she says.", 'Sweet enough to make you forgive the weather.'] },
  { id: 'milk', label: 'a cup of warm milk', price: 1, warm: 1, sober: 1.5,
    lines: ["Hilda gives you a look. Then she gives you the milk. Your head clears a little.", 'Warm milk with a pinch of nutmeg. Your mother would approve.'] },
];

// The cellar at the start of the game. Ale and cheese come in on the carts
// (the Thornwick ale casks and the Highcairn cheese, see HAUL); Hilda brews a
// little of her own and presses cider in autumn.
export const CELLAR = { ale: 70, cheese: 14, cider: 20 };
export const RESTOCK = { 'casks of ale': ['ale', 70], 'wheels of hill cheese': ['cheese', 16] };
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

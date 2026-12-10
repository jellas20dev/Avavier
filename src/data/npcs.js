

// ============================================================
//  NPCs — WORLDBUILDING LIVES HERE
//  Each NPC has a look, a behavior and dialogue.
//  dialogue: list of conversations. 1st talk uses the 1st one,
//  2nd talk the 2nd one... the last one repeats forever.
//
//  behavior:
//   'stand'  -> stays at a named spot (see SPOTS in the world section)
//   'wander' -> walks around `home` within `radius`
//   'patrol' -> walks a loop of waypoints
//
//  schedule (daily routine, see desiredPlace): 'guard' | 'merchant' | 'worker' (hours: [start, end])
//   | 'innkeeper' | 'priest' | 'watcher' | 'bard' | 'child' | 'teen' | 'elder' | 'wanderer'
//  access (wanderers): how to walk from their area to a road: { path: [[x, z]...], road, t }
//
//  look options: skin, shirt, pants, hair, beard, hat ('cap' | 'wide' | 'hood' |
//  'helmet' | 'chef'), hatColor, dress (true/false), apron (true/false), scale
// ============================================================
export const NPCS = [
  {
    name: 'Bram', role: 'Gate Guard', behavior: 'stand', spot: 'gate',
    schedule: 'guard',
    look: { skin: 0xe0ac69, shirt: 0x7a2e2e, pants: 0x3a3a3a, hat: 'helmet', beard: 0x6b4a2b },
    dialogue: [
      ['Halt! ...Ah, just a traveler. Welcome to Millbrook.',
       'Mind the roads after dark. The wolves have been bolder this winter.',
       'The market is straight ahead, in the square.',
       'The coach to the other towns waits in the square, mornings and afternoons. Tamsin sells horses at the stables, just outside.'],
      ['Keep out of trouble, traveler.'],
    ],
  },
  {
    name: 'Marta', role: 'Baker', behavior: 'stand', spot: 'bread',
    schedule: 'merchant',
    look: { skin: 0xf1c27d, shirt: 0xb5654a, hair: 0x8a5a2b, hat: 'chef', dress: true, apron: true },
    dialogue: [
      ['Fresh bread! Still warm from the oven!',
       "You're new here, aren't you? Everyone ends up at my stall eventually."],
      ['Come back at dawn. That is when the honey loaves come out.'],
    ],
  },
  {
    name: 'Old Tom', role: 'Fruit Seller', behavior: 'stand', spot: 'fruit',
    schedule: 'merchant',
    look: { skin: 0xd9a066, shirt: 0x5b7a3a, pants: 0x4a3a2a, hair: 0xcfcfcf, beard: 0xdedede, hat: 'cap', hatColor: 0x6b4a2b },
    dialogue: [
      ['Apples, pears, plums! Best in the valley.',
       'Harvest was odd this year, though...',
       'The orchard by the old standing stones bloomed twice. In autumn.'],
      ["Twice! I'm telling you. Nobody listens to old Tom."],
    ],
  },
  {
    name: 'Nell', role: 'Fishmonger', behavior: 'stand', spot: 'fish',
    schedule: 'merchant',
    look: { skin: 0xc68642, shirt: 0x4a6a7a, hair: 0x2a1a10, dress: true, apron: true },
    dialogue: [
      ['Caught this morning in the river. Well... most of it.',
       "Don't ask about the one with too many eyes. I threw it back."],
    ],
  },
  {
    name: 'Osric', role: 'Cloth Merchant', behavior: 'stand', spot: 'cloth',
    schedule: 'merchant',
    look: { skin: 0xf1c27d, shirt: 0x7a3a7a, pants: 0x2a2a2a, hair: 0x1a1a1a, hat: 'cap', hatColor: 0x7a3a7a },
    dialogue: [
      ['Fine wool from the hill farms, dyed in every color you can imagine.',
       'Except blue. Nobody in Millbrook wears blue. Old superstition.',
       "...You're wearing blue. Interesting."],
      ['If anyone asks, you did not buy that tunic here.'],
    ],
  },
  {
    name: 'Wren', role: 'Herbalist', behavior: 'stand', spot: 'herbs',
    schedule: 'merchant',
    look: { skin: 0xe8c39e, shirt: 0x3a4a2a, hair: 0x9a3a1a, hat: 'wide', hatColor: 0x2a2a3a, dress: true },
    dialogue: [
      ['Herbs for fevers, salves for burns, tea for a broken heart.',
       'And for the right price... something a little stronger.',
       "Don't tell Brother Aldric."],
      ['Come back when you have coin. Or a secret. I accept both.'],
    ],
  },
  {
    name: 'Gerrit', role: 'Blacksmith', behavior: 'stand', spot: 'forge',
    schedule: 'worker', hours: [7, 19],
    look: { skin: 0xc68642, shirt: 0x5a4a3a, pants: 0x2a2a2a, beard: 0x3a2a1a, apron: true },
    dialogue: [
      ['Need a blade sharpened? A horseshoe? A hinge?',
       "I don't make magic swords, before you ask. Just good ones."],
      ['The forge never sleeps. Neither do I, apparently.'],
    ],
  },
  {
    name: 'Hilda', role: 'Innkeeper', behavior: 'stand', spot: 'tavern',
    schedule: 'innkeeper',
    look: { skin: 0xf1c27d, shirt: 0x8a3b2e, hair: 0xd9b36a, dress: true, apron: true },
    dialogue: [
      ['Welcome to the Sleepy Boar! Best ale in Millbrook.',
       "Only ale in Millbrook, if I'm honest."],
      ['Rooms are two coppers a night. Mind the third step, it squeaks.'],
    ],
  },
  {
    name: 'Brother Aldric', role: 'Priest', behavior: 'stand', spot: 'chapel',
    schedule: 'priest',
    look: { skin: 0xe0ac69, shirt: 0xd8d0c0, pants: 0xd8d0c0, hat: 'hood', hatColor: 0xb8ad98, dress: true },
    dialogue: [
      ['Peace be with you, traveler.',
       'The Light watches over Millbrook... though lately the nights feel longer.'],
      ['May the Light guide your steps.'],
    ],
  },
  {
    name: 'Granny Agna', role: 'Village Elder', behavior: 'stand', spot: 'well',
    schedule: 'watcher',
    look: { skin: 0xe8c39e, shirt: 0x6a5a7a, hair: 0xeeeeee, hat: 'hood', hatColor: 0x4a3a5a, dress: true, scale: 0.9 },
    dialogue: [
      ['Come here, child. Let an old woman tell you something.',
       'When I was a girl, the water in this well glowed on midsummer night.',
       'Nobody believes me anymore. But I saw it. I saw it.'],
      ['Midsummer, child. Remember that.'],
    ],
  },
  {
    name: 'Captain Joss', role: 'Village Guard', behavior: 'patrol', route: 'plazaRing', speed: 1.6,
    schedule: 'guard',
    look: { skin: 0xc68642, shirt: 0x7a2e2e, pants: 0x3a3a3a, hat: 'helmet' },
    dialogue: [
      ['Just making my rounds.', 'Quiet village. Too quiet, some days.'],
    ],
  },
  {
    name: 'Pip', role: 'Kid', behavior: 'wander', home: [0, 0], radius: 15, speed: 3,
    schedule: 'child', access: { path: [[0, 12]], road: 'south', t: 12 },
    look: { skin: 0xf1c27d, shirt: 0xd8a03a, pants: 0x4a3a2a, hair: 0xb5651d, scale: 0.65 },
    dialogue: [
      ['Wanna play tag? You\'re it!', '...You\'re really slow.'],
      ['Granny Agna says the well glows. I stayed up all night once. It didn\'t.'],
    ],
  },
  {
    name: 'Lise', role: 'Villager', behavior: 'wander', home: [0, 0], radius: 15,
    schedule: 'wanderer', access: { path: [[0, 12]], road: 'south', t: 12 },
    look: { skin: 0xe8c39e, shirt: 0x8aa04a, hair: 0x3a2a1a, dress: true },
    dialogue: [['Lovely day for the market, isn\'t it?']],
  },
  {
    name: 'Finn', role: 'Bard', behavior: 'wander', home: [0, 0], radius: 15, speed: 1.2,
    schedule: 'bard', access: { path: [[0, 12]], road: 'south', t: 12 },
    look: { skin: 0xf1c27d, shirt: 0xa03a3a, pants: 0xd8a03a, hair: 0xd9b36a, hat: 'cap', hatColor: 0x2a6a4a },
    dialogue: [
      ['Shall I sing you a ballad? The Lay of the Twice-Blooming Orchard?', 'No? Your loss.'],
    ],
  },
  {
    name: 'Bert', role: 'Villager', behavior: 'wander', home: [52, 0], radius: 8, speed: 2,
    schedule: 'wanderer', access: { path: [], road: 'east', t: 52 },
    look: { skin: 0xd9a066, shirt: 0x6a6a5a, pants: 0x3a3a3a, hair: 0x2a1a10, beard: 0x2a1a10 },
    dialogue: [['Can\'t stop, I\'m late for... something. I\'ll remember on the way.']],
  },
  {
    name: 'Wim', role: 'Farmer', behavior: 'wander', home: [-26, 26], radius: 3.5, speed: 1.2,
    schedule: 'worker', hours: [5.5, 18], profession: 'farmer', access: { path: [[-19, 26]], road: 'south', t: 26 },
    look: { skin: 0xc68642, shirt: 0x9a8a5a, pants: 0x5a4a3a, hat: 'wide', hatColor: 0xd9c27a },
    dialogue: [
      ['Hay won\'t stack itself.', 'Have you seen my goat? Brown, one horn, terrible temper.'],
      ['Still no goat. If you find her, don\'t look her in the eye.'],
    ],
  },
  {
    name: 'Master Corwin Vell', role: 'Banker', behavior: 'stand', spot: 'bank',
    schedule: 'banker',
    look: { skin: 0xe8c39e, shirt: 0x2a3a2a, pants: 0x2a2a2a, hair: 0x5a5a5a, beard: 0x6a6a6a, hat: 'cap', hatColor: 0x1a1a1a },
    dialogue: [
      ['Welcome to the Millbrook Counting House. Every copper counted, every debt remembered.',
       'Twelve coppers make a silver, twenty silvers make a crown. Write it down. People forget.'],
      ['Coin sleeps safer in my vault than under your mattress, traveler.'],
    ],
  },
  {
    name: 'Tamsin', role: 'Stablemaster', behavior: 'stand', spot: 'stable',
    schedule: 'worker', hours: [6, 19.5],
    look: { skin: 0xd9a066, shirt: 0x6a4a2a, pants: 0x3a2a1a, hair: 0x2a1a10, hat: 'wide', hatColor: 0x5a3d26 },
    dialogue: [
      ['Easy, easy. Horses can smell a town boot from across the road.',
       'I sell horses, stable them, and listen to them. They talk more sense than most of Millbrook.',
       'Carters rest their teams here before the long road south to Thornwick.'],
      ["Every carter on these roads owes me a favor or a horseshoe. Usually both."],
    ],
  },
];

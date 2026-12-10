import { ANIMALS } from './villagers.js';

// ============================================================
//  MONEY — 1 crown = 20 silver, 1 silver = 12 copper.
//  Every amount in the code is counted in copper.
// ============================================================
const COIN = { crown: 240, silver: 12 };
export function money(c) {
  c = Math.round(c);
  const neg = c < 0;
  c = Math.abs(c);
  const g = Math.floor(c / COIN.crown), s = Math.floor(c % COIN.crown / COIN.silver), k = c % COIN.silver;
  const parts = [];
  if (g) parts.push(g + 'cr');
  if (s) parts.push(s + 's');
  if (k || !parts.length) parts.push(k + 'c');
  return (neg ? '−' : '') + parts.join(' ');
}

export const PRICES = {
  acre: 480,                       // 2 crowns an acre
  animals: { chicken: 3, goose: 6, rabbit: 2, pig: 60, sheep: 48, goat: 36, cow: 240, ox: 300, horse: 480, dog: 24, cat: 2, hive: 36 },
};
const EXTRA_ANIMALS = { cow: 'cows', ox: 'oxen', horse: 'horses', dog: 'dogs', cat: 'cats', hive: 'beehives' };
export const animalPlural = (type, n) => n === 1 ? (ANIMALS[type]?.single ?? type) : (ANIMALS[type]?.plural ?? EXTRA_ANIMALS[type]);

// What a day of work earns from outside the village (copper), before season and weather
export const JOB_PAY = { farmer: 9, carpenter: 12, woodcutter: 8, weaver: 9, potter: 9, hunter: 9, fisher: 8,
                  beekeeper: 8, shepherd: 8, healer: 12, cobbler: 10, chandler: 9 };
export const PAY_SEASON = {
  farmer:     { spring: 0.6, summer: 0.8, autumn: 2, winter: 0.2 },
  shepherd:   { spring: 1.3, summer: 1.2, winter: 0.6 },
  woodcutter: { summer: 0.7, autumn: 1.5, winter: 1.4 },
  hunter:     { spring: 0.6, autumn: 1.6 },
  fisher:     { summer: 1.3, winter: 0.4 },
  beekeeper:  { summer: 1.5, autumn: 1.2, winter: 0 },
  chandler:   { summer: 0.7, winter: 1.6 },
  healer:     { winter: 1.5 },
};
// How wealthy each job tends to be (added to a random roll)
export const JOB_WEALTH = { carpenter: 1, healer: 1, chandler: 0.5, cobbler: 0.5, farmer: 0.5, potter: 0.3, weaver: 0.3,
                     beekeeper: 0.3, shepherd: 0, woodcutter: -0.3, hunter: -0.3, fisher: -0.5 };
export const TIERS = {
  poor:        { label: 'Poor',        purse: [4, 30],   bank: [0, 60],     debt: [0.5, 60, 600] },
  modest:      { label: 'Modest',      purse: [20, 80],  bank: [100, 700],  debt: [0.2, 100, 500] },
  comfortable: { label: 'Comfortable', purse: [50, 150], bank: [700, 2400], debt: [0.1, 200, 800] },
  wealthy:     { label: 'Wealthy',     purse: [120, 400], bank: [2400, 9600], debt: [0, 0, 0] },
};
export const TOOLS = {
  farmer: ['a plough and harrow', 120], carpenter: ['saws, planes and chisels', 96], woodcutter: ['two good axes', 48],
  weaver: ['a loom', 144], potter: ['a wheel and kiln', 160], hunter: ['a bow and traps', 60], fisher: ['nets and a boat', 140],
  beekeeper: ['a smoker and veils', 20], shepherd: ['a crook and shears', 18], healer: ['a still and jars of herbs', 70],
  cobbler: ['lasts and awls', 40], chandler: ['moulds and a wax pot', 50],
};
export const VALUABLES = [['a silver brooch', 60], ["grandmother's ring", 120], ['a good wool cloak', 30], ['a copper kettle', 18],
  ['an old sword', 90], ['a lute', 48], ['a carved chest', 36], ['a pewter tea set', 40], ['a gold locket', 240],
  ['a book of hours', 180], ['a feather bed', 50], ['a mirror of real glass', 150]];

// Who sells what in the village: a name (one person) or a job (any villager who does it)
export const GOODS = {
  bread:    { seller: 'Marta',      price: 1 },
  fruit:    { seller: 'Old Tom',    price: 1 },
  fish:     { seller: 'Nell',       price: 2 },
  cloth:    { seller: 'Osric',      price: 14 },
  remedy:   { seller: 'Wren',       price: 6 },
  ale:      { seller: 'Hilda',      price: 1 },
  ironwork: { seller: 'Gerrit',     price: 10 },
  boots:    { seller: 'cobbler',    price: 16 },
  pots:     { seller: 'potter',     price: 5 },
  candles:  { seller: 'chandler',   price: 1 },
  firewood: { seller: 'woodcutter', price: 2 },
  honey:    { seller: 'beekeeper',  price: 3 },
  repairs:  { seller: 'carpenter',  price: 18 },
  linen:    { seller: 'weaver',     price: 8 },
  tonic:    { seller: 'healer',     price: 5 },
  oats:     { seller: 'Tamsin',     price: 2 },
};

// The village's own people with special jobs. pay: daily income from travelers/outside,
// salary: monthly, paid by an institution. owns: [thing, value].
export const SPECIAL_ACCOUNTS = {
  'Bram':               { tier: 'modest', salary: [240, 'treasury'] },
  'Marta':              { tier: 'comfortable', pay: 5, owns: [['the bread stall and a brick oven', 600]] },
  'Old Tom':            { tier: 'comfortable', pay: 3, land: 6, owns: [['the orchard by the standing stones', 0]] },
  'Nell':               { tier: 'modest', pay: 4, owns: [['a fishing boat', 140]] },
  'Osric':              { tier: 'wealthy', pay: 9, landlord: true, owns: [['the cloth stall and a dye shed', 900]] },
  'Wren':               { tier: 'modest', pay: 5, owns: [['a locked cabinet nobody has seen inside', 0]] },
  'Gerrit':             { tier: 'comfortable', pay: 14, owns: [['the forge', 7200]] },
  'Hilda':              { tier: 'wealthy', pay: 10, landlord: true, owns: [['The Sleepy Boar', 24000]] },
  'Brother Aldric':     { tier: 'poor', salary: [120, 'chapel'] },
  'Granny Agna':        { tier: 'comfortable', elder: true, owns: [['a cottage by the well', 4800]] },
  'Captain Joss':       { tier: 'modest', salary: [360, 'treasury'] },
  'Lise':               { tier: 'modest', pay: 3 },
  'Finn':               { tier: 'poor', pay: 3, owns: [['a lute with one cracked string', 40]] },
  'Bert':               { tier: 'poor', pay: 2, debt: 900 },
  'Wim':                { tier: 'modest', profession: 'farmer', land: 10, animals: { ox: 1, goat: 1 } },
  'Master Corwin Vell': { tier: 'wealthy', salary: [480, 'bank'], owns: [['a house behind the Counting House', 9600]] },
  'Tamsin':             { tier: 'comfortable', pay: 6, animals: { horse: 4 }, owns: [['the stables by the gate', 3600]] },
};
// What the traveler can buy. [item, price, special action]
export const SHOP = {
  'Marta':   [['a honey loaf', 2], ['a meat pie', 4]],
  'Old Tom': [['an apple', 1], ['a basket of plums', 5]],
  'Nell':    [['a smoked trout', 4]],
  'Osric':   [['a linen shirt', 14], ['a wool cloak (not blue)', 30]],
  'Wren':    [['a healing salve', 8], ['a "stronger" tea', 36]],
  'Gerrit':  [['a hunting knife', 24]],
  'Hilda':   [['a mug of ale', 1], ['a room for the night', 2, 'sleep']],
};

import { NPCS } from '../data/npcs.js';
import { PROFESSIONS } from '../data/villagers.js';
import { CALENDAR, calendarInfo } from '../data/calendar.js';
import { INDOOR_JOBS } from '../data/seasons.js';
import { GOODS, JOB_PAY, JOB_WEALTH, PAY_SEASON, PRICES, SPECIAL_ACCOUNTS, TIERS, TOOLS, VALUABLES } from '../data/money.js';
import { TOWNS } from '../data/towns.js';
import { cap, roleLabel } from '../world/households.js';
import { HOUSEHOLDS } from '../world/lots.js';
import { gameTime } from './time.js';
import { climate } from './weather.js';
import { cellar, dailyBrew, serve } from './tavern.js';

// ============================================================
//  ECONOMY — every grown-up has a purse, maybe a bank account and debts,
//  land, animals and belongings. Villagers buy from each other every day,
//  pay rent and taxes each month, and walk to the Counting House when
//  they need to deposit, withdraw or borrow.
// ============================================================
let econSeed = 4242; // its own random numbers, so the village layout never changes
const erand = () => (econSeed = (econSeed * 16807) % 2147483647) / 2147483647;
const epick = (arr) => arr[Math.floor(erand() * arr.length)];
const erange = (a, b) => Math.round(a + erand() * (b - a));
export const ROAD_NAMES = ['North Road', 'South Road', 'East Road', 'West Road'];

export const ACCOUNTS = [];
function makeAccount(name, role, extra = {}) {
  const acc = { name, role, kind: 'person', tier: 'modest', purse: 0, bank: 0, debt: 0, land: 0, landRentedOut: 0,
                home: null, animals: {}, items: [], log: [], pay: 0, salary: null, profession: null, social: false,
                dependents: 0, errand: null, npc: null, lastBank: -1, ...extra };
  ACCOUNTS.push(acc);
  return acc;
}
export let TREASURY;
export let CHAPEL;
export let BANK;
let INSTITUTIONS;
export let PLAYER_ACC;

export function addLog(acc, text, amount) {
  const c = gameTime.cal;
  acc.log.unshift({ when: `${c.day} ${c.monthName}`, text, amount });
  if (acc.log.length > 14) acc.log.pop();
}
// Hands coin from one purse to another (and writes it in both ledgers)
export function pay(from, to, amount, what) {
  amount = Math.round(amount);
  if (amount <= 0 || from.purse < amount) return false;
  from.purse -= amount; to.purse += amount;
  addLog(from, `${what} → ${to.name}`, -amount);
  addLog(to, `${what} ← ${from.name}`, amount);
  return true;
}
function earn(acc, amount, what) {
  amount = Math.round(amount);
  if (amount <= 0) return;
  acc.purse += amount;
  addLog(acc, what, amount);
}

function rollTier(score) { return score < 0.4 ? 'poor' : score < 1.3 ? 'modest' : score < 2.1 ? 'comfortable' : 'wealthy'; }
function fillWealth(acc, tier) {
  const T = TIERS[tier];
  acc.tier = tier;
  acc.purse = erange(...T.purse);
  acc.bank = tier === 'poor' && erand() < 0.7 ? 0 : erange(...T.bank);
  if (erand() < T.debt[0]) acc.debt = erange(T.debt[1], T.debt[2]);
  const valuables = { poor: 0, modest: 1, comfortable: 2, wealthy: 3 }[tier];
  for (let i = erange(0, valuables); i > 0; i--) {
    const v = epick(VALUABLES);
    if (!acc.items.some(it => it[0] === v[0])) acc.items.push([...v]);
  }
}
const addAnimals = (acc, type, n) => { if (n > 0) acc.animals[type] = (acc.animals[type] ?? 0) + n; };

let LANDLORDS;

// --- worth ---
const animalWorth = (acc) => Object.entries(acc.animals).reduce((s, [k, n]) => s + (PRICES.animals[k] ?? 0) * n, 0);
export function netWorth(acc) {
  return acc.purse + acc.bank - acc.debt + acc.land * PRICES.acre + animalWorth(acc)
       + acc.items.reduce((s, it) => s + it[1], 0) + (acc.home?.type === 'owns' ? acc.home.value : 0);
}
export const dailyNeed = (acc) => acc.kind === 'person' ? 2 * (1 + acc.dependents) + 1 : 1;

// --- the Counting House ---
export const bankOpen = () => !gameTime.cal.restDay && gameTime.hour >= 9 && gameTime.hour < 16;
function bankNeed(acc) {
  if (acc.kind !== 'person') return null;
  const need = dailyNeed(acc) * 10;
  if (acc.debt > 0 && acc.purse > need * 2) return 'repay';
  if (acc.purse > need * 3) return 'deposit';
  if (acc.purse < need * 0.6) return acc.bank > 0 ? 'withdraw' : acc.debt < 1200 ? 'loan' : null;
  return null;
}
// Does whatever the person came to do. Returns a short description.
export function bankVisit(acc) {
  const need = dailyNeed(acc) * 10, what = bankNeed(acc);
  acc.errand = null;
  acc.lastBank = gameTime.day;
  if (acc.npc) acc.npc.errand = null;
  let amount = 0;
  switch (what) {
    case 'repay':
      amount = Math.min(acc.debt, acc.purse - need);
      acc.purse -= amount; acc.debt -= amount; BANK.purse += amount;
      addLog(acc, 'Repaid the Counting House', -amount); addLog(BANK, `Loan repaid by ${acc.name}`, amount);
      break;
    case 'deposit':
      amount = acc.purse - Math.round(need * 1.5);
      acc.purse -= amount; acc.bank += amount; BANK.purse += amount;
      addLog(acc, 'Deposited at the Counting House', -amount); addLog(BANK, `Deposit by ${acc.name}`, amount);
      break;
    case 'withdraw':
      amount = Math.min(acc.bank, need - acc.purse, BANK.purse);
      acc.bank -= amount; acc.purse += amount; BANK.purse -= amount;
      addLog(acc, 'Withdrew from the Counting House', amount); addLog(BANK, `Withdrawal by ${acc.name}`, -amount);
      break;
    case 'loan':
      amount = Math.min(epick([120, 240, 360]), BANK.purse);
      acc.debt += amount; acc.purse += amount; BANK.purse -= amount;
      addLog(acc, 'Borrowed from the Counting House', amount); addLog(BANK, `Loan to ${acc.name}`, -amount);
      break;
  }
  return what;
}

// --- buying and selling between villagers ---
const SELLERS = {};
function sellerFor(good) {
  const g = GOODS[good];
  if (!(good in SELLERS)) {
    SELLERS[good] = ACCOUNTS.filter(a => a.kind === 'person' && (a.name === g.seller || a.profession === g.seller));
  }
  return SELLERS[good].length ? epick(SELLERS[good]) : null;
}
function buy(acc, good, qty = 1) {
  const seller = sellerFor(good);
  if (!seller || seller === acc) return false;
  const ok = pay(acc, seller, GOODS[good].price * qty, cap(good));
  if (!ok && acc.bank > 0 && !acc.npc) bankVisit(acc); // off-screen folk sort it out at once
  return ok;
}

// --- one day of earning and spending ---
function endOfDay(dayIndex) {
  const c = calendarInfo(dayIndex), wet = econDay.wet, cold = econDay.temp < 8;
  for (const acc of ACCOUNTS) {
    if (acc.kind === 'youth') { // helps the family, earns a copper now and then
      if (!c.restDay && erand() < 0.3) earn(acc, 1, 'Helped at home');
      continue;
    }
    if (acc.kind !== 'person') continue;
    // income
    if (acc.pay && !c.restDay) {
      const season = PAY_SEASON[acc.profession]?.[c.season] ?? 1;
      const outdoor = acc.profession && !INDOOR_JOBS.includes(acc.profession);
      const amount = acc.pay * season * (wet && outdoor ? 0.5 : 1) * (econDay.festival ? 0.5 : 1);
      earn(acc, amount, acc.profession ? `A day's work (${PROFESSIONS[acc.profession].label})` : 'Sales to travelers');
    }
    // food for the household
    const eaters = Math.max(1, Math.round(1 + acc.dependents));
    buy(acc, 'bread', eaters);
    if (erand() < 0.5) buy(acc, 'fruit', eaters);
    if (erand() < 0.3) buy(acc, 'fish', eaters);
    // the rest of life
    if (cold && acc.home?.type !== 'shares' && erand() < 0.8) buy(acc, 'firewood');
    if (erand() < (c.season === 'winter' ? 0.6 : 0.2)) buy(acc, 'candles');
    if (erand() < 0.1) buy(acc, 'honey');
    if (acc.animals.horse && erand() < 0.35) buy(acc, 'oats', acc.animals.horse);
    if (erand() < 0.02) buy(acc, 'boots');
    if (erand() < 0.025) buy(acc, 'cloth');
    if (erand() < 0.03) buy(acc, 'linen');
    if (erand() < 0.02) buy(acc, 'pots');
    if (erand() < 0.02) buy(acc, 'repairs');
    if (erand() < 0.02) buy(acc, 'ironwork');
    if (erand() < (c.season === 'winter' ? 0.08 : 0.03)) buy(acc, erand() < 0.5 ? 'remedy' : 'tonic');
    if (acc.social && acc.purse > dailyNeed(acc) * 3 && erand() < 0.55) { // an evening at the Sleepy Boar, if there's ale
      const mugs = erange(1, 4);
      if (cellar.ale >= mugs && buy(acc, 'ale', mugs)) { serve('ale', mugs); if (erand() < 0.15) serve('cheese'); }
    }
    if (c.restDay && acc.purse > 6) pay(acc, CHAPEL, acc.tier === 'wealthy' ? 3 : 1, 'Tithe');
  }
  // whoever meant to go to the Counting House today and didn't make it goes before closing
  if (!c.restDay) for (const acc of ACCOUNTS) if (acc.errand && acc.npc) bankVisit(acc);
  dailyBrew(c.season);
  if (c.day === CALENDAR.daysPerMonth) endOfMonth();
}

function endOfMonth() {
  for (const acc of ACCOUNTS) {
    if (acc.home?.type === 'rents' && acc.home.landlord) pay(acc, acc.home.landlord, acc.home.rent, 'Rent');
    if (acc.landRentedOut && acc.fieldTenant) pay(acc.fieldTenant, acc, acc.landRentedOut * 3, `Rent for ${acc.landRentedOut} acres`);
    if (acc.kind === 'person') {
      const tax = (acc.home?.type === 'owns' ? 12 : 0) + Math.round(acc.land * 2);
      if (tax) pay(acc, TREASURY, tax, 'Hearth and land tax');
    }
    if (acc.salary) pay(acc.salary.from, acc, acc.salary.amount, 'Wages');
    // the Counting House pays 1% a month on savings and charges 3% on loans
    if (acc.bank > 0 && BANK.purse > 0) { const i = Math.round(acc.bank * 0.01); acc.bank += i; BANK.purse -= i; if (i) addLog(acc, 'Interest on savings', i); }
    if (acc.debt > 0) { const i = Math.round(acc.debt * 0.03); acc.debt += i; if (i) addLog(acc, 'Interest added to the loan', -i); }
  }
  if (PLAYER_ACC.bank > 0) PLAYER_ACC.bank += Math.round(PLAYER_ACC.bank * 0.01);
}

// morning: people decide whether they need the Counting House today
function morningErrands() {
  for (const acc of ACCOUNTS) {
    acc.errand = bankNeed(acc);
    if (acc.npc) acc.npc.errand = acc.errand;
  }
}
// noon: what kind of day it is (for pay), and the people we never see go to the bank
const econDay = { wet: false, temp: 10, festival: false };
function noonEconomy() {
  Object.assign(econDay, { wet: climate.rain > 0.35 || climate.snow > 0.45, temp: climate.temp, festival: !!gameTime.cal.festival });
  if (bankOpen()) for (const acc of ACCOUNTS) if (acc.errand && !acc.npc) bankVisit(acc);
}
let econClock;
export function updateEconomy() {
  if (gameTime.day !== econClock.day) {
    endOfDay(econClock.day);
    Object.assign(econClock, { day: gameTime.day, dawn: false, noon: false });
  }
  if (!econClock.dawn && gameTime.hour >= 6) { econClock.dawn = true; morningErrands(); }
  if (!econClock.noon && gameTime.hour >= 12) { econClock.noon = true; noonEconomy(); }
}

// Runs once at startup, in order with the other modules (see main.js)
export function init() {
  // Institutions keep their coin in the vault ("purse")
  TREASURY = makeAccount('Village Treasury', 'Paid by taxes', { kind: 'institution', purse: 4800 });
  CHAPEL = makeAccount('Chapel of the Light', 'Alms and tithes', { kind: 'institution', purse: 600 });
  BANK = makeAccount('Millbrook Counting House', 'The bank', { kind: 'institution', purse: 12000 });
  INSTITUTIONS = { treasury: TREASURY, chapel: CHAPEL, bank: BANK };
  // the neighboring towns trade with Millbrook through the carters (their purses are the town's merchants)
  for (const T of Object.values(TOWNS)) T.acc = makeAccount(T.name, T.kind, { kind: 'institution', town: true, purse: 20000 });
  PLAYER_ACC = makeAccount('You', 'Traveler', { kind: 'player', purse: 42, hasAccount: false });

  // --- villagers' accounts, from their households ---
  for (const hh of HOUSEHOLDS) {
    const { h, house } = hh;
    const grown = h.members.filter(p => p.group === 'adult' || p.group === 'elder');
    const earners = grown.filter(p => !p.retired);
    const kids = h.members.filter(p => p.group === 'child' || p.group === 'teen');
    for (const p of grown) {
      const prof = p.retired ? null : p.profession;
      const acc = makeAccount(`${p.first} ${p.surname}`, roleLabel(p), { person: p, profession: prof, house });
      fillWealth(acc, rollTier((prof ? JOB_WEALTH[prof] ?? 0 : 0.2) + erand() * 2.2 + (p.group === 'elder' ? 0.4 : 0)));
      if (prof) acc.items.push([...TOOLS[prof]]);
      acc.pay = prof ? JOB_PAY[prof] * (0.85 + erand() * 0.35) : 0;
      acc.dependents = prof && earners.length ? kids.length / earners.length : 0;
      acc.social = erand() < (p.group === 'adult' ? 0.45 : 0.2);
      if (prof === 'farmer') {
        acc.land = erange(5, 14) + (acc.tier === 'wealthy' ? 8 : 0);
        if (acc.tier !== 'poor') addAnimals(acc, 'ox', 1);
        addAnimals(acc, 'cow', erange(acc.tier === 'poor' ? 0 : 1, 3));
        if (acc.tier === 'wealthy') addAnimals(acc, 'horse', 1);
      } else if (prof === 'shepherd') {
        acc.land = erange(4, 10);
        addAnimals(acc, 'sheep', erange(12, 40));
      } else if (prof === 'beekeeper') {
        acc.land = 1;
      } else acc.land = erand() < 0.3 ? 1 : 0;
      if (prof === 'hunter') addAnimals(acc, 'dog', erange(1, 2));
      else if (erand() < 0.15) addAnimals(acc, 'dog', 1);
      if (erand() < 0.25) addAnimals(acc, 'cat', 1);
      if (acc.tier === 'wealthy') acc.land += erange(4, 12), acc.landlord = true;
      p.account = acc;
    }
    // the yard: pen animals and hives belong to whoever keeps them
    if (h.pen?.owner.account) addAnimals(h.pen.owner.account, h.pen.type, h.pen.count);
    for (const hv of h.hiveOwners ?? []) if (hv.owner.account) addAnimals(hv.owner.account, 'hive', hv.count);
    // the house: the richest grown-up owns it (or rents it), the rest share it
    if (grown.length) {
      const head = [...grown].sort((a, b) => Object.keys(TIERS).indexOf(b.account.tier) - Object.keys(TIERS).indexOf(a.account.tier))[0];
      const value = Math.round(house.plan.area * 48 + erand() * 2500); // priced by its floor area
      const rents = head.account.tier === 'poor' ? erand() < 0.7 : head.account.tier === 'modest' ? erand() < 0.3 : false;
      head.account.home = rents ? { type: 'rents', value, rent: erange(36, 60), road: house.road }
                                : { type: 'owns', value, road: house.road };
      for (const p of grown) if (p !== head) p.account.home = { type: 'shares', with: head.account, road: house.road };
    }
    // teens keep a little purse of their own (children don't)
    for (const p of kids.filter(k => k.group === 'teen')) {
      p.account = makeAccount(`${p.first} ${p.surname}`, 'Youth', { kind: 'youth', person: p, purse: erange(1, 15), house,
        home: { type: 'family', road: house.road } });
    }
  }

  // --- special villagers ---
  for (const def of NPCS) {
    if (def.person) { def.account = def.person.account ?? null; continue; }
    const S = SPECIAL_ACCOUNTS[def.name];
    if (!S) continue;
    const acc = makeAccount(def.name, def.role, { profession: S.profession ?? null, social: !!def.social });
    fillWealth(acc, S.tier);
    acc.pay = S.pay ?? (S.profession ? JOB_PAY[S.profession] : 0);
    if (S.salary) acc.salary = { amount: S.salary[0], from: INSTITUTIONS[S.salary[1]] };
    if (S.debt) acc.debt = S.debt;
    acc.land = S.land ?? 0;
    for (const [k, n] of Object.entries(S.animals ?? {})) addAnimals(acc, k, n);
    for (const o of S.owns ?? []) acc.items.push([...o]);
    acc.landlord = !!S.landlord;
    if (S.profession) acc.items.push([...TOOLS[S.profession]]);
    acc.home = def.spot === 'tavern' ? { type: 'lives', where: 'above The Sleepy Boar' }
             : def.spot === 'chapel' ? { type: 'lives', where: 'in the chapel' }
             : def.spot === 'bank' ? { type: 'lives', where: 'behind the Counting House' }
             : def.spot === 'stable' ? { type: 'lives', where: 'in the loft above the stables' }
             : { type: 'lodges', where: 'in a room on the ' + epick(ROAD_NAMES) };
    def.account = acc;
  }

  // --- landlords: tenants pay them, and they rent spare fields to farmers ---
  LANDLORDS = ACCOUNTS.filter(a => a.landlord);
  for (const a of ACCOUNTS) if (a.home?.type === 'rents') a.home.landlord = epick(LANDLORDS);
  for (const l of LANDLORDS.filter(l => l.land > 3)) {
    const farmers = ACCOUNTS.filter(a => a.profession === 'farmer' && a !== l);
    if (farmers.length) { l.landRentedOut = Math.floor(l.land / 2); l.fieldTenant = epick(farmers); }
  }
  econClock = { day: gameTime.day, dawn: gameTime.hour >= 6, noon: gameTime.hour >= 12 };
  morningErrands();
}

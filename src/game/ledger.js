import { PROFESSIONS } from '../data/villagers.js';
import { PRICES, TIERS, animalPlural, money } from '../data/money.js';
import { describeHome } from '../world/planner.js';
import { ACCOUNTS, BANK, CHAPEL, PLAYER_ACC, ROAD_NAMES, TREASURY, netWorth } from './economy.js';
import { npcs } from './npcs.js';
import { dialogue } from './dialogue.js';
import { interaction } from './input.js';
import { PLAYER_ITEMS } from './trade.js';
import { cellar, stewOfTheDay } from './tavern.js';

export let ledgerEl;
let ledgerSheet;
let ledgerSum;
let ledgerList;
let ledgerSel, ledgerTimer;

function homeText(a) {
  const h = a.home;
  if (!h) return '';
  const road = ROAD_NAMES[h.road];
  switch (h.type) {
    case 'owns':   return `Owns a house on the ${road} (${money(h.value)})`;
    case 'rents':  return `Rents a house on the ${road} from ${h.landlord?.name ?? 'someone'} (${money(h.rent)} a month)`;
    case 'shares': return `Lives in ${h.with.name}'s house on the ${road}`;
    case 'family': return `Lives with the family on the ${road}`;
    default:       return `Lives ${h.where}`;
  }
}
function sheetHTML(a) {
  const row = (k, v) => v ? `<div><b>${k}</b> ${v}</div>` : '';
  const tier = a.kind === 'person' ? ` · ${TIERS[a.tier].label}` : '';
  const animals = Object.entries(a.animals).map(([k, n]) => `${n} ${animalPlural(k, n)}`).join(', ');
  const income = a.salary ? `${money(a.salary.amount)} a month from the ${a.salary.from.name}`
               : a.pay ? `about ${money(a.pay)} a day${a.profession ? ` (${PROFESSIONS[a.profession].label}, more or less by season)` : ''}` : '';
  const errand = a.errand ? `needs the Counting House today (${a.errand})` : '';
  let html = `<h3>${a.name} <small>${a.role}${tier}</small></h3>
    <div class="coins"><span>👛 Purse <b>${money(a.purse)}</b></span>`;
  if (a.kind !== 'youth' && !a.town && (a.kind !== 'player' || a.hasAccount)) html += `<span>🏦 Bank <b>${money(a.bank)}</b></span>`;
  if (a.debt) html += `<span class="neg">Debt <b>${money(a.debt)}</b></span>`;
  if (a.kind !== 'institution') html += `<span>Worth <b>${money(netWorth(a))}</b></span>`;
  html += '</div>';
  html += row('Home', homeText(a));
  html += row('House', a.house?.plan ? describeHome(a.house.plan) : '');
  html += row('Land', a.land ? `${a.land} acres (${money(a.land * PRICES.acre)})${a.landRentedOut ? `, ${a.landRentedOut} rented to ${a.fieldTenant.name}` : ''}` : '');
  html += row('Animals', animals);
  html += row('Owns', a.items.map(([n, v]) => v ? `${n} (${money(v)})` : n).join(', '));
  if (a === PLAYER_ACC) html += row('Bag', PLAYER_ITEMS.join(', ') || 'empty');
  if (a.name === 'Hilda') html += row('Cellar', `${cellar.ale} mugs of ale, ${cellar.stout} of stout, ${cellar.cider} of cider, ${cellar.mead} horns of mead, ${cellar.wine} cups of wine, ${cellar.firewater} nips of firewater, ${cellar.cheese} cheeses · stew today: ${stewOfTheDay()}`);
  html += row('Income', income) + row('Today', errand);
  if (a.log.length) {
    html += '<table class="log">' + a.log.map(l =>
      `<tr><td>${l.when}</td><td>${l.text}</td><td class="${l.amount < 0 ? 'neg' : 'pos'}">${l.amount < 0 ? '' : '+'}${money(l.amount)}</td></tr>`).join('') + '</table>';
  }
  return html;
}
function renderLedger() {
  ledgerSheet.innerHTML = sheetHTML(ledgerSel);
  const people = ACCOUNTS.filter(a => a.kind !== 'institution');
  const sum = (f) => money(people.reduce((s, a) => s + f(a), 0));
  ledgerSum.innerHTML = `In purses <b>${sum(a => a.purse)}</b> · Saved <b>${sum(a => a.bank)}</b> · Owed <b>${sum(a => a.debt)}</b><br>
    Vault <b>${money(BANK.purse)}</b> · Treasury <b>${money(TREASURY.purse)}</b> · Chapel <b>${money(CHAPEL.purse)}</b>`;
  const sorted = [...ACCOUNTS].sort((a, b) => (b.kind === 'player') - (a.kind === 'player') || netWorth(b) - netWorth(a));
  ledgerList.innerHTML = '<table><tr><th>Name</th><th>Purse</th><th>Bank</th><th>Debt</th><th>Worth</th></tr>' + sorted.map(a =>
    `<tr data-i="${ACCOUNTS.indexOf(a)}" class="${a === ledgerSel ? 'sel' : ''}"><td>${a.name}<small>${a.role}</small></td><td>${money(a.purse)}</td>
     <td>${a.kind === 'youth' || a.town || (a.kind === 'player' && !a.hasAccount) ? '' : money(a.bank)}</td><td class="neg">${a.debt ? money(a.debt) : ''}</td>
     <td>${a.kind === 'institution' ? '' : money(netWorth(a))}</td></tr>`).join('') + '</table>';
}
export function toggleLedger() {
  const open = !ledgerEl.classList.contains('open');
  ledgerEl.classList.toggle('open', open);
  if (!open) return;
  const n = dialogue.npc ?? interaction.nearby;
  ledgerSel = n?.account ?? PLAYER_ACC;
  if (document.pointerLockElement) document.exitPointerLock();
  renderLedger();
}
export function updateLedger(dt) {
  if (!ledgerEl.classList.contains('open') || (ledgerTimer -= dt) > 0) return;
  ledgerTimer = 1;
  renderLedger();
}

// Runs once at startup, in order with the other modules (see main.js)
export function init() {

  // ============================================================
  //  LEDGER (L): everyone's money and belongings — a worldbuilding notebook
  // ============================================================
  ledgerEl = document.getElementById('ledger');
  ledgerSheet = document.getElementById('ledger-sheet');
  ledgerSum = document.getElementById('ledger-sum');
  ledgerList = document.getElementById('ledger-list');
  ledgerSel = PLAYER_ACC;
  ledgerTimer = 0;
  ledgerList.addEventListener('click', (e) => {
    const tr = e.target.closest('tr[data-i]');
    if (tr) { ledgerSel = ACCOUNTS[+tr.dataset.i]; renderLedger(); ledgerSheet.scrollTop = 0; }
  });
  document.getElementById('ledger-close').addEventListener('click', toggleLedger);
  document.getElementById('btn-ledger').addEventListener('touchstart', (e) => { e.preventDefault(); toggleLedger(); }, { passive: false });
  for (const n of npcs) if (n.def.account) { n.account = n.def.account; n.account.npc = n; n.errand = n.account.errand; }
}

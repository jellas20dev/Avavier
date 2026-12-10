import { SHOP, money } from '../data/money.js';
import { HORSES } from '../data/towns.js';
import { advanceHours, gameTime } from './time.js';
import { BANK, PLAYER_ACC, addLog, updateEconomy } from './economy.js';
import { oneOf } from './npcs.js';
import { dialogue, endDialogue } from './dialogue.js';
import { isTouch } from './input.js';
import { buyHorse, myHorse, sellHorse, vehicleChoices } from './traffic.js';
import { tavernChoices } from './tavern.js';

// ============================================================
//  TRADING WITH THE TRAVELER: shop and bank choices at the end of a talk
// ============================================================
export const PLAYER_ITEMS = [];
let choicesEl;

// Lets hours pass at once (sleeping at the inn)
export function passHours(hours) {
  for (let left = hours; left > 0; left -= 0.1) { advanceHours(Math.min(0.1, left)); updateEconomy(); }
}

function playerBuy(n, item, price, action) {
  if (PLAYER_ACC.purse < price) return oneOf(["You're a few coppers short, friend.", 'Coin first, then goods. That is how it works.']);
  PLAYER_ACC.purse -= price;
  addLog(PLAYER_ACC, `Bought ${item} from ${n.def.name}`, -price);
  if (n.account) { n.account.purse += price; addLog(n.account, `Sold ${item} ← traveler`, price); }
  if (action === 'sleep') {
    const hours = (24 - gameTime.hour + 7) % 24 || 24;
    passHours(hours);
    return 'Morning already! You slept like a stone. The third step did squeak, though.';
  }
  PLAYER_ITEMS.push(item);
  return oneOf(['Pleasure doing business.', 'A fine choice.', 'Come back soon, traveler.']);
}

function bankAction(kind) {
  const P = PLAYER_ACC;
  let amount = 0;
  switch (kind) {
    case 'open':
      if (P.purse < 12) return 'Opening an account costs one silver. Come back when you have it.';
      P.purse -= 12; BANK.purse += 12; P.hasAccount = true;
      addLog(P, 'Opened an account at the Counting House', -12);
      return 'Done. Your name is in the book now. The book never forgets.';
    case 'deposit1': case 'depositAll':
      amount = kind === 'deposit1' ? 12 : P.purse;
      P.purse -= amount; P.bank += amount; BANK.purse += amount;
      addLog(P, 'Deposit', -amount);
      return `${money(amount)} safely in the vault. One percent a month, paid on the last day.`;
    case 'withdraw1': case 'withdrawAll':
      amount = kind === 'withdraw1' ? 12 : P.bank;
      P.bank -= amount; P.purse += amount; BANK.purse -= amount;
      addLog(P, 'Withdrawal', amount);
      return `${money(amount)}. Count it, please. I already did. Twice.`;
    case 'loan':
      P.debt += 240; P.purse += 240; BANK.purse -= 240;
      addLog(P, 'Loan from the Counting House', 240);
      return 'One crown. Three percent a month. I will be thinking of you fondly.';
    case 'repay':
      amount = Math.min(P.debt, P.purse);
      P.debt -= amount; P.purse -= amount; BANK.purse += amount;
      addLog(P, 'Repaid the loan', -amount);
      return P.debt ? `Thank you. You still owe ${money(P.debt)}.` : 'Paid in full. A pleasure, truly.';
  }
}

export function choicesFor(n) {
  const d = n.def, out = [], P = PLAYER_ACC;
  if (n.placeKey === 'work' && SHOP[d.name]) {
    for (const [item, price, action] of SHOP[d.name]) out.push({ label: `Buy ${item} (${money(price)})`, run: () => playerBuy(n, item, price, action) });
  }
  if (n.placeKey === 'work' && d.schedule === 'banker') {
    const opt = (label, kind) => out.push({ label, run: () => bankAction(kind) });
    if (!P.hasAccount) opt('Open an account (1s)', 'open');
    else {
      if (P.purse >= 12) opt('Deposit 1 silver', 'deposit1');
      if (P.purse > 0) opt(`Deposit everything (${money(P.purse)})`, 'depositAll');
      if (P.bank >= 12) opt('Withdraw 1 silver', 'withdraw1');
      if (P.bank > 0) opt(`Withdraw everything (${money(P.bank)})`, 'withdrawAll');
      if (P.debt === 0) opt('Borrow 1 crown (3% a month)', 'loan');
      else if (P.purse > 0) opt(`Repay the loan (owe ${money(P.debt)})`, 'repay');
    }
  }
  if (n.placeKey === 'work' && d.name === 'Tamsin') {
    if (!myHorse.owned) for (const [k, H] of Object.entries(HORSES)) out.push({ label: `Buy ${H.label} (${money(H.price)})`, run: () => buyHorse(n, k) });
    else out.push({ label: `Sell ${myHorse.owned.name} back (${money(HORSES[myHorse.owned.breed].price / 2)})`, run: () => sellHorse(n) });
  }
  if (n.isVehicle) out.push(...vehicleChoices(n));
  else out.push(...tavernChoices(n));
  if (out.length && out.at(-1).label !== 'Back') out.push({ label: 'Leave', run: null });
  return out;
}

export function showChoices() {
  choicesEl.innerHTML = '';
  dialogue.choices.forEach((c, i) => {
    const b = document.createElement('button');
    b.textContent = `${isTouch ? '' : i + 1 + '. '}${c.label}`;
    b.addEventListener('click', () => choose(i));
    b.addEventListener('touchstart', (e) => { e.preventDefault(); e.stopPropagation(); choose(i); }, { passive: false });
    choicesEl.appendChild(b);
  });
  choicesEl.style.display = 'block';
  dialogue.choicesShown = true;
}
export function hideChoices() { choicesEl.style.display = 'none'; dialogue.choicesShown = false; }
export function choose(i) {
  const c = dialogue.choices[i];
  if (!dialogue.npc || !dialogue.choicesShown || !c) return;
  hideChoices();
  if (!c.run) { endDialogue(); return; }
  dialogue.lines = [c.run()];
  dialogue.index = 0;
  dialogue.shown = 0;
  dialogue.choices = choicesFor(dialogue.npc);
}

// Runs once at startup, in order with the other modules (see main.js)
export function init() {
  choicesEl = document.getElementById('dlg-choices');
}

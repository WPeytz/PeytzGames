import type { PokerSnapshot } from './poker';

const deck = Array.from({ length: 52 }, (_, i) => i);
const hands = ['high card', 'one pair', 'two pair', 'three of a kind', 'straight',
  'flush', 'full house', 'four of a kind', 'straight flush'];
const unit = 15 ** 5;
const descending = (a: number, b: number) => b - a;

function straight(ranks: number[]) {
  const values = new Set(ranks);
  if (values.has(14)) values.add(1);
  for (let high = 14; high >= 5; high--) {
    if ([0,1,2,3,4].every(i => values.has(high - i))) return high;
  }
  return 0;
}

// Category followed by five base-15 tie breakers. Suits never break a tie.
export function score(cards: number[]) {
  const ranks = cards.map(c => c % 13 + 2).sort(descending);
  const groups = [...new Set(ranks)];
  const ofSize = (n: number) => groups.filter(r => ranks.filter(v => v === r).length >= n);
  const kickers = (...used: number[]) => groups.filter(r => !used.includes(r));
  function pack(category: number, ...values: number[]) {
    let value = category;
    for (let i = 0; i < 5; i++) value = value * 15 + (values[i] ?? 0);
    return value;
  }
  const suits: number[][] = [[], [], [], []];
  for (const c of cards) suits[Math.floor(c / 13)].push(c % 13 + 2);
  const flush = suits.find(s => s.length >= 5);
  const sf = flush && straight(flush);
  if (sf) return pack(8, sf);
  const [four] = ofSize(4);
  if (four) return pack(7, four, kickers(four)[0]);
  const [three] = ofSize(3);
  const pairs = ofSize(2);
  const house = pairs.find(r => r !== three);
  if (three && house) return pack(6, three, house);
  if (flush) return pack(5, ...flush.sort(descending));
  const run = straight(groups);
  if (run) return pack(4, run);
  if (three) return pack(3, three, ...kickers(three).slice(0, 2));
  const [a,b] = pairs;
  if (b) return pack(2, a, b, kickers(a,b)[0]);
  if (a) return pack(1, a, ...kickers(a).slice(0,3));
  return pack(0, ...groups);
}

function draw(pool: number[]) {
  const i = Math.floor(Math.random() * pool.length);
  const card = pool[i];
  pool[i] = pool[pool.length - 1];
  pool.pop();
  return card;
}

// Sample unknown cards afresh, without access to the actual deck or other hands.
function equity(hole: number[], board: number[], opponents: number) {
  const unseen = deck.filter(c => !hole.includes(c) && !board.includes(c));
  let wins = 0;
  for (let i = 0; i < 100; i++) {
    const pool = [...unseen], run = [...board];
    while (run.length < 5) run.push(draw(pool));
    const mine = score([...hole, ...run]);
    let tied = 1;
    for (let j = 0; j < opponents; j++) {
      const other = score([draw(pool), draw(pool), ...run]);
      if (other > mine) { tied = 0; break; }
      if (other === mine) tied++;
    }
    if (tied) wins += 1 / tied;
  }
  return wins / 100;
}

const names = ['You', 'Nova', 'Finn', 'Luna', 'Otto', 'Iris', 'Max', 'Zoe', 'Kai'];
const bb = 20;
const chips = 2000;
type Street = NonNullable<PokerSnapshot['game']>['street'];

export class BotTable {
  seats;
  dealer = -1;
  actor = -1;
  hand = 0;
  board: number[] = [];
  street: Street = 'showdown';
  bet = 0;
  increment = bb;
  result = '';
  awards: number[] = [];
  lastMove = '';

  constructor(count: number) {
    if (!Number.isInteger(count) || count < 1 || count >= names.length) throw Error('Invalid bot count');
    this.seats = names.slice(0, count + 1).map((nickname, seat) => ({
      seat, nickname, chips, currentBet: 0, paid: 0, folded: false, actedAt: -1, cards: [] as number[],
    }));
    this.deal();
  }

  get live() { return this.seats.filter(p => !p.folded); }
  get active() { return this.live.filter(p => p.chips > 0); }
  get pot() { return this.seats.reduce((sum,p) => sum + p.paid, 0); }
  get finished() {
    return this.street === 'showdown' && (!this.seats[0].chips || this.seats.every(p => !p.seat || !p.chips));
  }

  private after(seat: number) {
    return [...this.seats.slice(seat + 1), ...this.seats.slice(0, seat + 1)];
  }

  private pay(seat: number, target: number) {
    const p = this.seats[seat];
    const amount = Math.min(p.chips, target - p.currentBet);
    p.chips -= amount;
    p.paid += amount;
    p.currentBet += amount;
  }

  private pool: number[] = [];
  deal() {
    if (this.street !== 'showdown' || this.finished) return;
    this.hand++;
    this.awards = [];
    this.board = [];
    this.pool = [...deck];
    this.street = 'preflop';
    this.bet = this.increment = bb;
    this.result = this.lastMove = '';
    for (const p of this.seats) {
      p.folded = !p.chips;
      p.cards = p.folded ? [] : [draw(this.pool), draw(this.pool)];
      p.actedAt = -1;
      p.currentBet = p.paid = 0;
    }
    const order = this.after(this.dealer).filter(p => !p.folded);
    this.dealer = order[0].seat;
    const small = order.length === 2 ? 0 : 1;
    this.pay(order[small].seat, bb / 2);
    this.pay(order[small + 1].seat, bb);
    this.advance(order[small + 1].seat);
  }

  private advance(from: number) {
    while (this.live.length > 1) {
      const active = this.active;
      if (active.length < 2) this.bet = Math.max(...this.live.map(p => p.currentBet));
      const next = this.after(from).find(p => !p.folded && p.chips &&
        (p.currentBet < this.bet || (active.length > 1 && p.actedAt < 0)));
      if (next) { this.actor = next.seat; return; }
      if (this.board.length === 5) break;
      this.street = !this.board.length ? 'flop' : this.board.length === 3 ? 'turn' : 'river';
      do { this.board.push(draw(this.pool)); } while (this.board.length < 3);
      this.bet = 0;
      this.increment = bb;
      for (const p of this.seats) { p.currentBet = 0; p.actedAt = -1; }
      from = this.dealer;
    }
    this.settle();
  }

  private settle() {
    this.street = 'showdown';
    this.actor = -1;
    const scores = this.seats.map(p => p.folded ? -1 : score([...p.cards, ...this.board]));
    const awards = this.seats.map(() => 0);
    let prior = 0;
    // Each contribution level defines a pot. Odd chips start left of the button.
    for (const level of [...new Set(this.seats.map(p => p.paid))].sort((a,b) => a-b)) {
      const paid = this.after(this.dealer).filter(p => p.paid >= level);
      const amount = (level - prior) * paid.length;
      prior = level;
      if (paid.length === 1) { paid[0].chips += amount; paid[0].paid -= amount; continue; }
      const best = Math.max(...paid.map(p => scores[p.seat]));
      const winners = paid.filter(p => scores[p.seat] === best);
      winners.forEach((p,i) => {
        awards[p.seat] += Math.floor(amount / winners.length) + Number(i < amount % winners.length);
      });
    }
    this.awards = awards;
    this.seats.forEach(p => { p.chips += awards[p.seat]; p.currentBet = 0; });
    this.result = this.seats.filter(p => awards[p.seat]).map(p =>
      p.nickname + ' +' + awards[p.seat] + (this.live.length > 1 ? ' · ' + hands[Math.floor(scores[p.seat] / unit)] : ' · uncontested')
    ).join(' / ');
    if (this.finished) this.result += this.seats[0].chips ? ' · You won the table!' : ' · You’re out';
  }

  legal() {
    const p = this.seats[this.actor];
    const call = Math.min(this.bet - p.currentBet, p.chips);
    const maxRaise = p.currentBet + p.chips;
    const reopened = p.actedAt <= 0 || this.bet - p.actedAt >= this.increment;
    const minRaise = maxRaise > this.bet && reopened && this.active.length > 1
      ? Math.min(maxRaise, this.bet + this.increment) : 0;
    return { call, check: !call, minRaise, maxRaise };
  }

  move(action: string, amount = 0) {
    if (this.actor < 0) return;
    const p = this.seats[this.actor];
    const legal = this.legal();
    if (action === 'fold') p.folded = true;
    else if (action === 'raise' && legal.minRaise && Number.isInteger(amount) &&
      amount >= legal.minRaise && amount <= legal.maxRaise) {
      this.increment = Math.max(this.increment, amount - this.bet);
      this.bet = amount;
      this.pay(this.actor, amount);
    } else if (action === (legal.check ? 'check' : 'call')) this.pay(this.actor, this.bet);
    else throw Error('Illegal action');
    p.actedAt = this.bet;
    this.lastMove = p.nickname + ' · ' + (action === 'raise' ? 'raise to ' + amount :
      action === 'call' ? 'call ' + legal.call : action);
    this.advance(p.seat);
  }

  bot() {
    if (this.actor <= 0) return;
    const { call, minRaise, maxRaise } = this.legal();
    const strength = equity(this.seats[this.actor].cards, this.board, this.live.length - 1);
    const edge = strength - 1 / this.live.length;
    const odds = call / (this.pot + call);
    const bluff = Math.random() < .045 && call <= bb;
    if (minRaise && (bluff || (edge > .13 && strength > odds && Math.random() < .58))) {
      const size = Math.round((this.pot + call) * (.4 + Math.random() * .4));
      this.move('raise', Math.min(maxRaise, Math.max(minRaise, this.bet + size)));
    } else if (call && strength + Math.random() * .1 < odds + .06) this.move('fold');
    else this.move(call ? 'call' : 'check');
  }

  snapshot(): PokerSnapshot {
    const show = this.street === 'showdown';
    const players = this.seats.map(p => ({
      id: String(p.seat), seat: p.seat, nickname: p.nickname, chips: p.chips,
      currentBet: p.currentBet, folded: p.folded, allIn: !show && !p.folded && !p.chips,
      ready: true, isHost: !p.seat, isSpectator: false, connected: true, eliminated: !p.cards.length,
      holeCards: !p.seat || (show && !p.folded && this.live.length > 1) ? [...p.cards] : [],
    }));
    return {
      lobby: { id: 'solo', name: 'Bot table', code: '', gameNumber: 1,
        status: this.finished ? 'finished' : 'playing',
        settings: { maxPlayers: players.length, startingChips: chips, smallBlind: bb/2,
          bigBlind: bb, turnTimer: 0, blindIncreaseMinutes: null, spectatorsAllowed: false } },
      players, me: players[0], messages: [], spectators: [],
      game: { handNumber: this.hand, street: this.street, board: [...this.board], pot: this.pot,
        dealerSeat: this.dealer, actorSeat: show ? null : this.actor, currentBet: this.bet,
        minRaise: this.increment, deadline: null, lastResult: this.result || null,
        legalActions: this.actor === 0 ? this.legal() : {} },
    };
  }
}

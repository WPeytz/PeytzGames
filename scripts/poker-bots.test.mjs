// Run with Node 24+ using node --test scripts/poker-bots.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { BotTable, score } from '../src/lib/pokerBots.ts';

test('wheel, higher straight, flush, two trips and straight flush', () => {
  const values = [
    [12, 0, 14, 28, 42],
    [0, 14, 28, 42, 4],
    [0, 2, 4, 6, 8],
    [12, 25, 38, 11, 24, 37, 1],
    [8, 9, 10, 11, 12],
  ].map(score);
  assert.ok(values.every((v,i) => !i || v > values[i-1]));
  assert.equal(values[3], score([12,25,38,11,24]));
  assert.equal(score([0,1,2,3,4,20,21]), score([0,1,2,3,4,35,36]));
});

test('heads-up button acts first preflop and last after the flop', () => {
  const t = new BotTable(1);
  assert.equal(t.actor, 0);
  assert.equal(t.snapshot().players[1].holeCards.length, 0);
  t.move('call');
  t.move('check');
  assert.equal(t.actor, 1);
  assert.equal(t.street, 'flop');
  t.move('raise', 20);
  t.move('fold');
  assert.equal(t.snapshot().players[1].holeCards.length, 0);
  t.deal();
  assert.equal(t.actor, 1);
});

test('short all-in does not reopen a full raise', () => {
  const t = new BotTable(2);
  t.seats[2].chips = 100;
  t.move('raise', 100);
  t.move('call');
  t.move('raise', 120);
  assert.equal(t.legal().minRaise, 0);
});

test('split main pot, side pot and unmatched chips', () => {
  const t = new BotTable(2);
  t.seats[0].chips = 400;
  t.seats[1].chips = 190;
  t.seats[2].chips = 80;
  // Force a Broadway tie for the two shorter stacks.
  t.pool = [8, 22, 36, 50, 0];
  t.seats.forEach((p,i) => { p.cards = [[3,4], [25,2], [12,1]][i]; });
  t.move('raise', 400);
  t.move('call');
  t.move('call');
  assert.equal(t.street, 'showdown');
  assert.deepEqual(t.seats.map(p => p.chips), [200,350,150]);
});

test('bots complete hands across all table sizes and conserve chips', () => {
  for (let n = 1; n <= 8; n++) {
    const t = new BotTable(n);
    for (let i = 0; i < 10 && !t.finished; i++) {
      t.deal();
      let actions = 0;
      while (t.actor >= 0) {
        assert.ok(++actions < 500);
        if (t.actor) t.bot();
        else t.move(t.legal().call ? 'call' : 'check');
      }
      assert.equal(t.seats.reduce((sum,p) => sum + p.chips, 0), 2000 * (n+1));
    }
  }
});

test('eight bots get unique seats and cards, with a rotating button', () => {
  assert.throws(() => new BotTable(9));
  const table = new BotTable(8);
  assert.equal(new Set(table.seats.map(p => p.nickname)).size, 9);
  for (let seat = 0; seat < 9; seat++) {
    assert.equal(table.dealer, seat);
    assert.equal(table.actor, (seat + 3) % 9);
    assert.equal(new Set(table.seats.flatMap(p => p.cards)).size, 18);
    while (table.actor >= 0) table.move('fold');
    table.deal();
  }
  assert.equal(table.dealer, 0);
});

/*
 * Run with:  node --test tests/model.test.js   (or: npm test)
 * (Node 18+; uses only the built-in test runner.)
 */
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const M = require('../js/model');
const FIGHTERS = require('../data/fighters');
const EVENTS = require('../data/events');

const close = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) < eps, `${a} !~ ${b}`);

/* ------------------------------ odds ------------------------------ */

test('American odds convert to implied probability', () => {
  close(M.americanToImplied(-200), 2 / 3);
  close(M.americanToImplied(150), 0.4);
  close(M.americanToImplied(100), 0.5);
  assert.equal(M.americanToImplied(0), null);
  assert.equal(M.americanToImplied(50), null, 'values between -100 and 100 are not valid moneylines');
});

test('decimal <-> American conversion', () => {
  assert.equal(M.decimalToAmerican(2.8), 180);
  assert.equal(M.decimalToAmerican(1.45), -222);
  assert.equal(M.probToAmerican(0.5), -100);
  assert.equal(M.probToAmerican(0.25), 300);
});

test('no-vig market probabilities sum to 1 and keep the favourite', () => {
  const m = M.marketProb({ a: -243, b: 203 });
  close(m.a + m.b, 1);
  assert.ok(m.a > 0.65 && m.a < 0.72);
  assert.ok(m.overround > 0);
  assert.equal(M.marketProb(null), null);
});

/* ------------------------------ helpers ------------------------------ */

test('dates parse with precision', () => {
  assert.equal(M.parseDate('2026-11-14').precision, 'day');
  assert.equal(M.parseDate('2026-11').precision, 'month');
  assert.equal(M.parseDate('2026').precision, 'year');
  assert.equal(M.parseDate('2026-13-01'), null);
  assert.equal(M.parseDate('soon'), null);
});

test('layoff penalty is zero inside a normal camp window and grows after a year', () => {
  assert.equal(M.layoffPenalty(120), 0);
  assert.equal(M.layoffPenalty(365), 0);
  assert.ok(M.layoffPenalty(500) > 0);
  assert.ok(M.layoffPenalty(1250) > M.layoffPenalty(600));
  assert.ok(M.layoffPenalty(20) > 0, 'very quick turnarounds get a small penalty');
});

test('age penalty is zero at peak and accelerates after it', () => {
  assert.equal(M.agePenalty(28, 'LW'), 0);
  const p2 = M.agePenalty(33, 'LW'), p4 = M.agePenalty(35, 'LW'), p8 = M.agePenalty(39, 'LW');
  assert.ok(p2 > 0 && p4 > p2 && p8 > p4);
  assert.ok(p8 - p4 > p4 - 0, 'convex: later years cost more');
  assert.equal(M.agePenalty(null, 'LW'), null);
});

test('round distribution sums to 1 and front-loads KOs', () => {
  [3, 5].forEach((r) => {
    const ko = M.roundDist('ko', r), sub = M.roundDist('sub', r);
    close(ko.reduce((s, v) => s + v, 0), 1);
    close(sub.reduce((s, v) => s + v, 0), 1);
    assert.ok(ko[0] > sub[0]);
  });
});

/* ------------------------------ prediction ------------------------------ */

const allBouts = EVENTS.flatMap((e) => e.bouts.map((b) => ({ e, b })));

test('every bout produces finite, bounded probabilities', () => {
  allBouts.forEach(({ e, b }) => {
    const p = M.predictBout(b, FIGHTERS, e.date);
    assert.ok(Number.isFinite(p.pA), b.id);
    close(p.pA + p.pB, 1);
    assert.ok(p.pA >= 0.05 && p.pA <= 0.95, b.id + ' within caps');
    const outSum = p.outcomes.reduce((s, o) => s + o.p, 0);
    close(outSum, 1, 1e-9);
    close(p.pFinish + p.pDistance, 1, 1e-9);
    const roundSum = p.finishByRound.reduce((s, v) => s + v, 0);
    close(roundSum, p.pFinish, 1e-9);
    assert.equal(p.finishByRound.length, b.rounds);
    Object.values(p.angles).forEach((a) => assert.ok(Number.isFinite(a.d), b.id + ' angle finite'));
  });
});

test('swapping corners mirrors the probability (no red-corner bias)', () => {
  allBouts.forEach(({ e, b }) => {
    const swapped = Object.assign({}, b, { a: b.b, b: b.a, odds: b.odds ? { a: b.odds.b, b: b.odds.a } : null });
    const p1 = M.predictBout(b, FIGHTERS, e.date);
    const p2 = M.predictBout(swapped, FIGHTERS, e.date);
    close(p1.pA, p2.pB, 1e-9);
  });
});

test('predictions are deterministic', () => {
  const e = EVENTS[0];
  const a = M.predictEvent(e, FIGHTERS).map((p) => p.pA);
  const b = M.predictEvent(e, FIGHTERS).map((p) => p.pA);
  assert.deepEqual(a, b);
});

test('all weights at zero gives a 50/50 fight', () => {
  const zero = Object.fromEntries(M.ANGLES.map((a) => [a.key, 0]));
  const e = EVENTS[0];
  M.predictEvent(e, FIGHTERS, { weights: zero }).forEach((p) => close(p.pA, 0.5));
});

test('market weight 1 reproduces the no-vig market (inside the caps)', () => {
  const e = EVENTS[0];
  M.predictEvent(e, FIGHTERS, { marketWeight: 1 }).forEach((p) => {
    if (!p.market) return;
    close(p.pA, Math.min(0.95, Math.max(0.05, p.market.a)), 1e-6);
  });
});

test('data-quality shrink never makes a pick more extreme', () => {
  allBouts.forEach(({ e, b }) => {
    const on = M.predictBout(b, FIGHTERS, e.date, { qualityShrink: true });
    const off = M.predictBout(b, FIGHTERS, e.date, { qualityShrink: false });
    assert.ok(Math.abs(on.pA - 0.5) <= Math.abs(off.pA - 0.5) + 1e-12, b.id);
  });
});

test('a fighter with no data at all still gets a valid prediction', () => {
  const ghost = { name: 'Ghost', record: { w: 0, l: 0, d: 0, nc: 0 }, ufc: null, winMethods: null, lossMethods: null, recent: [], quality: 'low' };
  const fighters = Object.assign({}, FIGHTERS, { ghost });
  const p = M.predictBout({ id: 't', a: 'ghost', b: 'gane', division: 'HW', rounds: 3 }, fighters, '2026-11-14');
  assert.ok(Number.isFinite(p.pA));
  assert.ok(p.pA < 0.5);
});

test('unknown fighter id throws a clear error', () => {
  assert.throws(() => M.predictBout({ id: 'x', a: 'nobody', b: 'gane', division: 'HW', rounds: 3 }, FIGHTERS, '2026-11-14'), /nobody/);
});

/* ------------------------------ card + scorecard ------------------------------ */

test('card analysis summarises a segment', () => {
  const e = EVENTS[0];
  const main = M.predictEvent(e, FIGHTERS).filter((p) => p.bout.segment === 'main');
  const c = M.analyzeCard(main);
  assert.equal(c.count, main.length);
  assert.ok(c.allPicksHit > 0 && c.allPicksHit < 1);
  assert.ok(c.expectedFinishes > 0 && c.expectedFinishes < main.length);
  assert.ok(c.strongest.pick.p >= c.closest.pick.p);
});

test('scorecard grades hits, misses and Brier correctly', () => {
  const e = EVENTS[0];
  const preds = M.predictEvent(e, FIGHTERS);
  const p0 = preds[0], p1 = preds[1];
  const results = {};
  results[p0.bout.id] = { winner: p0.pick.who, method: p0.pick.method.toUpperCase() };
  results[p1.bout.id] = { winner: p1.pick.who === 'a' ? 'b' : 'a', method: 'DEC' };
  const sc = M.scorecard(preds, results);
  assert.equal(sc.graded, 2);
  assert.equal(sc.modelHits, 1);
  close(sc.modelAccuracy, 0.5);
  const yA0 = p0.pick.who === 'a' ? 1 : 0, yA1 = p1.pick.who === 'a' ? 0 : 1;
  close(sc.brierModel, ((p0.pA - yA0) ** 2 + (p1.pA - yA1) ** 2) / 2);
  assert.equal(sc.methodHits, 1);
});

/* ------------------------------ data integrity ------------------------------ */

test('every bout references known fighters, divisions and valid odds', () => {
  const ids = new Set();
  EVENTS.forEach((e) => {
    assert.ok(M.parseDate(e.date), e.id + ' date');
    e.bouts.forEach((b) => {
      assert.ok(!ids.has(b.id), 'duplicate bout id ' + b.id);
      ids.add(b.id);
      assert.ok(FIGHTERS[b.a], b.id + ' missing ' + b.a);
      assert.ok(FIGHTERS[b.b], b.id + ' missing ' + b.b);
      assert.notEqual(b.a, b.b);
      assert.ok(M.DIVISIONS[b.division], b.id + ' division');
      assert.ok(b.rounds === 3 || b.rounds === 5, b.id + ' rounds');
      assert.ok(e.segments[b.segment], b.id + ' segment');
      if (b.odds) assert.ok(M.marketProb(b.odds), b.id + ' odds');
    });
  });
});

test('fighter records are internally consistent', () => {
  Object.entries(FIGHTERS).forEach(([id, f]) => {
    const r = f.record;
    assert.ok(r && [r.w, r.l].every(Number.isInteger), id + ' record');
    if (f.winMethods) assert.equal(f.winMethods.ko + f.winMethods.sub + f.winMethods.dec, r.w, id + ' win methods sum to wins');
    if (f.lossMethods) assert.equal(f.lossMethods.ko + f.lossMethods.sub + f.lossMethods.dec, r.l, id + ' loss methods sum to losses');
    if (f.ufc) {
      assert.ok(f.ufc.w <= r.w && f.ufc.l <= r.l, id + ' UFC record within career');
    }
    const recW = (f.recent || []).filter((x) => x.res === 'W').length;
    const recL = (f.recent || []).filter((x) => x.res === 'L').length;
    assert.ok(recW <= r.w && recL <= r.l, id + ' recent results within record');
    assert.ok(['high', 'medium', 'low'].includes(f.quality), id + ' quality');
    (f.recent || []).forEach((x, i) => {
      assert.ok(M.parseDate(x.date), id + ' recent[' + i + '] date');
      assert.ok(['W', 'L', 'D', 'NC', '?'].includes(x.res), id + ' recent[' + i + '] res');
      assert.ok(['KO', 'SUB', 'DEC', 'NC', 'UNK'].includes(x.method), id + ' recent[' + i + '] method');
      if (i > 0) {
        const prev = M.parseDate(f.recent[i - 1].date).date, cur = M.parseDate(x.date).date;
        // Year-only dates sit mid-year, so allow a little slack for them.
        assert.ok(cur <= prev || x.date.length === 4 || f.recent[i - 1].date.length === 4, id + ' recent fights are newest first');
      }
    });
    if (f.age != null) assert.ok(f.age > 17 && f.age < 50, id + ' age');
    if (f.reachIn != null) assert.ok(f.reachIn > 55 && f.reachIn < 90, id + ' reach');
  });
});

test('no fighter is booked twice on the same event', () => {
  EVENTS.forEach((e) => {
    const seen = new Set();
    e.bouts.forEach((b) => {
      [b.a, b.b].forEach((id) => { assert.ok(!seen.has(id), e.id + ': ' + id + ' booked twice'); seen.add(id); });
    });
  });
});

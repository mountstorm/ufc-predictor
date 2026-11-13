#!/usr/bin/env node
/*
 * Command-line predictions.
 *
 *   node cli.js                         list events
 *   node cli.js ufc334                  full card
 *   node cli.js ufc334 main             one segment: main | prelims | early
 *   node cli.js ufc334 --angles         include the per-angle breakdown
 *   node cli.js ufc334 --market 0.3     blend 30% market odds into the model
 *   node cli.js ufc334 --json           machine-readable output
 *   node cli.js ufc334 --csv > picks.csv
 */
'use strict';

const Model = require('./js/model');
const FIGHTERS = require('./data/fighters');
const EVENTS = require('./data/events');

const args = process.argv.slice(2);
const flags = new Set(args.filter(a => a.startsWith('--')));
const positional = args.filter((a, i) => !a.startsWith('--') && !(args[i - 1] === '--market'));
const mIdx = args.indexOf('--market');
const marketWeight = mIdx >= 0 ? Math.max(0, Math.min(1, parseFloat(args[mIdx + 1]) || 0)) : 0;

const pct = (x) => (x == null ? '  -  ' : (x * 100).toFixed(0).padStart(3) + '%');
const pad = (s, n) => String(s).length > n ? String(s).slice(0, n - 1) + '…' : String(s).padEnd(n);

if (!positional.length) {
  console.log('Events:');
  EVENTS.forEach(e => console.log('  ' + pad(e.id, 10) + ' ' + e.date + '  ' + e.name + ' (' + e.bouts.length + ' bouts)'));
  console.log('\nUsage: node cli.js <eventId> [main|prelims|early] [--angles] [--market 0.3] [--json|--csv]');
  process.exit(0);
}

const event = EVENTS.find(e => e.id === positional[0] || e.short.toLowerCase().replace(/\s+/g, '') === positional[0].toLowerCase());
if (!event) {
  console.error('Unknown event "' + positional[0] + '". Run `node cli.js` to list events.');
  process.exit(1);
}
const segment = positional[1] || null;
if (segment && !event.segments[segment]) {
  console.error('Unknown segment "' + segment + '". Options: ' + Object.keys(event.segments).join(', '));
  process.exit(1);
}

const preds = Model.predictEvent(event, FIGHTERS, { marketWeight })
  .filter(p => !segment || p.bout.segment === segment);

if (flags.has('--json')) {
  console.log(JSON.stringify(preds.map(p => ({
    bout: p.bout.id, segment: p.bout.segment, division: p.bout.division, rounds: p.bout.rounds,
    fighterA: p.A.name, fighterB: p.B.name,
    probA: +p.pA.toFixed(4), probB: +p.pB.toFixed(4),
    marketA: p.market ? +p.market.a.toFixed(4) : null,
    pick: p.pick.fighter.name, pickProb: +p.pick.p.toFixed(4), method: p.pick.method, round: p.pick.round,
    confidence: p.confidence, dataQuality: p.dataQuality,
    pFinish: +p.pFinish.toFixed(4), pDistance: +p.pDistance.toFixed(4),
    angles: Object.fromEntries(Object.entries(p.angles).map(([k, a]) => [k, { d: +a.d.toFixed(4), available: a.available, contrib: +(a.contrib || 0).toFixed(4) }]))
  })), null, 2));
  process.exit(0);
}

if (flags.has('--csv')) {
  console.log('bout,segment,fighter_a,fighter_b,prob_a,prob_b,market_a,pick,pick_prob,method,round,finish_prob,data_quality');
  preds.forEach(p => console.log([
    p.bout.id, p.bout.segment, '"' + p.A.name + '"', '"' + p.B.name + '"', p.pA.toFixed(3), p.pB.toFixed(3),
    p.market ? p.market.a.toFixed(3) : '', '"' + p.pick.fighter.name + '"', p.pick.p.toFixed(3),
    p.pick.method, p.pick.round || '', p.pFinish.toFixed(3), p.dataQuality
  ].join(',')));
  process.exit(0);
}

console.log('\n' + event.name + ' — ' + event.date + ' — ' + event.venue);
console.log('Model' + (marketWeight ? ' (blended ' + Math.round(marketWeight * 100) + '% with market)' : ' (pure stats, market shown for comparison)') + '\n');

Object.keys(event.segments).forEach(seg => {
  const rows = preds.filter(p => p.bout.segment === seg);
  if (!rows.length) return;
  console.log('== ' + event.segments[seg].label.toUpperCase() + ' (' + event.segments[seg].time + ') ==');
  console.log(pad('Bout', 40) + pad('Pick', 22) + ' Model  Mkt   Edge  ' + pad('Method', 13) + 'Finish  Data');
  rows.forEach(p => {
    const edge = p.market ? (p.pick.who === 'a' ? p.edgeA : -p.edgeA) : null;
    const mk = p.market ? (p.pick.who === 'a' ? p.market.a : p.market.b) : null;
    console.log(
      pad(p.A.name + ' vs ' + p.B.name, 40) +
      pad(p.pick.fighter.name, 22) + ' ' + pct(p.pick.p) + '  ' + pct(mk) + ' ' +
      (edge == null ? '   -  ' : ((edge >= 0 ? '+' : '') + (edge * 100).toFixed(0) + 'pp').padStart(6)) + '  ' +
      pad(Model.METHOD_LABEL[p.pick.method] + (p.pick.round ? ' R' + p.pick.round : ''), 13) +
      pct(p.pFinish) + '   ' + p.dataQuality
    );
    if (flags.has('--angles')) {
      Model.ANGLES.forEach(a => {
        const ang = p.angles[a.key];
        if (!ang.available) { console.log('      ' + pad(a.label, 20) + ' n/a'); return; }
        const toward = ang.d === 0 ? 'even' : (ang.d > 0 ? p.A.name : p.B.name);
        console.log('      ' + pad(a.label, 20) + ' ' + ((ang.contrib >= 0 ? '+' : '') + (ang.contrib * 100).toFixed(1) + 'pp').padStart(8) +
          ' to A   leans ' + toward + (ang.partial ? ' (partial data)' : ''));
      });
    }
  });
  const card = Model.analyzeCard(rows);
  console.log('   Strongest: ' + card.strongest.pick.fighter.name + ' (' + pct(card.strongest.pick.p).trim() + ')' +
    ' | Closest: ' + card.closest.A.name + ' vs ' + card.closest.B.name +
    ' | Exp. finishes: ' + card.expectedFinishes.toFixed(1) + '/' + card.count +
    ' | All picks hit: ' + (card.allPicksHit * 100).toFixed(1) + '%\n');
});
console.log('Not betting advice. Data as of ' + event.dataAsOf + '; card and odds can change.');

/*
 * Fight prediction engine.
 *
 * Deterministic and transparent: every probability is built from a handful of
 * "angles" computed only from the fighters' recorded results and measurables.
 * Betting odds are NOT part of the model by default - they are shown as a
 * separate "market" angle and can be blended in with the marketWeight option.
 *
 * Works in the browser (window.UFCModel) and in Node (require('./js/model')).
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.UFCModel = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /* ------------------------------------------------------------------ *
   * Constants
   * ------------------------------------------------------------------ */

  // Approximate long-run UFC finish rates by division (rounded, for priors only).
  const DIVISIONS = {
    HW:   { name: 'Heavyweight',          lbs: 265, peakAge: 34, base: { ko: 0.46, sub: 0.16, dec: 0.38 } },
    LHW:  { name: 'Light Heavyweight',    lbs: 205, peakAge: 33, base: { ko: 0.41, sub: 0.16, dec: 0.43 } },
    MW:   { name: 'Middleweight',         lbs: 185, peakAge: 32, base: { ko: 0.35, sub: 0.18, dec: 0.47 } },
    WW:   { name: 'Welterweight',         lbs: 170, peakAge: 32, base: { ko: 0.30, sub: 0.18, dec: 0.52 } },
    LW:   { name: 'Lightweight',          lbs: 155, peakAge: 31, base: { ko: 0.27, sub: 0.21, dec: 0.52 } },
    FW:   { name: 'Featherweight',        lbs: 145, peakAge: 30, base: { ko: 0.26, sub: 0.17, dec: 0.57 } },
    BW:   { name: 'Bantamweight',         lbs: 135, peakAge: 30, base: { ko: 0.24, sub: 0.17, dec: 0.59 } },
    FLW:  { name: 'Flyweight',            lbs: 125, peakAge: 30, base: { ko: 0.20, sub: 0.20, dec: 0.60 } },
    WBW:  { name: "Women's Bantamweight", lbs: 135, peakAge: 32, base: { ko: 0.20, sub: 0.18, dec: 0.62 } },
    WFLW: { name: "Women's Flyweight",    lbs: 125, peakAge: 32, base: { ko: 0.14, sub: 0.17, dec: 0.69 } },
    WSW:  { name: "Women's Strawweight",  lbs: 115, peakAge: 32, base: { ko: 0.10, sub: 0.20, dec: 0.70 } }
  };

  const ANGLES = [
    { key: 'record',      label: 'Record Quality',    short: 'Record',      weight: 0.8,
      desc: 'Career record with regional (non-UFC) wins discounted to 35% and regional losses kept at 80%, smoothed so short records are not over-trusted.' },
    { key: 'form',        label: 'Recent Form',       short: 'Form',        weight: 1.0,
      desc: 'Last five verified results, most recent weighted highest. Finishes count extra; wins over ranked opponents / in title fights count more, losses to them count less.' },
    { key: 'competition', label: 'Competition Level', short: 'Level',       weight: 1.0,
      desc: 'Current ranking (champion > #1 > ... > unranked), UFC experience (log of UFC fights), title-fight experience and ranked wins among recent fights.' },
    { key: 'physical',    label: 'Physical',          short: 'Physical',    weight: 0.8,
      desc: 'Reach and height difference, age past the division\'s typical peak, and a small southpaw edge versus orthodox.' },
    { key: 'activity',    label: 'Activity / Layoff', short: 'Activity',    weight: 1.0,
      desc: 'Days since last fight: no penalty from ~5 weeks to 12 months, rising penalty for long layoffs, small penalty for very quick turnarounds and short-notice bookings.' },
    { key: 'style',       label: 'Finishing Matchup', short: 'Finishing',   weight: 0.7,
      desc: 'Each fighter\'s KO and submission win rate against the opponent\'s rate of being KO\'d / submitted. Falls back to division averages when methods are unknown.' }
  ];

  const DEFAULT_OPTIONS = {
    weights: ANGLES.reduce(function (o, a) { o[a.key] = a.weight; return o; }, {}),
    marketWeight: 0,        // 0 = pure model, 1 = pure market
    qualityShrink: true,    // pull predictions toward 50% when data is thin
    maxProb: 0.95
  };

  const QUALITY_FACTOR = { high: 1.0, medium: 0.9, low: 0.75 };

  const FORM_WEIGHTS = [1.0, 0.8, 0.6, 0.45, 0.3];
  const LVL_WIN = { title: 1.5, ranked: 1.3, ufc: 1.0, regional: 0.6 };
  const LVL_LOSS = { title: 0.6, ranked: 0.8, ufc: 1.0, regional: 1.2 };

  /* ------------------------------------------------------------------ *
   * Small helpers
   * ------------------------------------------------------------------ */

  function clamp(x, lo, hi) { return Math.max(lo, Math.min(hi, x)); }
  function sigmoid(x) { return 1 / (1 + Math.exp(-x)); }
  function logit(p) { p = clamp(p, 1e-6, 1 - 1e-6); return Math.log(p / (1 - p)); }
  function round(x, d) { const m = Math.pow(10, d || 0); return Math.round(x * m) / m; }
  function isNum(x) { return typeof x === 'number' && isFinite(x); }

  function parseDate(s) {
    if (!s || typeof s !== 'string') return null;
    const m = /^(\d{4})(?:-(\d{2}))?(?:-(\d{2}))?$/.exec(s.trim());
    if (!m) return null;
    const y = +m[1], mo = m[2] ? +m[2] : null, d = m[3] ? +m[3] : null;
    if (mo !== null && (mo < 1 || mo > 12)) return null;
    if (d !== null && (d < 1 || d > 31)) return null;
    return {
      date: new Date(Date.UTC(y, (mo || 7) - 1, d || (mo ? 15 : 1))),
      precision: d ? 'day' : (mo ? 'month' : 'year')
    };
  }

  function daysBetween(a, b) { return Math.round((b.getTime() - a.getTime()) / 86400000); }

  function isFinish(method) { return method === 'KO' || method === 'SUB'; }

  function totalFights(rec) {
    if (!rec) return 0;
    return (rec.w || 0) + (rec.l || 0) + (rec.d || 0);
  }

  /* ------------------------------------------------------------------ *
   * Odds
   * ------------------------------------------------------------------ */

  function americanToImplied(odds) {
    const o = Number(odds);
    if (!isFinite(o) || o === 0 || (o > -100 && o < 100)) return null;
    return o < 0 ? -o / (-o + 100) : 100 / (o + 100);
  }

  function decimalToAmerican(dec) {
    const d = Number(dec);
    if (!isFinite(d) || d <= 1) return null;
    return d >= 2 ? Math.round((d - 1) * 100) : Math.round(-100 / (d - 1));
  }

  function probToAmerican(p) {
    if (!isNum(p) || p <= 0 || p >= 1) return null;
    return p >= 0.5 ? -Math.round((100 * p) / (1 - p)) : Math.round((100 * (1 - p)) / p);
  }

  function formatAmerican(o) {
    if (!isNum(o)) return '-';
    return o > 0 ? '+' + o : String(o);
  }

  /** No-vig probabilities from a two-way moneyline. */
  function marketProb(odds) {
    if (!odds || odds.a == null || odds.b == null) return null;
    const ia = americanToImplied(odds.a), ib = americanToImplied(odds.b);
    if (ia == null || ib == null) return null;
    return { a: ia / (ia + ib), b: ib / (ia + ib), overround: ia + ib - 1 };
  }

  /* ------------------------------------------------------------------ *
   * Fighter-level features
   * ------------------------------------------------------------------ */

  function lastFight(f) {
    const list = f.recent || [];
    for (let i = 0; i < list.length; i++) {
      const pd = parseDate(list[i].date);
      if (pd) return { fight: list[i], parsed: pd };
    }
    return null;
  }

  function daysOff(f, eventDate) {
    const lf = lastFight(f);
    if (!lf || !eventDate) return null;
    const ev = parseDate(eventDate);
    if (!ev) return null;
    return { days: daysBetween(lf.parsed.date, ev.date), precision: lf.parsed.precision };
  }

  function recordQuality(f) {
    const r = f.record, u = f.ufc;
    let effW, effL;
    if (u) {
      const nw = Math.max(0, r.w - u.w), nl = Math.max(0, r.l - u.l);
      effW = u.w + 0.35 * nw;
      effL = u.l + 0.8 * nl;
    } else {
      effW = r.w;
      effL = r.l;
    }
    return (effW + 1.5) / (effW + effL + 3);
  }

  function formScore(f) {
    const fights = (f.recent || []).filter(function (x) {
      return x.res === 'W' || x.res === 'L' || x.res === 'D';
    }).slice(0, 5);
    if (!fights.length) {
      if (isNum(f.streak)) {
        return { score: clamp(f.streak * 0.22, -0.9, 0.9) * 0.6, n: 0, fromStreak: true };
      }
      return null;
    }
    let s = 0, ws = 0;
    fights.forEach(function (x, i) {
      const w = FORM_WEIGHTS[i];
      const lvl = x.lvl || 'ufc';
      let v = 0;
      if (x.res === 'W') v = (isFinish(x.method) ? 1.3 : 1.0) * (LVL_WIN[lvl] || 1);
      else if (x.res === 'L') v = -(isFinish(x.method) ? 1.3 : 1.0) * (LVL_LOSS[lvl] || 1);
      s += w * v;
      ws += w;
    });
    const n = fights.length;
    // Shrink small samples: one known fight says much less than five.
    return { score: (s / ws) * (n / (n + 3)), n: n, fromStreak: false };
  }

  function currentStreak(f) {
    const list = (f.recent || []).filter(function (x) { return x.res === 'W' || x.res === 'L'; });
    if (!list.length) return isNum(f.streak) ? f.streak : 0;
    const first = list[0].res;
    let n = 0;
    for (let i = 0; i < list.length && list[i].res === first; i++) n++;
    return first === 'W' ? n : -n;
  }

  function rankScore(f) {
    if (f.rank === 'C') return 1.0;
    if (isNum(f.rank)) return 0.9 - (clamp(f.rank, 1, 15) - 1) * 0.045;
    if (f.formerChamp) return 0.8;
    return 0;
  }

  function ufcExperience(f) {
    if (f.ufc) return totalFights(f.ufc) + (f.ufc.nc || 0);
    // Unknown UFC split: assume ~60% of a long career came in the UFC.
    return Math.round(totalFights(f.record) * 0.6);
  }

  function rankedWins(f) {
    return (f.recent || []).slice(0, 5).filter(function (x) {
      return x.res === 'W' && (x.lvl === 'ranked' || x.lvl === 'title');
    }).length;
  }

  function agePenalty(age, division) {
    if (!isNum(age)) return null;
    const peak = (DIVISIONS[division] || DIVISIONS.LW).peakAge;
    const x = Math.max(0, age - peak);
    // Convex: the decline accelerates the further past peak a fighter is.
    return 0.05 * x + 0.004 * x * x;
  }

  function layoffPenalty(days) {
    if (!isNum(days)) return null;
    if (days < 35) return 0.12;
    if (days <= 365) return 0;
    if (days <= 540) return 0.15;
    if (days <= 900) return 0.30;
    return Math.min(0.6, 0.45 + ((days - 900) / 365) * 0.05);
  }

  function methodRates(f, division) {
    const total = Math.max(1, totalFights(f.record));
    const base = (DIVISIONS[division] || DIVISIONS.LW).base;
    const out = { known: true };
    if (f.winMethods) {
      out.koW = f.winMethods.ko / total;
      out.subW = f.winMethods.sub / total;
      out.decW = f.winMethods.dec / total;
    } else {
      const wr = f.record.w / total;
      out.koW = wr * base.ko; out.subW = wr * base.sub; out.decW = wr * base.dec;
      out.known = false;
    }
    if (f.lossMethods) {
      out.koL = f.lossMethods.ko / total;
      out.subL = f.lossMethods.sub / total;
      out.decL = f.lossMethods.dec / total;
    } else {
      const lr = f.record.l / total;
      out.koL = lr * base.ko; out.subL = lr * base.sub; out.decL = lr * base.dec;
      out.known = false;
    }
    return out;
  }

  function normMix(m) {
    const s = (m.ko || 0) + (m.sub || 0) + (m.dec || 0);
    if (s <= 0) return null;
    return { ko: m.ko / s, sub: m.sub / s, dec: m.dec / s };
  }

  /* ------------------------------------------------------------------ *
   * Angles. Each returns { d, available, partial, text, a, b }
   * d > 0 favours fighter A (in logit units).
   * ------------------------------------------------------------------ */

  function angleRecord(A, B) {
    const qa = recordQuality(A), qb = recordQuality(B);
    const d = (logit(qa) - logit(qb)) * 0.8;
    return {
      d: d, available: true, partial: !A.ufc || !B.ufc,
      a: round(qa * 100, 0) + '% adj. win rate', b: round(qb * 100, 0) + '% adj. win rate',
      text: recStr(A.record) + (A.ufc ? ' (UFC ' + recStr(A.ufc) + ')' : '') + ' vs ' +
            recStr(B.record) + (B.ufc ? ' (UFC ' + recStr(B.ufc) + ')' : '')
    };
  }

  function angleForm(A, B) {
    const fa = formScore(A), fb = formScore(B);
    if (!fa && !fb) return { d: 0, available: false, text: 'No verified recent results for either fighter.' };
    const sa = fa ? fa.score : 0, sb = fb ? fb.score : 0;
    const sta = currentStreak(A), stb = currentStreak(B);
    return {
      d: sa - sb, available: true, partial: !fa || !fb || (fa && fa.n < 3) || (fb && fb.n < 3),
      a: streakStr(sta) + (fa ? ' · score ' + round(sa, 2) : ' · no data'),
      b: streakStr(stb) + (fb ? ' · score ' + round(sb, 2) : ' · no data'),
      text: 'Based on ' + (fa ? fa.n : 0) + ' vs ' + (fb ? fb.n : 0) + ' verified recent fights' +
            ((fa && fa.fromStreak) || (fb && fb.fromStreak) ? ' (streak only for one side)' : '') + '.'
    };
  }

  function angleCompetition(A, B) {
    const ra = rankScore(A), rb = rankScore(B);
    const ea = Math.log1p(ufcExperience(A)), eb = Math.log1p(ufcExperience(B));
    const ta = A.titleExp ? 1 : 0, tb = B.titleExp ? 1 : 0;
    const wa = rankedWins(A), wb = rankedWins(B);
    const d = (ra - rb) * 1.0 + (ea - eb) * 0.2 + (ta - tb) * 0.15 + clamp(wa - wb, -3, 3) * 0.05;
    return {
      d: d, available: true, partial: !A.ufc || !B.ufc,
      a: rankStr(A) + ' · ' + ufcExperience(A) + ' UFC fights' + (ta ? ' · title exp.' : ''),
      b: rankStr(B) + ' · ' + ufcExperience(B) + ' UFC fights' + (tb ? ' · title exp.' : ''),
      text: 'Ranked/title wins in last five: ' + wa + ' vs ' + wb + '.'
    };
  }

  function anglePhysical(A, B, bout) {
    let d = 0, parts = [], have = 0;
    if (isNum(A.reachIn) && isNum(B.reachIn)) {
      const r = A.reachIn - B.reachIn;
      d += clamp(r, -8, 8) * 0.03; have++;
      parts.push('reach ' + signed(r) + '"');
    }
    if (isNum(A.heightIn) && isNum(B.heightIn)) {
      const h = A.heightIn - B.heightIn;
      d += clamp(h, -6, 6) * 0.015; have++;
      parts.push('height ' + signed(h) + '"');
    }
    const pa = agePenalty(A.age, bout.division), pb = agePenalty(B.age, bout.division);
    if (pa != null && pb != null) {
      d += pb - pa; have++;
      parts.push('age ' + A.age + ' vs ' + B.age);
    } else if (pa != null || pb != null) {
      parts.push('age ' + (A.age || '?') + ' vs ' + (B.age || '?') + ' (one unknown, ignored)');
    }
    if (A.stance && B.stance) {
      if (A.stance === 'Southpaw' && B.stance === 'Orthodox') { d += 0.04; parts.push('southpaw edge'); }
      if (B.stance === 'Southpaw' && A.stance === 'Orthodox') { d -= 0.04; parts.push('southpaw edge (B)'); }
    }
    return {
      d: d, available: have > 0, partial: have < 3,
      a: physStr(A), b: physStr(B),
      text: have ? 'A minus B: ' + parts.join(', ') + '.' : 'Measurables not verified for this pairing.'
    };
  }

  function angleActivity(A, B, bout, eventDate) {
    const da = daysOff(A, eventDate), db = daysOff(B, eventDate);
    let pa = da ? layoffPenalty(da.days) : null, pb = db ? layoffPenalty(db.days) : null;
    const notes = [];
    if (A.shortNotice) { pa = (pa || 0) + 0.15; notes.push(A.name + ' on short notice'); }
    if (B.shortNotice) { pb = (pb || 0) + 0.15; notes.push(B.name + ' on short notice'); }
    if (pa == null && pb == null) return { d: 0, available: false, text: 'Last-fight dates not verified.' };
    const d = (pb || 0) - (pa || 0);
    return {
      d: d, available: true, partial: pa == null || pb == null ||
        (da && da.precision === 'year') || (db && db.precision === 'year'),
      a: da ? layoffStr(da) : 'unknown', b: db ? layoffStr(db) : 'unknown',
      text: notes.length ? notes.join('; ') + '.' : 'Penalty starts after ~12 months out.'
    };
  }

  function angleStyle(A, B, bout) {
    const ma = methodRates(A, bout.division), mb = methodRates(B, bout.division);
    const strike = ma.koW * (mb.koL + 0.1) - mb.koW * (ma.koL + 0.1);
    const grap = ma.subW * (mb.subL + 0.1) - mb.subW * (ma.subL + 0.1);
    const d = (strike + grap) * 3.0;
    return {
      d: d, available: ma.known || mb.known, partial: !ma.known || !mb.known || !!(A.methodsApprox || B.methodsApprox),
      a: 'KO ' + pct(ma.koW) + ' / SUB ' + pct(ma.subW) + ' of fights',
      b: 'KO ' + pct(mb.koW) + ' / SUB ' + pct(mb.subW) + ' of fights',
      text: 'Striking edge ' + signed(round(strike * 3, 2)) + ', grappling edge ' + signed(round(grap * 3, 2)) +
            (ma.known && mb.known ? '' : ' (division averages used where methods are unknown)') + '.'
    };
  }

  const ANGLE_FNS = {
    record: angleRecord, form: angleForm, competition: angleCompetition,
    physical: anglePhysical, activity: angleActivity, style: angleStyle
  };

  /* ------------------------------------------------------------------ *
   * Method / round
   * ------------------------------------------------------------------ */

  function methodMix(W, L, bout) {
    const base = (DIVISIONS[bout.division] || DIVISIONS.LW).base;
    const wm = W.winMethods ? normMix(W.winMethods) : null;
    const lm = L.lossMethods && L.record.l >= 2 ? normMix(L.lossMethods) : null;
    let mix = {
      ko: 0.4 * base.ko + 0.35 * (wm ? wm.ko : base.ko) + 0.25 * (lm ? lm.ko : base.ko),
      sub: 0.4 * base.sub + 0.35 * (wm ? wm.sub : base.sub) + 0.25 * (lm ? lm.sub : base.sub),
      dec: 0.4 * base.dec + 0.35 * (wm ? wm.dec : base.dec) + 0.25 * (lm ? lm.dec : base.dec)
    };
    if (bout.rounds === 5) { mix.ko *= 1.12; mix.sub *= 1.12; }
    return normMix(mix);
  }

  function roundDist(method, rounds) {
    const decay = method === 'ko' ? 0.62 : 0.8;
    const arr = [];
    let s = 0;
    for (let r = 0; r < rounds; r++) { const v = Math.pow(decay, r); arr.push(v); s += v; }
    return arr.map(function (v) { return v / s; });
  }

  /* ------------------------------------------------------------------ *
   * Main prediction
   * ------------------------------------------------------------------ */

  function mergeOptions(opts) {
    const o = Object.assign({}, DEFAULT_OPTIONS, opts || {});
    o.weights = Object.assign({}, DEFAULT_OPTIONS.weights, (opts && opts.weights) || {});
    return o;
  }

  function composite(angles, weights) {
    let x = 0;
    Object.keys(angles).forEach(function (k) {
      if (angles[k].available) x += (weights[k] || 0) * angles[k].d;
    });
    return x;
  }

  function finalize(x, shrink, market, options) {
    let p = sigmoid(x * shrink);
    if (market && options.marketWeight > 0) {
      const mw = clamp(options.marketWeight, 0, 1);
      p = sigmoid((1 - mw) * logit(p) + mw * logit(market.a));
    }
    return clamp(p, 1 - options.maxProb, options.maxProb);
  }

  function predictBout(bout, fighters, eventDate, opts) {
    const options = mergeOptions(opts);
    const A = fighters[bout.a], B = fighters[bout.b];
    if (!A || !B) throw new Error('Unknown fighter in bout ' + bout.id + ': ' + (!A ? bout.a : bout.b));

    const angles = {};
    ANGLES.forEach(function (a) { angles[a.key] = ANGLE_FNS[a.key](A, B, bout, eventDate); });

    const qa = QUALITY_FACTOR[A.quality] || QUALITY_FACTOR.low;
    const qb = QUALITY_FACTOR[B.quality] || QUALITY_FACTOR.low;
    const shrink = options.qualityShrink ? Math.min(qa, qb) : 1;
    const market = marketProb(bout.odds);

    const x = composite(angles, options.weights);
    const pModel = finalize(x, shrink, null, options);
    const pA = finalize(x, shrink, market, options);

    // Per-angle contribution in probability points (leave-one-out).
    ANGLES.forEach(function (a) {
      const ang = angles[a.key];
      const w = options.weights[a.key] || 0;
      ang.weight = w;
      ang.lean = Math.tanh(ang.d * 1.5);
      if (!ang.available || w === 0) { ang.contrib = 0; return; }
      const without = finalize(x - w * ang.d, shrink, market, options);
      ang.contrib = pA - without;
    });

    // Methods and outcomes
    const mixA = methodMix(A, B, bout), mixB = methodMix(B, A, bout);
    const pB = 1 - pA;
    const outcomes = [
      { who: 'a', method: 'ko', p: pA * mixA.ko }, { who: 'a', method: 'sub', p: pA * mixA.sub }, { who: 'a', method: 'dec', p: pA * mixA.dec },
      { who: 'b', method: 'ko', p: pB * mixB.ko }, { who: 'b', method: 'sub', p: pB * mixB.sub }, { who: 'b', method: 'dec', p: pB * mixB.dec }
    ];
    const rounds = bout.rounds || 3;
    const finishByRound = new Array(rounds).fill(0);
    outcomes.forEach(function (o) {
      if (o.method === 'dec') return;
      roundDist(o.method, rounds).forEach(function (v, i) { finishByRound[i] += o.p * v; });
    });
    const pDistance = outcomes.filter(function (o) { return o.method === 'dec'; })
      .reduce(function (s, o) { return s + o.p; }, 0);
    const pFinish = 1 - pDistance;

    const pickWho = pA >= 0.5 ? 'a' : 'b';
    const pickP = Math.max(pA, pB);
    const pickMix = pickWho === 'a' ? mixA : mixB;
    const pickMethod = ['ko', 'sub', 'dec'].reduce(function (best, m) { return pickMix[m] > pickMix[best] ? m : best; }, 'dec');
    let pickRound = null;
    if (pickMethod !== 'dec') {
      // Median round of the finish distribution (first round where cumulative >= 50%).
      const rd = roundDist(pickMethod, rounds);
      let cum = 0;
      for (let i = 0; i < rd.length; i++) { cum += rd[i]; if (cum >= 0.5) { pickRound = i + 1; break; } }
    }
    const topOutcome = outcomes.slice().sort(function (x1, x2) { return x2.p - x1.p; })[0];

    const marketFav = market ? (market.a >= market.b ? 'a' : 'b') : null;
    const edgeA = market ? pModel - market.a : null;

    return {
      bout: bout, A: A, B: B,
      pA: pA, pB: pB, pModelA: pModel,
      market: market,
      edgeA: edgeA,
      pick: { who: pickWho, p: pickP, method: pickMethod, round: pickRound, fighter: pickWho === 'a' ? A : B },
      confidence: confidenceLabel(pickP),
      dataQuality: shrink >= 1 ? 'high' : shrink >= 0.9 ? 'medium' : 'low',
      angles: angles,
      methods: { a: mixA, b: mixB },
      outcomes: outcomes,
      topOutcome: topOutcome,
      pFinish: pFinish,
      pDistance: pDistance,
      finishByRound: finishByRound,
      under15: finishByRound[0] + 0.5 * (finishByRound[1] || 0),
      under25: finishByRound[0] + (finishByRound[1] || 0) + 0.5 * (finishByRound[2] || 0),
      marketFav: marketFav,
      upset: marketFav ? marketFav !== pickWho : false
    };
  }

  function confidenceLabel(p) {
    if (p >= 0.75) return 'Strong';
    if (p >= 0.65) return 'Solid';
    if (p >= 0.57) return 'Lean';
    return 'Coin flip';
  }

  function predictEvent(event, fighters, opts) {
    return event.bouts.slice().sort(function (a, b) { return a.order - b.order; })
      .map(function (b) { return predictBout(b, fighters, event.date, opts); });
  }

  /* ------------------------------------------------------------------ *
   * Card-level angles
   * ------------------------------------------------------------------ */

  function analyzeCard(preds) {
    if (!preds.length) return null;
    const by = function (fn) { return preds.slice().sort(fn); };
    const strongest = by(function (a, b) { return b.pick.p - a.pick.p; })[0];
    const closest = by(function (a, b) { return a.pick.p - b.pick.p; })[0];
    const finish = by(function (a, b) { return b.pFinish - a.pFinish; })[0];
    const distance = by(function (a, b) { return b.pDistance - a.pDistance; })[0];
    const withMarket = preds.filter(function (p) { return p.market; });
    const upsets = preds.filter(function (p) {
      if (!p.market) return false;
      const dogP = p.marketFav === 'a' ? p.pB : p.pA;
      return p.upset || dogP >= 0.4;
    });
    const value = withMarket.map(function (p) {
      const who = p.edgeA >= 0 ? 'a' : 'b';
      return { pred: p, who: who, edge: Math.abs(p.edgeA) };
    }).filter(function (v) { return v.edge >= 0.06; })
      .sort(function (a, b) { return b.edge - a.edge; });
    const agree = withMarket.filter(function (p) { return !p.upset; }).length;
    const allHit = preds.reduce(function (s, p) { return s * p.pick.p; }, 1);
    const expFinishes = preds.reduce(function (s, p) { return s + p.pFinish; }, 0);
    const expPicks = preds.reduce(function (s, p) { return s + p.pick.p; }, 0);
    const lowData = preds.filter(function (p) { return p.dataQuality === 'low'; }).length;
    return {
      count: preds.length, strongest: strongest, closest: closest,
      mostLikelyFinish: finish, mostLikelyDecision: distance,
      upsets: upsets, value: value,
      marketAgree: agree, marketCompared: withMarket.length,
      allPicksHit: allHit, expectedFinishes: expFinishes, expectedCorrect: expPicks,
      lowData: lowData
    };
  }

  /* ------------------------------------------------------------------ *
   * Scorecard: grade predictions against entered results
   * ------------------------------------------------------------------ */

  function scorecard(preds, results) {
    const rows = [];
    let n = 0, modelHits = 0, marketHits = 0, marketN = 0, brierModel = 0, brierMarket = 0,
        logModel = 0, methodHits = 0;
    preds.forEach(function (p) {
      const r = results && results[p.bout.id];
      if (!r || (r.winner !== 'a' && r.winner !== 'b')) return;
      n++;
      const yA = r.winner === 'a' ? 1 : 0;
      const hit = p.pick.who === r.winner;
      if (hit) modelHits++;
      brierModel += Math.pow(p.pA - yA, 2);
      logModel += -Math.log(clamp(yA ? p.pA : p.pB, 1e-6, 1));
      const mhit = r.method ? (hit && r.method.toLowerCase() === p.pick.method) : null;
      if (mhit) methodHits++;
      let marketHit = null;
      if (p.market) {
        marketN++;
        marketHit = p.marketFav === r.winner;
        if (marketHit) marketHits++;
        brierMarket += Math.pow(p.market.a - yA, 2);
      }
      rows.push({ pred: p, result: r, hit: hit, methodHit: mhit, marketHit: marketHit });
    });
    return {
      rows: rows, graded: n,
      modelAccuracy: n ? modelHits / n : null,
      marketAccuracy: marketN ? marketHits / marketN : null,
      brierModel: n ? brierModel / n : null,
      brierMarket: marketN ? brierMarket / marketN : null,
      logLossModel: n ? logModel / n : null,
      methodAccuracy: n ? methodHits / n : null,
      modelHits: modelHits, marketHits: marketHits, marketN: marketN, methodHits: methodHits
    };
  }

  /* ------------------------------------------------------------------ *
   * Formatting helpers (shared by UI and CLI)
   * ------------------------------------------------------------------ */

  function recStr(r) {
    if (!r) return '?';
    return r.w + '-' + r.l + (r.d ? '-' + r.d : '') + (r.nc ? ' (' + r.nc + ' NC)' : '');
  }
  function streakStr(s) { return s > 0 ? 'W' + s : s < 0 ? 'L' + (-s) : '-'; }
  function rankStr(f) {
    if (f.rank === 'C') return 'Champion';
    if (isNum(f.rank)) return '#' + f.rank;
    return f.formerChamp ? 'Former champ (unranked)' : 'Unranked';
  }
  function physStr(f) {
    const p = [];
    if (isNum(f.age)) p.push(f.age + ' yrs');
    if (isNum(f.heightIn)) p.push(inchesToFt(f.heightIn));
    if (isNum(f.reachIn)) p.push(f.reachIn + '" reach');
    if (f.stance) p.push(f.stance);
    return p.length ? p.join(' · ') : 'not verified';
  }
  function inchesToFt(i) { return Math.floor(i / 12) + "'" + (i % 12) + '"'; }
  function layoffStr(d) {
    const months = d.days / 30.44;
    const approx = d.precision === 'day' ? '' : '~';
    return approx + (months >= 1 ? round(months, months < 10 ? 1 : 0) + ' mo' : d.days + ' days') + ' out';
  }
  function signed(x) { return (x > 0 ? '+' : '') + x; }
  function pct(x, d) { return round(x * 100, d || 0) + '%'; }
  const METHOD_LABEL = { ko: 'KO/TKO', sub: 'Submission', dec: 'Decision' };

  return {
    DIVISIONS: DIVISIONS, ANGLES: ANGLES, DEFAULT_OPTIONS: DEFAULT_OPTIONS, METHOD_LABEL: METHOD_LABEL,
    predictBout: predictBout, predictEvent: predictEvent, analyzeCard: analyzeCard, scorecard: scorecard,
    marketProb: marketProb, americanToImplied: americanToImplied, decimalToAmerican: decimalToAmerican,
    probToAmerican: probToAmerican, formatAmerican: formatAmerican,
    parseDate: parseDate, daysOff: daysOff, recordQuality: recordQuality, formScore: formScore,
    currentStreak: currentStreak, layoffPenalty: layoffPenalty, agePenalty: agePenalty, roundDist: roundDist,
    methodMix: methodMix, rankScore: rankScore,
    fmt: { recStr: recStr, streakStr: streakStr, rankStr: rankStr, physStr: physStr, layoffStr: layoffStr,
           pct: pct, signed: signed, round: round, inchesToFt: inchesToFt }
  };
});

/* Fight Card Predictor - browser UI. No build step, no dependencies. */
(function () {
  'use strict';

  const M = window.UFCModel;
  const FIGHTERS = window.UFC_FIGHTERS;
  const EVENTS = window.UFC_EVENTS;
  const F = M.fmt;

  /* ---------------- persistence (per-browser conveniences only) ---------------- */
  const store = {
    get: function (k, d) {
      try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; }
    },
    set: function (k, v) {
      try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage unavailable */ }
    }
  };

  function defaults() { return JSON.parse(JSON.stringify(M.DEFAULT_OPTIONS)); }
  function loadOptions() {
    const saved = store.get('fcp.options', null);
    const o = defaults();
    if (saved && typeof saved === 'object') {
      Object.assign(o.weights, saved.weights || {});
      if (typeof saved.marketWeight === 'number') o.marketWeight = saved.marketWeight;
      if (typeof saved.qualityShrink === 'boolean') o.qualityShrink = saved.qualityShrink;
    }
    return o;
  }

  const state = {
    eventId: store.get('fcp.event', EVENTS[0].id),
    tab: store.get('fcp.tab', 'all'),
    options: loadOptions(),
    results: store.get('fcp.results', {}),
    theme: store.get('fcp.theme', null)
  };
  if (!EVENTS.some(function (e) { return e.id === state.eventId; })) state.eventId = EVENTS[0].id;

  /* ---------------- helpers ---------------- */
  const $ = function (sel) { return document.querySelector(sel); };
  function h(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function pct(x, d) { return x == null ? '-' : (x * 100).toFixed(d || 0) + '%'; }
  function pp(x) { return (x >= 0 ? '+' : '−') + Math.abs(x * 100).toFixed(0) + 'pp'; }
  function sig(x) { return 1 / (1 + Math.exp(-x)); }
  function lg(p) { p = Math.min(1 - 1e-6, Math.max(1e-6, p)); return Math.log(p / (1 - p)); }
  function fmtDate(s) {
    const pd = M.parseDate(s);
    if (!pd) return s || '';
    const d = pd.date;
    const mon = d.toLocaleString('en-US', { month: 'short', timeZone: 'UTC' });
    if (pd.precision === 'day') return mon + ' ' + d.getUTCDate() + ', ' + d.getUTCFullYear();
    if (pd.precision === 'month') return mon + ' ' + d.getUTCFullYear();
    return String(d.getUTCFullYear());
  }
  function currentEvent() { return EVENTS.find(function (e) { return e.id === state.eventId; }); }
  function corner(p, who) { return who === 'a' ? p.A : p.B; }
  function methodLbl(m) { return M.METHOD_LABEL[m] || m; }
  function pickText(p) {
    return methodLbl(p.pick.method) + (p.pick.round ? ', R' + p.pick.round : '');
  }
  function resultsFor(event) {
    const out = {};
    event.bouts.forEach(function (b) { if (b.result) out[b.id] = b.result; });
    Object.assign(out, state.results[event.id] || {});
    return out;
  }

  /* ---------------- theme ---------------- */
  function applyTheme() {
    if (state.theme) document.documentElement.setAttribute('data-theme', state.theme);
    else document.documentElement.removeAttribute('data-theme');
  }
  function toggleTheme() {
    const sysDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    const now = state.theme || (sysDark ? 'dark' : 'light');
    state.theme = now === 'dark' ? 'light' : 'dark';
    store.set('fcp.theme', state.theme);
    applyTheme();
  }

  /* ---------------- top-level render ---------------- */
  let preds = [];

  function render() {
    const event = currentEvent();
    preds = M.predictEvent(event, FIGHTERS, state.options);
    renderEventSwitch();
    renderHero(event);
    renderTabs(event);
    renderView(event);
  }

  function renderEventSwitch() {
    $('#eventSwitch').innerHTML = EVENTS.map(function (e) {
      return '<button type="button" data-action="event" data-id="' + h(e.id) + '" aria-pressed="' + (e.id === state.eventId) + '">' +
        h(e.short) + '<small>' + h(fmtDate(e.date).replace(/, \d{4}$/, '')) + '</small></button>';
    }).join('');
  }

  function renderHero(event) {
    const main = event.bouts.find(function (b) { return b.order === 1; });
    const blend = state.options.marketWeight;
    $('#hero').innerHTML =
      '<div><h1>' + h(event.name) + '</h1></div>' +
      '<div class="hero-meta">' +
        '<span>' + h(fmtDate(event.date)) + '</span>' +
        '<span>' + h(event.venue) + '</span>' +
        '<span>' + h(event.broadcast) + '</span>' +
        '<span>' + event.bouts.length + ' bouts</span>' +
        '<span>Data as of ' + h(fmtDate(event.dataAsOf)) + '</span>' +
        '<span><b>' + (blend ? 'Model + ' + Math.round(blend * 100) + '% market' : 'Pure stats model') + '</b></span>' +
      '</div>' +
      '<details class="notice"><summary>Card changes &amp; bout-order notes (' + event.changes.length + ')</summary>' +
        '<ul>' + event.changes.map(function (c) { return '<li>' + h(c) + '</li>'; }).join('') +
        '<li>' + h(event.orderNote) + '</li></ul></details>';
    if (main) document.title = event.short + ' predictions · Fight Card Predictor';
  }

  const SEG_ORDER = ['main', 'prelims', 'early'];
  function renderTabs(event) {
    const tabs = [{ id: 'all', label: 'Full card', n: event.bouts.length }];
    SEG_ORDER.forEach(function (s) {
      if (event.segments[s]) tabs.push({ id: s, label: event.segments[s].label, n: event.bouts.filter(function (b) { return b.segment === s; }).length });
    });
    tabs.push({ id: 'score', label: 'Scorecard' }, { id: 'how', label: 'How it works' });
    if (!tabs.some(function (t) { return t.id === state.tab; })) state.tab = 'all';
    $('#tabs').innerHTML = tabs.map(function (t) {
      return '<button type="button" role="tab" data-action="tab" data-id="' + t.id + '" aria-selected="' + (t.id === state.tab) + '">' +
        h(t.label) + (t.n != null ? '<span class="count">' + t.n + '</span>' : '') + '</button>';
    }).join('');
  }

  function renderView(event) {
    const v = $('#view');
    if (state.tab === 'score') { v.innerHTML = scorecardView(event); return; }
    if (state.tab === 'how') { v.innerHTML = howView(event); return; }
    const seg = state.tab === 'all' ? null : state.tab;
    const rows = preds.filter(function (p) { return !seg || p.bout.segment === seg; });
    v.innerHTML = cardView(event, rows, seg);
  }

  /* ---------------- card view ---------------- */
  function cardView(event, rows, seg) {
    if (!rows.length) return '<p class="notice">No bouts in this segment.</p>';
    const c = M.analyzeCard(rows);
    const segLabel = seg ? event.segments[seg].label : 'Full card';
    const segTime = seg ? event.segments[seg].time : Object.keys(event.segments).map(function (k) { return event.segments[k].label + ' ' + event.segments[k].time; }).join(' · ');

    let html = '<div class="section-title"><h2>' + h(segLabel) + ' angles</h2><span class="sub">' + h(segTime) + '</span></div>';

    html += '<div class="tiles">' +
      tile('Fights', c.count, c.lowData ? c.lowData + ' with thin data' : 'all with solid data') +
      tile('Expected correct picks', c.expectedCorrect.toFixed(1), 'sum of pick probabilities') +
      tile('Expected finishes', c.expectedFinishes.toFixed(1), 'of ' + c.count + ' fights') +
      tile('All picks hit', pct(c.allPicksHit, c.allPicksHit < 0.1 ? 1 : 0), 'why parlays are hard') +
      tile('Agrees with market', c.marketCompared ? c.marketAgree + ' / ' + c.marketCompared : '-', 'same side as the betting favourite') +
      '</div>';

    html += '<div class="angle-grid">' +
      angleCard('Strongest pick', fightLink(c.strongest, c.strongest.pick.fighter.name + ' · ' + pct(c.strongest.pick.p)),
        'vs ' + h(corner(c.strongest, c.strongest.pick.who === 'a' ? 'b' : 'a').name) + ' · ' + h(pickText(c.strongest))) +
      angleCard('Closest fight', fightLink(c.closest, c.closest.A.name + ' vs ' + c.closest.B.name),
        h(c.closest.pick.fighter.name) + ' by a hair · ' + pct(c.closest.pick.p)) +
      listCard('Upset watch', c.upsets.map(function (p) {
        const dog = p.marketFav === 'a' ? 'b' : 'a';
        const dogP = dog === 'a' ? p.pA : p.pB;
        const odds = p.bout.odds ? M.formatAmerican(dog === 'a' ? p.bout.odds.a : p.bout.odds.b) : '';
        return fightLink(p, corner(p, dog).name) + ' <span class="meta">(' + h(odds) + ') model ' + pct(dogP) + (p.upset ? ' · model pick' : '') + '</span>';
      }), 'No underdog above 40% on this card.') +
      listCard('Model vs market (value)', c.value.slice(0, 5).map(function (v) {
        const p = v.pred;
        const mp = v.who === 'a' ? p.market.a : p.market.b;
        const mm = v.who === 'a' ? p.pModelA : 1 - p.pModelA;
        return fightLink(p, corner(p, v.who).name) + ' <span class="meta">model ' + pct(mm) + ' vs market ' + pct(mp) + ' (' + pp(v.edge) + ')</span>';
      }), 'Model and market within 6pp everywhere.') +
      listCard('Finish watch', rows.slice().sort(function (a, b) { return b.pFinish - a.pFinish; }).slice(0, 3).map(function (p) {
        return fightLink(p, p.A.name + ' vs ' + p.B.name) + ' <span class="meta">' + pct(p.pFinish) + ' finish · ' + pct(p.under15) + ' under 1.5 rds</span>';
      }), '') +
      listCard('Goes the distance', rows.slice().sort(function (a, b) { return b.pDistance - a.pDistance; }).slice(0, 3).map(function (p) {
        return fightLink(p, p.A.name + ' vs ' + p.B.name) + ' <span class="meta">' + pct(p.pDistance) + ' decision</span>';
      }), '') +
      listCard('Layoff & age watch', watchList(rows, event), 'Nobody coming off a long layoff or far past peak age.') +
      listCard('Thin-data warnings', rows.filter(function (p) { return p.dataQuality === 'low'; }).map(function (p) {
        return fightLink(p, p.A.name + ' vs ' + p.B.name) + ' <span class="meta">shrunk toward 50/50</span>';
      }), 'Every fight here has at least medium-quality data.') +
      '</div>';

    html += '<div class="section-title"><h2>Picks</h2><span class="sub">Model probability is pure stats unless you blend in the market in settings.</span></div>';
    html += '<div class="panel table-wrap"><table><thead><tr>' +
      '<th>Bout</th><th>Pick</th><th class="num">Model</th><th class="num">Market</th><th class="num">Edge</th><th>Method</th><th class="num">Finish</th><th>Confidence</th><th>Data</th>' +
      '</tr></thead><tbody>' +
      rows.map(function (p) {
        const mk = p.market ? (p.pick.who === 'a' ? p.market.a : p.market.b) : null;
        const edge = p.market ? (p.pick.who === 'a' ? p.edgeA : -p.edgeA) : null;
        return '<tr><td>' + fightLink(p, p.A.name + ' vs ' + p.B.name) + '</td>' +
          '<td><b style="color:var(--' + (p.pick.who === 'a' ? 'red' : 'blue') + ')">' + h(p.pick.fighter.name) + '</b></td>' +
          '<td class="num">' + pct(p.pick.p) + '</td><td class="num">' + pct(mk) + '</td>' +
          '<td class="num ' + (edge == null ? '' : edge >= 0 ? 'pos' : 'neg') + '">' + (edge == null ? '-' : pp(edge)) + '</td>' +
          '<td>' + h(pickText(p)) + '</td><td class="num">' + pct(p.pFinish) + '</td>' +
          '<td>' + h(p.confidence) + '</td><td><span class="chip q-' + p.dataQuality + '">' + p.dataQuality + '</span></td></tr>';
      }).join('') +
      '</tbody></table></div>';

    html += '<div class="section-title"><h2>Fight-by-fight</h2><span class="sub">Red corner = first-listed fighter. Bars show which way each angle leans.</span></div>';
    html += '<div class="fights">' + rows.map(function (p) { return fightCard(event, p); }).join('') + '</div>';
    return html;
  }

  function watchList(rows, event) {
    const items = [];
    rows.forEach(function (p) {
      [p.A, p.B].forEach(function (f) {
        const flags = [];
        let sort = 0;
        const d = M.daysOff(f, event.date);
        if (d && d.days > 365) { flags.push((d.precision === 'day' ? '' : '~') + (d.days / 30.44).toFixed(0) + ' months out'); sort = Math.max(sort, d.days); }
        const pen = M.agePenalty(f.age, p.bout.division);
        if (pen && pen > 0.3) { flags.push('age ' + f.age + ' (' + (f.age - M.DIVISIONS[p.bout.division].peakAge) + ' yrs past division peak)'); sort = Math.max(sort, f.age * 10); }
        if (f.shortNotice) { flags.push('short-notice booking'); sort = Math.max(sort, 400); }
        if (f.ufc && f.ufc.w + f.ufc.l === 0) { flags.push('UFC debut'); sort = Math.max(sort, 300); }
        if (flags.length) items.push({ p: p, f: f, text: flags.join(' · '), sort: sort + flags.length * 100 });
      });
    });
    return items.sort(function (a, b) { return b.sort - a.sort; }).slice(0, 6).map(function (i) {
      return fightLink(i.p, i.f.name) + ' <span class="meta">' + h(i.text) + '</span>';
    });
  }

  function tile(k, v, s) {
    return '<div class="tile"><div class="k">' + h(k) + '</div><div class="v">' + h(v) + '</div><div class="s">' + h(s) + '</div></div>';
  }
  function angleCard(title, big, meta) {
    return '<div class="angle-card"><h3>' + h(title) + '</h3><div class="big">' + big + '</div><div class="meta">' + meta + '</div></div>';
  }
  function listCard(title, items, empty) {
    return '<div class="angle-card"><h3>' + h(title) + '</h3>' +
      (items.length ? '<ul>' + items.map(function (i) { return '<li>' + i + '</li>'; }).join('') + '</ul>' : '<p class="empty">' + h(empty) + '</p>') +
      '</div>';
  }
  function fightLink(p, text) {
    return '<button type="button" class="link" data-action="goto" data-id="' + h(p.bout.id) + '">' + h(text) + '</button>';
  }

  /* ---------------- single fight ---------------- */
  function fightCard(event, p) {
    const b = p.bout, A = p.A, B = p.B;
    const div = M.DIVISIONS[b.division];
    const results = resultsFor(event);
    const r = results[b.id];

    const chips = [
      '<span class="chip">' + h(event.segments[b.segment].label) + '</span>',
      '<span class="chip">' + h(div ? div.name : b.division) + '</span>',
      '<span class="chip">' + b.rounds + ' rounds</span>',
      b.title ? '<span class="chip title">Title fight</span>' : '',
      p.upset ? '<span class="chip upset">Model picks the underdog</span>' : '',
      '<span class="spacer"></span>',
      '<span class="chip q-' + p.dataQuality + '" title="How complete the verified data is for this pairing">Data: ' + p.dataQuality + '</span>'
    ].join('');

    const aW = (p.pA * 100).toFixed(1), bW = (p.pB * 100).toFixed(1);
    let marketTick = '';
    if (p.market) {
      const x = p.market.a * 100;
      marketTick = '<div class="market"><span class="tick" style="left:' + x.toFixed(1) + '%"></span>' +
        '<span class="lbl' + (x > 70 ? ' flip' : '') + '" style="left:' + x.toFixed(1) + '%">market ' + pct(p.market.a) + ' / ' + pct(p.market.b) + '</span></div>';
    }

    let marketLine = '<span class="muted">No betting line found for this bout.</span>';
    if (p.market) {
      const edge = p.pick.who === 'a' ? p.edgeA : -p.edgeA;
      const blend = sig(0.5 * lg(p.pModelA) + 0.5 * lg(p.market.a));
      marketLine = '<span class="muted">Market: ' + h(A.name.split(' ').slice(-1)[0]) + ' ' + M.formatAmerican(b.odds.a) + ' / ' +
        h(B.name.split(' ').slice(-1)[0]) + ' ' + M.formatAmerican(b.odds.b) + ' (' + h(b.odds.src) + ')</span>' +
        '<span class="muted">Edge on pick: <span class="edge ' + (edge >= 0 ? 'pos' : 'neg') + '">' + pp(edge) + '</span></span>' +
        '<span class="muted">50/50 model-market blend: ' + h(blend >= 0.5 ? A.name : B.name) + ' ' + pct(Math.max(blend, 1 - blend)) + '</span>';
    }

    return '<article class="fight" id="fight-' + h(b.id) + '">' +
      '<div class="fight-top">' + chips + '</div>' +
      '<div class="fight-body">' +
        '<div class="corners">' +
          cornerBlock(A, 'a', p) + '<div class="vs">VS</div>' + cornerBlock(B, 'b', p) +
        '</div>' +
        '<div class="probbar"><div class="bar" role="img" aria-label="' + h(A.name) + ' ' + pct(p.pA) + ', ' + h(B.name) + ' ' + pct(p.pB) + '">' +
          '<div class="seg a" style="width:' + aW + '%">' + (p.pA >= 0.12 ? pct(p.pA) : '') + '</div><div class="gap"></div>' +
          '<div class="seg b" style="width:' + bW + '%">' + (p.pB >= 0.12 ? pct(p.pB) : '') + '</div>' +
        '</div>' + marketTick + '</div>' +
        '<div class="pickline"><span>Pick: <span class="pick" style="color:var(--' + (p.pick.who === 'a' ? 'red' : 'blue') + ')">' + h(p.pick.fighter.name) + '</span> · ' +
          pct(p.pick.p) + ' · ' + h(pickText(p)) + ' · <b>' + h(p.confidence) + '</b></span>' + marketLine +
          (b.note ? '<span class="muted">' + h(b.note) + '</span>' : '') + '</div>' +

        '<details class="sec" open><summary>Angles <span class="hint">how each factor leans and how many points it moves the pick</span></summary><div class="sec-body">' + anglesBlock(p) + '</div></details>' +
        '<details class="sec"><summary>Method &amp; rounds <span class="hint">' + pct(p.pFinish) + ' finish · ' + pct(p.pDistance) + ' decision</span></summary><div class="sec-body">' + methodBlock(p) + '</div></details>' +
        '<details class="sec"><summary>Tale of the tape</summary><div class="sec-body">' + tapeBlock(event, p) + '</div></details>' +
        '<details class="sec"><summary>Recent results <span class="hint">verified fights only</span></summary><div class="sec-body">' + recentBlock(p) + '</div></details>' +
        '<details class="sec"><summary>Data notes</summary><div class="sec-body">' + notesBlock(p) + '</div></details>' +
        '<details class="sec"' + (r ? ' open' : '') + '><summary>Enter result <span class="hint">grade the model in the Scorecard tab</span></summary><div class="sec-body">' + resultBlock(p, r) + '</div></details>' +
      '</div></article>';
  }

  function cornerBlock(f, side, p) {
    const st = M.currentStreak(f);
    return '<div class="corner ' + side + '"><div class="nm">' + h(f.name) + '</div>' +
      '<div class="sub">' + h(F.recStr(f.record)) + ' · ' + h(F.rankStr(f)) + (st ? ' · ' + F.streakStr(st) : '') + '</div>' +
      (f.nick ? '<div class="sub">"' + h(f.nick) + '" · ' + h(f.country) + '</div>' : '<div class="sub">' + h(f.country) + '</div>') + '</div>';
  }

  function anglesBlock(p) {
    const rowsHtml = M.ANGLES.map(function (def) {
      const a = p.angles[def.key];
      const off = !a.available || !a.weight;
      const w = Math.min(50, Math.abs(a.lean) * 50);
      const toward = a.lean >= 0 ? 'a' : 'b';
      const ct = a.contrib || 0;
      const ctWho = ct >= 0 ? 'a' : 'b';
      const ctHtml = off ? '<span style="color:var(--faint)">off</span>' :
        (Math.abs(ct) < 0.0005 ? '<span style="color:var(--faint)">0</span>' :
          '<span style="color:var(--' + (ctWho === 'a' ? 'red' : 'blue') + ')">' + (ct >= 0 ? '+' : '−') + Math.abs(ct * 100).toFixed(1) + '</span>');
      return '<div class="arow' + (off ? ' off' : '') + '">' +
        '<div class="lbl">' + h(def.label) + '<small>weight ' + (a.weight || 0).toFixed(1) + (a.partial ? ' · <span class="partial">partial data</span>' : '') + '</small></div>' +
        '<div class="lean" title="' + h(a.d > 0 ? 'Leans ' + p.A.name : a.d < 0 ? 'Leans ' + p.B.name : 'Even') + '"><span class="mid"></span>' +
          (a.available ? '<span class="fill ' + toward + '" style="width:' + w.toFixed(1) + '%"></span>' : '') + '</div>' +
        '<div class="ct" title="Percentage points this angle moves the final probability (toward the coloured corner)">' + ctHtml + '</div>' +
        (a.available ? '<div class="detail"><span>' + h(a.a) + '</span><span class="db">' + h(a.b) + '</span></div>' : '') +
        '<div class="note">' + h(a.text) + '</div></div>';
    }).join('');

    let marketRow = '';
    if (p.market) {
      const lean = Math.tanh(lg(p.market.a) * 0.75);
      marketRow = '<div class="arow' + (state.options.marketWeight ? '' : ' off') + '">' +
        '<div class="lbl">Market odds<small>' + (state.options.marketWeight ? 'blended at ' + Math.round(state.options.marketWeight * 100) + '%' : 'shown only · blend 0%') + '</small></div>' +
        '<div class="lean"><span class="mid"></span><span class="fill ' + (lean >= 0 ? 'a' : 'b') + '" style="width:' + (Math.abs(lean) * 50).toFixed(1) + '%"></span></div>' +
        '<div class="ct">' + pct(Math.max(p.market.a, p.market.b)) + '</div>' +
        '<div class="detail"><span>' + pct(p.market.a) + ' no-vig</span><span class="db">' + pct(p.market.b) + ' no-vig</span></div>' +
        '<div class="note">Bookmaker overround ' + pct(p.market.overround, 1) + ' removed. Source: ' + h(p.bout.odds.src) + '.</div></div>';
    }
    return '<div class="angles">' + rowsHtml + marketRow + '</div>';
  }

  function methodBlock(p) {
    const cells = function (who) {
      return ['ko', 'sub', 'dec'].map(function (m) {
        const o = p.outcomes.find(function (x) { return x.who === who && x.method === m; });
        const top = p.topOutcome === o;
        return '<div class="mcell ' + who + (top ? ' top' : '') + '" title="' + h(corner(p, who).name + ' by ' + methodLbl(m)) + '">' + pct(o.p) + '</div>';
      }).join('');
    };
    const max = Math.max.apply(null, p.finishByRound.concat([0.0001]));
    const rounds = p.finishByRound.map(function (v, i) {
      return '<div class="rb"><span>' + pct(v) + '</span><i style="height:' + Math.max(3, (v / max) * 34).toFixed(0) + 'px"></i><span>R' + (i + 1) + '</span></div>';
    }).join('');
    const fair = M.probToAmerican(p.pick.p);
    return '<div class="mgrid"><div></div><div class="h">KO/TKO</div><div class="h">Submission</div><div class="h">Decision</div>' +
      '<div class="who" style="color:var(--red)">' + h(p.A.name) + '</div>' + cells('a') +
      '<div class="who" style="color:var(--blue)">' + h(p.B.name) + '</div>' + cells('b') + '</div>' +
      '<div class="props">' +
        '<div class="prop">Most likely outcome <b>' + h(corner(p, p.topOutcome.who).name) + ' by ' + h(methodLbl(p.topOutcome.method)) + '</b> (' + pct(p.topOutcome.p) + ')</div>' +
        '<div class="prop">Finish <b>' + pct(p.pFinish) + '</b></div>' +
        '<div class="prop">Goes the distance <b>' + pct(p.pDistance) + '</b></div>' +
        '<div class="prop">Under 1.5 rds <b>' + pct(p.under15) + '</b></div>' +
        '<div class="prop">Under 2.5 rds <b>' + pct(p.under25) + '</b></div>' +
        '<div class="prop">Model fair line on pick <b>' + h(M.formatAmerican(fair)) + '</b></div>' +
      '</div>' +
      '<div class="rounds" aria-label="Chance the fight ends in each round">' + rounds + '</div>' +
      '<p class="notes" style="margin-top:8px">Method mix = 40% division average + 35% winner’s win methods + 25% loser’s loss methods' + (p.bout.rounds === 5 ? ', finishes nudged up 12% for five rounds' : '') + '.</p>';
  }

  function tapeBlock(event, p) {
    const A = p.A, B = p.B;
    const da = M.daysOff(A, event.date), db = M.daysOff(B, event.date);
    const meth = function (m) { return m ? m.ko + ' / ' + m.sub + ' / ' + m.dec : '-'; };
    const row = function (a, label, b) { return '<tr><td>' + h(a) + '</td><td>' + h(label) + '</td><td>' + h(b) + '</td></tr>'; };
    return '<table class="tape"><tbody>' +
      row(F.recStr(A.record), 'Record', F.recStr(B.record)) +
      row(A.ufc ? F.recStr(A.ufc) : '?', 'UFC record', B.ufc ? F.recStr(B.ufc) : '?') +
      row(F.rankStr(A), 'Ranking', F.rankStr(B)) +
      row(F.streakStr(M.currentStreak(A)), 'Streak', F.streakStr(M.currentStreak(B))) +
      row(A.age || '?', 'Age', B.age || '?') +
      row(A.heightIn ? F.inchesToFt(A.heightIn) : '?', 'Height', B.heightIn ? F.inchesToFt(B.heightIn) : '?') +
      row(A.reachIn ? A.reachIn + '"' : '?', 'Reach', B.reachIn ? B.reachIn + '"' : '?') +
      row(A.stance || '?', 'Stance', B.stance || '?') +
      row(da ? F.layoffStr(da) : '?', 'Since last fight', db ? F.layoffStr(db) : '?') +
      row(meth(A.winMethods) + (A.methodsApprox ? ' (est.)' : ''), 'Wins KO / SUB / DEC', meth(B.winMethods) + (B.methodsApprox ? ' (est.)' : '')) +
      row(meth(A.lossMethods), 'Losses KO / SUB / DEC', meth(B.lossMethods)) +
      '</tbody></table>';
  }

  function recentBlock(p) {
    const list = function (f, side) {
      const items = (f.recent || []).slice(0, 6).map(function (x) {
        const res = x.res === '?' ? 'Q' : x.res;
        const mname = x.method === 'NC' ? 'No contest' : x.method && x.method !== 'UNK' ? methodLbl(x.method.toLowerCase()) : (x.res === '?' ? 'result not verified' : 'method not verified');
        const how = [mname,
          x.rd ? 'R' + x.rd : '', x.time || ''].filter(Boolean).join(' ');
        const lvl = x.lvl === 'title' ? ' · title fight' : x.lvl === 'ranked' ? ' · ranked opp.' : x.lvl === 'regional' ? ' · non-UFC' : '';
        return '<li><span class="res ' + res + '">' + h(x.res) + '</span><div><span class="opp">' + h(x.opp) + '</span> <span class="m">· ' + h(how) + '</span><br>' +
          '<span class="m">' + h(fmtDate(x.date)) + (x.event ? ' · ' + h(x.event) : '') + h(lvl) + (x.note ? ' · ' + h(x.note) : '') + '</span></div></li>';
      });
      if (!items.length) items.push('<li class="empty">' + (typeof f.streak === 'number' ? 'No fight-by-fight results verified; reported streak ' + h(F.streakStr(f.streak)) + '.' : 'No recent results verified for this dataset.') + '</li>');
      return '<div><h4 class="' + side + '">' + h(f.name) + '</h4><ul class="rf">' + items.join('') + '</ul></div>';
    };
    return '<div class="recent-cols">' + list(p.A, 'a') + list(p.B, 'b') + '</div>';
  }

  function notesBlock(p) {
    const q = function (f) { return '<b>' + h(f.name) + '</b> (' + h(f.quality) + ' data): ' + h(f.notes || ''); };
    return '<div class="notes"><p>' + q(p.A) + '</p><p>' + q(p.B) + '</p>' +
      (p.bout.odds ? '<p>Odds snapshot: ' + h(p.bout.odds.src) + ' (' + h(p.bout.odds.asOf) + ').</p>' : '') +
      '<p>Fighter ids: <code>' + h(p.bout.a) + '</code> / <code>' + h(p.bout.b) + '</code> - edit them in <code>data/fighters.js</code>.</p></div>';
  }

  function resultBlock(p, r) {
    const b = p.bout;
    const opt = function (v, label, cur) { return '<option value="' + v + '"' + (cur === v ? ' selected' : '') + '>' + h(label) + '</option>'; };
    const w = r ? r.winner : '';
    const m = r ? r.method : '';
    let graded = '';
    if (r && (r.winner === 'a' || r.winner === 'b')) {
      const hit = r.winner === p.pick.who;
      graded = '<span class="graded ' + (hit ? 'hit' : 'miss') + '">' + (hit ? 'Model pick correct' : 'Model pick missed') + '</span>';
    }
    return '<div class="result-row">' +
      '<label>Winner <select data-action="result-winner" data-id="' + h(b.id) + '">' + opt('', '-', w) + opt('a', p.A.name, w) + opt('b', p.B.name, w) + opt('draw', 'Draw', w) + opt('nc', 'No contest', w) + '</select></label>' +
      '<label>Method <select data-action="result-method" data-id="' + h(b.id) + '">' + opt('', '-', m) + opt('KO', 'KO/TKO', m) + opt('SUB', 'Submission', m) + opt('DEC', 'Decision', m) + '</select></label>' +
      graded + '</div>';
  }

  /* ---------------- scorecard ---------------- */
  function scorecardView(event) {
    const sc = M.scorecard(preds, resultsFor(event));
    let html = '<div class="section-title"><h2>Scorecard</h2><span class="sub">Enter results on each fight card (stored in this browser) or add <code>result</code> to bouts in <code>data/events.js</code>.</span></div>';
    if (!sc.graded) {
      return html + '<div class="panel panel-pad"><p>No results entered yet for ' + h(event.name) + '. After the event, open a fight card, expand <b>Enter result</b>, and pick the winner. The Scorecard then compares the model with the betting favourite on accuracy and Brier score (lower is better).</p></div>';
    }
    html += '<div class="tiles">' +
      tile('Graded fights', sc.graded, 'of ' + preds.length) +
      tile('Model accuracy', pct(sc.modelAccuracy), sc.modelHits + ' / ' + sc.graded + ' picks') +
      tile('Market favourite', sc.marketAccuracy == null ? '-' : pct(sc.marketAccuracy), sc.marketN ? sc.marketHits + ' / ' + sc.marketN + ' with lines' : 'no lines') +
      tile('Brier (model)', sc.brierModel.toFixed(3), 'lower is better; 0.25 = coin flip') +
      tile('Brier (market)', sc.brierMarket == null ? '-' : sc.brierMarket.toFixed(3), 'same fights with a line') +
      tile('Method hits', pct(sc.methodAccuracy), 'winner and method both right') +
      '</div>';
    html += '<div class="panel table-wrap" style="margin-top:12px"><table><thead><tr><th>Bout</th><th>Pick</th><th class="num">Model</th><th>Result</th><th>Model</th><th>Market fav.</th></tr></thead><tbody>' +
      sc.rows.map(function (row) {
        const p = row.pred, r = row.result;
        return '<tr><td>' + h(p.A.name + ' vs ' + p.B.name) + '</td><td>' + h(p.pick.fighter.name) + ' · ' + h(pickText(p)) + '</td>' +
          '<td class="num">' + pct(p.pick.p) + '</td><td>' + h(corner(p, r.winner).name) + (r.method ? ' · ' + h(r.method) : '') + '</td>' +
          '<td class="' + (row.hit ? 'pos' : 'neg') + '">' + (row.hit ? 'Hit' : 'Miss') + (row.methodHit ? ' + method' : '') + '</td>' +
          '<td class="' + (row.marketHit == null ? '' : row.marketHit ? 'pos' : 'neg') + '">' + (row.marketHit == null ? '-' : row.marketHit ? 'Hit' : 'Miss') + '</td></tr>';
      }).join('') + '</tbody></table></div>';
    html += '<p style="margin-top:10px"><button class="btn small" type="button" data-action="clear-results">Clear results entered in this browser</button></p>';
    return html;
  }

  /* ---------------- how it works ---------------- */
  function howView(event) {
    const w = state.options.weights;
    return '<div class="panel panel-pad"><div class="prose">' +
      '<h2>How the predictions are built</h2>' +
      '<p>Every number comes from the fighters’ recorded results and measurables in <code>data/fighters.js</code>. There is no hand-picked “gut feel” input. Betting odds are kept out of the model by default and shown alongside as a separate angle, so you can see where the stats and the market disagree.</p>' +
      '<h3>The six angles</h3><ul>' +
      M.ANGLES.map(function (a) { return '<li><b>' + h(a.label) + '</b> (weight ' + (w[a.key] || 0).toFixed(1) + '): ' + h(a.desc) + '</li>'; }).join('') +
      '</ul>' +
      '<h3>From angles to a probability</h3><ul>' +
      '<li>Each angle outputs a score in log-odds units (positive favours the red corner).</li>' +
      '<li>Scores are multiplied by their weights and summed, then turned into a probability with the logistic function.</li>' +
      '<li><b>Data-quality shrink:</b> when either fighter’s profile is medium or low quality, the log-odds are scaled by 0.9 or 0.75, pulling the pick toward 50/50 instead of pretending to know more than we do.</li>' +
      '<li>Probabilities are capped at 5%-95%. MMA upsets are common.</li>' +
      '<li><b>Market blend</b> (settings, default 0%) mixes in the no-vig betting probability in log-odds space.</li>' +
      '<li>The number next to each angle is a leave-one-out contribution: how many percentage points the final probability would move if that angle were switched off.</li></ul>' +
      '<h3>Method &amp; rounds</h3>' +
      '<p>For each fighter, the chance of winning by KO/TKO, submission or decision blends the division’s long-run finish rates (40%), the winner’s own win methods (35%) and the opponent’s loss methods (25%). Finishes are spread over rounds with a decaying curve (KOs front-loaded more than submissions). The round shown on a pick is the median finishing round.</p>' +
      '<h3>Card-level angles</h3>' +
      '<p>Each segment tab (main card, prelims, early prelims) summarises its own fights: strongest and closest picks, underdogs with a live chance, model-vs-market gaps, the most likely finishes and decisions, layoff/age flags and thin-data warnings.</p>' +
      '<h3>Limits</h3><ul>' +
      '<li>No strength-of-schedule rating beyond rankings and opponent tier on recent fights.</li>' +
      '<li>Some method splits, ages and measurables are estimates or missing; they are flagged “est.” / “?” and the affected angles show “partial data”.</li>' +
      '<li>Lower-card fighters often have few verified results, so those picks are deliberately close to 50/50.</li>' +
      '<li>Injuries, camps, weight cuts and late replacements after ' + h(fmtDate(event.dataAsOf)) + ' are not reflected.</li></ul>' +
      '<h3>Sources for ' + h(event.short) + '</h3><ul class="src">' +
      event.sources.map(function (s) { return '<li><a href="' + h(s[1]) + '" target="_blank" rel="noopener">' + h(s[0]) + '</a></li>'; }).join('') +
      '</ul></div></div>';
  }

  /* ---------------- settings drawer ---------------- */
  function renderSettings() {
    const o = state.options;
    $('#settingsBody').innerHTML =
      M.ANGLES.map(function (a) {
        return '<div class="field"><label for="w-' + a.key + '">' + h(a.label) + ' <output id="o-' + a.key + '">' + (o.weights[a.key] || 0).toFixed(1) + '</output></label>' +
          '<input type="range" id="w-' + a.key + '" min="0" max="2" step="0.1" value="' + (o.weights[a.key] || 0) + '" data-action="weight" data-key="' + a.key + '">' +
          '<p>' + h(a.desc) + '</p></div>';
      }).join('') +
      '<hr>' +
      '<div class="field"><label for="w-market">Market blend <output id="o-market">' + Math.round(o.marketWeight * 100) + '%</output></label>' +
        '<input type="range" id="w-market" min="0" max="100" step="5" value="' + Math.round(o.marketWeight * 100) + '" data-action="market">' +
        '<p>0% keeps predictions purely statistical. Higher values pull them toward the betting market.</p></div>' +
      '<div class="field check"><label><input type="checkbox" data-action="shrink"' + (o.qualityShrink ? ' checked' : '') + '> Shrink thin-data fights toward 50/50</label>' +
        '<p>Recommended. Turn off to see the raw model on fights where data is incomplete.</p></div>' +
      '<hr><div><button class="btn" type="button" data-action="reset">Reset to defaults</button></div>';
  }

  function openSettings(open) {
    const d = $('#settings');
    d.classList.toggle('open', open);
    d.setAttribute('aria-hidden', String(!open));
    $('#scrim').hidden = !open;
    $('#settingsBtn').setAttribute('aria-expanded', String(open));
    if (open) renderSettings();
  }

  function saveOptions() { store.set('fcp.options', state.options); }

  /* ---------------- events ---------------- */
  document.addEventListener('click', function (e) {
    const t = e.target.closest('[data-action]');
    if (!t) return;
    const act = t.getAttribute('data-action');
    if (act === 'event') {
      state.eventId = t.getAttribute('data-id'); store.set('fcp.event', state.eventId);
      render(); window.scrollTo({ top: 0 });
    } else if (act === 'tab') {
      state.tab = t.getAttribute('data-id'); store.set('fcp.tab', state.tab);
      render();
    } else if (act === 'goto') {
      const id = t.getAttribute('data-id');
      let el = document.getElementById('fight-' + id);
      if (!el) { state.tab = 'all'; store.set('fcp.tab', 'all'); render(); el = document.getElementById('fight-' + id); }
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash');
      }
    } else if (act === 'reset') {
      state.options = defaults(); saveOptions(); renderSettings(); render();
    } else if (act === 'clear-results') {
      delete state.results[state.eventId]; store.set('fcp.results', state.results); render();
    }
  });

  document.addEventListener('input', function (e) {
    const t = e.target;
    const act = t.getAttribute && t.getAttribute('data-action');
    if (act === 'weight') {
      const k = t.getAttribute('data-key');
      state.options.weights[k] = parseFloat(t.value);
      $('#o-' + k).textContent = parseFloat(t.value).toFixed(1);
      saveOptions(); render();
    } else if (act === 'market') {
      state.options.marketWeight = parseInt(t.value, 10) / 100;
      $('#o-market').textContent = t.value + '%';
      saveOptions(); render();
    }
  });

  document.addEventListener('change', function (e) {
    const t = e.target;
    const act = t.getAttribute && t.getAttribute('data-action');
    if (act === 'shrink') {
      state.options.qualityShrink = t.checked; saveOptions(); render();
    } else if (act === 'result-winner' || act === 'result-method') {
      const id = t.getAttribute('data-id');
      const ev = state.results[state.eventId] = state.results[state.eventId] || {};
      const cur = ev[id] || {};
      if (act === 'result-winner') cur.winner = t.value; else cur.method = t.value;
      if (!cur.winner && !cur.method) delete ev[id]; else ev[id] = cur;
      store.set('fcp.results', state.results);
      const y = window.scrollY;
      render();
      window.scrollTo(0, y);
    }
  });

  $('#settingsBtn').addEventListener('click', function () { openSettings(!$('#settings').classList.contains('open')); });
  $('#closeSettings').addEventListener('click', function () { openSettings(false); });
  $('#scrim').addEventListener('click', function () { openSettings(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') openSettings(false); });
  $('#themeBtn').addEventListener('click', toggleTheme);

  applyTheme();
  render();
})();

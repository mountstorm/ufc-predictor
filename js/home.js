/* Overview page: hero numbers, two charts, and a market card per fight. No dependencies. */
(function () {
  'use strict';

  const M = window.UFCModel;
  const FIGHTERS = window.UFC_FIGHTERS;
  const EVENTS = window.UFC_EVENTS;
  const $ = (s) => document.querySelector(s);
  const tip = $('#tip');
  const SVGNS = 'http://www.w3.org/2000/svg';

  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage unavailable */ } }
  };

  const h = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pct = (x) => Math.round(x * 100) + '%';
  const METHOD = { ko: 'KO/TKO', sub: 'Submission', dec: 'Decision', KO: 'KO/TKO', SUB: 'Submission', DEC: 'Decision' };
  const SHORT_METHOD = { KO: 'KO/TKO', SUB: 'Sub', DEC: 'Dec' };
  // Family name first for these fighters, so the "short" name is the first word.
  const FAMILY_FIRST = { 'Ko Seok-hyeon': 'Ko' };
  const short = (name) => FAMILY_FIRST[name] || name.split(' ').slice(-1)[0];

  const isGraded = (e) => e.bouts.some((b) => b.result);
  const isDecided = (r) => r.winner === 'a' || r.winner === 'b';
  const NO_WINNER = { draw: 'Draw', nc: 'No contest' };
  const hitLabel = (x) => x.hit == null ? (x.r ? NO_WINNER[x.r.winner] : '') : x.hit ? 'Hit' : 'Miss';
  const results = (e) => Object.fromEntries(e.bouts.filter((b) => b.result).map((b) => [b.id, b.result]));

  const state = {
    eventId: null,
    seg: 'all'
  };
  const fromHash = location.hash.slice(1);
  const latestGraded = EVENTS.filter(isGraded).sort((a, b) => b.date.localeCompare(a.date))[0];
  state.eventId = EVENTS.some((e) => e.id === fromHash) ? fromHash : (latestGraded || EVENTS[0]).id;

  /* ---------------- theme ---------------- */
  $('#themeBtn').addEventListener('click', () => {
    const cur = document.documentElement.getAttribute('data-theme') ||
      (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    const next = cur === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    store.set('fcp.theme', next);
  });

  /* ---------------- data prep ---------------- */
  function build(event) {
    const preds = M.predictEvent(event, FIGHTERS).sort((a, b) => a.bout.order - b.bout.order);
    const res = results(event);
    const sc = isGraded(event) ? M.scorecard(preds, res) : null;
    const rows = preds.map((p) => {
      const r = res[p.bout.id] || null;
      const pickName = p.pick.fighter.name;
      const mktPick = p.market ? (p.pick.who === 'a' ? p.market.a : p.market.b) : null;
      return {
        p, r, pickName,
        mktPick,
        // a draw or no contest is neither a hit nor a miss (the scorecard skips it too)
        hit: r && isDecided(r) ? r.winner === p.pick.who : null,
        winnerName: r ? (r.winner === 'a' ? p.A.name : r.winner === 'b' ? p.B.name : NO_WINNER[r.winner]) : null
      };
    });
    // expected hits over the fights that were actually graded (draws / no contests excluded)
    const expGraded = rows.filter((x) => x.hit != null).reduce((t, x) => t + x.p.pick.p, 0);
    return { event, preds, rows, sc, expGraded };
  }

  /* ---------------- render ---------------- */
  function render() {
    const event = EVENTS.find((e) => e.id === state.eventId);
    const D = build(event);
    document.title = event.short + ' · Fight Card Predictor';

    $('#eventSwitch').innerHTML = EVENTS.slice().sort((a, b) => a.date.localeCompare(b.date)).map((e) =>
      '<button type="button" data-ev="' + h(e.id) + '" aria-pressed="' + (e.id === state.eventId) + '">' +
      '<span class="dot' + (isGraded(e) ? ' live' : '') + '"></span>' + h(e.short.replace('UFC Vegas', 'Vegas')) + '</button>'
    ).join('');

    $('#home').innerHTML =
      hero(D) +
      '<div class="grid2">' +
        (D.sc ? lineCard(D) : dumbbellCard(D)) +
        (D.sc ? dumbbellCard(D) : finishCard(D)) +
      '</div>' +
      markets(D);

    drawCharts(D);
  }

  function hero(D) {
    const e = D.event;
    const date = M.parseDate(e.date).date;
    const dateStr = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
    const expHits = D.preds.reduce((s, p) => s + p.pick.p, 0);
    const expGraded = D.expGraded;
    const expFin = D.preds.reduce((s, p) => s + p.pFinish, 0);
    const kicker = '<div class="kicker">' + h(e.name) + ' <span class="badge ' + (D.sc ? 'graded' : 'upcoming') + '">' +
      (D.sc ? '● Graded' : 'Upcoming · ' + dateStr) + '</span></div>';

    if (D.sc) {
      const sc = D.sc;
      const fin = D.rows.filter((x) => x.r && x.r.method !== 'DEC').length;
      return '<section class="hero">' + kicker +
        '<h1 class="num">' + sc.modelHits + '<span class="of">/' + sc.graded + '</span></h1>' +
        '<p class="lede">picks landed on ' + h(dateStr) + '. The betting favourite went <b>' + sc.marketHits + '/' + sc.marketN + '</b>.</p>' +
        '<div class="tiles">' +
          tile('Hit rate', pct(sc.modelAccuracy), 'model expected ' + pct(expGraded / sc.graded)) +
          tile('Brier score', sc.brierModel.toFixed(3), 'market ' + sc.brierMarket.toFixed(3) + ' · lower is better') +
          tile('Finishes', fin + ' <small>/ ' + expFin.toFixed(1) + ' exp.</small>', 'actual vs expected') +
          tile('Method right', sc.methodHits + ' <small>/ ' + sc.graded + '</small>', 'winner and how it ended') +
        '</div></section>';
    }

    const withMkt = D.preds.filter((p) => p.market);
    const agree = withMkt.filter((p) => p.marketFav === p.pick.who).length;
    const strongest = D.preds.slice().sort((a, b) => b.pick.p - a.pick.p)[0];
    const gap = withMkt.slice().sort((a, b) => Math.abs(b.edgeA) - Math.abs(a.edgeA))[0];
    const gapPick = gap.edgeA > 0 ? gap.A : gap.B;
    const days = Math.round((date - Date.now()) / 864e5);
    return '<section class="hero">' + kicker +
      '<h1 class="num">' + D.preds.length + '<span class="of"> fights</span></h1>' +
      '<p class="lede">' + h(e.venue.split(',')[0]) + (days > 0 ? ', in ' + days + ' day' + (days === 1 ? '' : 's') : '') +
      '. The model expects to hit <b>' + expHits.toFixed(1) + '</b> of its picks.</p>' +
      '<div class="tiles">' +
        tile('Strongest pick', h(short(strongest.pick.fighter.name)) + ' <small>' + pct(strongest.pick.p) + '</small>', 'vs ' + h(strongest.pick.who === 'a' ? strongest.B.name : strongest.A.name)) +
        tile('Biggest gap vs market', h(short(gapPick.name)) + ' <small>+' + Math.round(Math.abs(gap.edgeA) * 100) + 'pp</small>', 'model above the odds') +
        tile('Agrees with favourite', agree + ' <small>/ ' + withMkt.length + '</small>', 'fights with a line') +
        tile('Expected finishes', expFin.toFixed(1) + ' <small>/ ' + D.preds.length + '</small>', 'KO, TKO or submission') +
      '</div></section>';
  }
  const tile = (l, v, s) => '<div class="tile"><div class="lbl">' + l + '</div><div class="val num">' + v + '</div><div class="sub">' + s + '</div></div>';

  function lineCard(D) {
    const sc = D.sc, expGraded = D.expGraded;
    const table = D.rows.map((x, i) => '<tr><td>' + (i + 1) + '</td><td>' + h(short(x.p.A.name)) + ' vs ' + h(short(x.p.B.name)) +
      '</td><td>' + h(short(x.pickName)) + ' ' + pct(x.p.pick.p) + '</td><td>' + h(short(x.winnerName)) + '</td><td>' + hitLabel(x) + '</td></tr>').join('');
    return '<div class="card">' +
      '<div class="card-h"><div><h2>Running score</h2><p>Correct picks, fight by fight, in the order they ran</p></div>' +
      '<div class="legend"><span><i class="key" style="background:var(--s-model)"></i>Model</span><span><i class="key" style="background:var(--s-market)"></i>Betting favourite</span><span><i class="key dash"></i>Expected</span></div></div>' +
      '<div class="big-read"><span class="v num">' + sc.modelHits + '</span><span class="d">correct · ' + (sc.modelHits - expGraded >= 0 ? '+' : '') +
      (sc.modelHits - expGraded).toFixed(1) + ' vs expected</span></div>' +
      '<div class="chart" id="lineChart"></div>' +
      '<details class="table-view"><summary>View as table</summary><div class="table-scroll"><table><thead><tr><th>#</th><th>Fight</th><th>Pick</th><th>Winner</th><th></th></tr></thead><tbody>' + table + '</tbody></table></div></details>' +
      '</div>';
  }

  function dumbbellCard(D) {
    const table = D.rows.map((x) => '<tr><td>' + h(x.pickName) + '</td><td>' + pct(x.p.pick.p) + '</td><td>' + (x.mktPick == null ? '-' : pct(x.mktPick)) + '</td>' +
      (D.sc ? '<td>' + hitLabel(x) + '</td>' : '') + '</tr>').join('');
    return '<div class="card">' +
      '<div class="card-h"><div><h2>Model vs market</h2><p>Win chance each side gives the model\'s pick</p></div>' +
      '<div class="legend"><span><i class="key dot" style="background:var(--s-model)"></i>Model</span><span><i class="key dot" style="background:var(--s-market)"></i>Market</span></div></div>' +
      '<div class="chart" id="dumbbell"></div>' +
      '<details class="table-view"><summary>View as table</summary><div class="table-scroll"><table><thead><tr><th>Pick</th><th>Model</th><th>Market</th>' + (D.sc ? '<th></th>' : '') + '</tr></thead><tbody>' + table + '</tbody></table></div></details>' +
      '</div>';
  }

  function finishCard(D) {
    return '<div class="card">' +
      '<div class="card-h"><div><h2>Will it end early?</h2><p>Chance of a KO, TKO or submission</p></div></div>' +
      '<div class="chart" id="finishBars"></div>' +
      '</div>';
  }

  function markets(D) {
    const segs = D.event.segments;
    const counts = { all: D.rows.length };
    D.rows.forEach((x) => { counts[x.p.bout.segment] = (counts[x.p.bout.segment] || 0) + 1; });
    if (state.seg !== 'all' && !segs[state.seg]) state.seg = 'all';
    const chips = ['all'].concat(Object.keys(segs)).map((k) =>
      '<button class="chip" type="button" data-seg="' + k + '" aria-pressed="' + (state.seg === k) + '">' +
      (k === 'all' ? 'Full card' : h(segs[k].label)) + '<span class="n">' + (counts[k] || 0) + '</span></button>').join('');
    const cards = D.rows.filter((x) => state.seg === 'all' || x.p.bout.segment === state.seg).map((x) => market(x, D)).join('');
    return '<div class="sec-h"><div><h2>Every fight</h2><p>' + (D.sc ? 'Model chance, the market line, and how it landed' : 'Model chance and where the market sits') + '</p></div>' +
      '<div class="chips" id="segChips">' + chips + '</div></div>' +
      '<div class="markets">' + cards + '</div>';
  }

  function market(x, D) {
    const p = x.p, b = p.bout, r = x.r;
    const seg = D.event.segments[b.segment].label;
    const div = M.DIVISIONS[b.division].name;
    let badge;
    if (r && x.hit == null) badge = '<span class="res na">= ' + h(NO_WINNER[r.winner]) + '</span>';
    else if (r) badge = x.hit ? '<span class="res hit">✓ Hit</span>' : '<span class="res miss">✕ Miss</span>';
    else badge = '<span class="res na">' + (b.order === 1 ? 'Main event' : 'Pick: ' + h(short(x.pickName))) + '</span>';

    const side = (who) => {
      const f = who === 'a' ? p.A : p.B;
      const prob = who === 'a' ? p.pA : p.pB;
      const won = r && r.winner === who;
      const lost = r && isDecided(r) && r.winner !== who;
      const rank = f.rank === 'C' ? ' · Champion' : f.rank ? ' · #' + f.rank : '';
      const how = won ? '<span class="tag">Won · ' + SHORT_METHOD[r.method] + ' R' + r.round + '</span>' : '';
      return '<div class="side' + (lost ? ' lose' : '') + '"><div class="nm" title="' + h(f.name) + '">' + h(f.name) + '</div>' +
        '<div class="pc num">' + pct(prob) + '</div>' +
        '<div class="meta">' + how + h(M.fmt.recStr(f.record)) + rank + (f.country ? ' · ' + h(f.country) : '') + '</div></div>';
    };
    const mkt = p.market ? '<span class="mkt" style="left:' + (p.market.a * 100).toFixed(1) + '%" title="Market: ' + pct(p.market.a) + ' ' + h(short(p.A.name)) + '"></span>' : '';
    const pickMethod = METHOD[p.pick.method] + (p.pick.method !== 'dec' ? ' R' + p.pick.round : '');

    return '<article class="mk" aria-label="' + h(p.A.name + ' vs ' + p.B.name) + '">' +
      '<div class="mk-top"><span>' + h(seg) + ' · ' + h(div) + (b.rounds === 5 ? ' · 5 rds' : '') + '</span>' + badge + '</div>' +
      side('a') +
      '<div class="split" role="img" aria-label="Model ' + pct(p.pA) + ' ' + h(p.A.name) + ', ' + pct(p.pB) + ' ' + h(p.B.name) + (p.market ? '; market ' + pct(p.market.a) : '') + '">' +
        '<i class="a" style="width:calc(' + (p.pA * 100).toFixed(1) + '% - 1px)"></i><i class="b" style="width:calc(' + (p.pB * 100).toFixed(1) + '% - 1px)"></i>' + mkt + '</div>' +
      side('b') +
      '<div class="mk-foot">' +
        '<span>Pick <b>' + h(short(x.pickName)) + ' · ' + pickMethod + '</b></span>' +
        (x.mktPick != null ? '<span class="mk-m">Market <b>' + pct(x.mktPick) + '</b></span>' : '<span>No line</span>') +
        '<span>Finish <b>' + pct(p.pFinish) + '</b></span>' +
        (p.dataQuality === 'low' ? '<span>Thin data</span>' : '') +
      '</div></article>';
  }

  /* ---------------- charts ---------------- */
  function el(tag, attrs, parent) {
    const n = document.createElementNS(SVGNS, tag);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }
  function svgIn(host, height) {
    host.innerHTML = '';
    const w = Math.max(280, host.clientWidth);
    const svg = el('svg', { viewBox: '0 0 ' + w + ' ' + height, height: height, role: 'img' }, host);
    return { svg, w };
  }
  function showTip(html, cx, cy) {
    tip.innerHTML = html;
    tip.hidden = false;
    const r = tip.getBoundingClientRect();
    let x = cx + 14, y = cy - r.height - 12;
    if (x + r.width > innerWidth - 8) x = cx - r.width - 14;
    if (x < 8) x = 8;
    if (y < 8) y = cy + 16;
    tip.style.left = x + 'px';
    tip.style.top = y + 'px';
  }
  const hideTip = () => { tip.hidden = true; };
  const sw = (c) => '<span class="sw" style="background:' + c + '"></span>';

  function drawCharts(D) {
    if (D.sc) drawLine(D);
    drawDumbbell(D);
    if (!D.sc) drawFinish(D);
  }

  function drawLine(D) {
    const host = $('#lineChart');
    if (!host) return;
    const H = Math.max(250, D.rows.length * 30 + 32 - 60);
    const { svg, w } = svgIn(host, H);
    svg.setAttribute('aria-label', 'Cumulative correct picks: model, betting favourite and expected, across the card');
    const n = D.rows.length;
    const pad = { l: 26, r: 92, t: 12, b: 28 };
    const iw = w - pad.l - pad.r, ih = H - pad.t - pad.b;
    const X = (i) => pad.l + (i / n) * iw;
    const Y = (v) => pad.t + ih - (v / n) * ih;

    const model = [0], mkt = [0], exp = [0];
    D.rows.forEach((x, i) => {
      model.push(model[i] + (x.hit ? 1 : 0));
      const mh = x.p.market && x.r ? (x.p.marketFav === x.r.winner ? 1 : 0) : 0;
      mkt.push(mkt[i] + mh);
      exp.push(exp[i] + (x.hit == null ? 0 : x.p.pick.p));
    });

    const step = n > 10 ? 4 : 2;
    for (let v = 0; v <= n; v += step) {
      el('line', { x1: pad.l, x2: pad.l + iw, y1: Y(v), y2: Y(v), stroke: 'var(--grid)', 'stroke-width': 1, 'stroke-dasharray': v === 0 ? '' : '2 4' }, svg);
      el('text', { x: pad.l - 8, y: Y(v) + 4, 'text-anchor': 'end' }, svg).textContent = v;
    }
    const every = iw / n < 22 ? 2 : 1;
    for (let i = 1; i <= n; i++) {
      if ((i % every) && i !== n) continue;
      el('text', { x: X(i), y: H - 8, 'text-anchor': 'middle' }, svg).textContent = i;
    }
    el('text', { x: pad.l, y: H - 8, 'text-anchor': 'start' }, svg).textContent = 'Fight';

    const path = (arr) => arr.map((v, i) => (i ? 'L' : 'M') + X(i).toFixed(1) + ',' + Y(v).toFixed(1)).join('');
    el('path', { d: path(exp), fill: 'none', stroke: 'var(--s-expected)', 'stroke-width': 2, 'stroke-dasharray': '4 4', 'stroke-linecap': 'round' }, svg);
    el('path', { d: path(mkt), fill: 'none', stroke: 'var(--s-market)', 'stroke-width': 2, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, svg);
    // soft area under the model line, Kalshi-style
    el('path', { d: path(model) + 'L' + X(n) + ',' + Y(0) + 'L' + X(0) + ',' + Y(0) + 'Z', fill: 'var(--s-model)', opacity: 0.08 }, svg);
    el('path', { d: path(model), fill: 'none', stroke: 'var(--s-model)', 'stroke-width': 2.5, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, svg);

    // direct end labels, nudged apart so equal values don't collide
    const ends = [
      { y: Y(model[n]), t: 'Model ' + model[n], c: 'var(--s-model)' },
      { y: Y(mkt[n]), t: 'Market ' + mkt[n], c: 'var(--s-market)' },
      { y: Y(exp[n]), t: 'Expected ' + exp[n].toFixed(1), c: 'var(--s-expected)' }
    ].sort((a, b) => a.y - b.y);
    for (let i = 1; i < ends.length; i++) if (ends[i].y - ends[i - 1].y < 16) ends[i].y = ends[i - 1].y + 16;
    ends.forEach((e) => {
      el('circle', { cx: X(n) + 10, cy: e.y, r: 4, fill: e.c }, svg);
      el('text', { x: X(n) + 18, y: e.y + 4, class: 'lab2' }, svg).textContent = e.t;
    });
    [[model, 'var(--s-model)'], [mkt, 'var(--s-market)']].forEach(([arr, c]) =>
      el('circle', { cx: X(n), cy: Y(arr[n]), r: 4.5, fill: c, stroke: 'var(--card)', 'stroke-width': 2 }, svg));

    // crosshair
    const cross = el('line', { y1: pad.t, y2: pad.t + ih, stroke: 'var(--text-3)', 'stroke-width': 1, opacity: 0 }, svg);
    const dots = [model, mkt, exp].map((_, k) => el('circle', { r: 5, fill: ['var(--s-model)', 'var(--s-market)', 'var(--s-expected)'][k], stroke: 'var(--card)', 'stroke-width': 2, opacity: 0 }, svg));
    const hit = el('rect', { x: pad.l, y: pad.t, width: iw + 4, height: ih, fill: 'transparent', style: 'cursor:crosshair' }, svg);
    const move = (ev) => {
      const box = svg.getBoundingClientRect();
      const sx = (ev.clientX - box.left) * (w / box.width);
      const i = Math.min(n, Math.max(1, Math.round(((sx - pad.l) / iw) * n)));
      const x = D.rows[i - 1];
      cross.setAttribute('x1', X(i)); cross.setAttribute('x2', X(i)); cross.setAttribute('opacity', 0.6);
      [model, mkt, exp].forEach((arr, k) => { dots[k].setAttribute('cx', X(i)); dots[k].setAttribute('cy', Y(arr[i])); dots[k].setAttribute('opacity', 1); });
      showTip('<b>Fight ' + i + ' · ' + h(short(x.p.A.name)) + ' vs ' + h(short(x.p.B.name)) + '</b><br>' +
        (x.hit == null ? h(x.winnerName) + ' (not graded)' : h(x.winnerName) + ' won by ' + h(SHORT_METHOD[x.r.method]) + (x.r.method === 'DEC' ? '' : ' R' + x.r.round)) + '<br>' +
        'Model picked ' + h(short(x.pickName)) + ' ' + pct(x.p.pick.p) + ' · ' + (x.hit == null ? '=' : x.hit ? '✓' : '✕') +
        '<div style="margin-top:6px">' +
        '<div class="row"><span>' + sw('var(--s-model)') + 'Model</span><b>' + model[i] + '</b></div>' +
        '<div class="row"><span>' + sw('var(--s-market)') + 'Favourite</span><b>' + mkt[i] + '</b></div>' +
        '<div class="row"><span>' + sw('var(--s-expected)') + 'Expected</span><b>' + exp[i].toFixed(1) + '</b></div></div>', ev.clientX, ev.clientY);
    };
    hit.addEventListener('pointermove', move);
    hit.addEventListener('pointerdown', move);
    hit.addEventListener('pointerleave', () => { cross.setAttribute('opacity', 0); dots.forEach((d) => d.setAttribute('opacity', 0)); hideTip(); });
  }

  function drawDumbbell(D) {
    const host = $('#dumbbell');
    if (!host) return;
    const rows = D.rows;
    const rowH = 30;
    const pad = { l: 122, r: D.sc ? 30 : 10, t: 6, b: 26 };
    const H = pad.t + rows.length * rowH + pad.b;
    const { svg, w } = svgIn(host, H);
    svg.setAttribute('aria-label', 'Model and market win chance for each of the model\'s picks');
    const iw = w - pad.l - pad.r;
    const X = (v) => pad.l + v * iw;

    [0, 0.25, 0.5, 0.75, 1].forEach((v) => {
      el('line', { x1: X(v), x2: X(v), y1: pad.t, y2: H - pad.b, stroke: 'var(--grid)', 'stroke-width': v === 0.5 ? 1.5 : 1, 'stroke-dasharray': v === 0.5 ? '' : '2 4' }, svg);
      el('text', { x: X(v), y: H - 8, 'text-anchor': v === 0 ? 'start' : v === 1 ? 'end' : 'middle' }, svg).textContent = Math.round(v * 100) + '%';
    });

    rows.forEach((x, i) => {
      const cy = pad.t + i * rowH + rowH / 2;
      const g = el('g', { style: 'cursor:default' }, svg);
      el('rect', { x: 0, y: cy - rowH / 2, width: w, height: rowH, fill: 'transparent' }, g);
      const nm = short(x.pickName);
      el('text', { x: pad.l - 12, y: cy + 4, 'text-anchor': 'end', class: x.r && !x.hit ? 'lab2' : 'lab' }, g).textContent = nm.length > 15 ? nm.slice(0, 14) + '…' : nm;
      const m = x.p.pick.p, k = x.mktPick;
      if (k != null) el('line', { x1: X(Math.min(m, k)), x2: X(Math.max(m, k)), y1: cy, y2: cy, stroke: 'var(--text-3)', 'stroke-width': 2, opacity: 0.55, 'stroke-linecap': 'round' }, g);
      if (k != null) el('circle', { cx: X(k), cy, r: 5.5, fill: 'var(--s-market)', stroke: 'var(--card)', 'stroke-width': 2 }, g);
      el('circle', { cx: X(m), cy, r: 5.5, fill: 'var(--s-model)', stroke: 'var(--card)', 'stroke-width': 2 }, g);
      if (D.sc) {
        el('text', { x: w - 4, y: cy + 5, 'text-anchor': 'end', style: 'font-weight:800;font-size:14px;fill:' + (x.hit == null ? 'var(--text-3)' : x.hit ? 'var(--win)' : 'var(--loss)') }, g).textContent = x.hit == null ? '=' : x.hit ? '✓' : '✕';
      }
      const gap = k == null ? null : Math.round((m - k) * 100);
      const show = (ev) => showTip('<b>' + h(x.pickName) + '</b> over ' + h(x.p.pick.who === 'a' ? x.p.B.name : x.p.A.name) +
        '<div style="margin-top:6px"><div class="row"><span>' + sw('var(--s-model)') + 'Model</span><b>' + pct(m) + '</b></div>' +
        '<div class="row"><span>' + sw('var(--s-market)') + 'Market</span><b>' + (k == null ? 'no line' : pct(k)) + '</b></div>' +
        (gap != null ? '<div class="row"><span>Gap</span><b>' + (gap > 0 ? '+' : '') + gap + 'pp</b></div>' : '') + '</div>' +
        (x.r ? '<div style="margin-top:6px">' + (x.hit == null ? '= ' + h(x.winnerName) : (x.hit ? '✓ ' : '✕ ') + h(x.winnerName) + ' won') + '</div>' : ''), ev.clientX, ev.clientY);
      g.addEventListener('pointermove', show);
      g.addEventListener('pointerdown', show);
      g.addEventListener('pointerleave', hideTip);
    });
  }

  function drawFinish(D) {
    const host = $('#finishBars');
    if (!host) return;
    const rows = D.rows.slice().sort((a, b) => b.p.pFinish - a.p.pFinish);
    const rowH = 30;
    const pad = { l: 150, r: 44, t: 6, b: 6 };
    const H = pad.t + rows.length * rowH + pad.b;
    const { svg, w } = svgIn(host, H);
    svg.setAttribute('aria-label', 'Chance each fight ends in a finish');
    const iw = w - pad.l - pad.r;
    el('line', { x1: pad.l + iw * 0.5, x2: pad.l + iw * 0.5, y1: pad.t, y2: H - pad.b, stroke: 'var(--grid)', 'stroke-dasharray': '2 4' }, svg);
    rows.forEach((x, i) => {
      const cy = pad.t + i * rowH + rowH / 2;
      const g = el('g', {}, svg);
      el('rect', { x: 0, y: cy - rowH / 2, width: w, height: rowH, fill: 'transparent' }, g);
      el('text', { x: pad.l - 12, y: cy + 4, 'text-anchor': 'end', class: 'lab' }, g).textContent = short(x.p.A.name) + ' – ' + short(x.p.B.name);
      const bw = Math.max(4, x.p.pFinish * iw);
      el('rect', { x: pad.l, y: cy - 7, width: bw, height: 14, rx: 4, fill: 'var(--s-model)' }, g);
      el('text', { x: pad.l + bw + 6, y: cy + 4, class: 'lab2' }, g).textContent = pct(x.p.pFinish);
      const show = (ev) => showTip('<b>' + h(x.p.A.name) + ' vs ' + h(x.p.B.name) + '</b><br>Finish ' + pct(x.p.pFinish) + ' · Decision ' + pct(x.p.pDistance) +
        '<br>Under 2.5 rounds ' + pct(x.p.under25), ev.clientX, ev.clientY);
      g.addEventListener('pointermove', show);
      g.addEventListener('pointerdown', show);
      g.addEventListener('pointerleave', hideTip);
    });
  }

  /* ---------------- events ---------------- */
  document.addEventListener('click', (ev) => {
    const evBtn = ev.target.closest('[data-ev]');
    if (evBtn) {
      state.eventId = evBtn.getAttribute('data-ev');
      state.seg = 'all';
      history.replaceState(null, '', '#' + state.eventId);
      render();
      return;
    }
    const segBtn = ev.target.closest('[data-seg]');
    if (segBtn) {
      state.seg = segBtn.getAttribute('data-seg');
      const y = scrollY;
      render();
      scrollTo(0, y);
    }
  });
  window.addEventListener('hashchange', () => {
    const id = location.hash.slice(1);
    if (EVENTS.some((e) => e.id === id) && id !== state.eventId) { state.eventId = id; state.seg = 'all'; render(); }
  });
  let rz;
  let lastW = innerWidth;
  window.addEventListener('resize', () => {
    if (innerWidth === lastW) return;
    lastW = innerWidth;
    clearTimeout(rz);
    rz = setTimeout(() => drawCharts(build(EVENTS.find((e) => e.id === state.eventId))), 120);
  });
  window.addEventListener('scroll', hideTip, { passive: true });

  render();
})();

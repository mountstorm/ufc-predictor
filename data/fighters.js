/*
 * Fighter database.
 *
 * Collected 2026-11-05 (UFC 334, Vegas 124) and 2026-11-29 (Riyadh, Dec 5) from public reporting (UFC.com, Tapology, Sherdog, ESPN,
 * UFCStats, Cageside Press, Bloody Elbow, MMA Fighting and others, via web
 * search). See data/events.js -> sources, and README.md -> "Data".
 *
 * HOW TO READ / EDIT
 *   record      career pro record  { w, l, d, nc }
 *   ufc         UFC-only record     { w, l, d, nc }   (null = unknown)
 *   winMethods  career wins by method   { ko, sub, dec } (null = unknown)
 *   lossMethods career losses by method { ko, sub, dec } (null = unknown)
 *   methodsApprox  true when the method split is an estimate, not a verified count
 *   age / heightIn / reachIn  at fight time; null = not verified
 *   rank        'C' = champion, number = UFC ranking, null = unranked
 *   formerChamp true for ex-UFC champions who are currently unranked
 *   titleExp    has fought for a UFC title (5-round championship experience)
 *   recent      most recent first. Only fights confirmed by a source are listed.
 *                 date: 'YYYY-MM-DD', 'YYYY-MM' or 'YYYY' (lower precision = date not verified)
 *                 res: 'W' | 'L' | 'D' | 'NC' | '?'  ('?' = took place, result not verified)
 *                 method: 'KO' (KO/TKO) | 'SUB' | 'DEC' | 'NC' | 'UNK'
 *                 lvl: 'title' | 'ranked' (opponent ranked at the time) | 'ufc' | 'regional'
 *   streak      only used when no recent fights are listed (+N wins, -N losses)
 *   quality     'high' | 'medium' | 'low' - how complete/verified this profile is.
 *               The model shrinks predictions toward 50/50 when quality is lower.
 */
(function (root) {
  'use strict';

  const FIGHTERS = {
    /* ================================================================
     * UFC 334 - Nov 14, 2026 - Madison Square Garden
     * ================================================================ */
    gane: {
      name: 'Ciryl Gane', nick: 'Bon Gamin', country: 'France', division: 'HW',
      record: { w: 14, l: 2, d: 0, nc: 1 }, ufc: { w: 11, l: 2, d: 0, nc: 1 },
      winMethods: { ko: 7, sub: 3, dec: 4 }, lossMethods: { ko: 0, sub: 1, dec: 1 }, methodsApprox: true,
      age: 36, heightIn: 76, reachIn: 81, stance: 'Orthodox',
      rank: 'C', titleExp: true,
      recent: [
        { date: '2026-06-14', opp: 'Alex Pereira', res: 'W', method: 'KO', rd: 2, time: '1:27', event: 'UFC Freedom 250', lvl: 'title', note: 'Won interim title' },
        { date: '2025-10-25', opp: 'Tom Aspinall', res: 'NC', method: 'NC', rd: 1, time: '4:35', event: 'UFC 321', lvl: 'title', note: 'Accidental eye poke' },
        { date: '2024-12-07', opp: 'Alexander Volkov', res: 'W', method: 'DEC', rd: 3, note: 'Split decision', event: 'UFC 310', lvl: 'ranked' },
        { date: '2023-09-02', opp: 'Serghei Spivac', res: 'W', method: 'KO', rd: 1, event: 'UFC Paris', lvl: 'ranked' },
        { date: '2023-03-04', opp: 'Jon Jones', res: 'L', method: 'SUB', rd: 1, event: 'UFC 285', lvl: 'title', note: 'Guillotine' },
        { date: '2022-09-03', opp: 'Tai Tuivasa', res: 'W', method: 'KO', rd: 3, event: 'UFC Paris', lvl: 'ranked' }
      ],
      quality: 'high',
      notes: 'Promoted to undisputed champion (Sept 2026) after Tom Aspinall vacated. Losses: Ngannou (UD), Jones (SUB).'
    },
    hokit: {
      name: 'Josh Hokit', nick: 'The Fresno Kid', country: 'USA', division: 'HW',
      record: { w: 10, l: 0, d: 0, nc: 0 }, ufc: { w: 4, l: 0, d: 0, nc: 0 },
      winMethods: { ko: 6, sub: 3, dec: 1 }, lossMethods: { ko: 0, sub: 0, dec: 0 }, methodsApprox: true,
      age: 29, heightIn: 73, reachIn: 73, stance: 'Orthodox',
      rank: 6, titleExp: false,
      recent: [
        { date: '2026-06-14', opp: 'Derrick Lewis', res: 'W', method: 'KO', rd: 2, event: 'UFC Freedom 250', lvl: 'ranked' },
        { date: '2026-04-11', opp: 'Curtis Blaydes', res: 'W', method: 'DEC', rd: 3, event: 'UFC 327', lvl: 'ranked', note: 'Unanimous; record sig. strikes for a 3-round HW fight' },
        { date: '2026-01-24', opp: 'Denzel Freeman', res: 'W', method: 'KO', rd: 1, event: 'UFC 324', lvl: 'ufc' },
        { date: '2025-11-08', opp: 'Max Gimenis', res: 'W', method: 'KO', rd: 1, event: 'UFC Fight Night', lvl: 'ufc' }
      ],
      quality: 'medium',
      notes: 'Former Fresno State wrestler/football player. Turns 29 on Nov 12. Method split from one aggregator. Gives up 3" height and ~8" reach.'
    },
    harrison: {
      name: 'Kayla Harrison', nick: '', country: 'USA', division: 'WBW',
      record: { w: 19, l: 1, d: 0, nc: 0 }, ufc: { w: 3, l: 0, d: 0, nc: 0 },
      winMethods: { ko: 7, sub: 8, dec: 4 }, lossMethods: { ko: 0, sub: 0, dec: 1 }, methodsApprox: true,
      age: 36, heightIn: 68, reachIn: 66, stance: 'Orthodox',
      rank: 'C', titleExp: true,
      recent: [
        { date: '2025-06-07', opp: 'Julianna Peña', res: 'W', method: 'SUB', rd: 2, event: 'UFC 316', lvl: 'title', note: 'Kimura - won title' },
        { date: '2024-10-05', opp: 'Ketlen Vieira', res: 'W', method: 'SUB', rd: 2, event: 'UFC 307', lvl: 'ranked' },
        { date: '2024-04-13', opp: 'Holly Holm', res: 'W', method: 'SUB', rd: 2, event: 'UFC 300', lvl: 'ranked' }
      ],
      quality: 'medium',
      notes: 'Two-time Olympic judo gold medalist. Only loss: Larissa Pacheco (UD, PFL 2022). Withdrew from the Jan 2026 Nunes booking (UFC 324) for neck surgery (herniated discs). ~17 months out of competition. Pre-UFC PFL fights are not listed.'
    },
    nunes: {
      name: 'Amanda Nunes', nick: 'The Lioness', country: 'Brazil', division: 'WBW',
      record: { w: 23, l: 5, d: 0, nc: 0 }, ufc: { w: 16, l: 2, d: 0, nc: 0 },
      winMethods: { ko: 13, sub: 4, dec: 6 }, lossMethods: { ko: 1, sub: 2, dec: 2 }, methodsApprox: true,
      age: 38, heightIn: 68, reachIn: 69, stance: 'Orthodox',
      rank: null, formerChamp: true, titleExp: true,
      recent: [
        { date: '2023-06-10', opp: 'Irene Aldana', res: 'W', method: 'DEC', rd: 5, event: 'UFC 289', lvl: 'title' },
        { date: '2022-07-30', opp: 'Julianna Peña', res: 'W', method: 'DEC', rd: 5, event: 'UFC 277', lvl: 'title' },
        { date: '2021-12-11', opp: 'Julianna Peña', res: 'L', method: 'SUB', rd: 2, event: 'UFC 269', lvl: 'title', note: 'Rear-naked choke' },
        { date: '2021-03-06', opp: 'Megan Anderson', res: 'W', method: 'SUB', rd: 1, event: 'UFC 259', lvl: 'title' },
        { date: '2020-06-06', opp: 'Felicia Spencer', res: 'W', method: 'DEC', rd: 5, event: 'UFC 250', lvl: 'title' }
      ],
      quality: 'high',
      notes: 'Former two-division champion, returning from retirement (last fight June 2023, ~41 months). 13 career KO wins.'
    },
    borralho: {
      name: 'Caio Borralho', nick: 'The Natural', country: 'Brazil', division: 'MW',
      record: { w: 18, l: 2, d: 0, nc: 1 }, ufc: { w: 7, l: 1, d: 0, nc: 1 },
      winMethods: { ko: 6, sub: 5, dec: 7 }, lossMethods: { ko: 0, sub: 0, dec: 2 }, methodsApprox: true,
      age: 33, heightIn: 74, reachIn: 75, stance: 'Southpaw',
      rank: 6, titleExp: false,
      recent: [
        { date: '2026-03-07', opp: 'Reinier de Ridder', res: 'W', method: 'DEC', rd: 3, event: 'UFC 326', lvl: 'ranked' },
        { date: '2025-09-06', opp: 'Nassourdine Imavov', res: 'L', method: 'DEC', rd: 5, event: 'UFC Paris', lvl: 'ranked' },
        { date: '2024-08-24', opp: 'Jared Cannonier', res: 'W', method: 'DEC', rd: 5, event: 'UFC Fight Night', lvl: 'ranked' },
        { date: '2024-05-04', opp: 'Paul Craig', res: 'W', method: 'KO', rd: 2, event: 'UFC 301', lvl: 'ranked' }
      ],
      quality: 'high',
      notes: 'Both career losses are decisions (Carvalho 2015, Imavov 2025). Never finished.'
    },
    belgaroui: {
      name: 'Yousri Belgaroui', nick: '', country: 'Tunisia / Netherlands', division: 'MW',
      record: { w: 11, l: 3, d: 0, nc: 0 }, ufc: { w: 3, l: 0, d: 0, nc: 0 },
      winMethods: { ko: 9, sub: 0, dec: 2 }, lossMethods: null, methodsApprox: true,
      age: 34, heightIn: 76, reachIn: 79, stance: 'Orthodox',
      rank: null, titleExp: false,
      recent: [
        { date: '2026-09-12', opp: 'Djorden Santos', res: 'W', method: 'KO', rd: 1, event: 'Noche UFC', lvl: 'ufc' },
        { date: '2026-03-28', opp: 'Mansur Abdul-Malik', res: 'W', method: 'KO', rd: 3, event: 'UFC Fight Night', lvl: 'ufc' },
        { date: '2025-10-18', opp: 'Azamat Bekoev', res: 'W', method: 'KO', rd: 3, event: 'UFC Fight Night', lvl: 'ufc' }
      ],
      quality: 'medium',
      notes: 'Former kickboxer. 3-0 UFC, all TKOs in 11 months. 9 of 11 wins by KO/TKO. Reach listed 79" vs Borralho 75".'
    },
    medic: {
      name: 'Uroš Medić', nick: 'The Doctor', country: 'Serbia', division: 'WW',
      record: { w: 14, l: 3, d: 0, nc: 0 }, ufc: { w: 8, l: 3, d: 0, nc: 0 },
      winMethods: { ko: 12, sub: 1, dec: 1 }, lossMethods: { ko: 1, sub: 2, dec: 0 }, methodsApprox: true,
      age: 33, heightIn: 72, reachIn: 73, stance: 'Southpaw',
      rank: 10, titleExp: false,
      recent: [
        { date: '2026-08-01', opp: 'Daniel Rodriguez', res: 'W', method: 'KO', rd: 1, time: '0:30', event: 'UFC Belgrade', lvl: 'ufc' },
        { date: '2026', opp: 'Geoff Neal', res: 'W', method: 'KO', rd: 1, time: '1:19', event: 'UFC Houston', lvl: 'ufc' },
        { date: '2025', opp: 'Muslim Salikhov', res: 'W', method: 'KO', rd: 1, time: '1:03', lvl: 'ufc' },
        { date: '2025', opp: 'Gilbert Urbina', res: 'W', method: 'KO', rd: 1, time: '1:03', lvl: 'ufc' },
        { date: '2025-01', opp: 'Punahele Soriano', res: 'L', method: 'KO', lvl: 'ufc' }
      ],
      quality: 'medium',
      notes: 'Four straight first-round KOs, all under 1:20. UFC losses: 1 KO, 2 submissions. Exact dates of the Urbina / Salikhov / Neal wins not verified.'
    },
    holland: {
      name: 'Kevin Holland', nick: 'Trailblazer', country: 'USA', division: 'WW',
      record: { w: 29, l: 15, d: 0, nc: 1 }, ufc: null,
      winMethods: { ko: 13, sub: 9, dec: 7 }, lossMethods: { ko: 3, sub: 5, dec: 7 }, methodsApprox: true,
      age: 34, heightIn: 75, reachIn: 81, stance: 'Orthodox',
      rank: 14, titleExp: false,
      recent: [
        { date: '2026-04-11', opp: 'Randy Brown', res: 'W', method: 'DEC', rd: 3, event: 'UFC 327', lvl: 'ufc' },
        { date: '2025-10-18', opp: 'Mike Malott', res: 'L', method: 'DEC', rd: 3, event: 'UFC Fight Night', lvl: 'ufc' },
        { date: '2025-07-19', opp: 'Daniel Rodriguez', res: 'L', method: 'DEC', rd: 3, event: 'UFC 318', lvl: 'ufc' }
      ],
      quality: 'medium',
      notes: '3-4 in his last seven. A July 2026 bout vs Jacobe Smith was scrapped (injury). Lost a decision to Daniel Rodriguez, whom Medić KO\'d in 30 seconds.'
    },
    hasan: {
      name: 'Bilal Hasan', nick: 'The IndoNinja', country: 'USA', division: 'FLW',
      record: { w: 10, l: 0, d: 0, nc: 1 }, ufc: { w: 1, l: 0, d: 0, nc: 0 },
      winMethods: null, lossMethods: { ko: 0, sub: 0, dec: 0 }, methodsApprox: false,
      age: null, heightIn: null, reachIn: null, stance: null,
      rank: null, titleExp: false,
      recent: [
        { date: '2026-08-29', opp: 'Nilson Rojas', res: 'W', method: 'KO', rd: 2, time: '2:28', event: 'UFC Shanghai', lvl: 'ufc', note: 'Rojas was 9-0; Performance of the Night' }
      ],
      quality: 'medium',
      notes: 'Unbeaten; described as a knockout artist. Quick turnaround (~11 weeks).'
    },
    gurule: {
      name: 'Luis Gurule', nick: '', country: 'USA', division: 'FLW',
      record: { w: 11, l: 4, d: 0, nc: 0 }, ufc: { w: 1, l: 4, d: 0, nc: 0 },
      winMethods: null, lossMethods: { ko: 1, sub: 1, dec: 2 }, methodsApprox: false,
      age: null, heightIn: null, reachIn: null, stance: null,
      rank: null, titleExp: false,
      recent: [
        { date: '2026-05', opp: 'Rei Tsuruya', res: 'L', method: 'SUB', rd: 1, event: 'UFC Macau', lvl: 'ufc', note: 'Rear-naked choke' },
        { date: '2026-04', opp: 'Daniel Barez', res: 'W', method: 'DEC', event: 'UFC', lvl: 'ufc', note: 'Only UFC win (~2 weeks before Tsuruya)' },
        { date: '2026-02-21', opp: 'Alden Coria', res: 'L', method: 'DEC', lvl: 'ufc' },
        { date: '2025-09', opp: 'Jesus Aguilar', res: 'L', method: 'DEC', lvl: 'ufc' },
        { date: '2025-04', opp: "Ode' Osbourne", res: 'L', method: 'KO', lvl: 'ufc' }
      ],
      quality: 'medium',
      notes: 'Lost four of last five. Some sources list 11-3; 11-4 (MMA Fighting) used here.'
    },
    thompson: {
      name: 'Stephen Thompson', nick: 'Wonderboy', country: 'USA', division: 'WW',
      record: { w: 17, l: 9, d: 1, nc: 0 }, ufc: { w: 12, l: 9, d: 1, nc: 0 },
      winMethods: { ko: 8, sub: 0, dec: 9 }, lossMethods: { ko: 2, sub: 0, dec: 7 }, methodsApprox: true,
      age: 43, heightIn: 72, reachIn: 75, stance: 'Orthodox',
      rank: null, titleExp: true,
      recent: [
        { date: '2025-07-12', opp: 'Gabriel Bonfim', res: 'L', method: 'DEC', rd: 3, event: 'UFC on ESPN 70', lvl: 'ufc', note: 'Split decision' },
        { date: '2024-12-14', opp: 'Joaquin Buckley', res: 'L', method: 'KO', rd: 3, event: 'UFC Tampa', lvl: 'ranked' },
        { date: '2022-12-03', opp: 'Kevin Holland', res: 'W', method: 'KO', rd: 4, event: 'UFC Orlando', lvl: 'ranked', note: 'Corner stoppage' }
      ],
      quality: 'medium',
      notes: 'Announced retirement fight. Two-time welterweight title challenger. Last win was December 2022. ~16 months since his last fight.'
    },
    radtke: {
      name: 'Charles Radtke', nick: 'Chuck Buffalo', country: 'USA', division: 'WW',
      record: { w: 12, l: 5, d: 0, nc: 0 }, ufc: { w: 5, l: 2, d: 0, nc: 0 },
      winMethods: null, lossMethods: null, methodsApprox: false,
      age: null, heightIn: null, reachIn: null, stance: 'Orthodox',
      rank: null, titleExp: false,
      recent: [
        { date: '2026-04-11', opp: 'Francisco Prado', res: 'W', method: 'DEC', rd: 3, event: 'UFC 327', lvl: 'ufc', note: 'Short-notice replacement; survived eye poke and choke' },
        { date: '2025-11-01', opp: 'Daniel Frunza', res: 'W', method: 'SUB', rd: 3, time: '4:29', event: 'UFC Fight Night', lvl: 'ufc' },
        { date: '2025-05-10', opp: 'Mike Malott', res: 'L', method: 'KO', rd: 2, time: '0:26', event: 'UFC 315', lvl: 'ufc' }
      ],
      quality: 'medium',
      notes: 'Two-fight win streak. Age/height/reach not verified for this dataset.'
    },
    dober: {
      name: 'Drew Dober', nick: '', country: 'USA', division: 'LW',
      record: { w: 29, l: 15, d: 0, nc: 1 }, ufc: null,
      winMethods: { ko: 15, sub: 8, dec: 6 }, lossMethods: { ko: 5, sub: 4, dec: 6 }, methodsApprox: true,
      age: 38, heightIn: 68, reachIn: 70, stance: 'Southpaw',
      rank: null, titleExp: false,
      recent: [
        { date: '2026-03-07', opp: 'Michael Johnson', res: 'W', method: 'KO', rd: 2, event: 'UFC 326', lvl: 'ufc' },
        { date: '2025', opp: 'Manuel Torres', res: 'L', method: 'UNK', lvl: 'ufc' },
        { date: '2024', opp: 'Jean Silva', res: 'L', method: 'KO', rd: 1, lvl: 'ufc' }
      ],
      quality: 'low',
      notes: 'Holds the UFC lightweight record for KOs (11). Method split is an estimate. Dates/method of the Torres and Silva losses not verified.'
    },
    duncan: {
      name: 'Chris Duncan', nick: 'The Problem', country: 'Scotland', division: 'LW',
      record: { w: 15, l: 3, d: 0, nc: 0 }, ufc: null,
      winMethods: null, lossMethods: null, methodsApprox: false,
      age: null, heightIn: null, reachIn: null, stance: 'Orthodox',
      rank: null, titleExp: false,
      recent: [
        { date: '2026-04-04', opp: 'Renato Moicano', res: 'L', method: 'SUB', rd: 2, time: '3:14', event: 'UFC Fight Night (main event)', lvl: 'ranked', note: 'Face crank' }
      ],
      quality: 'low',
      notes: 'Earned a main-event slot vs Moicano. Absorbs ~4.57 significant strikes/min (UFCalendar). Earlier results not verified for this dataset.'
    },
    miller: {
      name: 'Jim Miller', nick: 'A-10', country: 'USA', division: 'LW',
      record: { w: 39, l: 19, d: 0, nc: 1 }, ufc: { w: 28, l: 18, d: 0, nc: 1 },
      winMethods: { ko: 9, sub: 19, dec: 11 }, lossMethods: { ko: 6, sub: 3, dec: 10 }, methodsApprox: true,
      age: 43, heightIn: 68, reachIn: 71, stance: 'Southpaw',
      rank: null, titleExp: false,
      recent: [
        { date: '2026-05-09', opp: 'Jared Gordon', res: 'W', method: 'SUB', rd: 1, time: '3:29', event: 'UFC 328', lvl: 'ufc', note: 'Guillotine' }
      ],
      quality: 'medium',
      notes: 'Most fights and most wins in UFC history. Method split is an estimate.'
    },
    mckinney: {
      name: 'Terrance McKinney', nick: 'T.Wrecks', country: 'USA', division: 'LW',
      record: { w: 18, l: 9, d: 0, nc: 0 }, ufc: { w: 8, l: 6, d: 0, nc: 0 },
      winMethods: { ko: 11, sub: 6, dec: 1 }, lossMethods: { ko: 4, sub: 5, dec: 0 }, methodsApprox: true,
      age: 32, heightIn: 70, reachIn: 72, stance: 'Orthodox',
      rank: null, titleExp: false,
      recent: [
        { date: '2026-07-11', opp: 'King Green', res: 'L', method: 'KO', rd: 1, time: '4:59', event: 'UFC 329', lvl: 'ufc' },
        { date: '2026-03-28', opp: 'Kyle Nelson', res: 'W', method: 'KO', rd: 1, event: 'UFC Fight Night', lvl: 'ufc' }
      ],
      quality: 'medium',
      notes: 'High-variance finisher - nearly every fight ends early, both ways. Method split is an estimate.'
    },
    djohnson: {
      name: 'Donte Johnson', nick: 'Lockjaw', country: 'USA', division: 'MW',
      record: { w: 9, l: 0, d: 0, nc: 0 }, ufc: { w: 3, l: 0, d: 0, nc: 0 },
      winMethods: { ko: 7, sub: 1, dec: 1 }, lossMethods: { ko: 0, sub: 0, dec: 0 }, methodsApprox: false,
      age: null, heightIn: null, reachIn: null, stance: null,
      rank: null, titleExp: false,
      recent: [
        { date: '2026-08-15', opp: 'Eric McConico', res: 'W', method: 'KO', rd: 1, time: '1:38', event: 'UFC 330', lvl: 'ufc' },
        { date: '2026-03-07', opp: 'Cody Brundage', res: 'W', method: 'DEC', rd: 3, event: 'UFC 326', lvl: 'ufc', note: 'Split decision' },
        { date: '2025-11-01', opp: 'Sedriques Dumas', res: 'W', method: 'SUB', rd: 2, time: '1:25', event: 'UFC Fight Night', lvl: 'ufc' }
      ],
      quality: 'medium',
      notes: 'Unbeaten prospect. Original opponent Baisangur Susurkaev withdrew (late Sept).'
    },
    almeida: {
      name: 'César Almeida', nick: '', country: 'Brazil', division: 'MW',
      record: { w: 7, l: 3, d: 0, nc: 0 }, ufc: { w: 3, l: 3, d: 0, nc: 0 },
      winMethods: null, lossMethods: { ko: 1, sub: 0, dec: 2 }, methodsApprox: false,
      age: null, heightIn: null, reachIn: null, stance: null,
      rank: null, titleExp: false,
      recent: [
        { date: '2026-07-11', opp: 'Damian Pinas', res: 'L', method: 'KO', rd: 1, time: '4:44', event: 'UFC 329', lvl: 'ufc', note: 'First stoppage loss of his career' }
      ],
      quality: 'medium',
      notes: 'Replacement for Susurkaev (accepted ~6 weeks out).'
    },
    chiasson: {
      name: 'Macy Chiasson', nick: '', country: 'USA', division: 'WBW',
      record: { w: 10, l: 6, d: 0, nc: 0 }, ufc: { w: 8, l: 6, d: 0, nc: 0 },
      winMethods: { ko: 3, sub: 3, dec: 4 }, lossMethods: { ko: 1, sub: 0, dec: 5 }, methodsApprox: true,
      age: 35, heightIn: 71, reachIn: 72, stance: 'Orthodox',
      rank: 14, titleExp: false,
      recent: [
        { date: '2026-02-28', opp: 'Ailin Perez', res: 'L', method: 'UNK', lvl: 'ranked' },
        { date: '2025', opp: 'Yana Santos', res: 'L', method: 'UNK', lvl: 'ranked' },
        { date: '2025', opp: 'Ketlen Vieira', res: 'L', method: 'UNK', lvl: 'ranked' },
        { date: '2024-06', opp: 'Mayra Bueno Silva', res: 'W', method: 'KO', lvl: 'ranked' },
        { date: '2024-03', opp: 'Pannie Kianzad', res: 'W', method: 'SUB', lvl: 'ranked' }
      ],
      quality: 'medium',
      notes: 'On a three-fight skid. Win method split (3 KO / 3 SUB / 4 DEC) per Fightomic; loss split is an estimate.'
    },
    mesquita: {
      name: 'Bia Mesquita', nick: '', country: 'Brazil', division: 'WBW',
      record: { w: 8, l: 0, d: 0, nc: 0 }, ufc: { w: 3, l: 0, d: 0, nc: 0 },
      winMethods: null, lossMethods: { ko: 0, sub: 0, dec: 0 }, methodsApprox: false,
      age: null, heightIn: null, reachIn: null, stance: null,
      rank: 12, titleExp: false,
      recent: [
        { date: '2026-06-20', opp: 'Melissa Mullins', res: 'W', method: 'SUB', rd: 1, time: '3:16', event: 'UFC Vegas 119', lvl: 'ufc', note: 'Armbar after early adversity' },
        { date: '2026-03', opp: 'Montserrat Rendon', res: 'W', method: 'UNK', event: 'UFC Fight Night', lvl: 'ufc' }
      ],
      quality: 'medium',
      notes: 'Decorated BJJ world champion. Unbeaten.'
    },
    gordon: {
      name: 'Jared Gordon', nick: 'Flash', country: 'USA', division: 'LW',
      record: { w: 21, l: 9, d: 0, nc: 1 }, ufc: { w: 9, l: 8, d: 0, nc: 1 },
      winMethods: null, lossMethods: null, methodsApprox: false,
      age: 38, heightIn: 69, reachIn: 68, stance: 'Orthodox',
      rank: null, titleExp: false,
      recent: [
        { date: '2026-05-09', opp: 'Jim Miller', res: 'L', method: 'SUB', rd: 1, time: '3:29', event: 'UFC 328', lvl: 'ufc', note: 'Guillotine' }
      ],
      quality: 'low',
      notes: 'Coming off consecutive stoppage losses (only the Miller loss is listed here).'
    },
    mcosta: {
      name: 'Melquizael Costa', nick: '', country: 'Brazil', division: 'LW',
      record: { w: 26, l: 8, d: 0, nc: 0 }, ufc: { w: 7, l: 3, d: 0, nc: 0 },
      winMethods: null, lossMethods: null, methodsApprox: false,
      age: null, heightIn: null, reachIn: null, stance: null,
      rank: null, titleExp: false,
      recent: [
        { date: '2026-05', opp: 'Arnold Allen', res: 'L', method: 'DEC', rd: 5, event: 'UFC Fight Night (main event)', lvl: 'ranked', note: 'Ended a six-fight win streak at featherweight' }
      ],
      quality: 'low',
      notes: 'Moving back up to lightweight (was #12 at featherweight). Earlier UFC lightweight results: L Thiago Moises (SUB), W Austin Lingo (UD).'
    },
    elder: {
      name: 'Evan Elder', nick: 'The Phenom', country: 'USA', division: 'LW',
      record: { w: 10, l: 2, d: 0, nc: 0 }, ufc: { w: 3, l: 2, d: 0, nc: 0 },
      winMethods: null, lossMethods: null, methodsApprox: false,
      age: null, heightIn: null, reachIn: null, stance: null,
      rank: null, titleExp: false,
      recent: [
        { date: '2025-04-26', opp: 'Gauge Young', res: 'W', method: 'DEC', rd: 3, event: 'UFC Fight Night', lvl: 'ufc' },
        { date: '2024-07', opp: 'Darrius Flowers', res: 'W', method: 'SUB', lvl: 'ufc' }
      ],
      quality: 'low',
      notes: 'Three-fight win streak but first fight in 18+ months.'
    },
    sanches: {
      name: 'Samuel Sanches', nick: '', country: 'Brazil', division: 'LW',
      record: { w: 11, l: 1, d: 0, nc: 0 }, ufc: { w: 0, l: 0, d: 0, nc: 0 },
      winMethods: null, lossMethods: null, methodsApprox: false,
      age: null, heightIn: null, reachIn: null, stance: null,
      rank: null, titleExp: false,
      recent: [],
      quality: 'low',
      notes: 'UFC debut (Contender Series graduate). Planned March 2026 debut in Seattle fell through. Last fight date not verified.'
    },

    /* ================================================================
     * UFC Fight Night: Cortes-Acosta vs. Walker (UFC Vegas 124)
     * Nov 7, 2026 - Meta APEX, Las Vegas
     * ================================================================ */
    cortesacosta: {
      name: 'Waldo Cortes-Acosta', nick: 'Salsa Boy', country: 'Dominican Republic', division: 'HW',
      record: { w: 17, l: 4, d: 0, nc: 0 }, ufc: null,
      winMethods: null, lossMethods: null, methodsApprox: false,
      age: 35, heightIn: 76, reachIn: 78, stance: 'Orthodox',
      rank: 6, titleExp: false,
      recent: [
        { date: '2026-09-12', opp: 'Curtis Blaydes', res: 'L', method: 'DEC', rd: 3, event: 'Noche UFC', lvl: 'ranked', note: '29-28 x3' },
        { date: '2026-05-09', opp: 'Alexander Volkov', res: 'L', method: 'DEC', rd: 3, event: 'UFC 328', lvl: 'ranked' },
        { date: '2025', opp: 'Ante Delija', res: 'W', method: 'KO', rd: 1, lvl: 'ufc', note: 'KO right after an eye poke' }
      ],
      quality: 'medium',
      notes: 'Was 8-1 before back-to-back decision losses. Ranked #6 per UFCTime / UFCalendar (Nov 3); other outlets list #8-#10.'
    },
    walker: {
      name: 'Johnny Walker', nick: '', country: 'Brazil', division: 'HW',
      record: { w: 23, l: 10, d: 0, nc: 1 }, ufc: null,
      winMethods: { ko: 18, sub: 3, dec: 2 }, lossMethods: { ko: 5, sub: 1, dec: 4 }, methodsApprox: true,
      age: 34, heightIn: 78, reachIn: 82, stance: 'Orthodox',
      rank: null, titleExp: false, shortNotice: true,
      recent: [
        { date: '2026-10-03', opp: 'Mick Parkin', res: 'W', method: 'KO', rd: 1, time: '3:35', event: 'UFC 332', lvl: 'ufc', note: 'Heavyweight debut - knees; Performance of the Night' },
        { date: '2026-04-11', opp: 'Dominick Reyes', res: 'L', method: 'DEC', rd: 3, event: 'UFC 327', lvl: 'ranked', note: 'Split decision (at light heavyweight)' }
      ],
      quality: 'medium',
      notes: 'Short-notice main event (replaced Bonfim vs. Brady) five weeks after his last fight. Second heavyweight fight. Method split is an estimate.'
    },
    suarez: {
      name: 'Tatiana Suarez', nick: '', country: 'USA', division: 'WSW',
      record: { w: 12, l: 1, d: 0, nc: 0 }, ufc: { w: 9, l: 1, d: 0, nc: 0 },
      winMethods: { ko: 2, sub: 5, dec: 5 }, lossMethods: { ko: 0, sub: 0, dec: 1 }, methodsApprox: true,
      age: 35, heightIn: 65, reachIn: 66, stance: 'Orthodox',
      rank: 2, titleExp: true,
      recent: [
        { date: '2026-04-11', opp: 'Loopy Godinez', res: 'W', method: 'SUB', event: 'UFC', lvl: 'ranked', note: 'Rear-naked choke' },
        { date: '2025', opp: 'Amanda Lemos', res: 'W', method: 'DEC', lvl: 'ranked', note: '9:34 control time' },
        { date: '2025-02-08', opp: 'Zhang Weili', res: 'L', method: 'DEC', rd: 5, event: 'UFC 312', lvl: 'title' }
      ],
      quality: 'medium',
      notes: 'Elite wrestler: ~4.5 takedowns per 15 min. Only loss is the title fight vs Zhang.'
    },
    jandiroba: {
      name: 'Virna Jandiroba', nick: 'Carcará', country: 'Brazil', division: 'WSW',
      record: { w: 23, l: 4, d: 0, nc: 0 }, ufc: { w: 9, l: 4, d: 0, nc: 0 },
      winMethods: { ko: 1, sub: 14, dec: 8 }, lossMethods: { ko: 0, sub: 0, dec: 4 }, methodsApprox: true,
      age: 38, heightIn: 63, reachIn: 64, stance: 'Orthodox',
      rank: 3, titleExp: true,
      recent: [
        { date: '2026-04-04', opp: 'Tabatha Ricci', res: 'W', method: 'UNK', lvl: 'ranked' },
        { date: '2025-10-25', opp: 'Mackenzie Dern', res: 'L', method: 'DEC', rd: 5, event: 'UFC 321', lvl: 'title' }
      ],
      quality: 'medium',
      notes: '6-1 in her last seven; the loss was a title fight. One career KO in 27 fights. Booking was cancelled once before (Dec 2024, knee injury).'
    },
    grant: {
      name: 'Davey Grant', nick: 'Dangerous', country: 'England', division: 'BW',
      record: { w: 18, l: 8, d: 0, nc: 0 }, ufc: null,
      winMethods: null, lossMethods: null, methodsApprox: false,
      age: 40, heightIn: null, reachIn: null, stance: 'Orthodox',
      rank: null, titleExp: false,
      recent: [
        { date: '2026-04-25', opp: 'Adrian Luna Martinetti', res: 'W', method: 'DEC', rd: 3, lvl: 'ufc', note: '29-28 x3' }
      ],
      quality: 'low',
      notes: 'Veteran (Tapology lists 16-8, UFCStats 18-8; UFCStats used).'
    },
    esmith: {
      name: 'Elijah Smith', nick: 'Swift', country: 'USA', division: 'BW',
      record: { w: 10, l: 1, d: 0, nc: 0 }, ufc: null,
      winMethods: null, lossMethods: null, methodsApprox: false,
      age: null, heightIn: null, reachIn: null, stance: null,
      rank: null, titleExp: false,
      recent: [
        { date: '2026-03-14', opp: 'Su Young You', res: 'W', method: 'SUB', rd: 2, time: '1:04', lvl: 'ufc', note: 'Rear-naked choke' }
      ],
      quality: 'low',
      notes: 'Rising prospect; clear betting favorite.'
    },
    ko: {
      name: 'Ko Seok-hyeon', nick: '', country: 'South Korea', division: 'WW',
      record: { w: 13, l: 3, d: 0, nc: 0 }, ufc: { w: 2, l: 1, d: 0, nc: 0 },
      winMethods: null, lossMethods: null, methodsApprox: false,
      age: null, heightIn: null, reachIn: null, stance: null,
      rank: null, titleExp: false,
      recent: [], streak: null,
      quality: 'low',
      notes: 'Recent fight-by-fight results not verified for this dataset.'
    },
    turman: {
      name: 'Wellington Turman', nick: '', country: 'Brazil', division: 'WW',
      record: { w: 18, l: 8, d: 0, nc: 0 }, ufc: { w: 3, l: 6, d: 0, nc: 0 },
      winMethods: null, lossMethods: null, methodsApprox: false,
      age: null, heightIn: null, reachIn: null, stance: null,
      rank: null, titleExp: false,
      recent: [], streak: -3,
      quality: 'low',
      notes: 'On the UFC roster since 2019 (3-6). Reported three-fight losing streak.'
    },
    elekana: {
      name: 'Billy Elekana', nick: 'Son of Susie', country: 'USA', division: 'LHW',
      record: { w: 10, l: 2, d: 0, nc: 0 }, ufc: { w: 3, l: 1, d: 0, nc: 0 },
      winMethods: null, lossMethods: null, methodsApprox: false,
      age: null, heightIn: null, reachIn: null, stance: null,
      rank: null, titleExp: false,
      recent: [], streak: 3,
      quality: 'low',
      notes: 'Three-fight win streak.'
    },
    lfernando: {
      name: 'Lucas Fernando', nick: '', country: 'Brazil', division: 'LHW',
      record: { w: 14, l: 3, d: 0, nc: 0 }, ufc: { w: 1, l: 0, d: 0, nc: 0 },
      winMethods: null, lossMethods: null, methodsApprox: false,
      age: null, heightIn: null, reachIn: null, stance: 'Orthodox',
      rank: null, titleExp: false,
      recent: [], streak: 5,
      quality: 'low',
      notes: 'Five-fight win streak.'
    },
    kondratavicius: {
      name: 'Mantas Kondratavičius', nick: '', country: 'Lithuania', division: 'MW',
      record: { w: 9, l: 1, d: 0, nc: 0 }, ufc: { w: 1, l: 0, d: 0, nc: 0 },
      winMethods: null, lossMethods: null, methodsApprox: false,
      age: null, heightIn: null, reachIn: null, stance: null,
      rank: null, titleExp: false,
      recent: [
        { date: '2026-03-21', opp: 'Antonio Trocoli', res: 'W', method: 'DEC', rd: 3, event: 'UFC London', lvl: 'ufc' }
      ],
      quality: 'low',
      notes: 'Four-fight win streak.'
    },
    petroski: {
      name: 'Andre Petroski', nick: '', country: 'USA', division: 'MW',
      record: { w: 13, l: 6, d: 0, nc: 0 }, ufc: null,
      winMethods: null, lossMethods: null, methodsApprox: false,
      age: null, heightIn: null, reachIn: null, stance: null,
      rank: null, titleExp: false,
      recent: [
        { date: '2026-05-16', opp: 'Cody Brundage', res: 'L', method: 'KO', rd: 2, lvl: 'ufc', note: 'Sources conflict: TKO loss vs no contest' }
      ],
      quality: 'low',
      notes: 'Winless in last three. Record listed 13-6 or 13-7.'
    },
    petersen: {
      name: 'Thomas Petersen', nick: 'The Train', country: 'USA', division: 'HW',
      record: { w: 11, l: 5, d: 0, nc: 0 }, ufc: null,
      winMethods: null, lossMethods: null, methodsApprox: false,
      age: null, heightIn: null, reachIn: null, stance: null,
      rank: null, titleExp: false,
      recent: [
        { date: '2026-07-25', opp: '(not verified)', res: '?', method: 'UNK', lvl: 'ufc' },
        { date: '2025-10-11', opp: 'Vitor Petrino', res: 'L', method: 'KO', lvl: 'ufc' }
      ],
      quality: 'low',
      notes: 'Result of his July 2026 fight not verified.'
    },
    lorenco: {
      name: 'Gabriel Lorenço', nick: '', country: 'Brazil', division: 'HW',
      record: { w: 8, l: 1, d: 0, nc: 0 }, ufc: { w: 0, l: 0, d: 0, nc: 0 },
      winMethods: null, lossMethods: null, methodsApprox: false,
      age: null, heightIn: null, reachIn: null, stance: null,
      rank: null, titleExp: false,
      recent: [],
      quality: 'low',
      notes: 'UFC debut. Original opponent Alvin Hines withdrew. Only loss came in his 2021 pro debut.'
    },
    ksilva: {
      name: 'Karine Silva', nick: 'Killer', country: 'Brazil', division: 'WFLW',
      record: { w: 19, l: 7, d: 0, nc: 0 }, ufc: null,
      winMethods: { ko: 9, sub: 8, dec: 2 }, lossMethods: null, methodsApprox: false,
      age: null, heightIn: null, reachIn: null, stance: null,
      rank: null, titleExp: false,
      recent: [],
      quality: 'low',
      notes: 'Finisher: 17 of 19 wins inside the distance. Recent fight order not verified.'
    },
    gfernandes: {
      name: 'Gabriella Fernandes', nick: '', country: 'Brazil', division: 'WFLW',
      record: { w: 11, l: 4, d: 0, nc: 0 }, ufc: null,
      winMethods: null, lossMethods: null, methodsApprox: false,
      age: null, heightIn: null, reachIn: null, stance: null,
      rank: null, titleExp: false,
      recent: [],
      quality: 'low',
      notes: 'Limited verified data.'
    },
    raposo: {
      name: 'Mitch Raposo', nick: '', country: 'USA', division: 'FLW',
      record: { w: 11, l: 3, d: 0, nc: 0 }, ufc: null,
      winMethods: null, lossMethods: null, methodsApprox: false,
      age: null, heightIn: null, reachIn: null, stance: null,
      rank: null, titleExp: false, recent: [], quality: 'low',
      notes: 'Limited verified data.'
    },
    degli: {
      name: 'Marcos Degli', nick: '', country: 'Brazil', division: 'FLW',
      record: { w: 15, l: 3, d: 0, nc: 0 }, ufc: null,
      winMethods: null, lossMethods: null, methodsApprox: false,
      age: null, heightIn: null, reachIn: null, stance: null,
      rank: null, titleExp: false, recent: [], quality: 'low',
      notes: 'Limited verified data.'
    },
    delano: {
      name: 'Jose Delano', nick: '', country: 'Brazil', division: 'FW',
      record: { w: 17, l: 3, d: 0, nc: 0 }, ufc: null,
      winMethods: null, lossMethods: null, methodsApprox: false,
      age: null, heightIn: null, reachIn: null, stance: null,
      rank: null, titleExp: false, recent: [], quality: 'low',
      notes: 'Limited verified data.'
    },
    mmagomedov: {
      name: 'Murtazali Magomedov', nick: '', country: 'Russia', division: 'FW',
      record: { w: 11, l: 0, d: 0, nc: 0 }, ufc: null,
      winMethods: null, lossMethods: { ko: 0, sub: 0, dec: 0 }, methodsApprox: false,
      age: null, heightIn: null, reachIn: null, stance: null,
      rank: null, titleExp: false, recent: [], quality: 'low',
      notes: 'Unbeaten. Limited verified data.'
    },
    nakamura: {
      name: 'Keiichiro Nakamura', nick: '', country: 'Japan', division: 'FW',
      record: { w: 8, l: 1, d: 0, nc: 0 }, ufc: { w: 1, l: 0, d: 0, nc: 0 },
      winMethods: null, lossMethods: null, methodsApprox: false,
      age: null, heightIn: null, reachIn: null, stance: null,
      rank: null, titleExp: false, recent: [], quality: 'low',
      notes: '1-0 in the UFC.'
    },
    schmid: {
      name: 'Ollie Schmid', nick: 'The Hungarian Stallion', country: 'Hungary', division: 'FW',
      record: { w: 4, l: 3, d: 0, nc: 0 }, ufc: { w: 0, l: 1, d: 0, nc: 0 },
      winMethods: null, lossMethods: null, methodsApprox: false,
      age: null, heightIn: null, reachIn: null, stance: null,
      rank: null, titleExp: false,
      recent: [
        { date: '2026-05-02', opp: 'Marwan Rahiki', res: 'L', method: 'KO', rd: 1, event: 'UFC debut', lvl: 'ufc' }
      ],
      quality: 'low',
      notes: '3 of 4 wins by KO. One ESPN listing shows 8-1 (likely an error); 4-3 used.'
    },
    cachoeira: {
      name: 'Priscila Cachoeira', nick: 'Zombie Girl', country: 'Brazil', division: 'WBW',
      record: { w: 13, l: 9, d: 0, nc: 0 }, ufc: null,
      winMethods: null, lossMethods: null, methodsApprox: false,
      age: null, heightIn: null, reachIn: null, stance: null,
      rank: null, titleExp: false,
      recent: [
        { date: '2026-06', opp: 'Chelsea Chandler', res: 'L', method: 'SUB', lvl: 'ufc', note: 'Armbar' },
        { date: '2026-02', opp: 'Klaudia Syguła', res: 'L', method: 'DEC', lvl: 'ufc' }
      ],
      quality: 'low',
      notes: 'Two straight losses in 2026.'
    },
    milosevic: {
      name: 'Nina Milošević', nick: '', country: 'Serbia', division: 'WBW',
      record: { w: 9, l: 1, d: 0, nc: 0 }, ufc: null,
      winMethods: null, lossMethods: null, methodsApprox: false,
      age: null, heightIn: null, reachIn: null, stance: null,
      rank: null, titleExp: false, recent: [], quality: 'low',
      notes: 'Limited verified data.'
    },
    jsouza: {
      name: 'José Souza', nick: '', country: 'Brazil', division: 'WW',
      record: { w: 9, l: 1, d: 0, nc: 0 }, ufc: { w: 1, l: 0, d: 0, nc: 0 },
      winMethods: null, lossMethods: null, methodsApprox: false,
      age: null, heightIn: null, reachIn: null, stance: null,
      rank: null, titleExp: false,
      recent: [
        { date: '2026-05', opp: 'Ding Meng', res: 'W', method: 'DEC', rd: 3, event: 'UFC debut', lvl: 'ufc', note: 'Split decision' }
      ],
      quality: 'low',
      notes: 'Three earlier UFC bookings fell through before his debut.'
    },
    parsons: {
      name: 'Jonny Parsons', nick: 'The Sluggernaut', country: 'England', division: 'WW',
      record: { w: 9, l: 3, d: 0, nc: 0 }, ufc: null,
      winMethods: null, lossMethods: null, methodsApprox: false,
      age: null, heightIn: null, reachIn: null, stance: null,
      rank: null, titleExp: false,
      recent: [
        { date: '2023-07-22', opp: 'Danny Roberts', res: 'W', method: 'KO', rd: 2, time: '4:57', event: 'UFC London', lvl: 'ufc' }
      ],
      quality: 'low',
      notes: 'Record conflicts across sources (9-3 vs 9-2). Last verified fight July 2023, so treat the layoff as uncertain.'
    },

    /* ================================================================
     * UFC Fight Night: Adesanya vs. Magomedov - Dec 5, 2026 - Riyadh
     * Collected 2026-11-29 from UFC.com athlete pages + rankings (Nov 21/24),
     * Wikipedia record tables where they exist, Sherdog (Cutelaba) and news
     * reports for debutants. UFCStats was unreachable (bot check), so stance
     * is mostly unknown and many profiles rest on UFC.com alone.
     * ================================================================ */
    adesanya: {
      name: 'Israel Adesanya', nick: 'The Last Stylebender', country: 'Nigeria / New Zealand', division: 'MW',
      record: { w: 24, l: 6, d: 0, nc: 0 }, ufc: { w: 13, l: 6, d: 0, nc: 0 },
      winMethods: { ko: 16, sub: 0, dec: 8 }, lossMethods: { ko: 3, sub: 1, dec: 2 }, methodsApprox: false,
      age: 37, heightIn: 76, reachIn: 80, stance: null,
      rank: 9, formerChamp: true, titleExp: true,
      recent: [
        { date: '2026-03-28', opp: 'Joe Pyfer', res: 'L', method: 'KO', rd: 2, time: '4:18', event: 'UFC Fight Night: Adesanya vs. Pyfer', lvl: 'ufc' },
        { date: '2025-02-01', opp: 'Nassourdine Imavov', res: 'L', method: 'KO', rd: 2, time: '0:30', event: 'UFC Fight Night: Adesanya vs. Imavov', lvl: 'ranked' },
        { date: '2024-08-17', opp: 'Dricus du Plessis', res: 'L', method: 'SUB', rd: 4, time: '3:38', event: 'UFC 305', lvl: 'title', note: 'Face crank' },
        { date: '2023-09-09', opp: 'Sean Strickland', res: 'L', method: 'DEC', rd: 5, event: 'UFC 293', lvl: 'title', note: 'Lost title, 49-46 x3' },
        { date: '2023-04-08', opp: 'Alex Pereira', res: 'W', method: 'KO', rd: 2, time: '4:21', event: 'UFC 287', lvl: 'title', note: 'Regained title' }
      ],
      quality: 'high',
      notes: 'Two-time middleweight champion on a four-fight losing streak, three of them stoppages. UFC.com labels the Pyfer, Imavov and du Plessis losses as wins in its record block; Wikipedia and the UFC.com bio say losses.'
    },
    smagomedov: {
      name: 'Shara Magomedov', nick: 'Bullet', country: 'Russia', division: 'MW',
      record: { w: 17, l: 1, d: 0, nc: 0 }, ufc: { w: 6, l: 1, d: 0, nc: 0 },
      winMethods: { ko: 12, sub: 0, dec: 5 }, lossMethods: { ko: 0, sub: 0, dec: 1 }, methodsApprox: false,
      age: 32, heightIn: 74, reachIn: 73, stance: null,
      rank: 14, titleExp: false,
      recent: [
        { date: '2026-06-27', opp: 'Michel Pereira', res: 'W', method: 'DEC', rd: 3, event: 'UFC Fight Night: Fiziev vs. Torres', lvl: 'ufc' },
        { date: '2025-07-26', opp: 'Marc-Andre Barriault', res: 'W', method: 'DEC', rd: 3, event: 'UFC on ABC 9', lvl: 'ufc' },
        { date: '2025-02-01', opp: 'Michael Page', res: 'L', method: 'DEC', rd: 3, event: 'UFC Fight Night: Adesanya vs. Imavov', lvl: 'ufc' },
        { date: '2024-10-26', opp: 'Armen Petrosyan', res: 'W', method: 'KO', rd: 2, time: '4:52', event: 'UFC 308', lvl: 'ufc', note: 'Double spinning backfist' },
        { date: '2024-08-03', opp: 'Michal Oleksiejczuk', res: 'W', method: 'DEC', rd: 3, event: 'UFC on ABC 7', lvl: 'ufc' }
      ],
      quality: 'high',
      notes: 'Only loss is a decision to Michael Page. Withdrew from a Nov 2025 bout with Paulo Costa (nose surgery). Wikipedia spells it Sharabutdin.'
    },
    garry: {
      name: 'Ian Machado Garry', nick: 'The Future', country: 'Ireland', division: 'WW',
      record: { w: 17, l: 2, d: 0, nc: 0 }, ufc: { w: 10, l: 2, d: 0, nc: 0 },
      winMethods: { ko: 7, sub: 1, dec: 9 }, lossMethods: { ko: 0, sub: 0, dec: 2 }, methodsApprox: false,
      age: 29, heightIn: 75, reachIn: 74.5, stance: null,
      rank: 1, titleExp: true,
      recent: [
        { date: '2026-08-15', opp: 'Islam Makhachev', res: 'L', method: 'DEC', rd: 5, event: 'UFC 330', lvl: 'title' },
        { date: '2025-11-22', opp: 'Belal Muhammad', res: 'W', method: 'DEC', rd: 3, event: 'UFC Fight Night: Qatar', lvl: 'ranked' },
        { date: '2025-04-26', opp: 'Carlos Prates', res: 'W', method: 'DEC', rd: 5, event: 'UFC on ESPN 66', lvl: 'ranked' },
        { date: '2024-12-07', opp: 'Shavkat Rakhmonov', res: 'L', method: 'DEC', rd: 5, event: 'UFC 310', lvl: 'ranked', note: 'Short notice' },
        { date: '2024-06-29', opp: 'Michael Page', res: 'W', method: 'DEC', rd: 3, event: 'UFC 303', lvl: 'ufc' }
      ],
      quality: 'high',
      notes: 'Both losses are five-round decisions to elite opponents. Reach 74.5 in (UFC.com) vs 74 in (Wikipedia). Bout moved here from UFC 335.'
    },
    amosov: {
      name: 'Yaroslav Amosov', nick: 'Dynamo', country: 'Ukraine', division: 'WW',
      record: { w: 30, l: 1, d: 0, nc: 0 }, ufc: { w: 2, l: 0, d: 0, nc: 0 },
      winMethods: { ko: 9, sub: 13, dec: 8 }, lossMethods: { ko: 1, sub: 0, dec: 0 }, methodsApprox: false,
      age: 33, heightIn: 72, reachIn: 75, stance: null,
      rank: 12, titleExp: false,
      recent: [
        { date: '2026-05-09', opp: 'Joel Álvarez', res: 'W', method: 'SUB', rd: 2, time: '1:13', event: 'UFC 328', lvl: 'ufc', note: 'Arm-triangle' },
        { date: '2025-12-13', opp: 'Neil Magny', res: 'W', method: 'SUB', rd: 1, time: '3:14', event: 'UFC Fight Night: Royval vs. Kape', lvl: 'ufc', note: 'UFC debut' },
        { date: '2025-03-14', opp: 'Curtis Millender', res: 'W', method: 'SUB', rd: 1, time: '4:17', event: 'Cage Fury FC 140', lvl: 'regional' },
        { date: '2023-11-17', opp: 'Jason Jackson', res: 'L', method: 'KO', rd: 3, time: '2:08', event: 'Bellator 301', lvl: 'regional', note: 'Lost Bellator title' },
        { date: '2023-02-25', opp: 'Logan Storley', res: 'W', method: 'DEC', rd: 5, event: 'Bellator 291', lvl: 'regional', note: 'Bellator title defence' }
      ],
      quality: 'medium',
      notes: 'Former Bellator welterweight champion. UFC.com header says 29-1 but its method counts add to 30 wins; Wikipedia says 30-1. Age 33 from Wikipedia DOB (UFC.com shows 32).'
    },
    chokheli: {
      name: 'Levan Chokheli', nick: '', country: 'Georgia', division: 'WW',
      record: { w: 15, l: 3, d: 0, nc: 1 }, ufc: { w: 1, l: 0, d: 0, nc: 0 },
      winMethods: { ko: 12, sub: 0, dec: 3 }, lossMethods: null, methodsApprox: false,
      age: 30, heightIn: 71, reachIn: 72, stance: null,
      rank: null, titleExp: false,
      recent: [
        { date: '2026-06-20', opp: 'Leon Shahbazyan', res: 'W', method: 'KO', rd: 1, time: '0:23', event: 'UFC Fight Night: Kape vs. Horiguchi 2', lvl: 'ufc', note: 'UFC debut' },
        { date: '2024-09', opp: 'Lorenz Larkin', res: 'L', method: 'UNK', lvl: 'regional' }
      ],
      quality: 'medium',
      notes: 'Went 4-3 in Bellator. UFC.com says five wins in his last six. Loss methods not verified.'
    },
    dulatov: {
      name: 'Islam Dulatov', nick: 'The Ripper', country: 'Russia / Germany', division: 'WW',
      record: { w: 12, l: 1, d: 0, nc: 0 }, ufc: { w: 1, l: 0, d: 0, nc: 0 },
      winMethods: { ko: 7, sub: 5, dec: 0 }, lossMethods: null, methodsApprox: false,
      age: 28, heightIn: 75, reachIn: 75, stance: null,
      rank: null, titleExp: false,
      recent: [
        { date: '2025-07-19', opp: 'Adam Fugitt', res: 'W', method: 'KO', rd: 1, time: '4:06', event: 'UFC 318', lvl: 'ufc', note: 'UFC debut' },
        { date: '2024-10-08', opp: 'Vanilto Antunes', res: 'W', method: 'KO', rd: 1, time: '2:44', event: "Dana White's Contender Series", lvl: 'regional' }
      ],
      quality: 'medium',
      notes: 'Twelve straight wins, all finishes; only loss was his pro debut (2019). Pulled out of a July 2026 bout with Wellington Turman after being hospitalised with an infection, so about 16 months out.'
    },
    spivac: {
      name: 'Serghei Spivac', nick: 'Polar Bear', country: 'Moldova', division: 'HW',
      record: { w: 18, l: 7, d: 0, nc: 0 }, ufc: { w: 9, l: 7, d: 0, nc: 0 },
      winMethods: { ko: 7, sub: 8, dec: 3 }, lossMethods: { ko: 4, sub: 0, dec: 3 }, methodsApprox: false,
      age: 31, heightIn: 75, reachIn: 78, stance: 'Orthodox',
      rank: 10, titleExp: false,
      recent: [
        { date: '2026-08-22', opp: 'Vitor Petrino', res: 'L', method: 'DEC', rd: 3, event: 'UFC Fight Night: Hernandez vs. Rodrigues', lvl: 'ufc' },
        { date: '2026-02-21', opp: 'Ante Delija', res: 'W', method: 'DEC', rd: 3, event: 'UFC Fight Night: Strickland vs. Hernandez', lvl: 'ufc' },
        { date: '2025-06-07', opp: 'Waldo Cortes-Acosta', res: 'L', method: 'DEC', rd: 3, event: 'UFC 316', lvl: 'ufc' },
        { date: '2025-01-18', opp: 'Jailton Almeida', res: 'L', method: 'KO', rd: 1, time: '4:53', event: 'UFC 311', lvl: 'ranked' },
        { date: '2024-08-10', opp: 'Marcin Tybura', res: 'W', method: 'SUB', rd: 1, time: '1:44', event: 'UFC on ESPN 61', lvl: 'ranked', note: 'Armbar' }
      ],
      quality: 'high',
      notes: 'Ranked #10 in the official list. 1-3 in his last four.'
    },
    mpinto: {
      name: 'Mário Pinto', nick: '', country: 'Portugal', division: 'HW',
      record: { w: 13, l: 0, d: 0, nc: 0 }, ufc: { w: 4, l: 0, d: 0, nc: 0 },
      winMethods: { ko: 8, sub: 1, dec: 4 }, lossMethods: { ko: 0, sub: 0, dec: 0 }, methodsApprox: false,
      age: 28, heightIn: 77, reachIn: 79, stance: null,
      rank: null, titleExp: false,
      recent: [
        { date: '2026-09-05', opp: 'Ryan Spann', res: 'W', method: 'KO', rd: 2, time: '0:55', event: 'UFC Fight Night: Hooker vs. Parnasse', lvl: 'ufc' },
        { date: '2026-03-21', opp: 'Felipe Franco', res: 'W', method: 'DEC', rd: 3, event: 'UFC Fight Night: Evloev vs. Murphy', lvl: 'ufc' },
        { date: '2025-10-11', opp: 'Jhonata Diniz', res: 'W', method: 'KO', rd: 2, time: '4:10', event: 'UFC Fight Night', lvl: 'ufc' },
        { date: '2025-03-01', opp: 'Austen Lane', res: 'W', method: 'KO', rd: 2, time: '0:39', event: 'UFC Fight Night', lvl: 'ufc', note: 'UFC debut' }
      ],
      quality: 'medium',
      notes: 'Unbeaten. Unranked in the official list but #10 in the UFC.com meta ranking. Record from the UFC.com summary only.'
    },
    msantos: {
      name: 'Mairon Santos', nick: 'The Legend', country: 'Brazil', division: 'LW',
      record: { w: 18, l: 1, d: 0, nc: 0 }, ufc: { w: 4, l: 0, d: 0, nc: 0 },
      winMethods: { ko: 9, sub: 0, dec: 9 }, lossMethods: null, methodsApprox: false,
      age: 26, heightIn: 67, reachIn: 72, stance: null,
      rank: null, titleExp: false,
      recent: [
        { date: '2025-12-06', opp: 'Muhammad Naimov', res: 'W', method: 'KO', rd: 3, time: '0:21', event: 'UFC 323', lvl: 'ufc' },
        { date: '2025-05-17', opp: 'Sodiq Yusuff', res: 'W', method: 'DEC', rd: 3, event: 'UFC Fight Night: Burns vs. Morales', lvl: 'ufc' },
        { date: '2025-03-08', opp: 'Francis Marshall', res: 'W', method: 'DEC', rd: 3, event: 'UFC 313', lvl: 'ufc', note: 'Split' },
        { date: '2024-08-24', opp: 'Kaan Ofli', res: 'W', method: 'KO', rd: 2, time: '1:30', event: 'UFC Fight Night: Cannonier vs. Borralho', lvl: 'ufc', note: 'TUF 32 final' }
      ],
      quality: 'medium',
      notes: 'TUF 32 winner. Only loss to Dan Argueta (LFA, 2022), method not verified. Earlier UFC fights were at featherweight; this is a lightweight bout. About 12 months out.'
    },
    abdullaev: {
      name: 'Akbar Abdullaev', nick: '', country: 'Kyrgyzstan', division: 'LW',
      record: { w: 14, l: 0, d: 0, nc: 0 }, ufc: { w: 0, l: 0, d: 0, nc: 0 },
      winMethods: null, lossMethods: { ko: 0, sub: 0, dec: 0 }, methodsApprox: false,
      age: 28, heightIn: null, reachIn: null, stance: null,
      rank: null, titleExp: false,
      recent: [
        { date: '2026', opp: 'Ednilson Barros Santos', res: 'W', method: 'KO', rd: 1, time: '0:19', event: "Dana White's Contender Series", lvl: 'regional', note: 'Earned UFC contract' }
      ],
      quality: 'low',
      notes: 'UFC debut. Reported 14-0 with every win a finish (Boxing News, MMA Sucka; one site says 16-0). Five ONE Championship appearances. UFC.com shows only 1-0, which looks incomplete.'
    },
    tuchalov: {
      name: 'Magomed Tuchalov', nick: 'Tiger', country: 'Russia', division: 'LHW',
      record: { w: 7, l: 0, d: 0, nc: 0 }, ufc: { w: 1, l: 0, d: 0, nc: 0 },
      winMethods: { ko: 5, sub: 1, dec: 1 }, lossMethods: { ko: 0, sub: 0, dec: 0 }, methodsApprox: true,
      age: 26, heightIn: 77, reachIn: null, stance: null,
      rank: null, titleExp: false,
      recent: [
        { date: '2026-07-25', opp: 'Brendson Ribeiro', res: 'W', method: 'DEC', rd: 3, event: 'UFC Fight Night: Ankalaev vs. Guskov', lvl: 'ufc', note: 'UFC debut' },
        { date: '2026-03', opp: 'Caio Machado', res: 'W', method: 'KO', rd: 1, event: 'UAE Warriors', lvl: 'regional', note: 'Won UAE Warriors LHW title' }
      ],
      quality: 'medium',
      notes: 'Unbeaten. UFC.com says 7-0, Sherdog 6-0. Method split estimated from the UFC.com tally.'
    },
    cutelaba: {
      name: 'Ion Cuțelaba', nick: 'The Hulk', country: 'Moldova', division: 'LHW',
      record: { w: 20, l: 12, d: 1, nc: 1 }, ufc: { w: 9, l: 11, d: 1, nc: 0 },
      winMethods: { ko: 13, sub: 4, dec: 3 }, lossMethods: { ko: 5, sub: 4, dec: 3 }, methodsApprox: false,
      age: 32, heightIn: 73, reachIn: 75, stance: 'Orthodox',
      rank: null, titleExp: false,
      recent: [
        { date: '2026-06-20', opp: 'Navajo Stirling', res: 'L', method: 'KO', rd: 2, time: '3:23', event: 'UFC Fight Night: Kape vs. Horiguchi 2', lvl: 'ufc' },
        { date: '2026-03-14', opp: 'Oumar Sy', res: 'W', method: 'SUB', rd: 1, time: '4:24', event: 'UFC Fight Night: Emmett vs. Vallejos', lvl: 'ufc', note: 'Guillotine' },
        { date: '2025-05-10', opp: 'Modestas Bukauskas', res: 'L', method: 'DEC', rd: 3, event: 'UFC 315', lvl: 'ufc', note: 'Split' },
        { date: '2025-02-22', opp: 'Ibo Aslan', res: 'W', method: 'SUB', rd: 1, time: '2:51', event: 'UFC Fight Night: Cejudo vs. Song', lvl: 'ufc' },
        { date: '2024-09-28', opp: 'Ivan Erslan', res: 'W', method: 'DEC', rd: 3, event: 'UFC Fight Night: Moicano vs. St. Denis', lvl: 'ufc', note: 'Split' }
      ],
      quality: 'high',
      notes: '21 UFC fights. Losses: 4 KO/TKO, 4 SUB, 3 DEC and 1 DQ (2013); the DQ is counted under KO here so the split adds up. UFC.com omits his NC.'
    },
    riley: {
      name: 'Luke Riley', nick: '', country: 'England', division: 'FW',
      record: { w: 14, l: 0, d: 0, nc: 0 }, ufc: { w: 3, l: 0, d: 0, nc: 0 },
      winMethods: { ko: 10, sub: 0, dec: 4 }, lossMethods: { ko: 0, sub: 0, dec: 0 }, methodsApprox: false,
      age: 27, heightIn: 69, reachIn: 69, stance: null,
      rank: null, titleExp: false,
      recent: [
        { date: '2026-07-11', opp: 'Kai Kamaka III', res: 'W', method: 'KO', rd: 1, time: '3:03', event: 'UFC 329', lvl: 'ufc' },
        { date: '2026-03-21', opp: 'Michael Aswell Jr.', res: 'W', method: 'DEC', rd: 3, event: 'UFC Fight Night: Evloev vs. Murphy', lvl: 'ufc' },
        { date: '2025-11-22', opp: 'Bogdan Grad', res: 'W', method: 'KO', rd: 2, time: '0:30', event: 'UFC Fight Night: Qatar', lvl: 'ufc', note: 'UFC debut' }
      ],
      quality: 'medium',
      notes: 'Unbeaten; came up through Cage Warriors. Bout moved here from UFC 335.'
    },
    gsantos: {
      name: 'Gabriel Santos', nick: 'Mosquitinho', country: 'Brazil', division: 'FW',
      record: { w: 12, l: 2, d: 0, nc: 0 }, ufc: { w: 2, l: 2, d: 0, nc: 0 },
      winMethods: { ko: 3, sub: 5, dec: 4 }, lossMethods: { ko: 1, sub: 0, dec: 1 }, methodsApprox: false,
      age: 29, heightIn: 69, reachIn: 70, stance: null,
      rank: null, titleExp: false,
      recent: [
        { date: '2025-02-08', opp: 'Jack Jenkins', res: 'W', method: 'SUB', rd: 3, time: '2:06', event: 'UFC 312', lvl: 'ufc', note: 'RNC' },
        { date: '2024-09-07', opp: 'Zha Yi', res: 'W', method: 'DEC', rd: 3, event: 'UFC Fight Night', lvl: 'ufc' },
        { date: '2023-06-24', opp: 'David Onama', res: 'L', method: 'KO', rd: 2, time: '4:13', event: 'UFC on ABC', lvl: 'ufc' },
        { date: '2023-03-18', opp: 'Lerone Murphy', res: 'L', method: 'DEC', rd: 3, event: 'UFC 286', lvl: 'ufc', note: 'Split' }
      ],
      quality: 'medium',
      notes: 'About 22 months out of action. Both losses are in the UFC, to Onama and Murphy (now ranked #14 and #3).'
    },
    bsilva: {
      name: 'Bruno Silva', nick: 'Bulldog', country: 'Brazil', division: 'FLW',
      record: { w: 15, l: 9, d: 2, nc: 0 }, ufc: { w: 5, l: 6, d: 0, nc: 1 },
      winMethods: { ko: 6, sub: 5, dec: 4 }, lossMethods: null, methodsApprox: false,
      age: 36, heightIn: 64, reachIn: 65, stance: null,
      rank: null, titleExp: false,
      recent: [
        { date: '2026-06-06', opp: 'Edgar Chairez', res: 'L', method: 'SUB', rd: 1, time: '4:13', event: 'UFC Fight Night', lvl: 'ufc', note: 'RNC' },
        { date: '2026-03-14', opp: 'Charles Johnson', res: 'L', method: 'DEC', rd: 3, event: 'UFC Fight Night: Emmett vs. Vallejos', lvl: 'ufc', note: 'Split' },
        { date: '2025-10-18', opp: 'HyunSung Park', res: 'W', method: 'SUB', rd: 3, time: '2:15', event: 'UFC Fight Night: Vancouver', lvl: 'ufc' },
        { date: '2025-06-07', opp: 'Joshua Van', res: 'L', method: 'KO', rd: 3, time: '4:01', event: 'UFC 316', lvl: 'ranked' },
        { date: '2024-12-14', opp: 'Manel Kape', res: 'L', method: 'KO', rd: 3, time: '1:57', event: 'UFC on ESPN', lvl: 'ranked' }
      ],
      quality: 'medium',
      notes: 'The flyweight Bruno Silva, not the middleweight. 1-4 in his last five. UFC.com labels the Chairez loss as a win; the bio says he was submitted.'
    },
    jfilho: {
      name: 'Jafel Filho', nick: 'Pastor', country: 'Brazil', division: 'FLW',
      record: { w: 17, l: 5, d: 0, nc: 0 }, ufc: { w: 3, l: 3, d: 0, nc: 0 },
      winMethods: { ko: 5, sub: 11, dec: 1 }, lossMethods: null, methodsApprox: false,
      age: 33, heightIn: 67, reachIn: 68.5, stance: null,
      rank: null, titleExp: false,
      recent: [
        { date: '2026-04-25', opp: 'Cody Durden', res: 'L', method: 'DEC', rd: 3, event: 'UFC Fight Night', lvl: 'ufc' },
        { date: '2025-10-11', opp: 'Clayton Carpenter', res: 'W', method: 'SUB', rd: 1, time: '4:42', event: 'UFC Fight Night: Rio', lvl: 'ufc', note: 'Kimura' },
        { date: '2025-05-31', opp: 'Allan Nascimento', res: 'L', method: 'DEC', rd: 3, event: 'UFC on ESPN', lvl: 'ufc' },
        { date: '2024-03-16', opp: "Ode' Osbourne", res: 'W', method: 'SUB', rd: 1, time: '4:27', event: 'UFC Fight Night: Tuivasa vs. Tybura', lvl: 'ufc' },
        { date: '2023-07-22', opp: 'Daniel Barez', res: 'W', method: 'SUB', rd: 1, time: '3:26', event: 'UFC Fight Night: London', lvl: 'ufc' }
      ],
      quality: 'medium',
      notes: 'All three UFC wins by first-round submission. UFC.com labels the Durden and Nascimento decisions as wins; its bio ("100% finishing rate in the UFC") says losses, which is what is used here.'
    },
    satybaldiev: {
      name: 'Uran Satybaldiev', nick: 'Gorilla', country: 'Kyrgyzstan', division: 'LHW',
      record: { w: 9, l: 1, d: 0, nc: 0 }, ufc: { w: 1, l: 1, d: 0, nc: 0 },
      winMethods: { ko: 5, sub: 2, dec: 2 }, lossMethods: { ko: 0, sub: 0, dec: 1 }, methodsApprox: false,
      age: 32, heightIn: 76, reachIn: 79, stance: null,
      rank: null, titleExp: false,
      recent: [
        { date: '2025-08-23', opp: 'Diyar Nurgozhay', res: 'W', method: 'SUB', rd: 1, time: '2:45', event: 'UFC Fight Night: Shanghai', lvl: 'ufc', note: 'Ezekiel choke' },
        { date: '2025-04-05', opp: 'Martin Buday', res: 'L', method: 'DEC', rd: 3, event: 'UFC on ESPN', lvl: 'ufc', note: 'Short notice, at heavyweight' },
        { date: '2025-03-06', opp: 'Leon Soares', res: 'W', method: 'SUB', event: 'LFA', lvl: 'regional', note: 'LFA LHW title' }
      ],
      quality: 'medium',
      notes: 'Trains at Team Alpha Male. About 15 months out of action. Only loss is a short-notice heavyweight decision.'
    },
    gnizditskiy: {
      name: 'Ivan Gnizditskiy', nick: '', country: 'Russia', division: 'LHW',
      record: { w: 7, l: 0, d: 0, nc: 0 }, ufc: { w: 0, l: 0, d: 0, nc: 0 },
      winMethods: null, lossMethods: { ko: 0, sub: 0, dec: 0 }, methodsApprox: false,
      age: 30, heightIn: null, reachIn: null, stance: null,
      rank: null, titleExp: false,
      recent: [],
      quality: 'low',
      notes: 'UFC debut; former ONE Championship fighter described as a knockout puncher. Record uncertain: 7-0 in the most recent report, 5-0 on AgentMMA. Height, reach and fight history not verified.'
    },
    tulio: {
      name: 'Marco Tulio', nick: 'Matuto', country: 'Brazil', division: 'MW',
      record: { w: 14, l: 3, d: 0, nc: 0 }, ufc: { w: 2, l: 2, d: 0, nc: 0 },
      winMethods: { ko: 10, sub: 1, dec: 3 }, lossMethods: null, methodsApprox: false,
      age: 32, heightIn: 72, reachIn: 74.5, stance: null,
      rank: null, titleExp: false,
      recent: [
        { date: '2026-05-09', opp: 'Roman Kopylov', res: 'L', method: 'DEC', rd: 3, event: 'UFC 328', lvl: 'ufc' },
        { date: '2025-11-08', opp: 'Christian Leroy Duncan', res: 'L', method: 'KO', rd: 2, time: '3:20', event: 'UFC Fight Night', lvl: 'ufc' },
        { date: '2025-04-12', opp: 'Tresean Gore', res: 'W', method: 'KO', rd: 2, time: '3:16', event: 'UFC 314', lvl: 'ufc' },
        { date: '2025-01-11', opp: 'Ihor Potieria', res: 'W', method: 'KO', rd: 1, time: '3:04', event: 'UFC Fight Night: Dern vs. Ribas 2', lvl: 'ufc', note: 'UFC debut' },
        { date: '2024-08-27', opp: 'Matthieu Duclos', res: 'W', method: 'KO', rd: 2, time: '2:38', event: "Dana White's Contender Series", lvl: 'regional' }
      ],
      quality: 'medium',
      notes: 'Two straight losses after a 10-fight win streak.'
    },
    jypark: {
      name: 'JunYong Park', nick: 'The Iron Turtle', country: 'South Korea', division: 'MW',
      record: { w: 19, l: 7, d: 0, nc: 0 }, ufc: { w: 9, l: 4, d: 0, nc: 0 },
      winMethods: { ko: 5, sub: 6, dec: 8 }, lossMethods: { ko: 1, sub: 2, dec: 4 }, methodsApprox: false,
      age: 35, heightIn: 70, reachIn: 73, stance: null,
      rank: null, titleExp: false,
      recent: [
        { date: '2025-10-25', opp: 'Ikram Aliskerov', res: 'L', method: 'DEC', rd: 3, event: 'UFC 321', lvl: 'ufc' },
        { date: '2025-06-21', opp: 'Ismail Naurdiev', res: 'W', method: 'DEC', rd: 3, event: 'UFC on ABC: Hill vs. Rountree Jr.', lvl: 'ufc' },
        { date: '2024-10-12', opp: 'Brad Tavares', res: 'W', method: 'DEC', rd: 3, event: 'UFC Fight Night: Royval vs. Taira', lvl: 'ufc', note: 'Split' },
        { date: '2023-12-09', opp: 'André Muniz', res: 'L', method: 'DEC', rd: 3, event: 'UFC Fight Night: Song vs. Gutiérrez', lvl: 'ufc' },
        { date: '2023-07-15', opp: 'Albert Duraev', res: 'W', method: 'SUB', rd: 2, time: '4:45', event: 'UFC on ESPN: Holm vs. Bueno Silva', lvl: 'ufc' }
      ],
      quality: 'high',
      notes: 'About 13 months out; an April 2026 bout was cancelled with an injury. Height 70 in (UFC.com) vs 72 in (Wikipedia).'
    },
    andrusca: {
      name: 'Pavel Andrusca', nick: '', country: 'Moldova', division: 'BW',
      record: { w: 9, l: 0, d: 0, nc: 0 }, ufc: { w: 1, l: 0, d: 0, nc: 0 },
      winMethods: { ko: 6, sub: 1, dec: 2 }, lossMethods: { ko: 0, sub: 0, dec: 0 }, methodsApprox: false,
      age: 24, heightIn: 67, reachIn: 66.5, stance: null,
      rank: null, titleExp: false,
      recent: [
        { date: '2026-09-05', opp: 'Nathaniel Wood', res: 'W', method: 'DEC', rd: 3, event: 'UFC Fight Night: Hooker vs. Parnasse', lvl: 'ufc', note: 'UFC debut' }
      ],
      quality: 'medium',
      notes: 'Unbeaten former Vendetta Fight Nights champion. Pre-UFC fight history not itemised in any source reached.'
    },
    osmanli: {
      name: 'Mahammadali Osmanli', nick: 'The Ineffable', country: 'Azerbaijan', division: 'BW',
      record: { w: 13, l: 2, d: 0, nc: 0 }, ufc: { w: 0, l: 1, d: 0, nc: 0 },
      winMethods: { ko: 2, sub: 9, dec: 2 }, lossMethods: null, methodsApprox: false,
      age: 22, heightIn: 69.5, reachIn: 71.5, stance: null,
      rank: null, titleExp: false,
      recent: [
        { date: '2026-09-26', opp: 'Ilimbek Akylbek', res: 'L', method: 'UNK', rd: 1, time: '2:19', event: 'UFC Fight Night: Rosas Jr. vs. Barcelos', lvl: 'ufc', note: 'Disqualified for an illegal knee' }
      ],
      quality: 'low',
      notes: 'TUF 34 bantamweight finalist (TUF bouts are exhibitions and are not counted). UFC.com labels the Akylbek DQ as a win; its bio says he lost, which is used here.'
    },
    mrodrigues: {
      name: 'Modestino Rodrigues', nick: 'The Slenderman', country: 'Brazil', division: 'MW',
      record: { w: 8, l: 1, d: 0, nc: 0 }, ufc: { w: 0, l: 0, d: 0, nc: 0 },
      winMethods: null, lossMethods: null, methodsApprox: false,
      age: 22, heightIn: 75, reachIn: 77.5, stance: null,
      rank: null, titleExp: false,
      recent: [
        { date: '2026-09-02', opp: 'Brandon Holmes', res: 'W', method: 'KO', rd: 1, time: '0:15', event: "Dana White's Contender Series", lvl: 'regional', note: 'Earned UFC contract' }
      ],
      quality: 'low',
      notes: 'UFC debut. 8-1 per Combat Edge and UFCalendar; UFC.com shows 1-0, which looks incomplete.'
    },
    duclos: {
      name: 'Matthieu Duclos', nick: '', country: 'France', division: 'MW',
      record: { w: 11, l: 3, d: 0, nc: 0 }, ufc: { w: 1, l: 0, d: 0, nc: 0 },
      winMethods: { ko: 9, sub: 0, dec: 2 }, lossMethods: null, methodsApprox: false,
      age: 31, heightIn: 75.5, reachIn: 76.5, stance: null,
      rank: null, titleExp: false,
      recent: [
        { date: '2026-09-05', opp: 'Luis Felipe Dias', res: 'W', method: 'KO', rd: 1, time: '4:35', event: 'UFC Fight Night: Hooker vs. Parnasse', lvl: 'ufc', note: 'UFC debut' },
        { date: '2024-08-27', opp: 'Marco Tulio', res: 'L', method: 'KO', rd: 2, time: '2:38', event: "Dana White's Contender Series", lvl: 'regional' }
      ],
      quality: 'medium',
      notes: 'Five-fight win streak per UFC.com. Also listed as Matthieu Letho Duclos.'
    },
    hussein: {
      name: 'Abdul Hussein', nick: 'King', country: 'Finland', division: 'BW',
      record: { w: 16, l: 2, d: 0, nc: 0 }, ufc: { w: 1, l: 0, d: 0, nc: 0 },
      winMethods: { ko: 5, sub: 10, dec: 1 }, lossMethods: { ko: 0, sub: 1, dec: 1 }, methodsApprox: false,
      age: 29, heightIn: 65, reachIn: 67, stance: null,
      rank: null, titleExp: false,
      recent: [
        { date: '2026-07-25', opp: 'Cody Gibson', res: 'W', method: 'SUB', rd: 3, time: '3:07', event: 'UFC Fight Night: Ankalaev vs. Guskov', lvl: 'ufc', note: 'UFC debut; arm-triangle' },
        { date: '2025-12-26', opp: 'Tyson Nam', res: 'W', method: 'KO', rd: 1, time: '4:22', event: 'Ice Cage Fighting 6', lvl: 'regional' },
        { date: '2025-10-22', opp: 'Gift Walker', res: 'W', method: 'SUB', rd: 1, time: '3:47', event: 'UAE Warriors 64', lvl: 'regional' },
        { date: '2025-06-12', opp: 'Sami Yahia', res: 'W', method: 'KO', rd: 1, time: '3:44', event: 'UAE Warriors 59', lvl: 'regional' },
        { date: '2025-02-22', opp: 'Eduardo Mora', res: 'W', method: 'SUB', rd: 2, time: '2:55', event: 'UAE Warriors 58', lvl: 'regional' }
      ],
      quality: 'medium',
      notes: 'Full record from Wikipedia. Height 65 in (UFC.com) vs 67 in (Wikipedia).'
    },
    hsosa: {
      name: 'Hecher Sosa', nick: 'Guanche Warrior', country: 'Spain', division: 'BW',
      record: { w: 15, l: 1, d: 0, nc: 0 }, ufc: { w: 1, l: 0, d: 0, nc: 0 },
      winMethods: { ko: 6, sub: 3, dec: 6 }, lossMethods: null, methodsApprox: false,
      age: 31, heightIn: 69, reachIn: 70, stance: null,
      rank: null, titleExp: false,
      recent: [
        { date: '2026-03-14', opp: 'Luan Lacerda', res: 'W', method: 'DEC', rd: 3, event: 'UFC Fight Night: Emmett vs. Vallejos', lvl: 'ufc', note: 'UFC debut' },
        { date: '2025-09-16', opp: 'Mackson Lee', res: 'W', method: 'DEC', rd: 3, event: "Dana White's Contender Series", lvl: 'regional' }
      ],
      quality: 'medium',
      notes: 'Twelve straight wins since his only loss (May 2022). About 9 months out.'
    },
    rebecki: {
      name: 'Mateusz Rębecki', nick: '', country: 'Poland', division: 'LW',
      record: { w: 21, l: 5, d: 0, nc: 0 }, ufc: { w: 5, l: 4, d: 0, nc: 0 },
      winMethods: { ko: 10, sub: 7, dec: 4 }, lossMethods: { ko: 2, sub: 1, dec: 2 }, methodsApprox: false,
      age: 34, heightIn: 67, reachIn: 66, stance: null,
      rank: null, titleExp: false,
      recent: [
        { date: '2026-08-01', opp: 'Kyle Prepolec', res: 'W', method: 'KO', rd: 1, time: '4:41', event: 'UFC Fight Night: Medić vs. Rodriguez', lvl: 'ufc' },
        { date: '2026-05-09', opp: 'Grant Dawson', res: 'L', method: 'SUB', rd: 3, time: '4:42', event: 'UFC 328', lvl: 'ufc' },
        { date: '2025-10-25', opp: 'Ľudovít Klein', res: 'L', method: 'DEC', rd: 3, event: 'UFC 321', lvl: 'ufc', note: 'Majority' },
        { date: '2025-08-02', opp: 'Chris Duncan', res: 'L', method: 'DEC', rd: 3, event: 'UFC on ESPN: Taira vs. Park', lvl: 'ufc' },
        { date: '2024-10-26', opp: 'Myktybek Orolbai', res: 'W', method: 'DEC', rd: 3, event: 'UFC 308', lvl: 'ufc', note: 'Split, 160 lb catchweight' }
      ],
      quality: 'high',
      notes: 'Full record from Wikipedia. Age 34 from Wikipedia DOB (UFC.com shows 33).'
    },
    brener: {
      name: 'Elves Brener', nick: '', country: 'Brazil', division: 'LW',
      record: { w: 17, l: 6, d: 0, nc: 0 }, ufc: { w: 5, l: 2, d: 0, nc: 0 },
      winMethods: { ko: 4, sub: 11, dec: 2 }, lossMethods: null, methodsApprox: false,
      age: 29, heightIn: 70, reachIn: 72.5, stance: null,
      rank: null, titleExp: false,
      recent: [
        { date: '2026-09-26', opp: 'Josiah Harrell', res: 'W', method: 'KO', rd: 1, time: '4:14', event: 'UFC Fight Night: Rosas Jr. vs. Barcelos', lvl: 'ufc' },
        { date: '2025-08-02', opp: 'Esteban Ribovics', res: 'W', method: 'DEC', rd: 3, event: 'UFC on ESPN: Taira vs. Park', lvl: 'ufc' },
        { date: '2024-08-03', opp: 'Joel Álvarez', res: 'L', method: 'KO', rd: 3, time: '3:36', event: 'UFC on ABC', lvl: 'ufc' },
        { date: '2024-05-04', opp: 'Myktybek Orolbai', res: 'L', method: 'DEC', rd: 3, event: 'UFC 301', lvl: 'ufc' },
        { date: '2023-11-04', opp: 'Kaynan Kruschewsky', res: 'W', method: 'KO', rd: 1, time: '4:01', event: 'UFC Fight Night: São Paulo', lvl: 'ufc', note: '165 lb catchweight' }
      ],
      quality: 'medium',
      notes: 'Pre-UFC loss methods not verified.'
    }
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = FIGHTERS;
  else root.UFC_FIGHTERS = FIGHTERS;
})(typeof window !== 'undefined' ? window : globalThis);

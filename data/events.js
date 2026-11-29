/*
 * Event cards, bout order and odds snapshots.
 *
 * Bout fields
 *   a / b       fighter ids from data/fighters.js (a = listed first)
 *   segment     'main' | 'prelims' | 'early'
 *   order       running order inside the event (1 = main event)
 *   rounds      3 or 5
 *   odds        American moneyline snapshot { a, b, src, asOf } (null = no line found)
 *   result      fill in after the event: { winner: 'a'|'b'|'draw'|'nc', method: 'KO'|'SUB'|'DEC', round: n }
 *               (You can also enter results in the web UI; those are stored in your browser.)
 */
(function (root) {
  'use strict';

  const EVENTS = [
    {
      id: 'riyadh1205',
      name: 'UFC Fight Night: Adesanya vs. Magomedov',
      short: 'UFC Riyadh',
      date: '2026-12-05',
      venue: 'anb Arena, Riyadh, Saudi Arabia',
      broadcast: 'Paramount+',
      dataAsOf: '2026-11-29',
      segments: {
        main: { label: 'Main Card', time: '1:00 PM ET' },
        prelims: { label: 'Prelims', time: '10:00 AM ET' }
      },
      orderNote: 'Order as listed on UFC.com and Wikipedia on Nov 29. Running order inside each segment can still change. Odds are the midpoint of the range across nine books on BestFightOdds (Nov 29).',
      changes: [
        'Originally reported for Nov 28; moved to Dec 5 for undisclosed reasons.',
        'Machado Garry vs. Amosov (five rounds) and Riley vs. Gabriel Santos moved here from UFC 335 (Dec 12).',
        'Reported but not on the UFC.com card: Anvarbek Daniyalbekov vs. Robert Bryczek (middleweight). Not modelled.',
        'Satybaldiev vs. Gnizditskiy: UFC.com\'s line has Gnizditskiy as the favourite; every book on BestFightOdds has Satybaldiev. The BestFightOdds line is used.'
      ],
      bouts: [
        { id: 'adesanya-magomedov', a: 'adesanya', b: 'smagomedov', division: 'MW', rounds: 5, segment: 'main', order: 1,
          odds: { a: -161, b: 135, src: 'BestFightOdds, midpoint of 9 books', asOf: '2026-11-29' } },
        { id: 'garry-amosov', a: 'garry', b: 'amosov', division: 'WW', rounds: 5, segment: 'main', order: 2,
          odds: { a: -179, b: 147, src: 'BestFightOdds, midpoint of 9 books', asOf: '2026-11-29' } },
        { id: 'chokheli-dulatov', a: 'chokheli', b: 'dulatov', division: 'WW', rounds: 3, segment: 'main', order: 3,
          odds: { a: 152, b: -181, src: 'BestFightOdds, midpoint of 9 books', asOf: '2026-11-29' } },
        { id: 'spivac-pinto', a: 'spivac', b: 'mpinto', division: 'HW', rounds: 3, segment: 'main', order: 4,
          odds: { a: 250, b: -323, src: 'BestFightOdds, midpoint of 9 books', asOf: '2026-11-29' } },
        { id: 'santos-abdullaev', a: 'msantos', b: 'abdullaev', division: 'LW', rounds: 3, segment: 'main', order: 5,
          odds: { a: 255, b: -312, src: 'BestFightOdds, midpoint of 9 books', asOf: '2026-11-29' } },
        { id: 'tuchalov-cutelaba', a: 'tuchalov', b: 'cutelaba', division: 'LHW', rounds: 3, segment: 'main', order: 6,
          odds: { a: -181, b: 151, src: 'BestFightOdds, midpoint of 9 books', asOf: '2026-11-29' } },

        { id: 'riley-santos', a: 'riley', b: 'gsantos', division: 'FW', rounds: 3, segment: 'prelims', order: 7,
          odds: { a: -139, b: 114, src: 'BestFightOdds, midpoint of 9 books', asOf: '2026-11-29' } },
        { id: 'silva-filho', a: 'bsilva', b: 'jfilho', division: 'FLW', rounds: 3, segment: 'prelims', order: 8,
          odds: { a: 114, b: -136, src: 'BestFightOdds, midpoint of 9 books', asOf: '2026-11-29' } },
        { id: 'satybaldiev-gnizditskiy', a: 'satybaldiev', b: 'gnizditskiy', division: 'LHW', rounds: 3, segment: 'prelims', order: 9,
          odds: { a: -134, b: 114, src: 'BestFightOdds, midpoint of 9 books', asOf: '2026-11-29' }, note: 'UFC.com line disagrees (Gnizditskiy -125)' },
        { id: 'tulio-park', a: 'tulio', b: 'jypark', division: 'MW', rounds: 3, segment: 'prelims', order: 10,
          odds: { a: -180, b: 148, src: 'BestFightOdds, midpoint of 9 books', asOf: '2026-11-29' } },
        { id: 'andrusca-osmanli', a: 'andrusca', b: 'osmanli', division: 'BW', rounds: 3, segment: 'prelims', order: 11,
          odds: { a: -147, b: 119, src: 'BestFightOdds, midpoint of 9 books', asOf: '2026-11-29' } },
        { id: 'rodrigues-duclos', a: 'mrodrigues', b: 'duclos', division: 'MW', rounds: 3, segment: 'prelims', order: 12,
          odds: { a: 113, b: -134, src: 'BestFightOdds, midpoint of 9 books', asOf: '2026-11-29' } },
        { id: 'hussein-sosa', a: 'hussein', b: 'hsosa', division: 'BW', rounds: 3, segment: 'prelims', order: 13,
          odds: { a: -174, b: 150, src: 'BestFightOdds, midpoint of 9 books', asOf: '2026-11-29' } },
        { id: 'rebecki-brener', a: 'rebecki', b: 'brener', division: 'LW', rounds: 3, segment: 'prelims', order: 14,
          odds: { a: -142, b: 114, src: 'BestFightOdds, midpoint of 9 books', asOf: '2026-11-29' } }
      ],
      sources: [
        ['UFC.com - event page', 'https://www.ufc.com/event/ufc-fight-night-december-05-2026'],
        ['Wikipedia - UFC Fight Night: Adesanya vs. Magomedov', 'https://en.wikipedia.org/wiki/UFC_Fight_Night:_Adesanya_vs._Magomedov'],
        ['BestFightOdds - UFC Saudi Arabia', 'https://www.bestfightodds.com/events/ufc-saudi-arabia-4453'],
        ['UFC.com - rankings (Nov 21 / 24)', 'https://www.ufc.com/rankings'],
        ['Sherdog - Ion Cuțelaba', 'http://www.sherdog.com/fighter/index?id=101427'],
        ['Boxing News - Abdullaev UFC debut', 'https://boxingnews.com/news/abdullaev-ufc-debut-white-greatest-talent/'],
        ['AgentMMA - UFC signs Ivan Gnizditskiy', 'https://agentmma.com/news/91497-ufc-signs-unbeaten-former-one-standout-ivan-gnizditskiy'],
        ['MMA Sucka - Rodrigues KOs Holmes (DWCS)', 'https://mmasucka.com/news/modestino-rodrigues-makes-short-work-brandon-holmes-dwcs-90/'],
        ['Cageside Press - Dulatov out of UFC Abu Dhabi', 'https://cagesidepress.com/2026/07/25/islam-dulatov-off-ufc-abu-dhabi-due-to-illness-reportedly-hospitalized/']
      ]
    },
    {
      id: 'ufc334',
      name: 'UFC 334: Gane vs. Hokit',
      short: 'UFC 334',
      date: '2026-11-14',
      venue: 'Madison Square Garden, New York, NY',
      broadcast: 'Paramount+',
      dataAsOf: '2026-11-05',
      segments: {
        main: { label: 'Main Card', time: '9:00 PM ET' },
        prelims: { label: 'Prelims', time: '7:00 PM ET' },
        early: { label: 'Early Prelims', time: '5:00 PM ET' }
      },
      orderNote: 'Running order as fought on Nov 14, 2026 (Wikipedia / UFCalendar). Main card and prelims ran as listed; on the early prelims Gordon vs. Costa opened the card and Díaz vs. Heili (slot 12, not modelled) ran between Chiasson vs. Mesquita and Elder vs. Sanches.',
      changes: [
        'Donte Johnson vs. Baisangur Susurkaev → Susurkaev withdrew; César Almeida stepped in.',
        'Nazim Sadykhov vs. Jefferson Nascimento → cancelled (Nascimento out; Sadykhov declined a replacement because of injuries).',
        'Adrian Yañez vs. Juan Díaz → Yañez withdrew (hospitalised). Alateng Heili replaced him after the Nov 5 data freeze. Not modelled (Díaz won by UD at a 136.4 lb catchweight after missing weight).',
        'Weigh-ins: Terrance McKinney came in at 160.2 lb (4.2 over) and Miller vs. McKinney went ahead at catchweight. Almeida vs. Johnson was a 190 lb catchweight. Neither was known when the picks were made.',
        'Added Oct 27: Evan Elder vs. Samuel Sanches and Jared Gordon vs. Melquizael Costa (both lightweight).'
      ],
      bouts: [
        { id: 'gane-hokit', a: 'gane', b: 'hokit', division: 'HW', rounds: 5, title: true, segment: 'main', order: 1,
          odds: { a: -243, b: 203, src: 'BetOnline via Sherdog', asOf: '2026-11' }, note: 'Undisputed heavyweight title',
          result: { winner: 'a', method: 'DEC', round: 5 } },
        { id: 'harrison-nunes', a: 'harrison', b: 'nunes', division: 'WBW', rounds: 5, title: true, segment: 'main', order: 2,
          odds: { a: -190, b: 161, src: 'BetOnline via Sherdog', asOf: '2026-11' }, note: "Women's bantamweight title; former ATT teammates",
          result: { winner: 'a', method: 'SUB', round: 4 } },
        { id: 'borralho-belgaroui', a: 'borralho', b: 'belgaroui', division: 'MW', rounds: 3, segment: 'main', order: 3,
          odds: { a: -120, b: 103, src: 'BetOnline via Gambling911', asOf: '2026-11' },
          result: { winner: 'a', method: 'DEC', round: 3 } },
        { id: 'medic-holland', a: 'medic', b: 'holland', division: 'WW', rounds: 3, segment: 'main', order: 4,
          odds: { a: -165, b: 140, src: 'BetOnline via Sherdog', asOf: '2026-11' },
          result: { winner: 'draw', method: 'DEC', round: 3 } },
        { id: 'hasan-gurule', a: 'hasan', b: 'gurule', division: 'FLW', rounds: 3, segment: 'main', order: 5,
          odds: { a: -950, b: 650, src: 'BetOnline via Sherdog', asOf: '2026-11' },
          result: { winner: 'b', method: 'DEC', round: 3 } },

        { id: 'thompson-radtke', a: 'thompson', b: 'radtke', division: 'WW', rounds: 3, segment: 'prelims', order: 6,
          odds: { a: -122, b: 117, src: 'Polymarket via BestFightOdds', asOf: '2026-11' }, note: "Wonderboy's retirement fight",
          result: { winner: 'a', method: 'KO', round: 3 } },
        { id: 'dober-duncan', a: 'dober', b: 'duncan', division: 'LW', rounds: 3, segment: 'prelims', order: 7,
          odds: { a: 149, b: -175, src: 'AgentMMA line move', asOf: '2026-11' },
          result: { winner: 'b', method: 'DEC', round: 3 } },
        { id: 'miller-mckinney', a: 'miller', b: 'mckinney', division: 'LW', rounds: 3, segment: 'prelims', order: 8,
          odds: { a: 180, b: -222, src: 'Scores24 (decimal 2.80 / 1.45)', asOf: '2026-11' },
          result: { winner: 'b', method: 'KO', round: 1 } },
        { id: 'johnson-almeida', a: 'djohnson', b: 'almeida', division: 'MW', rounds: 3, segment: 'prelims', order: 9,
          odds: null,
          result: { winner: 'b', method: 'KO', round: 1 } },

        { id: 'gordon-costa', a: 'gordon', b: 'mcosta', division: 'LW', rounds: 3, segment: 'early', order: 10,
          odds: null,
          result: { winner: 'b', method: 'DEC', round: 3 } },
        { id: 'chiasson-mesquita', a: 'chiasson', b: 'mesquita', division: 'WBW', rounds: 3, segment: 'early', order: 11,
          odds: { a: 170, b: -208, src: 'Scores24 (decimal 2.70 / 1.48)', asOf: '2026-11' },
          result: { winner: 'b', method: 'SUB', round: 1 } },
        // order 12: Juan Díaz vs. Alateng Heili (not modelled)
        { id: 'elder-sanches', a: 'elder', b: 'sanches', division: 'LW', rounds: 3, segment: 'early', order: 13,
          odds: null,
          result: { winner: 'a', method: 'DEC', round: 3 } }
      ],
      sources: [
        ['Yahoo Sports - UFC 334 full fight card', 'https://sports.yahoo.com/articles/ufc-334-full-fight-card-170000328.html'],
        ['Forbes - UFC 334: 14 bouts incl. 2 title fights (Oct 30)', 'https://www.forbes.com/sites/trentreinsmith/2026/10/30/ufc-334-14-bouts-including-2-title-fights-set-for-msg/'],
        ['Tapology - UFC 334', 'https://www.tapology.com/fightcenter/events/147320-ufc-334'],
        ['Sherdog - UFC 334 odds: Nunes returns as underdog', 'https://www.sherdog.com/news/news/UFC-334-odds-Amanda-Nunes-returns-as-underdog-at-MSG-203400'],
        ['Gambling911 - UFC 334 betting odds', 'https://www.gambling911.com/ufc-334-betting-odds'],
        ['Scores24 - UFC 334 card & odds', 'https://scores24.live/en/articles/blog/ufc-334-new-york-date-card-odds'],
        ['BestFightOdds - UFC 334', 'https://www.bestfightodds.com/events/ufc-334-4433'],
        ['Sherdog - Susurkaev withdraws, Almeida in', 'https://www.sherdog.com/news/news/UFC-334-gets-new-middleweight-matchup-after-Baisangur-Susurkaev-withdraws-203024'],
        ['Bloody Elbow - Yañez withdrawal', 'https://bloodyelbow.com/2026/10/19/adrian-yanez-confirms-his-ufc-334-withdrawal-in-post-from-hospital-bed/'],
        ['Bloody Elbow - Sadykhov bout cancelled', 'https://bloodyelbow.com/2026/10/07/ciryl-gane-vs-josh-hokit-ufc-334-card-loses-another-matchup-as-both-sides-of-one-fight-withdraw/'],
        ['AgentMMA - Elder vs. Sanches booked', 'https://agentmma.com/news/90965-evan-elder-vs-samuel-sanchez-booked-for-ufc-334-on-november-14'],
        ['Middle Easy - Costa vs. Gordon', 'https://middleeasy.com/mma-news/melquizael-costa-jared-gordon-lightweight-ufc334/'],
        ['Fightomic - Josh Hokit profile', 'https://fightomic.com/josh-hokit-profile/'],
        ['UFCStats - Caio Borralho', 'http://ufcstats.com/fighter-details/4126a78111c0855a'],
        ['Cageside Press - Radtke def. Prado', 'https://cagesidepress.com/2026/04/11/charles-radtke-survives-eye-poke-choke-claims-victory-over-francisco-prado-at-ufc-327/'],
        ['MMA Sucka - Medić KOs Rodriguez', 'https://mmasucka.com/news/uros-medic-makes-quick-work-of-daniel-rodriguez-saturday-night/'],
        ['Cageside Press - Mesquita subs Mullins', 'https://cagesidepress.com/2026/06/20/ufc-vegas-119-bia-mesquita-overcomes-early-adversity-subs-melissa-mullins/'],
        ['Cageside Press - Pinas KOs Almeida', 'https://cagesidepress.com/2026/07/11/damian-pinas-flattens-almeida-with-devastating-ko-at-ufc-329/'],
        ['Wikipedia - UFC 334 (results)', 'https://en.wikipedia.org/wiki/UFC_334'],
        ['UFCalendar - UFC 334 results & scorecards', 'https://www.ufcalendar.com/events/ufc-2026-11-15'],
        ['ESPN - UFC 334 results', 'https://www.espn.com/mma/story/_/id/50444358/ufc-334-live-results-analysis-ciryl-gane-josh-hokit']
      ]
    },
    {
      id: 'vegas124',
      name: 'UFC Fight Night: Cortes-Acosta vs. Walker',
      short: 'UFC Vegas 124',
      date: '2026-11-07',
      venue: 'Meta APEX, Las Vegas, NV',
      broadcast: 'Paramount+',
      dataAsOf: '2026-11-05',
      segments: {
        main: { label: 'Main Card', time: '8:00 PM ET' },
        prelims: { label: 'Prelims', time: '5:00 PM ET' }
      },
      orderNote: 'Running order as fought on Nov 7, 2026 (Wikipedia / Fightful). Milošević vs. Cachoeira and Raposo vs. Degli moved to the main card; Kondratavičius vs. Petroski and Ko vs. Turman ran on the prelims. Slot 11 was Bashi vs. Calderon, which is not modelled.',
      changes: [
        'Original main event Gabriel Bonfim vs. Sean Brady scrapped (Brady withdrew with a knee staph infection). Cortes-Acosta vs. Walker elevated to headliner on short notice.',
        'Gabriel Lorenço was set to debut vs. Alvin Hines; Hines withdrew (vertigo) and Thomas Petersen replaced him.',
        'Mantas Kondratavičius was originally booked vs. Wesley Schultz; Schultz withdrew and Andre Petroski replaced him.',
        'Austin Bashi vs. Lucas Brennan: Brennan out (torn ACL). Carlos Calderon accepted on 4 days’ notice. Not modelled (Bashi won by RNC, R1 1:07).'
      ],
      bouts: [
        { id: 'wca-walker', a: 'cortesacosta', b: 'walker', division: 'HW', rounds: 5, segment: 'main', order: 1,
          odds: { a: -225, b: 195, src: 'VSiN', asOf: '2026-11-04' },
          result: { winner: 'b', method: 'KO', round: 3 } },
        { id: 'suarez-jandiroba', a: 'suarez', b: 'jandiroba', division: 'WSW', rounds: 3, segment: 'main', order: 2,
          odds: { a: -185, b: 165, src: 'Yahoo / MMA Mania', asOf: '2026-11-04' },
          result: { winner: 'a', method: 'DEC', round: 3 } },
        { id: 'grant-smith', a: 'grant', b: 'esmith', division: 'BW', rounds: 3, segment: 'main', order: 3,
          odds: { a: 245, b: -305, src: 'RotoWire', asOf: '2026-11-04' },
          result: { winner: 'b', method: 'KO', round: 1 } },
        { id: 'elekana-fernando', a: 'elekana', b: 'lfernando', division: 'LHW', rounds: 3, segment: 'main', order: 4,
          odds: { a: 189, b: -225, src: 'MMAOddsBreaker (opening)', asOf: '2026-10' },
          result: { winner: 'b', method: 'DEC', round: 3 } },
        { id: 'cachoeira-milosevic', a: 'cachoeira', b: 'milosevic', division: 'WBW', rounds: 3, segment: 'main', order: 5,
          odds: null,
          result: { winner: 'b', method: 'KO', round: 2 } },
        { id: 'raposo-degli', a: 'raposo', b: 'degli', division: 'FLW', rounds: 3, segment: 'main', order: 6,
          odds: { a: 185, b: -225, src: 'DFS preview (Vegas odds)', asOf: '2026-11-04' },
          result: { winner: 'a', method: 'DEC', round: 3 } },

        { id: 'nakamura-schmid', a: 'nakamura', b: 'schmid', division: 'FW', rounds: 3, segment: 'prelims', order: 7,
          odds: { a: -360, b: 285, src: 'RotoWire', asOf: '2026-11-04' },
          result: { winner: 'b', method: 'DEC', round: 3 } },
        { id: 'petersen-lorenco', a: 'petersen', b: 'lorenco', division: 'HW', rounds: 3, segment: 'prelims', order: 8,
          odds: { a: -162, b: 136, src: 'RotoWire', asOf: '2026-11-04' },
          result: { winner: 'a', method: 'KO', round: 3 } },
        { id: 'silva-fernandes', a: 'ksilva', b: 'gfernandes', division: 'WFLW', rounds: 3, segment: 'prelims', order: 9,
          odds: { a: -220, b: 180, src: 'RotoWire', asOf: '2026-11-04' },
          result: { winner: 'a', method: 'DEC', round: 3 } },
        { id: 'delano-magomedov', a: 'delano', b: 'mmagomedov', division: 'FW', rounds: 3, segment: 'prelims', order: 10,
          odds: { a: -102, b: -118, src: 'DFS preview (Vegas odds)', asOf: '2026-11-04' },
          result: { winner: 'b', method: 'DEC', round: 3 } },
        // order 11: Austin Bashi vs. Carlos Calderon (not modelled)
        { id: 'kondratavicius-petroski', a: 'kondratavicius', b: 'petroski', division: 'MW', rounds: 3, segment: 'prelims', order: 12,
          odds: { a: -108, b: -108, src: 'MMAOddsBreaker (opening)', asOf: '2026-10' },
          result: { winner: 'b', method: 'KO', round: 2 } },
        { id: 'ko-turman', a: 'ko', b: 'turman', division: 'WW', rounds: 3, segment: 'prelims', order: 13,
          odds: { a: -750, b: 525, src: 'DraftKings via RotoWire', asOf: '2026-11-04' },
          result: { winner: 'a', method: 'DEC', round: 3 } },
        { id: 'souza-parsons', a: 'jsouza', b: 'parsons', division: 'WW', rounds: 3, segment: 'prelims', order: 14,
          odds: { a: -225, b: 185, src: 'RotoWire', asOf: '2026-11-04' },
          result: { winner: 'a', method: 'KO', round: 1 } }
      ],
      sources: [
        ['Yahoo Sports - Latest UFC Vegas 124 fight card', 'https://sports.yahoo.com/articles/latest-ufc-vegas-124-fight-172700830.html'],
        ['bet365 News - Cortes-Acosta vs. Walker full card', 'https://news.bet365.com/en-us/article/ufc-fight-night-cortes-acosta-vs-walker-full-fight-card/2026110220343074343'],
        ['Sherdog - Walker lands Vegas 124 main event', 'https://www.sherdog.com/news/news/Report-Johnny-Walker-lands-UFC-Vegas-124-main-event-after-late-shakeup-203417'],
        ['Cageside Press - Walker stops Parkin (UFC 332)', 'https://cagesidepress.com/2026/10/03/ufc-332-johnny-walker-impressive-in-heavyweight-debut-stops-mick-parkin-with-knees/'],
        ['Cageside Press - Blaydes def. Cortes-Acosta', 'https://cagesidepress.com/2026/09/12/noche-ufc-curtis-blaydes-defeats-waldo-cortes-acosta-in-fight-that-leaves-crowd-frustrated/'],
        ['VSiN - Vegas 124 odds & picks', 'https://vsin.com/mma/ufc-vegas-124-cortes-acosta-vs-walker-odds-picks-predictions-and-best-bets/'],
        ['RotoWire - Vegas 124 DFS preview / odds', 'https://www.rotowire.com/mma/article/draftkings-ufc-picks-ufc-vegas-124-dfs-preview-145253'],
        ['MMAOddsBreaker - opening odds', 'https://www.mmaoddsbreaker.com/fight-odds/opening-odds/161340-opening-betting-odds-for-ufc-vegas-124-cortes-acosta-vs-walker/'],
        ['RG.org - Vegas 124 odds', 'https://rg.org/news/mma/cortes-acosta-vs-walker-suarez-vs-jandiroba-ufc-vegas-124-odds'],
        ['Fight Matrix - Vegas 124 program', 'https://www.fightmatrix.com/2026/11/02/fight-matrix-program-ufc-fight-night-cortes-acosta-vs-walker-11-07-2026/'],
        ['Bloody Elbow - Calderon on 4 days’ notice', 'https://bloodyelbow.com/2026/11/04/fury-fc-champion-steps-up-on-4-days-notice-for-ufc-vegas-124-debut/'],
        ['Wikipedia - UFC Fight Night: Cortes-Acosta vs. Walker (results)', 'https://en.wikipedia.org/wiki/UFC_Fight_Night:_Cortes-Acosta_vs._Walker'],
        ['Fightful - Vegas 124 results', 'https://www.fightful.com/mma/ufc-fight-night-cortes-acosta-vs-walker-results-11-7/']
      ]
    }
  ];

  if (typeof module !== 'undefined' && module.exports) module.exports = EVENTS;
  else root.UFC_EVENTS = EVENTS;
})(typeof window !== 'undefined' ? window : globalThis);

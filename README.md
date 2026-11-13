# Fight Card Predictor: UFC 334 and UFC Fight Night (Vegas 124)

**Live: [fight-card-predictor.vercel.app](https://fight-card-predictor.vercel.app)**

Predictions for two cards, built only from the fighters' recorded results and measurables. Each card is broken down by segment (main card, prelims, early prelims) and each fight by angle.

| Event | Date | Venue | Bouts modelled |
|---|---|---|---|
| **UFC 334: Gane vs. Hokit** | Sat Nov 14, 2026 | Madison Square Garden, New York | 12 |
| **UFC Fight Night: Cortes-Acosta vs. Walker** (UFC Vegas 124) | Sat Nov 7, 2026 | Meta APEX, Las Vegas | 13 (graded: 8/13) |

Fighter data and picks as of **Nov 5, 2026**. Vegas 124 results added Nov 12, 2026. See "Card status" below for card changes.

---

## Quick start

No install and no build step. The only requirement is Node 18 or newer, and that is only for the CLI and the tests.

```bash
# 1. Web app: just open the file in a browser
open index.html            # macOS: overview with charts
open app.html              # full model, every angle
xdg-open index.html        # Linux
start index.html           # Windows

# (optional) serve it instead
python3 -m http.server 8080   # then visit http://localhost:8080

# 2. Command line
node cli.js                          # list events
node cli.js ufc334                   # full UFC 334 card
node cli.js ufc334 main --angles     # main card with the per-angle breakdown
node cli.js vegas124 prelims         # Fight Night prelims
node cli.js ufc334 --market 0.3      # blend 30% market odds into the model
node cli.js ufc334 --csv > picks.csv # spreadsheet export
node cli.js ufc334 --json            # machine-readable

# 3. Tests (20 tests: maths, symmetry, edge cases, data integrity)
npm test        # or: node --test tests/model.test.js
```

## What's in the app

**Overview (`index.html`):** the headline numbers and two charts for each event.
- For a graded card: correct picks plotted against the market favourite and the model's expected total, fight by fight.
- For an upcoming card: the chance each fight ends in a finish.
- Both: model vs market win chance for every pick.
- A card for each fight showing both sides' chances, the market line and the result.
- Light and dark themes.

**Full model (`app.html`):**

**For each card segment (Full card / Main Card / Prelims / Early Prelims):**
- Tiles showing expected correct picks, expected finishes, the chance that *every* pick hits, and how often the model agrees with the betting favourite.
- **Card angles:**
  - Strongest pick and closest fight.
  - **Upset watch:** underdogs at 40% or higher, or underdogs the model picks.
  - **Model vs market:** gaps of 6 percentage points or more.
  - **Finish watch** and **Goes the distance.**
  - **Layoff & age watch:** long layoffs, fighters well past their division's peak age, short-notice bookings, UFC debuts.
  - **Thin-data warnings.**
- A picks table for the segment.

**For each fight:**
- Win probability bar with the no-vig market marked on it.
- **Angles:** six factors. Each has a lean bar and shows how many percentage points it moves the pick.
- **Method & rounds:** KO / Sub / Dec probabilities for both fighters, finish vs. decision, under 1.5 and 2.5 rounds, finishes by round, and the model's fair line.
- Tale of the tape, recent verified results, data notes.
- **Enter result:** after the event, the **Scorecard** tab compares the model with the betting favourite on accuracy and Brier score.

**Model settings** (top right):
- Re-weight any angle from 0 to 2.
- Blend in the market from 0 to 100%.
- Turn the thin-data shrink on or off.

Settings and entered results are saved in your browser.

## How the model works

Odds are **not** an input by default. The market appears as a separate angle so you can see where the statistics and the bookmakers disagree.

| Angle | Default weight | What it measures |
|---|---|---|
| Record Quality | 0.8 | Career record. Non-UFC wins count 35%, non-UFC losses 80%. Smoothed (+1.5 W / +1.5 L) so short records aren't over-trusted. |
| Recent Form | 1.0 | Last five verified results, weighted 1.0 / 0.8 / 0.6 / 0.45 / 0.3. Finishes count ×1.3. Wins over ranked opponents count ×1.3 (title fights ×1.5); losses to them hurt less. Shrunk by n/(n+3) when few fights are verified. |
| Competition Level | 1.0 | Ranking (champion 1.0, #1 0.9 down to #15 0.27, ex-champ 0.8). Log of UFC fights. Title-fight experience. Ranked wins. |
| Physical | 0.8 | Reach (0.03 per inch, capped at ±8). Height (0.015 per inch). Age past the division's typical peak (convex: 0.05x + 0.004x²). Southpaw vs. orthodox +0.04. |
| Activity / Layoff | 1.0 | No penalty from about 5 weeks to 12 months out. 0.15 up to 18 months, 0.30 up to about 30 months, up to 0.6 beyond that. Short-notice bookings +0.15. |
| Finishing Matchup | 0.7 | Each fighter's KO and submission win rate against the opponent's rate of being KO'd or submitted. Uses division averages when methods are unknown. |

How the angles combine:
1. Each angle produces a log-odds score (positive favours the red corner).
2. The weighted sum goes through a logistic function.
3. **Data-quality shrink:** if either profile is medium or low quality, the log-odds are multiplied by 0.9 or 0.75. Thin data pulls the pick toward 50/50 instead of faking confidence.
4. Probabilities are capped at 5–95%.

The method mix for each fighter is:
- 40% the division's long-run KO / Sub / Dec rates
- 35% the winner's own win methods
- 25% the loser's loss methods

Five-round fights get a 12% boost to finishes. Finishes are spread across rounds with a decaying curve, front-loaded for KOs. The round shown on a pick is the median finishing round.

The tests check that swapping the red and blue corners mirrors the probability exactly, so corner order has no effect.

## Picks as shipped (pure-stats model, market blend 0%)

### UFC 334: Gane vs. Hokit (Nov 14)

**Main Card (9 PM ET)**

| Bout | Pick | Model | Market | Method | Finish | Data |
|---|---|---|---|---|---|---|
| Ciryl Gane vs Josh Hokit (HW title) | Ciryl Gane | 63% | 68% | KO/TKO R2 | 69% | medium |
| Kayla Harrison vs Amanda Nunes (WBW title) | Kayla Harrison | 66% | 63% | Decision | 58% | medium |
| Caio Borralho vs Yousri Belgaroui | Caio Borralho | 76% | 53% | Decision | 54% | medium |
| Uroš Medić vs Kevin Holland | Uroš Medić | 69% | 60% | KO/TKO R2 | 67% | medium |
| Bilal Hasan vs Luis Gurule | Bilal Hasan | 76% | 87% | Decision | 42% | medium |

**Prelims (7 PM ET)**

| Bout | Pick | Model | Market | Method | Finish | Data |
|---|---|---|---|---|---|---|
| Stephen Thompson vs Charles Radtke | Charles Radtke | 54% | 46% | Decision | 44% | medium |
| Drew Dober vs Chris Duncan | Chris Duncan | 52% | 61% | Decision | 55% | low |
| Jim Miller vs Terrance McKinney | Terrance McKinney | 53% | 66% | KO/TKO R2 | 67% | medium |
| Donte Johnson vs César Almeida | Donte Johnson | 84% | - | KO/TKO R2 | 59% | medium |

**Early Prelims (5 PM ET)**

| Bout | Pick | Model | Market | Method | Finish | Data |
|---|---|---|---|---|---|---|
| Macy Chiasson vs Bia Mesquita | Bia Mesquita | 72% | 65% | Decision | 36% | medium |
| Jared Gordon vs Melquizael Costa | Melquizael Costa | 53% | - | Decision | 48% | low |
| Evan Elder vs Samuel Sanches | Evan Elder | 58% | - | Decision | 48% | low |

### UFC Fight Night: Cortes-Acosta vs. Walker (Nov 7) - graded

Listed in the order the fights actually ran. Picks are unchanged from the Nov 5 data; only the card order was corrected after the event.

**Main Card (8 PM ET)**

| Bout | Pick | Model | Market | Method | Result | |
|---|---|---|---|---|---|---|
| Waldo Cortes-Acosta vs Johnny Walker | Waldo Cortes-Acosta | 63% | 67% | KO/TKO R2 | Walker, TKO R3 2:27 | ❌ |
| Tatiana Suarez vs Virna Jandiroba | Tatiana Suarez | 70% | 63% | Decision | Suarez, UD (30-27, 30-27, 29-28) | ✅ |
| Davey Grant vs Elijah Smith | Elijah Smith | 58% | 72% | Decision | Smith, KO R1 1:00 | ✅ |
| Billy Elekana vs Lucas Fernando | Billy Elekana | 53% | 33% | Decision | Fernando, UD (29-28 ×3) | ❌ |
| Priscila Cachoeira vs Nina Milošević | Nina Milošević | 69% | - | Decision | Milošević, TKO R2 3:40 | ✅ |
| Mitch Raposo vs Marcos Degli | Marcos Degli | 54% | 66% | Decision | Raposo, UD (29-28 ×3) | ❌ |

**Prelims (5 PM ET)**

| Bout | Pick | Model | Market | Method | Result | |
|---|---|---|---|---|---|---|
| Keiichiro Nakamura vs Ollie Schmid | Keiichiro Nakamura | 69% | 75% | Decision | Schmid, UD (29-28 ×3) | ❌ |
| Thomas Petersen vs Gabriel Lorenço | Thomas Petersen | 53% | 59% | KO/TKO R2 | Petersen, TKO R3 4:47 | ✅ |
| Karine Silva vs Gabriella Fernandes | Karine Silva | 53% | 66% | Decision | Silva, UD (29-28 ×3) | ✅ |
| Jose Delano vs Murtazali Magomedov | Murtazali Magomedov | 57% | 52% | Decision | Magomedov, UD (29-28 ×3) | ✅ |
| Austin Bashi vs Carlos Calderon | *not modelled* | - | - | - | Bashi, RNC R1 1:07 | - |
| Mantas Kondratavičius vs Andre Petroski | Mantas Kondratavičius | 56% | 50% | Decision | Petroski, TKO R2 4:39 | ❌ |
| Ko Seok-hyeon vs Wellington Turman | Ko Seok-hyeon | 60% | 85% | Decision | Ko, UD (30-27 ×3) | ✅ |
| José Souza vs Jonny Parsons | José Souza | 52% | 66% | Decision | Souza, KO R1 4:16 | ✅ |

**Scorecard**

| | Model | Betting favourite |
|---|---|---|
| Winners | **8 / 13** (62%) | 8 / 12 (67%) |
| Brier score (lower is better) | 0.241 | 0.223 |
| Method (KO / Sub / Dec) right | 5 / 13 | - |
| Main card / Prelims | 3 / 6, 5 / 7 | - |

- **Calibration was close.** The pick probabilities added up to 7.7 expected wins, and the model got 8. It expected 6.2 finishes, and there were 6.
- **The market did slightly better.** The only fight where the model and the market picked different winners was Elekana vs Fernando, and the market's pick won. Both missed Walker, Raposo and Schmid.
- **Where the model went wrong was predicting decisions.** Smith, Milošević and Souza all won as picked, but by KO/TKO instead of decision.
- A Brier score of 0.241 is only a little better than a coin flip (0.25). That is expected with 12 of 13 bouts on low or medium data, where the model shrinks its picks toward 50/50.

**Reading these:**
- On "low" data rows, a pick near 50% means "not enough verified information." It is not a confident call.
- Where the model and the market disagree on those rows (e.g. Ko vs. Turman), trust the market more, or raise the market blend in settings.
- The biggest disagreements on fights with solid data are **Borralho** (model 76% vs market 53%) and **Medić** (69% vs 60%). Both come from ranking/competition level and recent form.

## Card status

**UFC 334** (as of Nov 5; card not yet fought)
- Johnson vs. Susurkaev: Susurkaev withdrew. **César Almeida** steps in.
- Sadykhov vs. Nascimento: **cancelled.**
- Yañez vs. Díaz: **cancelled.** Yañez withdrew; no replacement announced.
- Elder vs. Sanches and Gordon vs. Costa were added Oct 27.
- The prelim / early-prelim split is provisional.

**Vegas 124** (final, Nov 7)
- Bonfim vs. Brady main event scrapped (Brady withdrew with a knee infection). **Cortes-Acosta vs. Walker** was elevated on short notice.
- Lorenço's original opponent, Hines, withdrew. **Petersen** replaced him.
- Kondratavičius's original opponent, Schultz, withdrew. **Petroski** replaced him.
- Bashi vs. Calderon (Calderon on 4 days' notice) went ahead but is **not modelled**.
- Final split: Milošević vs. Cachoeira and Raposo vs. Degli moved to the main card; Kondratavičius vs. Petroski and Ko vs. Turman ran on the prelims.

## Data: how it was gathered and how much to trust it

- All fighter data is in `data/fighters.js`; cards and odds are in `data/events.js`.
- Every bout lists its odds source. The full source list is on the **How it works** tab and in `data/events.js`.
- **Recent fights** include only results that a source confirmed. A date written as only a year or month (e.g. `'2025'`) means the exact date wasn't verified.
- **Method splits** (KO / Sub / Dec counts) are marked `methodsApprox: true` and shown as "(est.)" when they are estimates rather than verified counts.
- Missing ages, heights and reaches are left `null` rather than guessed. The Physical angle then uses only what is known and is labelled "partial data".
- Each fighter has a `quality` rating. Most lower-card Fight Night fighters are `low`, so their picks are deliberately close to 50/50.
- The odds are snapshots from different books and dates. Lines move.

**Known conflicts in the sources:**
- Gurule: 11-3 vs. 11-4
- Parsons: 9-3 vs. 9-2, with an uncertain layoff
- Petroski: whether his loss to Brundage was a TKO or a no contest
- Grant: 16-8 vs. 18-8
- Cortes-Acosta's ranking: #6 to #10 depending on the outlet

Each one is noted in that fighter's `notes`.

## Updating the data

- **New odds:** edit `odds: { a, b, src, asOf }` on the bout in `data/events.js`, using American moneylines.
- **Late replacement:**
  1. Add the new fighter to `data/fighters.js`. Copy an existing entry; `null` is fine for anything unknown.
  2. Change the bout's `a` or `b` id.
- **Results:** use the **Enter result** box on each fight card, or add `result: { winner: 'a', method: 'KO', round: 2 }` to the bout.
- **Another event:** add a new object to the `EVENTS` array, for example the Nov 21 Fight Night, Procházka vs. Stirling.
- After editing, run `npm test`. The data-integrity tests catch typos such as:
  - unknown fighter ids
  - method counts that don't add up to the record
  - recent fights listed out of order
  - a fighter booked twice on one card

## Project layout

```
index.html          overview page (charts, fight cards)
css/home.css        overview styles (light + dark)
js/home.js          overview charts and cards
app.html            full model web app
css/styles.css      styles (light + dark)
js/model.js         prediction engine (browser + Node, no dependencies)
js/app.js           web UI
data/fighters.js    fighter database
data/events.js      cards, bout order, odds snapshots, sources
cli.js              terminal / CSV / JSON output
tests/model.test.js node:test suite
```

## Disclaimer

This is a statistical exercise, not betting advice. MMA is high-variance: the fight-by-fight picks would all hit together on fewer than 1 card in 100 (see the "All picks hit" tile).

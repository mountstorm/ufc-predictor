# Fight Card Predictor: UFC Riyadh, UFC 334 and UFC Vegas 124

**Live: [fight-card-predictor.vercel.app](https://fight-card-predictor.vercel.app)**

Predictions for three cards, built only from the fighters' recorded results and measurables. Each card is broken down by segment (main card, prelims, early prelims) and each fight by angle.

| Event | Date | Venue | Bouts modelled |
|---|---|---|---|
| **UFC Fight Night: Adesanya vs. Magomedov** (UFC Riyadh) | Sat Dec 5, 2026 | anb Arena, Riyadh | 14 (upcoming) |
| **UFC 334: Gane vs. Hokit** | Sat Nov 14, 2026 | Madison Square Garden, New York | 12 (graded: 8/11, 1 draw) |
| **UFC Fight Night: Cortes-Acosta vs. Walker** (UFC Vegas 124) | Sat Nov 7, 2026 | Meta APEX, Las Vegas | 13 (graded: 8/13) |

UFC 334 and Vegas 124 fighter data and picks are as of **Nov 5, 2026**. Vegas 124 results were added Nov 12, 2026 and UFC 334 results Nov 28, 2026; the picks were not re-run after either event. UFC Riyadh data and odds are as of **Nov 29, 2026**. See [How well the model did](#how-well-the-model-did-both-cards) for the combined grade and "Card status" for card changes.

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
node cli.js riyadh1205               # full UFC Riyadh card (Dec 5)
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

### UFC Fight Night: Adesanya vs. Magomedov (Dec 5) - upcoming

Data and odds as of Nov 29. "Market" is the no-vig chance for the model's pick, from the midpoint of nine books on BestFightOdds.

**Main Card (1 PM ET)**

| Bout | Pick | Model | Market | Method | Finish | Data |
|---|---|---|---|---|---|---|
| Israel Adesanya vs Shara Magomedov (5 rds) | Shara Magomedov | 71% | 41% | KO/TKO R2 | 64% | high |
| Ian Machado Garry vs Yaroslav Amosov (5 rds) | Ian Machado Garry | 63% | 61% | Decision | 49% | medium |
| Levan Chokheli vs Islam Dulatov | Islam Dulatov | 62% | 62% | KO/TKO R2 | 64% | medium |
| Serghei Spivac vs Mário Pinto | Mário Pinto | 74% | 73% | KO/TKO R2 | 65% | medium |
| Mairon Santos vs Akbar Abdullaev | Mairon Santos | 65% | 27% | Decision | 48% | low |
| Magomed Tuchalov vs Ion Cuțelaba | Magomed Tuchalov | 70% | 62% | KO/TKO R2 | 70% | medium |

**Prelims (10 AM ET)**

| Bout | Pick | Model | Market | Method | Finish | Data |
|---|---|---|---|---|---|---|
| Luke Riley vs Gabriel Santos | Luke Riley | 79% | 55% | KO/TKO R2 | 54% | medium |
| Bruno Silva vs Jafel Filho | Jafel Filho | 71% | 55% | Decision | 57% | medium |
| Uran Satybaldiev vs Ivan Gnizditskiy | Uran Satybaldiev | 53% | 55% | KO/TKO R2 | 61% | low |
| Marco Tulio vs JunYong Park | Marco Tulio | 52% | 61% | KO/TKO R2 | 57% | medium |
| Pavel Andrusca vs Mahammadali Osmanli | Pavel Andrusca | 65% | 57% | Decision | 55% | low |
| Modestino Rodrigues vs Matthieu Duclos | Modestino Rodrigues | 54% | 45% | Decision | 58% | low |
| Abdul Hussein vs Hecher Sosa | Abdul Hussein | 52% | 61% | Decision | 55% | medium |
| Mateusz Rębecki vs Elves Brener | Elves Brener | 61% | 44% | Submission R2 | 63% | medium |

**Before you read too much into these:**
- **The model disagrees with the market on four picks:** Magomedov, Mairon Santos, Rodrigues and Brener. Both times it has gone against the favourite so far (Elekana, Radtke), it was wrong.
- **The biggest gap is Mairon Santos (65% vs 27%), and it mostly reflects missing data.** Abdullaev is making his UFC debut. He is reported at 14-0, all finishes, but the only fight with verified details is his 19-second Contender Series knockout, and his height, reach and method split are unknown. The model discounts non-UFC wins and has little else to go on for him, so treat this pick as low confidence.
- **Magomedov at 71% (market 41%)** comes from Adesanya's four straight losses (three by stoppage) and his age (37 vs 32). Both are real signals. The market is pricing in Adesanya's skill and five-round experience, which the model does not capture.
- **Riley at 79% (market 55%)** comes mostly from Gabriel Santos's 22-month layoff and Riley's unbeaten record. The model has no way to judge how much a layoff actually costs a particular fighter.
- **Six fighters have thin profiles:** Abdullaev, Gnizditskiy and Rodrigues (debuts), plus Osmanli, Andrusca and Tuchalov. UFCStats was unreachable, so stance is unknown for nearly everyone and many records rest on UFC.com alone.

### UFC 334: Gane vs. Hokit (Nov 14) - graded

Listed in the order the fights actually ran. Picks are unchanged from the Nov 5 data.

**Main Card (9 PM ET)**

| Bout | Pick | Model | Market | Method | Result | |
|---|---|---|---|---|---|---|
| Ciryl Gane vs Josh Hokit (HW title) | Ciryl Gane | 63% | 68% | KO/TKO R2 | Gane, UD (48-47 ×3) | ✅ |
| Kayla Harrison vs Amanda Nunes (WBW title) | Kayla Harrison | 66% | 63% | Decision | Harrison, RNC R4 1:29 | ✅ |
| Caio Borralho vs Yousri Belgaroui | Caio Borralho | 76% | 53% | Decision | Borralho, UD (30-27 ×3) | ✅ |
| Uroš Medić vs Kevin Holland | Uroš Medić | 69% | 60% | KO/TKO R2 | Majority draw (29-27, 28-28, 28-28; Medić docked a point in R2) | ➖ |
| Bilal Hasan vs Luis Gurule | Bilal Hasan | 76% | 87% | Decision | Gurule, SD (29-28, 29-28, 28-29) | ❌ |

**Prelims (7 PM ET)**

| Bout | Pick | Model | Market | Method | Result | |
|---|---|---|---|---|---|---|
| Stephen Thompson vs Charles Radtke | Charles Radtke | 54% | 46% | Decision | Thompson, TKO R3 2:54 (spinning wheel kick) | ❌ |
| Drew Dober vs Chris Duncan | Chris Duncan | 52% | 61% | Decision | Duncan, UD (30-27, 30-27, 29-28) | ✅ |
| Jim Miller vs Terrance McKinney | Terrance McKinney | 53% | 66% | KO/TKO R2 | McKinney, TKO R1 1:53 (missed weight, 160.2 lb) | ✅ |
| Donte Johnson vs César Almeida | Donte Johnson | 84% | - | KO/TKO R2 | Almeida, TKO R1 3:20 | ❌ |

**Early Prelims (5 PM ET)**

| Bout | Pick | Model | Market | Method | Result | |
|---|---|---|---|---|---|---|
| Jared Gordon vs Melquizael Costa | Melquizael Costa | 53% | - | Decision | Costa, UD (29-28 ×3) | ✅ |
| Macy Chiasson vs Bia Mesquita | Bia Mesquita | 72% | 65% | Decision | Mesquita, RNC R1 3:23 | ✅ |
| Juan Díaz vs Alateng Heili | *not modelled* | - | - | - | Díaz, UD (30-27 ×3) | - |
| Evan Elder vs Samuel Sanches | Evan Elder | 58% | - | Decision | Elder, UD (30-26 ×3) | ✅ |

**Scorecard**

| | Model | Betting favourite |
|---|---|---|
| Winners (draw not counted) | **8 / 11** (73%) | 7 / 8 (88%) |
| Winners on the 8 fights that had a line | 6 / 8 | 7 / 8 |
| Brier score, fights with a line (lower is better) | **0.214** | 0.228 |
| Brier score, all 11 decided fights | 0.257 | - |
| Method (KO / Sub / Dec) right | 5 / 11 | - |
| Main card / Prelims / Early prelims | 3 / 4, 2 / 4, 3 / 3 | - |

- **More winners than expected.** The pick probabilities on the 11 decided fights added up to 7.1 expected wins, and the model got 8.
- **The market picked more winners, but the model's probabilities were better.** The favourite missed only Hasan. The model and the market disagreed on one fight, Thompson vs Radtke, and the market was right. On the 8 fights with a line, the model still had the lower Brier score (0.214 vs 0.228) and log loss (0.62 vs 0.69). It was more confident than the market on two winners, Borralho (76% vs 53%) and Mesquita (72% vs 65%), and less confident than the market on Hasan (76% vs 87%), who lost.
- **The most confident pick was the worst miss.** The model gave Donte Johnson 84% against César Almeida, a late replacement who had been knocked out in his previous fight. Almeida won by TKO in round 1. There was no market line to check that pick against. On its own, that fight pushes the full-card Brier score from 0.212 to 0.257, which is worse than a coin flip (0.25).
- **The draw is not counted as right or wrong.** The model had Medić at 69% to win, most likely by KO, and the fight went the distance and ended level. The scorecard skips draws, so this bout has no effect on the numbers above.
- **Method calls were mixed.** The model expected 6.5 finishes and there were 5. It called KO/TKO in round 2 for both Gane and Medić, and both went to the judges. It picked decisions for Harrison and Mesquita, and both won by submission.
- **Weight misses were not in the data.** McKinney missed weight by 4.2 lb and Johnson vs Almeida was moved to a 190 lb catchweight. Both happened after the Nov 5 data freeze, and the model has no input for either.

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

## How well the model did (both cards)

24 decided fights over two cards (Vegas 124 and UFC 334). The draw (Medić vs Holland) and the two fights that weren't modelled are left out. 20 of the 24 had a betting line.

| | Model | Betting favourite | Coin flip |
|---|---|---|---|
| Winners, all 24 fights | **16 / 24** (67%) | - | 12 / 24 |
| Winners, the 20 fights with a line | 13 / 20 (65%) | **15 / 20** (75%) | 10 / 20 |
| Brier score, the 20 fights with a line | 0.237 | **0.225** | 0.250 |
| Log loss, the 20 fights with a line | 0.669 | **0.657** | 0.693 |
| Brier score, all 24 fights | 0.248 | - | 0.250 |
| Method (KO / Sub / Dec) right | 10 / 24 | - | - |
| Picks where model and favourite differed | 0 / 2 | **2 / 2** | - |

Picks were expected to land 14.7 times; they landed 16 times.

**Calibration** (how often picks won, grouped by how confident the model was):

| Model confidence | Picks | Average confidence | Won |
|---|---|---|---|
| 50-59% | 13 | 54% | 9 (69%) |
| 60-69% | 6 | 65% | 4 (67%) |
| 70%+ | 5 | 76% | 3 (60%) |

**Is it bad?**

The model is not bad, but it is not better than the betting market. It is better than a coin flip at picking winners. It is a little behind the market on every measure across the two cards, apart from UFC 334 taken alone.

- **Picking winners: decent.** 16 of 24 is a 67% hit rate. Simply taking the betting favourite was right 75% of the time on the fights that had a line. The model went against the favourite twice, Elekana and Radtke, and was wrong both times.
- **As a probability model: barely better than 50/50 so far.** A Brier score of 0.248 across all 24 fights is close to the coin-flip score of 0.25. Part of that is by design: most fights were rated medium or low data, so the model pulls their picks toward 50%. The rest comes from a few confident misses: Johnson (84%), Hasan (76%) and Nakamura (69%).
- **Confidence did not track accuracy.** The 70%+ picks won less often (3 of 5) than the 50-59% picks (9 of 13). The model's coin-flip-level picks did better than their probabilities said, and its confident picks did worse.
- **Method calls are weak.** It got the winner and the method right 10 times in 24. In both cards it called "decision" for fights that ended in finishes, and in UFC 334 it also called finishes for fights that went the distance.
- **Where it helped:** when it had solid data and disagreed with the market on *how likely* a win was, it was more often on the right side. Borralho (76% vs 53%), Mesquita (72% vs 65%) and Suarez (70% vs 63%) all won, and it was less sure than the market about Hasan and Nakamura, who both lost. That is why UFC 334 alone came out ahead of the market on Brier score.

**How far to trust this:** 24 fights is a very small sample. With that many fights, a 67% hit rate is consistent with a true rate anywhere from about 48% to 86%. Nothing here shows the model is better or worse than the market. Two cards cannot separate that from luck.

**Known gaps the results point to:**
- No input for late replacements beyond the short-notice flag, and no input for weight misses or catchweights. These were the conditions for both Johnson vs Almeida and Miller vs McKinney.
- No sanity check when there is no betting line. Three of the four unlined picks hit, but the one miss was the model's most confident pick.
- Method calls missed in both directions. Five picks predicted to win by decision won by finish instead (Smith, Milošević, Souza, Harrison and Mesquita). Two predicted finishes went the distance (Gane and Medić).

**Reading the picks:**
- On "low" data rows, a pick near 50% means "not enough verified information." It is not a confident call.
- Where the model and the market disagree on those rows, trust the market more, or raise the market blend in settings. Both times the model has gone against the favourite so far, the favourite won.

## Card status

**UFC Riyadh** (as of Nov 29; card not yet fought)
- First reported for Nov 28, then moved to Dec 5.
- Machado Garry vs. Amosov (five rounds) and Riley vs. Gabriel Santos moved here from UFC 335.
- Daniyalbekov vs. Bryczek has been reported but is not on the UFC.com card, so it is **not modelled**.
- The running order inside each segment can still change.

**UFC 334** (final, Nov 14)
- Johnson vs. Susurkaev: Susurkaev withdrew. **César Almeida** stepped in, at a 190 lb catchweight.
- Sadykhov vs. Nascimento: **cancelled.**
- Yañez vs. Díaz: Yañez withdrew. **Alateng Heili** replaced him after the Nov 5 data freeze. The fight went ahead at 136.4 lb after Díaz missed weight, and it is **not modelled**.
- McKinney missed weight (160.2 lb). Miller vs. McKinney went ahead at catchweight.
- Elder vs. Sanches and Gordon vs. Costa were added Oct 27.
- Final running order on the early prelims: Gordon vs. Costa, Chiasson vs. Mesquita, Díaz vs. Heili, Elder vs. Sanches.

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
- UFC Riyadh: the UFC.com record blocks label several losses as wins (Adesanya, Bruno Silva, Jafel Filho, Osmanli). The bios and Wikipedia were used instead.
- Abdullaev 14-0 vs. 16-0, Gnizditskiy 7-0 vs. 5-0, and Rodrigues 8-1; UFC.com lists all three as 1-0 or 0-0.
- Tuchalov 7-0 (UFC.com) vs. 6-0 (Sherdog); Amosov 29-1 vs. 30-1
- Satybaldiev vs. Gnizditskiy: UFC.com's odds have Gnizditskiy as the favourite, while every book on BestFightOdds has Satybaldiev. The BestFightOdds line is used.

Each one is noted in that fighter's `notes`.

## Updating the data

- **New odds:** edit `odds: { a, b, src, asOf }` on the bout in `data/events.js`, using American moneylines.
- **Late replacement:**
  1. Add the new fighter to `data/fighters.js`. Copy an existing entry; `null` is fine for anything unknown.
  2. Change the bout's `a` or `b` id.
- **Results:** use the **Enter result** box on each fight card, or add `result: { winner: 'a', method: 'KO', round: 2 }` to the bout.
- **Another event:** add a new object to the `EVENTS` array (the newest card goes first).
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

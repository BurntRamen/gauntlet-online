# Gauntlet competitive faction balance

The audit ran 49,108 recorded simulations across deck trials, balance passes, and the final holdout. The holdout used 6,072 games across every pairing of the 23 playable factions.

## Method

The simulator uses the shared duel engine and constructed deck validation. It tested a full native deck, a tempo build retaining lower-priced native support, and a combat build replacing native support with legal Reath cards or standard cards. Each build was played with two policies that trade immediate pressure against defense and material. The trials also compared all available selectable generals, including the five Mekan generals.

Bots ranked actions from the engine's legal list, considered payments and blockers, and submitted commands through the normal rules engine. The search is bounded and estimates performance under these policies and deck options. It leaves open stronger customized decks and tactics.

Each pair used the same deals with both seat assignments. The first tuning matrix used 10 games for each pair and kept the selected builds fixed as the rules changed. A subsequent 24-game-per-pair run reselected builds against a different trial panel. That run exposed a weak spot in policy selection. In the second panel, the rush policy scored 47.3% across its deck trials and the pressure policy scored 31.2%. The last direct comparison fixed the rush policy for every faction, used 16 games per pair, and compared the same builds and deals before and after passes 6 and 7. The initial holdout used the same builds with 24 fresh games per pair. Pass 7 changed only Rumin, the Continuants, and Intari, so the runner repeated their 63 pairings and carried forward the results for the other pairings. The holdout still showed a gap for Khevar and the Continuants. Pass 8 adjusted those two factions, repeated their 43 pairings, and checked those pairings again on a fresh set of deals. The baseline includes the combat-priority fix so that both sides of the comparison use a rules engine that can resolve those combats.

Score counts each win as one point and each engine-declared draw as half a point, divided by completed games. The final full matrix recorded 5,907 completed games, including 99 draws, and 165 unfinished games. Unfinished games reached a turn or command budget or exhausted both decks and then went several turns without an attack or support play. They remain visible in the counts.

## Balance passes

| Rules | Lowest score | Highest score | Mean distance from 50% | Factions in 40–60% | Factions in 45–55% |
| --- | ---: | ---: | ---: | ---: | ---: |
| Baseline | 19.6% | 95.0% | 15.5% | 8/23 | 4/23 |
| Pass 1 | 22.0% | 78.9% | 14.3% | 8/23 | 5/23 |
| Pass 2 | 33.4% | 72.7% | 10.1% | 13/23 | 2/23 |
| Pass 3 | 35.7% | 65.4% | 8.8% | 16/23 | 3/23 |
| Pass 4 | 40.6% | 65.0% | 7.8% | 18/23 | 3/23 |
| Pass 5 | 42.1% | 63.1% | 5.8% | 22/23 | 10/23 |
| Reselected-policy stress test | 23.5% | 68.7% | 9.8% | 13/23 | 6/23 |
| Pass 5 with shared policy | 27.5% | 68.4% | 8.5% | 15/23 | 7/23 |
| Pass 6 with shared policy | 37.8% | 63.3% | 5.7% | 20/23 | 10/23 |
| Pass 7 with shared policy | 40.7% | 61.3% | 5.5% | 22/23 | 10/23 |
| Initial holdout with shared policy | 35.0% | 64.7% | 5.8% | 20/23 | 10/23 |
| Pass 8 with shared policy | 40.4% | 59.5% | 4.8% | 23/23 | 14/23 |
| Final verification with shared policy | 39.9% | 60.6% | 5.1% | 21/23 | 10/23 |

The changes limited Epicura’s Minotaur to one summon per match, restricted Platus's tax to the first attack, and gave Meerus an earlier window. They narrowed the timing and costs of Mekan Guest payoff, Jali Revenant buffs, and Indela omen stacking. Resource cards now generate more reliably and deliver faction-specific payoffs for Charge, Insanity, and Continuity. Selected Servitors gained stronger incentives for their existing suit conditions. The rules also restore Pass Priority after an attacker reopens combat with a faction ability.

## Faction results

| Faction | Baseline | Shared policy before pass 6 | Shared policy after pass 8 | Final verification | Win–loss–draw | Unfinished | Selected deck |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Rumin | 36.6% | 68.4% | 59.5% | 60.6% | 311–201–8 | 8 | combat / rush |
| Bizi | 61.3% | 54.4% | 52.9% | 57.9% | 298–216–5 | 9 | combat / rush |
| Continuants | 19.6% | 66.5% | 53.9% | 57.1% | 286–214–9 | 19 | combat / rush / tessan |
| Indela | 78.9% | 59.5% | 59.3% | 55.7% | 281–222–11 | 14 | combat / rush / ramar |
| Russo | 24.2% | 57.8% | 55.9% | 55.5% | 284–227–10 | 7 | combat / rush |
| M’Tano | 49.0% | 27.5% | 53.8% | 55.2% | 281–227–8 | 12 | combat / rush |
| Xen’Dra | 43.8% | 51.6% | 51.2% | 55.0% | 278–226–11 | 13 | combat / rush |
| Gracus | 95.0% | 52.7% | 51.0% | 54.4% | 277–232–7 | 12 | combat / rush / platus |
| Thalassari | 29.3% | 49.6% | 47.7% | 52.2% | 263–240–13 | 12 | combat / rush |
| Jali | 81.4% | 55.4% | 53.4% | 51.5% | 254–239–7 | 28 | combat / rush / basho |
| Mercaw | 37.9% | 63.2% | 49.9% | 51.2% | 257–245–8 | 18 | combat / rush |
| Sheen | 63.9% | 46.9% | 45.1% | 50.9% | 242–233–12 | 41 | combat / rush |
| Mekan | 74.3% | 55.4% | 54.2% | 50.8% | 253–245–14 | 16 | combat / rush / hui |
| Zynarth | 64.6% | 55.9% | 53.7% | 50.1% | 254–253–9 | 12 | combat / rush / klar |
| Vardun | 28.0% | 57.5% | 56.7% | 48.8% | 248–260–6 | 14 | combat / rush |
| Frumo | 55.5% | 49.9% | 49.0% | 47.5% | 247–273–8 | 0 | native / rush |
| Ingles | 49.0% | 37.1% | 43.3% | 45.6% | 230–275–9 | 14 | combat / rush |
| Khevar | 43.7% | 40.6% | 48.2% | 44.4% | 220–277–8 | 23 | combat / rush |
| Qhantari | 37.4% | 45.2% | 45.2% | 42.1% | 215–297–4 | 12 | combat / rush |
| Voltari | 42.3% | 31.7% | 40.4% | 41.5% | 210–297–7 | 14 | combat / rush |
| Intari | 45.8% | 39.1% | 41.1% | 41.3% | 209–298–6 | 15 | combat / rush |
| Sahravi | 46.0% | 39.2% | 41.3% | 40.8% | 203–298–14 | 13 | combat / rush |
| Astral Vanguard | 34.4% | 45.0% | 43.2% | 39.9% | 207–313–4 | 4 | combat / rush / myra-cross |

## Fresh check of the last two changes

- Khevar scored 43.6% across 528 games, with 40 unfinished.
- Continuants scored 60.0% across 528 games, with 19 unfinished.

## Reproduce the final matrix

Save the selected build file where the runner can read it.

~~~sh
node scripts/audit-constructed-balance.js 12 --builds tmp/common-aggression-builds.json --seeds shared-policy-verification --workers 8 --output tmp/competitive-holdout-pass8.json
~~~

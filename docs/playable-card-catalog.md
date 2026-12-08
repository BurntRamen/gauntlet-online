# Playable card catalog

Generated from the authoritative registry in `server/gameContent.js` at content version `gauntlet-content-v38` and rules version `gauntlet-rules-v6`.

Every playable faction receives a standard 52-card deck: one card of each rank (2–10, Jack, Queen, King, Ace) in each of the four suits (spades, hearts, diamonds, clubs). Every faction card has one fixed rank-and-suit slot and replaces that exact standard card; players cannot reassign its suit, and the deck always remains 52 cards.

Every faction combines Servitors with its own signature card type. Servitors and standard playing cards attack or block; signature cards occupy a separate lane support slot and remain until their rules remove them. The catalog below names each faction's current signature type and prints every published card and effect.

Edit Commander, General, and City definitions in `server/gameContent.js`. The Legacies source text is in `server/legaciesContent.js`. Edit constructed cards in the faction card arrays in `server/gameContent.js`. Mechanical changes must also be reflected in `shared/duel-rules/`.

## Rumin

- Faction ID: `rumin`
- Signature card type: **Armament**
- Standard playing cards: **52**
- Constructed replacement cards: **52**

### Faction cards

| Role | Name | Ability | Rules text |
|---|---|---|---|
| Commander | Kaiser, the Jewel | — | Your fourth attack each turn gets +3 value. |
| General | Meerus | — | Whenever you play your second attack each turn, you may play your third attack with cost 3 or less without paying its cost. |
| City | Rumie, City of the Empire | — | Each turn, the first two attacks you play after your first that share a suit with your previous attack get +1 value. |

### Constructed replacement cards

| Slot | Type | Name | Card ID | Rules text |
|---:|---|---|---|---|
| 3♠ | armament | Pilum Volley | `rumin-gilded-scale-legionary` | Place this face up in a lane. After you pay for a Servitor attack from that lane, you may discard this to give the attack +2 value. |
| 2♥ | servitor | Rumin Scout | `rumin-forum-ledger-runner` | If this is your first attack this turn, you may treat one payment card as +1 value. |
| 4♦ | servitor | Rumin Sentry | `rumin-vault-shield-bearer` | When blocking, prevent 1 damage if you overpaid for this block. |
| 4♣ | armament | Legionary Shield | `rumin-coin-scale-spear` | Permanent Armament — After you pay for a Servitor to block from this lane, you may exhaust this to give that block +2 value. |
| 5♠ | servitor | Rumin Warrior | `rumin-senate-vault-guard` | The first time each turn you overpay for this by 2 or more, gain 1 life. |
| 6♥ | armament | Standard of the Ninth | `rumin-marble-market-tribune` | Permanent Armament — After you pay for a Servitor attack from this lane, exhaust Standard of the Ninth to give it +1 value, or +2 if it is your third or later attack this turn. |
| 6♦ | armament | Legionary Armaments | `rumin-rumie-vault-shield` | Permanent Armament — After you pay for a Servitor to attack or block from this lane, you may exhaust this to give it +2 value for that combat. |
| 5♣ | armament | Processional Pike | `rumin-imperial-scale-pike` | Permanent Armament — After you pay for a Servitor attack from this lane, you may exhaust this to give it +1 value, or +2 if it shares a suit with your previous attack. |
| 7♠ | armament | Officer's Clawblade | `rumin-aurelian-clawblade` | Permanent Armament — After you pay for a Servitor attack from this lane, you may exhaust this to give it +2 value. If you overpaid for that attack by 2 or more, gain 1 life. |
| 6♣ | servitor | Colosseum Duelist | `rumin-basilisk-standard` | Your fourth attack each turn gets +2 additional value if an armament is armed to it. |
| 5♦ | servitor | Rumin Military Advisor | `rumin-jewel-bank-contract` | After this attacks or blocks, the next Rumin attack this turn may treat its single payment card as +2 value. |
| 2♣ | servitor | Rumin Javelineer | `rumin-tax-road-scout` | If this is your first attack this turn, it costs 1 less to play. |
| 5♥ | servitor | Rumin Shieldmaster | `rumin-marble-phalanx` | When this blocks from a lane, it gets +2 value. |
| 7♥ | servitor | Rumin Business Analyst | `rumin-counting-house-aegis` | The first time each turn you overpay for a Rumin card by 2 or more, gain 1 life. |
| 8♦ | armament | Siege Investment Ram | `rumin-triumphal-ram` | Permanent Armament — After you pay for a Servitor attack from this lane, you may exhaust this to give it +2 value, or +3 if its printed value is 8 or more. |
| 8♠ | servitor | Rumin Legatus | `rumin-edict-of-the-vault` | When paid for your fourth attack this turn, this pays +3 additional value. |
| 9♠ | armament | Imperial Aquila | `rumin-kaisers-gold-claw` | Permanent Armament — After you pay for a Servitor to attack or block from this lane, you may exhaust this to give it +2 value. Give a third-or-later attack +3 instead. |
| 10♥ | servitor | Rumin Warlord | `rumin-rumie-market-colossus` | When this attacks from a lane, a ready Armament there gives +1 additional value when activated. |
| J♥ | servitor | Forum Tribune | `rumin-forum-tribune` | This card has no additional ability beyond the normal rules for its card type and printed value. A practiced voice carries the Forum's verdict across the field. |
| Q♦ | armament | Queen of Ledgers | `rumin-queen-of-ledgers` | When played, Discover an Armament from the top five. This card has no additional ability beyond the normal rules for its card type and printed value. Every debt and favor finds its place in the imperial record. |
| K♣ | servitor | Kaiser of Standards | `rumin-kaiser-of-standards` | This card has no additional ability beyond the normal rules for its card type and printed value. The legions measure their advance by the standards behind him. |
| A♠ | servitor | Golden Imperator | `rumin-golden-imperator` | This card has no additional ability beyond the normal rules for its card type and printed value. Where the Imperator marches, the empire imagines itself eternal. |
| 2♠ | servitor | Imperial Cadet | `rumin-spades-2` | Imperial Tempo — When this is your third or later attack of the turn, it gets +1 value. Imperial Cadet expresses the imperial doctrine of its faction. |
| 4♠ | servitor | Imperial Shield Bearer | `rumin-spades-4` | Imperial Tempo — When this is your third or later attack of the turn, it gets +1 value. Imperial Shield Bearer expresses the imperial doctrine of its faction. |
| 6♠ | servitor | Imperial Tribune | `rumin-spades-6` | Imperial Tempo — When this is your third or later attack of the turn, it gets +1 value. Imperial Tribune expresses the imperial doctrine of its faction. |
| 10♠ | servitor | Imperial Bank Prefect | `rumin-spades-10` | Imperial Tempo — When this is your third or later attack of the turn, it gets +1 value. Imperial Bank Prefect expresses the imperial doctrine of its faction. |
| J♠ | servitor | Imperial Forum Envoy | `rumin-spades-jack` | Imperial Tempo — When this is your third or later attack of the turn, it gets +1 value. Imperial Forum Envoy expresses the imperial doctrine of its faction. |
| Q♠ | servitor | Imperial Senate Matriarch | `rumin-spades-queen` | Imperial Tempo — When this is your third or later attack of the turn, it gets +1 value. Imperial Senate Matriarch expresses the imperial doctrine of its faction. |
| K♠ | servitor | Imperial Legion Kaiser | `rumin-spades-king` | Imperial Tempo — When this is your third or later attack of the turn, it gets +1 value. Imperial Legion Kaiser expresses the imperial doctrine of its faction. |
| 3♥ | servitor | Civic Ledger Runner | `rumin-hearts-3` | Civic Reserve — When this is your second or later block of the turn, it gets +1 value. Civic Ledger Runner expresses the civic doctrine of its faction. |
| 4♥ | servitor | Civic Shield Bearer | `rumin-hearts-4` | Civic Reserve — When this is your second or later block of the turn, it gets +1 value. Civic Shield Bearer expresses the civic doctrine of its faction. |
| 8♥ | servitor | Civic Standard Keeper | `rumin-hearts-8` | Civic Reserve — When this is your second or later block of the turn, it gets +1 value. Civic Standard Keeper expresses the civic doctrine of its faction. |
| 9♥ | servitor | Civic Phalanx Captain | `rumin-hearts-9` | Civic Reserve — When this is your second or later block of the turn, it gets +1 value. Civic Phalanx Captain expresses the civic doctrine of its faction. |
| Q♥ | servitor | Civic Senate Matriarch | `rumin-hearts-queen` | Civic Reserve — When this is your second or later block of the turn, it gets +1 value. Civic Senate Matriarch expresses the civic doctrine of its faction. |
| K♥ | servitor | Civic Legion Kaiser | `rumin-hearts-king` | Civic Reserve — When this is your second or later block of the turn, it gets +1 value. Civic Legion Kaiser expresses the civic doctrine of its faction. |
| A♥ | servitor | Civic Eternal Imperator | `rumin-hearts-ace` | Civic Reserve — When this is your second or later block of the turn, it gets +1 value. Civic Eternal Imperator expresses the civic doctrine of its faction. |
| 2♦ | servitor | Gilded Cadet | `rumin-diamonds-2` | Gilded Standard — When this attack matches the suit of your previous attack, it gets +1 value. Gilded Cadet expresses the gilded doctrine of its faction. |
| 3♦ | servitor | Gilded Ledger Runner | `rumin-diamonds-3` | Gilded Standard — When this attack matches the suit of your previous attack, it gets +1 value. Gilded Ledger Runner expresses the gilded doctrine of its faction. |
| 7♦ | servitor | Gilded Vault Guard | `rumin-diamonds-7` | Gilded Standard — When this attack matches the suit of your previous attack, it gets +1 value. Gilded Vault Guard expresses the gilded doctrine of its faction. |
| 9♦ | servitor | Gilded Phalanx Captain | `rumin-diamonds-9` | Gilded Standard — When this attack matches the suit of your previous attack, it gets +1 value. Gilded Phalanx Captain expresses the gilded doctrine of its faction. |
| 10♦ | servitor | Gilded Bank Prefect | `rumin-diamonds-10` | Gilded Standard — When this attack matches the suit of your previous attack, it gets +1 value. Gilded Bank Prefect expresses the gilded doctrine of its faction. |
| J♦ | servitor | Gilded Forum Envoy | `rumin-diamonds-jack` | Gilded Standard — When this attack matches the suit of your previous attack, it gets +1 value. Gilded Forum Envoy expresses the gilded doctrine of its faction. |
| K♦ | servitor | Gilded Legion Kaiser | `rumin-diamonds-king` | Gilded Standard — When this attack matches the suit of your previous attack, it gets +1 value. Gilded Legion Kaiser expresses the gilded doctrine of its faction. |
| A♦ | servitor | Gilded Eternal Imperator | `rumin-diamonds-ace` | Gilded Standard — When this attack matches the suit of your previous attack, it gets +1 value. Gilded Eternal Imperator expresses the gilded doctrine of its faction. |
| 3♣ | servitor | Road-Bound Ledger Runner | `rumin-clubs-3` | Road of Conquest — When this attacks after a lower-value card was played, it gets +1 value. Road-Bound Ledger Runner expresses the road-bound doctrine of its faction. |
| 7♣ | servitor | Road-Bound Vault Guard | `rumin-clubs-7` | Road of Conquest — When this attacks after a lower-value card was played, it gets +1 value. Road-Bound Vault Guard expresses the road-bound doctrine of its faction. |
| 8♣ | servitor | Road-Bound Standard Keeper | `rumin-clubs-8` | Road of Conquest — When this attacks after a lower-value card was played, it gets +1 value. Road-Bound Standard Keeper expresses the road-bound doctrine of its faction. |
| 9♣ | servitor | Road-Bound Phalanx Captain | `rumin-clubs-9` | Road of Conquest — When this attacks after a lower-value card was played, it gets +1 value. Road-Bound Phalanx Captain expresses the road-bound doctrine of its faction. |
| 10♣ | servitor | Road-Bound Bank Prefect | `rumin-clubs-10` | Road of Conquest — When this attacks after a lower-value card was played, it gets +1 value. Road-Bound Bank Prefect expresses the road-bound doctrine of its faction. |
| J♣ | servitor | Road-Bound Forum Envoy | `rumin-clubs-jack` | Road of Conquest — When this attacks after a lower-value card was played, it gets +1 value. Road-Bound Forum Envoy expresses the road-bound doctrine of its faction. |
| Q♣ | servitor | Road-Bound Senate Matriarch | `rumin-clubs-queen` | Road of Conquest — When this attacks after a lower-value card was played, it gets +1 value. Road-Bound Senate Matriarch expresses the road-bound doctrine of its faction. |
| A♣ | servitor | Road-Bound Eternal Imperator | `rumin-clubs-ace` | Road of Conquest — When this attacks after a lower-value card was played, it gets +1 value. Road-Bound Eternal Imperator expresses the road-bound doctrine of its faction. |

## Sheen

- Faction ID: `sheen`
- Signature card type: **Shelter**
- Standard playing cards: **52**
- Constructed replacement cards: **52**

### Faction cards

| Role | Name | Ability | Rules text |
|---|---|---|---|
| Commander | Emperor Nu | — | Your blocking cards get +1 value. If it's your third or later time blocking, they get +2 instead. |
| General | Tang | — | Each turn, when you block for the second time, gain 2 life. |
| City | Beli, Living City | — | After your second block each turn, your next attack with cost 10+ gains +2 value. |

### Constructed replacement cards

| Slot | Type | Name | Card ID | Rules text |
|---:|---|---|---|---|
| 3♥ | servitor | Verdant Guardian | `sheen-rootwatch-initiate` | When this is your second or later block this turn, it gets +1 value. |
| 4♦ | servitor | Harmonic Warden | `sheen-quiet-grove-sentinel` | After this blocks and you take no damage from that attack, gain 2 life. |
| 2♣ | servitor | Starroot Observer | `sheen-mossbound-staff` | When paid for a block, the first blocking Servitor gets +1 value. |
| 5♠ | servitor | Greenhouse Guardian | `sheen-living-bark-guard` | When this blocks from a lane containing one of your face-up Shelters, it gets +2 value. |
| 5♥ | shelter | Entwined Thicket | `sheen-beli-vinebinder` | Wilt 3. While Entwined Thicket occupies a Support Zone, after your second block each turn, your next Servitor attack that turn gets +2 value. |
| 4♣ | shelter | Harmony Lab | `sheen-harmony-ward` | Wilt 3. While Harmony Lab occupies a Support Zone, your second and later blocks each turn get +1 value. |
| 6♠ | servitor | Thorn Weaver | `sheen-thornroot-counterstroke` | If you have blocked this turn and taken no damage, this gets +2 value while attacking. |
| 6♦ | shelter | Verdant Canopy | `sheen-beli-canopy-shield` | Wilt 3. After you pay for a Servitor to block from this lane, exhaust Verdant Canopy to give that block +2 value. |
| 7♥ | shelter | Verdant Dome | `sheen-nus-verdant-edict` | Wilt 3. While Verdant Dome occupies a Support Zone, your third block each turn gets +1 additional value. |
| 5♦ | shelter | Eternal Archive | `sheen-roots-that-remember` | Wilt 3. While Eternal Archive occupies a Support Zone, whenever you gain life from blocking, your next block that turn gets +1 value. |
| 6♣ | shelter | Meditation Retreat | `sheen-tangs-patient-hand` | Wilt 3. After a Servitor blocks from this lane, exhaust Meditation Retreat to gain 2 life. |
| 2♠ | servitor | Root Guardian | `sheen-seedwall-acolyte` | When this blocks the first incoming attack each turn, it gets +1 value. |
| 4♥ | servitor | Sheen Mender | `sheen-raincall-mender` | After this blocks, gain 1 life if you took no damage from that attack. |
| 7♦ | servitor | Oakheart Sentinel | `sheen-ringroot-bastion` | When this blocks from a lane, it gets +2 value. |
| 3♣ | servitor | Goldenbloom Sower | `sheen-sapling-chorus` | When paid for your second or later block each turn, that blocker gets +1 value. |
| 8♠ | servitor | Concordant Elder | `sheen-nus-calm-command` | If you have blocked three or more times this turn, this attacks with +3 value. |
| 9♠ | shelter | Evergreen Arbor | `sheen-emperors-heartwood` | Wilt 3. While Evergreen Arbor occupies a Support Zone, each blocking card gets +1 value; on your third and later blocks, also gain 1 life. |
| 10♦ | shelter | Vital Grove | `sheen-beli-awakened` | Wilt 3. After you block without taking damage, Vital Grove may give your next Servitor attack this turn +3 value. |
| J♣ | servitor | Canopy Wayfinder | `sheen-canopy-wayfinder` | This card has no additional ability beyond the normal rules for its card type and printed value. She reads the paths written in shade, rain, and new growth. |
| Q♥ | shelter | Rootsong Matriarch | `sheen-rootsong-matriarch` | When played, Discover a Servitor from the top five. This card has no additional ability beyond the normal rules for its card type and printed value. Her oldest songs pass beneath the soil from grove to grove. |
| K♦ | servitor | Elder of the First Grove | `sheen-elder-first-grove` | This card has no additional ability beyond the normal rules for its card type and printed value. The first forest remembers every season through its elder. |
| A♠ | servitor | Heartwood Avatar | `sheen-heartwood-avatar` | This card has no additional ability beyond the normal rules for its card type and printed value. An entire living covenant walks within its wooden frame. |
| 3♠ | servitor | Thorned Root Listener | `sheen-spades-3` | Thorned Canopy — When this blocks from a lane, it gets +1 value. Thorned Root Listener expresses the thorned doctrine of its faction. |
| 4♠ | servitor | Thorned Moss Guard | `sheen-spades-4` | Thorned Canopy — When this blocks from a lane, it gets +1 value. Thorned Moss Guard expresses the thorned doctrine of its faction. |
| 7♠ | servitor | Thorned Canopy Scout | `sheen-spades-7` | Thorned Canopy — When this blocks from a lane, it gets +1 value. Thorned Canopy Scout expresses the thorned doctrine of its faction. |
| 10♠ | servitor | Thorned Harmony Speaker | `sheen-spades-10` | Thorned Canopy — When this blocks from a lane, it gets +1 value. Thorned Harmony Speaker expresses the thorned doctrine of its faction. |
| J♠ | servitor | Thorned Bloom Herald | `sheen-spades-jack` | Thorned Canopy — When this blocks from a lane, it gets +1 value. Thorned Bloom Herald expresses the thorned doctrine of its faction. |
| Q♠ | servitor | Thorned Rootsong Matriarch | `sheen-spades-queen` | Thorned Canopy — When this blocks from a lane, it gets +1 value. Thorned Rootsong Matriarch expresses the thorned doctrine of its faction. |
| K♠ | servitor | Thorned First-Grove Elder | `sheen-spades-king` | Thorned Canopy — When this blocks from a lane, it gets +1 value. Thorned First-Grove Elder expresses the thorned doctrine of its faction. |
| 2♥ | servitor | Living Seedling | `sheen-hearts-2` | Living Chorus — When this is your second or later block of the turn, it gets +1 value. Living Seedling expresses the living doctrine of its faction. |
| 6♥ | servitor | Living Vine Keeper | `sheen-hearts-6` | Living Chorus — When this is your second or later block of the turn, it gets +1 value. Living Vine Keeper expresses the living doctrine of its faction. |
| 8♥ | servitor | Living Grove Warden | `sheen-hearts-8` | Living Chorus — When this is your second or later block of the turn, it gets +1 value. Living Grove Warden expresses the living doctrine of its faction. |
| 9♥ | servitor | Living Bark Sentinel | `sheen-hearts-9` | Living Chorus — When this is your second or later block of the turn, it gets +1 value. Living Bark Sentinel expresses the living doctrine of its faction. |
| 10♥ | servitor | Living Harmony Speaker | `sheen-hearts-10` | Living Chorus — When this is your second or later block of the turn, it gets +1 value. Living Harmony Speaker expresses the living doctrine of its faction. |
| J♥ | servitor | Living Bloom Herald | `sheen-hearts-jack` | Living Chorus — When this is your second or later block of the turn, it gets +1 value. Living Bloom Herald expresses the living doctrine of its faction. |
| K♥ | servitor | Living First-Grove Elder | `sheen-hearts-king` | Living Chorus — When this is your second or later block of the turn, it gets +1 value. Living First-Grove Elder expresses the living doctrine of its faction. |
| A♥ | servitor | Living Heartwood Avatar | `sheen-hearts-ace` | Living Chorus — When this is your second or later block of the turn, it gets +1 value. Living Heartwood Avatar expresses the living doctrine of its faction. |
| 2♦ | servitor | Patient Seedling | `sheen-diamonds-2` | Patient Growth — When this blocks a higher-value attacker, it gets +1 value. Patient Seedling expresses the patient doctrine of its faction. |
| 3♦ | servitor | Patient Root Listener | `sheen-diamonds-3` | Patient Growth — When this blocks a higher-value attacker, it gets +1 value. Patient Root Listener expresses the patient doctrine of its faction. |
| 8♦ | servitor | Patient Grove Warden | `sheen-diamonds-8` | Patient Growth — When this blocks a higher-value attacker, it gets +1 value. Patient Grove Warden expresses the patient doctrine of its faction. |
| 9♦ | servitor | Patient Bark Sentinel | `sheen-diamonds-9` | Patient Growth — When this blocks a higher-value attacker, it gets +1 value. Patient Bark Sentinel expresses the patient doctrine of its faction. |
| J♦ | servitor | Patient Bloom Herald | `sheen-diamonds-jack` | Patient Growth — When this blocks a higher-value attacker, it gets +1 value. Patient Bloom Herald expresses the patient doctrine of its faction. |
| Q♦ | servitor | Patient Rootsong Matriarch | `sheen-diamonds-queen` | Patient Growth — When this blocks a higher-value attacker, it gets +1 value. Patient Rootsong Matriarch expresses the patient doctrine of its faction. |
| A♦ | servitor | Patient Heartwood Avatar | `sheen-diamonds-ace` | Patient Growth — When this blocks a higher-value attacker, it gets +1 value. Patient Heartwood Avatar expresses the patient doctrine of its faction. |
| 5♣ | servitor | Renewing Rain Mender | `sheen-clubs-5` | Renewal Surge — If you have taken damage this turn, this gets +1 value when it attacks. Renewing Rain Mender expresses the renewing doctrine of its faction. |
| 7♣ | servitor | Renewing Canopy Scout | `sheen-clubs-7` | Renewal Surge — If you have taken damage this turn, this gets +1 value when it attacks. Renewing Canopy Scout expresses the renewing doctrine of its faction. |
| 8♣ | servitor | Renewing Grove Warden | `sheen-clubs-8` | Renewal Surge — If you have taken damage this turn, this gets +1 value when it attacks. Renewing Grove Warden expresses the renewing doctrine of its faction. |
| 9♣ | servitor | Renewing Bark Sentinel | `sheen-clubs-9` | Renewal Surge — If you have taken damage this turn, this gets +1 value when it attacks. Renewing Bark Sentinel expresses the renewing doctrine of its faction. |
| 10♣ | servitor | Renewing Harmony Speaker | `sheen-clubs-10` | Renewal Surge — If you have taken damage this turn, this gets +1 value when it attacks. Renewing Harmony Speaker expresses the renewing doctrine of its faction. |
| Q♣ | servitor | Renewing Rootsong Matriarch | `sheen-clubs-queen` | Renewal Surge — If you have taken damage this turn, this gets +1 value when it attacks. Renewing Rootsong Matriarch expresses the renewing doctrine of its faction. |
| K♣ | servitor | Renewing First-Grove Elder | `sheen-clubs-king` | Renewal Surge — If you have taken damage this turn, this gets +1 value when it attacks. Renewing First-Grove Elder expresses the renewing doctrine of its faction. |
| A♣ | servitor | Renewing Heartwood Avatar | `sheen-clubs-ace` | Renewal Surge — If you have taken damage this turn, this gets +1 value when it attacks. Renewing Heartwood Avatar expresses the renewing doctrine of its faction. |

## Frumo

- Faction ID: `frumo`
- Signature card type: **Ambush**
- Standard playing cards: **52**
- Constructed replacement cards: **52**

### Faction cards

| Role | Name | Ability | Rules text |
|---|---|---|---|
| Commander | Lord Commander Polea | — | Once per turn, choose 1: put a card from your hand into an empty lane you control; switch the lanes of up to 2 cards you control; look at 1 face-down card; or one card you control gets +1 value until end of turn. |
| General | Lafayette | — | Once per turn, you may swap a lane card with a card from your hand. |
| City | Ristus, Sunken City | — | Your first card played each turn with a consecutive value of the last card played gets +2. |

### Constructed replacement cards

| Slot | Type | Name | Card ID | Rules text |
|---:|---|---|---|---|
| 3♦ | ambush | Deep Dive | `frumo-deckhand-diver` | When Deep Dive enters a support slot, you may reveal it to privately inspect the top card of your deck, then discard Deep Dive. |
| 4♣ | servitor | Deckhand Recruit | `frumo-tideglass-cutlass` | Reveal by attacking from a lane. If you have swapped a lane card this turn, this gets +2 value. |
| 2♠ | servitor | Vault Raider | `frumo-sunken-coin` | When paid for an attack, block, or ability, this pays +1 value if you control an empty lane. |
| 5♥ | servitor | Wavebreaker Maurauder | `frumo-coral-hull-guard` | When this blocks from a lane, it gets +1 value and counts as a lane swap for your Frumo cards this turn. |
| 5♦ | ambush | Hauntling Lure | `frumo-riptide-smuggler` | After your first face-down-card inspection each turn, reveal Hauntling Lure to give your next attack +1 value, then discard Hauntling Lure. |
| 4♠ | ambush | Hit & Run | `frumo-lafayettes-chart` | After you exchange a hand card with a lane card, reveal Hit & Run so your next payment card pays +1 additional value, then discard Hit & Run. |
| 6♥ | servitor | Frumo Sharpshooter | `frumo-pressure-lock-pistol` | When this attacks after a consecutive-value card was played, it gets +2 value. |
| 6♣ | servitor | Riptide Veteran | `frumo-ristus-blackwake` | When this attacks from a lane while you control an empty lane, it gets +1 value. |
| 7♦ | servitor | Renegade Outlaw | `frumo-captains-bad-wager` | When this attacks from a lane after you played an even-value card, it gets +3 value this turn. |
| 6♠ | ambush | Command the Revolution | `frumo-poleas-sunken-order` | Reveal Command the Revolution to use one Polea mode an additional time this turn, targeting only your own cards, then discard this Ambush. |
| 5♣ | ambush | Loot the Hold | `frumo-leviathan-salvage` | When your first played card of the turn receives a Ristus consecutive-value bonus, reveal Loot the Hold to gain 1 life, then discard this Ambush. |
| 2♥ | servitor | Silent Corsair | `frumo-kelpcloak-trickster` | When this enters a lane, it counts as a lane swap for your Frumo cards this turn. |
| 5♠ | servitor | Ocean Enforcer | `frumo-ballast-hook` | When this attacks from a lane while you control an empty lane, it gets +1 value. |
| 4♥ | ambush | Pirate's Gambit | `frumo-tide-debt-ledger` | After you swap a lane card, reveal Pirate's Gambit so your next payment card pays +1 additional value, then discard Pirate's Gambit. |
| 7♣ | ambush | Coordinated Strike | `frumo-abyssal-switchboard` | When Coordinated Strike enters a support slot, reveal it to give your next attack or block +1 value, then discard it. |
| 8♦ | servitor | Tide Shaper | `frumo-poleas-moonlit-map` | If this receives the Ristus consecutive-value bonus, it gets +1 additional value. |
| 9♦ | ambush | Rally the Crew | `frumo-the-last-gamble` | When played, Discover an Ambush from the top five. When you inspect a face-down card, reveal Rally the Crew and choose attack or block; your next card of that kind gets +4 value, then discard this Ambush. |
| 10♣ | servitor | Frumo Tidecrasher | `frumo-ristus-rises` | When this enters a lane, it gets +1 value this turn and counts as a lane swap for your Frumo cards. |
| J♣ | servitor | Tideglass Corsair | `frumo-tideglass-corsair` | Turning Wake — When this attacks from a lane after you maneuvered a card this turn, it gets +2 value. |
| Q♦ | servitor | Pearl Republic Admiral | `frumo-pearl-republic-admiral` | Hold the Republic — When this is your first block of the turn, it gets +2 value and prevents 1 combat damage. |
| K♥ | servitor | Storm-Crowned Navigator | `frumo-storm-crowned-navigator` | Chart the Storm — When this attack differs in suit from your previous attack, it gets +2 value and counts as a maneuver this turn. |
| A♠ | servitor | Leviathan's Chosen | `frumo-leviathans-chosen` | Call of the Deep — When this attacks immediately after a card whose value differs by exactly 1, it gets +3 value. |
| 3♠ | servitor | Riptide Reef Scout | `frumo-spades-3` | Changing Current — When this attack differs in suit from your previous attack, it gets +1 value. Riptide Reef Scout expresses the riptide doctrine of its faction. |
| 7♠ | servitor | Riptide Hull Guard | `frumo-spades-7` | Changing Current — When this attack differs in suit from your previous attack, it gets +1 value and counts as a maneuver this turn. Riptide Hull Guard expresses the riptide doctrine of its faction. |
| 8♠ | servitor | Riptide Current Reader | `frumo-spades-8` | Changing Current — When this attack differs in suit from your previous attack, it gets +1 value and counts as a maneuver this turn. Riptide Current Reader expresses the riptide doctrine of its faction. |
| 9♠ | servitor | Riptide Shoal Captain | `frumo-spades-9` | Changing Current — When this attack differs in suit from your previous attack, it gets +1 value and counts as a maneuver this turn. Riptide Shoal Captain expresses the riptide doctrine of its faction. |
| 10♠ | servitor | Riptide Council Corsair | `frumo-spades-10` | Changing Current — When this attack differs in suit from your previous attack, it gets +1 value and counts as a maneuver this turn. Riptide Council Corsair expresses the riptide doctrine of its faction. |
| J♠ | servitor | Riptide Fleet Envoy | `frumo-spades-jack` | Changing Current — When this attack differs in suit from your previous attack, it gets +2 value and counts as a maneuver this turn. Riptide Fleet Envoy expresses the riptide doctrine of its faction. |
| Q♠ | servitor | Riptide Pearl Admiral | `frumo-spades-queen` | Changing Current — When this attack differs in suit from your previous attack, it gets +2 value and counts as a maneuver this turn. Riptide Pearl Admiral expresses the riptide doctrine of its faction. |
| K♠ | servitor | Riptide Storm Navigator | `frumo-spades-king` | Changing Current — When this attack differs in suit from your previous attack, it gets +2 value and counts as a maneuver this turn. Riptide Storm Navigator expresses the riptide doctrine of its faction. |
| 3♥ | servitor | Republic Reef Scout | `frumo-hearts-3` | Crew's Compact — When this is your first block of the turn, it gets +1 value. Republic Reef Scout expresses the republic doctrine of its faction. |
| 7♥ | servitor | Republic Hull Guard | `frumo-hearts-7` | Crew's Compact — When this is your first block of the turn, it gets +1 value and prevents 1 combat damage. Republic Hull Guard expresses the republic doctrine of its faction. |
| 8♥ | servitor | Republic Current Reader | `frumo-hearts-8` | Crew's Compact — When this is your first block of the turn, it gets +1 value and prevents 1 combat damage. Republic Current Reader expresses the republic doctrine of its faction. |
| 9♥ | servitor | Republic Shoal Captain | `frumo-hearts-9` | Crew's Compact — When this is your first block of the turn, it gets +1 value and prevents 1 combat damage. Republic Shoal Captain expresses the republic doctrine of its faction. |
| 10♥ | servitor | Republic Council Corsair | `frumo-hearts-10` | Crew's Compact — When this is your first block of the turn, it gets +1 value and prevents 1 combat damage. Republic Council Corsair expresses the republic doctrine of its faction. |
| J♥ | servitor | Republic Fleet Envoy | `frumo-hearts-jack` | Crew's Compact — When this is your first block of the turn, it gets +2 value and prevents 1 combat damage. Republic Fleet Envoy expresses the republic doctrine of its faction. |
| Q♥ | servitor | Republic Pearl Admiral | `frumo-hearts-queen` | Crew's Compact — When this is your first block of the turn, it gets +2 value and prevents 1 combat damage. Republic Pearl Admiral expresses the republic doctrine of its faction. |
| A♥ | servitor | Republic Leviathan's Chosen | `frumo-hearts-ace` | Crew's Compact — When this is your first block of the turn, it gets +2 value and prevents 1 combat damage. Republic Leviathan's Chosen expresses the republic doctrine of its faction. |
| 2♦ | servitor | Tideglass Deckhand | `frumo-diamonds-2` | Hidden Cargo — When this attacks from your hand, it gets +1 value. Tideglass Deckhand expresses the tideglass doctrine of its faction. |
| 4♦ | servitor | Tideglass Kelp Diver | `frumo-diamonds-4` | Hidden Cargo — When this attacks from your hand, it gets +1 value. Tideglass Kelp Diver expresses the tideglass doctrine of its faction. |
| 6♦ | servitor | Tideglass Chart Keeper | `frumo-diamonds-6` | Hidden Cargo — When this attacks from your hand, it gets +1 value and counts as a maneuver this turn. Tideglass Chart Keeper expresses the tideglass doctrine of its faction. |
| 10♦ | servitor | Tideglass Council Corsair | `frumo-diamonds-10` | Hidden Cargo — When this attacks from your hand, it gets +1 value and counts as a maneuver this turn. Tideglass Council Corsair expresses the tideglass doctrine of its faction. |
| J♦ | servitor | Tideglass Fleet Envoy | `frumo-diamonds-jack` | Hidden Cargo — When this attacks from your hand, it gets +2 value and counts as a maneuver this turn. Tideglass Fleet Envoy expresses the tideglass doctrine of its faction. |
| K♦ | servitor | Tideglass Storm Navigator | `frumo-diamonds-king` | Hidden Cargo — When this attacks from your hand, it gets +2 value and counts as a maneuver this turn. Tideglass Storm Navigator expresses the tideglass doctrine of its faction. |
| A♦ | servitor | Tideglass Leviathan's Chosen | `frumo-diamonds-ace` | Hidden Cargo — When this attacks from your hand, it gets +2 value and counts as a maneuver this turn. Tideglass Leviathan's Chosen expresses the tideglass doctrine of its faction. |
| 2♣ | servitor | Blackwake Deckhand | `frumo-clubs-2` | Blackwake Ambush — When this attacks from a lane, it gets +1 value. Blackwake Deckhand expresses the blackwake doctrine of its faction. |
| 3♣ | servitor | Blackwake Reef Scout | `frumo-clubs-3` | Blackwake Ambush — When this attacks from a lane, it gets +1 value. Blackwake Reef Scout expresses the blackwake doctrine of its faction. |
| 8♣ | servitor | Blackwake Current Reader | `frumo-clubs-8` | Blackwake Ambush — When this attacks from a lane, it gets +1 value, or +2 while you control an empty lane. Blackwake Current Reader expresses the blackwake doctrine of its faction. |
| 9♣ | servitor | Blackwake Shoal Captain | `frumo-clubs-9` | Blackwake Ambush — When this attacks from a lane, it gets +1 value, or +2 while you control an empty lane. Blackwake Shoal Captain expresses the blackwake doctrine of its faction. |
| Q♣ | servitor | Blackwake Pearl Admiral | `frumo-clubs-queen` | Blackwake Ambush — When this attacks from a lane, it gets +1 value, or +2 while you control an empty lane. Blackwake Pearl Admiral expresses the blackwake doctrine of its faction. |
| K♣ | servitor | Blackwake Storm Navigator | `frumo-clubs-king` | Blackwake Ambush — When this attacks from a lane, it gets +1 value, or +2 while you control an empty lane. Blackwake Storm Navigator expresses the blackwake doctrine of its faction. |
| A♣ | servitor | Blackwake Leviathan's Chosen | `frumo-clubs-ace` | Blackwake Ambush — When this attacks from a lane, it gets +1 value, or +2 while you control an empty lane. Blackwake Leviathan's Chosen expresses the blackwake doctrine of its faction. |

## Bizi

- Faction ID: `bizi`
- Signature card type: **Contraption**
- Standard playing cards: **52**
- Constructed replacement cards: **52**

### Faction cards

| Role | Name | Ability | Rules text |
|---|---|---|---|
| Commander | Focus, Conductor of Progress | — | Whenever you overpay for a card by 2 or more, put an acceleration counter on this. Once per turn, you may remove an acceleration counter: target card gets +1 value until end of turn. |
| General | Hera | — | Once per turn: If you've played a card of a suit this turn, you may use a card of the same suit to pay 2 more than its value. |
| City | Constanti, Technology Hub | — | Each turn, your first two attacks after the first that have a different suit from your previous attack get +1 value. |

### Constructed replacement cards

| Slot | Type | Name | Card ID | Rules text |
|---:|---|---|---|---|
| 3♣ | servitor | Bizi Technician | `bizi-copperline-technician` | When you overpay for this by 2 or more, gain 1 acceleration counter. |
| 2♠ | contraption | Ammo Depot | `bizi-voltage-ration` | When paid for a Bizi card, this pays +1 additional value once each turn. |
| 4♥ | servitor | Aerial Drone | `bizi-dune-circuit-runner` | If your previous attack had a different suit, this attacks with +1 value. |
| 5♦ | servitor | Bizi Guardian | `bizi-gearplate-shield` | When blocking, you may remove 1 acceleration counter to give this +2 value. |
| 5♣ | contraption | Signal Relay | `bizi-heras-calibration` | When paid for a Bizi card, this pays +2 additional value. |
| 5♠ | contraption | Electrostatic Field | `bizi-solar-array-adept` | While Electrostatic Field occupies a support slot, each acceleration counter you gain gives your next Bizi Servitor attack +1 value that turn. |
| 6♥ | contraption | Signal Line | `bizi-constanti-conduit` | Your first two different-suit attacks after the first get an additional +1 value. |
| 6♦ | servitor | Air Traffic Controller | `bizi-sandstorm-processor` | If you have 2 or more acceleration counters, this may attack with +2 value. |
| 7♣ | contraption | Chrono-Forge Core | `bizi-focus-overclock` | Remove 1 acceleration counter: give target card +3 value this turn instead of +1. |
| 6♠ | contraption | Gold Mine | `bizi-regnum-voltage-bank` | The first time each turn you overpay by 2 or more, gain 1 life and 1 acceleration counter. |
| 5♥ | contraption | Battle Alarm | `bizi-desert-logic-engine` | When you attack with a different suit from your previous attack, that attack gets +2 value. |
| 2♦ | servitor | Bizi Sparksmith | `bizi-brass-spark` | When paid for your first Bizi card each turn, this pays +1 additional value. |
| 3♠ | servitor | Velocity Vanguard | `bizi-railspike-marshal` | If your previous attack had a different suit, this attacks with +1 value. |
| 4♦ | servitor | Utility Specialist | `bizi-heat-sink-matrix` | When blocking, you may remove 1 acceleration counter to give this +2 value. |
| 7♥ | servitor | Clockwork Merchant | `bizi-clockwork-caravan` | The first time each turn you overpay for this by 2 or more, draw 1 extra card at end of turn. |
| 8♣ | servitor | Shrapnel Blaster | `bizi-voltaric-ultimatum` | Remove 2 acceleration counters: this attacks with +5 value. |
| 9♦ | contraption | Interference Matrix | `bizi-focus-prime-signal` | When Interference Matrix enters a support slot, gain 2 acceleration counters; your next card that turn may get up to +4 value, one per acceleration counter you have. |
| 10♠ | servitor | Bizi Architect | `bizi-constanti-sunforge` | When this attacks, remove up to 3 acceleration counters. It gets +2 value for each counter removed. |
| J♥ | servitor | Clockwork Envoy | `bizi-clockwork-envoy` | Protocol Exchange — When this attack differs in suit from your previous attack, it gets +2 value and you gain 1 acceleration. |
| Q♣ | servitor | Foundry Savant | `bizi-foundry-savant` | Prototype Becomes Process — When this attacks after a lower-value card was played, it gets +2 value and your next Bizi attack this turn gets +1 value. |
| K♦ | servitor | Prime Artificer | `bizi-prime-artificer` | Masterwork Frame — When this blocks from a lane, it gets +2 value and prevents 1 combat damage. |
| A♠ | contraption | The Living Engine | `bizi-living-engine` | When played, Discover a Servitor from the top five. Self-Perfecting Engine — When this is your third or later attack of the turn, it gets +3 value and you gain 2 acceleration. |
| 4♠ | servitor | Adaptive Copper Technician | `bizi-spades-4` | Adaptive Circuit — When this attack differs in suit from your previous attack, it gets +1 value. Adaptive Copper Technician expresses the adaptive doctrine of its faction. |
| 7♠ | servitor | Adaptive Array Keeper | `bizi-spades-7` | Adaptive Circuit — When this attack differs in suit from your previous attack, it gets +1 value and you gain 1 acceleration. Adaptive Array Keeper expresses the adaptive doctrine of its faction. |
| 8♠ | servitor | Adaptive Logic Engineer | `bizi-spades-8` | Adaptive Circuit — When this attack differs in suit from your previous attack, it gets +1 value and you gain 1 acceleration. Adaptive Logic Engineer expresses the adaptive doctrine of its faction. |
| 9♠ | servitor | Adaptive Foundry Warden | `bizi-spades-9` | Adaptive Circuit — When this attack differs in suit from your previous attack, it gets +1 value and you gain 1 acceleration. Adaptive Foundry Warden expresses the adaptive doctrine of its faction. |
| J♠ | servitor | Adaptive Titan Envoy | `bizi-spades-jack` | Adaptive Circuit — When this attack differs in suit from your previous attack, it gets +2 value and you gain 1 acceleration. Adaptive Titan Envoy expresses the adaptive doctrine of its faction. |
| Q♠ | servitor | Adaptive Foundry Savant | `bizi-spades-queen` | Adaptive Circuit — When this attack differs in suit from your previous attack, it gets +2 value and you gain 1 acceleration. Adaptive Foundry Savant expresses the adaptive doctrine of its faction. |
| K♠ | servitor | Adaptive Prime Artificer | `bizi-spades-king` | Adaptive Circuit — When this attack differs in suit from your previous attack, it gets +2 value and you gain 1 acceleration. Adaptive Prime Artificer expresses the adaptive doctrine of its faction. |
| 2♥ | servitor | Iterative Spark Tender | `bizi-hearts-2` | Iterative Design — When this attacks after a lower-value card was played, it gets +1 value. Iterative Spark Tender expresses the iterative doctrine of its faction. |
| 3♥ | servitor | Iterative Circuit Runner | `bizi-hearts-3` | Iterative Design — When this attacks after a lower-value card was played, it gets +1 value. Iterative Circuit Runner expresses the iterative doctrine of its faction. |
| 8♥ | servitor | Iterative Logic Engineer | `bizi-hearts-8` | Iterative Design — When this attacks after a lower-value card was played, it gets +1 value and your next Bizi attack this turn gets +1 value. Iterative Logic Engineer expresses the iterative doctrine of its faction. |
| 9♥ | servitor | Iterative Foundry Warden | `bizi-hearts-9` | Iterative Design — When this attacks after a lower-value card was played, it gets +1 value and your next Bizi attack this turn gets +1 value. Iterative Foundry Warden expresses the iterative doctrine of its faction. |
| 10♥ | servitor | Iterative Conduit Marshal | `bizi-hearts-10` | Iterative Design — When this attacks after a lower-value card was played, it gets +1 value and your next Bizi attack this turn gets +1 value. Iterative Conduit Marshal expresses the iterative doctrine of its faction. |
| Q♥ | servitor | Iterative Foundry Savant | `bizi-hearts-queen` | Iterative Design — When this attacks after a lower-value card was played, it gets +2 value and your next Bizi attack this turn gets +1 value. Iterative Foundry Savant expresses the iterative doctrine of its faction. |
| K♥ | servitor | Iterative Prime Artificer | `bizi-hearts-king` | Iterative Design — When this attacks after a lower-value card was played, it gets +2 value and your next Bizi attack this turn gets +1 value. Iterative Prime Artificer expresses the iterative doctrine of its faction. |
| A♥ | servitor | Iterative Living Engine | `bizi-hearts-ace` | Iterative Design — When this attacks after a lower-value card was played, it gets +2 value and your next Bizi attack this turn gets +1 value. Iterative Living Engine expresses the iterative doctrine of its faction. |
| 3♦ | servitor | Load-Bearing Circuit Runner | `bizi-diamonds-3` | Load-Bearing Frame — When this blocks from a lane, it gets +1 value. Load-Bearing Circuit Runner expresses the load-bearing doctrine of its faction. |
| 7♦ | servitor | Load-Bearing Array Keeper | `bizi-diamonds-7` | Load-Bearing Frame — When this blocks from a lane, it gets +1 value and prevents 1 combat damage. Load-Bearing Array Keeper expresses the load-bearing doctrine of its faction. |
| 8♦ | servitor | Load-Bearing Logic Engineer | `bizi-diamonds-8` | Load-Bearing Frame — When this blocks from a lane, it gets +1 value and prevents 1 combat damage. Load-Bearing Logic Engineer expresses the load-bearing doctrine of its faction. |
| 10♦ | servitor | Load-Bearing Conduit Marshal | `bizi-diamonds-10` | Load-Bearing Frame — When this blocks from a lane, it gets +1 value and prevents 1 combat damage. Load-Bearing Conduit Marshal expresses the load-bearing doctrine of its faction. |
| J♦ | servitor | Load-Bearing Titan Envoy | `bizi-diamonds-jack` | Load-Bearing Frame — When this blocks from a lane, it gets +2 value and prevents 1 combat damage. Load-Bearing Titan Envoy expresses the load-bearing doctrine of its faction. |
| Q♦ | servitor | Load-Bearing Foundry Savant | `bizi-diamonds-queen` | Load-Bearing Frame — When this blocks from a lane, it gets +2 value and prevents 1 combat damage. Load-Bearing Foundry Savant expresses the load-bearing doctrine of its faction. |
| A♦ | servitor | Load-Bearing Living Engine | `bizi-diamonds-ace` | Load-Bearing Frame — When this blocks from a lane, it gets +2 value and prevents 1 combat damage. Load-Bearing Living Engine expresses the load-bearing doctrine of its faction. |
| 2♣ | servitor | Accelerated Spark Tender | `bizi-clubs-2` | Accelerated Assembly — When this is your third or later attack of the turn, it gets +1 value. Accelerated Spark Tender expresses the accelerated doctrine of its faction. |
| 4♣ | servitor | Accelerated Copper Technician | `bizi-clubs-4` | Accelerated Assembly — When this is your third or later attack of the turn, it gets +1 value. Accelerated Copper Technician expresses the accelerated doctrine of its faction. |
| 6♣ | servitor | Accelerated Calibration Adept | `bizi-clubs-6` | Accelerated Assembly — When this is your third or later attack of the turn, it gets +1 value and you gain 1 acceleration. Accelerated Calibration Adept expresses the accelerated doctrine of its faction. |
| 9♣ | servitor | Accelerated Foundry Warden | `bizi-clubs-9` | Accelerated Assembly — When this is your third or later attack of the turn, it gets +1 value and you gain 1 acceleration. Accelerated Foundry Warden expresses the accelerated doctrine of its faction. |
| 10♣ | servitor | Accelerated Conduit Marshal | `bizi-clubs-10` | Accelerated Assembly — When this is your third or later attack of the turn, it gets +1 value and you gain 1 acceleration. Accelerated Conduit Marshal expresses the accelerated doctrine of its faction. |
| J♣ | servitor | Accelerated Titan Envoy | `bizi-clubs-jack` | Accelerated Assembly — When this is your third or later attack of the turn, it gets +2 value and you gain 1 acceleration. Accelerated Titan Envoy expresses the accelerated doctrine of its faction. |
| K♣ | servitor | Accelerated Prime Artificer | `bizi-clubs-king` | Accelerated Assembly — When this is your third or later attack of the turn, it gets +2 value and you gain 1 acceleration. Accelerated Prime Artificer expresses the accelerated doctrine of its faction. |
| A♣ | servitor | Accelerated Living Engine | `bizi-clubs-ace` | Accelerated Assembly — When this is your third or later attack of the turn, it gets +2 value and you gain 1 acceleration. Accelerated Living Engine expresses the accelerated doctrine of its faction. |

## Mekan

- Faction ID: `mekan`
- Signature card type: **Pageant**
- Standard playing cards: **52**
- Constructed replacement cards: **52**

### Faction cards

| Role | Name | Ability | Rules text |
|---|---|---|---|
| Commander | Allegro, Celebrator of Life | Encore / Celebrate | Encore — Once per turn, mark one card paid this turn as a Guest during your priority. Celebrate — Your first attack or block each turn matching a Guest's suit or printed value gets +1. |
| General (`acama`) | Acama, Founder of the Celebration | Festival Foundations | Once per turn during your priority, if you control a face-down lane card, inspect the top card of your deck. Keep it on top or put it on the bottom. |
| General (`hui`) | Hui, Master of Ceremonies | Invite Everyone | Your first attack or block each turn sharing a suit with a card already in your discard pile gets +1 value. |
| General (`monti`) | Monti, Keeper of the Eternal Festival | Grand Celebration | Once per turn during your priority, after paying at least two cards this turn, give a card in your hand or face-down lanes +1 value until end of turn. |
| General (`ahu`) | Ahu, Leader of the Procession | Procession of the Dead | Once per turn during your priority, after winning a blocked combat this turn, inspect your top two deck cards. Choose one to keep on top and put the other on the bottom. |
| General (`temo`) | Temo, Caller of the Departed | One More Dance | The first time one of your cards is defeated each turn, your next attack or block that turn gets +1 value. |
| City | San Mikal, Burial Ground | The Guests Return | Once per turn, remember a defeated card as a Guest during your priority. You may invite a Guest: your next attack or block this turn with its printed value removes that Guest from the game and gets +1. Cancel or change an invitation before playing. |

### Constructed replacement cards

| Slot | Type | Name | Card ID | Rules text |
|---:|---|---|---|---|
| 2♠ | servitor | Midnight Welcomer | `mekan-spades-2` | First Invitation — When this attacks from a lane, this gets +1 value. Midnight Welcomer carries the midnight tradition into the convergence. |
| 3♠ | servitor | Midnight Lantern Bearer | `mekan-spades-3` | Open Rehearsal — When this attacks from your hand, this gets +1 value. Midnight Lantern Bearer carries the midnight tradition into the convergence. |
| 4♠ | servitor | Midnight Mask Dancer | `mekan-spades-4` | Mirrored Step — When this attack matches the suit of your previous attack, this gets +1 value. Midnight Mask Dancer carries the midnight tradition into the convergence. |
| 5♠ | servitor | Midnight Memory Keeper | `mekan-spades-5` | Guest Entrance — When this attacks or blocks while it shares a suit or value with one of your Guests, this gets +1 value. Midnight Memory Keeper carries the midnight tradition into the convergence. |
| 6♠ | servitor | Midnight Procession Guide | `mekan-spades-6` | Protective Chorus — On your first block each turn, this gets +1 value. Midnight Procession Guide carries the midnight tradition into the convergence. |
| 7♠ | servitor | Midnight Ancestor Host | `mekan-spades-7` | Second Procession — When this is your second or later block of the turn, this gets +1 value. Midnight Ancestor Host carries the midnight tradition into the convergence. |
| 8♠ | servitor | Midnight Candlewright | `mekan-spades-8` | Curtain Rise — On your first attack each turn, this gets +1 value. Midnight Candlewright carries the midnight tradition into the convergence. |
| 9♠ | servitor | Midnight Feast Steward | `mekan-spades-9` | Changing Measure — When this attack differs in suit from your previous attack, this gets +1 value. Midnight Feast Steward carries the midnight tradition into the convergence. |
| 10♠ | pageant | Midnight Sunset Herald | `mekan-spades-10` | When played, Discover a Pageant from the top five. Building Ovation — Permanent Pageant. When this attacks after a lower-value card was played, the triggering friendly card gets +1 value. Midnight Sunset Herald carries the midnight tradition into the convergence. |
| J♠ | servitor | Midnight Bridge Walker | `mekan-spades-jack` | Grand Parade — When this is your third or later attack of the turn, this gets +2 value. Midnight Bridge Walker carries the midnight tradition into the convergence. |
| Q♠ | pageant | Midnight Revel Matriarch | `mekan-spades-queen` | Civic Pageant — Permanent Pageant. When this attacks or blocks while you occupy at least two lanes, the triggering friendly card gets +2 value. Midnight Revel Matriarch carries the midnight tradition into the convergence. |
| K♠ | servitor | Midnight Eternal Celebrant | `mekan-spades-king` | Confluence Dance — When this attacks or blocks while your lanes include both its suit and a different suit, this gets +2 value. Midnight Eternal Celebrant carries the midnight tradition into the convergence. |
| A♠ | pageant | Midnight Dawn Returned | `mekan-spades-ace` | Final Encore — Permanent Pageant. When this attacks or blocks while a card in your hand shares its suit, the triggering friendly card gets +2 value. Midnight Dawn Returned carries the midnight tradition into the convergence. |
| 2♥ | servitor | Festival Welcomer | `mekan-hearts-2` | First Invitation — When this attacks or blocks while it shares a suit or value with one of your Guests, this gets +1 value. Festival Welcomer carries the festival tradition into the convergence. |
| 3♥ | servitor | Festival Lantern Bearer | `mekan-hearts-3` | Open Rehearsal — On your first block each turn, this gets +1 value. Festival Lantern Bearer carries the festival tradition into the convergence. |
| 4♥ | servitor | Festival Mask Dancer | `mekan-hearts-4` | Mirrored Step — When this is your second or later block of the turn, this gets +1 value. Festival Mask Dancer carries the festival tradition into the convergence. |
| 5♥ | servitor | Festival Memory Keeper | `mekan-hearts-5` | Guest Entrance — On your first attack each turn, this gets +1 value. Festival Memory Keeper carries the festival tradition into the convergence. |
| 6♥ | servitor | Festival Procession Guide | `mekan-hearts-6` | Protective Chorus — When this attack differs in suit from your previous attack, this gets +1 value. Festival Procession Guide carries the festival tradition into the convergence. |
| 7♥ | servitor | Festival Ancestor Host | `mekan-hearts-7` | Second Procession — When this attacks after a lower-value card was played, this gets +1 value. Festival Ancestor Host carries the festival tradition into the convergence. |
| 8♥ | servitor | Festival Candlewright | `mekan-hearts-8` | Curtain Rise — When this is your third or later attack of the turn, this gets +1 value. Festival Candlewright carries the festival tradition into the convergence. |
| 9♥ | servitor | Festival Feast Steward | `mekan-hearts-9` | Changing Measure — When this attacks or blocks while you occupy at least two lanes, this gets +1 value. Festival Feast Steward carries the festival tradition into the convergence. |
| 10♥ | pageant | Festival Sunset Herald | `mekan-hearts-10` | Building Ovation — Permanent Pageant. When this attacks or blocks while your lanes include both its suit and a different suit, the triggering friendly card gets +1 value. Festival Sunset Herald carries the festival tradition into the convergence. |
| J♥ | servitor | Festival Bridge Walker | `mekan-hearts-jack` | Grand Parade — When this attacks or blocks while a card in your hand shares its suit, this gets +2 value. Festival Bridge Walker carries the festival tradition into the convergence. |
| Q♥ | pageant | Festival Revel Matriarch | `mekan-hearts-queen` | Civic Pageant — Permanent Pageant. When this attacks from a lane, the triggering friendly card gets +2 value. Festival Revel Matriarch carries the festival tradition into the convergence. |
| K♥ | servitor | Festival Eternal Celebrant | `mekan-hearts-king` | Confluence Dance — When this attacks from your hand, this gets +2 value. Festival Eternal Celebrant carries the festival tradition into the convergence. |
| A♥ | pageant | Festival Dawn Returned | `mekan-hearts-ace` | Final Encore — Permanent Pageant. When this attack matches the suit of your previous attack, the triggering friendly card gets +2 value. Festival Dawn Returned carries the festival tradition into the convergence. |
| 2♦ | servitor | Marigold Welcomer | `mekan-diamonds-2` | First Invitation — On your first attack each turn, this gets +1 value. Marigold Welcomer carries the marigold tradition into the convergence. |
| 3♦ | servitor | Marigold Lantern Bearer | `mekan-diamonds-3` | Open Rehearsal — When this attack differs in suit from your previous attack, this gets +1 value. Marigold Lantern Bearer carries the marigold tradition into the convergence. |
| 4♦ | servitor | Marigold Mask Dancer | `mekan-diamonds-4` | Mirrored Step — When this attacks after a lower-value card was played, this gets +1 value. Marigold Mask Dancer carries the marigold tradition into the convergence. |
| 5♦ | servitor | Marigold Memory Keeper | `mekan-diamonds-5` | Guest Entrance — When this is your third or later attack of the turn, this gets +1 value. Marigold Memory Keeper carries the marigold tradition into the convergence. |
| 6♦ | servitor | Marigold Procession Guide | `mekan-diamonds-6` | Protective Chorus — When this attacks or blocks while you occupy at least two lanes, this gets +1 value. Marigold Procession Guide carries the marigold tradition into the convergence. |
| 7♦ | servitor | Marigold Ancestor Host | `mekan-diamonds-7` | Second Procession — When this attacks or blocks while your lanes include both its suit and a different suit, this gets +1 value. Marigold Ancestor Host carries the marigold tradition into the convergence. |
| 8♦ | servitor | Marigold Candlewright | `mekan-diamonds-8` | Curtain Rise — When this attacks or blocks while a card in your hand shares its suit, this gets +1 value. Marigold Candlewright carries the marigold tradition into the convergence. |
| 9♦ | servitor | Marigold Feast Steward | `mekan-diamonds-9` | Changing Measure — When this attacks from a lane, this gets +1 value. Marigold Feast Steward carries the marigold tradition into the convergence. |
| 10♦ | pageant | Marigold Sunset Herald | `mekan-diamonds-10` | Building Ovation — Permanent Pageant. When this attacks from your hand, the triggering friendly card gets +1 value. Marigold Sunset Herald carries the marigold tradition into the convergence. |
| J♦ | servitor | Marigold Bridge Walker | `mekan-diamonds-jack` | Grand Parade — When this attack matches the suit of your previous attack, this gets +2 value. Marigold Bridge Walker carries the marigold tradition into the convergence. |
| Q♦ | pageant | Marigold Revel Matriarch | `mekan-diamonds-queen` | Civic Pageant — Permanent Pageant. When this attacks or blocks while it shares a suit or value with one of your Guests, the triggering friendly card gets +2 value. Marigold Revel Matriarch carries the marigold tradition into the convergence. |
| K♦ | servitor | Marigold Eternal Celebrant | `mekan-diamonds-king` | Confluence Dance — On your first block each turn, this gets +2 value. Marigold Eternal Celebrant carries the marigold tradition into the convergence. |
| A♦ | pageant | Marigold Dawn Returned | `mekan-diamonds-ace` | Final Encore — Permanent Pageant. When this is your second or later block of the turn, the triggering friendly card gets +2 value. Marigold Dawn Returned carries the marigold tradition into the convergence. |
| 2♣ | servitor | Drumfire Welcomer | `mekan-clubs-2` | First Invitation — When this is your third or later attack of the turn, this gets +1 value. Drumfire Welcomer carries the drumfire tradition into the convergence. |
| 3♣ | servitor | Drumfire Lantern Bearer | `mekan-clubs-3` | Open Rehearsal — When this attacks or blocks while you occupy at least two lanes, this gets +1 value. Drumfire Lantern Bearer carries the drumfire tradition into the convergence. |
| 4♣ | servitor | Drumfire Mask Dancer | `mekan-clubs-4` | Mirrored Step — When this attacks or blocks while your lanes include both its suit and a different suit, this gets +1 value. Drumfire Mask Dancer carries the drumfire tradition into the convergence. |
| 5♣ | servitor | Drumfire Memory Keeper | `mekan-clubs-5` | Guest Entrance — When this attacks or blocks while a card in your hand shares its suit, this gets +1 value. Drumfire Memory Keeper carries the drumfire tradition into the convergence. |
| 6♣ | servitor | Drumfire Procession Guide | `mekan-clubs-6` | Protective Chorus — When this attacks from a lane, this gets +1 value. Drumfire Procession Guide carries the drumfire tradition into the convergence. |
| 7♣ | servitor | Drumfire Ancestor Host | `mekan-clubs-7` | Second Procession — When this attacks from your hand, this gets +1 value. Drumfire Ancestor Host carries the drumfire tradition into the convergence. |
| 8♣ | servitor | Drumfire Candlewright | `mekan-clubs-8` | Curtain Rise — When this attack matches the suit of your previous attack, this gets +1 value. Drumfire Candlewright carries the drumfire tradition into the convergence. |
| 9♣ | servitor | Drumfire Feast Steward | `mekan-clubs-9` | Changing Measure — When this attacks or blocks while it shares a suit or value with one of your Guests, this gets +1 value. Drumfire Feast Steward carries the drumfire tradition into the convergence. |
| 10♣ | pageant | Drumfire Sunset Herald | `mekan-clubs-10` | Building Ovation — Permanent Pageant. On your first block each turn, the triggering friendly card gets +1 value. Drumfire Sunset Herald carries the drumfire tradition into the convergence. |
| J♣ | servitor | Drumfire Bridge Walker | `mekan-clubs-jack` | Grand Parade — When this is your second or later block of the turn, this gets +2 value. Drumfire Bridge Walker carries the drumfire tradition into the convergence. |
| Q♣ | pageant | Drumfire Revel Matriarch | `mekan-clubs-queen` | Civic Pageant — Permanent Pageant. On your first attack each turn, the triggering friendly card gets +2 value. Drumfire Revel Matriarch carries the drumfire tradition into the convergence. |
| K♣ | servitor | Drumfire Eternal Celebrant | `mekan-clubs-king` | Confluence Dance — When this attack differs in suit from your previous attack, this gets +2 value. Drumfire Eternal Celebrant carries the drumfire tradition into the convergence. |
| A♣ | pageant | Drumfire Dawn Returned | `mekan-clubs-ace` | Final Encore — Permanent Pageant. When this attacks after a lower-value card was played, the triggering friendly card gets +2 value. Drumfire Dawn Returned carries the drumfire tradition into the convergence. |

## Jali

- Faction ID: `jali`
- Signature card type: **Reliquary**
- Standard playing cards: **52**
- Constructed replacement cards: **52**

### Faction cards

| Role | Name | Ability | Rules text |
|---|---|---|---|
| Commander | Watane | The Bested Return | Whenever a card you control is bested, create a Revenant. During your priority, destroy a Revenant to give a card you control +2 Value until end of turn. |
| General (`basho`) | Basho | Call the Formation | Once per turn during your priority, reveal the face-down card in each of your three lanes. If all three were face-down, create a Revenant. |
| City | Katana, Floating City | Revenant Ascension | After you create a Revenant this turn, you may give each card you play with printed Value 8 or less +2 Value until end of turn. Each card can receive this bonus once. |

### Constructed replacement cards

| Slot | Type | Name | Card ID | Rules text |
|---:|---|---|---|---|
| 2♠ | servitor | Shadow Initiate | `jali-spades-2` | Vanguard Formation — When this attacks from a lane, this gets +1 value. Shadow Initiate carries the shadow tradition into the convergence. |
| 3♠ | servitor | Shadow Standard Guard | `jali-spades-3` | Shield Kin — On your first block each turn, this gets +1 value. Shadow Standard Guard carries the shadow tradition into the convergence. |
| 4♠ | servitor | Shadow Quiet Archer | `jali-spades-4` | Bested Warrior — If you have taken damage this turn, when this attacks, this gets +1 value. Shadow Quiet Archer carries the shadow tradition into the convergence. |
| 5♠ | servitor | Shadow Line Keeper | `jali-spades-5` | Revenant Return — When this attacks or blocks while you have a Revenant or created one this turn, this gets +1 value. Shadow Line Keeper carries the shadow tradition into the convergence. |
| 6♠ | servitor | Shadow Name Caller | `jali-spades-6` | Ancestral Guard — When this blocks from a lane, this gets +1 value. Shadow Name Caller carries the shadow tradition into the convergence. |
| 7♠ | servitor | Shadow Revenant Guide | `jali-spades-7` | Rising Counterstroke — When this attacks after a lower-value card was played, this gets +1 value. Shadow Revenant Guide carries the shadow tradition into the convergence. |
| 8♠ | servitor | Shadow Wind Reader | `jali-spades-8` | Echoed Blow — When this attack matches the suit of your previous attack, this gets +1 value. Shadow Wind Reader carries the shadow tradition into the convergence. |
| 9♠ | servitor | Shadow Gate Sentinel | `jali-spades-9` | Second Rank — When this is your second or later block of the turn, this gets +1 value. Shadow Gate Sentinel carries the shadow tradition into the convergence. |
| 10♠ | reliquary | Shadow Fallen Captain | `jali-spades-10` | When played, Discover a Servitor from the top five. Defiant Ancestor — Permanent Reliquary. When this blocks a higher-value attacker, the triggering friendly card gets +1 value. Shadow Fallen Captain carries the shadow tradition into the convergence. |
| J♠ | servitor | Shadow Veil Strider | `jali-spades-jack` | Flanking Memory — When this blocks an attacker of a different suit, this gets +2 value. Shadow Veil Strider carries the shadow tradition into the convergence. |
| Q♠ | reliquary | Shadow Memory Queen | `jali-spades-queen` | Lineage Muster — Permanent Reliquary. When this attacks or blocks while your discard contains a card sharing its suit or value, the triggering friendly card gets +2 value. Shadow Memory Queen carries the shadow tradition into the convergence. |
| K♠ | servitor | Shadow Oath Shogun | `jali-spades-king` | Held Name — When this attacks or blocks while a card in your hand shares its suit, this gets +2 value. Shadow Oath Shogun carries the shadow tradition into the convergence. |
| A♠ | reliquary | Shadow Ancestor Ascendant | `jali-spades-ace` | Ancestor Ascendant — Permanent Reliquary. When this attacks or blocks while you occupy at least two lanes, the triggering friendly card gets +2 value. Shadow Ancestor Ascendant carries the shadow tradition into the convergence. |
| 2♥ | servitor | Oath Initiate | `jali-hearts-2` | Vanguard Formation — When this attacks or blocks while you have a Revenant or created one this turn, this gets +1 value. Oath Initiate carries the oath tradition into the convergence. |
| 3♥ | servitor | Oath Standard Guard | `jali-hearts-3` | Shield Kin — When this blocks from a lane, this gets +1 value. Oath Standard Guard carries the oath tradition into the convergence. |
| 4♥ | servitor | Oath Quiet Archer | `jali-hearts-4` | Bested Warrior — When this attacks after a lower-value card was played, this gets +1 value. Oath Quiet Archer carries the oath tradition into the convergence. |
| 5♥ | servitor | Oath Line Keeper | `jali-hearts-5` | Revenant Return — When this attack matches the suit of your previous attack, this gets +1 value. Oath Line Keeper carries the oath tradition into the convergence. |
| 6♥ | servitor | Oath Name Caller | `jali-hearts-6` | Ancestral Guard — When this is your second or later block of the turn, this gets +1 value. Oath Name Caller carries the oath tradition into the convergence. |
| 7♥ | servitor | Oath Revenant Guide | `jali-hearts-7` | Rising Counterstroke — When this blocks a higher-value attacker, this gets +1 value. Oath Revenant Guide carries the oath tradition into the convergence. |
| 8♥ | servitor | Oath Wind Reader | `jali-hearts-8` | Echoed Blow — When this blocks an attacker of a different suit, this gets +1 value. Oath Wind Reader carries the oath tradition into the convergence. |
| 9♥ | servitor | Oath Gate Sentinel | `jali-hearts-9` | Second Rank — When this attacks or blocks while your discard contains a card sharing its suit or value, this gets +1 value. Oath Gate Sentinel carries the oath tradition into the convergence. |
| 10♥ | reliquary | Oath Fallen Captain | `jali-hearts-10` | Defiant Ancestor — Permanent Reliquary. When this attacks or blocks while a card in your hand shares its suit, the triggering friendly card gets +1 value. Oath Fallen Captain carries the oath tradition into the convergence. |
| J♥ | servitor | Oath Veil Strider | `jali-hearts-jack` | Flanking Memory — When this attacks or blocks while you occupy at least two lanes, this gets +2 value. Oath Veil Strider carries the oath tradition into the convergence. |
| Q♥ | reliquary | Oath Memory Queen | `jali-hearts-queen` | Lineage Muster — Permanent Reliquary. When this attacks from a lane, the triggering friendly card gets +2 value. Oath Memory Queen carries the oath tradition into the convergence. |
| K♥ | servitor | Oath Oath Shogun | `jali-hearts-king` | Held Name — On your first block each turn, this gets +2 value. Oath Oath Shogun carries the oath tradition into the convergence. |
| A♥ | reliquary | Oath Ancestor Ascendant | `jali-hearts-ace` | Ancestor Ascendant — Permanent Reliquary. If you have taken damage this turn, when this attacks, the triggering friendly card gets +2 value. Oath Ancestor Ascendant carries the oath tradition into the convergence. |
| 2♦ | servitor | Moonsteel Initiate | `jali-diamonds-2` | Vanguard Formation — When this attack matches the suit of your previous attack, this gets +1 value. Moonsteel Initiate carries the moonsteel tradition into the convergence. |
| 3♦ | servitor | Moonsteel Standard Guard | `jali-diamonds-3` | Shield Kin — When this is your second or later block of the turn, this gets +1 value. Moonsteel Standard Guard carries the moonsteel tradition into the convergence. |
| 4♦ | servitor | Moonsteel Quiet Archer | `jali-diamonds-4` | Bested Warrior — When this blocks a higher-value attacker, this gets +1 value. Moonsteel Quiet Archer carries the moonsteel tradition into the convergence. |
| 5♦ | servitor | Moonsteel Line Keeper | `jali-diamonds-5` | Revenant Return — When this blocks an attacker of a different suit, this gets +1 value. Moonsteel Line Keeper carries the moonsteel tradition into the convergence. |
| 6♦ | servitor | Moonsteel Name Caller | `jali-diamonds-6` | Ancestral Guard — When this attacks or blocks while your discard contains a card sharing its suit or value, this gets +1 value. Moonsteel Name Caller carries the moonsteel tradition into the convergence. |
| 7♦ | servitor | Moonsteel Revenant Guide | `jali-diamonds-7` | Rising Counterstroke — When this attacks or blocks while a card in your hand shares its suit, this gets +1 value. Moonsteel Revenant Guide carries the moonsteel tradition into the convergence. |
| 8♦ | servitor | Moonsteel Wind Reader | `jali-diamonds-8` | Echoed Blow — When this attacks or blocks while you occupy at least two lanes, this gets +1 value. Moonsteel Wind Reader carries the moonsteel tradition into the convergence. |
| 9♦ | servitor | Moonsteel Gate Sentinel | `jali-diamonds-9` | Second Rank — When this attacks from a lane, this gets +1 value. Moonsteel Gate Sentinel carries the moonsteel tradition into the convergence. |
| 10♦ | reliquary | Moonsteel Fallen Captain | `jali-diamonds-10` | Defiant Ancestor — Permanent Reliquary. On your first block each turn, the triggering friendly card gets +1 value. Moonsteel Fallen Captain carries the moonsteel tradition into the convergence. |
| J♦ | servitor | Moonsteel Veil Strider | `jali-diamonds-jack` | Flanking Memory — If you have taken damage this turn, when this attacks, this gets +2 value. Moonsteel Veil Strider carries the moonsteel tradition into the convergence. |
| Q♦ | reliquary | Moonsteel Memory Queen | `jali-diamonds-queen` | Lineage Muster — Permanent Reliquary. When this attacks or blocks while you have a Revenant or created one this turn, the triggering friendly card gets +2 value. Moonsteel Memory Queen carries the moonsteel tradition into the convergence. |
| K♦ | servitor | Moonsteel Oath Shogun | `jali-diamonds-king` | Held Name — When this blocks from a lane, this gets +2 value. Moonsteel Oath Shogun carries the moonsteel tradition into the convergence. |
| A♦ | reliquary | Moonsteel Ancestor Ascendant | `jali-diamonds-ace` | Ancestor Ascendant — Permanent Reliquary. When this attacks after a lower-value card was played, the triggering friendly card gets +2 value. Moonsteel Ancestor Ascendant carries the moonsteel tradition into the convergence. |
| 2♣ | servitor | Formation Initiate | `jali-clubs-2` | Vanguard Formation — When this blocks an attacker of a different suit, this gets +1 value. Formation Initiate carries the formation tradition into the convergence. |
| 3♣ | servitor | Formation Standard Guard | `jali-clubs-3` | Shield Kin — When this attacks or blocks while your discard contains a card sharing its suit or value, this gets +1 value. Formation Standard Guard carries the formation tradition into the convergence. |
| 4♣ | servitor | Formation Quiet Archer | `jali-clubs-4` | Bested Warrior — When this attacks or blocks while a card in your hand shares its suit, this gets +1 value. Formation Quiet Archer carries the formation tradition into the convergence. |
| 5♣ | servitor | Formation Line Keeper | `jali-clubs-5` | Revenant Return — When this attacks or blocks while you occupy at least two lanes, this gets +1 value. Formation Line Keeper carries the formation tradition into the convergence. |
| 6♣ | servitor | Formation Name Caller | `jali-clubs-6` | Ancestral Guard — When this attacks from a lane, this gets +1 value. Formation Name Caller carries the formation tradition into the convergence. |
| 7♣ | servitor | Formation Revenant Guide | `jali-clubs-7` | Rising Counterstroke — On your first block each turn, this gets +1 value. Formation Revenant Guide carries the formation tradition into the convergence. |
| 8♣ | servitor | Formation Wind Reader | `jali-clubs-8` | Echoed Blow — If you have taken damage this turn, when this attacks, this gets +1 value. Formation Wind Reader carries the formation tradition into the convergence. |
| 9♣ | servitor | Formation Gate Sentinel | `jali-clubs-9` | Second Rank — When this attacks or blocks while you have a Revenant or created one this turn, this gets +1 value. Formation Gate Sentinel carries the formation tradition into the convergence. |
| 10♣ | reliquary | Formation Fallen Captain | `jali-clubs-10` | Defiant Ancestor — Permanent Reliquary. When this blocks from a lane, the triggering friendly card gets +1 value. Formation Fallen Captain carries the formation tradition into the convergence. |
| J♣ | servitor | Formation Veil Strider | `jali-clubs-jack` | Flanking Memory — When this attacks after a lower-value card was played, this gets +2 value. Formation Veil Strider carries the formation tradition into the convergence. |
| Q♣ | reliquary | Formation Memory Queen | `jali-clubs-queen` | Lineage Muster — Permanent Reliquary. When this attack matches the suit of your previous attack, the triggering friendly card gets +2 value. Formation Memory Queen carries the formation tradition into the convergence. |
| K♣ | servitor | Formation Oath Shogun | `jali-clubs-king` | Held Name — When this is your second or later block of the turn, this gets +2 value. Formation Oath Shogun carries the formation tradition into the convergence. |
| A♣ | reliquary | Formation Ancestor Ascendant | `jali-clubs-ace` | Ancestor Ascendant — Permanent Reliquary. When this blocks a higher-value attacker, the triggering friendly card gets +2 value. Formation Ancestor Ascendant carries the formation tradition into the convergence. |

## Gracus

- Faction ID: `gracus`
- Signature card type: **Monument**
- Standard playing cards: **52**
- Constructed replacement cards: **52**

### Faction cards

| Role | Name | Ability | Rules text |
|---|---|---|---|
| Commander | Epicura, Voice of the Arena | Call the Minotaur | Once per turn during your priority, create a 4-value Minotaur attacking an opponent or blocking an unblocked attack targeting you. The Minotaur can be blocked normally. |
| General (`platus`) | Platus | Demand Tribute | Your opponents must overpay by at least 1 while attacking you. The additional payment is included in the attack's required cost. |
| City | Athun, Coastline of Giants | Towering Follow-up | Whenever you play a card with a printed value at least 8 higher than the last card you played this turn, that card gets +2 value until end of turn. |

### Constructed replacement cards

| Slot | Type | Name | Card ID | Rules text |
|---:|---|---|---|---|
| 2♠ | servitor | Obsidian Debater | `gracus-spades-2` | Opening Challenge — When this attacks after a lower-value card was played, this gets +1 value. Obsidian Debater carries the obsidian tradition into the convergence. |
| 3♠ | servitor | Obsidian Shield Bearer | `gracus-spades-3` | First Roar — On your first attack each turn, this gets +1 value. Obsidian Shield Bearer carries the obsidian tradition into the convergence. |
| 4♠ | servitor | Obsidian Stone Runner | `gracus-spades-4` | Arena Charge — When this attacks from a lane, this gets +1 value. Obsidian Stone Runner carries the obsidian tradition into the convergence. |
| 5♠ | servitor | Obsidian Arena Witness | `gracus-spades-5` | Underdog's Answer — When this blocks a higher-value attacker, this gets +1 value. Obsidian Arena Witness carries the obsidian tradition into the convergence. |
| 6♠ | servitor | Obsidian Civic Hoplite | `gracus-spades-6` | Second Bell — When this is your second or later block of the turn, this gets +1 value. Obsidian Civic Hoplite carries the obsidian tradition into the convergence. |
| 7♠ | servitor | Obsidian Question Keeper | `gracus-spades-7` | Pit Guard — When this blocks from a lane, this gets +1 value. Obsidian Question Keeper carries the obsidian tradition into the convergence. |
| 8♠ | servitor | Obsidian Coastal Strategist | `gracus-spades-8` | Changing Opponent — When this attack differs in suit from your previous attack, this gets +1 value. Obsidian Coastal Strategist carries the obsidian tradition into the convergence. |
| 9♠ | servitor | Obsidian Laurel Champion | `gracus-spades-9` | Towering Follow-Up — When this attacks after a card at least 8 value lower, this gets +1 value. Obsidian Laurel Champion carries the obsidian tradition into the convergence. |
| 10♠ | monument | Obsidian Monument Warden | `gracus-spades-10` | When played, Discover a Monument from the top five. Matched Contest — Permanent Monument. When this attack matches the suit of your previous attack, the triggering friendly card gets +1 value. Obsidian Monument Warden carries the obsidian tradition into the convergence. |
| J♠ | servitor | Obsidian Forum Tribune | `gracus-spades-jack` | Opening Guard — On your first block each turn, this gets +2 value. Obsidian Forum Tribune carries the obsidian tradition into the convergence. |
| Q♠ | monument | Obsidian Marble Queen | `gracus-spades-queen` | Late Escalation — Permanent Monument. When this is your third or later attack of the turn, the triggering friendly card gets +2 value. Obsidian Marble Queen carries the obsidian tradition into the convergence. |
| K♠ | servitor | Obsidian Philosopher King | `gracus-spades-king` | Crowd's Champion — When this attacks or blocks while you occupy at least two lanes, this gets +2 value. Obsidian Philosopher King carries the obsidian tradition into the convergence. |
| A♠ | monument | Obsidian Living Colossus | `gracus-spades-ace` | Colossal Finish — Permanent Monument. When this attacks or blocks while your lanes include both its suit and a different suit, the triggering friendly card gets +2 value. Obsidian Living Colossus carries the obsidian tradition into the convergence. |
| 2♥ | servitor | Civic Debater | `gracus-hearts-2` | Opening Challenge — When this blocks a higher-value attacker, this gets +1 value. Civic Debater carries the civic tradition into the convergence. |
| 3♥ | servitor | Civic Shield Bearer | `gracus-hearts-3` | First Roar — When this is your second or later block of the turn, this gets +1 value. Civic Shield Bearer carries the civic tradition into the convergence. |
| 4♥ | servitor | Civic Stone Runner | `gracus-hearts-4` | Arena Charge — When this blocks from a lane, this gets +1 value. Civic Stone Runner carries the civic tradition into the convergence. |
| 5♥ | servitor | Civic Arena Witness | `gracus-hearts-5` | Underdog's Answer — When this attack differs in suit from your previous attack, this gets +1 value. Civic Arena Witness carries the civic tradition into the convergence. |
| 6♥ | servitor | Civic Civic Hoplite | `gracus-hearts-6` | Second Bell — When this attacks after a card at least 8 value lower, this gets +1 value. Civic Civic Hoplite carries the civic tradition into the convergence. |
| 7♥ | servitor | Civic Question Keeper | `gracus-hearts-7` | Pit Guard — When this attack matches the suit of your previous attack, this gets +1 value. Civic Question Keeper carries the civic tradition into the convergence. |
| 8♥ | servitor | Civic Coastal Strategist | `gracus-hearts-8` | Changing Opponent — On your first block each turn, this gets +1 value. Civic Coastal Strategist carries the civic tradition into the convergence. |
| 9♥ | servitor | Civic Laurel Champion | `gracus-hearts-9` | Towering Follow-Up — When this is your third or later attack of the turn, this gets +1 value. Civic Laurel Champion carries the civic tradition into the convergence. |
| 10♥ | monument | Civic Monument Warden | `gracus-hearts-10` | Matched Contest — Permanent Monument. When this attacks or blocks while you occupy at least two lanes, the triggering friendly card gets +1 value. Civic Monument Warden carries the civic tradition into the convergence. |
| J♥ | servitor | Civic Forum Tribune | `gracus-hearts-jack` | Opening Guard — When this attacks or blocks while your lanes include both its suit and a different suit, this gets +2 value. Civic Forum Tribune carries the civic tradition into the convergence. |
| Q♥ | monument | Civic Marble Queen | `gracus-hearts-queen` | Late Escalation — Permanent Monument. When this attacks after a lower-value card was played, the triggering friendly card gets +2 value. Civic Marble Queen carries the civic tradition into the convergence. |
| K♥ | servitor | Civic Philosopher King | `gracus-hearts-king` | Crowd's Champion — On your first attack each turn, this gets +2 value. Civic Philosopher King carries the civic tradition into the convergence. |
| A♥ | monument | Civic Living Colossus | `gracus-hearts-ace` | Colossal Finish — Permanent Monument. When this attacks from a lane, the triggering friendly card gets +2 value. Civic Living Colossus carries the civic tradition into the convergence. |
| 2♦ | servitor | Sunstone Debater | `gracus-diamonds-2` | Opening Challenge — When this attack differs in suit from your previous attack, this gets +1 value. Sunstone Debater carries the sunstone tradition into the convergence. |
| 3♦ | servitor | Sunstone Shield Bearer | `gracus-diamonds-3` | First Roar — When this attacks after a card at least 8 value lower, this gets +1 value. Sunstone Shield Bearer carries the sunstone tradition into the convergence. |
| 4♦ | servitor | Sunstone Stone Runner | `gracus-diamonds-4` | Arena Charge — When this attack matches the suit of your previous attack, this gets +1 value. Sunstone Stone Runner carries the sunstone tradition into the convergence. |
| 5♦ | servitor | Sunstone Arena Witness | `gracus-diamonds-5` | Underdog's Answer — On your first block each turn, this gets +1 value. Sunstone Arena Witness carries the sunstone tradition into the convergence. |
| 6♦ | servitor | Sunstone Civic Hoplite | `gracus-diamonds-6` | Second Bell — When this is your third or later attack of the turn, this gets +1 value. Sunstone Civic Hoplite carries the sunstone tradition into the convergence. |
| 7♦ | servitor | Sunstone Question Keeper | `gracus-diamonds-7` | Pit Guard — When this attacks or blocks while you occupy at least two lanes, this gets +1 value. Sunstone Question Keeper carries the sunstone tradition into the convergence. |
| 8♦ | servitor | Sunstone Coastal Strategist | `gracus-diamonds-8` | Changing Opponent — When this attacks or blocks while your lanes include both its suit and a different suit, this gets +1 value. Sunstone Coastal Strategist carries the sunstone tradition into the convergence. |
| 9♦ | servitor | Sunstone Laurel Champion | `gracus-diamonds-9` | Towering Follow-Up — When this attacks after a lower-value card was played, this gets +1 value. Sunstone Laurel Champion carries the sunstone tradition into the convergence. |
| 10♦ | monument | Sunstone Monument Warden | `gracus-diamonds-10` | Matched Contest — Permanent Monument. On your first attack each turn, the triggering friendly card gets +1 value. Sunstone Monument Warden carries the sunstone tradition into the convergence. |
| J♦ | servitor | Sunstone Forum Tribune | `gracus-diamonds-jack` | Opening Guard — When this attacks from a lane, this gets +2 value. Sunstone Forum Tribune carries the sunstone tradition into the convergence. |
| Q♦ | monument | Sunstone Marble Queen | `gracus-diamonds-queen` | Late Escalation — Permanent Monument. When this blocks a higher-value attacker, the triggering friendly card gets +2 value. Sunstone Marble Queen carries the sunstone tradition into the convergence. |
| K♦ | servitor | Sunstone Philosopher King | `gracus-diamonds-king` | Crowd's Champion — When this is your second or later block of the turn, this gets +2 value. Sunstone Philosopher King carries the sunstone tradition into the convergence. |
| A♦ | monument | Sunstone Living Colossus | `gracus-diamonds-ace` | Colossal Finish — Permanent Monument. When this blocks from a lane, the triggering friendly card gets +2 value. Sunstone Living Colossus carries the sunstone tradition into the convergence. |
| 2♣ | servitor | Arena Debater | `gracus-clubs-2` | Opening Challenge — On your first block each turn, this gets +1 value. Arena Debater carries the arena tradition into the convergence. |
| 3♣ | servitor | Arena Shield Bearer | `gracus-clubs-3` | First Roar — When this is your third or later attack of the turn, this gets +1 value. Arena Shield Bearer carries the arena tradition into the convergence. |
| 4♣ | servitor | Arena Stone Runner | `gracus-clubs-4` | Arena Charge — When this attacks or blocks while you occupy at least two lanes, this gets +1 value. Arena Stone Runner carries the arena tradition into the convergence. |
| 5♣ | servitor | Arena Arena Witness | `gracus-clubs-5` | Underdog's Answer — When this attacks or blocks while your lanes include both its suit and a different suit, this gets +1 value. Arena Arena Witness carries the arena tradition into the convergence. |
| 6♣ | servitor | Arena Civic Hoplite | `gracus-clubs-6` | Second Bell — When this attacks after a lower-value card was played, this gets +1 value. Arena Civic Hoplite carries the arena tradition into the convergence. |
| 7♣ | servitor | Arena Question Keeper | `gracus-clubs-7` | Pit Guard — On your first attack each turn, this gets +1 value. Arena Question Keeper carries the arena tradition into the convergence. |
| 8♣ | servitor | Arena Coastal Strategist | `gracus-clubs-8` | Changing Opponent — When this attacks from a lane, this gets +1 value. Arena Coastal Strategist carries the arena tradition into the convergence. |
| 9♣ | servitor | Arena Laurel Champion | `gracus-clubs-9` | Towering Follow-Up — When this blocks a higher-value attacker, this gets +1 value. Arena Laurel Champion carries the arena tradition into the convergence. |
| 10♣ | monument | Arena Monument Warden | `gracus-clubs-10` | Matched Contest — Permanent Monument. When this is your second or later block of the turn, the triggering friendly card gets +1 value. Arena Monument Warden carries the arena tradition into the convergence. |
| J♣ | servitor | Arena Forum Tribune | `gracus-clubs-jack` | Opening Guard — When this blocks from a lane, this gets +2 value. Arena Forum Tribune carries the arena tradition into the convergence. |
| Q♣ | monument | Arena Marble Queen | `gracus-clubs-queen` | Late Escalation — Permanent Monument. When this attack differs in suit from your previous attack, the triggering friendly card gets +2 value. Arena Marble Queen carries the arena tradition into the convergence. |
| K♣ | servitor | Arena Philosopher King | `gracus-clubs-king` | Crowd's Champion — When this attacks after a card at least 8 value lower, this gets +2 value. Arena Philosopher King carries the arena tradition into the convergence. |
| A♣ | monument | Arena Living Colossus | `gracus-clubs-ace` | Colossal Finish — Permanent Monument. When this attack matches the suit of your previous attack, the triggering friendly card gets +2 value. Arena Living Colossus carries the arena tradition into the convergence. |

## Indela

- Faction ID: `indela`
- Signature card type: **Arcana**
- Standard playing cards: **52**
- Constructed replacement cards: **52**

### Faction cards

| Role | Name | Ability | Rules text |
|---|---|---|---|
| Commander | Katel, Magus Operandi | Opening Omen | At the beginning of your turn, reveal the top card of your deck. If it is odd, your cards cost 1 less this turn. If it is even, your opponent's cards cost 1 more this turn. |
| General (`ramar`) | Ramar | Second Reading | At the beginning of your turn, reveal the top card of your deck. If it is odd, your cards cost 1 less this turn. If it is even, your opponent's cards cost 1 more this turn. |
| City | Kashi, Academy of Omens | Opposing Parity | Your odd cards get +1 value if you revealed an even card this turn, and your even cards get +1 value if you revealed an odd card this turn. |

### Constructed replacement cards

| Slot | Type | Name | Card ID | Rules text |
|---:|---|---|---|---|
| 2♥ | servitor | Student of Flame | `indela-student-of-flame` | While your omen is odd, this gets +1 value on your first attack each turn. |
| 2♠ | servitor | Frost Apprentice | `indela-frost-apprentice` | While your omen is even, this gets +1 value on your first block each turn. |
| 3♦ | servitor | Blazing Initiate | `indela-blazing-initiate` | While your omen is odd, this gets +1 value when it attacks after an odd-value card. |
| 4♣ | servitor | Glacier Initiate | `indela-glacier-initiate` | While your omen is even, this gets +1 value when it blocks an attack from hand. |
| 5♥ | servitor | Flameweaver | `indela-flameweaver` | While your omen is odd, this gets +1 value when it attacks from a lane. |
| 5♠ | servitor | Blizzard Caller | `indela-blizzard-caller` | While your omen is even, this gets +1 value when it blocks from a lane. |
| 6♦ | servitor | Mystic of Embers | `indela-mystic-of-embers` | While your omen is odd, this pays +1 additional value for an Indela card. |
| 6♣ | servitor | Arctic Channeler | `indela-arctic-channeler` | While your omen is even, this pays +1 additional value for an Indela card. |
| 7♥ | servitor | Fire Enchanter | `indela-fire-enchanter` | While your omen is odd, this gets +1 value on your third or later attack each turn. |
| 10♠ | servitor | Headmaster of Kashi | `indela-headmaster` | When this attacks or blocks, it gets +1 value for each Arcana you control, up to +2. |
| 3♣ | arcana | Arcane Amplification | `indela-arcane-amplification` | While this occupies a support slot, Kashi gives an additional +1 value to your cards of the parity opposite your omen. |
| 4♦ | arcana | Elemental Infusion | `indela-elemental-infusion` | While this occupies a support slot, your first attack gets +1 during an odd omen; your first block gets +1 during an even omen. |
| 5♣ | arcana | Scorched Earth Ritual | `indela-scorched-earth-ritual` | While this occupies a support slot and your omen is odd, your lane attacks get +1 value. |
| 6♠ | arcana | Frostbite Gale | `indela-frostbite-gale` | While this occupies a support slot and your omen is even, prevent 1 damage after your first block each turn. |
| 7♦ | arcana | Glacial Insight | `indela-glacial-insight` | While this occupies a support slot and your omen is even, your first clean block each turn draws 1 extra card at turn end. |
| 8♥ | arcana | Ring of Fire | `indela-ring-of-fire` | While this occupies a support slot and your omen is odd, your third and later attacks get +1 value. |
| 9♣ | arcana | Frost Nova | `indela-frost-nova` | While this occupies a support slot and your omen is even, your blocking cards get +1 value. |
| 10♦ | arcana | Elemental Array | `indela-elemental-array` | When played, Discover a Servitor from the top five. While this occupies a support slot, your first attack or block each turn matching your omen's parity gets +1 value. |
| J♦ | servitor | Dualflame Adept | `indela-dualflame-adept` | This card has no additional ability beyond the normal rules for its card type and printed value. Two flames answer her hands, each certain the other is impossible. |
| Q♥ | servitor | Mistress of Embers | `indela-mistress-of-embers` | This card has no additional ability beyond the normal rules for its card type and printed value. She keeps tomorrow's fire hidden inside yesterday's ash. |
| K♣ | servitor | Glacier Archon | `indela-glacier-archon` | This card has no additional ability beyond the normal rules for its card type and printed value. The oldest ice preserves choices the world believes forgotten. |
| A♠ | arcana | Avatar of Equilibrium | `indela-avatar-of-equilibrium` | This card has no additional ability beyond the normal rules for its card type and printed value. Balance is not stillness. It is every force arriving together. |
| 3♠ | servitor | Frost Apprentice | `indela-spades-3` | Ember Opening — On your first attack each turn, this gets +1 value. Frost Apprentice expresses the frost doctrine of its faction. |
| 4♠ | servitor | Frost Initiate | `indela-spades-4` | Paired Rune — When this attack matches the suit of your previous attack, this gets +1 value. Frost Initiate expresses the frost doctrine of its faction. |
| 7♠ | servitor | Frost Elementalist | `indela-spades-7` | Contrary Omen — When this attacks or blocks with parity opposite your omen, this gets +1 value. Frost Elementalist expresses the frost doctrine of its faction. |
| 8♠ | servitor | Frost Mandala Scribe | `indela-spades-8` | Glacial Reversal — When this blocks a higher-value attacker, this gets +1 value. Frost Mandala Scribe expresses the frost doctrine of its faction. |
| 9♠ | servitor | Frost Kashi Warden | `indela-spades-9` | Prismatic Ward — When this blocks an attacker of a different suit, this gets +1 value. Frost Kashi Warden expresses the frost doctrine of its faction. |
| J♠ | servitor | Frost Archive Envoy | `indela-spades-jack` | Flame Advance — When this attacks from a lane, this gets +2 value. Frost Archive Envoy expresses the frost doctrine of its faction. |
| Q♠ | servitor | Frost Dualflame Adept | `indela-spades-queen` | Circle Defense — When this blocks from a lane, this gets +2 value. Frost Dualflame Adept expresses the frost doctrine of its faction. |
| K♠ | servitor | Frost Glacier Archon | `indela-spades-king` | Dualflame Equation — When this attacks or blocks while your lanes include both its suit and a different suit, this gets +2 value. Frost Glacier Archon expresses the frost doctrine of its faction. |
| 3♥ | servitor | Ember Apprentice | `indela-hearts-3` | Ember Opening — When this attacks or blocks with parity matching your omen, this gets +1 value. Ember Apprentice expresses the ember doctrine of its faction. |
| 4♥ | servitor | Ember Initiate | `indela-hearts-4` | Paired Rune — When this attacks or blocks with parity opposite your omen, this gets +1 value. Ember Initiate expresses the ember doctrine of its faction. |
| 6♥ | servitor | Ember Omen Keeper | `indela-hearts-6` | Concordant Omen — When this blocks an attacker of a different suit, this gets +1 value. Ember Omen Keeper expresses the ember doctrine of its faction. |
| 9♥ | servitor | Ember Kashi Warden | `indela-hearts-9` | Prismatic Ward — When this blocks from a lane, this gets +1 value. Ember Kashi Warden expresses the ember doctrine of its faction. |
| 10♥ | servitor | Ember Concord Master | `indela-hearts-10` | Late Conjunction — When this attacks or blocks while your lanes include both its suit and a different suit, this gets +1 value. Ember Concord Master expresses the ember doctrine of its faction. |
| J♥ | servitor | Ember Archive Envoy | `indela-hearts-jack` | Flame Advance — When this attacks or blocks while a card in your hand shares its suit, this gets +2 value. Ember Archive Envoy expresses the ember doctrine of its faction. |
| K♥ | servitor | Ember Glacier Archon | `indela-hearts-king` | Dualflame Equation — On your first attack each turn, this gets +2 value. Ember Glacier Archon expresses the ember doctrine of its faction. |
| A♥ | servitor | Ember Avatar of Equilibrium | `indela-hearts-ace` | Master's Reserve — When this attack matches the suit of your previous attack, this gets +2 value. Ember Avatar of Equilibrium expresses the ember doctrine of its faction. |
| 2♦ | servitor | Celestial Student | `indela-diamonds-2` | Frost Reading — When this blocks a higher-value attacker, this gets +1 value. Celestial Student expresses the celestial doctrine of its faction. |
| 5♦ | servitor | Celestial Equation Reader | `indela-diamonds-5` | Rising Formula — When this attacks from a lane, this gets +1 value. Celestial Equation Reader expresses the celestial doctrine of its faction. |
| 8♦ | servitor | Celestial Mandala Scribe | `indela-diamonds-8` | Glacial Reversal — When this attacks or blocks while a card in your hand shares its suit, this gets +1 value. Celestial Mandala Scribe expresses the celestial doctrine of its faction. |
| 9♦ | servitor | Celestial Kashi Warden | `indela-diamonds-9` | Prismatic Ward — On your first block each turn, this gets +1 value. Celestial Kashi Warden expresses the celestial doctrine of its faction. |
| Q♦ | servitor | Celestial Dualflame Adept | `indela-diamonds-queen` | Circle Defense — When this attacks after a lower-value card was played, this gets +2 value. Celestial Dualflame Adept expresses the celestial doctrine of its faction. |
| K♦ | servitor | Celestial Glacier Archon | `indela-diamonds-king` | Dualflame Equation — When this attacks or blocks with parity matching your omen, this gets +2 value. Celestial Glacier Archon expresses the celestial doctrine of its faction. |
| A♦ | servitor | Celestial Avatar of Equilibrium | `indela-diamonds-ace` | Master's Reserve — When this attacks or blocks with parity opposite your omen, this gets +2 value. Celestial Avatar of Equilibrium expresses the celestial doctrine of its faction. |
| 2♣ | servitor | Archived Student | `indela-clubs-2` | Frost Reading — When this attacks from a lane, this gets +1 value. Archived Student expresses the archived doctrine of its faction. |
| 7♣ | servitor | Archived Elementalist | `indela-clubs-7` | Contrary Omen — On your first attack each turn, this gets +1 value. Archived Elementalist expresses the archived doctrine of its faction. |
| 8♣ | servitor | Archived Mandala Scribe | `indela-clubs-8` | Glacial Reversal — When this attack matches the suit of your previous attack, this gets +1 value. Archived Mandala Scribe expresses the archived doctrine of its faction. |
| 10♣ | servitor | Archived Concord Master | `indela-clubs-10` | Late Conjunction — When this attacks or blocks with parity matching your omen, this gets +1 value. Archived Concord Master expresses the archived doctrine of its faction. |
| J♣ | servitor | Archived Archive Envoy | `indela-clubs-jack` | Flame Advance — When this attacks or blocks with parity opposite your omen, this gets +2 value. Archived Archive Envoy expresses the archived doctrine of its faction. |
| Q♣ | servitor | Archived Dualflame Adept | `indela-clubs-queen` | Circle Defense — When this blocks a higher-value attacker, this gets +2 value. Archived Dualflame Adept expresses the archived doctrine of its faction. |
| A♣ | servitor | Archived Avatar of Equilibrium | `indela-clubs-ace` | Master's Reserve — When this is your third or later attack of the turn, this gets +2 value. Archived Avatar of Equilibrium expresses the archived doctrine of its faction. |

## Ingles

- Faction ID: `ingles`
- Signature card type: **Institution**
- Standard playing cards: **52**
- Constructed replacement cards: **52**

### Faction cards

| Role | Name | Ability | Rules text |
|---|---|---|---|
| Commander | Queen Victoria Ashbourne | — | Long Reign — Build institutions that outlast one battle, then decide what an empire owes the peoples carrying its cost. |
| General | Lord Arthur Wellington | — | Measured Campaign — Favor disciplined formations, prepared reserves, and victories that leave room for negotiation. |
| City | Ashbourne | — | The Living Chronicle — Each generation inherits power, debts, and unfinished arguments from the last. |

### Constructed replacement cards

| Slot | Type | Name | Card ID | Rules text |
|---:|---|---|---|---|
| 2♠ | servitor | Crownless Petitioner | `ingles-spades-2` | Local Office — On your first block each turn, this gets +1 value. Crownless Petitioner carries the crownless tradition into the convergence. |
| 3♠ | servitor | Crownless Harbor Watch | `ingles-spades-3` | Second Chamber — When this is your second or later block of the turn, this gets +1 value. Crownless Harbor Watch carries the crownless tradition into the convergence. |
| 4♠ | servitor | Crownless Clause Keeper | `ingles-spades-4` | District Guard — When this blocks from a lane, this gets +1 value. Crownless Clause Keeper carries the crownless tradition into the convergence. |
| 5♠ | servitor | Crownless Island Scout | `ingles-spades-5` | Opening Motion — On your first attack each turn, this gets +1 value. Crownless Island Scout carries the crownless tradition into the convergence. |
| 6♠ | servitor | Crownless Council Guard | `ingles-spades-6` | Public Compact — When this attacks or blocks while you occupy at least two lanes, this gets +1 value. Crownless Council Guard carries the crownless tradition into the convergence. |
| 7♠ | servitor | Crownless Public Advocate | `ingles-spades-7` | Civic Advance — When this attacks from a lane, this gets +1 value. Crownless Public Advocate carries the crownless tradition into the convergence. |
| 8♠ | servitor | Crownless Fleet Delegate | `ingles-spades-8` | Growing Mandate — When this attacks after a lower-value card was played, this gets +1 value. Crownless Fleet Delegate carries the crownless tradition into the convergence. |
| 9♠ | servitor | Crownless Common Marshal | `ingles-spades-9` | Opposition Bench — When this attack differs in suit from your previous attack, this gets +1 value. Crownless Common Marshal carries the crownless tradition into the convergence. |
| 10♠ | institution | Crownless Accord Captain | `ingles-spades-10` | When played, Discover an Institution from the top five. Emergency Session — Permanent Institution. When this blocks a higher-value attacker, the triggering friendly card gets +1 value. Crownless Accord Captain carries the crownless tradition into the convergence. |
| J♠ | servitor | Crownless Charter Envoy | `ingles-spades-jack` | Party Line — When this attack matches the suit of your previous attack, this gets +2 value. Crownless Charter Envoy carries the crownless tradition into the convergence. |
| Q♠ | institution | Crownless First Speaker | `ingles-spades-queen` | Shared Caucus — Permanent Institution. When this attacks or blocks while a card in your hand shares its suit, the triggering friendly card gets +2 value. Crownless First Speaker carries the crownless tradition into the convergence. |
| K♠ | servitor | Crownless Crownless Warden | `ingles-spades-king` | Federal Signal — When this attacks or blocks while your lanes include both its suit and a different suit, this gets +2 value. Crownless Crownless Warden carries the crownless tradition into the convergence. |
| A♠ | institution | Crownless Unwritten Compact | `ingles-spades-ace` | Constitutional Legacy — Permanent Institution. When this attacks or blocks while your discard contains a card sharing its suit or value, the triggering friendly card gets +2 value. Crownless Unwritten Compact carries the crownless tradition into the convergence. |
| 2♥ | servitor | Common Petitioner | `ingles-hearts-2` | Local Office — On your first attack each turn, this gets +1 value. Common Petitioner carries the common tradition into the convergence. |
| 3♥ | servitor | Common Harbor Watch | `ingles-hearts-3` | Second Chamber — When this attacks or blocks while you occupy at least two lanes, this gets +1 value. Common Harbor Watch carries the common tradition into the convergence. |
| 4♥ | servitor | Common Clause Keeper | `ingles-hearts-4` | District Guard — When this attacks from a lane, this gets +1 value. Common Clause Keeper carries the common tradition into the convergence. |
| 5♥ | servitor | Common Island Scout | `ingles-hearts-5` | Opening Motion — When this attacks after a lower-value card was played, this gets +1 value. Common Island Scout carries the common tradition into the convergence. |
| 6♥ | servitor | Common Council Guard | `ingles-hearts-6` | Public Compact — When this attack differs in suit from your previous attack, this gets +1 value. Common Council Guard carries the common tradition into the convergence. |
| 7♥ | servitor | Common Public Advocate | `ingles-hearts-7` | Civic Advance — When this blocks a higher-value attacker, this gets +1 value. Common Public Advocate carries the common tradition into the convergence. |
| 8♥ | servitor | Common Fleet Delegate | `ingles-hearts-8` | Growing Mandate — When this attack matches the suit of your previous attack, this gets +1 value. Common Fleet Delegate carries the common tradition into the convergence. |
| 9♥ | servitor | Common Common Marshal | `ingles-hearts-9` | Opposition Bench — When this attacks or blocks while a card in your hand shares its suit, this gets +1 value. Common Common Marshal carries the common tradition into the convergence. |
| 10♥ | institution | Common Accord Captain | `ingles-hearts-10` | Emergency Session — Permanent Institution. When this attacks or blocks while your lanes include both its suit and a different suit, the triggering friendly card gets +1 value. Common Accord Captain carries the common tradition into the convergence. |
| J♥ | servitor | Common Charter Envoy | `ingles-hearts-jack` | Party Line — When this attacks or blocks while your discard contains a card sharing its suit or value, this gets +2 value. Common Charter Envoy carries the common tradition into the convergence. |
| Q♥ | institution | Common First Speaker | `ingles-hearts-queen` | Shared Caucus — Permanent Institution. On your first block each turn, the triggering friendly card gets +2 value. Common First Speaker carries the common tradition into the convergence. |
| K♥ | servitor | Common Crownless Warden | `ingles-hearts-king` | Federal Signal — When this is your second or later block of the turn, this gets +2 value. Common Crownless Warden carries the common tradition into the convergence. |
| A♥ | institution | Common Unwritten Compact | `ingles-hearts-ace` | Constitutional Legacy — Permanent Institution. When this blocks from a lane, the triggering friendly card gets +2 value. Common Unwritten Compact carries the common tradition into the convergence. |
| 2♦ | servitor | Harbor Petitioner | `ingles-diamonds-2` | Local Office — When this attacks after a lower-value card was played, this gets +1 value. Harbor Petitioner carries the harbor tradition into the convergence. |
| 3♦ | servitor | Harbor Harbor Watch | `ingles-diamonds-3` | Second Chamber — When this attack differs in suit from your previous attack, this gets +1 value. Harbor Harbor Watch carries the harbor tradition into the convergence. |
| 4♦ | servitor | Harbor Clause Keeper | `ingles-diamonds-4` | District Guard — When this blocks a higher-value attacker, this gets +1 value. Harbor Clause Keeper carries the harbor tradition into the convergence. |
| 5♦ | servitor | Harbor Island Scout | `ingles-diamonds-5` | Opening Motion — When this attack matches the suit of your previous attack, this gets +1 value. Harbor Island Scout carries the harbor tradition into the convergence. |
| 6♦ | servitor | Harbor Council Guard | `ingles-diamonds-6` | Public Compact — When this attacks or blocks while a card in your hand shares its suit, this gets +1 value. Harbor Council Guard carries the harbor tradition into the convergence. |
| 7♦ | servitor | Harbor Public Advocate | `ingles-diamonds-7` | Civic Advance — When this attacks or blocks while your lanes include both its suit and a different suit, this gets +1 value. Harbor Public Advocate carries the harbor tradition into the convergence. |
| 8♦ | servitor | Harbor Fleet Delegate | `ingles-diamonds-8` | Growing Mandate — When this attacks or blocks while your discard contains a card sharing its suit or value, this gets +1 value. Harbor Fleet Delegate carries the harbor tradition into the convergence. |
| 9♦ | servitor | Harbor Common Marshal | `ingles-diamonds-9` | Opposition Bench — On your first block each turn, this gets +1 value. Harbor Common Marshal carries the harbor tradition into the convergence. |
| 10♦ | institution | Harbor Accord Captain | `ingles-diamonds-10` | Emergency Session — Permanent Institution. When this is your second or later block of the turn, the triggering friendly card gets +1 value. Harbor Accord Captain carries the harbor tradition into the convergence. |
| J♦ | servitor | Harbor Charter Envoy | `ingles-diamonds-jack` | Party Line — When this blocks from a lane, this gets +2 value. Harbor Charter Envoy carries the harbor tradition into the convergence. |
| Q♦ | institution | Harbor First Speaker | `ingles-diamonds-queen` | Shared Caucus — Permanent Institution. On your first attack each turn, the triggering friendly card gets +2 value. Harbor First Speaker carries the harbor tradition into the convergence. |
| K♦ | servitor | Harbor Crownless Warden | `ingles-diamonds-king` | Federal Signal — When this attacks or blocks while you occupy at least two lanes, this gets +2 value. Harbor Crownless Warden carries the harbor tradition into the convergence. |
| A♦ | institution | Harbor Unwritten Compact | `ingles-diamonds-ace` | Constitutional Legacy — Permanent Institution. When this attacks from a lane, the triggering friendly card gets +2 value. Harbor Unwritten Compact carries the harbor tradition into the convergence. |
| 2♣ | servitor | Charter Petitioner | `ingles-clubs-2` | Local Office — When this attack matches the suit of your previous attack, this gets +1 value. Charter Petitioner carries the charter tradition into the convergence. |
| 3♣ | servitor | Charter Harbor Watch | `ingles-clubs-3` | Second Chamber — When this attacks or blocks while a card in your hand shares its suit, this gets +1 value. Charter Harbor Watch carries the charter tradition into the convergence. |
| 4♣ | servitor | Charter Clause Keeper | `ingles-clubs-4` | District Guard — When this attacks or blocks while your lanes include both its suit and a different suit, this gets +1 value. Charter Clause Keeper carries the charter tradition into the convergence. |
| 5♣ | servitor | Charter Island Scout | `ingles-clubs-5` | Opening Motion — When this attacks or blocks while your discard contains a card sharing its suit or value, this gets +1 value. Charter Island Scout carries the charter tradition into the convergence. |
| 6♣ | servitor | Charter Council Guard | `ingles-clubs-6` | Public Compact — On your first block each turn, this gets +1 value. Charter Council Guard carries the charter tradition into the convergence. |
| 7♣ | servitor | Charter Public Advocate | `ingles-clubs-7` | Civic Advance — When this is your second or later block of the turn, this gets +1 value. Charter Public Advocate carries the charter tradition into the convergence. |
| 8♣ | servitor | Charter Fleet Delegate | `ingles-clubs-8` | Growing Mandate — When this blocks from a lane, this gets +1 value. Charter Fleet Delegate carries the charter tradition into the convergence. |
| 9♣ | servitor | Charter Common Marshal | `ingles-clubs-9` | Opposition Bench — On your first attack each turn, this gets +1 value. Charter Common Marshal carries the charter tradition into the convergence. |
| 10♣ | institution | Charter Accord Captain | `ingles-clubs-10` | Emergency Session — Permanent Institution. When this attacks or blocks while you occupy at least two lanes, the triggering friendly card gets +1 value. Charter Accord Captain carries the charter tradition into the convergence. |
| J♣ | servitor | Charter Charter Envoy | `ingles-clubs-jack` | Party Line — When this attacks from a lane, this gets +2 value. Charter Charter Envoy carries the charter tradition into the convergence. |
| Q♣ | institution | Charter First Speaker | `ingles-clubs-queen` | Shared Caucus — Permanent Institution. When this attacks after a lower-value card was played, the triggering friendly card gets +2 value. Charter First Speaker carries the charter tradition into the convergence. |
| K♣ | servitor | Charter Crownless Warden | `ingles-clubs-king` | Federal Signal — When this attack differs in suit from your previous attack, this gets +2 value. Charter Crownless Warden carries the charter tradition into the convergence. |
| A♣ | institution | Charter Unwritten Compact | `ingles-clubs-ace` | Constitutional Legacy — Permanent Institution. When this blocks a higher-value attacker, the triggering friendly card gets +2 value. Charter Unwritten Compact carries the charter tradition into the convergence. |

## Mercaw

- Faction ID: `mercaw`
- Signature card type: **Accord**
- Standard playing cards: **52**
- Constructed replacement cards: **52**

### Faction cards

| Role | Name | Ability | Rules text |
|---|---|---|---|
| Commander | Gerrick Warclaw | — | Independence Line — Turn local initiative into a coordinated uprising without pretending every revolutionary wants the same future. |
| General | Rook Talon | — | Frontier Initiative — Adapt quickly with the cards available instead of waiting for a perfect plan. |
| City | Accord Spire | — | Federated Signal — Diverse lanes become strongest when their independent choices converge. |

### Constructed replacement cards

| Slot | Type | Name | Card ID | Rules text |
|---:|---|---|---|---|
| 2♠ | servitor | Stormwing Rook Scout | `mercaw-spades-2` | Independent Wing — When this attacks from your hand, this gets +1 value. Stormwing Rook Scout carries the stormwing tradition into the convergence. |
| 3♠ | servitor | Stormwing Signal Runner | `mercaw-spades-3` | Changing Standard — When this attack differs in suit from your previous attack, this gets +1 value. Stormwing Signal Runner carries the stormwing tradition into the convergence. |
| 4♠ | servitor | Stormwing Nest Inventor | `mercaw-spades-4` | Border Guard — On your first block each turn, this gets +1 value. Stormwing Nest Inventor carries the stormwing tradition into the convergence. |
| 5♠ | servitor | Stormwing Sky Courier | `mercaw-spades-5` | Provincial Answer — When this blocks an attacker of a different suit, this gets +1 value. Stormwing Sky Courier carries the stormwing tradition into the convergence. |
| 6♠ | servitor | Stormwing Compact Guard | `mercaw-spades-6` | Relay Accord — When this attacks or blocks while your lanes include both its suit and a different suit, this gets +1 value. Stormwing Compact Guard carries the stormwing tradition into the convergence. |
| 7♠ | servitor | Stormwing Aerie Delegate | `mercaw-spades-7` | First Assembly — On your first attack each turn, this gets +1 value. Stormwing Aerie Delegate carries the stormwing tradition into the convergence. |
| 8♠ | servitor | Stormwing Frontier Tactician | `mercaw-spades-8` | Rising Delegation — When this attacks after a lower-value card was played, this gets +1 value. Stormwing Frontier Tactician carries the stormwing tradition into the convergence. |
| 9♠ | servitor | Stormwing Wind Convener | `mercaw-spades-9` | Regional Advance — When this attacks from a lane, this gets +1 value. Stormwing Wind Convener carries the stormwing tradition into the convergence. |
| 10♠ | accord | Stormwing Federation Captain | `mercaw-spades-10` | When played, Discover a Servitor from the top five. Minority Shield — Permanent Accord. When this blocks a higher-value attacker, the triggering friendly card gets +1 value. Stormwing Federation Captain carries the stormwing tradition into the convergence. |
| J♠ | servitor | Stormwing Many-Star Envoy | `mercaw-spades-jack` | Matched Delegates — When this attack matches the suit of your previous attack, this gets +2 value. Stormwing Many-Star Envoy carries the stormwing tradition into the convergence. |
| Q♠ | accord | Stormwing Accord Matriarch | `mercaw-spades-queen` | Federal Formation — Permanent Accord. When this attacks or blocks while you occupy at least two lanes, the triggering friendly card gets +2 value. Stormwing Accord Matriarch carries the stormwing tradition into the convergence. |
| K♠ | servitor | Stormwing Talon Marshal | `mercaw-spades-king` | Shared Reserve — When this attacks or blocks while a card in your hand shares its suit, this gets +2 value. Stormwing Talon Marshal carries the stormwing tradition into the convergence. |
| A♠ | accord | Stormwing Convergent Flight | `mercaw-spades-ace` | Many-Star Convergence — Permanent Accord. When this attacks or blocks while your discard contains a card sharing its suit or value, the triggering friendly card gets +2 value. Stormwing Convergent Flight carries the stormwing tradition into the convergence. |
| 2♥ | servitor | Accord Rook Scout | `mercaw-hearts-2` | Independent Wing — When this blocks an attacker of a different suit, this gets +1 value. Accord Rook Scout carries the accord tradition into the convergence. |
| 3♥ | servitor | Accord Signal Runner | `mercaw-hearts-3` | Changing Standard — When this attacks or blocks while your lanes include both its suit and a different suit, this gets +1 value. Accord Signal Runner carries the accord tradition into the convergence. |
| 4♥ | servitor | Accord Nest Inventor | `mercaw-hearts-4` | Border Guard — On your first attack each turn, this gets +1 value. Accord Nest Inventor carries the accord tradition into the convergence. |
| 5♥ | servitor | Accord Sky Courier | `mercaw-hearts-5` | Provincial Answer — When this attacks after a lower-value card was played, this gets +1 value. Accord Sky Courier carries the accord tradition into the convergence. |
| 6♥ | servitor | Accord Compact Guard | `mercaw-hearts-6` | Relay Accord — When this attacks from a lane, this gets +1 value. Accord Compact Guard carries the accord tradition into the convergence. |
| 7♥ | servitor | Accord Aerie Delegate | `mercaw-hearts-7` | First Assembly — When this blocks a higher-value attacker, this gets +1 value. Accord Aerie Delegate carries the accord tradition into the convergence. |
| 8♥ | servitor | Accord Frontier Tactician | `mercaw-hearts-8` | Rising Delegation — When this attack matches the suit of your previous attack, this gets +1 value. Accord Frontier Tactician carries the accord tradition into the convergence. |
| 9♥ | servitor | Accord Wind Convener | `mercaw-hearts-9` | Regional Advance — When this attacks or blocks while you occupy at least two lanes, this gets +1 value. Accord Wind Convener carries the accord tradition into the convergence. |
| 10♥ | accord | Accord Federation Captain | `mercaw-hearts-10` | Minority Shield — Permanent Accord. When this attacks or blocks while a card in your hand shares its suit, the triggering friendly card gets +1 value. Accord Federation Captain carries the accord tradition into the convergence. |
| J♥ | servitor | Accord Many-Star Envoy | `mercaw-hearts-jack` | Matched Delegates — When this attacks or blocks while your discard contains a card sharing its suit or value, this gets +2 value. Accord Many-Star Envoy carries the accord tradition into the convergence. |
| Q♥ | accord | Accord Accord Matriarch | `mercaw-hearts-queen` | Federal Formation — Permanent Accord. When this attacks from your hand, the triggering friendly card gets +2 value. Accord Accord Matriarch carries the accord tradition into the convergence. |
| K♥ | servitor | Accord Talon Marshal | `mercaw-hearts-king` | Shared Reserve — When this attack differs in suit from your previous attack, this gets +2 value. Accord Talon Marshal carries the accord tradition into the convergence. |
| A♥ | accord | Accord Convergent Flight | `mercaw-hearts-ace` | Many-Star Convergence — Permanent Accord. On your first block each turn, the triggering friendly card gets +2 value. Accord Convergent Flight carries the accord tradition into the convergence. |
| 2♦ | servitor | Starbright Rook Scout | `mercaw-diamonds-2` | Independent Wing — When this attacks after a lower-value card was played, this gets +1 value. Starbright Rook Scout carries the starbright tradition into the convergence. |
| 3♦ | servitor | Starbright Signal Runner | `mercaw-diamonds-3` | Changing Standard — When this attacks from a lane, this gets +1 value. Starbright Signal Runner carries the starbright tradition into the convergence. |
| 4♦ | servitor | Starbright Nest Inventor | `mercaw-diamonds-4` | Border Guard — When this blocks a higher-value attacker, this gets +1 value. Starbright Nest Inventor carries the starbright tradition into the convergence. |
| 5♦ | servitor | Starbright Sky Courier | `mercaw-diamonds-5` | Provincial Answer — When this attack matches the suit of your previous attack, this gets +1 value. Starbright Sky Courier carries the starbright tradition into the convergence. |
| 6♦ | servitor | Starbright Compact Guard | `mercaw-diamonds-6` | Relay Accord — When this attacks or blocks while you occupy at least two lanes, this gets +1 value. Starbright Compact Guard carries the starbright tradition into the convergence. |
| 7♦ | servitor | Starbright Aerie Delegate | `mercaw-diamonds-7` | First Assembly — When this attacks or blocks while a card in your hand shares its suit, this gets +1 value. Starbright Aerie Delegate carries the starbright tradition into the convergence. |
| 8♦ | servitor | Starbright Frontier Tactician | `mercaw-diamonds-8` | Rising Delegation — When this attacks or blocks while your discard contains a card sharing its suit or value, this gets +1 value. Starbright Frontier Tactician carries the starbright tradition into the convergence. |
| 9♦ | servitor | Starbright Wind Convener | `mercaw-diamonds-9` | Regional Advance — When this attacks from your hand, this gets +1 value. Starbright Wind Convener carries the starbright tradition into the convergence. |
| 10♦ | accord | Starbright Federation Captain | `mercaw-diamonds-10` | Minority Shield — Permanent Accord. When this attack differs in suit from your previous attack, the triggering friendly card gets +1 value. Starbright Federation Captain carries the starbright tradition into the convergence. |
| J♦ | servitor | Starbright Many-Star Envoy | `mercaw-diamonds-jack` | Matched Delegates — On your first block each turn, this gets +2 value. Starbright Many-Star Envoy carries the starbright tradition into the convergence. |
| Q♦ | accord | Starbright Accord Matriarch | `mercaw-diamonds-queen` | Federal Formation — Permanent Accord. When this blocks an attacker of a different suit, the triggering friendly card gets +2 value. Starbright Accord Matriarch carries the starbright tradition into the convergence. |
| K♦ | servitor | Starbright Talon Marshal | `mercaw-diamonds-king` | Shared Reserve — When this attacks or blocks while your lanes include both its suit and a different suit, this gets +2 value. Starbright Talon Marshal carries the starbright tradition into the convergence. |
| A♦ | accord | Starbright Convergent Flight | `mercaw-diamonds-ace` | Many-Star Convergence — Permanent Accord. On your first attack each turn, the triggering friendly card gets +2 value. Starbright Convergent Flight carries the starbright tradition into the convergence. |
| 2♣ | servitor | Aerie Rook Scout | `mercaw-clubs-2` | Independent Wing — When this attack matches the suit of your previous attack, this gets +1 value. Aerie Rook Scout carries the aerie tradition into the convergence. |
| 3♣ | servitor | Aerie Signal Runner | `mercaw-clubs-3` | Changing Standard — When this attacks or blocks while you occupy at least two lanes, this gets +1 value. Aerie Signal Runner carries the aerie tradition into the convergence. |
| 4♣ | servitor | Aerie Nest Inventor | `mercaw-clubs-4` | Border Guard — When this attacks or blocks while a card in your hand shares its suit, this gets +1 value. Aerie Nest Inventor carries the aerie tradition into the convergence. |
| 5♣ | servitor | Aerie Sky Courier | `mercaw-clubs-5` | Provincial Answer — When this attacks or blocks while your discard contains a card sharing its suit or value, this gets +1 value. Aerie Sky Courier carries the aerie tradition into the convergence. |
| 6♣ | servitor | Aerie Compact Guard | `mercaw-clubs-6` | Relay Accord — When this attacks from your hand, this gets +1 value. Aerie Compact Guard carries the aerie tradition into the convergence. |
| 7♣ | servitor | Aerie Aerie Delegate | `mercaw-clubs-7` | First Assembly — When this attack differs in suit from your previous attack, this gets +1 value. Aerie Aerie Delegate carries the aerie tradition into the convergence. |
| 8♣ | servitor | Aerie Frontier Tactician | `mercaw-clubs-8` | Rising Delegation — On your first block each turn, this gets +1 value. Aerie Frontier Tactician carries the aerie tradition into the convergence. |
| 9♣ | servitor | Aerie Wind Convener | `mercaw-clubs-9` | Regional Advance — When this blocks an attacker of a different suit, this gets +1 value. Aerie Wind Convener carries the aerie tradition into the convergence. |
| 10♣ | accord | Aerie Federation Captain | `mercaw-clubs-10` | Minority Shield — Permanent Accord. When this attacks or blocks while your lanes include both its suit and a different suit, the triggering friendly card gets +1 value. Aerie Federation Captain carries the aerie tradition into the convergence. |
| J♣ | servitor | Aerie Many-Star Envoy | `mercaw-clubs-jack` | Matched Delegates — On your first attack each turn, this gets +2 value. Aerie Many-Star Envoy carries the aerie tradition into the convergence. |
| Q♣ | accord | Aerie Accord Matriarch | `mercaw-clubs-queen` | Federal Formation — Permanent Accord. When this attacks after a lower-value card was played, the triggering friendly card gets +2 value. Aerie Accord Matriarch carries the aerie tradition into the convergence. |
| K♣ | servitor | Aerie Talon Marshal | `mercaw-clubs-king` | Shared Reserve — When this attacks from a lane, this gets +2 value. Aerie Talon Marshal carries the aerie tradition into the convergence. |
| A♣ | accord | Aerie Convergent Flight | `mercaw-clubs-ace` | Many-Star Convergence — Permanent Accord. When this blocks a higher-value attacker, the triggering friendly card gets +2 value. Aerie Convergent Flight carries the aerie tradition into the convergence. |

## M'Tano

- Faction ID: `mtano`
- Signature card type: **Memory**
- Standard playing cards: **52**
- Constructed replacement cards: **52**

### Faction cards

| Role | Name | Ability | Rules text |
|---|---|---|---|
| Commander | Rainkeeper Amari | — | Living Waters — Preserve options, redirect pressure, and let measured defense prepare the next advance. |
| General | Pathfinder Kito | — | Highland Paths — A formation survives by moving knowledge and strength to the lane that needs them. |
| City | Mawingu Terraces | — | Ancestral Watershed — Every victory must leave enough life and memory for what follows. |

### Constructed replacement cards

| Slot | Type | Name | Card ID | Rules text |
|---:|---|---|---|---|
| 2♠ | servitor | Stone Name Student | `mtano-spades-2` | Spoken Name — When this attacks after a lower-value card was played, this gets +1 value. Stone Name Student carries the stone tradition into the convergence. |
| 3♠ | servitor | Stone River Guide | `mtano-spades-3` | Living Witness — When this blocks from a lane, this gets +1 value. Stone River Guide carries the stone tradition into the convergence. |
| 4♠ | servitor | Stone Terrace Keeper | `mtano-spades-4` | Echoed Step — When this attack matches the suit of your previous attack, this gets +1 value. Stone Terrace Keeper carries the stone tradition into the convergence. |
| 5♠ | servitor | Stone Veil Listener | `mtano-spades-5` | Second Testimony — When this is your second or later block of the turn, this gets +1 value. Stone Veil Listener carries the stone tradition into the convergence. |
| 6♠ | servitor | Stone Memory Bearer | `mtano-spades-6` | Ancestral Memory — When this attacks or blocks while your discard contains a card sharing its suit or value, this gets +1 value. Stone Memory Bearer carries the stone tradition into the convergence. |
| 7♠ | servitor | Stone Savannah Warden | `mtano-spades-7` | Elder's Defense — When this blocks a higher-value attacker, this gets +1 value. Stone Savannah Warden carries the stone tradition into the convergence. |
| 8♠ | servitor | Stone Watershed Scout | `mtano-spades-8` | Changed Retelling — When this attack differs in suit from your previous attack, this gets +1 value. Stone Watershed Scout carries the stone tradition into the convergence. |
| 9♠ | servitor | Stone Covenant Speaker | `mtano-spades-9` | Contrary Witness — When this blocks an attacker of a different suit, this gets +1 value. Stone Covenant Speaker carries the stone tradition into the convergence. |
| 10♠ | memory | Stone Golden Defender | `mtano-spades-10` | When played, Discover a Memory from the top five. First Recitation — Permanent Memory. On your first attack each turn, the triggering friendly card gets +1 value. Stone Golden Defender carries the stone tradition into the convergence. |
| J♠ | servitor | Stone Passage Envoy | `mtano-spades-jack` | Opening Remembrance — On your first block each turn, this gets +2 value. Stone Passage Envoy carries the stone tradition into the convergence. |
| Q♠ | memory | Stone Rain Queen | `mtano-spades-queen` | Held Tradition — Permanent Memory. When this attacks or blocks while a card in your hand shares its suit, the triggering friendly card gets +2 value. Stone Rain Queen carries the stone tradition into the convergence. |
| K♠ | servitor | Stone Mountain Elder | `mtano-spades-king` | Joined Lineage — When this attacks or blocks while your lanes include both its suit and a different suit, this gets +2 value. Stone Mountain Elder carries the stone tradition into the convergence. |
| A♠ | memory | Stone Remembered Many | `mtano-spades-ace` | Thousand Ancestors — Permanent Memory. When this attacks or blocks while you occupy at least two lanes, the triggering friendly card gets +2 value. Stone Remembered Many carries the stone tradition into the convergence. |
| 2♥ | servitor | Living Name Student | `mtano-hearts-2` | Spoken Name — When this is your second or later block of the turn, this gets +1 value. Living Name Student carries the living tradition into the convergence. |
| 3♥ | servitor | Living River Guide | `mtano-hearts-3` | Living Witness — When this attacks or blocks while your discard contains a card sharing its suit or value, this gets +1 value. Living River Guide carries the living tradition into the convergence. |
| 4♥ | servitor | Living Terrace Keeper | `mtano-hearts-4` | Echoed Step — When this blocks a higher-value attacker, this gets +1 value. Living Terrace Keeper carries the living tradition into the convergence. |
| 5♥ | servitor | Living Veil Listener | `mtano-hearts-5` | Second Testimony — When this attack differs in suit from your previous attack, this gets +1 value. Living Veil Listener carries the living tradition into the convergence. |
| 6♥ | servitor | Living Memory Bearer | `mtano-hearts-6` | Ancestral Memory — When this blocks an attacker of a different suit, this gets +1 value. Living Memory Bearer carries the living tradition into the convergence. |
| 7♥ | servitor | Living Savannah Warden | `mtano-hearts-7` | Elder's Defense — On your first attack each turn, this gets +1 value. Living Savannah Warden carries the living tradition into the convergence. |
| 8♥ | servitor | Living Watershed Scout | `mtano-hearts-8` | Changed Retelling — On your first block each turn, this gets +1 value. Living Watershed Scout carries the living tradition into the convergence. |
| 9♥ | servitor | Living Covenant Speaker | `mtano-hearts-9` | Contrary Witness — When this attacks or blocks while a card in your hand shares its suit, this gets +1 value. Living Covenant Speaker carries the living tradition into the convergence. |
| 10♥ | memory | Living Golden Defender | `mtano-hearts-10` | First Recitation — Permanent Memory. When this attacks or blocks while your lanes include both its suit and a different suit, the triggering friendly card gets +1 value. Living Golden Defender carries the living tradition into the convergence. |
| J♥ | servitor | Living Passage Envoy | `mtano-hearts-jack` | Opening Remembrance — When this attacks or blocks while you occupy at least two lanes, this gets +2 value. Living Passage Envoy carries the living tradition into the convergence. |
| Q♥ | memory | Living Rain Queen | `mtano-hearts-queen` | Held Tradition — Permanent Memory. When this attacks after a lower-value card was played, the triggering friendly card gets +2 value. Living Rain Queen carries the living tradition into the convergence. |
| K♥ | servitor | Living Mountain Elder | `mtano-hearts-king` | Joined Lineage — When this blocks from a lane, this gets +2 value. Living Mountain Elder carries the living tradition into the convergence. |
| A♥ | memory | Living Remembered Many | `mtano-hearts-ace` | Thousand Ancestors — Permanent Memory. When this attack matches the suit of your previous attack, the triggering friendly card gets +2 value. Living Remembered Many carries the living tradition into the convergence. |
| 2♦ | servitor | Rain Name Student | `mtano-diamonds-2` | Spoken Name — When this attack differs in suit from your previous attack, this gets +1 value. Rain Name Student carries the rain tradition into the convergence. |
| 3♦ | servitor | Rain River Guide | `mtano-diamonds-3` | Living Witness — When this blocks an attacker of a different suit, this gets +1 value. Rain River Guide carries the rain tradition into the convergence. |
| 4♦ | servitor | Rain Terrace Keeper | `mtano-diamonds-4` | Echoed Step — On your first attack each turn, this gets +1 value. Rain Terrace Keeper carries the rain tradition into the convergence. |
| 5♦ | servitor | Rain Veil Listener | `mtano-diamonds-5` | Second Testimony — On your first block each turn, this gets +1 value. Rain Veil Listener carries the rain tradition into the convergence. |
| 6♦ | servitor | Rain Memory Bearer | `mtano-diamonds-6` | Ancestral Memory — When this attacks or blocks while a card in your hand shares its suit, this gets +1 value. Rain Memory Bearer carries the rain tradition into the convergence. |
| 7♦ | servitor | Rain Savannah Warden | `mtano-diamonds-7` | Elder's Defense — When this attacks or blocks while your lanes include both its suit and a different suit, this gets +1 value. Rain Savannah Warden carries the rain tradition into the convergence. |
| 8♦ | servitor | Rain Watershed Scout | `mtano-diamonds-8` | Changed Retelling — When this attacks or blocks while you occupy at least two lanes, this gets +1 value. Rain Watershed Scout carries the rain tradition into the convergence. |
| 9♦ | servitor | Rain Covenant Speaker | `mtano-diamonds-9` | Contrary Witness — When this attacks after a lower-value card was played, this gets +1 value. Rain Covenant Speaker carries the rain tradition into the convergence. |
| 10♦ | memory | Rain Golden Defender | `mtano-diamonds-10` | First Recitation — Permanent Memory. When this blocks from a lane, the triggering friendly card gets +1 value. Rain Golden Defender carries the rain tradition into the convergence. |
| J♦ | servitor | Rain Passage Envoy | `mtano-diamonds-jack` | Opening Remembrance — When this attack matches the suit of your previous attack, this gets +2 value. Rain Passage Envoy carries the rain tradition into the convergence. |
| Q♦ | memory | Rain Rain Queen | `mtano-diamonds-queen` | Held Tradition — Permanent Memory. When this is your second or later block of the turn, the triggering friendly card gets +2 value. Rain Rain Queen carries the rain tradition into the convergence. |
| K♦ | servitor | Rain Mountain Elder | `mtano-diamonds-king` | Joined Lineage — When this attacks or blocks while your discard contains a card sharing its suit or value, this gets +2 value. Rain Mountain Elder carries the rain tradition into the convergence. |
| A♦ | memory | Rain Remembered Many | `mtano-diamonds-ace` | Thousand Ancestors — Permanent Memory. When this blocks a higher-value attacker, the triggering friendly card gets +2 value. Rain Remembered Many carries the rain tradition into the convergence. |
| 2♣ | servitor | Ancestor Name Student | `mtano-clubs-2` | Spoken Name — On your first block each turn, this gets +1 value. Ancestor Name Student carries the ancestor tradition into the convergence. |
| 3♣ | servitor | Ancestor River Guide | `mtano-clubs-3` | Living Witness — When this attacks or blocks while a card in your hand shares its suit, this gets +1 value. Ancestor River Guide carries the ancestor tradition into the convergence. |
| 4♣ | servitor | Ancestor Terrace Keeper | `mtano-clubs-4` | Echoed Step — When this attacks or blocks while your lanes include both its suit and a different suit, this gets +1 value. Ancestor Terrace Keeper carries the ancestor tradition into the convergence. |
| 5♣ | servitor | Ancestor Veil Listener | `mtano-clubs-5` | Second Testimony — When this attacks or blocks while you occupy at least two lanes, this gets +1 value. Ancestor Veil Listener carries the ancestor tradition into the convergence. |
| 6♣ | servitor | Ancestor Memory Bearer | `mtano-clubs-6` | Ancestral Memory — When this attacks after a lower-value card was played, this gets +1 value. Ancestor Memory Bearer carries the ancestor tradition into the convergence. |
| 7♣ | servitor | Ancestor Savannah Warden | `mtano-clubs-7` | Elder's Defense — When this blocks from a lane, this gets +1 value. Ancestor Savannah Warden carries the ancestor tradition into the convergence. |
| 8♣ | servitor | Ancestor Watershed Scout | `mtano-clubs-8` | Changed Retelling — When this attack matches the suit of your previous attack, this gets +1 value. Ancestor Watershed Scout carries the ancestor tradition into the convergence. |
| 9♣ | servitor | Ancestor Covenant Speaker | `mtano-clubs-9` | Contrary Witness — When this is your second or later block of the turn, this gets +1 value. Ancestor Covenant Speaker carries the ancestor tradition into the convergence. |
| 10♣ | memory | Ancestor Golden Defender | `mtano-clubs-10` | First Recitation — Permanent Memory. When this attacks or blocks while your discard contains a card sharing its suit or value, the triggering friendly card gets +1 value. Ancestor Golden Defender carries the ancestor tradition into the convergence. |
| J♣ | servitor | Ancestor Passage Envoy | `mtano-clubs-jack` | Opening Remembrance — When this blocks a higher-value attacker, this gets +2 value. Ancestor Passage Envoy carries the ancestor tradition into the convergence. |
| Q♣ | memory | Ancestor Rain Queen | `mtano-clubs-queen` | Held Tradition — Permanent Memory. When this attack differs in suit from your previous attack, the triggering friendly card gets +2 value. Ancestor Rain Queen carries the ancestor tradition into the convergence. |
| K♣ | servitor | Ancestor Mountain Elder | `mtano-clubs-king` | Joined Lineage — When this blocks an attacker of a different suit, this gets +2 value. Ancestor Mountain Elder carries the ancestor tradition into the convergence. |
| A♣ | memory | Ancestor Remembered Many | `mtano-clubs-ace` | Thousand Ancestors — Permanent Memory. On your first attack each turn, the triggering friendly card gets +2 value. Ancestor Remembered Many carries the ancestor tradition into the convergence. |

## Russo

- Faction ID: `russo`
- Signature card type: **Storehouse**
- Standard playing cards: **52**
- Constructed replacement cards: **52**

### Faction cards

| Role | Name | Ability | Rules text |
|---|---|---|---|
| Commander | Warden Irina Volkov | — | Winter Oath — Endure early pressure, protect the formation, and commit strength only when the line can hold. |
| General | Mikhail Saran | — | Shared Hearth — Resources kept in reserve can preserve more than one lane through a long contest. |
| City | Novaya Hearth | — | The Long Thaw — Resilience is strongest when authority remains answerable to the people enduring beside it. |

### Constructed replacement cards

| Slot | Type | Name | Card ID | Rules text |
|---:|---|---|---|---|
| 2♠ | servitor | Winter Snow Scout | `russo-spades-2` | Winter Line — When this blocks from a lane, this gets +1 value. Winter Snow Scout carries the winter tradition into the convergence. |
| 3♠ | servitor | Winter Store Keeper | `russo-spades-3` | First Watch — On your first block each turn, this gets +1 value. Winter Store Keeper carries the winter tradition into the convergence. |
| 4♠ | servitor | Winter Pine Guard | `russo-spades-4` | Scarred Veteran — If you have taken damage this turn, when this attacks, this gets +1 value. Winter Pine Guard carries the winter tradition into the convergence. |
| 5♠ | servitor | Winter Hearth Worker | `russo-spades-5` | Road Patrol — When this attacks from a lane, this gets +1 value. Winter Hearth Worker carries the winter tradition into the convergence. |
| 6♠ | servitor | Winter Ice Road Warden | `russo-spades-6` | Shared Store — When this attacks or blocks while a card in your hand shares its suit, this gets +1 value. Winter Ice Road Warden carries the winter tradition into the convergence. |
| 7♠ | servitor | Winter Common Steward | `russo-spades-7` | Bear's Reversal — When this blocks a higher-value attacker, this gets +1 value. Winter Common Steward carries the winter tradition into the convergence. |
| 8♠ | servitor | Winter Foundry Captain | `russo-spades-8` | Thawing Advance — When this attacks after a lower-value card was played, this gets +1 value. Winter Foundry Captain carries the winter tradition into the convergence. |
| 9♠ | servitor | Winter Thaw Engineer | `russo-spades-9` | Late Muster — When this is your third or later attack of the turn, this gets +1 value. Winter Thaw Engineer carries the winter tradition into the convergence. |
| 10♠ | storehouse | Winter Oath Defender | `russo-spades-10` | When played, Discover a Servitor from the top five. Changing Front — Permanent Storehouse. When this attack differs in suit from your previous attack, the triggering friendly card gets +1 value. Winter Oath Defender carries the winter tradition into the convergence. |
| J♠ | servitor | Winter Winter Envoy | `russo-spades-jack` | Countermarch — When this blocks an attacker of a different suit, this gets +2 value. Winter Winter Envoy carries the winter tradition into the convergence. |
| Q♠ | storehouse | Winter Hearth Matriarch | `russo-spades-queen` | Village Compact — Permanent Storehouse. When this attacks or blocks while you occupy at least two lanes, the triggering friendly card gets +2 value. Winter Hearth Matriarch carries the winter tradition into the convergence. |
| K♠ | servitor | Winter Forest Marshal | `russo-spades-king` | Remembered Winter — When this attacks or blocks while your discard contains a card sharing its suit or value, this gets +2 value. Winter Forest Marshal carries the winter tradition into the convergence. |
| A♠ | storehouse | Winter Long Winter Bear | `russo-spades-ace` | Long-Thaw Reserve — Permanent Storehouse. When this attacks or blocks while your lanes include both its suit and a different suit, the triggering friendly card gets +2 value. Winter Long Winter Bear carries the winter tradition into the convergence. |
| 2♥ | servitor | Hearth Snow Scout | `russo-hearts-2` | Winter Line — When this attacks from a lane, this gets +1 value. Hearth Snow Scout carries the hearth tradition into the convergence. |
| 3♥ | servitor | Hearth Store Keeper | `russo-hearts-3` | First Watch — When this attacks or blocks while a card in your hand shares its suit, this gets +1 value. Hearth Store Keeper carries the hearth tradition into the convergence. |
| 4♥ | servitor | Hearth Pine Guard | `russo-hearts-4` | Scarred Veteran — When this blocks a higher-value attacker, this gets +1 value. Hearth Pine Guard carries the hearth tradition into the convergence. |
| 5♥ | servitor | Hearth Hearth Worker | `russo-hearts-5` | Road Patrol — When this attacks after a lower-value card was played, this gets +1 value. Hearth Hearth Worker carries the hearth tradition into the convergence. |
| 6♥ | servitor | Hearth Ice Road Warden | `russo-hearts-6` | Shared Store — When this is your third or later attack of the turn, this gets +1 value. Hearth Ice Road Warden carries the hearth tradition into the convergence. |
| 7♥ | servitor | Hearth Common Steward | `russo-hearts-7` | Bear's Reversal — When this attack differs in suit from your previous attack, this gets +1 value. Hearth Common Steward carries the hearth tradition into the convergence. |
| 8♥ | servitor | Hearth Foundry Captain | `russo-hearts-8` | Thawing Advance — When this blocks an attacker of a different suit, this gets +1 value. Hearth Foundry Captain carries the hearth tradition into the convergence. |
| 9♥ | servitor | Hearth Thaw Engineer | `russo-hearts-9` | Late Muster — When this attacks or blocks while you occupy at least two lanes, this gets +1 value. Hearth Thaw Engineer carries the hearth tradition into the convergence. |
| 10♥ | storehouse | Hearth Oath Defender | `russo-hearts-10` | Changing Front — Permanent Storehouse. When this attacks or blocks while your discard contains a card sharing its suit or value, the triggering friendly card gets +1 value. Hearth Oath Defender carries the hearth tradition into the convergence. |
| J♥ | servitor | Hearth Winter Envoy | `russo-hearts-jack` | Countermarch — When this attacks or blocks while your lanes include both its suit and a different suit, this gets +2 value. Hearth Winter Envoy carries the hearth tradition into the convergence. |
| Q♥ | storehouse | Hearth Hearth Matriarch | `russo-hearts-queen` | Village Compact — Permanent Storehouse. When this blocks from a lane, the triggering friendly card gets +2 value. Hearth Hearth Matriarch carries the hearth tradition into the convergence. |
| K♥ | servitor | Hearth Forest Marshal | `russo-hearts-king` | Remembered Winter — On your first block each turn, this gets +2 value. Hearth Forest Marshal carries the hearth tradition into the convergence. |
| A♥ | storehouse | Hearth Long Winter Bear | `russo-hearts-ace` | Long-Thaw Reserve — Permanent Storehouse. If you have taken damage this turn, when this attacks, the triggering friendly card gets +2 value. Hearth Long Winter Bear carries the hearth tradition into the convergence. |
| 2♦ | servitor | Iron Snow Scout | `russo-diamonds-2` | Winter Line — When this attacks after a lower-value card was played, this gets +1 value. Iron Snow Scout carries the iron tradition into the convergence. |
| 3♦ | servitor | Iron Store Keeper | `russo-diamonds-3` | First Watch — When this is your third or later attack of the turn, this gets +1 value. Iron Store Keeper carries the iron tradition into the convergence. |
| 4♦ | servitor | Iron Pine Guard | `russo-diamonds-4` | Scarred Veteran — When this attack differs in suit from your previous attack, this gets +1 value. Iron Pine Guard carries the iron tradition into the convergence. |
| 5♦ | servitor | Iron Hearth Worker | `russo-diamonds-5` | Road Patrol — When this blocks an attacker of a different suit, this gets +1 value. Iron Hearth Worker carries the iron tradition into the convergence. |
| 6♦ | servitor | Iron Ice Road Warden | `russo-diamonds-6` | Shared Store — When this attacks or blocks while you occupy at least two lanes, this gets +1 value. Iron Ice Road Warden carries the iron tradition into the convergence. |
| 7♦ | servitor | Iron Common Steward | `russo-diamonds-7` | Bear's Reversal — When this attacks or blocks while your discard contains a card sharing its suit or value, this gets +1 value. Iron Common Steward carries the iron tradition into the convergence. |
| 8♦ | servitor | Iron Foundry Captain | `russo-diamonds-8` | Thawing Advance — When this attacks or blocks while your lanes include both its suit and a different suit, this gets +1 value. Iron Foundry Captain carries the iron tradition into the convergence. |
| 9♦ | servitor | Iron Thaw Engineer | `russo-diamonds-9` | Late Muster — When this blocks from a lane, this gets +1 value. Iron Thaw Engineer carries the iron tradition into the convergence. |
| 10♦ | storehouse | Iron Oath Defender | `russo-diamonds-10` | Changing Front — Permanent Storehouse. On your first block each turn, the triggering friendly card gets +1 value. Iron Oath Defender carries the iron tradition into the convergence. |
| J♦ | servitor | Iron Winter Envoy | `russo-diamonds-jack` | Countermarch — If you have taken damage this turn, when this attacks, this gets +2 value. Iron Winter Envoy carries the iron tradition into the convergence. |
| Q♦ | storehouse | Iron Hearth Matriarch | `russo-diamonds-queen` | Village Compact — Permanent Storehouse. When this attacks from a lane, the triggering friendly card gets +2 value. Iron Hearth Matriarch carries the iron tradition into the convergence. |
| K♦ | servitor | Iron Forest Marshal | `russo-diamonds-king` | Remembered Winter — When this attacks or blocks while a card in your hand shares its suit, this gets +2 value. Iron Forest Marshal carries the iron tradition into the convergence. |
| A♦ | storehouse | Iron Long Winter Bear | `russo-diamonds-ace` | Long-Thaw Reserve — Permanent Storehouse. When this blocks a higher-value attacker, the triggering friendly card gets +2 value. Iron Long Winter Bear carries the iron tradition into the convergence. |
| 2♣ | servitor | Forest Snow Scout | `russo-clubs-2` | Winter Line — When this blocks an attacker of a different suit, this gets +1 value. Forest Snow Scout carries the forest tradition into the convergence. |
| 3♣ | servitor | Forest Store Keeper | `russo-clubs-3` | First Watch — When this attacks or blocks while you occupy at least two lanes, this gets +1 value. Forest Store Keeper carries the forest tradition into the convergence. |
| 4♣ | servitor | Forest Pine Guard | `russo-clubs-4` | Scarred Veteran — When this attacks or blocks while your discard contains a card sharing its suit or value, this gets +1 value. Forest Pine Guard carries the forest tradition into the convergence. |
| 5♣ | servitor | Forest Hearth Worker | `russo-clubs-5` | Road Patrol — When this attacks or blocks while your lanes include both its suit and a different suit, this gets +1 value. Forest Hearth Worker carries the forest tradition into the convergence. |
| 6♣ | servitor | Forest Ice Road Warden | `russo-clubs-6` | Shared Store — When this blocks from a lane, this gets +1 value. Forest Ice Road Warden carries the forest tradition into the convergence. |
| 7♣ | servitor | Forest Common Steward | `russo-clubs-7` | Bear's Reversal — On your first block each turn, this gets +1 value. Forest Common Steward carries the forest tradition into the convergence. |
| 8♣ | servitor | Forest Foundry Captain | `russo-clubs-8` | Thawing Advance — If you have taken damage this turn, when this attacks, this gets +1 value. Forest Foundry Captain carries the forest tradition into the convergence. |
| 9♣ | servitor | Forest Thaw Engineer | `russo-clubs-9` | Late Muster — When this attacks from a lane, this gets +1 value. Forest Thaw Engineer carries the forest tradition into the convergence. |
| 10♣ | storehouse | Forest Oath Defender | `russo-clubs-10` | Changing Front — Permanent Storehouse. When this attacks or blocks while a card in your hand shares its suit, the triggering friendly card gets +1 value. Forest Oath Defender carries the forest tradition into the convergence. |
| J♣ | servitor | Forest Winter Envoy | `russo-clubs-jack` | Countermarch — When this blocks a higher-value attacker, this gets +2 value. Forest Winter Envoy carries the forest tradition into the convergence. |
| Q♣ | storehouse | Forest Hearth Matriarch | `russo-clubs-queen` | Village Compact — Permanent Storehouse. When this attacks after a lower-value card was played, the triggering friendly card gets +2 value. Forest Hearth Matriarch carries the forest tradition into the convergence. |
| K♣ | servitor | Forest Forest Marshal | `russo-clubs-king` | Remembered Winter — When this is your third or later attack of the turn, this gets +2 value. Forest Forest Marshal carries the forest tradition into the convergence. |
| A♣ | storehouse | Forest Long Winter Bear | `russo-clubs-ace` | Long-Thaw Reserve — Permanent Storehouse. When this attack differs in suit from your previous attack, the triggering friendly card gets +2 value. Forest Long Winter Bear carries the forest tradition into the convergence. |

## Khejari

- Faction ID: `khevar`
- Signature card type: **Verdict**
- Standard playing cards: **52**
- Constructed replacement cards: **52**

### Faction cards

| Role | Name | Ability | Rules text |
|---|---|---|---|
| Commander | Pharaoh Atenkar | — | Judgment — Power is legitimate only when the scale, the evidence, and the cost of the verdict remain visible. |
| General | Archivist Meret | — | Open Ledger — Preserve testimony that neither throne nor machine can silently revise. |
| City | Iru-Nemeth | — | Hall of the Living Scale — Every verdict enters the public record beside the name of the judge who gave it. |

### Constructed replacement cards

| Slot | Type | Name | Card ID | Rules text |
|---:|---|---|---|---|
| 2♠ | servitor | Guarded Scale Initiate | `khevar-spades-2` | Opening Testimony — On your first block each turn, this gets +1 value. Guarded Scale Initiate carries the guarded tradition into the convergence. |
| 3♠ | servitor | Guarded Reed Witness | `khevar-spades-3` | Burden of Proof — When this blocks a higher-value attacker, this gets +1 value. Guarded Reed Witness carries the guarded tradition into the convergence. |
| 4♠ | servitor | Guarded Scarab Guard | `khevar-spades-4` | Concordant Evidence — When this matches the attacking card's suit, this gets +1 value. Guarded Scarab Guard carries the guarded tradition into the convergence. |
| 5♠ | servitor | Guarded Name Advocate | `khevar-spades-5` | Contrary Witness — When this blocks an attacker of a different suit, this gets +1 value. Guarded Name Advocate carries the guarded tradition into the convergence. |
| 6♠ | servitor | Guarded Granary Assessor | `khevar-spades-6` | Merciful Stay — When this is your second or later block of the turn, this gets +1 value. Guarded Granary Assessor carries the guarded tradition into the convergence. |
| 7♠ | servitor | Guarded Flood Magistrate | `khevar-spades-7` | Corroboration — When this attack matches the suit of your previous attack, this gets +1 value. Guarded Flood Magistrate carries the guarded tradition into the convergence. |
| 8♠ | servitor | Guarded Ledger Runner | `khevar-spades-8` | Rising Case — When this attacks after a lower-value card was played, this gets +1 value. Guarded Ledger Runner carries the guarded tradition into the convergence. |
| 9♠ | servitor | Guarded Tomb Examiner | `khevar-spades-9` | First Verdict — On your first attack each turn, this gets +1 value. Guarded Tomb Examiner carries the guarded tradition into the convergence. |
| 10♠ | verdict | Guarded Public Scribe | `khevar-spades-10` | Guard the Scale — Permanent Verdict. When played, Discover a Servitor from the top five. When this blocks from a lane, the triggering friendly card gets +1 value. Guarded Public Scribe carries the guarded tradition into the convergence. |
| J♠ | servitor | Guarded Coronation Witness | `khevar-spades-jack` | Counter-Omen — When this attacks or blocks with parity opposite your omen, this gets +2 value. Guarded Coronation Witness carries the guarded tradition into the convergence. |
| Q♠ | verdict | Guarded River Matriarch | `khevar-spades-queen` | Balanced Omen — Permanent Verdict. When this attacks or blocks with parity matching your omen, the triggering friendly card gets +2 value. Guarded River Matriarch carries the guarded tradition into the convergence. |
| K♠ | servitor | Guarded Scale Commander | `khevar-spades-king` | Public Court — When this attacks or blocks while you occupy at least two lanes, this gets +2 value. If you control a Verdict, it gets +1 additional value when this condition is met. Guarded Scale Commander carries the guarded tradition into the convergence. |
| A♠ | verdict | Guarded Atenkar's Judgment | `khevar-spades-ace` | Ancestral Record — Permanent Verdict. When this attacks or blocks while your discard contains a card sharing its suit or value, the triggering friendly card gets +2 value. Guarded Atenkar's Judgment carries the guarded tradition into the convergence. |
| 2♥ | servitor | Merciful Scale Initiate | `khevar-hearts-2` | Opening Testimony — When this blocks an attacker of a different suit, this gets +1 value. Merciful Scale Initiate carries the merciful tradition into the convergence. |
| 3♥ | servitor | Merciful Reed Witness | `khevar-hearts-3` | Burden of Proof — When this is your second or later block of the turn, this gets +1 value. Merciful Reed Witness carries the merciful tradition into the convergence. |
| 4♥ | servitor | Merciful Scarab Guard | `khevar-hearts-4` | Concordant Evidence — When this attack matches the suit of your previous attack, this gets +1 value. Merciful Scarab Guard carries the merciful tradition into the convergence. |
| 5♥ | servitor | Merciful Name Advocate | `khevar-hearts-5` | Contrary Witness — When this attacks after a lower-value card was played, this gets +1 value. Merciful Name Advocate carries the merciful tradition into the convergence. |
| 6♥ | servitor | Merciful Granary Assessor | `khevar-hearts-6` | Merciful Stay — On your first attack each turn, this gets +1 value. Merciful Granary Assessor carries the merciful tradition into the convergence. |
| 7♥ | servitor | Merciful Flood Magistrate | `khevar-hearts-7` | Corroboration — When this blocks from a lane, this gets +1 value. Merciful Flood Magistrate carries the merciful tradition into the convergence. |
| 8♥ | servitor | Merciful Ledger Runner | `khevar-hearts-8` | Rising Case — When this attacks or blocks with parity opposite your omen, this gets +1 value. Merciful Ledger Runner carries the merciful tradition into the convergence. |
| 9♥ | servitor | Merciful Tomb Examiner | `khevar-hearts-9` | First Verdict — When this attacks or blocks with parity matching your omen, this gets +1 value. Merciful Tomb Examiner carries the merciful tradition into the convergence. |
| 10♥ | verdict | Merciful Public Scribe | `khevar-hearts-10` | Guard the Scale — Permanent Verdict. When this attacks or blocks while you occupy at least two lanes, the triggering friendly card gets +1 value. Merciful Public Scribe carries the merciful tradition into the convergence. |
| J♥ | servitor | Merciful Coronation Witness | `khevar-hearts-jack` | Counter-Omen — When this attacks or blocks while your discard contains a card sharing its suit or value, this gets +2 value. Merciful Coronation Witness carries the merciful tradition into the convergence. |
| Q♥ | verdict | Merciful River Matriarch | `khevar-hearts-queen` | Balanced Omen — Permanent Verdict. On your first block each turn, the triggering friendly card gets +2 value. Merciful River Matriarch carries the merciful tradition into the convergence. |
| K♥ | servitor | Merciful Scale Commander | `khevar-hearts-king` | Public Court — When this blocks a higher-value attacker, this gets +2 value. If you control a Verdict, it gets +1 additional value when this condition is met. Merciful Scale Commander carries the merciful tradition into the convergence. |
| A♥ | verdict | Merciful Atenkar's Judgment | `khevar-hearts-ace` | Ancestral Record — Permanent Verdict. When this matches the attacking card's suit, the triggering friendly card gets +2 value. Merciful Atenkar's Judgment carries the merciful tradition into the convergence. |
| 2♦ | servitor | Truth-Bearing Scale Initiate | `khevar-diamonds-2` | Opening Testimony — When this attacks after a lower-value card was played, this gets +1 value. Truth-Bearing Scale Initiate carries the truth-bearing tradition into the convergence. |
| 3♦ | servitor | Truth-Bearing Reed Witness | `khevar-diamonds-3` | Burden of Proof — On your first attack each turn, this gets +1 value. Truth-Bearing Reed Witness carries the truth-bearing tradition into the convergence. |
| 4♦ | servitor | Truth-Bearing Scarab Guard | `khevar-diamonds-4` | Concordant Evidence — When this blocks from a lane, this gets +1 value. Truth-Bearing Scarab Guard carries the truth-bearing tradition into the convergence. |
| 5♦ | servitor | Truth-Bearing Name Advocate | `khevar-diamonds-5` | Contrary Witness — When this attacks or blocks with parity opposite your omen, this gets +1 value. Truth-Bearing Name Advocate carries the truth-bearing tradition into the convergence. |
| 6♦ | servitor | Truth-Bearing Granary Assessor | `khevar-diamonds-6` | Merciful Stay — When this attacks or blocks with parity matching your omen, this gets +1 value. Truth-Bearing Granary Assessor carries the truth-bearing tradition into the convergence. |
| 7♦ | servitor | Truth-Bearing Flood Magistrate | `khevar-diamonds-7` | Corroboration — When this attacks or blocks while you occupy at least two lanes, this gets +1 value. Truth-Bearing Flood Magistrate carries the truth-bearing tradition into the convergence. |
| 8♦ | servitor | Truth-Bearing Ledger Runner | `khevar-diamonds-8` | Rising Case — When this attacks or blocks while your discard contains a card sharing its suit or value, this gets +1 value. Truth-Bearing Ledger Runner carries the truth-bearing tradition into the convergence. |
| 9♦ | servitor | Truth-Bearing Tomb Examiner | `khevar-diamonds-9` | First Verdict — On your first block each turn, this gets +1 value. Truth-Bearing Tomb Examiner carries the truth-bearing tradition into the convergence. |
| 10♦ | verdict | Truth-Bearing Public Scribe | `khevar-diamonds-10` | Guard the Scale — Permanent Verdict. When this blocks a higher-value attacker, the triggering friendly card gets +1 value. Truth-Bearing Public Scribe carries the truth-bearing tradition into the convergence. |
| J♦ | servitor | Truth-Bearing Coronation Witness | `khevar-diamonds-jack` | Counter-Omen — When this matches the attacking card's suit, this gets +2 value. Truth-Bearing Coronation Witness carries the truth-bearing tradition into the convergence. |
| Q♦ | verdict | Truth-Bearing River Matriarch | `khevar-diamonds-queen` | Balanced Omen — Permanent Verdict. When this blocks an attacker of a different suit, the triggering friendly card gets +2 value. Truth-Bearing River Matriarch carries the truth-bearing tradition into the convergence. |
| K♦ | servitor | Truth-Bearing Scale Commander | `khevar-diamonds-king` | Public Court — When this is your second or later block of the turn, this gets +2 value. If you control a Verdict, it gets +1 additional value when this condition is met. Truth-Bearing Scale Commander carries the truth-bearing tradition into the convergence. |
| A♦ | verdict | Truth-Bearing Atenkar's Judgment | `khevar-diamonds-ace` | Ancestral Record — Permanent Verdict. When this attack matches the suit of your previous attack, the triggering friendly card gets +2 value. Truth-Bearing Atenkar's Judgment carries the truth-bearing tradition into the convergence. |
| 2♣ | servitor | Sentenced Scale Initiate | `khevar-clubs-2` | Opening Testimony — When this attacks or blocks with parity opposite your omen, this gets +1 value. Sentenced Scale Initiate carries the sentenced tradition into the convergence. |
| 3♣ | servitor | Sentenced Reed Witness | `khevar-clubs-3` | Burden of Proof — When this attacks or blocks with parity matching your omen, this gets +1 value. Sentenced Reed Witness carries the sentenced tradition into the convergence. |
| 4♣ | servitor | Sentenced Scarab Guard | `khevar-clubs-4` | Concordant Evidence — When this attacks or blocks while you occupy at least two lanes, this gets +1 value. Sentenced Scarab Guard carries the sentenced tradition into the convergence. |
| 5♣ | servitor | Sentenced Name Advocate | `khevar-clubs-5` | Contrary Witness — When this attacks or blocks while your discard contains a card sharing its suit or value, this gets +1 value. Sentenced Name Advocate carries the sentenced tradition into the convergence. |
| 6♣ | servitor | Sentenced Granary Assessor | `khevar-clubs-6` | Merciful Stay — On your first block each turn, this gets +1 value. Sentenced Granary Assessor carries the sentenced tradition into the convergence. |
| 7♣ | servitor | Sentenced Flood Magistrate | `khevar-clubs-7` | Corroboration — When this blocks a higher-value attacker, this gets +1 value. Sentenced Flood Magistrate carries the sentenced tradition into the convergence. |
| 8♣ | servitor | Sentenced Ledger Runner | `khevar-clubs-8` | Rising Case — When this matches the attacking card's suit, this gets +1 value. Sentenced Ledger Runner carries the sentenced tradition into the convergence. |
| 9♣ | servitor | Sentenced Tomb Examiner | `khevar-clubs-9` | First Verdict — When this blocks an attacker of a different suit, this gets +1 value. Sentenced Tomb Examiner carries the sentenced tradition into the convergence. |
| 10♣ | verdict | Sentenced Public Scribe | `khevar-clubs-10` | Guard the Scale — Permanent Verdict. When this is your second or later block of the turn, the triggering friendly card gets +1 value. Sentenced Public Scribe carries the sentenced tradition into the convergence. |
| J♣ | servitor | Sentenced Coronation Witness | `khevar-clubs-jack` | Counter-Omen — When this attack matches the suit of your previous attack, this gets +2 value. Sentenced Coronation Witness carries the sentenced tradition into the convergence. |
| Q♣ | verdict | Sentenced River Matriarch | `khevar-clubs-queen` | Balanced Omen — Permanent Verdict. When this attacks after a lower-value card was played, the triggering friendly card gets +2 value. Sentenced River Matriarch carries the sentenced tradition into the convergence. |
| K♣ | servitor | Sentenced Scale Commander | `khevar-clubs-king` | Public Court — On your first attack each turn, this gets +2 value. If you control a Verdict, it gets +1 additional value when this condition is met. Sentenced Scale Commander carries the sentenced tradition into the convergence. |
| A♣ | verdict | Sentenced Atenkar's Judgment | `khevar-clubs-ace` | Ancestral Record — Permanent Verdict. When this blocks from a lane, the triggering friendly card gets +2 value. Sentenced Atenkar's Judgment carries the sentenced tradition into the convergence. |

## Varkyn

- Faction ID: `vardun`
- Signature card type: **Oath**
- Standard playing cards: **52**
- Constructed replacement cards: **52**

### Faction cards

| Role | Name | Ability | Rules text |
|---|---|---|---|
| Commander | Ulfrik Ironjaw | — | Wolf-Oath — Unify the clans through promises they can challenge, remember, and demand that you keep. |
| General | Veyra Fateweaver | — | Raven-Sight — A prophecy is a warning about choices, not permission to surrender them. |
| City | Skeldheim | — | The Broken Fjords — Wolf clans, sacred ravens, and longships bind a young kingdom whose unity is never finished. |

### Constructed replacement cards

| Slot | Type | Name | Card ID | Rules text |
|---:|---|---|---|---|
| 2♠ | servitor | Raiding Wolf Pup | `vardun-spades-2` | Longship Launch — When this attacks from a lane, this gets +1 value. Raiding Wolf Pup carries the raiding tradition into the convergence. |
| 3♠ | servitor | Raiding Raven Scout | `vardun-spades-3` | Shield Oath — On your first block each turn, this gets +1 value. Raiding Raven Scout carries the raiding tradition into the convergence. |
| 4♠ | servitor | Raiding Shield Guard | `vardun-spades-4` | Raven's First Cry — On your first attack each turn, this gets +1 value. Raiding Shield Guard carries the raiding tradition into the convergence. |
| 5♠ | servitor | Raiding Fjord Reader | `vardun-spades-5` | Saga's Climax — When this is your third or later attack of the turn, this gets +1 value. Raiding Fjord Reader carries the raiding tradition into the convergence. |
| 6♠ | servitor | Raiding Oath Keeper | `vardun-spades-6` | Fjord Guard — When this blocks from a lane, this gets +1 value. Raiding Oath Keeper carries the raiding tradition into the convergence. |
| 7♠ | servitor | Raiding Longship Runner | `vardun-spades-7` | Rising Boast — When this attacks after a lower-value card was played, this gets +1 value. Raiding Longship Runner carries the raiding tradition into the convergence. |
| 8♠ | servitor | Raiding Ice Navigator | `vardun-spades-8` | Repeated Vow — When this attack matches the suit of your previous attack, this gets +1 value. Raiding Ice Navigator carries the raiding tradition into the convergence. |
| 9♠ | servitor | Raiding Winter Raider | `vardun-spades-9` | Second Shieldwall — When this is your second or later block of the turn, this gets +1 value. Raiding Winter Raider carries the raiding tradition into the convergence. |
| 10♠ | oath | Raiding Wolf Captain | `vardun-spades-10` | Bloodied Promise — Permanent Oath. If you have taken damage this turn, when this attacks, the triggering friendly card gets +1 value. Raiding Wolf Captain carries the raiding tradition into the convergence. |
| J♠ | servitor | Raiding Clan Envoy | `vardun-spades-jack` | Giant-Slayer — When this blocks a higher-value attacker, this gets +2 value. Raiding Clan Envoy carries the raiding tradition into the convergence. |
| Q♠ | oath | Raiding Fate Matriarch | `vardun-spades-queen` | Towering Deed — Permanent Oath. When this attacks after a card at least 8 value lower, the triggering friendly card gets +2 value. Raiding Fate Matriarch carries the raiding tradition into the convergence. |
| K♠ | servitor | Raiding High Jarl | `vardun-spades-king` | Clan Muster — When this attacks or blocks while you occupy at least two lanes, this gets +2 value. If you control an Oath, it gets +1 additional value when this condition is met. Raiding High Jarl carries the raiding tradition into the convergence. |
| A♠ | oath | Raiding Ironjaw Legend | `vardun-spades-ace` | Unspent Oath — Permanent Oath. When this attacks or blocks while a card in your hand shares its suit, the triggering friendly card gets +2 value. Raiding Ironjaw Legend carries the raiding tradition into the convergence. |
| 2♥ | servitor | Kin-Bound Wolf Pup | `vardun-hearts-2` | Longship Launch — When this is your third or later attack of the turn, this gets +1 value. Kin-Bound Wolf Pup carries the kin-bound tradition into the convergence. |
| 3♥ | servitor | Kin-Bound Raven Scout | `vardun-hearts-3` | Shield Oath — When this blocks from a lane, this gets +1 value. Kin-Bound Raven Scout carries the kin-bound tradition into the convergence. |
| 4♥ | servitor | Kin-Bound Shield Guard | `vardun-hearts-4` | Raven's First Cry — When this attacks after a lower-value card was played, this gets +1 value. Kin-Bound Shield Guard carries the kin-bound tradition into the convergence. |
| 5♥ | servitor | Kin-Bound Fjord Reader | `vardun-hearts-5` | Saga's Climax — When this attack matches the suit of your previous attack, this gets +1 value. Kin-Bound Fjord Reader carries the kin-bound tradition into the convergence. |
| 6♥ | servitor | Kin-Bound Oath Keeper | `vardun-hearts-6` | Fjord Guard — When this is your second or later block of the turn, this gets +1 value. Kin-Bound Oath Keeper carries the kin-bound tradition into the convergence. |
| 7♥ | servitor | Kin-Bound Longship Runner | `vardun-hearts-7` | Rising Boast — If you have taken damage this turn, when this attacks, this gets +1 value. Kin-Bound Longship Runner carries the kin-bound tradition into the convergence. |
| 8♥ | servitor | Kin-Bound Ice Navigator | `vardun-hearts-8` | Repeated Vow — When this blocks a higher-value attacker, this gets +1 value. Kin-Bound Ice Navigator carries the kin-bound tradition into the convergence. |
| 9♥ | servitor | Kin-Bound Winter Raider | `vardun-hearts-9` | Second Shieldwall — When this attacks after a card at least 8 value lower, this gets +1 value. Kin-Bound Winter Raider carries the kin-bound tradition into the convergence. |
| 10♥ | oath | Kin-Bound Wolf Captain | `vardun-hearts-10` | Bloodied Promise — Permanent Oath. When this attacks or blocks while you occupy at least two lanes, the triggering friendly card gets +1 value. Kin-Bound Wolf Captain carries the kin-bound tradition into the convergence. |
| J♥ | servitor | Kin-Bound Clan Envoy | `vardun-hearts-jack` | Giant-Slayer — When this attacks or blocks while a card in your hand shares its suit, this gets +2 value. Kin-Bound Clan Envoy carries the kin-bound tradition into the convergence. |
| Q♥ | oath | Kin-Bound Fate Matriarch | `vardun-hearts-queen` | Towering Deed — Permanent Oath. When this attacks from a lane, the triggering friendly card gets +2 value. Kin-Bound Fate Matriarch carries the kin-bound tradition into the convergence. |
| K♥ | servitor | Kin-Bound High Jarl | `vardun-hearts-king` | Clan Muster — On your first block each turn, this gets +2 value. If you control an Oath, it gets +1 additional value when this condition is met. Kin-Bound High Jarl carries the kin-bound tradition into the convergence. |
| A♥ | oath | Kin-Bound Ironjaw Legend | `vardun-hearts-ace` | Unspent Oath — Permanent Oath. On your first attack each turn, the triggering friendly card gets +2 value. Kin-Bound Ironjaw Legend carries the kin-bound tradition into the convergence. |
| 2♦ | servitor | Fate-Seen Wolf Pup | `vardun-diamonds-2` | Longship Launch — When this attack matches the suit of your previous attack, this gets +1 value. Fate-Seen Wolf Pup carries the fate-seen tradition into the convergence. |
| 3♦ | servitor | Fate-Seen Raven Scout | `vardun-diamonds-3` | Shield Oath — When this is your second or later block of the turn, this gets +1 value. Fate-Seen Raven Scout carries the fate-seen tradition into the convergence. |
| 4♦ | servitor | Fate-Seen Shield Guard | `vardun-diamonds-4` | Raven's First Cry — If you have taken damage this turn, when this attacks, this gets +1 value. Fate-Seen Shield Guard carries the fate-seen tradition into the convergence. |
| 5♦ | servitor | Fate-Seen Fjord Reader | `vardun-diamonds-5` | Saga's Climax — When this blocks a higher-value attacker, this gets +1 value. Fate-Seen Fjord Reader carries the fate-seen tradition into the convergence. |
| 6♦ | servitor | Fate-Seen Oath Keeper | `vardun-diamonds-6` | Fjord Guard — When this attacks after a card at least 8 value lower, this gets +1 value. Fate-Seen Oath Keeper carries the fate-seen tradition into the convergence. |
| 7♦ | servitor | Fate-Seen Longship Runner | `vardun-diamonds-7` | Rising Boast — When this attacks or blocks while you occupy at least two lanes, this gets +1 value. Fate-Seen Longship Runner carries the fate-seen tradition into the convergence. |
| 8♦ | servitor | Fate-Seen Ice Navigator | `vardun-diamonds-8` | Repeated Vow — When this attacks or blocks while a card in your hand shares its suit, this gets +1 value. Fate-Seen Ice Navigator carries the fate-seen tradition into the convergence. |
| 9♦ | servitor | Fate-Seen Winter Raider | `vardun-diamonds-9` | Second Shieldwall — When this attacks from a lane, this gets +1 value. Fate-Seen Winter Raider carries the fate-seen tradition into the convergence. |
| 10♦ | oath | Fate-Seen Wolf Captain | `vardun-diamonds-10` | Bloodied Promise — Permanent Oath. When played, Discover a Servitor from the top five. On your first block each turn, the triggering friendly card gets +1 value. Fate-Seen Wolf Captain carries the fate-seen tradition into the convergence. |
| J♦ | servitor | Fate-Seen Clan Envoy | `vardun-diamonds-jack` | Giant-Slayer — On your first attack each turn, this gets +2 value. Fate-Seen Clan Envoy carries the fate-seen tradition into the convergence. |
| Q♦ | oath | Fate-Seen Fate Matriarch | `vardun-diamonds-queen` | Towering Deed — Permanent Oath. When this is your third or later attack of the turn, the triggering friendly card gets +2 value. Fate-Seen Fate Matriarch carries the fate-seen tradition into the convergence. |
| K♦ | servitor | Fate-Seen High Jarl | `vardun-diamonds-king` | Clan Muster — When this blocks from a lane, this gets +2 value. If you control an Oath, it gets +1 additional value when this condition is met. Fate-Seen High Jarl carries the fate-seen tradition into the convergence. |
| A♦ | oath | Fate-Seen Ironjaw Legend | `vardun-diamonds-ace` | Unspent Oath — Permanent Oath. When this attacks after a lower-value card was played, the triggering friendly card gets +2 value. Fate-Seen Ironjaw Legend carries the fate-seen tradition into the convergence. |
| 2♣ | servitor | Saga-Forged Wolf Pup | `vardun-clubs-2` | Longship Launch — When this blocks a higher-value attacker, this gets +1 value. Saga-Forged Wolf Pup carries the saga-forged tradition into the convergence. |
| 3♣ | servitor | Saga-Forged Raven Scout | `vardun-clubs-3` | Shield Oath — When this attacks after a card at least 8 value lower, this gets +1 value. Saga-Forged Raven Scout carries the saga-forged tradition into the convergence. |
| 4♣ | servitor | Saga-Forged Shield Guard | `vardun-clubs-4` | Raven's First Cry — When this attacks or blocks while you occupy at least two lanes, this gets +1 value. Saga-Forged Shield Guard carries the saga-forged tradition into the convergence. |
| 5♣ | servitor | Saga-Forged Fjord Reader | `vardun-clubs-5` | Saga's Climax — When this attacks or blocks while a card in your hand shares its suit, this gets +1 value. Saga-Forged Fjord Reader carries the saga-forged tradition into the convergence. |
| 6♣ | servitor | Saga-Forged Oath Keeper | `vardun-clubs-6` | Fjord Guard — When this attacks from a lane, this gets +1 value. Saga-Forged Oath Keeper carries the saga-forged tradition into the convergence. |
| 7♣ | servitor | Saga-Forged Longship Runner | `vardun-clubs-7` | Rising Boast — On your first block each turn, this gets +1 value. Saga-Forged Longship Runner carries the saga-forged tradition into the convergence. |
| 8♣ | servitor | Saga-Forged Ice Navigator | `vardun-clubs-8` | Repeated Vow — On your first attack each turn, this gets +1 value. Saga-Forged Ice Navigator carries the saga-forged tradition into the convergence. |
| 9♣ | servitor | Saga-Forged Winter Raider | `vardun-clubs-9` | Second Shieldwall — When this is your third or later attack of the turn, this gets +1 value. Saga-Forged Winter Raider carries the saga-forged tradition into the convergence. |
| 10♣ | oath | Saga-Forged Wolf Captain | `vardun-clubs-10` | Bloodied Promise — Permanent Oath. When this blocks from a lane, the triggering friendly card gets +1 value. Saga-Forged Wolf Captain carries the saga-forged tradition into the convergence. |
| J♣ | servitor | Saga-Forged Clan Envoy | `vardun-clubs-jack` | Giant-Slayer — When this attacks after a lower-value card was played, this gets +2 value. Saga-Forged Clan Envoy carries the saga-forged tradition into the convergence. |
| Q♣ | oath | Saga-Forged Fate Matriarch | `vardun-clubs-queen` | Towering Deed — Permanent Oath. When this attack matches the suit of your previous attack, the triggering friendly card gets +2 value. Saga-Forged Fate Matriarch carries the saga-forged tradition into the convergence. |
| K♣ | servitor | Saga-Forged High Jarl | `vardun-clubs-king` | Clan Muster — When this is your second or later block of the turn, this gets +2 value. If you control an Oath, it gets +1 additional value when this condition is met. Saga-Forged High Jarl carries the saga-forged tradition into the convergence. |
| A♣ | oath | Saga-Forged Ironjaw Legend | `vardun-clubs-ace` | Unspent Oath — Permanent Oath. If you have taken damage this turn, when this attacks, the triggering friendly card gets +2 value. Saga-Forged Ironjaw Legend carries the saga-forged tradition into the convergence. |

## Qhantari

- Faction ID: `qhantari`
- Signature card type: **Relay**
- Standard playing cards: **52**
- Constructed replacement cards: **52**

### Faction cards

| Role | Name | Ability | Rules text |
|---|---|---|---|
| Commander | Courier-General Amaru | — | Relay — Every lane is a station; every card should leave the next station stronger than it found it. |
| General | Killa Ropekeeper | — | Linked Roads — A route belongs to the communities that maintain, question, and survive it. |
| City | The High Storehouse | — | Terraced Reserve — Stored abundance matters only when the road can deliver it to need. |

### Constructed replacement cards

| Slot | Type | Name | Card ID | Rules text |
|---:|---|---|---|---|
| 2♠ | servitor | Mountain Knot Student | `qhantari-spades-2` | Mountain Station — When this blocks from a lane, this gets +1 value. Mountain Knot Student carries the mountain tradition into the convergence. |
| 3♠ | servitor | Mountain Terrace Runner | `qhantari-spades-3` | Uphill Dispatch — When this attacks after a lower-value card was played, this gets +1 value. Mountain Terrace Runner carries the mountain tradition into the convergence. |
| 4♠ | servitor | Mountain Bridge Keeper | `qhantari-spades-4` | Changed Courier — When this attack differs in suit from your previous attack, this gets +1 value. Mountain Bridge Keeper carries the mountain tradition into the convergence. |
| 5♠ | servitor | Mountain Storehouse Guide | `qhantari-spades-5` | Road Launch — When this attacks from a lane, this gets +1 value. Mountain Storehouse Guide carries the mountain tradition into the convergence. |
| 6♠ | servitor | Mountain Valley Witness | `qhantari-spades-6` | Cross-Valley Answer — When this blocks an attacker of a different suit, this gets +1 value. Mountain Valley Witness carries the mountain tradition into the convergence. |
| 7♠ | servitor | Mountain Relay Warden | `qhantari-spades-7` | Late Relay — When this is your third or later attack of the turn, this gets +1 value. Mountain Relay Warden carries the mountain tradition into the convergence. |
| 8♠ | servitor | Mountain Cloud Courier | `qhantari-spades-8` | Second Station — When this is your second or later block of the turn, this gets +1 value. Mountain Cloud Courier carries the mountain tradition into the convergence. |
| 9♠ | servitor | Mountain Road Convener | `qhantari-spades-9` | First Arrival — On your first attack each turn, this gets +1 value. Mountain Road Convener carries the mountain tradition into the convergence. |
| 10♠ | relay | Mountain Dispatch Captain | `qhantari-spades-10` | Bridge Rescue — Permanent Relay. When this blocks a higher-value attacker, the triggering friendly card gets +1 value. Mountain Dispatch Captain carries the mountain tradition into the convergence. |
| J♠ | servitor | Mountain Consent Envoy | `qhantari-spades-jack` | Many-Valley Signal — When this attacks or blocks while your lanes include both its suit and a different suit, this gets +2 value. Mountain Consent Envoy carries the mountain tradition into the convergence. |
| Q♠ | relay | Mountain Terrace Matriarch | `qhantari-spades-queen` | Linked Storehouses — Permanent Relay. When this attacks or blocks while you occupy at least two lanes, the triggering friendly card gets +2 value. Mountain Terrace Matriarch carries the mountain tradition into the convergence. |
| K♠ | servitor | Mountain Rope Marshal | `qhantari-spades-king` | Summit Handoff — When this attacks after a card at least 8 value lower, this gets +2 value. If you control a Relay, it gets +1 additional value when this condition is met. Mountain Rope Marshal carries the mountain tradition into the convergence. |
| A♠ | relay | Mountain Last Relay | `qhantari-spades-ace` | Waiting Courier — Permanent Relay. When this attacks or blocks while a card in your hand shares its suit, the triggering friendly card gets +2 value. Mountain Last Relay carries the mountain tradition into the convergence. |
| 2♥ | servitor | Linked Knot Student | `qhantari-hearts-2` | Mountain Station — When this attacks from a lane, this gets +1 value. Linked Knot Student carries the linked tradition into the convergence. |
| 3♥ | servitor | Linked Terrace Runner | `qhantari-hearts-3` | Uphill Dispatch — When this blocks an attacker of a different suit, this gets +1 value. Linked Terrace Runner carries the linked tradition into the convergence. |
| 4♥ | servitor | Linked Bridge Keeper | `qhantari-hearts-4` | Changed Courier — When this is your third or later attack of the turn, this gets +1 value. Linked Bridge Keeper carries the linked tradition into the convergence. |
| 5♥ | servitor | Linked Storehouse Guide | `qhantari-hearts-5` | Road Launch — When this is your second or later block of the turn, this gets +1 value. Linked Storehouse Guide carries the linked tradition into the convergence. |
| 6♥ | servitor | Linked Valley Witness | `qhantari-hearts-6` | Cross-Valley Answer — On your first attack each turn, this gets +1 value. Linked Valley Witness carries the linked tradition into the convergence. |
| 7♥ | servitor | Linked Relay Warden | `qhantari-hearts-7` | Late Relay — When this blocks a higher-value attacker, this gets +1 value. Linked Relay Warden carries the linked tradition into the convergence. |
| 8♥ | servitor | Linked Cloud Courier | `qhantari-hearts-8` | Second Station — When this attacks or blocks while your lanes include both its suit and a different suit, this gets +1 value. Linked Cloud Courier carries the linked tradition into the convergence. |
| 9♥ | servitor | Linked Road Convener | `qhantari-hearts-9` | First Arrival — When this attacks or blocks while you occupy at least two lanes, this gets +1 value. Linked Road Convener carries the linked tradition into the convergence. |
| 10♥ | relay | Linked Dispatch Captain | `qhantari-hearts-10` | Bridge Rescue — Permanent Relay. When this attacks after a card at least 8 value lower, the triggering friendly card gets +1 value. Linked Dispatch Captain carries the linked tradition into the convergence. |
| J♥ | servitor | Linked Consent Envoy | `qhantari-hearts-jack` | Many-Valley Signal — When this attacks or blocks while a card in your hand shares its suit, this gets +2 value. Linked Consent Envoy carries the linked tradition into the convergence. |
| Q♥ | relay | Linked Terrace Matriarch | `qhantari-hearts-queen` | Linked Storehouses — Permanent Relay. When this blocks from a lane, the triggering friendly card gets +2 value. Linked Terrace Matriarch carries the linked tradition into the convergence. |
| K♥ | servitor | Linked Rope Marshal | `qhantari-hearts-king` | Summit Handoff — When this attacks after a lower-value card was played, this gets +2 value. If you control a Relay, it gets +1 additional value when this condition is met. Linked Rope Marshal carries the linked tradition into the convergence. |
| A♥ | relay | Linked Last Relay | `qhantari-hearts-ace` | Waiting Courier — Permanent Relay. When this attack differs in suit from your previous attack, the triggering friendly card gets +2 value. Linked Last Relay carries the linked tradition into the convergence. |
| 2♦ | servitor | High-Road Knot Student | `qhantari-diamonds-2` | Mountain Station — When this is your second or later block of the turn, this gets +1 value. High-Road Knot Student carries the high-road tradition into the convergence. |
| 3♦ | servitor | High-Road Terrace Runner | `qhantari-diamonds-3` | Uphill Dispatch — On your first attack each turn, this gets +1 value. High-Road Terrace Runner carries the high-road tradition into the convergence. |
| 4♦ | servitor | High-Road Bridge Keeper | `qhantari-diamonds-4` | Changed Courier — When this blocks a higher-value attacker, this gets +1 value. High-Road Bridge Keeper carries the high-road tradition into the convergence. |
| 5♦ | servitor | High-Road Storehouse Guide | `qhantari-diamonds-5` | Road Launch — When this attacks or blocks while your lanes include both its suit and a different suit, this gets +1 value. High-Road Storehouse Guide carries the high-road tradition into the convergence. |
| 6♦ | servitor | High-Road Valley Witness | `qhantari-diamonds-6` | Cross-Valley Answer — When this attacks or blocks while you occupy at least two lanes, this gets +1 value. High-Road Valley Witness carries the high-road tradition into the convergence. |
| 7♦ | servitor | High-Road Relay Warden | `qhantari-diamonds-7` | Late Relay — When this attacks after a card at least 8 value lower, this gets +1 value. High-Road Relay Warden carries the high-road tradition into the convergence. |
| 8♦ | servitor | High-Road Cloud Courier | `qhantari-diamonds-8` | Second Station — When this attacks or blocks while a card in your hand shares its suit, this gets +1 value. High-Road Cloud Courier carries the high-road tradition into the convergence. |
| 9♦ | servitor | High-Road Road Convener | `qhantari-diamonds-9` | First Arrival — When this blocks from a lane, this gets +1 value. High-Road Road Convener carries the high-road tradition into the convergence. |
| 10♦ | relay | High-Road Dispatch Captain | `qhantari-diamonds-10` | Bridge Rescue — Permanent Relay. When this attacks after a lower-value card was played, the triggering friendly card gets +1 value. High-Road Dispatch Captain carries the high-road tradition into the convergence. |
| J♦ | servitor | High-Road Consent Envoy | `qhantari-diamonds-jack` | Many-Valley Signal — When this attack differs in suit from your previous attack, this gets +2 value. High-Road Consent Envoy carries the high-road tradition into the convergence. |
| Q♦ | relay | High-Road Terrace Matriarch | `qhantari-diamonds-queen` | Linked Storehouses — Permanent Relay. When this attacks from a lane, the triggering friendly card gets +2 value. High-Road Terrace Matriarch carries the high-road tradition into the convergence. |
| K♦ | servitor | High-Road Rope Marshal | `qhantari-diamonds-king` | Summit Handoff — When this blocks an attacker of a different suit, this gets +2 value. If you control a Relay, it gets +1 additional value when this condition is met. High-Road Rope Marshal carries the high-road tradition into the convergence. |
| A♦ | relay | High-Road Last Relay | `qhantari-diamonds-ace` | Waiting Courier — Permanent Relay. When this is your third or later attack of the turn, the triggering friendly card gets +2 value. High-Road Last Relay carries the high-road tradition into the convergence. |
| 2♣ | servitor | Courier Knot Student | `qhantari-clubs-2` | Mountain Station — When this attacks or blocks while your lanes include both its suit and a different suit, this gets +1 value. Courier Knot Student carries the courier tradition into the convergence. |
| 3♣ | servitor | Courier Terrace Runner | `qhantari-clubs-3` | Uphill Dispatch — When this attacks or blocks while you occupy at least two lanes, this gets +1 value. Courier Terrace Runner carries the courier tradition into the convergence. |
| 4♣ | servitor | Courier Bridge Keeper | `qhantari-clubs-4` | Changed Courier — When this attacks after a card at least 8 value lower, this gets +1 value. Courier Bridge Keeper carries the courier tradition into the convergence. |
| 5♣ | servitor | Courier Storehouse Guide | `qhantari-clubs-5` | Road Launch — When this attacks or blocks while a card in your hand shares its suit, this gets +1 value. Courier Storehouse Guide carries the courier tradition into the convergence. |
| 6♣ | servitor | Courier Valley Witness | `qhantari-clubs-6` | Cross-Valley Answer — When this blocks from a lane, this gets +1 value. Courier Valley Witness carries the courier tradition into the convergence. |
| 7♣ | servitor | Courier Relay Warden | `qhantari-clubs-7` | Late Relay — When this attacks after a lower-value card was played, this gets +1 value. Courier Relay Warden carries the courier tradition into the convergence. |
| 8♣ | servitor | Courier Cloud Courier | `qhantari-clubs-8` | Second Station — When this attack differs in suit from your previous attack, this gets +1 value. Courier Cloud Courier carries the courier tradition into the convergence. |
| 9♣ | servitor | Courier Road Convener | `qhantari-clubs-9` | First Arrival — When this attacks from a lane, this gets +1 value. Courier Road Convener carries the courier tradition into the convergence. |
| 10♣ | relay | Courier Dispatch Captain | `qhantari-clubs-10` | Bridge Rescue — Permanent Relay. When played, Discover a Relay from the top five. When this blocks an attacker of a different suit, the triggering friendly card gets +1 value. Courier Dispatch Captain carries the courier tradition into the convergence. |
| J♣ | servitor | Courier Consent Envoy | `qhantari-clubs-jack` | Many-Valley Signal — When this is your third or later attack of the turn, this gets +2 value. Courier Consent Envoy carries the courier tradition into the convergence. |
| Q♣ | relay | Courier Terrace Matriarch | `qhantari-clubs-queen` | Linked Storehouses — Permanent Relay. When this is your second or later block of the turn, the triggering friendly card gets +2 value. Courier Terrace Matriarch carries the courier tradition into the convergence. |
| K♣ | servitor | Courier Rope Marshal | `qhantari-clubs-king` | Summit Handoff — On your first attack each turn, this gets +2 value. If you control a Relay, it gets +1 additional value when this condition is met. Courier Rope Marshal carries the courier tradition into the convergence. |
| A♣ | relay | Courier Last Relay | `qhantari-clubs-ace` | Waiting Courier — Permanent Relay. When this blocks a higher-value attacker, the triggering friendly card gets +2 value. Courier Last Relay carries the courier tradition into the convergence. |

## Sahravi

- Faction ID: `sahravi`
- Signature card type: **Commission**
- Standard playing cards: **52**
- Constructed replacement cards: **52**

### Faction cards

| Role | Name | Ability | Rules text |
|---|---|---|---|
| Commander | Commander Naya | — | Commission — A promise becomes power only when its cost, beneficiary, and witness remain legible. |
| General | Idris of the Open Ledger | — | Counter-Signature — Trust is not innocence; it is a system that makes deception answerable. |
| City | Sahra Gate | — | Caravan University — Gold moves goods, scholarship moves meaning, and neither travels without people. |

### Constructed replacement cards

| Slot | Type | Name | Card ID | Rules text |
|---:|---|---|---|---|
| 2♠ | servitor | Caravan Ink Student | `sahravi-spades-2` | New Bargain — When this attack differs in suit from your previous attack, this gets +1 value. Caravan Ink Student carries the caravan tradition into the convergence. |
| 3♠ | servitor | Caravan Well Guide | `sahravi-spades-3` | House Guarantee — On your first block each turn, this gets +1 value. Caravan Well Guide carries the caravan tradition into the convergence. |
| 4♠ | servitor | Caravan Salt Runner | `sahravi-spades-4` | Matching Commission — When this attack matches the suit of your previous attack, this gets +1 value. Caravan Salt Runner carries the caravan tradition into the convergence. |
| 5♠ | servitor | Caravan Claim Reader | `sahravi-spades-5` | Growing Account — When this attacks after a lower-value card was played, this gets +1 value. Caravan Claim Reader carries the caravan tradition into the convergence. |
| 6♠ | servitor | Caravan Caravan Guard | `sahravi-spades-6` | Counter-Signature — When this blocks an attacker of a different suit, this gets +1 value. Caravan Caravan Guard carries the caravan tradition into the convergence. |
| 7♠ | servitor | Caravan Promise Keeper | `sahravi-spades-7` | Opening Bid — On your first attack each turn, this gets +1 value. Caravan Promise Keeper carries the caravan tradition into the convergence. |
| 8♠ | servitor | Caravan Manuscript Courier | `sahravi-spades-8` | Second Witness — When this is your second or later block of the turn, this gets +1 value. Caravan Manuscript Courier carries the caravan tradition into the convergence. |
| 9♠ | servitor | Caravan Route Auditor | `sahravi-spades-9` | Risk Assessor — When this blocks a higher-value attacker, this gets +1 value. Caravan Route Auditor carries the caravan tradition into the convergence. |
| 10♠ | commission | Caravan Ledger Captain | `sahravi-spades-10` | Caravan Dispatch — Permanent Commission. When this attacks from a lane, the triggering friendly card gets +1 value. Caravan Ledger Captain carries the caravan tradition into the convergence. |
| J♠ | servitor | Caravan Counter-Signatory | `sahravi-spades-jack` | Matched Omen — When this attacks or blocks with parity matching your omen, this gets +2 value. Caravan Counter-Signatory carries the caravan tradition into the convergence. |
| Q♠ | commission | Caravan House Matriarch | `sahravi-spades-queen` | Contrary Omen — Permanent Commission. When this attacks or blocks with parity opposite your omen, the triggering friendly card gets +2 value. Caravan House Matriarch carries the caravan tradition into the convergence. |
| K♠ | servitor | Caravan Open-Ledger Judge | `sahravi-spades-king` | Market Network — When this attacks or blocks while your lanes include both its suit and a different suit, this gets +2 value. If you control a Commission, it gets +1 additional value when this condition is met. Caravan Open-Ledger Judge carries the caravan tradition into the convergence. |
| A♠ | commission | Caravan Fourth Signature | `sahravi-spades-ace` | Held Consideration — Permanent Commission. When this attacks or blocks while a card in your hand shares its suit, the triggering friendly card gets +2 value. Caravan Fourth Signature carries the caravan tradition into the convergence. |
| 2♥ | servitor | House Ink Student | `sahravi-hearts-2` | New Bargain — When this attacks after a lower-value card was played, this gets +1 value. House Ink Student carries the house tradition into the convergence. |
| 3♥ | servitor | House Well Guide | `sahravi-hearts-3` | House Guarantee — When this blocks an attacker of a different suit, this gets +1 value. House Well Guide carries the house tradition into the convergence. |
| 4♥ | servitor | House Salt Runner | `sahravi-hearts-4` | Matching Commission — On your first attack each turn, this gets +1 value. House Salt Runner carries the house tradition into the convergence. |
| 5♥ | servitor | House Claim Reader | `sahravi-hearts-5` | Growing Account — When this is your second or later block of the turn, this gets +1 value. House Claim Reader carries the house tradition into the convergence. |
| 6♥ | servitor | House Caravan Guard | `sahravi-hearts-6` | Counter-Signature — When this blocks a higher-value attacker, this gets +1 value. House Caravan Guard carries the house tradition into the convergence. |
| 7♥ | servitor | House Promise Keeper | `sahravi-hearts-7` | Opening Bid — When this attacks from a lane, this gets +1 value. House Promise Keeper carries the house tradition into the convergence. |
| 8♥ | servitor | House Manuscript Courier | `sahravi-hearts-8` | Second Witness — When this attacks or blocks with parity matching your omen, this gets +1 value. House Manuscript Courier carries the house tradition into the convergence. |
| 9♥ | servitor | House Route Auditor | `sahravi-hearts-9` | Risk Assessor — When this attacks or blocks with parity opposite your omen, this gets +1 value. House Route Auditor carries the house tradition into the convergence. |
| 10♥ | commission | House Ledger Captain | `sahravi-hearts-10` | Caravan Dispatch — Permanent Commission. When this attacks or blocks while your lanes include both its suit and a different suit, the triggering friendly card gets +1 value. House Ledger Captain carries the house tradition into the convergence. |
| J♥ | servitor | House Counter-Signatory | `sahravi-hearts-jack` | Matched Omen — When this attacks or blocks while a card in your hand shares its suit, this gets +2 value. House Counter-Signatory carries the house tradition into the convergence. |
| Q♥ | commission | House House Matriarch | `sahravi-hearts-queen` | Contrary Omen — Permanent Commission. When this attack differs in suit from your previous attack, the triggering friendly card gets +2 value. House House Matriarch carries the house tradition into the convergence. |
| K♥ | servitor | House Open-Ledger Judge | `sahravi-hearts-king` | Market Network — On your first block each turn, this gets +2 value. If you control a Commission, it gets +1 additional value when this condition is met. House Open-Ledger Judge carries the house tradition into the convergence. |
| A♥ | commission | House Fourth Signature | `sahravi-hearts-ace` | Held Consideration — Permanent Commission. When this attack matches the suit of your previous attack, the triggering friendly card gets +2 value. House Fourth Signature carries the house tradition into the convergence. |
| 2♦ | servitor | Commissioned Ink Student | `sahravi-diamonds-2` | New Bargain — When this is your second or later block of the turn, this gets +1 value. Commissioned Ink Student carries the commissioned tradition into the convergence. |
| 3♦ | servitor | Commissioned Well Guide | `sahravi-diamonds-3` | House Guarantee — When this blocks a higher-value attacker, this gets +1 value. Commissioned Well Guide carries the commissioned tradition into the convergence. |
| 4♦ | servitor | Commissioned Salt Runner | `sahravi-diamonds-4` | Matching Commission — When this attacks from a lane, this gets +1 value. Commissioned Salt Runner carries the commissioned tradition into the convergence. |
| 5♦ | servitor | Commissioned Claim Reader | `sahravi-diamonds-5` | Growing Account — When this attacks or blocks with parity matching your omen, this gets +1 value. Commissioned Claim Reader carries the commissioned tradition into the convergence. |
| 6♦ | servitor | Commissioned Caravan Guard | `sahravi-diamonds-6` | Counter-Signature — When this attacks or blocks with parity opposite your omen, this gets +1 value. Commissioned Caravan Guard carries the commissioned tradition into the convergence. |
| 7♦ | servitor | Commissioned Promise Keeper | `sahravi-diamonds-7` | Opening Bid — When this attacks or blocks while your lanes include both its suit and a different suit, this gets +1 value. Commissioned Promise Keeper carries the commissioned tradition into the convergence. |
| 8♦ | servitor | Commissioned Manuscript Courier | `sahravi-diamonds-8` | Second Witness — When this attacks or blocks while a card in your hand shares its suit, this gets +1 value. Commissioned Manuscript Courier carries the commissioned tradition into the convergence. |
| 9♦ | servitor | Commissioned Route Auditor | `sahravi-diamonds-9` | Risk Assessor — When this attack differs in suit from your previous attack, this gets +1 value. Commissioned Route Auditor carries the commissioned tradition into the convergence. |
| 10♦ | commission | Commissioned Ledger Captain | `sahravi-diamonds-10` | Caravan Dispatch — Permanent Commission. When played, Discover a Commission from the top five. On your first block each turn, the triggering friendly card gets +1 value. Commissioned Ledger Captain carries the commissioned tradition into the convergence. |
| J♦ | servitor | Commissioned Counter-Signatory | `sahravi-diamonds-jack` | Matched Omen — When this attack matches the suit of your previous attack, this gets +2 value. Commissioned Counter-Signatory carries the commissioned tradition into the convergence. |
| Q♦ | commission | Commissioned House Matriarch | `sahravi-diamonds-queen` | Contrary Omen — Permanent Commission. When this attacks after a lower-value card was played, the triggering friendly card gets +2 value. Commissioned House Matriarch carries the commissioned tradition into the convergence. |
| K♦ | servitor | Commissioned Open-Ledger Judge | `sahravi-diamonds-king` | Market Network — When this blocks an attacker of a different suit, this gets +2 value. If you control a Commission, it gets +1 additional value when this condition is met. Commissioned Open-Ledger Judge carries the commissioned tradition into the convergence. |
| A♦ | commission | Commissioned Fourth Signature | `sahravi-diamonds-ace` | Held Consideration — Permanent Commission. On your first attack each turn, the triggering friendly card gets +2 value. Commissioned Fourth Signature carries the commissioned tradition into the convergence. |
| 2♣ | servitor | Scholarly Ink Student | `sahravi-clubs-2` | New Bargain — When this attacks or blocks with parity matching your omen, this gets +1 value. Scholarly Ink Student carries the scholarly tradition into the convergence. |
| 3♣ | servitor | Scholarly Well Guide | `sahravi-clubs-3` | House Guarantee — When this attacks or blocks with parity opposite your omen, this gets +1 value. Scholarly Well Guide carries the scholarly tradition into the convergence. |
| 4♣ | servitor | Scholarly Salt Runner | `sahravi-clubs-4` | Matching Commission — When this attacks or blocks while your lanes include both its suit and a different suit, this gets +1 value. Scholarly Salt Runner carries the scholarly tradition into the convergence. |
| 5♣ | servitor | Scholarly Claim Reader | `sahravi-clubs-5` | Growing Account — When this attacks or blocks while a card in your hand shares its suit, this gets +1 value. Scholarly Claim Reader carries the scholarly tradition into the convergence. |
| 6♣ | servitor | Scholarly Caravan Guard | `sahravi-clubs-6` | Counter-Signature — When this attack differs in suit from your previous attack, this gets +1 value. Scholarly Caravan Guard carries the scholarly tradition into the convergence. |
| 7♣ | servitor | Scholarly Promise Keeper | `sahravi-clubs-7` | Opening Bid — On your first block each turn, this gets +1 value. Scholarly Promise Keeper carries the scholarly tradition into the convergence. |
| 8♣ | servitor | Scholarly Manuscript Courier | `sahravi-clubs-8` | Second Witness — When this attack matches the suit of your previous attack, this gets +1 value. Scholarly Manuscript Courier carries the scholarly tradition into the convergence. |
| 9♣ | servitor | Scholarly Route Auditor | `sahravi-clubs-9` | Risk Assessor — When this attacks after a lower-value card was played, this gets +1 value. Scholarly Route Auditor carries the scholarly tradition into the convergence. |
| 10♣ | commission | Scholarly Ledger Captain | `sahravi-clubs-10` | Caravan Dispatch — Permanent Commission. When this blocks an attacker of a different suit, the triggering friendly card gets +1 value. Scholarly Ledger Captain carries the scholarly tradition into the convergence. |
| J♣ | servitor | Scholarly Counter-Signatory | `sahravi-clubs-jack` | Matched Omen — On your first attack each turn, this gets +2 value. Scholarly Counter-Signatory carries the scholarly tradition into the convergence. |
| Q♣ | commission | Scholarly House Matriarch | `sahravi-clubs-queen` | Contrary Omen — Permanent Commission. When this is your second or later block of the turn, the triggering friendly card gets +2 value. Scholarly House Matriarch carries the scholarly tradition into the convergence. |
| K♣ | servitor | Scholarly Open-Ledger Judge | `sahravi-clubs-king` | Market Network — When this blocks a higher-value attacker, this gets +2 value. If you control a Commission, it gets +1 additional value when this condition is met. Scholarly Open-Ledger Judge carries the scholarly tradition into the convergence. |
| A♣ | commission | Scholarly Fourth Signature | `sahravi-clubs-ace` | Held Consideration — Permanent Commission. When this attacks from a lane, the triggering friendly card gets +2 value. Scholarly Fourth Signature carries the scholarly tradition into the convergence. |

## Intari

- Faction ID: `intari`
- Signature card type: **Terrace**
- Standard playing cards: **52**
- Constructed replacement cards: **52**

### Faction cards

| Role | Name | Ability | Rules text |
|---|---|---|---|
| Commander | Sapa Intar | — | Great Expansion — Build roads, terraces, and formations that let the many lift one another, then answer for anyone compelled to carry the work. |
| General | Amaru Kuntur | — | Wings of the Empire — Military strength exists to protect civilization, not to make participation indistinguishable from obedience. |
| City | Intiray | — | City Above the Clouds — Golden temples and terraced abundance prove what collective labor can build, while every stone remembers who was required to place it. |

### Constructed replacement cards

| Slot | Type | Name | Card ID | Rules text |
|---:|---|---|---|---|
| 2♠ | servitor | Terraced Valley Tender | `intari-spades-2` | Terrace Wall — When this blocks from a lane, this gets +1 value. Terraced Valley Tender carries the terraced tradition into the convergence. |
| 3♠ | servitor | Terraced Mountain Scout | `intari-spades-3` | Second Shift — When this is your second or later block of the turn, this gets +1 value. Terraced Mountain Scout carries the terraced tradition into the convergence. |
| 4♠ | servitor | Terraced Mita Worker | `intari-spades-4` | Quipu Accord — When this attack matches the suit of your previous attack, this gets +1 value. Terraced Mita Worker carries the terraced tradition into the convergence. |
| 5♠ | servitor | Terraced Rope-Bridge Keeper | `intari-spades-5` | Road Labor — When this attacks from a lane, this gets +1 value. Terraced Rope-Bridge Keeper carries the terraced tradition into the convergence. |
| 6♠ | servitor | Terraced Terrace Cultivator | `intari-spades-6` | First Mita — On your first block each turn, this gets +1 value. Terraced Terrace Cultivator carries the terraced tradition into the convergence. |
| 7♠ | servitor | Terraced Quipu Reader | `intari-spades-7` | Rising Course — When this attacks after a lower-value card was played, this gets +1 value. Terraced Quipu Reader carries the terraced tradition into the convergence. |
| 8♠ | servitor | Terraced Road Warden | `intari-spades-8` | Solar Culmination — When this is your third or later attack of the turn, this gets +1 value. Terraced Road Warden carries the terraced tradition into the convergence. |
| 9♠ | servitor | Terraced Solar Acolyte | `intari-spades-9` | Burden Shared — When this blocks a higher-value attacker, this gets +1 value. Terraced Solar Acolyte carries the terraced tradition into the convergence. |
| 10♠ | terrace | Terraced Golden Sentinel | `intari-spades-10` | Dawn Muster — Permanent Terrace. On your first attack each turn, the triggering friendly card gets +1 value. Terraced Golden Sentinel carries the terraced tradition into the convergence. |
| J♠ | servitor | Terraced Quarter Envoy | `intari-spades-jack` | Many-Terrace Work — When this attacks or blocks while you occupy at least two lanes, this gets +2 value. Terraced Quarter Envoy carries the terraced tradition into the convergence. |
| Q♠ | terrace | Terraced Voice of the Sun | `intari-spades-queen` | Valley Network — Permanent Terrace. When this attacks or blocks while your lanes include both its suit and a different suit, the triggering friendly card gets +2 value. Terraced Voice of the Sun carries the terraced tradition into the convergence. |
| K♠ | servitor | Terraced Condor General | `intari-spades-king` | Remembered Labor — When this attacks or blocks while your discard contains a card sharing its suit or value, this gets +2 value. If you control a Terrace, it gets +1 additional value when this condition is met. Terraced Condor General carries the terraced tradition into the convergence. |
| A♠ | terrace | Terraced Avatar of Inti | `intari-spades-ace` | Stored Harvest — Permanent Terrace. When this attacks or blocks while a card in your hand shares its suit, the triggering friendly card gets +2 value. Terraced Avatar of Inti carries the terraced tradition into the convergence. |
| 2♥ | servitor | Mita-Bound Valley Tender | `intari-hearts-2` | Terrace Wall — When this attacks from a lane, this gets +1 value. Mita-Bound Valley Tender carries the mita-bound tradition into the convergence. |
| 3♥ | servitor | Mita-Bound Mountain Scout | `intari-hearts-3` | Second Shift — On your first block each turn, this gets +1 value. Mita-Bound Mountain Scout carries the mita-bound tradition into the convergence. |
| 4♥ | servitor | Mita-Bound Mita Worker | `intari-hearts-4` | Quipu Accord — When this attacks after a lower-value card was played, this gets +1 value. Mita-Bound Mita Worker carries the mita-bound tradition into the convergence. |
| 5♥ | servitor | Mita-Bound Rope-Bridge Keeper | `intari-hearts-5` | Road Labor — When this is your third or later attack of the turn, this gets +1 value. Mita-Bound Rope-Bridge Keeper carries the mita-bound tradition into the convergence. |
| 6♥ | servitor | Mita-Bound Terrace Cultivator | `intari-hearts-6` | First Mita — When this blocks a higher-value attacker, this gets +1 value. Mita-Bound Terrace Cultivator carries the mita-bound tradition into the convergence. |
| 7♥ | servitor | Mita-Bound Quipu Reader | `intari-hearts-7` | Rising Course — On your first attack each turn, this gets +1 value. Mita-Bound Quipu Reader carries the mita-bound tradition into the convergence. |
| 8♥ | servitor | Mita-Bound Road Warden | `intari-hearts-8` | Solar Culmination — When this attacks or blocks while you occupy at least two lanes, this gets +1 value. Mita-Bound Road Warden carries the mita-bound tradition into the convergence. |
| 9♥ | servitor | Mita-Bound Solar Acolyte | `intari-hearts-9` | Burden Shared — When this attacks or blocks while your lanes include both its suit and a different suit, this gets +1 value. Mita-Bound Solar Acolyte carries the mita-bound tradition into the convergence. |
| 10♥ | terrace | Mita-Bound Golden Sentinel | `intari-hearts-10` | Dawn Muster — Permanent Terrace. When played, Discover a Servitor from the top five. When this attacks or blocks while your discard contains a card sharing its suit or value, the triggering friendly card gets +1 value. Mita-Bound Golden Sentinel carries the mita-bound tradition into the convergence. |
| J♥ | servitor | Mita-Bound Quarter Envoy | `intari-hearts-jack` | Many-Terrace Work — When this attacks or blocks while a card in your hand shares its suit, this gets +2 value. Mita-Bound Quarter Envoy carries the mita-bound tradition into the convergence. |
| Q♥ | terrace | Mita-Bound Voice of the Sun | `intari-hearts-queen` | Valley Network — Permanent Terrace. When this blocks from a lane, the triggering friendly card gets +2 value. Mita-Bound Voice of the Sun carries the mita-bound tradition into the convergence. |
| K♥ | servitor | Mita-Bound Condor General | `intari-hearts-king` | Remembered Labor — When this is your second or later block of the turn, this gets +2 value. If you control a Terrace, it gets +1 additional value when this condition is met. Mita-Bound Condor General carries the mita-bound tradition into the convergence. |
| A♥ | terrace | Mita-Bound Avatar of Inti | `intari-hearts-ace` | Stored Harvest — Permanent Terrace. When this attack matches the suit of your previous attack, the triggering friendly card gets +2 value. Mita-Bound Avatar of Inti carries the mita-bound tradition into the convergence. |
| 2♦ | servitor | Quipu-Kept Valley Tender | `intari-diamonds-2` | Terrace Wall — When this is your third or later attack of the turn, this gets +1 value. Quipu-Kept Valley Tender carries the quipu-kept tradition into the convergence. |
| 3♦ | servitor | Quipu-Kept Mountain Scout | `intari-diamonds-3` | Second Shift — When this blocks a higher-value attacker, this gets +1 value. Quipu-Kept Mountain Scout carries the quipu-kept tradition into the convergence. |
| 4♦ | servitor | Quipu-Kept Mita Worker | `intari-diamonds-4` | Quipu Accord — On your first attack each turn, this gets +1 value. Quipu-Kept Mita Worker carries the quipu-kept tradition into the convergence. |
| 5♦ | servitor | Quipu-Kept Rope-Bridge Keeper | `intari-diamonds-5` | Road Labor — When this attacks or blocks while you occupy at least two lanes, this gets +1 value. Quipu-Kept Rope-Bridge Keeper carries the quipu-kept tradition into the convergence. |
| 6♦ | servitor | Quipu-Kept Terrace Cultivator | `intari-diamonds-6` | First Mita — When this attacks or blocks while your lanes include both its suit and a different suit, this gets +1 value. Quipu-Kept Terrace Cultivator carries the quipu-kept tradition into the convergence. |
| 7♦ | servitor | Quipu-Kept Quipu Reader | `intari-diamonds-7` | Rising Course — When this attacks or blocks while your discard contains a card sharing its suit or value, this gets +1 value. Quipu-Kept Quipu Reader carries the quipu-kept tradition into the convergence. |
| 8♦ | servitor | Quipu-Kept Road Warden | `intari-diamonds-8` | Solar Culmination — When this attacks or blocks while a card in your hand shares its suit, this gets +1 value. Quipu-Kept Road Warden carries the quipu-kept tradition into the convergence. |
| 9♦ | servitor | Quipu-Kept Solar Acolyte | `intari-diamonds-9` | Burden Shared — When this blocks from a lane, this gets +1 value. Quipu-Kept Solar Acolyte carries the quipu-kept tradition into the convergence. |
| 10♦ | terrace | Quipu-Kept Golden Sentinel | `intari-diamonds-10` | Dawn Muster — Permanent Terrace. When this is your second or later block of the turn, the triggering friendly card gets +1 value. Quipu-Kept Golden Sentinel carries the quipu-kept tradition into the convergence. |
| J♦ | servitor | Quipu-Kept Quarter Envoy | `intari-diamonds-jack` | Many-Terrace Work — When this attack matches the suit of your previous attack, this gets +2 value. Quipu-Kept Quarter Envoy carries the quipu-kept tradition into the convergence. |
| Q♦ | terrace | Quipu-Kept Voice of the Sun | `intari-diamonds-queen` | Valley Network — Permanent Terrace. When this attacks from a lane, the triggering friendly card gets +2 value. Quipu-Kept Voice of the Sun carries the quipu-kept tradition into the convergence. |
| K♦ | servitor | Quipu-Kept Condor General | `intari-diamonds-king` | Remembered Labor — On your first block each turn, this gets +2 value. If you control a Terrace, it gets +1 additional value when this condition is met. Quipu-Kept Condor General carries the quipu-kept tradition into the convergence. |
| A♦ | terrace | Quipu-Kept Avatar of Inti | `intari-diamonds-ace` | Stored Harvest — Permanent Terrace. When this attacks after a lower-value card was played, the triggering friendly card gets +2 value. Quipu-Kept Avatar of Inti carries the quipu-kept tradition into the convergence. |
| 2♣ | servitor | Sun-Ascendant Valley Tender | `intari-clubs-2` | Terrace Wall — When this attacks or blocks while you occupy at least two lanes, this gets +1 value. Sun-Ascendant Valley Tender carries the sun-ascendant tradition into the convergence. |
| 3♣ | servitor | Sun-Ascendant Mountain Scout | `intari-clubs-3` | Second Shift — When this attacks or blocks while your lanes include both its suit and a different suit, this gets +1 value. Sun-Ascendant Mountain Scout carries the sun-ascendant tradition into the convergence. |
| 4♣ | servitor | Sun-Ascendant Mita Worker | `intari-clubs-4` | Quipu Accord — When this attacks or blocks while your discard contains a card sharing its suit or value, this gets +1 value. Sun-Ascendant Mita Worker carries the sun-ascendant tradition into the convergence. |
| 5♣ | servitor | Sun-Ascendant Rope-Bridge Keeper | `intari-clubs-5` | Road Labor — When this attacks or blocks while a card in your hand shares its suit, this gets +1 value. Sun-Ascendant Rope-Bridge Keeper carries the sun-ascendant tradition into the convergence. |
| 6♣ | servitor | Sun-Ascendant Terrace Cultivator | `intari-clubs-6` | First Mita — When this blocks from a lane, this gets +1 value. Sun-Ascendant Terrace Cultivator carries the sun-ascendant tradition into the convergence. |
| 7♣ | servitor | Sun-Ascendant Quipu Reader | `intari-clubs-7` | Rising Course — When this is your second or later block of the turn, this gets +1 value. Sun-Ascendant Quipu Reader carries the sun-ascendant tradition into the convergence. |
| 8♣ | servitor | Sun-Ascendant Road Warden | `intari-clubs-8` | Solar Culmination — When this attack matches the suit of your previous attack, this gets +1 value. Sun-Ascendant Road Warden carries the sun-ascendant tradition into the convergence. |
| 9♣ | servitor | Sun-Ascendant Solar Acolyte | `intari-clubs-9` | Burden Shared — When this attacks from a lane, this gets +1 value. Sun-Ascendant Solar Acolyte carries the sun-ascendant tradition into the convergence. |
| 10♣ | terrace | Sun-Ascendant Golden Sentinel | `intari-clubs-10` | Dawn Muster — Permanent Terrace. On your first block each turn, the triggering friendly card gets +1 value. Sun-Ascendant Golden Sentinel carries the sun-ascendant tradition into the convergence. |
| J♣ | servitor | Sun-Ascendant Quarter Envoy | `intari-clubs-jack` | Many-Terrace Work — When this attacks after a lower-value card was played, this gets +2 value. Sun-Ascendant Quarter Envoy carries the sun-ascendant tradition into the convergence. |
| Q♣ | terrace | Sun-Ascendant Voice of the Sun | `intari-clubs-queen` | Valley Network — Permanent Terrace. When this is your third or later attack of the turn, the triggering friendly card gets +2 value. Sun-Ascendant Voice of the Sun carries the sun-ascendant tradition into the convergence. |
| K♣ | servitor | Sun-Ascendant Condor General | `intari-clubs-king` | Remembered Labor — When this blocks a higher-value attacker, this gets +2 value. If you control a Terrace, it gets +1 additional value when this condition is met. Sun-Ascendant Condor General carries the sun-ascendant tradition into the convergence. |
| A♣ | terrace | Sun-Ascendant Avatar of Inti | `intari-clubs-ace` | Stored Harvest — Permanent Terrace. On your first attack each turn, the triggering friendly card gets +2 value. Sun-Ascendant Avatar of Inti carries the sun-ascendant tradition into the convergence. |

## Thalassari

- Faction ID: `thalassari`
- Signature card type: **Trade-route**
- Standard playing cards: **52**
- Constructed replacement cards: **52**

### Faction cards

| Role | Name | Ability | Rules text |
|---|---|---|---|
| Commander | King Hiramor | — | Architect of the Seas — Make distant peoples need one another, then remain answerable for the moment interdependence becomes dependence. |
| General | Hannakor | — | Gold and Iron — Convert commercial reach into decisive force without allowing every contract to become a weapon. |
| City | Tyrassa | — | City of a Thousand Harbors — Purple guilds, foreign embassies, and merchant fleets make the sea between nations more powerful than any shore. |

### Constructed replacement cards

| Slot | Type | Name | Card ID | Rules text |
|---:|---|---|---|---|
| 2♠ | servitor | Harbored Coastal Trader | `thalassari-spades-2` | Harbor Wall — When this blocks from a lane, this gets +1 value. Harbored Coastal Trader carries the harbored tradition into the convergence. |
| 3♠ | servitor | Harbored Dye Harvester | `thalassari-spades-3` | Binding Contract — When this is your second or later block of the turn, this gets +1 value. Harbored Dye Harvester carries the harbored tradition into the convergence. |
| 4♠ | servitor | Harbored Harbor Master | `thalassari-spades-4` | New Route — When this attack differs in suit from your previous attack, this gets +1 value. Harbored Harbor Master carries the harbored tradition into the convergence. |
| 5♠ | servitor | Harbored Contract Broker | `thalassari-spades-5` | Growing Market — When this attacks after a lower-value card was played, this gets +1 value. Harbored Contract Broker carries the harbored tradition into the convergence. |
| 6♠ | servitor | Harbored Tyrian Navigator | `thalassari-spades-6` | Counter-Contract — When this blocks an attacker of a different suit, this gets +1 value. Harbored Tyrian Navigator carries the harbored tradition into the convergence. |
| 7♠ | servitor | Harbored Merchant Fleet | `thalassari-spades-7` | Fleet Launch — When this attacks from a lane, this gets +1 value. Harbored Merchant Fleet carries the harbored tradition into the convergence. |
| 8♠ | servitor | Harbored Diplomatic Envoy | `thalassari-spades-8` | Repeat Customer — When this attack matches the suit of your previous attack, this gets +1 value. Harbored Diplomatic Envoy carries the harbored tradition into the convergence. |
| 9♠ | servitor | Harbored Purple Guildmaster | `thalassari-spades-9` | Consortium Close — When this is your third or later attack of the turn, this gets +1 value. Harbored Purple Guildmaster carries the harbored tradition into the convergence. |
| 10♠ | trade-route | Harbored Thousand-Harbor Lord | `thalassari-spades-10` | Risk Underwriter — Permanent Trade Route. When this blocks a higher-value attacker, the triggering friendly card gets +1 value. Harbored Thousand-Harbor Lord carries the harbored tradition into the convergence. |
| J♠ | servitor | Harbored Consortium Factor | `thalassari-spades-jack` | Port Network — When this attacks or blocks while your lanes include both its suit and a different suit, this gets +2 value. Harbored Consortium Factor carries the harbored tradition into the convergence. |
| Q♠ | trade-route | Harbored Merchant Prince | `thalassari-spades-queen` | Many Harbors — Permanent Trade Route. When this attacks or blocks while you occupy at least two lanes, the triggering friendly card gets +2 value. Harbored Merchant Prince carries the harbored tradition into the convergence. |
| K♠ | servitor | Harbored Hannakor's Standard | `thalassari-spades-king` | Liquid Reserve — When this attacks or blocks while a card in your hand shares its suit, this gets +2 value. If you control a Trade Route, it gets +1 additional value when this condition is met. Harbored Hannakor's Standard carries the harbored tradition into the convergence. |
| A♠ | trade-route | Harbored Leviathan of Tyrassa | `thalassari-spades-ace` | Leviathan Exchange — Permanent Trade Route. When this attacks after a card at least 8 value lower, the triggering friendly card gets +2 value. Harbored Leviathan of Tyrassa carries the harbored tradition into the convergence. |
| 2♥ | servitor | Contract-Bound Coastal Trader | `thalassari-hearts-2` | Harbor Wall — When this attacks after a lower-value card was played, this gets +1 value. Contract-Bound Coastal Trader carries the contract-bound tradition into the convergence. |
| 3♥ | servitor | Contract-Bound Dye Harvester | `thalassari-hearts-3` | Binding Contract — When this blocks an attacker of a different suit, this gets +1 value. Contract-Bound Dye Harvester carries the contract-bound tradition into the convergence. |
| 4♥ | servitor | Contract-Bound Harbor Master | `thalassari-hearts-4` | New Route — When this attacks from a lane, this gets +1 value. Contract-Bound Harbor Master carries the contract-bound tradition into the convergence. |
| 5♥ | servitor | Contract-Bound Contract Broker | `thalassari-hearts-5` | Growing Market — When this attack matches the suit of your previous attack, this gets +1 value. Contract-Bound Contract Broker carries the contract-bound tradition into the convergence. |
| 6♥ | servitor | Contract-Bound Tyrian Navigator | `thalassari-hearts-6` | Counter-Contract — When this is your third or later attack of the turn, this gets +1 value. Contract-Bound Tyrian Navigator carries the contract-bound tradition into the convergence. |
| 7♥ | servitor | Contract-Bound Merchant Fleet | `thalassari-hearts-7` | Fleet Launch — When this blocks a higher-value attacker, this gets +1 value. Contract-Bound Merchant Fleet carries the contract-bound tradition into the convergence. |
| 8♥ | servitor | Contract-Bound Diplomatic Envoy | `thalassari-hearts-8` | Repeat Customer — When this attacks or blocks while your lanes include both its suit and a different suit, this gets +1 value. Contract-Bound Diplomatic Envoy carries the contract-bound tradition into the convergence. |
| 9♥ | servitor | Contract-Bound Purple Guildmaster | `thalassari-hearts-9` | Consortium Close — When this attacks or blocks while you occupy at least two lanes, this gets +1 value. Contract-Bound Purple Guildmaster carries the contract-bound tradition into the convergence. |
| 10♥ | trade-route | Contract-Bound Thousand-Harbor Lord | `thalassari-hearts-10` | Risk Underwriter — Permanent Trade Route. When this attacks or blocks while a card in your hand shares its suit, the triggering friendly card gets +1 value. Contract-Bound Thousand-Harbor Lord carries the contract-bound tradition into the convergence. |
| J♥ | servitor | Contract-Bound Consortium Factor | `thalassari-hearts-jack` | Port Network — When this attacks after a card at least 8 value lower, this gets +2 value. Contract-Bound Consortium Factor carries the contract-bound tradition into the convergence. |
| Q♥ | trade-route | Contract-Bound Merchant Prince | `thalassari-hearts-queen` | Many Harbors — Permanent Trade Route. When this blocks from a lane, the triggering friendly card gets +2 value. Contract-Bound Merchant Prince carries the contract-bound tradition into the convergence. |
| K♥ | servitor | Contract-Bound Hannakor's Standard | `thalassari-hearts-king` | Liquid Reserve — When this is your second or later block of the turn, this gets +2 value. If you control a Trade Route, it gets +1 additional value when this condition is met. Contract-Bound Hannakor's Standard carries the contract-bound tradition into the convergence. |
| A♥ | trade-route | Contract-Bound Leviathan of Tyrassa | `thalassari-hearts-ace` | Leviathan Exchange — Permanent Trade Route. When this attack differs in suit from your previous attack, the triggering friendly card gets +2 value. Contract-Bound Leviathan of Tyrassa carries the contract-bound tradition into the convergence. |
| 2♦ | servitor | Purple-Route Coastal Trader | `thalassari-diamonds-2` | Harbor Wall — When this attack matches the suit of your previous attack, this gets +1 value. Purple-Route Coastal Trader carries the purple-route tradition into the convergence. |
| 3♦ | servitor | Purple-Route Dye Harvester | `thalassari-diamonds-3` | Binding Contract — When this is your third or later attack of the turn, this gets +1 value. Purple-Route Dye Harvester carries the purple-route tradition into the convergence. |
| 4♦ | servitor | Purple-Route Harbor Master | `thalassari-diamonds-4` | New Route — When this blocks a higher-value attacker, this gets +1 value. Purple-Route Harbor Master carries the purple-route tradition into the convergence. |
| 5♦ | servitor | Purple-Route Contract Broker | `thalassari-diamonds-5` | Growing Market — When this attacks or blocks while your lanes include both its suit and a different suit, this gets +1 value. Purple-Route Contract Broker carries the purple-route tradition into the convergence. |
| 6♦ | servitor | Purple-Route Tyrian Navigator | `thalassari-diamonds-6` | Counter-Contract — When this attacks or blocks while you occupy at least two lanes, this gets +1 value. Purple-Route Tyrian Navigator carries the purple-route tradition into the convergence. |
| 7♦ | servitor | Purple-Route Merchant Fleet | `thalassari-diamonds-7` | Fleet Launch — When this attacks or blocks while a card in your hand shares its suit, this gets +1 value. Purple-Route Merchant Fleet carries the purple-route tradition into the convergence. |
| 8♦ | servitor | Purple-Route Diplomatic Envoy | `thalassari-diamonds-8` | Repeat Customer — When this attacks after a card at least 8 value lower, this gets +1 value. Purple-Route Diplomatic Envoy carries the purple-route tradition into the convergence. |
| 9♦ | servitor | Purple-Route Purple Guildmaster | `thalassari-diamonds-9` | Consortium Close — When this blocks from a lane, this gets +1 value. Purple-Route Purple Guildmaster carries the purple-route tradition into the convergence. |
| 10♦ | trade-route | Purple-Route Thousand-Harbor Lord | `thalassari-diamonds-10` | Risk Underwriter — Permanent Trade Route. When played, Discover a Trade Route from the top five. When this is your second or later block of the turn, the triggering friendly card gets +1 value. Purple-Route Thousand-Harbor Lord carries the purple-route tradition into the convergence. |
| J♦ | servitor | Purple-Route Consortium Factor | `thalassari-diamonds-jack` | Port Network — When this attack differs in suit from your previous attack, this gets +2 value. Purple-Route Consortium Factor carries the purple-route tradition into the convergence. |
| Q♦ | trade-route | Purple-Route Merchant Prince | `thalassari-diamonds-queen` | Many Harbors — Permanent Trade Route. When this attacks after a lower-value card was played, the triggering friendly card gets +2 value. Purple-Route Merchant Prince carries the purple-route tradition into the convergence. |
| K♦ | servitor | Purple-Route Hannakor's Standard | `thalassari-diamonds-king` | Liquid Reserve — When this blocks an attacker of a different suit, this gets +2 value. If you control a Trade Route, it gets +1 additional value when this condition is met. Purple-Route Hannakor's Standard carries the purple-route tradition into the convergence. |
| A♦ | trade-route | Purple-Route Leviathan of Tyrassa | `thalassari-diamonds-ace` | Leviathan Exchange — Permanent Trade Route. When this attacks from a lane, the triggering friendly card gets +2 value. Purple-Route Leviathan of Tyrassa carries the purple-route tradition into the convergence. |
| 2♣ | servitor | Consortium Coastal Trader | `thalassari-clubs-2` | Harbor Wall — When this attacks or blocks while your lanes include both its suit and a different suit, this gets +1 value. Consortium Coastal Trader carries the consortium tradition into the convergence. |
| 3♣ | servitor | Consortium Dye Harvester | `thalassari-clubs-3` | Binding Contract — When this attacks or blocks while you occupy at least two lanes, this gets +1 value. Consortium Dye Harvester carries the consortium tradition into the convergence. |
| 4♣ | servitor | Consortium Harbor Master | `thalassari-clubs-4` | New Route — When this attacks or blocks while a card in your hand shares its suit, this gets +1 value. Consortium Harbor Master carries the consortium tradition into the convergence. |
| 5♣ | servitor | Consortium Contract Broker | `thalassari-clubs-5` | Growing Market — When this attacks after a card at least 8 value lower, this gets +1 value. Consortium Contract Broker carries the consortium tradition into the convergence. |
| 6♣ | servitor | Consortium Tyrian Navigator | `thalassari-clubs-6` | Counter-Contract — When this blocks from a lane, this gets +1 value. Consortium Tyrian Navigator carries the consortium tradition into the convergence. |
| 7♣ | servitor | Consortium Merchant Fleet | `thalassari-clubs-7` | Fleet Launch — When this is your second or later block of the turn, this gets +1 value. Consortium Merchant Fleet carries the consortium tradition into the convergence. |
| 8♣ | servitor | Consortium Diplomatic Envoy | `thalassari-clubs-8` | Repeat Customer — When this attack differs in suit from your previous attack, this gets +1 value. Consortium Diplomatic Envoy carries the consortium tradition into the convergence. |
| 9♣ | servitor | Consortium Purple Guildmaster | `thalassari-clubs-9` | Consortium Close — When this attacks after a lower-value card was played, this gets +1 value. Consortium Purple Guildmaster carries the consortium tradition into the convergence. |
| 10♣ | trade-route | Consortium Thousand-Harbor Lord | `thalassari-clubs-10` | Risk Underwriter — Permanent Trade Route. When this blocks an attacker of a different suit, the triggering friendly card gets +1 value. Consortium Thousand-Harbor Lord carries the consortium tradition into the convergence. |
| J♣ | servitor | Consortium Consortium Factor | `thalassari-clubs-jack` | Port Network — When this attacks from a lane, this gets +2 value. Consortium Consortium Factor carries the consortium tradition into the convergence. |
| Q♣ | trade-route | Consortium Merchant Prince | `thalassari-clubs-queen` | Many Harbors — Permanent Trade Route. When this attack matches the suit of your previous attack, the triggering friendly card gets +2 value. Consortium Merchant Prince carries the consortium tradition into the convergence. |
| K♣ | servitor | Consortium Hannakor's Standard | `thalassari-clubs-king` | Liquid Reserve — When this is your third or later attack of the turn, this gets +2 value. If you control a Trade Route, it gets +1 additional value when this condition is met. Consortium Hannakor's Standard carries the consortium tradition into the convergence. |
| A♣ | trade-route | Consortium Leviathan of Tyrassa | `thalassari-clubs-ace` | Leviathan Exchange — Permanent Trade Route. When this blocks a higher-value attacker, the triggering friendly card gets +2 value. Consortium Leviathan of Tyrassa carries the consortium tradition into the convergence. |

## Zynarth

- Faction ID: `zynarth`
- Signature card type: **Biomorph**
- Standard playing cards: **52**
- Constructed replacement cards: **52**

### Faction cards

| Role | Name | Ability | Rules text |
|---|---|---|---|
| Commander | Broodmother Zalara | — | At the start of your turn, create an Egg in an empty lane. Once per turn, hatch an Egg into a Worker, Soldier, or Guard. |
| General (`klar`) | K'Lar, Biomass Keeper | — | Once per turn, sacrifice two Underlings you control to draw one card. |
| City | Brood Nest | — | The first time you hatch each turn, you may hatch a second Egg into a Worker. |

### Constructed replacement cards

| Slot | Type | Name | Card ID | Rules text |
|---:|---|---|---|---|
| 2♠ | servitor | Spore Runner | `zynarth-spore-runner` | On your first attack each turn, this gets +1 value if you control an Underling. |
| 2♥ | servitor | Nutrient Tender | `zynarth-nutrient-tender` | This gets +1 value while attacking if you control a Biomorph. |
| 3♦ | servitor | Brood Shepherd | `zynarth-brood-shepherd` | When this attacks from a lane, it gets +1 value. |
| 4♣ | servitor | Carapace Keeper | `zynarth-carapace-keeper` | When this blocks, it gets +1 value if you control an Underling. |
| 5♠ | servitor | Adaptive Stalker | `zynarth-adaptive-stalker` | When this attacks, it gets +1 value for each different Underling form you control, up to +2. |
| 5♥ | servitor | Hunting Cluster | `zynarth-hunting-cluster` | When this attacks, it gets +1 value for each other Underling you control, up to +2. |
| 6♦ | servitor | Biomass Reclaimer | `zynarth-biomass-reclaimer` | The first time an Underling you control is defeated each turn, your next attack gets +1 value. |
| 7♣ | servitor | Hive Warden | `zynarth-hive-warden` | When this blocks from a lane, it gets +2 value. |
| 9♠ | servitor | Brood Titan | `zynarth-brood-titan` | When this attacks, it gets +2 value if you control two or more Underlings. |
| 10♥ | servitor | Ancient Devourer | `zynarth-ancient-devourer` | When this attacks, it gets +1 value for each Underling you control, up to +3. |
| 3♣ | biomorph | Spawning Pool | `zynarth-spawning-pool` | While this occupies a support slot, the first Underling you hatch each turn gets +1 value until end of turn. |
| 4♦ | biomorph | Pheromone Route | `zynarth-pheromone-route` | When this enters a support slot, Discover a Servitor from the top five. Your first Underling attack each turn gets +1 value. |
| 6♠ | biomorph | Hardened Nursery | `zynarth-hardened-nursery` | While this occupies a support slot, your first Underling block each turn gets +1 value. |
| 6♥ | biomorph | Metabolic Web | `zynarth-metabolic-web` | While this occupies a support slot, your attacks get +1 value while you control three Underlings. |
| 7♦ | biomorph | Adaptive Carapace | `zynarth-adaptive-carapace` | While this occupies a support slot, once each turn after an Underling blocks, prevent 1 damage. |
| 8♣ | biomorph | Carrion Vat | `zynarth-carrion-vat` | When this enters a support slot, Discover a Biomorph from the top five. The first time one of your Underlings is defeated each turn, gain 1 life. |
| 9♦ | biomorph | Ravenous Cycle | `zynarth-ravenous-cycle` | While this occupies a support slot, after you sacrifice an Underling, your next attack this turn gets +2 value. |
| 10♣ | biomorph | Broodmind Synapse | `zynarth-broodmind-synapse` | While this occupies a support slot, your Underlings get +1 value while attacking or blocking. |
| J♦ | servitor | Broodmind Herald | `zynarth-broodmind-herald` | This card has no additional ability beyond the normal rules for its card type and printed value. The colony hears its arrival through a thousand borrowed senses. |
| Q♥ | servitor | Gene-Mother | `zynarth-gene-mother` | This card has no additional ability beyond the normal rules for its card type and printed value. Her descendants carry answers to hungers not yet encountered. |
| K♣ | servitor | Apex Reclaimer | `zynarth-apex-reclaimer` | This card has no additional ability beyond the normal rules for its card type and printed value. Nothing consumed is wasted; nothing defeated is truly lost. |
| A♠ | biomorph | Worldseed Queen | `zynarth-worldseed-queen` | This card has no additional ability beyond the normal rules for its card type and printed value. Within the seed waits an ecology eager to become a world. |
| 3♠ | servitor | Hunting Nutrient Tender | `zynarth-spades-3` | Wound-Taster — If you have taken damage this turn, when this attacks, this gets +1 value. Hunting Nutrient Tender expresses the hunting doctrine of its faction. |
| 4♠ | servitor | Hunting Carapace Scout | `zynarth-spades-4` | Rapid Adaptation — When this attacks after a lower-value card was played, this gets +1 value. Hunting Carapace Scout expresses the hunting doctrine of its faction. |
| 7♠ | servitor | Hunting Brood Shepherd | `zynarth-spades-7` | Carapace Trial — When this blocks a higher-value attacker, this gets +1 value. Hunting Brood Shepherd expresses the hunting doctrine of its faction. |
| 8♠ | servitor | Hunting Adaptive Stalker | `zynarth-spades-8` | Pheromone Echo — When this attack matches the suit of your previous attack, this gets +1 value. Hunting Adaptive Stalker expresses the hunting doctrine of its faction. |
| 10♠ | servitor | Hunting Synapse Herald | `zynarth-spades-10` | Mutation Fork — When this attack differs in suit from your previous attack, this gets +1 value. Hunting Synapse Herald expresses the hunting doctrine of its faction. |
| J♠ | servitor | Hunting Worldseed Envoy | `zynarth-spades-jack` | Nursery Response — When this is your second or later block of the turn, this gets +2 value. Hunting Worldseed Envoy expresses the hunting doctrine of its faction. |
| Q♠ | servitor | Hunting Gene-Mother | `zynarth-spades-queen` | Returned Biomass — When this attacks or blocks while you have a Revenant or created one this turn, this gets +2 value. Hunting Gene-Mother expresses the hunting doctrine of its faction. |
| K♠ | servitor | Hunting Apex Reclaimer | `zynarth-spades-king` | Titan Growth — When this attacks after a card at least 8 value lower, this gets +2 value. Hunting Apex Reclaimer expresses the hunting doctrine of its faction. |
| 3♥ | servitor | Brood Nutrient Tender | `zynarth-hearts-3` | Wound-Taster — When this is your third or later attack of the turn, this gets +1 value. Brood Nutrient Tender expresses the brood doctrine of its faction. |
| 4♥ | servitor | Brood Carapace Scout | `zynarth-hearts-4` | Rapid Adaptation — When this blocks a higher-value attacker, this gets +1 value. Brood Carapace Scout expresses the brood doctrine of its faction. |
| 7♥ | servitor | Brood Brood Shepherd | `zynarth-hearts-7` | Carapace Trial — When this attack differs in suit from your previous attack, this gets +1 value. Brood Brood Shepherd expresses the brood doctrine of its faction. |
| 8♥ | servitor | Brood Adaptive Stalker | `zynarth-hearts-8` | Pheromone Echo — When this is your second or later block of the turn, this gets +1 value. Brood Adaptive Stalker expresses the brood doctrine of its faction. |
| 9♥ | servitor | Brood Biomass Warden | `zynarth-hearts-9` | Brood Shelter — When this attacks or blocks while you have a Revenant or created one this turn, this gets +1 value. Brood Biomass Warden expresses the brood doctrine of its faction. |
| J♥ | servitor | Brood Worldseed Envoy | `zynarth-hearts-jack` | Nursery Response — When this attacks or blocks while your discard contains a card sharing its suit or value, this gets +2 value. Brood Worldseed Envoy expresses the brood doctrine of its faction. |
| K♥ | servitor | Brood Apex Reclaimer | `zynarth-hearts-king` | Titan Growth — If you have taken damage this turn, when this attacks, this gets +2 value. Brood Apex Reclaimer expresses the brood doctrine of its faction. |
| A♥ | servitor | Brood Worldseed Queen | `zynarth-hearts-ace` | Worldseed Memory — When this attacks after a lower-value card was played, this gets +2 value. Brood Worldseed Queen expresses the brood doctrine of its faction. |
| 2♦ | servitor | Evolving Sporeling | `zynarth-diamonds-2` | Forager — When this attack matches the suit of your previous attack, this gets +1 value. Evolving Sporeling expresses the evolving doctrine of its faction. |
| 5♦ | servitor | Evolving Egg Keeper | `zynarth-diamonds-5` | Hunting Cluster — When this is your second or later block of the turn, this gets +1 value. Evolving Egg Keeper expresses the evolving doctrine of its faction. |
| 8♦ | servitor | Evolving Adaptive Stalker | `zynarth-diamonds-8` | Pheromone Echo — When this attacks or blocks while your discard contains a card sharing its suit or value, this gets +1 value. Evolving Adaptive Stalker expresses the evolving doctrine of its faction. |
| 10♦ | servitor | Evolving Synapse Herald | `zynarth-diamonds-10` | Mutation Fork — If you have taken damage this turn, when this attacks, this gets +1 value. Evolving Synapse Herald expresses the evolving doctrine of its faction. |
| Q♦ | servitor | Evolving Gene-Mother | `zynarth-diamonds-queen` | Returned Biomass — When this attacks from a lane, this gets +2 value. Evolving Gene-Mother expresses the evolving doctrine of its faction. |
| K♦ | servitor | Evolving Apex Reclaimer | `zynarth-diamonds-king` | Titan Growth — When this is your third or later attack of the turn, this gets +2 value. Evolving Apex Reclaimer expresses the evolving doctrine of its faction. |
| A♦ | servitor | Evolving Worldseed Queen | `zynarth-diamonds-ace` | Worldseed Memory — When this blocks a higher-value attacker, this gets +2 value. Evolving Worldseed Queen expresses the evolving doctrine of its faction. |
| 2♣ | servitor | Reclaimed Sporeling | `zynarth-clubs-2` | Forager — When this is your second or later block of the turn, this gets +1 value. Reclaimed Sporeling expresses the reclaimed doctrine of its faction. |
| 5♣ | servitor | Reclaimed Egg Keeper | `zynarth-clubs-5` | Hunting Cluster — When this attacks or blocks while your discard contains a card sharing its suit or value, this gets +1 value. Reclaimed Egg Keeper expresses the reclaimed doctrine of its faction. |
| 6♣ | servitor | Reclaimed Hive Runner | `zynarth-clubs-6` | Feeding Cycle — When this attacks from your hand, this gets +1 value. Reclaimed Hive Runner expresses the reclaimed doctrine of its faction. |
| 9♣ | servitor | Reclaimed Biomass Warden | `zynarth-clubs-9` | Brood Shelter — When this attacks from a lane, this gets +1 value. Reclaimed Biomass Warden expresses the reclaimed doctrine of its faction. |
| J♣ | servitor | Reclaimed Worldseed Envoy | `zynarth-clubs-jack` | Nursery Response — When this blocks a higher-value attacker, this gets +2 value. Reclaimed Worldseed Envoy expresses the reclaimed doctrine of its faction. |
| Q♣ | servitor | Reclaimed Gene-Mother | `zynarth-clubs-queen` | Returned Biomass — When this attack matches the suit of your previous attack, this gets +2 value. Reclaimed Gene-Mother expresses the reclaimed doctrine of its faction. |
| A♣ | servitor | Reclaimed Worldseed Queen | `zynarth-clubs-ace` | Worldseed Memory — When this attack differs in suit from your previous attack, this gets +2 value. Reclaimed Worldseed Queen expresses the reclaimed doctrine of its faction. |

## Astral Vanguard

- Faction ID: `astral-vanguard`
- Signature card type: **Operation**
- Standard playing cards: **52**
- Constructed replacement cards: **52**

### Faction cards

| Role | Name | Ability | Rules text |
|---|---|---|---|
| Commander | High Marshal Alden | — | Once per turn, deploy the top card of your deck to an empty lane if it is a Servitor with printed value 3 or less. |
| General (`myra-cross`) | Sergeant Myra Cross | — | Once per turn, put a card from your hand on top of your deck. Your next payment this turn gets +2 value. |
| City | Vanguard Outpost | — | Whenever a Servitor enters one of your lanes directly from your deck, it gets +1 value until end of turn. |

### Constructed replacement cards

| Slot | Type | Name | Card ID | Rules text |
|---:|---|---|---|---|
| 2♣ | servitor | Orbital Pathfinder | `astral-vanguard-orbital-pathfinder` | On your first attack each turn, this gets +1 value if you staged a card this turn. |
| 3♠ | servitor | Breach Team | `astral-vanguard-breach-team` | When this attacks from a lane, it gets +1 value. |
| 3♥ | servitor | Shock Trooper | `astral-vanguard-shock-trooper` | If this entered a lane directly from your deck this turn, it gets +2 value while attacking. |
| 4♦ | servitor | Electronic Warfare Specialist | `astral-vanguard-electronic-warfare-specialist` | When this attacks after an attack of a different suit, it gets +1 value. |
| 5♣ | servitor | Incendiary Trooper | `astral-vanguard-incendiary-trooper` | When this attacks, it gets +1 value if the opponent controls a lane card. |
| 5♠ | servitor | Combat Medic | `astral-vanguard-combat-medic` | After this blocks and you take no damage, gain 1 life. |
| 6♥ | servitor | Jump Trooper | `astral-vanguard-jump-trooper` | When this attacks from your hand, it gets +1 value. |
| 7♦ | servitor | Powered Breacher | `astral-vanguard-powered-breacher` | When this attacks from a lane, it gets +2 value if that lane has an Operation. |
| 7♣ | servitor | EMP Grenadier | `astral-vanguard-emp-grenadier` | When this blocks, it gets +1 value for each Operation you control, up to +2. |
| 10♠ | servitor | Aegis Shock Company | `astral-vanguard-aegis-shock-company` | When this attacks from a lane, it gets +3 value if it entered from your deck this turn. |
| 2♥ | operation | Drop Pod Beacon | `astral-vanguard-drop-pod-beacon` | While this occupies a support slot, the first Servitor deployed from your deck each turn gets +1 additional value. |
| 4♠ | operation | Forward Supply Cache | `astral-vanguard-forward-supply-cache` | When this enters a support slot, Discover a Servitor from the top five. Your first payment after staging a card each turn gets +1 value. |
| 6♣ | operation | Field Triage | `astral-vanguard-field-triage` | While this occupies a support slot, the first time you block without taking damage each turn, gain 1 life. |
| 6♠ | operation | Suppression Order | `astral-vanguard-suppression-order` | While this occupies a support slot, your first lane attack each turn gets +1 value. |
| 8♥ | operation | Breach Charge | `astral-vanguard-breach-charge` | While this occupies a support slot, your first Servitor attack from its lane each turn gets +2 value. |
| 8♦ | operation | Tactical Relay | `astral-vanguard-tactical-relay` | When this enters a support slot, Discover an Operation from the top five. The first staged card you play each turn gets +1 value. |
| 9♣ | operation | Orbital Interdiction | `astral-vanguard-orbital-interdiction` | While this occupies a support slot, your attacks after a different-suit attack get +1 value. |
| 10♦ | operation | Fleet Command | `astral-vanguard-fleet-command` | While this occupies a support slot, Servitors deployed from your deck get +2 value until end of turn instead of +1. |
| J♣ | servitor | Recon Commander | `astral-vanguard-recon-commander` | This card has no additional ability beyond the normal rules for its card type and printed value. First contact begins with a question carried beyond the map. |
| Q♦ | operation | Fleet Strategist | `astral-vanguard-fleet-strategist` | This card has no additional ability beyond the normal rules for its card type and printed value. Contradictory doctrines become one plan without losing their names. |
| K♥ | servitor | Vanguard Marshal | `astral-vanguard-vanguard-marshal` | This card has no additional ability beyond the normal rules for its card type and printed value. Every formation changes when the unfamiliar proves useful. |
| A♠ | servitor | Convergence Admiral | `astral-vanguard-convergence-admiral` | This card has no additional ability beyond the normal rules for its card type and printed value. The fleet advances by connecting what others keep apart. |
| 2♠ | servitor | Breach Pathfinder | `astral-vanguard-spades-2` | Forward Team — When this attacks from a lane, this gets +1 value. Breach Pathfinder expresses the breach doctrine of its faction. |
| 7♠ | servitor | Breach Jump Specialist | `astral-vanguard-spades-7` | Escalation Drill — When this attacks after a lower-value card was played, this gets +1 value. Breach Jump Specialist expresses the breach doctrine of its faction. |
| 8♠ | servitor | Breach Aegis Warden | `astral-vanguard-spades-8` | Crossfire Answer — When this blocks an attacker of a different suit, this gets +1 value. Breach Aegis Warden expresses the breach doctrine of its faction. |
| 9♠ | servitor | Breach Relay Engineer | `astral-vanguard-spades-9` | Combined Arms — When this is your third or later attack of the turn, this gets +1 value. Breach Relay Engineer expresses the breach doctrine of its faction. |
| J♠ | servitor | Breach Convergence Envoy | `astral-vanguard-spades-jack` | Drop Assault — When this attacks from your hand, this gets +2 value. Breach Convergence Envoy expresses the breach doctrine of its faction. |
| Q♠ | servitor | Breach Fleet Strategist | `astral-vanguard-spades-queen` | Joint Formation — When this attacks or blocks while you occupy at least two lanes, this gets +2 value. Breach Fleet Strategist expresses the breach doctrine of its faction. |
| K♠ | servitor | Breach Vanguard Marshal | `astral-vanguard-spades-king` | Coalition Signal — When this attacks or blocks while your lanes include both its suit and a different suit, this gets +2 value. Breach Vanguard Marshal expresses the breach doctrine of its faction. |
| 4♥ | servitor | Rescue Trooper | `astral-vanguard-hearts-4` | Orbital Opening — When this attacks after a lower-value card was played, this gets +1 value. Rescue Trooper expresses the rescue doctrine of its faction. |
| 5♥ | servitor | Rescue Field Medic | `astral-vanguard-hearts-5` | Hybrid Doctrine — When this blocks an attacker of a different suit, this gets +1 value. Rescue Field Medic expresses the rescue doctrine of its faction. |
| 7♥ | servitor | Rescue Jump Specialist | `astral-vanguard-hearts-7` | Escalation Drill — When this blocks a higher-value attacker, this gets +1 value. Rescue Jump Specialist expresses the rescue doctrine of its faction. |
| 9♥ | servitor | Rescue Relay Engineer | `astral-vanguard-hearts-9` | Combined Arms — When this attacks or blocks while you occupy at least two lanes, this gets +1 value. Rescue Relay Engineer expresses the rescue doctrine of its faction. |
| 10♥ | servitor | Rescue Outpost Captain | `astral-vanguard-hearts-10` | Adaptive Defense — When this attacks or blocks while your lanes include both its suit and a different suit, this gets +1 value. Rescue Outpost Captain expresses the rescue doctrine of its faction. |
| J♥ | servitor | Rescue Convergence Envoy | `astral-vanguard-hearts-jack` | Drop Assault — When this attacks or blocks while a card in your hand shares its suit, this gets +2 value. Rescue Convergence Envoy expresses the rescue doctrine of its faction. |
| Q♥ | servitor | Rescue Fleet Strategist | `astral-vanguard-hearts-queen` | Joint Formation — When this attacks from a lane, this gets +2 value. Rescue Fleet Strategist expresses the rescue doctrine of its faction. |
| A♥ | servitor | Rescue Convergence Admiral | `astral-vanguard-hearts-ace` | Strategic Reserve — On your first attack each turn, this gets +2 value. Rescue Convergence Admiral expresses the rescue doctrine of its faction. |
| 2♦ | servitor | Orbital Pathfinder | `astral-vanguard-diamonds-2` | Forward Team — When this blocks an attacker of a different suit, this gets +1 value. Orbital Pathfinder expresses the orbital doctrine of its faction. |
| 3♦ | servitor | Orbital Surveyor | `astral-vanguard-diamonds-3` | Rescue Screen — When this is your third or later attack of the turn, this gets +1 value. Orbital Surveyor expresses the orbital doctrine of its faction. |
| 5♦ | servitor | Orbital Field Medic | `astral-vanguard-diamonds-5` | Hybrid Doctrine — When this attacks from your hand, this gets +1 value. Orbital Field Medic expresses the orbital doctrine of its faction. |
| 6♦ | servitor | Orbital Signal Keeper | `astral-vanguard-diamonds-6` | Anchor Guard — When this attacks or blocks while you occupy at least two lanes, this gets +1 value. Orbital Signal Keeper expresses the orbital doctrine of its faction. |
| 9♦ | servitor | Orbital Relay Engineer | `astral-vanguard-diamonds-9` | Combined Arms — When this attacks from a lane, this gets +1 value. Orbital Relay Engineer expresses the orbital doctrine of its faction. |
| J♦ | servitor | Orbital Convergence Envoy | `astral-vanguard-diamonds-jack` | Drop Assault — On your first attack each turn, this gets +2 value. Orbital Convergence Envoy expresses the orbital doctrine of its faction. |
| K♦ | servitor | Orbital Vanguard Marshal | `astral-vanguard-diamonds-king` | Coalition Signal — When this blocks from a lane, this gets +2 value. Orbital Vanguard Marshal expresses the orbital doctrine of its faction. |
| A♦ | servitor | Orbital Convergence Admiral | `astral-vanguard-diamonds-ace` | Strategic Reserve — When this attacks after a lower-value card was played, this gets +2 value. Orbital Convergence Admiral expresses the orbital doctrine of its faction. |
| 3♣ | servitor | Hybrid Surveyor | `astral-vanguard-clubs-3` | Rescue Screen — When this attacks or blocks while you occupy at least two lanes, this gets +1 value. Hybrid Surveyor expresses the hybrid doctrine of its faction. |
| 4♣ | servitor | Hybrid Trooper | `astral-vanguard-clubs-4` | Orbital Opening — When this attacks or blocks while your lanes include both its suit and a different suit, this gets +1 value. Hybrid Trooper expresses the hybrid doctrine of its faction. |
| 8♣ | servitor | Hybrid Aegis Warden | `astral-vanguard-clubs-8` | Crossfire Answer — On your first attack each turn, this gets +1 value. Hybrid Aegis Warden expresses the hybrid doctrine of its faction. |
| 10♣ | servitor | Hybrid Outpost Captain | `astral-vanguard-clubs-10` | Adaptive Defense — When this blocks from a lane, this gets +1 value. Hybrid Outpost Captain expresses the hybrid doctrine of its faction. |
| Q♣ | servitor | Hybrid Fleet Strategist | `astral-vanguard-clubs-queen` | Joint Formation — When this blocks an attacker of a different suit, this gets +2 value. Hybrid Fleet Strategist expresses the hybrid doctrine of its faction. |
| K♣ | servitor | Hybrid Vanguard Marshal | `astral-vanguard-clubs-king` | Coalition Signal — When this is your third or later attack of the turn, this gets +2 value. Hybrid Vanguard Marshal expresses the hybrid doctrine of its faction. |
| A♣ | servitor | Hybrid Convergence Admiral | `astral-vanguard-clubs-ace` | Strategic Reserve — When this blocks a higher-value attacker, this gets +2 value. Hybrid Convergence Admiral expresses the hybrid doctrine of its faction. |

## Voltari

- Faction ID: `voltari`
- Signature card type: **Conduit**
- Standard playing cards: **52**
- Constructed replacement cards: **52**

### Faction cards

| Role | Name | Ability | Rules text |
|---|---|---|---|
| Commander | Stormlord Veyra | — | Playable identity: arrange exact printed values into efficient conduit sequences while preserving independent command. |
| General | Warden Kryos | — | Playable identity: redirect effort between isolated systems and decide who retains agency over each optimization. |
| City | Voltara Skyhold | — | Storm power, defensive anchors, and local shutdown keys keep the network accountable. |

### Constructed replacement cards

| Slot | Type | Name | Card ID | Rules text |
|---:|---|---|---|---|
| 2♠ | servitor | Null Relay Adept | `voltari-spades-2` | Null Revision — When this attack differs in suit from your previous attack. Gain 1 Charge. Charge persists between turns, to a maximum of 6. |
| 3♠ | servitor | Null Grid Surveyor | `voltari-spades-3` | Null Revision — When this attack differs in suit from your previous attack. Gain 1 Charge. Charge persists between turns, to a maximum of 6. |
| 4♠ | servitor | Null Signal Warden | `voltari-spades-4` | Null Revision — When this attack differs in suit from your previous attack. Gain 1 Charge. Charge persists between turns, to a maximum of 6. |
| 5♠ | servitor | Null Process Auditor | `voltari-spades-5` | Null Revision — When this attack differs in suit from your previous attack. Gain 1 Charge. Charge persists between turns, to a maximum of 6. |
| 6♠ | servitor | Null Energy Broker | `voltari-spades-6` | Null Revision — When this attack differs in suit from your previous attack. If you have at least 1, spend 1 Charge. It gets +2 value. Charge persists between turns, to a maximum of 6. |
| 7♠ | servitor | Null Consent Keeper | `voltari-spades-7` | Null Revision — When this attack differs in suit from your previous attack. If you have at least 1, spend 1 Charge. It gets +2 value. Charge persists between turns, to a maximum of 6. |
| 8♠ | servitor | Null Pattern Engineer | `voltari-spades-8` | Null Revision — When this attack differs in suit from your previous attack. If you have at least 1, spend 1 Charge. It gets +2 value. Charge persists between turns, to a maximum of 6. |
| 9♠ | servitor | Null System Mediator | `voltari-spades-9` | Null Revision — When this attack differs in suit from your previous attack. If you have at least 1, spend 1 Charge. It gets +2 value. Charge persists between turns, to a maximum of 6. |
| 10♠ | conduit | Null Anchor Architect | `voltari-spades-10` | When played, Discover a Conduit from the top five. Null Revision — Conduit — Permanent. When played, gain 2 Charge. Once each turn, when your attack differs in suit from your previous attack. Charge persists between turns, to a maximum of 6. |
| J♠ | servitor | Null Optimization Envoy | `voltari-spades-jack` | Null Revision — When this attack differs in suit from your previous attack. Gain 1 Charge. It gets +1 value. Charge persists between turns, to a maximum of 6. |
| Q♠ | conduit | Null Circuit Matriarch | `voltari-spades-queen` | Null Revision — Conduit — Permanent. When played, gain 1 Charge. Once each turn, when your attack differs in suit from your previous attack. If you have at least 1, spend 1 Charge. The triggering card gets +1 value. Draw 1 extra card at turn end. Charge persists between turns, to a maximum of 6. |
| K♠ | servitor | Null Process Sovereign | `voltari-spades-king` | Null Revision — When this attack differs in suit from your previous attack. Gain 1 Charge. It gets +1 value. Charge persists between turns, to a maximum of 6. |
| A♠ | conduit | Null Prime Continuity | `voltari-spades-ace` | Null Revision — Conduit — Permanent. When played, gain 2 Charge. Once each turn, when your attack differs in suit from your previous attack. If you have at least 2, spend 2 Charge. The triggering card gets +2 value. Draw 1 extra card at turn end. Charge persists between turns, to a maximum of 6. |
| 2♥ | servitor | Sovereign Relay Adept | `voltari-hearts-2` | Sovereign Protocol — When this is your first block of the turn. Gain 1 Charge. Charge persists between turns, to a maximum of 6. |
| 3♥ | servitor | Sovereign Grid Surveyor | `voltari-hearts-3` | Sovereign Protocol — When this is your first block of the turn. Gain 1 Charge. Charge persists between turns, to a maximum of 6. |
| 4♥ | servitor | Sovereign Signal Warden | `voltari-hearts-4` | Sovereign Protocol — When this is your first block of the turn. Gain 1 Charge. Charge persists between turns, to a maximum of 6. |
| 5♥ | servitor | Sovereign Process Auditor | `voltari-hearts-5` | Sovereign Protocol — When this is your first block of the turn. Gain 1 Charge. Charge persists between turns, to a maximum of 6. |
| 6♥ | servitor | Sovereign Energy Broker | `voltari-hearts-6` | Sovereign Protocol — When this is your first block of the turn. If you have at least 1, spend 1 Charge. It gets +2 value. Charge persists between turns, to a maximum of 6. |
| 7♥ | servitor | Sovereign Consent Keeper | `voltari-hearts-7` | Sovereign Protocol — When this is your first block of the turn. If you have at least 1, spend 1 Charge. It gets +2 value. Charge persists between turns, to a maximum of 6. |
| 8♥ | servitor | Sovereign Pattern Engineer | `voltari-hearts-8` | Sovereign Protocol — When this is your first block of the turn. If you have at least 1, spend 1 Charge. It gets +2 value. Charge persists between turns, to a maximum of 6. |
| 9♥ | servitor | Sovereign System Mediator | `voltari-hearts-9` | Sovereign Protocol — When this is your first block of the turn. If you have at least 1, spend 1 Charge. It gets +2 value. Charge persists between turns, to a maximum of 6. |
| 10♥ | conduit | Sovereign Anchor Architect | `voltari-hearts-10` | Sovereign Protocol — Conduit — Permanent. When played, gain 2 Charge. Once each turn, when you declare your first block. Charge persists between turns, to a maximum of 6. |
| J♥ | servitor | Sovereign Optimization Envoy | `voltari-hearts-jack` | Sovereign Protocol — When this is your first block of the turn. Gain 1 Charge. It gets +1 value. Charge persists between turns, to a maximum of 6. |
| Q♥ | conduit | Sovereign Circuit Matriarch | `voltari-hearts-queen` | Sovereign Protocol — Conduit — Permanent. When played, gain 1 Charge. Once each turn, when you declare your first block. If you have at least 1, spend 1 Charge. The triggering card gets +1 value. Draw 1 extra card at turn end. Charge persists between turns, to a maximum of 6. |
| K♥ | servitor | Sovereign Process Sovereign | `voltari-hearts-king` | Sovereign Protocol — When this is your first block of the turn. Gain 1 Charge. It gets +1 value. Charge persists between turns, to a maximum of 6. |
| A♥ | conduit | Sovereign Prime Continuity | `voltari-hearts-ace` | Sovereign Protocol — Conduit — Permanent. When played, gain 2 Charge. Once each turn, when you declare your first block. If you have at least 2, spend 2 Charge. The triggering card gets +2 value. Draw 1 extra card at turn end. Charge persists between turns, to a maximum of 6. |
| 2♦ | servitor | Golden Relay Adept | `voltari-diamonds-2` | Golden Integration — When this attacks from a lane. Gain 1 Charge. Charge persists between turns, to a maximum of 6. |
| 3♦ | servitor | Golden Grid Surveyor | `voltari-diamonds-3` | Golden Integration — When this attacks from a lane. Gain 1 Charge. Charge persists between turns, to a maximum of 6. |
| 4♦ | servitor | Golden Signal Warden | `voltari-diamonds-4` | Golden Integration — When this attacks from a lane. Gain 1 Charge. Charge persists between turns, to a maximum of 6. |
| 5♦ | servitor | Golden Process Auditor | `voltari-diamonds-5` | Golden Integration — When this attacks from a lane. Gain 1 Charge. Charge persists between turns, to a maximum of 6. |
| 6♦ | servitor | Golden Energy Broker | `voltari-diamonds-6` | Golden Integration — When this attacks from a lane. If you have at least 1, spend 1 Charge. It gets +2 value. Charge persists between turns, to a maximum of 6. |
| 7♦ | servitor | Golden Consent Keeper | `voltari-diamonds-7` | Golden Integration — When this attacks from a lane. If you have at least 1, spend 1 Charge. It gets +2 value. Charge persists between turns, to a maximum of 6. |
| 8♦ | servitor | Golden Pattern Engineer | `voltari-diamonds-8` | Golden Integration — When this attacks from a lane. If you have at least 1, spend 1 Charge. It gets +2 value. Charge persists between turns, to a maximum of 6. |
| 9♦ | servitor | Golden System Mediator | `voltari-diamonds-9` | Golden Integration — When this attacks from a lane. If you have at least 1, spend 1 Charge. It gets +2 value. Charge persists between turns, to a maximum of 6. |
| 10♦ | conduit | Golden Anchor Architect | `voltari-diamonds-10` | Golden Integration — Conduit — Permanent. When played, gain 2 Charge. Once each turn, when one of your lane cards attacks. Charge persists between turns, to a maximum of 6. |
| J♦ | servitor | Golden Optimization Envoy | `voltari-diamonds-jack` | Golden Integration — When this attacks from a lane. Gain 1 Charge. It gets +1 value. Charge persists between turns, to a maximum of 6. |
| Q♦ | conduit | Golden Circuit Matriarch | `voltari-diamonds-queen` | Golden Integration — Conduit — Permanent. When played, gain 1 Charge. Once each turn, when one of your lane cards attacks. If you have at least 1, spend 1 Charge. The triggering card gets +1 value. Draw 1 extra card at turn end. Charge persists between turns, to a maximum of 6. |
| K♦ | servitor | Golden Process Sovereign | `voltari-diamonds-king` | Golden Integration — When this attacks from a lane. Gain 1 Charge. It gets +1 value. Charge persists between turns, to a maximum of 6. |
| A♦ | conduit | Golden Prime Continuity | `voltari-diamonds-ace` | Golden Integration — Conduit — Permanent. When played, gain 2 Charge. Once each turn, when one of your lane cards attacks. If you have at least 2, spend 2 Charge. The triggering card gets +2 value. Draw 1 extra card at turn end. Charge persists between turns, to a maximum of 6. |
| 2♣ | servitor | Conduit Relay Adept | `voltari-clubs-2` | Conduit Sequence — When this is your third or later attack of the turn. Gain 1 Charge. Charge persists between turns, to a maximum of 6. |
| 3♣ | servitor | Conduit Grid Surveyor | `voltari-clubs-3` | Conduit Sequence — When this is your third or later attack of the turn. Gain 1 Charge. Charge persists between turns, to a maximum of 6. |
| 4♣ | servitor | Conduit Signal Warden | `voltari-clubs-4` | Conduit Sequence — When this is your third or later attack of the turn. Gain 1 Charge. Charge persists between turns, to a maximum of 6. |
| 5♣ | servitor | Conduit Process Auditor | `voltari-clubs-5` | Conduit Sequence — When this is your third or later attack of the turn. Gain 1 Charge. Charge persists between turns, to a maximum of 6. |
| 6♣ | servitor | Conduit Energy Broker | `voltari-clubs-6` | Conduit Sequence — When this is your third or later attack of the turn. If you have at least 1, spend 1 Charge. It gets +2 value. Charge persists between turns, to a maximum of 6. |
| 7♣ | servitor | Conduit Consent Keeper | `voltari-clubs-7` | Conduit Sequence — When this is your third or later attack of the turn. If you have at least 1, spend 1 Charge. It gets +2 value. Charge persists between turns, to a maximum of 6. |
| 8♣ | servitor | Conduit Pattern Engineer | `voltari-clubs-8` | Conduit Sequence — When this is your third or later attack of the turn. If you have at least 1, spend 1 Charge. It gets +2 value. Charge persists between turns, to a maximum of 6. |
| 9♣ | servitor | Conduit System Mediator | `voltari-clubs-9` | Conduit Sequence — When this is your third or later attack of the turn. If you have at least 1, spend 1 Charge. It gets +2 value. Charge persists between turns, to a maximum of 6. |
| 10♣ | conduit | Conduit Anchor Architect | `voltari-clubs-10` | Conduit Sequence — Conduit — Permanent. When played, gain 2 Charge. Once each turn, when you declare your third or later attack. Charge persists between turns, to a maximum of 6. |
| J♣ | servitor | Conduit Optimization Envoy | `voltari-clubs-jack` | Conduit Sequence — When this is your third or later attack of the turn. Gain 1 Charge. It gets +1 value. Charge persists between turns, to a maximum of 6. |
| Q♣ | conduit | Conduit Circuit Matriarch | `voltari-clubs-queen` | Conduit Sequence — Conduit — Permanent. When played, gain 1 Charge. Once each turn, when you declare your third or later attack. If you have at least 1, spend 1 Charge. The triggering card gets +1 value. Draw 1 extra card at turn end. Charge persists between turns, to a maximum of 6. |
| K♣ | servitor | Conduit Process Sovereign | `voltari-clubs-king` | Conduit Sequence — When this is your third or later attack of the turn. Gain 1 Charge. It gets +1 value. Charge persists between turns, to a maximum of 6. |
| A♣ | conduit | Conduit Prime Continuity | `voltari-clubs-ace` | Conduit Sequence — Conduit — Permanent. When played, gain 2 Charge. Once each turn, when you declare your third or later attack. If you have at least 2, spend 2 Charge. The triggering card gets +2 value. Draw 1 extra card at turn end. Charge persists between turns, to a maximum of 6. |

## XenDra

- Faction ID: `xendra`
- Signature card type: **Nightmare**
- Standard playing cards: **52**
- Constructed replacement cards: **52**

### Faction cards

| Role | Name | Ability | Rules text |
|---|---|---|---|
| Commander | Elias Varen, Final Conduit | — | Playable identity: change suits and perspectives until apparently fixed values reveal another aspect. |
| General | Syllith, the Echoing Child | — | Playable identity: repeat and reinterpret ordinary actions as memories, echoes, and unreliable predictions. |
| City | The Deep Currents | — | The battlefield presents several true aspects of the same event without promising which one will endure. |

### Constructed replacement cards

| Slot | Type | Name | Card ID | Rules text |
|---:|---|---|---|---|
| 2♠ | servitor | Absent Distant Witness | `xendra-spades-2` | Aspect Shift — When this attack differs in suit from your previous attack. Gain 1 Insanity. At 6 Insanity, fracture: lose 2 life (to a minimum of 1), then return to 2 Insanity. |
| 3♠ | servitor | Absent Borrowed Reflection | `xendra-spades-3` | Aspect Shift — When this attack differs in suit from your previous attack. Gain 1 Insanity. At 6 Insanity, fracture: lose 2 life (to a minimum of 1), then return to 2 Insanity. |
| 4♠ | servitor | Absent Unfixed Shape | `xendra-spades-4` | Aspect Shift — When this attack differs in suit from your previous attack. Gain 1 Insanity. At 6 Insanity, fracture: lose 2 life (to a minimum of 1), then return to 2 Insanity. |
| 5♠ | servitor | Absent Horizon Listener | `xendra-spades-5` | Aspect Shift — When this attack differs in suit from your previous attack. Gain 1 Insanity. At 6 Insanity, fracture: lose 2 life (to a minimum of 1), then return to 2 Insanity. |
| 6♠ | servitor | Absent Memory Current | `xendra-spades-6` | Aspect Shift — When this attack differs in suit from your previous attack. If you have at least 2, spend 2 Insanity. It gets +2 value. At 6 Insanity, fracture: lose 2 life (to a minimum of 1), then return to 2 Insanity. |
| 7♠ | servitor | Absent Aspect Weaver | `xendra-spades-7` | Aspect Shift — When this attack differs in suit from your previous attack. If you have at least 2, spend 2 Insanity. It gets +2 value. At 6 Insanity, fracture: lose 2 life (to a minimum of 1), then return to 2 Insanity. |
| 8♠ | servitor | Absent Threshold Echo | `xendra-spades-8` | Aspect Shift — When this attack differs in suit from your previous attack. If you have at least 2, spend 2 Insanity. It gets +2 value. At 6 Insanity, fracture: lose 2 life (to a minimum of 1), then return to 2 Insanity. |
| 9♠ | servitor | Absent Impossible Pilgrim | `xendra-spades-9` | Aspect Shift — When this attack differs in suit from your previous attack. If you have at least 2, spend 2 Insanity. It gets +2 value. At 6 Insanity, fracture: lose 2 life (to a minimum of 1), then return to 2 Insanity. |
| 10♠ | nightmare | Absent Veiled Harbinger | `xendra-spades-10` | When played, Discover a Nightmare from the top five. Aspect Shift — Nightmare — Permanent. When played, gain 1 Insanity. Once each turn, when your attack differs in suit from your previous attack. The triggering card gets +1 value. At 6 Insanity, fracture: lose 2 life (to a minimum of 1), then return to 2 Insanity. |
| J♠ | servitor | Absent Deep Voice | `xendra-spades-jack` | Aspect Shift — When this attack differs in suit from your previous attack. Gain 1 Insanity. It gets +1 value. At 6 Insanity, fracture: lose 2 life (to a minimum of 1), then return to 2 Insanity. |
| Q♠ | nightmare | Absent Queen of Angles | `xendra-spades-queen` | Aspect Shift — Nightmare — Permanent. When played, gain 2 Insanity. Once each turn, when your attack differs in suit from your previous attack. If you have at least 2, spend 2 Insanity. The triggering card gets +1 value. At 6 Insanity, fracture: lose 2 life (to a minimum of 1), then return to 2 Insanity. |
| K♠ | servitor | Absent King Without Form | `xendra-spades-king` | Aspect Shift — When this attack differs in suit from your previous attack. Gain 1 Insanity. It gets +1 value. At 6 Insanity, fracture: lose 2 life (to a minimum of 1), then return to 2 Insanity. |
| A♠ | nightmare | Absent Total Eclipse | `xendra-spades-ace` | Aspect Shift — Nightmare — Permanent. When played, gain 3 Insanity. Once each turn, when your attack differs in suit from your previous attack. If you have at least 3, spend 3 Insanity. The triggering card gets +2 value. At 6 Insanity, fracture: lose 2 life (to a minimum of 1), then return to 2 Insanity. |
| 2♥ | servitor | Dreaming Distant Witness | `xendra-hearts-2` | Dream Mirror — When this matches the attacking card's suit. Gain 1 Insanity. At 6 Insanity, fracture: lose 2 life (to a minimum of 1), then return to 2 Insanity. |
| 3♥ | servitor | Dreaming Borrowed Reflection | `xendra-hearts-3` | Dream Mirror — When this matches the attacking card's suit. Gain 1 Insanity. At 6 Insanity, fracture: lose 2 life (to a minimum of 1), then return to 2 Insanity. |
| 4♥ | servitor | Dreaming Unfixed Shape | `xendra-hearts-4` | Dream Mirror — When this matches the attacking card's suit. Gain 1 Insanity. At 6 Insanity, fracture: lose 2 life (to a minimum of 1), then return to 2 Insanity. |
| 5♥ | servitor | Dreaming Horizon Listener | `xendra-hearts-5` | Dream Mirror — When this matches the attacking card's suit. Gain 1 Insanity. At 6 Insanity, fracture: lose 2 life (to a minimum of 1), then return to 2 Insanity. |
| 6♥ | servitor | Dreaming Memory Current | `xendra-hearts-6` | Dream Mirror — When this matches the attacking card's suit. If you have at least 2, spend 2 Insanity. Prevent 2 damage from that combat. At 6 Insanity, fracture: lose 2 life (to a minimum of 1), then return to 2 Insanity. |
| 7♥ | servitor | Dreaming Aspect Weaver | `xendra-hearts-7` | Dream Mirror — When this matches the attacking card's suit. If you have at least 2, spend 2 Insanity. Prevent 2 damage from that combat. At 6 Insanity, fracture: lose 2 life (to a minimum of 1), then return to 2 Insanity. |
| 8♥ | servitor | Dreaming Threshold Echo | `xendra-hearts-8` | Dream Mirror — When this matches the attacking card's suit. If you have at least 2, spend 2 Insanity. Prevent 2 damage from that combat. At 6 Insanity, fracture: lose 2 life (to a minimum of 1), then return to 2 Insanity. |
| 9♥ | servitor | Dreaming Impossible Pilgrim | `xendra-hearts-9` | Dream Mirror — When this matches the attacking card's suit. If you have at least 2, spend 2 Insanity. Prevent 2 damage from that combat. At 6 Insanity, fracture: lose 2 life (to a minimum of 1), then return to 2 Insanity. |
| 10♥ | nightmare | Dreaming Veiled Harbinger | `xendra-hearts-10` | Dream Mirror — Nightmare — Permanent. When played, gain 1 Insanity. Once each turn, when you declare your first block. Prevent 1 damage from that combat. At 6 Insanity, fracture: lose 2 life (to a minimum of 1), then return to 2 Insanity. |
| J♥ | servitor | Dreaming Deep Voice | `xendra-hearts-jack` | Dream Mirror — When this matches the attacking card's suit. Gain 1 Insanity. Prevent 1 damage from that combat. At 6 Insanity, fracture: lose 2 life (to a minimum of 1), then return to 2 Insanity. |
| Q♥ | nightmare | Dreaming Queen of Angles | `xendra-hearts-queen` | Dream Mirror — Nightmare — Permanent. When played, gain 2 Insanity. Once each turn, when you declare your first block. If you have at least 2, spend 2 Insanity. Prevent 1 damage from that combat. At 6 Insanity, fracture: lose 2 life (to a minimum of 1), then return to 2 Insanity. |
| K♥ | servitor | Dreaming King Without Form | `xendra-hearts-king` | Dream Mirror — When this matches the attacking card's suit. Gain 1 Insanity. Prevent 1 damage from that combat. At 6 Insanity, fracture: lose 2 life (to a minimum of 1), then return to 2 Insanity. |
| A♥ | nightmare | Dreaming Total Eclipse | `xendra-hearts-ace` | Dream Mirror — Nightmare — Permanent. When played, gain 3 Insanity. Once each turn, when you declare your first block. If you have at least 3, spend 3 Insanity. Prevent 2 damage from that combat. At 6 Insanity, fracture: lose 2 life (to a minimum of 1), then return to 2 Insanity. |
| 2♦ | servitor | Prismatic Distant Witness | `xendra-diamonds-2` | Prismatic Echo — When this attack matches the suit of your previous attack. Gain 1 Insanity. At 6 Insanity, fracture: lose 2 life (to a minimum of 1), then return to 2 Insanity. |
| 3♦ | servitor | Prismatic Borrowed Reflection | `xendra-diamonds-3` | Prismatic Echo — When this attack matches the suit of your previous attack. Gain 1 Insanity. At 6 Insanity, fracture: lose 2 life (to a minimum of 1), then return to 2 Insanity. |
| 4♦ | servitor | Prismatic Unfixed Shape | `xendra-diamonds-4` | Prismatic Echo — When this attack matches the suit of your previous attack. Gain 1 Insanity. At 6 Insanity, fracture: lose 2 life (to a minimum of 1), then return to 2 Insanity. |
| 5♦ | servitor | Prismatic Horizon Listener | `xendra-diamonds-5` | Prismatic Echo — When this attack matches the suit of your previous attack. Gain 1 Insanity. At 6 Insanity, fracture: lose 2 life (to a minimum of 1), then return to 2 Insanity. |
| 6♦ | servitor | Prismatic Memory Current | `xendra-diamonds-6` | Prismatic Echo — When this attack matches the suit of your previous attack. If you have at least 2, spend 2 Insanity. Draw 1 extra card at turn end. At 6 Insanity, fracture: lose 2 life (to a minimum of 1), then return to 2 Insanity. |
| 7♦ | servitor | Prismatic Aspect Weaver | `xendra-diamonds-7` | Prismatic Echo — When this attack matches the suit of your previous attack. If you have at least 2, spend 2 Insanity. Draw 1 extra card at turn end. At 6 Insanity, fracture: lose 2 life (to a minimum of 1), then return to 2 Insanity. |
| 8♦ | servitor | Prismatic Threshold Echo | `xendra-diamonds-8` | Prismatic Echo — When this attack matches the suit of your previous attack. If you have at least 2, spend 2 Insanity. Draw 1 extra card at turn end. At 6 Insanity, fracture: lose 2 life (to a minimum of 1), then return to 2 Insanity. |
| 9♦ | servitor | Prismatic Impossible Pilgrim | `xendra-diamonds-9` | Prismatic Echo — When this attack matches the suit of your previous attack. If you have at least 2, spend 2 Insanity. Draw 1 extra card at turn end. At 6 Insanity, fracture: lose 2 life (to a minimum of 1), then return to 2 Insanity. |
| 10♦ | nightmare | Prismatic Veiled Harbinger | `xendra-diamonds-10` | Prismatic Echo — Nightmare — Permanent. When played, gain 1 Insanity. Once each turn, when one of your lane cards attacks. Draw 1 extra card at turn end. At 6 Insanity, fracture: lose 2 life (to a minimum of 1), then return to 2 Insanity. |
| J♦ | servitor | Prismatic Deep Voice | `xendra-diamonds-jack` | Prismatic Echo — When this attack matches the suit of your previous attack. Gain 1 Insanity. Draw 1 extra card at turn end. At 6 Insanity, fracture: lose 2 life (to a minimum of 1), then return to 2 Insanity. |
| Q♦ | nightmare | Prismatic Queen of Angles | `xendra-diamonds-queen` | Prismatic Echo — Nightmare — Permanent. When played, gain 2 Insanity. Once each turn, when one of your lane cards attacks. If you have at least 2, spend 2 Insanity. Draw 1 extra card at turn end. At 6 Insanity, fracture: lose 2 life (to a minimum of 1), then return to 2 Insanity. |
| K♦ | servitor | Prismatic King Without Form | `xendra-diamonds-king` | Prismatic Echo — When this attack matches the suit of your previous attack. Gain 1 Insanity. Draw 1 extra card at turn end. At 6 Insanity, fracture: lose 2 life (to a minimum of 1), then return to 2 Insanity. |
| A♦ | nightmare | Prismatic Total Eclipse | `xendra-diamonds-ace` | Prismatic Echo — Nightmare — Permanent. When played, gain 3 Insanity. Once each turn, when one of your lane cards attacks. If you have at least 3, spend 3 Insanity. Draw 1 extra card at turn end. At 6 Insanity, fracture: lose 2 life (to a minimum of 1), then return to 2 Insanity. |
| 2♣ | servitor | Resonant Distant Witness | `xendra-clubs-2` | Resonant Distortion — When this blocks an attack played from hand. Gain 1 Insanity. At 6 Insanity, fracture: lose 2 life (to a minimum of 1), then return to 2 Insanity. |
| 3♣ | servitor | Resonant Borrowed Reflection | `xendra-clubs-3` | Resonant Distortion — When this blocks an attack played from hand. Gain 1 Insanity. At 6 Insanity, fracture: lose 2 life (to a minimum of 1), then return to 2 Insanity. |
| 4♣ | servitor | Resonant Unfixed Shape | `xendra-clubs-4` | Resonant Distortion — When this blocks an attack played from hand. Gain 1 Insanity. At 6 Insanity, fracture: lose 2 life (to a minimum of 1), then return to 2 Insanity. |
| 5♣ | servitor | Resonant Horizon Listener | `xendra-clubs-5` | Resonant Distortion — When this blocks an attack played from hand. Gain 1 Insanity. At 6 Insanity, fracture: lose 2 life (to a minimum of 1), then return to 2 Insanity. |
| 6♣ | servitor | Resonant Memory Current | `xendra-clubs-6` | Resonant Distortion — When this blocks an attack played from hand. If you have at least 2, spend 2 Insanity. Gain 2 life. At 6 Insanity, fracture: lose 2 life (to a minimum of 1), then return to 2 Insanity. |
| 7♣ | servitor | Resonant Aspect Weaver | `xendra-clubs-7` | Resonant Distortion — When this blocks an attack played from hand. If you have at least 2, spend 2 Insanity. Gain 2 life. At 6 Insanity, fracture: lose 2 life (to a minimum of 1), then return to 2 Insanity. |
| 8♣ | servitor | Resonant Threshold Echo | `xendra-clubs-8` | Resonant Distortion — When this blocks an attack played from hand. If you have at least 2, spend 2 Insanity. Gain 2 life. At 6 Insanity, fracture: lose 2 life (to a minimum of 1), then return to 2 Insanity. |
| 9♣ | servitor | Resonant Impossible Pilgrim | `xendra-clubs-9` | Resonant Distortion — When this blocks an attack played from hand. If you have at least 2, spend 2 Insanity. Gain 2 life. At 6 Insanity, fracture: lose 2 life (to a minimum of 1), then return to 2 Insanity. |
| 10♣ | nightmare | Resonant Veiled Harbinger | `xendra-clubs-10` | Resonant Distortion — Nightmare — Permanent. When played, gain 1 Insanity. Once each turn, when you declare your third or later attack. Gain 1 life. At 6 Insanity, fracture: lose 2 life (to a minimum of 1), then return to 2 Insanity. |
| J♣ | servitor | Resonant Deep Voice | `xendra-clubs-jack` | Resonant Distortion — When this blocks an attack played from hand. Gain 1 Insanity. Gain 1 life. At 6 Insanity, fracture: lose 2 life (to a minimum of 1), then return to 2 Insanity. |
| Q♣ | nightmare | Resonant Queen of Angles | `xendra-clubs-queen` | Resonant Distortion — Nightmare — Permanent. When played, gain 2 Insanity. Once each turn, when you declare your third or later attack. If you have at least 2, spend 2 Insanity. Gain 1 life. At 6 Insanity, fracture: lose 2 life (to a minimum of 1), then return to 2 Insanity. |
| K♣ | servitor | Resonant King Without Form | `xendra-clubs-king` | Resonant Distortion — When this blocks an attack played from hand. Gain 1 Insanity. Gain 1 life. At 6 Insanity, fracture: lose 2 life (to a minimum of 1), then return to 2 Insanity. |
| A♣ | nightmare | Resonant Total Eclipse | `xendra-clubs-ace` | Resonant Distortion — Nightmare — Permanent. When played, gain 3 Insanity. Once each turn, when you declare your third or later attack. If you have at least 3, spend 3 Insanity. Gain 2 life. At 6 Insanity, fracture: lose 2 life (to a minimum of 1), then return to 2 Insanity. |

## The Continuants

- Faction ID: `morphlings`
- Signature card type: **Biomorph**
- Standard playing cards: **52**
- Constructed replacement cards: **52**

### Faction cards

| Role | Name | Ability | Rules text |
|---|---|---|---|
| Commander | Captain Ilyra Vale, Keeper of the First Shape | — | A grotesquely transformed former Astral Vanguard test subject whose fused uniform and remembered oath make her humanity undeniable. Build Continuity by adapting to changing attacks and resilient blocks. At 6 Continuity, cohere: gain 1 life, draw 1 extra card at turn end, then return to 2. |
| General (`tessan`) | Dr. Alden Voss, Witness of Continuity | — | The researcher who exposed the laboratory and recognized every transformed subject as the same human person. Spades adapt, Hearts shelter, Diamonds remember, and Clubs become together; every changed form has a role without becoming compulsory. |
| City | The Refuge of Returning Light | — | Built on an abandoned station after Vanguard planets refused the escaped Test Subjects entry. Continuity persists between turns, and the Refuge recognizes personhood where quarantine law saw only contamination. |

### Constructed replacement cards

| Slot | Type | Name | Card ID | Rules text |
|---:|---|---|---|---|
| 2♠ | servitor | Adaptive Test Subject | `morphlings-spades-2` | Adaptive Edge — When this attack differs in suit from your previous attack. Gain 1 Continuity. Continuity persists between turns, to a maximum of 6. At 6 Continuity, cohere: gain 1 life, draw 1 extra card at turn end, then return to 2 Continuity. |
| 3♠ | servitor | Adaptive Soft-Shell Scout | `morphlings-spades-3` | Adaptive Edge — When this attack differs in suit from your previous attack. Gain 1 Continuity. Continuity persists between turns, to a maximum of 6. At 6 Continuity, cohere: gain 1 life, draw 1 extra card at turn end, then return to 2 Continuity. |
| 4♠ | servitor | Adaptive Shape Listener | `morphlings-spades-4` | Adaptive Edge — When this attack differs in suit from your previous attack. Gain 1 Continuity. Continuity persists between turns, to a maximum of 6. At 6 Continuity, cohere: gain 1 life, draw 1 extra card at turn end, then return to 2 Continuity. |
| 5♠ | servitor | Adaptive Escape Guide | `morphlings-spades-5` | Adaptive Edge — When this attack differs in suit from your previous attack. Gain 1 Continuity. Continuity persists between turns, to a maximum of 6. At 6 Continuity, cohere: gain 1 life, draw 1 extra card at turn end, then return to 2 Continuity. |
| 6♠ | servitor | Adaptive Wound Keeper | `morphlings-spades-6` | Adaptive Edge — When this attack differs in suit from your previous attack. If you have at least 1, spend 1 Continuity. It gets +1 value. Continuity persists between turns, to a maximum of 6. At 6 Continuity, cohere: gain 1 life, draw 1 extra card at turn end, then return to 2 Continuity. |
| 7♠ | servitor | Adaptive Continuity Bearer | `morphlings-spades-7` | Adaptive Edge — When this attack differs in suit from your previous attack. If you have at least 1, spend 1 Continuity. It gets +1 value. Continuity persists between turns, to a maximum of 6. At 6 Continuity, cohere: gain 1 life, draw 1 extra card at turn end, then return to 2 Continuity. |
| 8♠ | servitor | Adaptive Lab-Breaker | `morphlings-spades-8` | Adaptive Edge — When this attack differs in suit from your previous attack. If you have at least 1, spend 1 Continuity. It gets +1 value. Continuity persists between turns, to a maximum of 6. At 6 Continuity, cohere: gain 1 life, draw 1 extra card at turn end, then return to 2 Continuity. |
| 9♠ | servitor | Adaptive Refuge Warden | `morphlings-spades-9` | Adaptive Edge — When this attack differs in suit from your previous attack. If you have at least 1, spend 1 Continuity. It gets +1 value. Continuity persists between turns, to a maximum of 6. At 6 Continuity, cohere: gain 1 life, draw 1 extra card at turn end, then return to 2 Continuity. |
| 10♠ | biomorph | Adaptive Many-Form Guardian | `morphlings-spades-10` | When played, Discover a Servitor from the top five. Adaptive Edge — Biomorph — Permanent. When played, gain 2 Continuity. Once each turn, when your attack differs in suit from your previous attack. The triggering card gets +1 value. Continuity persists between turns, to a maximum of 6. At 6 Continuity, cohere: gain 1 life, draw 1 extra card at turn end, then return to 2 Continuity. |
| J♠ | servitor | Adaptive Living Witness | `morphlings-spades-jack` | Adaptive Edge — When this attack differs in suit from your previous attack. Gain 1 Continuity. It gets +1 value. Continuity persists between turns, to a maximum of 6. At 6 Continuity, cohere: gain 1 life, draw 1 extra card at turn end, then return to 2 Continuity. |
| Q♠ | biomorph | Adaptive Memory Matriarch | `morphlings-spades-queen` | Adaptive Edge — Biomorph — Permanent. When played, gain 1 Continuity. Once each turn, when your attack differs in suit from your previous attack. If you have at least 1, spend 1 Continuity. The triggering card gets +1 value. Continuity persists between turns, to a maximum of 6. At 6 Continuity, cohere: gain 1 life, draw 1 extra card at turn end, then return to 2 Continuity. |
| K♠ | servitor | Adaptive Cohesion Keeper | `morphlings-spades-king` | Adaptive Edge — When this attack differs in suit from your previous attack. Gain 1 Continuity. It gets +1 value. Continuity persists between turns, to a maximum of 6. At 6 Continuity, cohere: gain 1 life, draw 1 extra card at turn end, then return to 2 Continuity. |
| A♠ | biomorph | Adaptive Future Unfolding | `morphlings-spades-ace` | Adaptive Edge — Biomorph — Permanent. When played, gain 1 Continuity. Once each turn, when your attack differs in suit from your previous attack. If you have at least 2, spend 2 Continuity. The triggering card gets +2 value. Continuity persists between turns, to a maximum of 6. At 6 Continuity, cohere: gain 1 life, draw 1 extra card at turn end, then return to 2 Continuity. |
| 2♥ | servitor | Sheltering Test Subject | `morphlings-hearts-2` | Sheltering Shape — When this blocks a higher-value attacker. Gain 1 Continuity. Continuity persists between turns, to a maximum of 6. At 6 Continuity, cohere: gain 1 life, draw 1 extra card at turn end, then return to 2 Continuity. |
| 3♥ | servitor | Sheltering Soft-Shell Scout | `morphlings-hearts-3` | Sheltering Shape — When this blocks a higher-value attacker. Gain 1 Continuity. Continuity persists between turns, to a maximum of 6. At 6 Continuity, cohere: gain 1 life, draw 1 extra card at turn end, then return to 2 Continuity. |
| 4♥ | servitor | Sheltering Shape Listener | `morphlings-hearts-4` | Sheltering Shape — When this blocks a higher-value attacker. Gain 1 Continuity. Continuity persists between turns, to a maximum of 6. At 6 Continuity, cohere: gain 1 life, draw 1 extra card at turn end, then return to 2 Continuity. |
| 5♥ | servitor | Sheltering Escape Guide | `morphlings-hearts-5` | Sheltering Shape — When this blocks a higher-value attacker. Gain 1 Continuity. Continuity persists between turns, to a maximum of 6. At 6 Continuity, cohere: gain 1 life, draw 1 extra card at turn end, then return to 2 Continuity. |
| 6♥ | servitor | Sheltering Wound Keeper | `morphlings-hearts-6` | Sheltering Shape — When this blocks a higher-value attacker. If you have at least 1, spend 1 Continuity. Prevent 1 damage from that combat. Continuity persists between turns, to a maximum of 6. At 6 Continuity, cohere: gain 1 life, draw 1 extra card at turn end, then return to 2 Continuity. |
| 7♥ | servitor | Sheltering Continuity Bearer | `morphlings-hearts-7` | Sheltering Shape — When this blocks a higher-value attacker. If you have at least 1, spend 1 Continuity. Prevent 1 damage from that combat. Continuity persists between turns, to a maximum of 6. At 6 Continuity, cohere: gain 1 life, draw 1 extra card at turn end, then return to 2 Continuity. |
| 8♥ | servitor | Sheltering Lab-Breaker | `morphlings-hearts-8` | Sheltering Shape — When this blocks a higher-value attacker. If you have at least 1, spend 1 Continuity. Prevent 1 damage from that combat. Continuity persists between turns, to a maximum of 6. At 6 Continuity, cohere: gain 1 life, draw 1 extra card at turn end, then return to 2 Continuity. |
| 9♥ | servitor | Sheltering Refuge Warden | `morphlings-hearts-9` | Sheltering Shape — When this blocks a higher-value attacker. If you have at least 1, spend 1 Continuity. Prevent 1 damage from that combat. Continuity persists between turns, to a maximum of 6. At 6 Continuity, cohere: gain 1 life, draw 1 extra card at turn end, then return to 2 Continuity. |
| 10♥ | biomorph | Sheltering Many-Form Guardian | `morphlings-hearts-10` | Sheltering Shape — Biomorph — Permanent. When played, gain 2 Continuity. Once each turn, when you declare your first block. Prevent 1 damage from that combat. Continuity persists between turns, to a maximum of 6. At 6 Continuity, cohere: gain 1 life, draw 1 extra card at turn end, then return to 2 Continuity. |
| J♥ | servitor | Sheltering Living Witness | `morphlings-hearts-jack` | Sheltering Shape — When this blocks a higher-value attacker. Gain 1 Continuity. Prevent 1 damage from that combat. Continuity persists between turns, to a maximum of 6. At 6 Continuity, cohere: gain 1 life, draw 1 extra card at turn end, then return to 2 Continuity. |
| Q♥ | biomorph | Sheltering Memory Matriarch | `morphlings-hearts-queen` | Sheltering Shape — Biomorph — Permanent. When played, gain 1 Continuity. Once each turn, when you declare your first block. If you have at least 1, spend 1 Continuity. Prevent 1 damage from that combat. Continuity persists between turns, to a maximum of 6. At 6 Continuity, cohere: gain 1 life, draw 1 extra card at turn end, then return to 2 Continuity. |
| K♥ | servitor | Sheltering Cohesion Keeper | `morphlings-hearts-king` | Sheltering Shape — When this blocks a higher-value attacker. Gain 1 Continuity. Prevent 1 damage from that combat. Continuity persists between turns, to a maximum of 6. At 6 Continuity, cohere: gain 1 life, draw 1 extra card at turn end, then return to 2 Continuity. |
| A♥ | biomorph | Sheltering Future Unfolding | `morphlings-hearts-ace` | Sheltering Shape — Biomorph — Permanent. When played, gain 1 Continuity. Once each turn, when you declare your first block. If you have at least 2, spend 2 Continuity. Prevent 2 damage from that combat. Continuity persists between turns, to a maximum of 6. At 6 Continuity, cohere: gain 1 life, draw 1 extra card at turn end, then return to 2 Continuity. |
| 2♦ | servitor | Remembered Test Subject | `morphlings-diamonds-2` | Remembered Form — When this attacks after a lower-value card was played. Gain 1 Continuity. Continuity persists between turns, to a maximum of 6. At 6 Continuity, cohere: gain 1 life, draw 1 extra card at turn end, then return to 2 Continuity. |
| 3♦ | servitor | Remembered Soft-Shell Scout | `morphlings-diamonds-3` | Remembered Form — When this attacks after a lower-value card was played. Gain 1 Continuity. Continuity persists between turns, to a maximum of 6. At 6 Continuity, cohere: gain 1 life, draw 1 extra card at turn end, then return to 2 Continuity. |
| 4♦ | servitor | Remembered Shape Listener | `morphlings-diamonds-4` | Remembered Form — When this attacks after a lower-value card was played. Gain 1 Continuity. Continuity persists between turns, to a maximum of 6. At 6 Continuity, cohere: gain 1 life, draw 1 extra card at turn end, then return to 2 Continuity. |
| 5♦ | servitor | Remembered Escape Guide | `morphlings-diamonds-5` | Remembered Form — When this attacks after a lower-value card was played. Gain 1 Continuity. Continuity persists between turns, to a maximum of 6. At 6 Continuity, cohere: gain 1 life, draw 1 extra card at turn end, then return to 2 Continuity. |
| 6♦ | servitor | Remembered Wound Keeper | `morphlings-diamonds-6` | Remembered Form — When this attacks after a lower-value card was played. If you have at least 1, spend 1 Continuity. Draw 1 extra card at turn end. Continuity persists between turns, to a maximum of 6. At 6 Continuity, cohere: gain 1 life, draw 1 extra card at turn end, then return to 2 Continuity. |
| 7♦ | servitor | Remembered Continuity Bearer | `morphlings-diamonds-7` | Remembered Form — When this attacks after a lower-value card was played. If you have at least 1, spend 1 Continuity. Draw 1 extra card at turn end. Continuity persists between turns, to a maximum of 6. At 6 Continuity, cohere: gain 1 life, draw 1 extra card at turn end, then return to 2 Continuity. |
| 8♦ | servitor | Remembered Lab-Breaker | `morphlings-diamonds-8` | Remembered Form — When this attacks after a lower-value card was played. If you have at least 1, spend 1 Continuity. Draw 1 extra card at turn end. Continuity persists between turns, to a maximum of 6. At 6 Continuity, cohere: gain 1 life, draw 1 extra card at turn end, then return to 2 Continuity. |
| 9♦ | servitor | Remembered Refuge Warden | `morphlings-diamonds-9` | Remembered Form — When this attacks after a lower-value card was played. If you have at least 1, spend 1 Continuity. Draw 1 extra card at turn end. Continuity persists between turns, to a maximum of 6. At 6 Continuity, cohere: gain 1 life, draw 1 extra card at turn end, then return to 2 Continuity. |
| 10♦ | biomorph | Remembered Many-Form Guardian | `morphlings-diamonds-10` | Remembered Form — Biomorph — Permanent. When played, gain 2 Continuity. Once each turn, when one of your lane cards attacks. Draw 1 extra card at turn end. Continuity persists between turns, to a maximum of 6. At 6 Continuity, cohere: gain 1 life, draw 1 extra card at turn end, then return to 2 Continuity. |
| J♦ | servitor | Remembered Living Witness | `morphlings-diamonds-jack` | Remembered Form — When this attacks after a lower-value card was played. Gain 1 Continuity. Draw 1 extra card at turn end. Continuity persists between turns, to a maximum of 6. At 6 Continuity, cohere: gain 1 life, draw 1 extra card at turn end, then return to 2 Continuity. |
| Q♦ | biomorph | Remembered Memory Matriarch | `morphlings-diamonds-queen` | Remembered Form — Biomorph — Permanent. When played, gain 1 Continuity. Once each turn, when one of your lane cards attacks. If you have at least 1, spend 1 Continuity. Draw 1 extra card at turn end. Continuity persists between turns, to a maximum of 6. At 6 Continuity, cohere: gain 1 life, draw 1 extra card at turn end, then return to 2 Continuity. |
| K♦ | servitor | Remembered Cohesion Keeper | `morphlings-diamonds-king` | Remembered Form — When this attacks after a lower-value card was played. Gain 1 Continuity. Draw 1 extra card at turn end. Continuity persists between turns, to a maximum of 6. At 6 Continuity, cohere: gain 1 life, draw 1 extra card at turn end, then return to 2 Continuity. |
| A♦ | biomorph | Remembered Future Unfolding | `morphlings-diamonds-ace` | Remembered Form — Biomorph — Permanent. When played, gain 1 Continuity. Once each turn, when one of your lane cards attacks. If you have at least 2, spend 2 Continuity. Draw 1 extra card at turn end. Continuity persists between turns, to a maximum of 6. At 6 Continuity, cohere: gain 1 life, draw 1 extra card at turn end, then return to 2 Continuity. |
| 2♣ | servitor | Becoming Test Subject | `morphlings-clubs-2` | Becoming Together — When this is your second or later block of the turn. Gain 1 Continuity. Continuity persists between turns, to a maximum of 6. At 6 Continuity, cohere: gain 1 life, draw 1 extra card at turn end, then return to 2 Continuity. |
| 3♣ | servitor | Becoming Soft-Shell Scout | `morphlings-clubs-3` | Becoming Together — When this is your second or later block of the turn. Gain 1 Continuity. Continuity persists between turns, to a maximum of 6. At 6 Continuity, cohere: gain 1 life, draw 1 extra card at turn end, then return to 2 Continuity. |
| 4♣ | servitor | Becoming Shape Listener | `morphlings-clubs-4` | Becoming Together — When this is your second or later block of the turn. Gain 1 Continuity. Continuity persists between turns, to a maximum of 6. At 6 Continuity, cohere: gain 1 life, draw 1 extra card at turn end, then return to 2 Continuity. |
| 5♣ | servitor | Becoming Escape Guide | `morphlings-clubs-5` | Becoming Together — When this is your second or later block of the turn. Gain 1 Continuity. Continuity persists between turns, to a maximum of 6. At 6 Continuity, cohere: gain 1 life, draw 1 extra card at turn end, then return to 2 Continuity. |
| 6♣ | servitor | Becoming Wound Keeper | `morphlings-clubs-6` | Becoming Together — When this is your second or later block of the turn. If you have at least 1, spend 1 Continuity. Gain 1 life. Continuity persists between turns, to a maximum of 6. At 6 Continuity, cohere: gain 1 life, draw 1 extra card at turn end, then return to 2 Continuity. |
| 7♣ | servitor | Becoming Continuity Bearer | `morphlings-clubs-7` | Becoming Together — When this is your second or later block of the turn. If you have at least 1, spend 1 Continuity. Gain 1 life. Continuity persists between turns, to a maximum of 6. At 6 Continuity, cohere: gain 1 life, draw 1 extra card at turn end, then return to 2 Continuity. |
| 8♣ | servitor | Becoming Lab-Breaker | `morphlings-clubs-8` | Becoming Together — When this is your second or later block of the turn. If you have at least 1, spend 1 Continuity. Gain 1 life. Continuity persists between turns, to a maximum of 6. At 6 Continuity, cohere: gain 1 life, draw 1 extra card at turn end, then return to 2 Continuity. |
| 9♣ | servitor | Becoming Refuge Warden | `morphlings-clubs-9` | Becoming Together — When this is your second or later block of the turn. If you have at least 1, spend 1 Continuity. Gain 1 life. Continuity persists between turns, to a maximum of 6. At 6 Continuity, cohere: gain 1 life, draw 1 extra card at turn end, then return to 2 Continuity. |
| 10♣ | biomorph | Becoming Many-Form Guardian | `morphlings-clubs-10` | Becoming Together — Biomorph — Permanent. When played, gain 2 Continuity. Once each turn, when you declare your third or later attack. Gain 1 life. Continuity persists between turns, to a maximum of 6. At 6 Continuity, cohere: gain 1 life, draw 1 extra card at turn end, then return to 2 Continuity. |
| J♣ | servitor | Becoming Living Witness | `morphlings-clubs-jack` | Becoming Together — When this is your second or later block of the turn. Gain 1 Continuity. Gain 1 life. Continuity persists between turns, to a maximum of 6. At 6 Continuity, cohere: gain 1 life, draw 1 extra card at turn end, then return to 2 Continuity. |
| Q♣ | biomorph | Becoming Memory Matriarch | `morphlings-clubs-queen` | Becoming Together — Biomorph — Permanent. When played, gain 1 Continuity. Once each turn, when you declare your third or later attack. If you have at least 1, spend 1 Continuity. Gain 1 life. Continuity persists between turns, to a maximum of 6. At 6 Continuity, cohere: gain 1 life, draw 1 extra card at turn end, then return to 2 Continuity. |
| K♣ | servitor | Becoming Cohesion Keeper | `morphlings-clubs-king` | Becoming Together — When this is your second or later block of the turn. Gain 1 Continuity. Gain 1 life. Continuity persists between turns, to a maximum of 6. At 6 Continuity, cohere: gain 1 life, draw 1 extra card at turn end, then return to 2 Continuity. |
| A♣ | biomorph | Becoming Future Unfolding | `morphlings-clubs-ace` | Becoming Together — Biomorph — Permanent. When played, gain 1 Continuity. Once each turn, when you declare your third or later attack. If you have at least 2, spend 2 Continuity. Gain 2 life. Continuity persists between turns, to a maximum of 6. At 6 Continuity, cohere: gain 1 life, draw 1 extra card at turn end, then return to 2 Continuity. |

## Standard 52-card deck

Each faction's standard deck contains the following rank and suit combinations:

| Suit | Ranks | Count |
|---|---|---:|
| Spades | 2, 3, 4, 5, 6, 7, 8, 9, 10, Jack, Queen, King, Ace | 13 |
| Hearts | 2, 3, 4, 5, 6, 7, 8, 9, 10, Jack, Queen, King, Ace | 13 |
| Diamonds | 2, 3, 4, 5, 6, 7, 8, 9, 10, Jack, Queen, King, Ace | 13 |
| Clubs | 2, 3, 4, 5, 6, 7, 8, 9, 10, Jack, Queen, King, Ace | 13 |

**Total: 52 cards per faction.**


# SPIRALE 63 — Implementation Plan v1
2026-12-13 | Target: playable web vertical slice, then production. This is a technical baseline, not completed software.
Authoritative references: 01 master, 02 catalog, 03 progression. This file's §1 overrides conflicts only where explicitly stated. All numerical balancing remains provisional.

## 1. Reconciliation decisions (binding for prototype)
- Face 2x: doubles the initial numeric movement, so physical distance already reflects it. Do NOT multiply D_fisica by 2^n again. P=max(0,V_final+2*D_fisica+bonusP); intentionally removes accidental quadrupling in Master §6. For 3+2x, initial movement 6 and physical contribution 12, not 24. A 2x alone is zero without the Zero face's +4 F.
- Mira is +2 additive F on exactly one selected die. Mano Pesante forbids Mira (Master wording was ambiguous). Three dice permit one Doppio bonus if numeric pair exists; if multiple pairs pick first pair by selection order. Printed Jolly resolved to numeric counts for pair; 2x does not. R01 tests numeric movement after 2x/Piombo and before itself; R11 tests final initial movement after all adjustments.
- Piuma slots: if an Orologiaio is sold, cap vassoio to 3 by moving extras from end to discard before next Giro draw; if temporarily disabled by R18, tray stays, max selection for current turn determined at PREP. R18 picks disabled Piuma before PREP on third upcoming roll (once, stored; reveal to player), not after selection. No RNG on preview.
- Grid: 9 columns by 7 rows; 63 cells visited by clockwise rectangular spiral; final cell (5,3) zero-based, near center (not exactly geometric center). Logical position 0 not a tile. C02 maps visual index to 64-index without changing logic. Extra Labirinto resolves relative displacement -3, not hardcoded destination 39.
- R08 Ottone generates at most 1 Ducato per die (not an additional fee). R07 modifies first actual Oca multiplier of turn even if no secondary segment permitted. Payout precision added exactly once, during round payout (not again at SCORE); interest snapshot excludes all payout components.
- Oca direction uses signed incoming physical segment, including reflected return; if endpoint reached via teleport/zero, no secondary movement. Faccia Piuma can activate only first standard LAND, even if a special LAND happened earlier; consume after first standard LAND. Count successful Oca triggers separately from actual Oca hops.
- Scheletro: limit checked before benefit; if cap movement prevents teleport no reset benefit, no increment. Same rule for Bivio, Molla (no bounce or +2 without actual motion). For 63 overshoot reflect remaining travel; exact closed reflects last planned segment magnitude; position 63 transient only. At secondary cap, clamp to 62 and score with last legal terminal position, no additional LAND triggers. 512 distance fail-safe logs technical stop; deterministic, no random award.
- Locanda 19: forge once/visit using one of 3 offered legal faces selected with effects RNG; other benefits once/visit. Its +1 base F applies next turn (not current); +5 Ducati subject to cap. Bridge payment requires free Talisman slot. Extra challenges that introduce traps use generic effect handler.
- Preview: pure function enumerates faces, calculates known movement only and labels branches (Jolly, magnet, traps, gate decisions); never guarantees score when choice or unresolved random effect exists. Candidate gate score from pure scoring function; defer commit-only Piuma/material/valuta effects and their RNG until actual turn commit. No double currency or RNG during previews. Gate candidate must include deterministic already-acquired roll/trap bonuses; if a future branch would change score it is irrelevant to candidate.
- Contract feasibility tests legal selections and face outcomes from permanent+prestito inventory (not only tray); if none, unconditional success fallback instead of impossible positive-movement contract. Nonzero/positive fallback allowed only if achievable. A failed contract is not terminal; Galeotto suppresses score zero. New contract created by landing becomes pending only next roll.
- Bag Soffio draws from bag first; if reshuffle necessary, recently discarded dice can return, stated to player. Permanent destruction min 2 except Vetro break; loan IDs derived from deterministic counter, distinct from all IDs. Shop items sold marked retired; Piume unique across run including retired.
- R17 threat front capped at 62: any positional landing <= front loses before scoring; start check before movement; 63 only valid if gate candidate meets threshold. Terminal loss does not offer choices. R17 applies at start of roll, not before PREP, allowing planning.
- Score integer BigInt (JSON decimal string); rational factors reduced with gcd; no floating point for scoring, threshold, interest, price, probabilities in simulation comparisons. UI uses formatting only. Cap recursion and number of event entries; no hidden multiplier cap in classical. Endless computational ceiling of 1000 Giri for initial web build, explicitly displayed, subject to stress test.

## 2. Stack and repository layout
Choose TypeScript ES modules, Vite, React for UI, Vitest for tests, Playwright for e2e; native port evaluated later. Pin dependency versions and Node LTS compatible version when scaffolding, commit package lock. No server needed for local play. No fake online daily leaderboards. GitHub Pages deployment via Actions only after successful CI; base path /Gioco-dell-oca/. Use relative asset imports; service worker after static deployment verified.
```
docs/          GDD, contracts, implementation plan, balance reports
src/engine/    pure domain types, rational, rng, board, bag, score, resolver, reducer, shop, preview, replay
src/content/   typed catalog data, rules/pawns/challenges, versioned ids
src/persist/   validated save envelope, migration, profile storage
src/ui/        scene, board renderer, hud, tray, shop, overlays, tutorial
src/audio/     playback only; no gameplay mutation
public/art/    optimized original asset files
tests/         unit, golden, property, integration, mobile e2e
scripts/       seeded balance runner, catalog validator
.github/workflows/  CI and Pages publish
```
Engine is framework-free, no DOM, no Date.now, Math.random, localStorage or animation clocks. UI sends commands only. Reducer pure, immutable input, explicit error, returns next state + ordered events. Serializable continuation frames, not closures. Use discriminated unions for tile, face, command, choice, effect and event; exhaustive switch checks, no silent fallback to generic no-op for unimplemented effects.

## 3. Contracts
RunState fields: schemaVersion, rulesetVersion, seed, mode, phase, roundIndex, roundTarget, roundScore, completedRoundScores, turnsRemaining, rollIndex, position, previousMovement, previousFinalLand, pendingContract, pendingChoice, movementFrame, roundCounters, runCounters, coins, diceById, bagIds, trayIds, discardIds, destroyedIds, loanIds, feathers[], sealsByTile, talismans[], shop, pawnId, ascension, activeRule, nextRule, disabledFeather, selectedIds, rollResults, pendingModifiers, rngStreams, nextId, eventSeq.
Commands: START_RUN, SELECT_DICE, REORDER_FEATHERS, USE_TALISMAN, BLOW, ROLL, RESOLVE_JOLLY, ADJUST_ROLL, CONFIRM_ROLL, CHOOSE, BUY, SELL_FEATHER, PLACE_SEAL, FORGE, REROLL_SHOP, LEAVE_SHOP, CONTINUE_ENDLESS, FINISH_RUN. All validate phase/IDs/cost/selection; stale choice ID rejected. START_RUN supplied seed externally or browser crypto; seed not changed midrun.
Events: ROUND_STARTED, DRAW, BLOW, ROLL_RESULT, CONTRACT_RESULT, SEGMENT, PASS, LAND, TRIGGER, CHOICE_REQUIRED, BOUNCE, TELEPORT, CAP_REACHED, SCORE_BREAKDOWN, COINS_DELTA, TURNS_DELTA, DIE_FORGED, DIE_BROKEN, FEATHER_UPDATED, ROUND_WON, SHOP_OPENED, RUN_WON, RUN_LOST.
Event seq monotonically increases; animation only reads committed event stream. A choice pauses with movement frame {signedDelta, remaining, position, incomingDistance, secondaryCount, distance, visitedEvents, earnedModifiers, pendingCommitEffects}. Resume cannot repeat processed LAND or rewards.
PRNG: deterministic 32-bit unsigned generator e.g. xoshiro128** seeded via stable hash expansion (specify golden vectors in code); independent labeled streams setup/bag/roll/shop/effects, cosmetic separate UI-only. Rejection sampling for unbiased bounded ints; Fisher-Yates. PRNG state serialized as fixed-width unsigned words. Same seed + same ruleset + same commands => identical state/events.
Storage: envelope {schemaVersion,rulesetVersion,state,commandIndex,checksum}; canonical JSON sorted object keys, stable arrays; save after each accepted command before visual animation; use two slots plus active pointer, validate latest and recover last valid; if storage unavailable show warning, never claim saved. Replay from initial setup + canonical commands and compare hashes at checkpoints. No client-only anti-cheat claims.

## 4. Delivery slices (all gates required)
S0 scaffolding: package, lock, strict TS, lint/typecheck/test/build workflow; root README with play/development status. No placeholder deploy claims.
S1 domain foundation: board 63, signs, six dice bag, rational arithmetic, seeded RNG, invariant validators. Golden test coordinates and bag; property deterministic replay and RNG ranges.
S2 greybox resolver: roll selection, movement/zero/retro, all seven special tile types + gate + cap, score Mira/Doppio, contracts/choices, round rewards. Basic CLI/test harness. No shop content until state machine is correct.
S3 progression/shop vertical slice: 4 Giri minimum, full state transitions, shop/forge, base subset 15 Piume/5 Sigilli/6 Talismani, 1 pawn and at least 3 boss rules. Explicit feature flags and labels for incomplete content. Full 8-Giro support before declaring classic mode done.
S4 balance harness: 10000 seeds per policy, legal deterministic baseline, speed, precision, score, mixed; record completion by Giro, causes failure, scores p10/p50/p90, turns, coins, selected dice, boss and build. No future RNG in agent. Compare common seeds, report confidence intervals; human tests needed. Tune baseline only through versioned data.
S5 mobile vertical slice: one-screen gameplay, HUD, board zoom, tray, score breakdown, choices, shop, local resume, keyboard/accessibility, reduced motion. Art direction applied using original raster illustrations; procedural layout not substitute for artwork. E2E on portrait 360×640, 390×844, 430×932 and tablet; no page overflow during game; test safe areas. Ship preview only after CI passes.
S6 content production: implement all 80 Piume, 12 Sigilli, 15 Talismani, 20 Rules, 6 pawns, 10 ascensions, 15 challenges. Catalog validator ensures every ID has handler + test and non-placeholder description. Test interaction matrix using pairwise coverage plus known 3-way combos; do not treat pairwise as exhaustive.
S7 meta/onboarding/compendium, local daily and endless; verified daily backend only as optional separate scope. Art/audio final assets, performance, localization, manual device tests. Release gates: no P0 open, no reproducible progression loss, all supported modes tested; no claim AAA review score.

## 5. Golden vectors to implement
All vectors isolate stated mechanics, neutral rule/no feathers unless specified; reset counters, legal state, forced roll in test harness only.
ID | Setup | Expected
---|---|---
G01 | pos 0, two dice 3+6, threshold 350, score 0, entry chosen | 6 Oche 9/18/27/36/45/54; D=63,V=41,P=167,F=729/64; floor=1902; enter 63, precision +5 payout
G02 | pos 0, one die 3, threshold large | LAND 3, P=17 (V=11 +6), F=3, score=51
G03 | pos 60, one die 3, threshold 100000 | exact closed, bounce -3, LAND 60, D=6,V=40,P=52,F=5, score=260
G04 | pos 62, one die 2, threshold 100000 | bounce 63→62, D=2,V=41,P=45,F=5, score=225
G05 | pos 60, score already >= threshold, last roll 3 | forced enter, no overkill, win before lanci=0 loss
G06 | pos 0, two dice 3+2x | movement 6; choose free Ponte, teleport 12, D=6,V=16,P=58 incl +30, F=1, score=58
G07 | pos 5, one Zero face | LAND 5, no secondary, D=0,V=12,F=(1+2+4)*1.5=10.5, score=126
G08 | pos 2, one -4 | reflect 0→2, D=4,V=11,F=3, score=57; no bounce tag
G09 | pos 40, one die 2 | Labirinto 42→39; D=5,V=29,P=39,F=7, score=273; pass 41 does not trigger Oca
G10 | pos 57, one die 1, 0 remaining after roll | Scheletro reset 1, +6 turns, score computed with F buff from before turn, next turn ×2
G11 | base F3, slot add5 then ×2 | F16; reversed F11
G12 | two identical numeric results Vetro + Gemello, force break first | broken never returned to tray; other discard; no ID duplicated
G13 | last roll pending Pozzo success | +1 turn before loss check, survives unless boss terminal
G14 | exact gate candidate insufficient but bounce score passes target | remains outside, no retroactive win
G15 | save at choice then reload and choose | same state/events as uninterrupted, no duplicate RNG/coins
G16 | invalid purchase or stale command | state unchanged including RNG, eventSeq, currency
G17 | 9×7 board | 63 unique coordinates, exactly 13 base Oche, 6 other historical special tiles + Giardino, 43 standards (count corrected by validator if mismatch)
G18 | P1+P10+R18 Giro8 | ceil(150000*1.15*1.20*1.25)=258750
G19 | score exactly 1.5S, balance 24, 4 lanci, exact arrival | payout base+4+4+5+1, no double precision
G20 | two identical seed and commands, different animation speeds | identical serialized gameplay and events
G17 correction: historic special tiles excluding Oche = 6 (Ponte, Locanda, Pozzo, Labirinto, Prigione, Scheletro); 63-13-6-1=43 standard. Golden expectations must be independently reviewed before marking tests passing. G01 floor: 167*729/64=1902.234375. G06 V(12)=16. G03 V(60)=40. G04 V(62)=41. G09 V(39)=29.
Property invariants: position 0..62 except transient gate or terminal 63; coins>=0; 0<=lanci<=24; no duplicate dice IDs across zones; no destroyed ID alive; slot limits, unique Piume; cap secondary movement; all score values finite nonnegative integers; deterministic replay; every choice resolvable; no undefined effect handlers. Generate 10000 legal turns with deterministic seeds; include extreme values and zero dice.

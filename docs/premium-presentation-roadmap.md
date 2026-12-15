# Spirale 63 — Premium presentation roadmap
Version baseline: Alpha 0.49.6. Maintain a real 3D book, no visible legacy renderer, no save or balance regressions. HD/Ultra unchanged; light only deliberate recovery. Objective is premium presentation, not an asserted AAA rating.
 
| Step | Scope | Acceptance criteria |
|---|---|---|
| 01 HUD | Objective/status, selection, contextual commands | Clear goal deficit/reached state, turn urgency, one screen; no board overlap; actual score animation parity. |
| 02 Design system | Type hierarchy, embossed materials, button states, asset-backed symbols | Shared tokens and repeatable component treatment; consistent contrast and interactions across menus. |
| 03 Eight worlds | Distinct authored palette, landmarks, environmental storytelling | Eight recognizable chapter identities; review screenshot for each and preserve budget. |
| 04 3D surfaces | Folio, terrain, miniature detail, labels | Sharp on HD/Ultra; legible route and numbers; no reduced assets to fake speed. |
| 05 Camera | Framing, route anticipation, motion continuity | No occlusion, arbitrary rotation, disorienting jumps; reduced motion parity. |
| 06 Dice/game feel | Grip, gesture, physics, impact and result | Gesture maps to roll presentation without changing committed RNG, faces match results. |
| 07 Encounters | Distinct anticipation, miniature response, FX, captions | Event-specific chronology and skippable recovery; no extra per-object loops. |
| 08 Market/forge | Relic display, comparison, transaction feedback | All actions visible, compare real cost and synergy, atomic transactions. |
| 09 Home/pawns | Premium introduction, portraits, difficulty | Clear resume/new/start, unlocked states and true level parameters. |
| 10 Bosses/endings | Entrances, identity and reward ceremony | Accurate boss cues, unambiguous ending and rewards, no duplicate credit. |
| 11 Sound | Music, ambience, synchronized impact | User consent, independent volumes, no audio before gesture. |
| 12 Polish | Cross-device regression, accessibility, profiling | Engine/build/Pages, 320x568/390x844/844x390 layout, 360x640/390x844 browser, high-DPR startup, eight-world audit; real-device visual review. |

## 01A — Objective dashboard (0.49.7)
Replace duplicate Giro heading with Obiettivo, align score and required target, place deficit or reached text beside existing meter, distinct urgency on final three rolls. Use BigInt exact arithmetic. Reaching threshold does not mean winning. Update meter, label and state with committed reward count-up. No new GPU work, no extra overlay, no game/save changes. Unit tests and layout checks on initial and reached/last-roll states. Next substep 01B: command hierarchy and compact tactical tray after validating 01A. 
Baseline 0.49.6 engine, Pages, HD/Ultra startup and eight-world audit passed; mobile/layout pending at inspection. 0.49.7 validation pending. Real-device experience still needs manual confirmation.

## 01B — Tactical command hierarchy (0.49.8)
Differentiate empty, incomplete, ready and locked command states using the existing tray and selection meter; distinguish primary roll from secondary reroll; show actionable partial selection text and retain the engine's exact blocking reason. Keep focus visible, all face values, action IDs, existing layout footprint and HD/Ultra unchanged. Browser audit covers empty and ready command states. CI and real-device visual review pending.

## 02A — Illuminated Codex design system (0.49.9)
Centralize brass, forest leather, paper, ink, radius and focus tokens. Apply explicit command roles to home, pawn, gameplay, market and endings; unify informational folio surfaces. Reuse existing raster material assets and preserve semantic controls, dimensions, disabled states and renderer settings. Audit markers on home, play and route folio. No new asset or GPU cost asserted; actual visual review and CI pending. Next: 02B typographic hierarchy and icon consistency, then authored world identities.
CI observation: 0.49.7 layout 320x568 and 844x390 passed; 390x844 blocked at Chromium dependency installation (Microsoft apt repository HTTP 403). 0.49.8 engine and Pages passed; remaining mobile checks pending at inspection.

## 02B — Typographic hierarchy and semantic engraving (0.50.0)
Display serif for world/page titles, functional sans for action labels, tabular lining numerals for score and currency. Preserve adaptive font sizes. Seven original functional engravings distinguish journey, challenge, daily calendar, refresh, Endless, guide and compass from camera/explore and generic utility icons. Keep all existing illustrated raster artwork, board renderer, actions and save format. Add icon integrity tests and home/compass browser assertions. CI pending. Next: 03A audit of existing eight chapter scenes and authored environmental identity, avoiding reduction of HD/Ultra art.

## Hotfix 0.50.1 — Restore physical codex awakening
User-reported opening skipped and cover upside down. Replace the 950 ms renderer deadline with a separate bounded startup wait and playback watchdog, remove silent CSS substitution, rotate the cover locally to correct both projected axes, and advance opening time by bounded frame deltas rather than skipping after a slow frame. Browser smoke now requires real Three.js opening and chapter turning, checks projected cover orientation and natural completion. HD/Ultra, saved state and chapter contents unchanged. CI and device visual review pending.

## Hotfix 0.50.2 — Fidelity preservation
User reported low 3D fidelity after opening recovery. Removed automatic sticky light downgrade on renderer failure, preserve HD/Ultra on rebuild and ordinary Retry, request high-performance GPU for HD/Ultra, migrate old forced-light URLs, and retain light only as an explicit choice. Keep 1.7x HD and 2.25x Ultra DPR budgets, shadows, anisotropy and optional reflections unchanged. Tests assert HD after recovery and legacy URL migration. Actual user device/profile not directly inspected; CI pending.

## Performance P01 — persistent tactical scene (0.50.3)
Avoid rebuilding all 63 cells, terrain, vegetation, atmosphere and materials for a prep HUD update. Retain the exact live WebGL canvas and scene revision; permit only the tactical possible class to change, and update persistent rings, pooled aura planes and affected numeric plaque textures in place. Changes to geometry, pawn position, hazards, seals, art and chapters still follow the conservative full-build path. Shared ring/aura geometry; unchanged HD/Ultra profile. Browser audit checks select/deselect, route panels, canvas identity, scene revision, light counts and quality. Fixed stale compass icon smoke assertion (0.50.1 logs). Actual device FPS not measured; CI pending. Next: persistent movement-state updates and measured draw/CPU/GPU budgets.

## Performance P02 — retained arrival state (0.50.4)
Retain world across ordinary same-chapter movement, including reduced-motion/skip paths, by comparing a normalized static SVG signature. Update pawn transform, arrival aura, active/possible rings, number plaques, gate rest pose and only the visited-path tube. Preserve camera handoff for a completed animation. Changes to hazards, seal content, world geometry, pawn artwork or chapter still rebuild conservatively. Add a deterministic single-step browser regression with real canvas and scene revision identity. HD/Ultra unchanged. CI and device FPS pending.

## Performance P03 — bounded texture ownership (0.50.5)
Retain normal/highlight plaque variants lazily (at most 126 per scene), reuse finish maps (at most four), omit the discarded procedural terrain color plate, and bound decoded artwork cache by 24 entries / approximately 24 MiB of completed decoded RGBA data. In-flight images may temporarily exceed the cache budget; eviction never disposes a live scene texture. Dispose all cached scene-owned variants exactly once on scene teardown, including inactive variants. Publish pool counters and test that repeated selection/deselection reuses warmed textures without growing the pool or changing scene revision. No change to source image resolution, material colors, GPU fidelity profile or geometry. CI pending. Next P04: batch repeated static meshes, measure draw calls and preserve raycast/animation behavior.

## Performance P04A — instanced cell foundations (0.50.6)
Batch repeated opaque tile bases, upper discs and brass accents by exact geometry and material. Keep original mesh transforms as invisible raycast proxies, share geometry rather than duplicating it, and synchronize instance transforms during the existing staggered 3D popup opening. No reduction of segments, shadow casting, texture resolution or landmark details. Transparent illustration discs, labels and articulated landmarks remain independent to preserve ordering and animation. Report source, batch and eliminated individual submission counts in all eight world audits; assert >=110 eliminated individual mesh submissions (structural, not measured FPS or exact per-frame call count). CI pending. Next: measure actual draw-call improvement and extend only to compatible static landmark parts if justified.

## Performance P05 — caster-driven shadow invalidation (0.50.7)
Keep the existing PCF map resolution, light rig, contact shading and shadow caster geometry. Avoid periodic full shadow passes during stationary ordinary journey holds; use accumulated world-space displacement, opacity changes, animation activity and mandatory settled endpoint updates. Correct stale closed-cover shadows during the moving hinge; retain bounded refresh frequency and force the reveal boundary. Add pure scheduling tests and expose real requested shadow passes/reused frames in the renderer audit; verify camera-only changes do not invalidate the map in reduced-motion world tests. No FPS or battery claims until device measurement. CI pending. Next P06: asset preload and startup scheduling.

## Performance P06 — predictive startup warm-up (0.50.8)
After the home screen or merchant has been visible for 900 ms, request the same lazy Three module and sequentially decode only the likely next chapter folio, four standard tile images and pawn portrait (max six). Share the bounded decoded-image cache; cancel future requests when the player leaves or changes the screen. No duplicate WebGL context or speculative shader/scene creation. Failure remains non-blocking; explicit recovery unchanged. Startup audit tests warmed art and a real high-definition first frame, zero canvas before resume, and retains isolated cold-start failure injection via preload=off. Quality profiles and assets unchanged. CI pending. Next P07: animation frame pacing and camera responsiveness.

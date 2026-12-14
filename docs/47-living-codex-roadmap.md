# The Living Codex — cycle IV
Baseline: Alpha 0.43.4 (engine/web and deployment green; full mobile suite still open). Goal: improve whole-game identity, not merely add effects. AAA is an aspiration, not a certification.
## Plan and gates
| Phase | Deliverable | Acceptance gate |
|---|---|---|
| 1 Masterpiece Miniatures | Individual sculpted figures, accessories and material finish; 0.43.5 first pass | Six distinct models; articulation retained; bounded geometry; no missing map |
| 2 Cinematic Lighting | Chapter-specific key/fill/rim, silhouette readability | Compare all eight chapters; no additional shadow maps unless benchmarked |
| 3 Living Worlds | Unique scenic landmarks, local ambient life | Distinct chapter visuals; tile numbers and path unobstructed; no unbounded effects |
| 4 Spectacular Encounters | Context-specific reactions and legible actual outcomes | All special cues; preserve reading windows and skip; no extra engine resolution |
| 5 Souls of the Wanderers | Character-specific narrative, shop and chapter dialogue | Original writing; concise, skippable; no fabricated state or forced repetition |
| 6 Strategic Depth | Existing rule/feather/die audit and seeded simulations | Establish baseline before balance edits; document strategy and difficulty distributions |
| 7 Legacy of the Codex | Progression audit, unlock clarity and replay incentives | Compatible saves; meaningful goals; no pay-to-win; preserve modes |
| 8 Sound & Music Mastering | Distinct environmental layers and musical transitions | Independent volume/mute; audio opt-in; no background audio; mobile budget |
| 9 Release Quality | Visual audit, full mobile checks, performance and stability | Verify actual builds and device experience; report open regressions, no inflated score |
## Non-negotiables
Atomic versioned changes, preserve existing game and saves, no unrelated renderer changes, no claims of device verification without evidence. Baseline mobile recovery assertion was previously failing (watchdog rather than normal completion); 0.43.4 recovery adjustment needs full validation. Do not treat engine/deploy success as browser success. Prioritize a verified missing-map or gameplay blocker over new effects.
## Phase 1 progress
0.43.5 introduces authored local miniature detail specifications, merged into existing static/arm materials. Geometry budget <=20 primitives and <=3000 estimated added triangles per character. No new animation loop. Next step after review: inspect silhouettes/lighting of all six at gameplay scale and refine, then proceed to phase 2. 

0.43.6 adds six hand-authored material palettes with differentiated cloth, leather, metal and glaze roughness. The lantern and alchemist vial use subtle emissive materials instead of additional lights. Unit coverage and browser marker extended. No geometry, light count, engine, save or camera change. Actual small-screen visual comparison remains open.

## Interlude — Camera Director (before lighting)
0.43.7: HUD-safe orthographic projection under zoom, bounded ground lookahead, dead zone, portal-specific cut/widening, eased mode transitions and cached HUD measurement during journeys. Atlante remains fixed; Viandante and Cinema retain the chosen orbit. References: Armello free/follow view, Mario Party strategic overview, Dorfromantik orbit/zoom, Cinemachine dead zone and damping. No engine/time/save/geometry changes. Verify mobile footage and all encounter types before declaring the camera finished.

0.43.8 Camera Director II: preserve the selected mode during manual orbit, fit projected book corners as yaw/pitch change, constrain atlas zoom to full-book framing, use closer portrait-friendly pawn shots and raised look-at heights, normalize drag sensitivity by screen size, and use actual ground anchors when the HUD or viewport resizes. Unit and browser checks extended; actual visual review open.

0.43.9 Camera Director III: fourteen authored cue shots with bounded zoom, pitch and height, an attack/release envelope within the existing encounter hold, attenuated in Viandante or at high manual zoom. No auto yaw/roll; Atlante and reduced motion stay neutral. Ground interpolation corrects the zero-cell sprite offset. Tests cover shot bounds, cue differences and envelopes; browser checks integration marker. Actual encounter footage remains to validate.

0.44.0 Camera Director IV: stable wider board composition during grip/roll/result with no concurrent camera animation during dice physics; reuse scene and restore normal view on cancel; release the contextual offset exponentially into the journey. Atlante and reduced motion stay neutral. Unit tests cover continuity and browser tests check grip/cancel/result state and retained scene. Actual mobile playback remains open.

0.44.1 Camera Director V: integrate the selected-view return into the last 20% of book opening and last 32% of page turning using the existing animation frame, and one-shot camera snapshot for completed arrivals returning to prep. Snapshot is guarded by round/mirror/mode/position and never saved; skip/recovery stay immediate. Resize callbacks no longer interrupt an active book sequence. Added pure unit coverage and browser integration marker. Full mobile and visual validation pending.

0.44.2 Camera Director VI code audit: repair exact endpoint regression (0.44.1 CI 147 pass / 1 fail; deployment blocked); interpolate effective orthographic bounds to preserve HUD alignment during transitions; orient flat plaques using parallel view direction and fade peripheral labels with zoom while keeping actual journey cell and targets visible; avoid redundant buffer resize and clear stale handoffs on detach. Unit and browser assertions added. Previous mobile suites still running at audit; full browser/device acceptance not established. Do not mark visual quality certified.

## Phase 2 — Cinematic Lighting
0.44.3: authored four-source rig for eight chapters, separating sky and bounced ground tint, key and fill colours and directional rim. Water shading shares the same light palette. Retains existing four lights, one 1024 shadow map, no added render pass or scene geometry. Unit coverage for energy and opposing rim directions, browser integration marker. Full mobile and side-by-side chapter visual comparison remain open; no device quality certification.

0.44.4 Cinematic Lighting II: fixed per-chapter light-space shadow bounds fit a conservative complete book volume; opening temporarily expands vertical coverage, then restores play bounds. Existing 1024 map and key only. Folio contact shading uses a tight anchored lobe and weak directional penumbra, including start, with no added scene mesh or pass. Slightly reduced bias, no idle cancellation of requested shadow updates. Added mathematical bounds tests and browser markers. Actual shadow acne, clipping and device quality remain to be inspected.

0.44.5 Cinematic Lighting III: correct signed-zero regression that blocked 0.44.4 deployment (153 pass, one fail), retain exact geometric assertion. Six authored silhouette finishes and restrained chapter-ground pigment separation for hero cloaks and landmark palette; Becchino's hood uses the existing cloak material so the face and dark trim remain distinct. No outlines, emissive addition, new lights, geometry or render passes. Unit tests cover all 48 hero/chapter pairings, browser markers integration. Actual device and visual comparisons remain open.

0.44.6 Cinematic Lighting IV: eight authored restoration finishes applied to existing PBR materials, restrained metal roughness and microrelief, matte paper and leather, laid fibres baked into the same folio texture, chapter-specific water depth, Fresnel and glint strength with shoreline attenuation. No extra textures, mesh, light, shadow map, pass or game changes. Unit coverage and browser integration markers; visual comparison and full mobile validation open.

0.44.7 Cinematic Lighting V: authored light accents for every journey cue (13 special events plus neutral step), using the existing shadowless fill and rim only. Bounded intensity/tint changes, smooth envelope based on actual arrival hold and remaining time, damped transitions, reduced-motion and atlas neutral, exact reset on journey finish/cancel. Key/shadow/exposure untouched. No new timer, render pass, geometry or gameplay change. Tests cover each cue, bounds, envelope, disabled cases; browser marker only, visual acceptance pending.

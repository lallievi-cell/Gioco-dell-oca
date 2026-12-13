# SPIRALE 63

Dice-builder / board-builder roguelike. **Alpha 0.11**: first browser prototype, not final artwork or balance.

## Play
The deployment workflow is configured for GitHub Pages (Settings → Pages → Source: GitHub Actions). Intended URL: https://lallievi-cell.github.io/Gioco-dell-oca/ — live only after a successful deploy.

## Local
Node 22.16+:
```sh
npm test
npm run build
python3 -m http.server 8080 --directory dist
```
Open http://localhost:8080. No external runtime dependencies.

## Alpha scope
Eight Giri, six pawns, 80 feathers, twelve seals, 15 talismans, shop, forging, local saves, choice replay. Board graphics and UI are provisional. Full catalog, boss balance, original illustrations, audio, mobile browser verification and balance remain pending. The initial renderer uses native DOM and SVG without dependencies to minimize build and deployment friction; a framework migration is optional, not implemented.

[Design](docs/01-game-design-master-v2.md) · [Catalog](docs/02-content-catalog.md) · [Implementation plan](docs/04-implementation-plan.md)

Balance 0.10: new runs use gradual targets; existing saves without balanceVersion retain legacy targets through all future rounds. Daily seed ruleset 0.10. Experimental, pending large validation.

Art pass 01: illustrated vector cover, engraved board glyphs, material dice and browser smoke workflow. Final raster art and animation remain pending.

Art pass: optional illustrated cover at `assets/cover.webp`. Build discovers the raster cover and enables painted home automatically. The original SVG remains a fallback.

Board raster atlas: place 12 named 256×256 WebP assets in `assets/tiles/`; build detects them individually. Board geometry, numbers and state overlays remain independent of art.

Illustrated dice (assets/dice/*.webp), roll reveal and event-driven pawn travel. Visual effects never use engine RNG or alter saved state.

First feather art batch F001–F010; manifest supports all 80. Shop categories and detail/reorder panel.

Illustrated seals: `assets/seals/S01.webp` through `S12.webp`, 256×256. Visual installer map and accessible select; new browser tests cover purchase and board rendering.

Talisman artwork: `assets/talismans/T01.webp`–`T15.webp` (320×320). Illustrated inventory, timing labels, usage feedback and smoke tests. T04 art pending.

Encounter theatre: 20 readable rule descriptions, automatic boss introduction on entering a new boss round, manual rule review, and optional illustrated artwork at `assets/rules/R01.webp`–`R20.webp` (768×576).
Narrative codex: 31 original passages, classic-run chapter progression, character motivations and returns, event memories, loss and victory revelations. Separate local story storage, no gameplay advantages.

Interactive six-lesson tutorial, available from home and help. Independent in-memory practice state, predetermined demonstration dice, real engine actions, completion flag only.

Score feedback, exact BigInt count-up, actual factor trace and optional last-turn breakdown. No gameplay or balance changes.

Original procedural Web Audio score (four eight-bar themes), 16 event sound cues, independent music/effects volume and opt-in playback. No external audio assets.

Compact gameplay inventory, interactive tile inspection, initial-movement probability distribution and refined dice selection.

Market redesign: illustrated stock, fixed equipment rack, next-rule inspection, and four operation-specific forge views with live die preview.

Atlas board renderer: connected engraved spiral, visual hierarchy, raster medallions, explicit start, player token above all cells and shared animation anchors. No gameplay changes.

GPU renderer using bundled PixiJS 8.15 and GSAP 3.13; install npm dependencies before building. SVG fallback: ?renderer=svg. Spine integration excluded pending license and rigged assets.

Painted terrain texture manifest, bounded ambient particles and pulsing GPU garden illumination; optional landscapes R01–R08.

Isometric landmark sprite layer with eight transparent raster assets, shadows, state rings, and fallback to original illustrations.

Organic elliptical spiral with arc-length sampled waypoints, smooth shared route geometry and compact numbering. Game engine board unchanged.

Stone causeway with paver joints and depth, y-sorted miniatures, matching optional follow camera for GPU and SVG.

Player-facing copy: 159 authored catalog entries. Growing relics display their current accumulated benefit.

Contextual dice/material guide, contract rewards, action availability and forge material explanations.

Actual effect audit: per-feather base points, multiplier operations, generated coins and growth; direct seal bonuses and settlement effects. Historical saves remain compatible.

Three.js/Cannon physical dice tray; immutable engraved face textures, exact index alignment by cube symmetry, skip and reduced-motion support. Engine RNG unchanged.

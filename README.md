# SPIRALE 63
Dice-builder / board-builder roguelike based on the Game of the Goose.

**Status: S1 domain foundation, not a playable release.** The current repository contains the design, deterministic board, random streams, bag, exact score arithmetic and test vectors. Movement, contracts, shop, UI, assets and deployment are not implemented yet.

## Run tests
Node.js 22.16+ (native TypeScript stripping).
```sh
npm test
```
No dependencies in this first slice. React/Vite, typecheck and lockfile will be added when scaffolding the renderer; no deployment until CI and gameplay gates pass.

## Design
- [Master](docs/01-game-design-master-v2.md)
- [Content](docs/02-content-catalog.md)
- [Progression](docs/03-progression-and-challenges.md)
- [Implementation plan](docs/04-implementation-plan.md)

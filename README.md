# Huỳnh Ký Mỳ Gia

Mobile-first noodle shop game. Install Node 22.16+ and run `npm ci`, then `npm run dev`.
Verify with `npm run lint`, `npm run typecheck`, `npm test` and `npm run build`.

## Architecture
React owns the Vietnamese interface and mounts a single Phaser canvas. Keep day state and business rules in src/core, independent of rendering. Dispose the game on unmount.

## Roadmap
Foundation → Chinatown kitchen art → cooking → customers → daily accounts → delivery and reviews → inventory → upgrades → polish → release.

## Workflow
Open an issue first. Use a separate branch and English commit and PR titles like `refs #2: Implement day state`. Include tests and link the issue. Lead reviews and merges after checks pass.

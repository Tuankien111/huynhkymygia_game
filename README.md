# Huỳnh Ký Mỳ Gia

Mobile-first noodle shop game. Install Node 22.16+ and run `npm ci`, then `npm run dev`.
Verify with `npm run lint`, `npm run typecheck`, `npm test` and `npm run build`.

## Browser verification
Install the test browsers once with `npx playwright install chromium webkit`.
Run `npm run test:browser` to build and check the game in both engines.
To check one engine, build and run `node tests/game-shell.mjs webkit` (or `chromium`). Running both at once can time out on a machine that is low on memory.
The check rotates a mobile viewport without reloading, then checks desktop and small screens.
For visual review, confirm the title, day, sign and counter are visible together.
Steam and sparkles should move unless reduced motion is enabled before loading the page.

## Architecture
React owns the Vietnamese interface and mounts a single Phaser canvas. Keep day state and business rules in src/core, independent of rendering. Dispose the game on unmount.

## Art
The stall backdrop is `src/game/noodle-stall.webp`, an original AI-generated illustration. `src/game/shopArt.ts` draws the pot, bowl and trays over it. The scene repaints these into one opaque texture when the order changes, so each frame copies a single layer. Guests and dishes in the interface are SVG components in `src/ui`. Nunito ships with the build, so the game needs no font CDN.

## Roadmap
Foundation → Chinatown kitchen art → cooking → customers → daily accounts → delivery and reviews → inventory → upgrades → polish → release.

## Phase 5 playtest
Serve Cô Mai at the counter. For Chú Tư's delivery, cook mì xá xíu, choose **Đóng gói**, pack the noodles and broth separately, then select **Giao cho tài xế**. The original 50-second timer includes packing. Serve Anh Minh and open **Xem kết quả → Đánh giá**. A perfect bowl earns five stars, a regular bowl earns four and an expired order earns one. Delivery uses the same prices and costs as counter service. **Sang ngày mới** saves the next opening day and cash locally in the current browser.

## Customer feedback
Each order draws one line from `src/core/reviewComments.ts` for its guest and outcome, excluding the guest's five most recent lines. Select **Trả lời** after an order or under **Đánh giá** to post a reply as the shop owner. **Sổ đánh giá** in the opening menu shows the latest 90 reviews and lets the player edit or remove replies. The browser saves this history separately from the day checkpoint. Reloading an unfinished day retains the reviews, even if the player serves the same guest again.

## GitHub Pages playtest
GitHub Pages serves the generated `/docs` folder on `temp-release`. Integrate the desired feature branches there and run `npm run build -- --base ./ --outDir docs` on that branch. Keep `docs/.nojekyll` in the release commit and publish the complete generated folder together. The relative asset paths allow the game to run under the repository subpath. To test a published build, set `GAME_TEST_URL` to the full Pages URL and run `node tests/game-shell.mjs`.

## Workflow
Open an issue first. Use a separate branch and English commit and PR titles like `refs #2: Implement day state`. Include tests and link the issue. Lead reviews and merges after checks pass.

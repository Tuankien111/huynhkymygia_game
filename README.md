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
The stall backdrop is `src/game/noodle-stall.webp`, an original AI-generated illustration. `src/game/shopArt.ts` draws the pot, bowl and trays over it, using the ingredients in `src/game/foodArt.ts`. The interface turns the same drawings into ticket, shelf and bowl pictures. The scene repaints these into one opaque texture when the order changes, so each frame copies a single layer. Guests are SVG components in `src/ui`. Nunito ships with the build, so the game needs no font CDN.

## Roadmap
Foundation → Chinatown kitchen art → cooking → customers → daily accounts → delivery and reviews → open kitchen → troublemakers and debts → inventory → upgrades → polish → release.

## Morning market
A new shop starts with 500,000₫ and takes all of it along on the first morning. From day two the owner types how much to take, up to what the shop owns. The rest stays at the shop, and unspent money comes back with the owner. Tap the money board to change the amount later in the morning.

Tap a stall to buy portions with the money taken along. A full-price purchase always succeeds. Offers of at least 75% and below full price have a 50% chance per attempt. Lower offers fail. Use **Giỏ hàng** to check recipes or return all purchases from this morning. **Về quán → Mở bán** starts the shift once there is at least one complete recipe. A starter basket of five portions each of mì, eggs and greens costs 60,000₫.

Purchases are saved immediately. Reloading during service returns to the morning after shopping. **Sang ngày mới** carries over the final balance, debts and remaining stock. When cash is below the cheapest full-price bowl and the pantry cannot produce a meal, the basket offers emergency funding after returning today's purchases.

## Kitchen playtest
The number of guests depends on complete recipes in stock. The eight guests can return on longer days. The ticket shows the dish in pictures: ticks mark what the bowl already has, and a crossed ingredient must stay out.
1. Tap a noodle tray, lift the noodles inside the starred zone and pour the broth.
2. Choose one of four shelves. The counter shows three trays at a time, so twelve toppings never crowd the screen.
3. Tap a tray to add a topping, or tap a filled slot to take it out. A bowl holds six toppings.
4. Select **Phục vụ**, or pack Chú Tư's delivery and hand it to the driver.

Any combination can be served. Extra toppings use stock, and a wrong bowl earns half price. Starting a bowl again discards the ingredients. If the order cannot be remade, the guest leaves. Shelf counters point at missing toppings during the first three days only. **Nấu tự do** in the opening menu cooks without affecting the shop's cash.

Recipes and shelves live in `src/core/menu.ts`, prices in `src/core/pricing.ts` and order rules in `src/core/orders.ts`. **Sang ngày mới** saves the next opening day and cash locally in the current browser.

### Troublemakers
Five guests usually make a scene. The patience clock stops while the owner picks an answer:

| Guest | Scene | Answers |
| --- | --- | --- |
| Đại ca Tèo | Forgets his wallet after eating | Write it in the debt book, or demand cash and risk getting nothing |
| Tiến mọt sách | Insists a correct bowl is wrong | Cook again, or argue and risk half the price |
| Dì Loan | Haggles | Discount, extra topping, or refuse |
| Bé Na | Changes her order once the noodles are ready | Cook the new dish with extra time, or coax her |
| Reviewer Khoa | Wants a free bowl for a post | Treat him and hope it goes viral, or charge him |

Tèo's debts carry over between days under **Sổ nợ** in the opening menu. The more he owes, the likelier he settles everything on his next visit, and the fourth debt always brings him to pay. The rules, odds and lines live in `src/core/troubles.ts`.

## Customer feedback
Guests leave without showing their verdict. Reviews stay sealed until the day closes, then open one at a time under **Xem kết quả → Đánh giá**. Stars are random: a good bowl improves the odds but never guarantees a kind review. A pleased troublemaker keeps the better of two rolls and an annoyed one keeps the worse. The odds live in `src/core/reviews.ts`.

Each review draws one line from `src/core/reviewComments.ts` or `src/core/troubleComments.ts` that suits its guest, stars and ingredients, avoiding that guest's recent lines. Select **Trả lời** to post a reply as the shop owner. **Sổ đánh giá** in the opening menu shows the latest 90 reviews and lets the player edit or remove replies. The browser saves reviews when the day closes, so reloading an unfinished day discards them.

## GitHub Pages playtest
GitHub Pages serves the generated `/docs` folder on `temp-release`. Integrate the desired feature branches there and run `npm run build -- --base ./ --outDir docs` on that branch. Keep `docs/.nojekyll` in the release commit and publish the complete generated folder together. The relative asset paths allow the game to run under the repository subpath. To test a published build, set `GAME_TEST_URL` to the full Pages URL and run `node tests/game-shell.mjs`.

## Workflow
Open an issue first. Use a separate branch and English commit and PR titles like `refs #2: Implement day state`. Include tests and link the issue. Lead reviews and merges after checks pass.

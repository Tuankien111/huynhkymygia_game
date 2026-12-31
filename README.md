# Huỳnh Ký Mỳ Gia

Noodle shop game for iPads and laptops. Phones work too. Install Node 22.16+ and run `npm ci`, then `npm run dev`.
Verify with `npm run lint`, `npm run typecheck`, `npm test` and `npm run build`.

## Browser verification
Install the test browsers once with `npx playwright install chromium webkit`.
Run `npm run test:browser` to build and check the game in both engines. iPads use WebKit.
To check one engine, build and run `node tests/game-shell.mjs webkit` (or `chromium`). Add a check's name, such as `day`, to run only that one. Set `EDGE=1` to use an installed Edge instead of Chromium. Running both at once can time out on a machine that is low on memory.
The checks cover laptop and iPad sizes in both orientations, and confirm that phones stay usable.
For visual review, confirm the title, day, guest, pot, bowl and counter are visible together.
Steam and sparkles should move unless reduced motion is enabled before loading the page.

## Architecture
React owns the Vietnamese interface and mounts a single Phaser canvas. Keep day state and business rules in src/core, independent of rendering. Dispose the game on unmount.

## Art
The stall backdrop is `src/game/noodle-stall.webp`, an original AI-generated illustration. `src/game/shopArt.ts` draws the steel pot and porcelain bowl over it, using the ingredients in `src/game/foodArt.ts`. The interface turns the same drawings into ticket, counter and bowl pictures. The counter itself is `src/ui/Counter.tsx`, laid out like the owner's sketch. The scene repaints these into one opaque texture when the order changes, so each frame copies a single layer. Guests are SVG components in `src/ui`. Nunito ships with the build, so the game needs no font CDN.

## Roadmap
Foundation → Chinatown kitchen art → cooking → customers → daily accounts → delivery and reviews → open kitchen → troublemakers and debts → inventory → upgrades → polish → release.

## Levels
One day is one level, and the number of guests is known before shopping: 10 on the first, 14 on the second, then slowly up to 40. The first ten days are calm. After that the clock starts when a guest arrives, patience shrinks, some guests are in a hurry, and a celebrity visits on day 11 and every third day after. The numbers live in `src/core/levels.ts`.

## Morning market
A new shop starts with 300,000₫, and all the shop's money comes along to the market. One portion of everything costs 76,000₫, so five of each bargained down to 75% come to 285,000₫. Enter a complete-lot bid at a stall. Bids below 75% fail. Lower eligible bids have a 50% chance, and full price always succeeds. The basket compares the bowls the pantry can make with the guests expected.

The menu in the basket shows missing ingredients in red and the price of each dish. Prices are fixed for three days. After that the owner may set them between half and double the listed price, but guests who pay more than the listed price may complain.

Purchases are saved immediately. Reloading during service returns to the morning after shopping. **Sang ngày mới** carries over the final balance, debts and remaining stock. When cash is below the cheapest full-price bowl and the pantry cannot produce a meal, the basket offers emergency funding after returning today's purchases.

**Nâng cấp & nhân viên** sells equipment that looks richer and raises listed prices. From day 50 it also offers three helpers who boil noodles, wash bowls and add food on their own. Hiring pays for the first month, and wages leave the till every thirty days. Anyone the shop cannot pay leaves. See `src/core/shop.ts`.

## Kitchen playtest
Guests order dishes the pantry can still make. Once it runs dry, the rest ask for something that is sold out. The ticket shows the dish in pictures: ticks mark what the bowl already has, and a crossed ingredient must stay out.
1. Tap a noodle tray, lift the noodles with the strainer and pour the broth with the ladle. Noodles come out whenever the cook wants. Outside the green zone they are raw or mushy, and the guest says so in the review.
2. Tap a tray to add a topping, or tap a filled slot to take it out. A bowl holds six toppings. Sauces are free and take no room.
3. Put xá xíu or thịt heo on the board and tap the knife. Each tap cuts one slice into the bowl, and a portion gives three. Extra slices are lost.
4. Select **Phục vụ**, or pack Chú Tư's delivery and hand it to the driver.
5. Tap the sink to wash the bowls guests have used. The shop owns four, and noodles need a clean one.

A wrong bowl is always lost. The owner chooses between letting the guest leave, which costs the sale and the stars, and cooking again, which keeps the guest happy. Discarding a bowl spills on the counter: wipe it with the towel before a guest complains. If the order cannot be remade, the guest leaves. The counter points at missing toppings during the first three days only. **Nấu tự do** in the opening menu cooks without affecting the shop's cash.

Recipes live in `src/core/menu.ts`, prices in `src/core/pricing.ts` and order rules in `src/core/orders.ts`. **Sang ngày mới** saves the next opening day and cash locally in the current browser.

### Troublemakers
Five guests usually make a scene, less often during the calm days. The patience clock stops while the owner picks an answer:

| Guest | Scene | Answers |
| --- | --- | --- |
| Đại ca Tèo | Forgets his wallet after eating | Write it in the debt book, or demand cash and risk getting nothing |
| Tiến mọt sách | Insists a correct bowl is wrong | Cook again, or argue and risk half the price |
| Dì Loan | Haggles | Discount, extra topping, or refuse |
| Bé Na | Changes her order once the noodles are ready | Cook the new dish with extra time, or coax her |
| Reviewer Khoa | Wants a free bowl for a post | Treat him and hope it goes viral, or charge him |

Tèo's debts carry over between days under **Sổ nợ** in the opening menu. The more he owes, the likelier he settles everything on his next visit, and the fourth debt always brings him to pay. The rules, odds and lines live in `src/core/troubles.ts`.

## Customer feedback
Guests leave without showing their verdict. When the day closes, every review is on show under **Đánh giá**. Stars are random: a good bowl improves the odds but never guarantees a kind review. A guest who walked out over a wrong bowl gives one or two, and one whose bowl was cooked again gives five. A pleased troublemaker keeps the better of two rolls and an annoyed one keeps the worse. The odds live in `src/core/reviews.ts`.

Each review draws one line from `src/core/reviewComments.ts` or `src/core/troubleComments.ts` that suits its guest, stars and ingredients, avoiding that guest's recent lines. Select **Trả lời** to answer as the shop owner, politely or not. The guest answers back in the same tone, up to four times. Their lines live in `src/core/comebacks.ts`. **Sổ đánh giá** in the opening menu shows the latest 90 reviews and lets the player edit or remove the last reply. The browser saves reviews when the day closes, so reloading an unfinished day discards them.

## GitHub Pages playtest
GitHub Pages serves the generated `/docs` folder on `temp-release`. Integrate the desired feature branches there and run `npm run build -- --base ./ --outDir docs` on that branch. Keep `docs/.nojekyll` in the release commit and publish the complete generated folder together. The relative asset paths allow the game to run under the repository subpath. To test a published build, set `GAME_TEST_URL` to the full Pages URL and run `node tests/game-shell.mjs`.

## Workflow
Open an issue first. Use a separate branch and English commit and PR titles like `refs #2: Implement day state`. Include tests and link the issue. Lead reviews and merges after checks pass.

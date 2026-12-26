# Adding products to the crystal shop

Products go in through the back office: **Products → Import**. Choose `products.json`, select all the photos, and press
**Create drafts**. Customers see nothing until each draft is published. Products already in the shop are left as they are,
so the same file can be imported again after a problem.

## Where the prices come from

`private/catalogue/` is ignored by git and never published, because it holds what we pay the dealer.

| File | What it is |
|---|---|
| `supplier.json` | Everything that has a price: cost, sizes, description, questions for the dealer |
| `enquiry.json` | Pieces without a price. Their pages say "Price on WhatsApp" and open a chat with the question written |
| `rivals.json` | Selling prices on the rival shops, with the date they were checked |
| `photos/` | Product photos, named after the product |
| `price-review.csv` | Made by the tool: cost, selling price and what is left, to check by eye |
| `products.json` | Made by the tool: the file to import. Contains no costs |

`pnpm --filter api price-list` rebuilds the last two. The shapes are in `apps/api/src/sourcing/types.ts` and the rules in
`pricing.ts`:

- Gemstones and bracelets sell at Astrotalk's price, rudraksha at GemsMantra's, yantras at Ratnaakrit's (`RIVAL_OF`).
- A size names the rival listing it follows in `rival`. Without one, the tool suggests one of that shop's own price points.
- `Check` in the review sheet marks sizes that leave under ₹250 after the cost, and dealer costs so far below the rival's
  price that the grade or certificate needs checking first. It also marks sizes whose cost we do not know yet.
- `morePhotos` lists further photos of the whole piece. When a picture is computer-made, the description must say so.
- `featured: true` puts a piece among the home page's picks and first in its section.
- Purposes, Rashis and Mulanks come from the description and the planet of the stone or yantra (`guidance.ts`), so the
  menus and the birthday finder fill themselves. Say in the description what a piece is traditionally linked with.

To update prices, correct `rivals.json` and its `checkedOn` date, run the tool, and compare the review sheet. Import only
adds products, so change the price of one that is already in the shop on its own page.

## Before publishing a draft

The publish checklist blocks a draft until its details are complete. Details only the dealer can confirm (natural or
man-made, origin, bead size, certificate) are left empty on purpose: fill them in from the dealer's written answer.
Record real stock, set the tax group and whether it can be returned, then publish.

Photos must be ours or the supplier's, used with permission. Never use a competitor's.

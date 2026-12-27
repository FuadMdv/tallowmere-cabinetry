# Tallowmere Cabinetry

A made-to-measure kitchen shop: a public site where a customer draws a kitchen and sees the price, and the office that turns the drawing into a job. The shop, its people and its prices are made up.

The problem: people ask "how much?", and the shop spends an evening on every rough quote. Here the customer gets a price range while designing, and a refundable $250 deposit books the measure visit.

![The shop office: a kitchen open on its canvas, its finish and doors on the right, the other waiting kitchens below](docs/home.png)

## What is inside

Public site
- **Configurator** (`/configurator`): front view and plan, both to scale. Every wall length becomes real boxes of 12 to 36 inches. Click a cabinet to change its front; the drawing and the price follow.
- **Home**: the price builder. Move one wall, change the door or the finish, and the price follows.
- **Styles, Process**: one large door in every style and finish, and the eight weeks of a job as a slider: the kitchen goes from bare walls to the last door on the drawing, with the four days the customer is needed.
- **Quote** (`/quote`): the drawing, free visit times, the $250 deposit through Stripe Checkout.

Office (`/admin`, the address opens here; the public site is at `/site`)
- **Home**: an editor with one kitchen open, drawn to scale from its measured sizes. Change the finish, the doors or the handles while the customer is on the phone: the drawing and the price follow, and nothing is saved. The other kitchens that wait stand below. "What the visit changed" opens the price of every change; switch one off and the quote is priced again.
- **Quotes**: all open money laid end to end, a longer piece for a larger kitchen. Below, who needs the shop first, with every kitchen drawn on its card in its own finish. The closed ones come with a year of quotes, a column for every week.
- **One quote**: the final price inside the range the customer saw, the kitchen from the front or as a plan, and price lines that light up their cabinets.
- **Measure visits**: the week, and the plan of the next room. The plan redraws while somebody types the measured sizes.
- **Sales**: quoted, became orders, share won; press one and the chart draws it month by month, next to the year before.
- **Price book**: a sample kitchen with the price written on each cabinet. Edit a price and watch it change.

There are three roles. The owner sees everything. The estimator does not see costs. The measurer sees visits and plans, and no money at all.

## Run it

```bash
npm install
npm run dev        # http://localhost:3126
npm test           # rules, prices, payments, roles, database
npm run build
```

No keys are needed. Data lives in memory and starts fresh with the server. "Today" is always January 6, 2027.

### With Stripe test keys

1. Copy `.env.example` to `.env.local` and fill in your `sk_test_` key.
2. Run `stripe listen --forward-to localhost:3126/api/stripe/webhook` and copy its secret to `STRIPE_WEBHOOK_SECRET`.
3. Pay with the card 4242 4242 4242 4242.

## How the money stays right

- One function, `priceKitchen`, runs in the browser and on the server. The server never takes a price from the browser: it works out its own and refuses the quote if the customer saw another one.
- The saved price is checked once more before the payment page opens. The amount, $250, exists only on the server.
- Only the signed webhook marks a deposit as paid. The page after the payment just waits for it.
- A webhook may arrive twice, late, or for a visit time that is gone. `tests/shop.test.ts` covers each case.
- Prices have versions. A quote keeps the version it was made with, also for the final price after the visit.

## Where to look

| File | What it does |
| --- | --- |
| `src/lib/layout.ts` | Wall lengths to boxes, appliances, corners and the island |
| `src/lib/price.ts` | Boxes to price lines and a range |
| `src/lib/quotes.ts` | The steps of a quote and what is allowed when |
| `src/lib/shop.ts` | Creating a quote, holding a time, settling a payment |
| `src/lib/views.ts` | What each role may see |
| `src/lib/home.ts` | What the office home shows, and which quote it offers |
| `src/lib/sales-months.ts` | Twelve months of sales for the home, counted from the quotes and the older books |
| `src/lib/seed-earlier.ts` | Made-up sales from before this program |
| `src/lib/quote-weeks.ts` | The year of quotes by week for the chart on the Quotes page |
| `src/lib/visit-changes.ts` | What a visit changed, and what each change does to the price |
| `src/lib/seed-year.ts` | The made-up year of closed quotes behind the chart |
| `src/lib/store.ts` | The only door to the data |
| `supabase/migrations/0001_shop.sql` | The same model in Postgres, with row level security |

## The public demo

On a host with several servers the demo needs one Postgres database, or each server would show its own data.

1. Run `supabase/migrations/0002_public_demo.sql` in the database. The demo needs no other table.
2. Set `DATABASE_URL` on the host. Stripe test keys are optional.

The whole state is one row (`src/lib/shared-state.ts`), and it starts over every day at 8:00 UTC and with every release. One change is
saved at a time. That is enough for a demo. A real customer gets the tables from the other migration files.

## Limits

- **There is no AI in this project.** Every number comes from plain rules.
- There is no login. A menu switches between three sample people, so the office is open to anyone with the address. The server checks the role on every request, but a real shop needs real accounts first.
- The shop's own tables in `supabase/migrations/0001_shop.sql` are tested with PGlite, but the app does not use them yet.
- The program does not send mail. It drafts the final quote; a person sends it.
- Public forms have no rate limit.
- The planner covers four common layouts with one range, one sink and one fridge. Windows, doors and pipes are checked at the visit.

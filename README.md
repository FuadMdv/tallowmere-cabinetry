# Tallowmere Cabinetry

[![Checks](https://github.com/FuadMdv/tallowmere-cabinetry/actions/workflows/checks.yml/badge.svg)](https://github.com/FuadMdv/tallowmere-cabinetry/actions/workflows/checks.yml)

The office of a made-to-measure kitchen shop. A kitchen is drawn to scale while the customer is on the phone, and the drawing becomes a price, a visit and a job. The shop, its people and its prices are made up.

The problem: people ask "how much?", and the shop spends an evening on every rough quote. Here the price range follows every choice, and a refundable $250 deposit books the measure visit.

![The shop office: a kitchen open on its canvas, its finish and doors on the right, the other waiting kitchens below](docs/home.png)

## What is inside

Office (`/admin`, the address opens here)
- **Home**: an editor with one kitchen open, drawn to scale from its measured sizes. Change the finish, the doors or the handles while the customer is on the phone: the drawing and the price follow, and nothing is saved. The other kitchens that wait stand below. "What the visit changed" opens the price of every change; switch one off and the quote is priced again.
- **New kitchen**: front view and plan, both to scale. Every wall length becomes real boxes of 12 to 36 inches. Click a cabinet to change its front, choose doors, finish and extras; each choice shows its price before it is made. Saving it makes the quote.
- **Quotes**: all open money laid end to end, a longer piece for a larger kitchen. Below, who needs the shop first, with every kitchen drawn on its card in its own finish. The closed ones come with a year of quotes, a column for every week.
- **One quote**: the final price inside the range the customer saw, the kitchen from the front or as a plan, and price lines that light up their cabinets.
- **Measure visits**: the week, and the plan of the next room. The plan redraws while somebody types the measured sizes.
- **Sales**: quoted, became orders, won of answered; press one and the chart draws it month by month, next to the year before.
- **Price book**: a sample kitchen with the price written on each cabinet. Edit a price and watch it change.

The customer gets one page (`/quote/[key]`, opened from a new quote): the drawing, the range, free visit times and the $250 deposit through Stripe Checkout.

There are three roles. The owner sees everything. The estimator does not see costs. The measurer sees visits and plans, and no money at all.

## Run it

```bash
npm install
npm run dev        # http://localhost:3126
npm test           # rules, prices, payments, roles, database
npm run build
```

No keys are needed. Data lives in memory and starts fresh with the server. In the demo "today" is always January 6, 2027.

### With Stripe test keys

1. Copy `.env.example` to `.env.local` and fill in your `sk_test_` key.
2. Run `stripe listen --forward-to localhost:3126/api/stripe/webhook` and copy its secret to `STRIPE_WEBHOOK_SECRET`.
3. Pay with the card 4242 4242 4242 4242.

## How the money stays right

- One function, `priceKitchen`, runs in the browser and on the server. The server never takes a price from the browser: it works out its own and refuses the quote if the screen showed another one.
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
| `supabase/migrations/` | The same model in Postgres, with row level security |
| `src/company/` | How a shop's own tables and accounts work |

## For a shop: its own tables and accounts

The demo needs no sign-in, and a visitor can look at it as any of the example people. With `COMPANY_DATABASE_URL` set, the
switch between people is gone: everybody signs in with an email and a password, "today" is the real day, and everything is
kept in the tables of `supabase/migrations`. Any Postgres works; on a plain one the setup adds the few parts of Supabase the
tables expect.

```
export COMPANY_DATABASE_URL=postgres://...
npm run db:setup -- --example     # tables, example people and their records, moved to this week
npm run account -- edith@tallowmere.example "Edith Tallis"
npm run build && npm start
```

Leave out `-- --example` for an empty shop, and add a role after the name to create the first person.

- Passwords are saved as scrypt hashes, session tokens as SHA-256 hashes. A session lasts 12 hours, and a new password ends all of them.
- After five wrong passwords the account waits 15 minutes. Whoever knows an email can cause that wait on purpose.
- There is no screen for accounts and no "forgot password": both go through `npm run account`.
- One change is saved at a time, and a page reads all the tables. That fits one office, not a chain of them.
- `tests/company.test.ts` runs in memory with PGlite, and in GitHub Actions on a Postgres 17 server with an ordinary user.
- No real company has worked on it yet.
- The migration puts in an example price book and example cost shares. The owner replaces the prices on the price book page and the shares in `cost_shares` before the first quote.
- A visit is booked when its deposit arrives, so Stripe must be set up: `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` and `SITE_URL`. Live keys are accepted only here, never in the demo, and have not been tried.

## The public demo

On a host with several servers the demo needs one Postgres database, or each server would show its own data.

1. Run `supabase/migrations/0002_public_demo.sql` in the database. The demo needs no other table.
2. Set `DATABASE_URL` on the host. Stripe test keys are optional.

The whole state is one row (`src/lib/shared-state.ts`), and it starts over every day at 8:00 UTC and with every release. One change is
saved at a time. That is enough for a demo. A real customer gets the tables described above.

## Limits

- **There is no AI in this project.** Every number comes from plain rules.
- The program does not send mail. It drafts the final quote; a person sends it.
- The planner covers four common layouts with one range, one sink and one fridge. Windows, doors and pipes are checked at the visit.

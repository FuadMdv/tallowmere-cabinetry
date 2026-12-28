# Decisions

**One plan feeds everything.** `planKitchen` returns the boxes. The price, both drawings and the install count read that result, so a cabinet on screen is always a cabinet in the price.

**Boxes come in 3-inch steps.** A run is filled with as few boxes as possible, all close to one width. What is left, under 3 inches, becomes a filler strip, as in a real shop.

**Appliances take room.** The sink and the range are always placed. The fridge, the dishwasher and the pantry take the first run with room. If one does not fit, the customer reads why, and pays nothing for it.

**An island needs safe aisles.** 42 inches to cabinets, 36 to a bare wall. When a room shrinks, the island shrinks with it or goes away.

**The range is ±8%, rounded to $50.** After the visit it becomes one exact price. Lines are rounded before they are added, so the column on screen always adds up.

**Changed cabinets are named by their place.** `back.base.2` is the third plain cabinet on the back wall. When a measured wall gains or loses a box, a change can move to its neighbor. The measurer sees the plan before saving, and we preferred this to losing the change.

**A visit time is held for 35 minutes.** The Stripe page lives for 31, so a time is never released while someone can still pay for it. If a payment is late anyway, we keep the money, book no visit and show it in red in the office.

**A paid quote closes only with a refund.** "Close as lost" is not offered while the shop holds a deposit.

**The public has no database rights.** The first plan let visitors insert quotes directly. Then a visitor could also insert a price. All public writes go through the server instead.

**Money sits in its own tables.** Row level security works on rows, not columns. Prices and costs are separate tables, so the measurer can read a quote without them.

**The public site has drawings, not photos.** Stock kitchens would show work the shop never did. A drawing shows the exact door, finish and size the customer pays for.

**The home compares full months only.** The month of today is not over and would look like a fall. So an order of this week shows up in the chart next month, and in the Quotes page at once.

**Sales from before the program are twelve sums a year, not quotes.** `earlier_months` was copied once from the old books, and no policy lets staff change it. Months after February 2026 are always counted from the quotes.

**The share won leaves open quotes out.** It is the money of the orders against all money that got an answer, in the month of the answer. Nobody knows yet how the open quotes end.

**Every office page is the same editor.** A bar, a canvas, the settings on the right with one number at their foot. A quote, a week of visits and the price book open the way a drawing does, so there is one screen to learn.

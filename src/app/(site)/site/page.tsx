import Link from "next/link";
import { DoorPicture } from "@/components/kitchen/DoorPicture";
import { KitchenPlan } from "@/components/kitchen/KitchenPlan";
import { PriceBuilder } from "@/components/site/PriceBuilder";
import { clockTime, longDate, TODAY } from "@/lib/clock";
import { DEFAULT_KITCHEN, DOORS, type Door } from "@/lib/kitchen";
import { planKitchen } from "@/lib/layout";
import { money, priceKitchen } from "@/lib/price";
import { bookOn, REFERENCE_KITCHEN } from "@/lib/price-books";
import { takenSlots } from "@/lib/shop";
import { getStore } from "@/lib/store";
import { openDays } from "@/lib/visits";

// The next free visit and the prices are read on every request.
export const dynamic = "force-dynamic";

export default async function HomePage() {
  const store = getStore();
  const { prices } = bookOn(await store.books(), TODAY);
  const [nextDay] = openDays(TODAY, await takenSlots(store));
  return (
    <>
      <PriceBuilder prices={prices} />

      <section className="band">
        <div className="section">
          <h2 className="big">Four doors.</h2>
          <div className="doors">
            {(Object.keys(DOORS) as Door[]).map((door) => (
              <Link key={door} href={`/styles?door=${door}`}>
                <DoorPicture door={door} finish={DEFAULT_KITCHEN.finish} />
                <b>{DOORS[door].name}</b>
                <span>from {money(priceKitchen({ ...REFERENCE_KITCHEN, door }, prices).low)}</span>
              </Link>
            ))}
          </div>
          <p className="doors-note">For an L-shaped kitchen of 10′ by 8′, painted, with install.</p>
        </div>
      </section>

      <section className="section next-visit">
        <div>
          <h2 className="big">We can measure on {longDate(nextDay.date)}.</h2>
          <p className="lead">At {clockTime(nextDay.times[0])}. A $250 deposit books the visit and comes off the price. If you decide not to build, we send it back.</p>
          <Link href="/process">What happens after the visit</Link>
        </div>
        <KitchenPlan plan={planKitchen(DEFAULT_KITCHEN)} height={560} />
      </section>
    </>
  );
}

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Elevation } from "@/components/kitchen/Elevation";
import { BookLater } from "@/components/customer/BookLater";
import { KitchenFacts } from "@/components/customer/KitchenFacts";
import { WaitForPayment } from "@/components/customer/WaitForPayment";
import { clockTime, shortDate } from "@/lib/clock";
import { planKitchen } from "@/lib/layout";
import { moneyRange } from "@/lib/price";
import { getStore } from "@/lib/store";
import { customerQuote, type CustomerQuote } from "@/lib/views";

export const metadata: Metadata = { title: "Your quote", robots: { index: false } };

type Props = { params: Promise<{ key: string }>; searchParams: Promise<{ paid?: string }> };

export default async function CustomerQuotePage({ params, searchParams }: Props) {
  const found = await getStore().quoteByKey((await params).key);
  if (!found) notFound();
  const quote = customerQuote(found);
  const isWaiting = !quote.isPaid && quote.status === "new" && (await searchParams).paid === "1";
  const drawing = <Elevation plan={planKitchen(quote.kitchen)} look={quote.kitchen} height={400} />;

  if (quote.status === "new" && !isWaiting) {
    return (
      <div className="quote-page">
        <div className="dots">
          <h1 className="medium">Your quote is saved</h1>
          <div className="quote-range">
            <strong>{moneyRange(quote.range)}</strong>
            <p className="lead">Quote {quote.id}. Keep the address of this page to come back to it.</p>
          </div>
          {drawing}
          <KitchenFacts kitchen={quote.kitchen} />
        </div>
        <BookLater quoteKey={quote.key} />
      </div>
    );
  }

  return (
    <div className="dots"><div className="booked">
      <h1 className="big">{isWaiting ? "Thank you" : headline(quote)}</h1>
      {isWaiting ? <WaitForPayment /> : <p className="lead">{quote.id}. {subline(quote)}</p>}
      {drawing}
      {(isWaiting || quote.status === "deposit") && (
        <div className="booked-row sheet">
          <section>
            <h2>Before the visit</h2>
            <p>Clear the counters and the floor along the walls. Have the sizes of your new appliances ready.</p>
          </section>
          <section>
            <h2>After the visit</h2>
            <p>You get one final price in writing, and your $250 comes off it. If you decide not to build, we send it back.</p>
          </section>
        </div>
      )}
    </div></div>
  );
}

function headline({ status, visit }: CustomerQuote): string {
  if (status === "lost") return "This quote is closed";
  if (status === "won") return "We are building your kitchen";
  if (status !== "deposit") return "Your kitchen is measured";
  return visit ? `Visit booked for ${shortDate(visit.date)}` : "Deposit received, the time was taken";
}

function subline({ status, visit }: CustomerQuote): string {
  if (status === "deposit") {
    return visit ? `Our measurer comes at ${clockTime(visit.time)} and measures every wall. It takes about one hour.` : "Someone booked this time just before you paid. We write to you today with new times.";
  }
  if (status === "lost") return "Write to us at any time to start a new one.";
  return status === "won" ? "We write to you before the install." : "Your final price comes by email.";
}

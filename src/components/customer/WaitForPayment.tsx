"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

const TRIES = 15;

/** Stripe sends the customer back a moment before its webhook arrives. Ask again for half a minute. */
export function WaitForPayment() {
  const router = useRouter();
  const [tries, setTries] = useState(0);
  useEffect(() => {
    if (tries >= TRIES) return;
    const timer = setTimeout(() => {
      router.refresh();
      setTries(tries + 1);
    }, 2000);
    return () => clearTimeout(timer);
  }, [router, tries]);
  return (
    <p className="lead" role="status">
      {tries < TRIES ? "Stripe is confirming your payment. This page updates by itself." : "This takes longer than usual. Your visit is booked as soon as Stripe confirms the payment. Do not pay twice."}
    </p>
  );
}

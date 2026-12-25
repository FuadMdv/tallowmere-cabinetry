import type { Metadata } from "next";
import { ArrowRight } from "lucide-react";
import Link from "next/link";

export const metadata: Metadata = { title: "Process" };

const STEPS = [
  { name: "Measure", time: "1 hour", we: "We measure every wall and check that the corners are square.", you: "Clear the counters. Have your appliance sizes ready." },
  { name: "Design", time: "1 week", we: "We redraw your plan with the real sizes and send the final price.", you: "Check the drawings. Say yes, or take your deposit back." },
  { name: "Build", time: "4 to 6 weeks", we: "We cut, join, paint and dry-fit every cabinet in our shop.", you: "Clear the old kitchen in the last week." },
  { name: "Install", time: "2 to 3 days", we: "We hang, level and adjust every door. Then we clean up.", you: "Open every drawer before we leave." },
];

export default function ProcessPage() {
  return (
    <section className="section">
      <h1 className="big">Eight weeks. We need you on <span className="yours">four days</span>.</h1>
      <div className="process-steps">
        {STEPS.map(({ name, time, we, you }) => (
          <article key={name}>
            <h2>{name}</h2>
            <small>{time}</small>
            <p>{we}</p>
            <p><b>You:</b> {you}</p>
          </article>
        ))}
      </div>
      <Link href="/configurator" className="btn btn-primary">Design your kitchen <ArrowRight /></Link>
    </section>
  );
}

import type { Metadata } from "next";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { BuildWeeks } from "@/components/site/BuildWeeks";

export const metadata: Metadata = { title: "Process" };

export default function ProcessPage() {
  return (
    <div className="dots"><section className="section process">
      <h1 className="big">Eight weeks. We need you on <span className="yours">four days</span>.</h1>
      <BuildWeeks />
      <Link href="/configurator" className="btn btn-primary">Design your kitchen <ArrowRight /></Link>
    </section></div>
  );
}

import { PanelsTopLeft } from "lucide-react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SignInForm } from "@/components/sign-in/SignInForm";
import { isDemo } from "@/lib/http";

export const metadata: Metadata = { title: "Sign in" };
export const dynamic = "force-dynamic";

/** Only a shop with its own tables has accounts. The demo opens without them. */
export default function SignInPage() {
  if (isDemo()) redirect("/admin");
  return <SignInForm company="Tallowmere" mark={<PanelsTopLeft />} home="/admin" />;
}

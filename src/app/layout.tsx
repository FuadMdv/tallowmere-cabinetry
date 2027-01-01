import type { Metadata } from "next";
import { clockAttribute } from "@/company/clock";
import "./admin.css";
import "./kitchen.css";
import "./forms.css";
import "./customer.css";
import "./office.css";

export const metadata: Metadata = {
  title: { default: "Tallowmere Cabinetry", template: "%s | Tallowmere Cabinetry" },
  description: "The office of a kitchen shop: design a kitchen to scale, price it, measure it and follow the quote.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" {...clockAttribute()}>
      <body>{children}</body>
    </html>
  );
}

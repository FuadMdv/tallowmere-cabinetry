import type { Metadata } from "next";
import "./admin.css";
import "./kitchen.css";
import "./site.css";
import "./office.css";

export const metadata: Metadata = {
  title: { default: "Tallowmere Cabinetry", template: "%s | Tallowmere Cabinetry" },
  description: "Made-to-measure kitchens. See your price while you design.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

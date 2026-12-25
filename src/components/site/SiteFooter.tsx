import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div>
        <b>Tallowmere Cabinetry</b>
        <p>Workshop on Fenner Street, Mill District</p>
        <p>hello@tallowmere.example</p>
      </div>
      <nav>
        <Link href="/configurator">Design a kitchen</Link>
        <Link href="/styles">Styles</Link>
        <Link href="/process">Process</Link>
        <Link href="/admin">Shop office</Link>
      </nav>
      <p className="credits">Tallowmere is a made-up shop, and so are its customers.</p>
    </footer>
  );
}

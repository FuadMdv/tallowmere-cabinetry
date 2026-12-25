import { ArrowLeft } from "lucide-react";
import Link from "next/link";

export default function NotFound() {
  return (
    <div className="test-checkout">
      <h1 className="medium">There is nothing at this address</h1>
      <p className="lead">The link may be old, or a letter is missing.</p>
      <Link className="btn btn-primary" href="/"><ArrowLeft /> To the first page</Link>
    </div>
  );
}

import { Link } from "@tanstack/react-router";

export function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-ink px-6 text-cream">
      <p className="text-cream-muted">That page is not on the books.</p>
      <Link to="/" className="border border-ink-line px-4 py-2 text-sm">
        Back to Woodstock Ink
      </Link>
    </div>
  );
}

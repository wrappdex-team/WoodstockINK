import {
  ErrorComponent,
  Link,
  useRouter,
} from "@tanstack/react-router";
import type { ErrorComponentProps } from "@tanstack/react-router";

export function DefaultCatchBoundary({ error }: ErrorComponentProps) {
  const router = useRouter();

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-6 bg-ink px-6 text-cream">
      <ErrorComponent error={error} />
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => {
            router.invalidate();
          }}
          className="border border-ink-line px-4 py-2 text-sm text-cream"
        >
          Try again
        </button>
        <Link to="/" className="border border-ink-line px-4 py-2 text-sm text-cream">
          Home
        </Link>
      </div>
    </div>
  );
}

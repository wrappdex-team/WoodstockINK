import { useEffect, useId, useRef, useState } from "react";

const STORAGE_KEY = "woodstock-ink-booking-requests";

export type BookingRequest = {
  id: string;
  name: string;
  phone: string;
  artist: string;
  idea: string;
  savedAt: string;
};

type BookDialogProps = {
  open: boolean;
  onClose: () => void;
};

function readRequests(): BookingRequest[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as BookingRequest[]) : [];
  } catch {
    return [];
  }
}

export function BookDialog({ open, onClose }: BookDialogProps) {
  const titleId = useId();
  const nameRef = useRef<HTMLInputElement>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [artist, setArtist] = useState("either");
  const [idea, setIdea] = useState("");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!open) return;
    setSaved(false);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    nameRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const request: BookingRequest = {
      id: crypto.randomUUID(),
      name: name.trim(),
      phone: phone.trim(),
      artist,
      idea: idea.trim(),
      savedAt: new Date().toISOString(),
    };
    const next = [...readRequests(), request];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    setSaved(true);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-ink/80 p-0 sm:items-center sm:p-6"
      role="presentation"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        data-testid="book-dialog"
        className="max-h-[92dvh] w-full max-w-lg overflow-y-auto border border-ink-line bg-ink-raised p-5 text-cream shadow-none sm:p-7"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="mb-5 flex items-start justify-between gap-4">
          <div>
            <p className="text-xs tracking-[0.22em] text-cream-muted uppercase">
              Request
            </p>
            <h2 id={titleId} className="mt-1 text-2xl font-medium text-gold">
              Book a chair
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="border border-ink-line px-3 py-1 text-sm text-cream-muted"
          >
            Close
          </button>
        </div>

        {saved ? (
          <div data-testid="book-confirmation" className="space-y-4">
            <p className="text-base leading-relaxed">
              This request was saved on this device only. Nothing was sent to
              the studio, and the chair is not held.
            </p>
            <p className="text-sm leading-relaxed text-cream-muted">
              Call Luke or Nate to talk through the work and lock a time.
            </p>
            <div className="flex flex-col gap-2 sm:flex-row">
              <a
                href="tel:+12269887405"
                className="border border-ink-line px-4 py-3 text-center text-sm"
              >
                Call Luke · 226-988-7405
              </a>
              <a
                href="tel:+12265817014"
                className="border border-ink-line px-4 py-3 text-center text-sm"
              >
                Call Nate · 226-581-7014
              </a>
            </div>
          </div>
        ) : (
          <form className="space-y-4" onSubmit={handleSubmit}>
            <p className="text-sm leading-relaxed text-cream-muted">
              Saving this form keeps a note on this device. Nothing is sent,
              and the chair is not held until you speak with an artist.
            </p>
            <label className="block space-y-1.5 text-sm">
              <span>Name</span>
              <input
                ref={nameRef}
                required
                name="name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                className="w-full border border-ink-line bg-ink px-3 py-2.5 text-cream"
              />
            </label>
            <label className="block space-y-1.5 text-sm">
              <span>Phone</span>
              <input
                required
                name="phone"
                type="tel"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                className="w-full border border-ink-line bg-ink px-3 py-2.5 text-cream"
              />
            </label>
            <label className="block space-y-1.5 text-sm">
              <span>Artist</span>
              <select
                name="artist"
                value={artist}
                onChange={(event) => setArtist(event.target.value)}
                className="w-full border border-ink-line bg-ink px-3 py-2.5 text-cream"
              >
                <option value="either">Either artist</option>
                <option value="luke">Luke Lessard</option>
                <option value="nate">Nate</option>
              </select>
            </label>
            <label className="block space-y-1.5 text-sm">
              <span>What are you thinking?</span>
              <textarea
                name="idea"
                rows={4}
                value={idea}
                onChange={(event) => setIdea(event.target.value)}
                className="w-full resize-y border border-ink-line bg-ink px-3 py-2.5 text-cream"
              />
            </label>
            <button
              type="submit"
              className="w-full bg-gold px-4 py-3 text-sm font-medium tracking-wide text-ink"
            >
              Save request
            </button>
            <div className="flex flex-col gap-2 pt-1 sm:flex-row">
              <a
                href="tel:+12269887405"
                className="flex-1 border border-ink-line px-4 py-3 text-center text-sm"
              >
                Call Luke · 226-988-7405
              </a>
              <a
                href="tel:+12265817014"
                className="flex-1 border border-ink-line px-4 py-3 text-center text-sm"
              >
                Call Nate · 226-581-7014
              </a>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

import { useEffect, useId, useRef, useState } from "react";
import {
  CalendarIcon,
  CameraIcon,
  CheckIcon,
  CloseIcon,
  CopyIcon,
  MessageIcon,
  PhoneIcon,
} from "~/components/icons";

const REQUESTS_KEY = "woodstock-ink-booking-requests";
const DRAFT_KEY = "woodstock-ink-booking-draft";

const ARTISTS = {
  luke: {
    id: "luke",
    name: "Luke Lessard",
    phone: "+12269887405",
    display: "226-988-7405",
  },
  nate: {
    id: "nate",
    name: "Nate",
    phone: "+12265817014",
    display: "226-581-7014",
  },
} as const;

type ArtistChoice = "either" | "luke" | "nate";

export type BookingRequest = {
  id: string;
  name: string;
  phone: string;
  artist: string;
  targetDate: string;
  idea: string;
  savedAt: string;
};

type BookingDraft = {
  name: string;
  phone: string;
  artist: ArtistChoice;
  targetDate: string;
  idea: string;
};

type BookDialogProps = {
  open: boolean;
  onClose: () => void;
};

function isArtistChoice(value: string): value is ArtistChoice {
  return value === "either" || value === "luke" || value === "nate";
}

function readRequests(): BookingRequest[] {
  try {
    const raw = localStorage.getItem(REQUESTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as BookingRequest[]) : [];
  } catch {
    return [];
  }
}

function readDraft(): BookingDraft | null {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<BookingDraft>;
    if (!parsed || typeof parsed !== "object") return null;
    return {
      name: typeof parsed.name === "string" ? parsed.name : "",
      phone: typeof parsed.phone === "string" ? parsed.phone : "",
      artist:
        typeof parsed.artist === "string" && isArtistChoice(parsed.artist)
          ? parsed.artist
          : "either",
      targetDate: typeof parsed.targetDate === "string" ? parsed.targetDate : "",
      idea: typeof parsed.idea === "string" ? parsed.idea : "",
    };
  } catch {
    return null;
  }
}

function writeDraft(draft: BookingDraft) {
  localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
}

function formatTargetDate(value: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return value;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  return new Date(year, month - 1, day).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function artistLabel(artist: ArtistChoice): string {
  if (artist === "luke") return ARTISTS.luke.name;
  if (artist === "nate") return ARTISTS.nate.name;
  return "Either artist";
}

export function buildBookingSms(draft: BookingDraft): string {
  const lines = ["Woodstock Ink booking request", `Name: ${draft.name.trim()}`];
  const phone = draft.phone.trim();
  if (phone) lines.push(`Phone: ${phone}`);
  lines.push(`Artist: ${artistLabel(draft.artist)}`);
  if (draft.targetDate) {
    lines.push(`Target date: ${formatTargetDate(draft.targetDate)}`);
  }
  const idea = draft.idea.trim();
  if (idea) lines.push(`Idea: ${idea}`);
  return lines.join("\n");
}

export function bookingSmsHref(phone: string, body: string): string {
  return `sms:${phone}?&body=${encodeURIComponent(body)}`;
}

function saveRequest(draft: BookingDraft) {
  const request: BookingRequest = {
    id: crypto.randomUUID(),
    name: draft.name.trim(),
    phone: draft.phone.trim(),
    artist: draft.artist,
    targetDate: draft.targetDate,
    idea: draft.idea.trim(),
    savedAt: new Date().toISOString(),
  };
  localStorage.setItem(REQUESTS_KEY, JSON.stringify([...readRequests(), request]));
  writeDraft(draft);
}

export function BookDialog({ open, onClose }: BookDialogProps) {
  const titleId = useId();
  const nameRef = useRef<HTMLInputElement>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [artist, setArtist] = useState<ArtistChoice>("either");
  const [targetDate, setTargetDate] = useState("");
  const [idea, setIdea] = useState("");
  const [copied, setCopied] = useState(false);
  const [savedNote, setSavedNote] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  const draft: BookingDraft = { name, phone, artist, targetDate, idea };
  const smsBody = buildBookingSms(draft);
  const canText = name.trim().length > 0;

  useEffect(() => {
    const stored = readDraft();
    if (stored) {
      setName(stored.name);
      setPhone(stored.phone);
      setArtist(stored.artist);
      setTargetDate(stored.targetDate);
      setIdea(stored.idea);
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    writeDraft({ name, phone, artist, targetDate, idea });
  }, [hydrated, name, phone, artist, targetDate, idea]);

  useEffect(() => {
    if (!open) return;
    setCopied(false);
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

  function rememberRequest() {
    saveRequest(draft);
    setSavedNote(true);
  }

  async function copyMessage() {
    rememberRequest();
    try {
      await navigator.clipboard.writeText(smsBody);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  function onSmsClick(event: React.MouseEvent<HTMLAnchorElement>) {
    if (!canText) {
      event.preventDefault();
      nameRef.current?.focus();
      return;
    }
    rememberRequest();
  }

  const selectedArtist = artist === "luke" || artist === "nate" ? ARTISTS[artist] : null;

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
            className="inline-flex items-center gap-1.5 border border-ink-line px-3 py-1 text-sm text-cream-muted transition-colors hover:border-cream/30 hover:bg-ink-soft hover:text-cream active:translate-y-px"
          >
            <CloseIcon className="h-3.5 w-3.5" />
            Close
          </button>
        </div>

        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
          }}
        >
          <p className="text-sm leading-relaxed text-cream-muted">
            This site does not submit anything automatically. Opening Messages
            only prepares a text — the chair is not held until the artist
            confirms.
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
            <span>
              Callback phone{" "}
              <span className="text-cream-muted">(optional)</span>
            </span>
            <input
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
              onChange={(event) => {
                const next = event.target.value;
                if (isArtistChoice(next)) setArtist(next);
              }}
              className="w-full border border-ink-line bg-ink px-3 py-2.5 text-cream"
            >
              <option value="either">Either artist</option>
              <option value="luke">Luke Lessard</option>
              <option value="nate">Nate</option>
            </select>
          </label>
          <label className="block space-y-1.5 text-sm">
            <span className="flex items-start gap-2">
              <CalendarIcon className="mt-0.5 h-4 w-4 text-cream-muted" />
              <span>
                Target date{" "}
                <span className="text-cream-muted">
                  (optional — leave blank if you are flexible)
                </span>
              </span>
            </span>
            <input
              name="targetDate"
              type="date"
              data-testid="target-date"
              value={targetDate}
              onChange={(event) => setTargetDate(event.target.value)}
              className="date-field w-full border border-ink-line bg-ink px-3 py-2.5 text-cream"
            />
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

          <div
            data-testid="photo-reminder"
            className="flex gap-3 border border-gold/50 bg-ink px-3 py-3 text-sm leading-relaxed"
          >
            <CameraIcon className="mt-0.5 h-5 w-5 text-gold" />
            <p>
              Before you press send, attach any photos of the area you want
              tattooed and your design or reference photos once Messages opens.
            </p>
          </div>

          {selectedArtist ? (
            <a
              href={
                canText
                  ? bookingSmsHref(selectedArtist.phone, smsBody)
                  : undefined
              }
              data-testid={`sms-${selectedArtist.id}`}
              aria-disabled={!canText}
              onClick={onSmsClick}
              className="inline-flex w-full items-center justify-center gap-2 bg-gold px-4 py-3 text-center text-sm font-medium tracking-wide text-ink transition-opacity hover:opacity-90 active:translate-y-px"
            >
              <MessageIcon className="h-4 w-4" />
              Text {selectedArtist.name} · {selectedArtist.display}
            </a>
          ) : (
            <div className="space-y-2">
              <p className="text-sm text-cream-muted">
                Choose who to text. Either artist still works.
              </p>
              <a
                href={canText ? bookingSmsHref(ARTISTS.luke.phone, smsBody) : undefined}
                data-testid="sms-luke"
                aria-disabled={!canText}
                onClick={onSmsClick}
                className="inline-flex w-full items-center justify-center gap-2 border border-ink-line px-4 py-3 text-center text-sm transition-colors hover:border-cream/30 hover:bg-ink-soft active:translate-y-px"
              >
                <MessageIcon className="h-4 w-4" />
                Text Luke · {ARTISTS.luke.display}
              </a>
              <a
                href={canText ? bookingSmsHref(ARTISTS.nate.phone, smsBody) : undefined}
                data-testid="sms-nate"
                aria-disabled={!canText}
                onClick={onSmsClick}
                className="inline-flex w-full items-center justify-center gap-2 border border-ink-line px-4 py-3 text-center text-sm transition-colors hover:border-cream/30 hover:bg-ink-soft active:translate-y-px"
              >
                <MessageIcon className="h-4 w-4" />
                Text Nate · {ARTISTS.nate.display}
              </a>
            </div>
          )}

          <button
            type="button"
            data-testid="copy-message"
            onClick={() => {
              void copyMessage();
            }}
            className="inline-flex w-full items-center justify-center gap-2 px-4 py-2 text-sm text-cream-muted underline-offset-4 transition-colors hover:text-cream hover:underline"
          >
            {copied ? (
              <CheckIcon className="h-4 w-4" />
            ) : (
              <CopyIcon className="h-4 w-4" />
            )}
            {copied ? "Message copied" : "Copy message"}
          </button>

          {savedNote ? (
            <p data-testid="book-confirmation" className="text-sm leading-relaxed">
              This request was saved on this device only. Nothing was sent to
              the studio, and the chair is not held.
            </p>
          ) : null}

          <div className="flex flex-col gap-2 pt-1 sm:flex-row">
            <a
              href="tel:+12269887405"
              className="inline-flex flex-1 items-center justify-center gap-2 border border-ink-line px-4 py-3 text-center text-sm transition-colors hover:border-cream/30 hover:bg-ink-soft active:translate-y-px"
            >
              <PhoneIcon className="h-4 w-4" />
              Call Luke · 226-988-7405
            </a>
            <a
              href="tel:+12265817014"
              className="inline-flex flex-1 items-center justify-center gap-2 border border-ink-line px-4 py-3 text-center text-sm transition-colors hover:border-cream/30 hover:bg-ink-soft active:translate-y-px"
            >
              <PhoneIcon className="h-4 w-4" />
              Call Nate · 226-581-7014
            </a>
          </div>
        </form>
      </div>
    </div>
  );
}

import { useEffect, useId } from "react";
import { CloseIcon } from "~/components/icons";

const EMPTY_FRAMES = 4;

type GalleryDialogProps = {
  artistName: string | null;
  onClose: () => void;
};

export function GalleryDialog({ artistName, onClose }: GalleryDialogProps) {
  const titleId = useId();

  useEffect(() => {
    if (!artistName) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [artistName, onClose]);

  if (!artistName) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/90 p-4"
      role="presentation"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        data-testid="gallery-dialog"
        className="photo-booth-strip flex max-h-[92dvh] w-full max-w-[17.5rem] flex-col"
        onClick={(event) => event.stopPropagation()}
      >
        <span className="photo-booth-strip-rail left-0" aria-hidden="true" />
        <span className="photo-booth-strip-rail right-0" aria-hidden="true" />
        <div className="relative z-10 flex items-start justify-between gap-3 border-b border-ink-line px-5 py-3">
          <div>
            <p className="text-[0.65rem] tracking-[0.22em] text-cream-muted uppercase">
              Gallery
            </p>
            <h2 id={titleId} className="mt-1 text-lg font-medium text-cream">
              {artistName}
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
        <div
          data-testid="gallery-roll"
          className="photo-booth-roll relative z-10 min-h-0 flex-1 overflow-x-hidden overflow-y-auto px-5 py-3"
        >
          <p className="mb-3 text-center text-xs tracking-wide text-cream-muted">
            No gallery photos yet
          </p>
          <div className="flex flex-col gap-3">
            {Array.from({ length: EMPTY_FRAMES }, (_, index) => (
              <div
                key={index}
                data-testid="gallery-empty-frame"
                className="photo-booth-frame aspect-[4/5] w-full"
                aria-hidden="true"
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { BookDialog } from "~/components/book-dialog";
import { DamaskBackdrop } from "~/components/damask-backdrop";
import { GalleryDialog } from "~/components/gallery-dialog";
import {
  ArrowRightIcon,
  CalendarIcon,
  CloseIcon,
  ExpandIcon,
  FilmIcon,
  MapPinIcon,
  PhoneIcon,
} from "~/components/icons";

export const Route = createFileRoute("/")({
  component: Home,
});

const MAP_URL =
  "https://www.google.com/maps/search/?api=1&query=354+Dundas+St%2C+Woodstock%2C+Ontario";
const FACEBOOK_URL = "https://www.facebook.com/share/1E68nREBzZ/";

type WorkPiece = {
  src: string;
  alt: string;
  fit: "cover" | "contain";
};

const LUKE_WORK: WorkPiece[] = [
  {
    src: "/work/luke-owl.jpg",
    alt: "Black-and-grey owl tattoo signed L. Lessard",
    fit: "cover",
  },
  {
    src: "/work/luke-koi-coverup.jpg",
    alt: "Koi cover-up before and after signed L. Lessard",
    fit: "contain",
  },
];

const STUDIO_WORK: WorkPiece[] = [
  {
    src: "/work/crowned-lion.jpg",
    alt: "Black-and-grey lion tattoo",
    fit: "cover",
  },
  {
    src: "/work/nothing-is-forever.jpg",
    alt: "Hand tattoo reading Nothing is forever",
    fit: "cover",
  },
];

function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function Home() {
  const headerRef = useRef<HTMLElement>(null);
  const [bookOpen, setBookOpen] = useState(false);
  const [callOpen, setCallOpen] = useState(false);
  const [viewer, setViewer] = useState<WorkPiece | null>(null);
  const [galleryArtist, setGalleryArtist] = useState<string | null>(null);
  const [mascotVisible, setMascotVisible] = useState(false);

  const overlayOpen = bookOpen || viewer !== null || galleryArtist !== null;

  const openBook = useCallback(() => {
    setCallOpen(false);
    setGalleryArtist(null);
    setBookOpen(true);
  }, []);

  const closeBook = useCallback(() => setBookOpen(false), []);
  const closeGallery = useCallback(() => setGalleryArtist(null), []);

  const scrollToTop = useCallback(() => {
    window.scrollTo({
      top: 0,
      behavior: prefersReducedMotion() ? "auto" : "smooth",
    });
  }, []);

  useEffect(() => {
    const header = headerRef.current;
    if (!header) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        setMascotVisible(!entry.isIntersecting);
      },
      { threshold: 0 },
    );
    observer.observe(header);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!viewer) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setViewer(null);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [viewer]);

  return (
    <>
      <DamaskBackdrop />
      <div className="relative z-10 min-h-dvh overflow-x-clip text-cream">
      <div className="home-fold">
      <header ref={headerRef} className="float-header shrink-0">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <a href="#top" className="flex min-w-0 items-center gap-2.5 sm:gap-3">
            <img
              src="/favicon.svg"
              alt=""
              width={36}
              height={36}
              data-testid="header-skull"
              className="h-9 w-9 shrink-0"
            />
            <span className="hidden h-6 w-px bg-gold/45 sm:block" aria-hidden="true" />
            <span className="truncate font-display text-[0.95rem] tracking-[0.18em] text-gold sm:text-lg">
              WOODSTOCK INK
            </span>
          </a>
          <button
            type="button"
            data-testid="header-book"
            onClick={openBook}
            className="inline-flex shrink-0 items-center gap-2 bg-gold px-4 py-2 text-sm font-medium tracking-wide text-ink transition-opacity hover:opacity-90 active:translate-y-px"
          >
            <CalendarIcon className="h-4 w-4" />
            Book
          </button>
        </div>
      </header>

      <section id="top" data-testid="hero" className="hero-fold">
        <video
          className="hero-video absolute inset-0 h-full w-full"
          src="/hero.mp4"
          autoPlay
          muted
          loop
          playsInline
          preload="auto"
          aria-hidden="true"
        />
        <div className="absolute inset-0 bg-scrim" />
        <div className="hero-fold-content mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
          <div className="hero-hologram mx-auto text-center" data-testid="hero-headline">
            <span className="hero-hologram-trim" aria-hidden="true" />
            <span className="hero-hologram-sweep" aria-hidden="true" />
            <h1 className="hero-hologram-copy text-center">
              <span className="hero-hologram-line">
                Quiet machines, serious tattoos,
              </span>
              <span className="hero-hologram-beat">felt less.</span>
            </h1>
          </div>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3" data-testid="hero-actions">
            <button
              type="button"
              data-testid="hero-book"
              onClick={openBook}
              className="inline-flex items-center gap-2 bg-gold px-5 py-3 text-sm font-medium tracking-wide text-ink transition-opacity hover:opacity-90 active:translate-y-px"
            >
              <CalendarIcon className="h-4 w-4" />
              Book now
            </button>
            <div className="relative">
              <button
                type="button"
                data-testid="hero-call"
                aria-expanded={callOpen}
                onClick={() => setCallOpen((open) => !open)}
                className="inline-flex items-center gap-2 border border-cream/40 px-5 py-3 text-sm tracking-wide text-cream transition-colors hover:border-cream hover:bg-ink/40 active:translate-y-px"
              >
                <PhoneIcon className="h-4 w-4" />
                Call
              </button>
              {callOpen ? (
                <div className="absolute right-0 bottom-full z-10 mb-2 flex min-w-56 flex-col border border-ink-line bg-ink-raised/95">
                  <a
                    href="tel:+12269887405"
                    className="inline-flex items-center gap-2 px-4 py-3 text-sm transition-colors hover:bg-ink-soft active:bg-ink-soft"
                  >
                    <PhoneIcon className="h-4 w-4 text-cream-muted" />
                    Luke · 226-988-7405
                  </a>
                  <a
                    href="tel:+12265817014"
                    className="inline-flex items-center gap-2 border-t border-ink-line px-4 py-3 text-sm transition-colors hover:bg-ink-soft active:bg-ink-soft"
                  >
                    <PhoneIcon className="h-4 w-4 text-cream-muted" />
                    Nate · 226-581-7014
                  </a>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </section>
      </div>

      <section id="artists" className="px-4 py-8 sm:px-6 sm:py-10">
        <div className="mx-auto max-w-6xl">
          <div className="float-panel px-4 py-5 sm:px-6">
            <p className="text-center text-xs tracking-[0.22em] text-cream-muted uppercase">
              Artists & Work
            </p>
            <h2 className="mt-2 text-center text-3xl font-medium text-cream">The chairs</h2>
          </div>

          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <article className="float-panel p-4 sm:p-6">
              <h3 className="text-center text-2xl font-medium text-cream">Luke Lessard</h3>
              <div className="mt-3 flex flex-wrap items-center justify-center gap-3">
                <a
                  href="tel:+12269887405"
                  className="inline-flex items-center gap-2 text-cream-muted transition-colors hover:text-cream"
                >
                  <PhoneIcon className="h-4 w-4" />
                  226-988-7405
                </a>
                <button
                  type="button"
                  data-testid="gallery-luke"
                  onClick={() => setGalleryArtist("Luke Lessard")}
                  className="inline-flex items-center gap-2 border border-ink-line px-3 py-2 text-sm tracking-wide text-cream transition-colors hover:border-cream/30 hover:bg-ink-soft active:translate-y-px"
                >
                  <FilmIcon className="h-4 w-4 text-cream-muted" />
                  Gallery
                </button>
              </div>
              <div
                data-testid="luke-work"
                className="mx-auto mt-4 grid w-full grid-cols-2 gap-2.5"
              >
                {LUKE_WORK.map((piece) => (
                  <WorkTile
                    key={piece.src}
                    piece={piece}
                    onOpen={() => setViewer(piece)}
                  />
                ))}
              </div>
            </article>

            <article className="float-panel p-4 sm:p-6">
              <h3 className="text-center text-2xl font-medium text-cream">Nate</h3>
              <div className="mt-3 flex flex-wrap items-center justify-center gap-3">
                <a
                  href="tel:+12265817014"
                  className="inline-flex items-center gap-2 text-cream-muted transition-colors hover:text-cream"
                >
                  <PhoneIcon className="h-4 w-4" />
                  226-581-7014
                </a>
                <button
                  type="button"
                  data-testid="gallery-nate"
                  onClick={() => setGalleryArtist("Nate")}
                  className="inline-flex items-center gap-2 border border-ink-line px-3 py-2 text-sm tracking-wide text-cream transition-colors hover:border-cream/30 hover:bg-ink-soft active:translate-y-px"
                >
                  <FilmIcon className="h-4 w-4 text-cream-muted" />
                  Gallery
                </button>
              </div>
            </article>
          </div>

          <div className="float-panel mt-8 p-4 sm:p-6">
            <h3 className="text-center text-2xl font-medium text-cream">Studio work</h3>
            <div
              data-testid="studio-work"
              className="mx-auto mt-5 grid w-full grid-cols-2 gap-2.5"
            >
              {STUDIO_WORK.map((piece) => (
                <WorkTile
                  key={piece.src}
                  piece={piece}
                  onOpen={() => setViewer(piece)}
                />
              ))}
            </div>
          </div>
        </div>
      </section>

      <section id="visit" className="px-4 py-8 sm:px-6 sm:py-10">
        <div className="float-panel mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-16">
          <p className="text-center text-xs tracking-[0.22em] text-cream-muted uppercase">
            Visit & Request
          </p>
          <h2 className="mt-2 text-center text-3xl font-medium text-cream">Find the shop</h2>
          <p className="mt-4 flex items-center justify-center gap-2.5 text-center text-lg">
            <MapPinIcon className="h-5 w-5 shrink-0 text-cream-muted" />
            <span>354 Dundas St, Woodstock, Ontario</span>
          </p>
          <div className="mt-5 flex items-center justify-center gap-3">
            <a
              href={MAP_URL}
              target="_blank"
              rel="noreferrer"
              data-testid="map-link"
              aria-label="Open in Google Maps"
              title="Open in Google Maps"
              className="icon-brand-button icon-brand-button-interactive"
            >
              <img
                src="/google-maps.svg"
                alt=""
                width={22}
                height={32}
                className="h-8 w-auto"
              />
            </a>
            <a
              href={FACEBOOK_URL}
              target="_blank"
              rel="noreferrer"
              data-testid="facebook-link"
              aria-label="Woodstock Ink on Facebook"
              title="Woodstock Ink on Facebook"
              className="icon-brand-button icon-brand-button-interactive"
            >
              <img
                src="/facebook.svg"
                alt=""
                width={32}
                height={32}
                className="h-8 w-8"
              />
            </a>
          </div>
          <div className="mt-8 grid gap-3 sm:grid-cols-2">
            <a
              href="tel:+12269887405"
              className="action-row action-row-interactive action-row-interactive-arrow relative flex flex-col items-center justify-center text-center"
            >
              <span className="block text-xs tracking-[0.18em] text-cream-muted uppercase">
                Luke Lessard
              </span>
              <span className="mt-1 inline-flex items-center justify-center gap-2 text-lg">
                <PhoneIcon className="h-5 w-5 text-cream-muted" />
                226-988-7405
              </span>
              <ArrowRightIcon className="action-arrow absolute top-1/2 right-4 h-4 w-4 -translate-y-1/2" />
            </a>
            <a
              href="tel:+12265817014"
              className="action-row action-row-interactive action-row-interactive-arrow relative flex flex-col items-center justify-center text-center"
            >
              <span className="block text-xs tracking-[0.18em] text-cream-muted uppercase">
                Nate
              </span>
              <span className="mt-1 inline-flex items-center justify-center gap-2 text-lg">
                <PhoneIcon className="h-5 w-5 text-cream-muted" />
                226-581-7014
              </span>
              <ArrowRightIcon className="action-arrow absolute top-1/2 right-4 h-4 w-4 -translate-y-1/2" />
            </a>
          </div>
          <div className="mt-8 flex justify-center">
            <button
              type="button"
              data-testid="visit-book"
              onClick={openBook}
              className="inline-flex items-center gap-2 bg-gold px-5 py-3 text-sm font-medium tracking-wide text-ink transition-opacity hover:opacity-90 active:translate-y-px"
            >
              <CalendarIcon className="h-4 w-4" />
              Book
            </button>
          </div>
        </div>
      </section>

      <footer className="px-4 pb-8 text-center text-sm text-cream-muted sm:px-6">
        <div className="float-footer mx-auto flex max-w-6xl flex-col items-center gap-2 px-4 py-8 sm:px-6">
          <p className="font-display tracking-[0.16em] text-gold">WOODSTOCK INK</p>
          <p>354 Dundas St, Woodstock, Ontario</p>
        </div>
      </footer>
      </div>

      {mascotVisible && !overlayOpen ? (
        <button
          type="button"
          data-testid="skull-mascot"
          aria-label="Back to top"
          onClick={scrollToTop}
          className="fixed top-3 left-4 z-40 inline-flex h-12 w-12 items-center justify-center opacity-20 transition-opacity duration-200 hover:opacity-80 focus-visible:opacity-90 motion-reduce:transition-none"
        >
          <img
            src="/favicon.svg"
            alt=""
            width={36}
            height={36}
            className="h-9 w-9"
          />
        </button>
      ) : null}

      <BookDialog open={bookOpen} onClose={closeBook} />
      <GalleryDialog artistName={galleryArtist} onClose={closeGallery} />

      {viewer ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/90 p-4"
          role="dialog"
          aria-modal="true"
          aria-label={viewer.alt}
          data-testid="photo-viewer"
          onClick={() => setViewer(null)}
        >
          <figure
            className="max-h-[92dvh] w-full max-w-3xl"
            onClick={(event) => event.stopPropagation()}
          >
            <img
              src={viewer.src}
              alt={viewer.alt}
              className="mx-auto max-h-[80dvh] w-auto max-w-full object-contain"
            />
            <figcaption className="mt-3 flex items-center justify-end">
              <button
                type="button"
                onClick={() => setViewer(null)}
                className="inline-flex items-center gap-2 border border-ink-line px-3 py-1 text-cream transition-colors hover:border-cream/30 hover:bg-ink-soft active:translate-y-px"
              >
                <CloseIcon className="h-4 w-4" />
                Close
              </button>
            </figcaption>
          </figure>
        </div>
      ) : null}
    </>
  );
}

function WorkTile({
  piece,
  onOpen,
}: {
  piece: WorkPiece;
  onOpen: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onOpen}
      data-testid="work-photo"
      className="group overflow-hidden border border-ink-line bg-ink/90 text-left transition-colors hover:border-cream/30 active:translate-y-px"
    >
      <span className="relative block">
        <img
          src={piece.src}
          alt={piece.alt}
          className={
            piece.fit === "contain"
              ? "aspect-[4/5] w-full bg-ink object-contain"
              : "aspect-[4/5] w-full object-cover"
          }
        />
        <span className="absolute top-1.5 right-1.5 inline-flex h-7 w-7 items-center justify-center border border-ink-line bg-ink/80 text-cream opacity-90 transition-opacity group-hover:opacity-100">
          <ExpandIcon className="h-3.5 w-3.5" />
        </span>
      </span>
    </button>
  );
}

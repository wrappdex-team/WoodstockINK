import { useEffect, useRef } from "react";

const PARALLAX_RATE = 0.26;
const TILE_ASPECT = 971 / 960;

export function DamaskBackdrop() {
  const layerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const layer = layerRef.current;
    if (!layer) return;

    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let tileHeight = 1;

    const measure = () => {
      tileHeight = Math.max(1, layer.clientWidth * TILE_ASPECT);
      layer.style.setProperty("--damask-tile-height", `${tileHeight}px`);
    };

    const apply = () => {
      frame = 0;
      if (motion.matches) {
        layer.style.transform = "translate3d(0, 0, 0)";
        return;
      }
      const shift = -((window.scrollY * PARALLAX_RATE) % tileHeight);
      layer.style.transform = `translate3d(0, ${shift}px, 0)`;
    };

    const requestApply = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(apply);
    };

    const onResize = () => {
      measure();
      requestApply();
    };

    measure();
    apply();
    window.addEventListener("scroll", requestApply, { passive: true });
    window.addEventListener("resize", onResize);
    motion.addEventListener("change", requestApply);

    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", requestApply);
      window.removeEventListener("resize", onResize);
      motion.removeEventListener("change", requestApply);
    };
  }, []);

  return (
    <div
      className="damask-backdrop pointer-events-none fixed inset-0 z-0"
      data-testid="damask-backdrop"
      aria-hidden="true"
    >
      <div
        ref={layerRef}
        className="damask-backdrop-layer"
        data-testid="damask-layer"
      />
      <div className="damask-backdrop-scrim" />
    </div>
  );
}

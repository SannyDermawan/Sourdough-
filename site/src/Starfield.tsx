import { useEffect, useRef } from 'react';

/** The night sky, painted by scripts/make-sky.py: a tall version for phones, a wide one in two sizes for larger screens. */
export function Sky({ className, priority }: { className: string; priority?: boolean }) {
  return (
    <picture>
      <source media="(max-width: 767px)" srcSet="/sky-phone.webp" />
      <img
        src="/sky-2400.webp"
        srcSet="/sky-1280.webp 1280w, /sky-2400.webp 2400w"
        sizes="100vw"
        alt=""
        decoding="async"
        fetchPriority={priority ? 'high' : undefined}
        className={className}
      />
    </picture>
  );
}

/**
 * The same sky sits behind the whole page, dimmed so sections stay easy to read.
 * It drifts a little on scroll for depth and stands still when reduced motion is on.
 */
export function Starfield() {
  const layers = useRef<HTMLDivElement>(null!);

  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let frame = 0;
    const scroll = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        layers.current.style.setProperty('--drift', `${Math.min(scrollY, 4000)}`);
      });
    };
    addEventListener('scroll', scroll, { passive: true });
    return () => {
      removeEventListener('scroll', scroll);
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <div ref={layers} aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-page">
      <Sky className="drift-1 absolute inset-0 size-full object-cover opacity-45" />
      <div className="absolute inset-0 bg-linear-to-b from-page/40 via-page/60 to-page/80" />
      <div className="drift-2 absolute inset-0">
        <div className="twinkle twinkle-a" />
      </div>
      <div className="drift-3 absolute inset-0">
        <div className="twinkle twinkle-b" />
      </div>
    </div>
  );
}

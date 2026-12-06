import { useCallback, useEffect, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { api } from "../api/client.js";

const AUTO_SLIDE_MS = 5000;

export default function HeroBanner() {
  const [slides, setSlides] = useState([]);
  const [index, setIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [isPaused, setIsPaused] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [hasFocus, setHasFocus] = useState(false);
  const reduceMotion = useReducedMotion();
  const timerRef = useRef(null);

  useEffect(() => {
    let active = true;
    api
      .get("/api/banner")
      .then(({ data }) => {
        if (active) setSlides(Array.isArray(data?.items) ? data.items : []);
      })
      .catch(() => {
        // No fallback content here — an empty banner just doesn't render.
      })
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  const goTo = useCallback(
    (next) => {
      const len = slides.length;
      setIndex(len === 0 ? 0 : ((next % len) + len) % len);
    },
    [slides.length],
  );

  const goNext = useCallback(() => goTo(index + 1), [goTo, index]);
  const goPrev = useCallback(() => goTo(index - 1), [goTo, index]);

  // Auto-slide, restarting the timer whenever the index changes (manual or
  // automatic) so a click doesn't get instantly overridden by a pending tick.
  useEffect(() => {
    if (slides.length <= 1 || isPaused || isHovered || hasFocus || reduceMotion) return undefined;
    timerRef.current = setTimeout(() => goTo(index + 1), AUTO_SLIDE_MS);
    return () => clearTimeout(timerRef.current);
  }, [index, slides.length, goTo, isPaused, isHovered, hasFocus, reduceMotion]);

  if (loading || slides.length === 0) return null;

  return (
    <section
      role="region"
      aria-label="Featured wedding moments"
      aria-roledescription="carousel"
      data-navbar-theme="dark"
      data-camera-frame="reel"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onFocusCapture={() => setHasFocus(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setHasFocus(false);
      }}
      className="relative h-[70vh] w-full overflow-hidden bg-black sm:h-[85vh]"
    >
      {slides.map((slide, i) => (
        <div
          key={slide._id || `${slide.src}-${i}`}
          role="group"
          aria-roledescription="slide"
          aria-label={`${i + 1} of ${slides.length}`}
          aria-hidden={i !== index}
          className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${
            i === index ? "opacity-100" : "pointer-events-none opacity-0"
          }`}
        >
          <img
            src={slide.src}
            alt={slide.alt || "Wedding Bingo"}
            data-camera-image="zoom"
            className="h-full w-full object-cover"
            loading={i === 0 ? "eager" : "lazy"}
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-black/30" />
        </div>
      ))}

      {slides.length > 1 && (
        <>
          <button
            type="button"
            onClick={goPrev}
            aria-label="Previous slide"
            className="absolute left-3 top-1/2 z-10 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/30 bg-black/30 text-white backdrop-blur-sm transition hover:bg-white/20 sm:left-6"
          >
            <ChevronLeft size={20} />
          </button>
          <button
            type="button"
            onClick={goNext}
            aria-label="Next slide"
            className="absolute right-3 top-1/2 z-10 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/30 bg-black/30 text-white backdrop-blur-sm transition hover:bg-white/20 sm:right-6"
          >
            <ChevronRight size={20} />
          </button>

          <div className="absolute bottom-6 left-1/2 z-10 flex -translate-x-1/2 items-center gap-4 rounded-full border border-white/15 bg-black/30 px-4 py-2.5 backdrop-blur-md">
            <button
              type="button"
              onClick={() => setIsPaused((paused) => !paused)}
              aria-label={isPaused ? "Resume slideshow" : "Pause slideshow"}
              aria-pressed={isPaused}
              className="grid size-7 place-items-center rounded-full text-white/80 transition-colors hover:bg-white/10 hover:text-white"
            >
              {isPaused ? <Play size={12} fill="currentColor" /> : <Pause size={12} />}
            </button>
            <div className="flex items-center gap-2" aria-label="Choose a slide">
              {slides.map((slide, i) => (
                <button
                  key={slide._id || `${slide.src}-${i}`}
                  type="button"
                  onClick={() => goTo(i)}
                  aria-label={`Go to slide ${i + 1}`}
                  aria-current={i === index ? "true" : undefined}
                  className={`h-1.5 rounded-full transition-all ${
                    i === index ? "w-7 bg-[#EAD9A7]" : "w-1.5 bg-white/40 hover:bg-white/70"
                  }`}
                />
              ))}
            </div>
          </div>
        </>
      )}
    </section>
  );
}

import { useCallback, useEffect, useState, useRef } from "react";
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  X,
} from "lucide-react";
import { Link } from "react-router-dom";
// eslint-disable-next-line no-unused-vars
import { motion } from "framer-motion";
import { api } from "../api/client.js";

// Fallback shown only if the API hasn't been populated yet / is unreachable,
// so the section never renders completely empty during first setup.
const decodeUrl = (encodedUrl) => {
  try {
    return window.atob(encodedUrl);
  } catch {
    return "";
  }
};

const fallbackItems = [
  {
    url: "aHR0cHM6Ly9yYWNobmFuaXJhbmphbi5jb20vd3AtY29udGVudC91cGxvYWRzLzIwMjYvMDEvVG9wLURlc3RpbmF0aW9uLVdlZGRpbmctUGhvdG9ncmFwaGVyLWluLUluZGlhLUludGVybmF0aW9uYWwtMS53ZWJw",
    alt: "Destination wedding couple portrait",
    caption:
      "Destination wedding photography, capturing the feeling of every celebration.",
  },
  {
    url: "aHR0cHM6Ly9yYWNobmFuaXJhbmphbi5jb20vd3AtY29udGVudC91cGxvYWRzLzIwMjUvMDEvcmFjaG5hLW5pcmFuamFuLXNsaWRlLTA3LndlYnA=",
    alt: "Joyful wedding ceremony moment",
    caption: "Candid wedding moments filled with joy, movement, and emotion.",
  },
  {
    url: "aHR0cHM6Ly9yYWNobmFuaXJhbmphbi5jb20vd3AtY29udGVudC91cGxvYWRzLzIwMjUvMDEvcmFjaG5hLW5pcmFuamFuLWJhbm5lci0wOC53ZWJw",
    alt: "Elegant wedding portrait",
    caption: "Elegant portraits made personal through natural connection.",
  },
  {
    url: "aHR0cHM6Ly9yYWNobmFuaXJhbmphbi5jb20vd3AtY29udGVudC91cGxvYWRzLzIwMjUvMDEvcmFjaG5hLW5pcmFuamFuLXNsaWRlLTAxLndlYnA=",
    alt: "Traditional Indian wedding ceremony",
    caption: "Tradition, colour, and the little in-between moments.",
  },
];

// Normalizes both the live API shape ({ src, type, thumbnail, alt, caption })
// and the base64-encoded fallback shape into one shape the grid renders.
const normalizeItems = (apiItems) => {
  if (Array.isArray(apiItems) && apiItems.length > 0) {
    return apiItems.map((item) => ({
      id: item._id,
      type: item.type === "video" ? "video" : "image",
      src: item.src,
      thumbnail: item.thumbnail || item.src,
      alt: item.alt || item.title || "Wedding Bingo glimpse",
      caption: item.caption || item.title || "",
    }));
  }
  return fallbackItems.map((item, index) => ({
    id: `fallback-${index}`,
    type: "image",
    src: decodeUrl(item.url),
    thumbnail: decodeUrl(item.url),
    alt: item.alt,
    caption: item.caption,
  }));
};

function AnimatedPortfolioCard({ item, index, onClick }) {
  const [isVisible, setIsVisible] = useState(false);
  const [isColored, setIsColored] = useState(false);
  const cardRef = useRef(null);

  useEffect(() => {
    // Entrance Animation Observer
    const entranceObserver = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          entranceObserver.unobserve(entry.target);
        }
      },
      { threshold: 0.1, rootMargin: "0px 0px -50px 0px" }
    );

    // Color Reveal Observer - Applies ONLY on screens smaller than lg (1024px)
    const colorObserver = new IntersectionObserver(
      ([entry]) => {
        const isMobileDevice = window.innerWidth < 1024;
        if (isMobileDevice) {
          setIsColored(entry.isIntersecting);
        } else {
          setIsColored(true); // Desktop remains colored
        }
      },
      { threshold: 0.2, rootMargin: "-30% 0px -30% 0px" }
    );

    if (cardRef.current) {
      entranceObserver.observe(cardRef.current);
      colorObserver.observe(cardRef.current);
    }

    return () => {
      entranceObserver.disconnect();
      colorObserver.disconnect();
    };
  }, []);

  return (
    <button
      ref={cardRef}
      type="button"
      onClick={onClick}
      style={{
        transitionDelay: `${(index % 4) * 75}ms`,
        transitionTimingFunction: "cubic-bezier(0.22, 1, 0.36, 1)",
      }}
      className={`portfolio-frame group relative mb-4 block w-full overflow-hidden break-inside-avoid rounded-[1.25rem] border border-white/10 bg-[#11100e] text-left shadow-[0_20px_70px_rgba(0,0,0,.15)] transition-all duration-700 hover:-translate-y-2 hover:border-[#EAD9A7]/40 hover:shadow-[0_28px_80px_rgba(0,0,0,.5)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#EAD9A7] ${
        isVisible ? "translate-y-0 scale-100 opacity-100" : "translate-y-14 scale-[.96] rotate-1 opacity-0"
      }`}
      aria-label={`Open ${item.alt}`}
    >
      <div className="relative isolate">
        {item.type === "video" ? (
          <video
            src={item.src}
            muted
            playsInline
            preload="metadata"
            className={`portfolio-frame__image block h-auto w-full transition-all duration-1000 ease-out ${
              isColored ? "grayscale-0 contrast-100" : "grayscale-[18%] contrast-110 lg:grayscale-0 lg:contrast-100"
            }`}
          />
        ) : (
          <img
            src={item.thumbnail}
            alt={item.alt}
            className={`portfolio-frame__image block h-auto w-full transition-all duration-1000 ease-out ${
              isColored ? "grayscale-0 contrast-100" : "grayscale-[18%] contrast-110 lg:grayscale-0 lg:contrast-100"
            }`}
            loading="lazy"
          />
        )}
        <span className="portfolio-frame__number" aria-hidden="true">
          WB / {String(index + 1).padStart(2, "0")}
        </span>
        {item.type === "video" && (
          <span className="absolute right-4 top-4 z-10 grid size-10 place-items-center rounded-full border border-white/50 bg-black/40 text-white backdrop-blur-md">
            <svg viewBox="0 0 24 24" width="13" height="13" fill="currentColor">
              <path d="M8 5v14l11-7z" />
            </svg>
          </span>
        )}
        <div className="portfolio-frame__overlay">
          <div className="flex items-end justify-between gap-4">
            <div className="min-w-0">
              <p className="mb-2 text-[7px] font-semibold uppercase tracking-[0.3em] text-[#EAD9A7]">A moment, kept</p>
              <p className="max-w-sm font-serif text-lg italic leading-tight text-white sm:text-2xl">
                {item.caption || item.alt}
              </p>
            </div>
            <span className="portfolio-frame__open" aria-hidden="true">
              <ArrowUpRight size={17} />
            </span>
          </div>
        </div>
      </div>
    </button>
  );
}

export default function HomePortfolio() {
  const [portfolioItems, setPortfolioItems] = useState(() => normalizeItems([]));
  const [selectedIndex, setSelectedIndex] = useState(null);
  const selectedItem =
    selectedIndex === null ? null : portfolioItems[selectedIndex];

  useEffect(() => {
    let active = true;
    api
      .get("/api/glimpse")
      .then(({ data }) => {
        if (active) setPortfolioItems(normalizeItems(data?.items));
      })
      .catch(() => {
        // Keep the fallback grid on any network/API error.
      });
    return () => {
      active = false;
    };
  }, []);

  const closeLightbox = useCallback(() => setSelectedIndex(null), []);
  const showPrevious = useCallback(() => {
    setSelectedIndex((current) =>
      current === null
        ? 0
        : (current - 1 + portfolioItems.length) % portfolioItems.length,
    );
  }, [portfolioItems.length]);
  const showNext = useCallback(() => {
    setSelectedIndex((current) =>
      current === null ? 0 : (current + 1) % portfolioItems.length,
    );
  }, [portfolioItems.length]);

  useEffect(() => {
    if (selectedIndex === null) return undefined;
    const onKeyDown = (event) => {
      if (event.key === "Escape") closeLightbox();
      if (event.key === "ArrowLeft") showPrevious();
      if (event.key === "ArrowRight") showNext();
    };
    document.addEventListener("keydown", onKeyDown);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = "";
    };
  }, [closeLightbox, selectedIndex, showNext, showPrevious]);

  return (
    <section
      id="portfolio"
      data-navbar-theme="dark"
      className="relative overflow-hidden bg-[#090908] px-5 py-24 text-white sm:px-8 sm:py-32 lg:py-40"
    >
      <div aria-hidden="true" className="pointer-events-none absolute -right-60 top-20 size-[38rem] rounded-full border border-[#EAD9A7]/[.07]" />
      <div aria-hidden="true" className="pointer-events-none absolute -right-28 top-52 size-[26rem] rounded-full border border-[#EAD9A7]/[.06]" />
      <div className="relative z-10 mx-auto max-w-[1500px]">
        <motion.header
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.35 }}
          transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
          className="mb-12 grid gap-7 md:mb-16 md:grid-cols-[1.2fr_.8fr] md:items-end lg:mb-20"
        >
          <div>
            <p className="mb-5 inline-flex items-center gap-3 text-[8px] font-semibold uppercase tracking-[0.38em] text-[#EAD9A7]/75 sm:text-[9px]">
              <span className="h-px w-8 bg-[#EAD9A7]/70" />
              The Wedding Bingo archive / 001—∞
            </p>
            <h2 className="max-w-4xl font-serif text-5xl font-light leading-[0.92] tracking-[-0.055em] sm:text-6xl md:text-7xl lg:text-[6.4rem]">
              The magic lives
              <span className="block pl-5 italic text-[#EAD9A7] sm:pl-12">between.</span>
            </h2>
          </div>
          <div className="flex flex-col gap-5 md:items-end md:pb-2 md:text-right">
            <p className="max-w-md text-sm font-light leading-7 text-white/55 sm:text-base">
              The breath before the vows. The laugh that breaks the pose. The feeling you can still hear when you look back.
            </p>
            <span className="inline-flex items-center gap-2 text-[8px] font-semibold uppercase tracking-[0.28em] text-[#EAD9A7]/65">
              <span className="size-1.5 rounded-full bg-[#EAD9A7] shadow-[0_0_14px_rgba(234,217,167,.75)]" />
              Real life, beautifully kept
            </span>
          </div>
        </motion.header>

        {/* Each frame keeps its natural shape, like a living contact sheet. */}
        <div className="columns-2 gap-2 sm:gap-4 lg:columns-3">
          {portfolioItems.map((item, index) => (
            <AnimatedPortfolioCard
              key={item.id}
              item={item}
              index={index}
              onClick={() => setSelectedIndex(index)}
            />
          ))}
        </div>

        <div className="mt-11 flex flex-col gap-5 border-t border-white/10 pt-6 sm:mt-14 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[8px] font-medium uppercase tracking-[0.3em] text-white/40 sm:text-[9px]">
            Small moments. Immense meaning.
          </p>
          <Link
            to="/gallery"
            className="group inline-flex w-fit items-center gap-4 rounded-full border border-white/20 py-3 pl-5 pr-3 text-[9px] font-semibold uppercase tracking-[0.23em] text-white/80 transition-all duration-500 hover:border-[#EAD9A7]/70 hover:bg-[#EAD9A7]/[.06] hover:text-[#EAD9A7]"
          >
            Explore the full archive
            <span className="grid size-8 place-items-center rounded-full bg-[#EAD9A7] text-black transition-transform duration-500 group-hover:rotate-45">
              <ArrowUpRight size={15} />
            </span>
          </Link>
        </div>
      </div>

      {selectedItem && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/95 p-4 backdrop-blur-md sm:p-8"
          role="dialog"
          aria-modal="true"
          aria-label="Portfolio image viewer"
          onClick={closeLightbox}
        >
          <button
            type="button"
            onClick={closeLightbox}
            className="absolute right-5 top-5 z-10 flex h-10 w-10 items-center justify-center rounded-full border border-white/30 text-white transition hover:bg-white/20"
            aria-label="Close image viewer"
          >
            <X size={20} />
          </button>
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              showPrevious();
            }}
            className="absolute left-3 top-1/2 z-10 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/30 text-white transition hover:bg-white/20 sm:left-8"
            aria-label="Previous image"
          >
            <ChevronLeft size={22} />
          </button>
          <figure
            className="flex max-h-full max-w-6xl flex-col items-center"
            onClick={(event) => event.stopPropagation()}
          >
            {selectedItem.type === "video" ? (
              <video
                src={selectedItem.src}
                poster={selectedItem.thumbnail}
                className="max-h-[80vh] max-w-full object-contain shadow-2xl"
                controls
                autoPlay
              />
            ) : (
              <img
                src={selectedItem.src}
                alt={selectedItem.alt}
                className="max-h-[80vh] max-w-full object-contain shadow-2xl"
              />
            )}
            <figcaption className="mt-5 max-w-xl text-center text-xs leading-5 text-zinc-300">
              {selectedItem.caption}
            </figcaption>
          </figure>
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              showNext();
            }}
            className="absolute right-3 top-1/2 z-10 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/30 text-white transition hover:bg-white/20 sm:right-8"
            aria-label="Next image"
          >
            <ChevronRight size={22} />
          </button>
        </div>
      )}
    </section>
  );
}
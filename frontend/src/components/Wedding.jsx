import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowUpRight, ChevronLeft, ChevronRight, X } from "lucide-react";
import { Link } from "react-router-dom";
import { api } from "../api/client.js";
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from "framer-motion";

// Category metadata (routing, headings) stays fixed in code — only the
// photos + captions inside each category are admin-editable via
// /api/home-content. These are the fallback photos shown until that loads.
const CATEGORY_META = [
  { id: "wedding", key: "wedding", title: "Wedding", firstLetter: "W", restTitle: "edding", linkTo: "/wedding" },
  { id: "pre-wedding", key: "preWedding", title: "Pre-Wedding", firstLetter: "P", restTitle: "re-Wedding", linkTo: "/pre-wedding" },
  { id: "film", key: "film", title: "Film", firstLetter: "F", restTitle: "ilm", linkTo: "/films" },
];

const DEFAULT_CATEGORY_ITEMS = {
  wedding: [
    {
      image: "https://rachnaniranjan.com/wp-content/uploads/2026/01/Top-Destination-Wedding-Photographer-in-India-International-1.webp",
      alt: "Destination wedding couple portrait",
      caption: "Destination wedding photography, capturing the feeling of every celebration.",
    },
    {
      image: "https://rachnaniranjan.com/wp-content/uploads/2025/01/rachna-niranjan-slide-07.webp",
      alt: "Joyful wedding ceremony moment",
      caption: "Candid wedding moments filled with joy, movement, and emotion.",
    },
  ],
  preWedding: [
    {
      image: "https://rachnaniranjan.com/wp-content/uploads/2025/01/rachna-niranjan-banner-08.webp",
      alt: "Pre-wedding romantic portrait",
      caption: "Timeless pre-wedding frames set against stunning natural landscapes.",
    },
    {
      image: "https://rachnaniranjan.com/wp-content/uploads/2025/01/rachna-niranjan-slide-01.webp",
      alt: "Candid pre-wedding shoot",
      caption: "Intimate and effortless moments shared before the big day.",
    },
  ],
  film: [
    {
      image: "https://rachnaniranjan.com/wp-content/uploads/2025/01/rachna-niranjan-slide-04.webp",
      alt: "Cinematic wedding film frame",
      caption: "Cinematic wedding films brought to life with emotion and atmosphere.",
    },
    {
      image: "https://rachnaniranjan.com/wp-content/uploads/2025/01/rachna-niranjan-slide-05.webp",
      alt: "Storytelling wedding video detail",
      caption: "Documentary-style wedding films preserving your rarest memories.",
    },
  ],
};

const buildCategoriesData = (categoryItems) =>
  CATEGORY_META.map((meta) => ({
    ...meta,
    items: (categoryItems[meta.key]?.length ? categoryItems[meta.key] : DEFAULT_CATEGORY_ITEMS[meta.key]).map(
      (item, i) => ({
        uid: `${meta.id}-${i}`,
        url: item.image,
        alt: item.alt,
        caption: item.caption,
      }),
    ),
  }));

const EASE = [0.22, 1, 0.36, 1];
const pad = (n) => String(n).padStart(2, "0");

// Chapters are pure white / pure black sheets stacked over each other.


// true below the Tailwind `md` breakpoint (768px)
function useIsMobile() {
  const [mobile, setMobile] = useState(
    typeof window !== "undefined" && window.matchMedia("(max-width: 767px)").matches,
  );
  useEffect(() => {
    // Initial state already reads the viewport; observe later changes only.
    const mq = window.matchMedia("(max-width: 767px)");
    const onChange = (e) => setMobile(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);
  return mobile;
}

/* ------------------------------------------------------------------ */
/*  Backdrop: faint editorial column lines across the whole page        */
/* ------------------------------------------------------------------ */

function Backdrop({ dark }) {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 px-4 md:px-10">
      <div
        className={`mx-auto grid h-full max-w-6xl grid-cols-3 border-x transition-colors duration-700 ${
          dark ? "divide-x divide-white/10 border-white/10" : "divide-x divide-black/10 border-black/10"
        }`}
      >
        <span />
        <span />
        <span />
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Expanding photo panel                                              */
/* ------------------------------------------------------------------ */

function Panel({ item, index, active, reduce, dark, mobile, progress, onActivate, onOpen }) {
  // on phones every card is its own little drum face: it tips in from below,
  // lies flat in the middle of the screen, then tips away upward
  const pRef = useRef(null);
  const { scrollYProgress: own } = useScroll({ target: pRef, offset: ["start end", "end start"] });
  const tiltOn = mobile && !reduce;
  const tilt = useTransform(own, [0, 0.35, 0.65, 1], tiltOn ? [-42, 0, 0, 42] : [0, 0, 0, 0]);
  const pScale = useTransform(own, [0, 0.35, 0.65, 1], tiltOn ? [0.88, 1, 1, 0.88] : [1, 1, 1, 1]);

  const handleClick = () => {
    if (active) onOpen();
    else onActivate();
  };

  // photo drifts inside its frame as you scroll; neighbours move in opposite directions
  const imgY = useTransform(
    progress,
    [0, 1],
    reduce ? ["0%", "0%"] : index % 2 === 0 ? ["-9%", "9%"] : ["9%", "-9%"],
  );

  return (
    <motion.button
      ref={pRef}
      style={{ rotateX: tilt, scale: pScale, transformPerspective: 700 }}
      type="button"
      data-camera-focus
      aria-label={active ? `Open ${item.alt}` : `Preview ${item.alt}`}
      onClick={handleClick}
      onPointerEnter={(e) => e.pointerType === "mouse" && onActivate()}
      initial={reduce ? false : { opacity: 0, y: 40 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      animate={{ flexGrow: active ? 3.2 : 1 }}
      transition={{
        flexGrow: { type: "spring", stiffness: 170, damping: 26 },
        opacity: { duration: 0.8, delay: index * 0.12 },
        y: { duration: 0.9, delay: index * 0.12, ease: EASE },
      }}
      className={`group relative min-h-0 min-w-0 basis-0 overflow-hidden rounded-[1.4rem] text-left transition-colors duration-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-4 md:rounded-[1.8rem] ${
        dark
          ? "bg-neutral-800 focus-visible:ring-white focus-visible:ring-offset-black"
          : "bg-neutral-300 focus-visible:ring-black focus-visible:ring-offset-white"
      }`}
    >
      <motion.div style={{ y: imgY }} className="absolute inset-x-0 -inset-y-[12%]">
        <img
          src={item.url}
          alt={item.alt}
          data-camera-image="pan"
          loading="lazy"
          draggable={false}
          className={`h-full w-full object-cover transition-all duration-[900ms] ease-out ${
            active ? "scale-100 grayscale-0" : "scale-110 grayscale"
          }`}
        />
      </motion.div>

      {/* tint + gradient */}
      <div
        className={`pointer-events-none absolute inset-0 transition-opacity duration-700 ${
          active ? "opacity-100" : "opacity-60"
        } bg-gradient-to-t from-black/75 via-black/10 to-black/20`}
      />

      {/* collapsed label */}
      <span
        className={`pointer-events-none absolute bottom-5 left-5 flex items-center gap-3 font-mono text-[10px] uppercase tracking-[0.3em] text-white transition-opacity duration-500 md:[writing-mode:vertical-rl] md:rotate-180 ${
          active ? "opacity-0" : "opacity-90"
        }`}
      >
        <span>{pad(index + 1)}</span>
        <span className="h-px w-6 bg-white/70 md:h-6 md:w-px" />
        <span className="max-w-[10rem] truncate md:max-w-[14rem]">{item.alt}</span>
      </span>

      {/* active content */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 p-4 md:p-6">
        <motion.div
          animate={{ opacity: active ? 1 : 0, y: active ? 0 : 24 }}
          transition={{ duration: 0.6, ease: EASE, delay: active ? 0.15 : 0 }}
        >
          <span
            className="block font-serif text-5xl italic leading-none text-transparent md:text-7xl"
            style={{ WebkitTextStroke: "1px rgba(255,255,255,0.75)" }}
          >
            {pad(index + 1)}
          </span>
          <p className="mt-3 max-w-md font-serif text-base italic leading-6 text-white md:text-lg md:leading-7">
            {item.caption}
          </p>
          <span className="mt-4 inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-[10px] font-bold uppercase tracking-[0.25em] text-black">
            View frame
            <ArrowUpRight size={13} />
          </span>
        </motion.div>
      </div>
    </motion.button>
  );
}

/* ------------------------------------------------------------------ */
/*  Chapter (one category) — no box, it just floats on the backdrop     */
/* ------------------------------------------------------------------ */

function Chapter({ category, index, total, reduce, dark, onOpen }) {
  const ref = useRef(null);
  const [active, setActive] = useState(0);

  // 0 → section below the screen, 0.5 → centred, 1 → gone above
  const { scrollYProgress: pageProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });

  // "rolling drum": the whole chapter tips in from below, lies flat, then tips away upward.
  // On phones the tilt is stronger and more continuous so it keeps rolling while you read.
  const mobile = useIsMobile();
  const k = mobile ? 1.6 : 1; // parallax distance multiplier
  const stops = mobile ? [0, 0.25, 0.5, 0.75, 1] : [0, 0.3, 0.62, 1];
  const opStops = mobile ? stops : [0, 0.22, 0.72, 1];
  const rotVals = mobile ? [-70, -16, 0, 16, 70] : [-62, 0, 0, 62];
  const scaleVals = mobile ? [0.8, 0.96, 1, 0.96, 0.8] : [0.88, 1, 1, 0.88];
  const opVals = mobile ? [0.05, 0.8, 1, 0.8, 0.05] : [0.05, 1, 1, 0.05];
  const drumRotate = useTransform(pageProgress, stops, reduce ? stops.map(() => 0) : rotVals);
  const drumOpacity = useTransform(pageProgress, opStops, reduce ? opStops.map(() => 1) : opVals);
  const drumScale = useTransform(pageProgress, stops, reduce ? stops.map(() => 1) : scaleVals);

  // continuous parallax layers
  const numX = useTransform(pageProgress, [0, 1], reduce ? ["0%", "0%"] : ["22%", "-22%"]);
  const numY = useTransform(pageProgress, [0, 1], reduce ? [0, 0] : [90 * k, -90 * k]);
  const headY = useTransform(pageProgress, [0, 1], reduce ? [0, 0] : [40 * k, -40 * k]);
  const metaY = useTransform(pageProgress, [0, 1], reduce ? [0, 0] : [70, -70]);
  const panelsY = useTransform(pageProgress, [0, 1], reduce ? [0, 0] : [26 * k, -26 * k]);

  const stroke = dark ? "rgba(255,255,255,0.2)" : "rgba(0,0,0,0.14)";
  const muted = dark ? "text-white/50" : "text-neutral-500";
  const faint = dark ? "text-white/30" : "text-neutral-400";
  const rule = dark ? "bg-white/70" : "bg-black/70";

  return (
    <section
      ref={ref}
      id={category.id}
      data-navbar-theme={dark ? "dark" : "light"}
      className="relative z-10 px-4 py-8 md:px-10 md:py-12"
    >
      <motion.div
        style={{
          rotateX: drumRotate,
          opacity: drumOpacity,
          scale: drumScale,
          transformPerspective: mobile ? 800 : 1400,
          transformOrigin: "50% 50%",
        }}
        className="mx-auto max-w-6xl [will-change:transform]"
      >
        {/* header */}
        <div className="relative mb-5 flex items-end justify-between gap-6 md:mb-7">
          {/* huge outlined chapter number (drifts diagonally) */}
          <motion.span
            aria-hidden="true"
            style={{ x: numX, y: numY, WebkitTextStroke: `1px ${stroke}` }}
            className="pointer-events-none absolute -top-3 right-0 select-none font-serif text-[30vw] italic leading-none text-transparent md:-top-8 md:text-[16vw]"
          >
            {pad(index + 1)}
          </motion.span>

          <motion.div style={{ y: headY }} className="relative">
            <span className={`mb-2 flex items-center gap-3 font-mono text-[10px] uppercase tracking-[0.35em] transition-colors duration-700 ${muted}`}>
              <motion.span
                initial={reduce ? false : { scaleX: 0 }}
                whileInView={{ scaleX: 1 }}
                viewport={{ once: true }}
                transition={{ duration: 0.9, ease: EASE }}
                className={`h-px w-10 origin-left ${rule}`}
              />
              Chapter {pad(index + 1)} / {pad(total)}
            </span>

            <motion.h2
              data-camera-type
              aria-label={category.title}
              className="font-serif text-5xl font-extralight leading-[0.95] tracking-tight transition-colors duration-700 sm:text-6xl md:text-8xl"
            >
              <span aria-hidden="true">
                <span className="inline-block overflow-hidden pb-[0.1em] align-bottom">
                  <motion.span
                    className="inline-block pr-1 font-normal italic"
                    initial={reduce ? false : { y: "110%" }}
                    whileInView={{ y: "0%" }}
                    viewport={{ once: true, amount: 0.8 }}
                    transition={{ duration: 0.9, ease: EASE }}
                  >
                    {category.firstLetter}
                  </motion.span>
                </span>
                {[...category.restTitle].map((ch, i) => (
                  <span key={i} className="inline-block overflow-hidden pb-[0.1em] align-bottom">
                    <motion.span
                      className="inline-block"
                      initial={reduce ? false : { y: "110%" }}
                      whileInView={{ y: "0%" }}
                      viewport={{ once: true, amount: 0.8 }}
                      transition={{ duration: 0.9, ease: EASE, delay: 0.06 + i * 0.045 }}
                    >
                      {ch}
                    </motion.span>
                  </span>
                ))}
              </span>
            </motion.h2>
          </motion.div>

          <motion.span
            style={{ y: metaY }}
            className={`relative hidden pb-2 text-right font-mono text-[10px] uppercase tracking-[0.3em] transition-colors duration-700 sm:block ${muted}`}
          >
            {pad(category.items.length)} frames
            <br />
            <span className={faint}>hover to explore</span>
          </motion.span>
        </div>

        {/* expanding panels (whole row floats slightly against the scroll) */}
        <motion.div style={{ y: panelsY }}>
          <div className="flex h-[66svh] flex-col gap-2.5 md:h-[60vh] md:flex-row md:gap-3">
            {category.items.map((item, i) => (
              <Panel
                key={item.uid}
                item={item}
                index={i}
                active={active === i}
                reduce={reduce}
                dark={dark}
                mobile={mobile}
                progress={pageProgress}
                onActivate={() => setActive(i)}
                onOpen={() => onOpen(item)}
              />
            ))}
          </div>
        </motion.div>

        {/* explore row */}
        <Link
          to={category.linkTo}
          className={`group mt-8 flex items-center justify-between border-t pt-4 transition-colors duration-700 md:mt-10 ${
            dark ? "border-white/25" : "border-black/20"
          }`}
        >
          <span className="font-serif text-xl font-extralight tracking-tight transition-transform duration-500 group-hover:translate-x-2 md:text-3xl">
            Explore all <span className="italic">{category.title}</span>
          </span>
          <span
            className={`flex h-10 w-10 items-center justify-center rounded-full border transition-all duration-500 group-hover:rotate-45 md:h-12 md:w-12 ${
              dark
                ? "border-white group-hover:bg-white group-hover:text-black"
                : "border-black group-hover:bg-black group-hover:text-white"
            }`}
          >
            <ArrowUpRight size={20} />
          </span>
        </Link>
      </motion.div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/*  Chapter index (sticky, large screens)                              */
/* ------------------------------------------------------------------ */

function ChapterNav({ categories, activeId }) {
  return (
    <nav
      aria-label="Gallery chapters"
      className="pointer-events-none absolute inset-y-0 left-5 z-30 hidden mix-blend-difference 2xl:block"
    >
      <ul className="pointer-events-auto sticky top-[42vh] space-y-4">
        {categories.map((c, i) => {
          const on = activeId === c.id;
          return (
            <li key={c.id}>
              <button
                type="button"
                onClick={() => document.getElementById(c.id)?.scrollIntoView({ behavior: "smooth" })}
                className="flex items-center gap-3 font-mono text-[10px] uppercase tracking-[0.25em] text-white"
              >
                <span className={on ? "opacity-100" : "opacity-40"}>{pad(i + 1)}</span>
                <span
                  className={`h-px bg-white transition-all duration-500 ${on ? "w-10" : "w-3 opacity-40"}`}
                />
                <span className={`transition-opacity duration-300 ${on ? "opacity-100" : "opacity-0"}`}>
                  {c.title}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/* ------------------------------------------------------------------ */
/*  Lightbox (with camera flash + thumbnails)                          */
/* ------------------------------------------------------------------ */

const slide = {
  enter: (d) => ({ opacity: 0, x: d * 80, scale: 0.95 }),
  center: { opacity: 1, x: 0, scale: 1 },
  exit: (d) => ({ opacity: 0, x: d * -80, scale: 0.95 }),
};

function Lightbox({ image, items, index, dir, onClose, onPrev, onNext, onSelect }) {
  const handleDragEnd = (_, info) => {
    if (info.offset.x < -80 || info.velocity.x < -500) onNext();
    else if (info.offset.x > 80 || info.velocity.x > 500) onPrev();
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.3 }}
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/95 p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label="Image viewer"
      onClick={onClose}
    >
      {/* camera flash on open */}
      <motion.div
        aria-hidden="true"
        initial={{ opacity: 0.85 }}
        animate={{ opacity: 0 }}
        transition={{ duration: 0.6, ease: "easeOut" }}
        className="pointer-events-none absolute inset-0 z-20 bg-white"
      />

      {/* top bar */}
      <div className="absolute left-0 right-0 top-0 z-10 flex items-center justify-between px-5 py-4 text-white">
        <span className="font-mono text-[11px] tracking-[0.3em] text-white/70">
          {pad(index + 1)} <span className="text-white/30">/</span> {pad(items.length)}
        </span>
        <button
          type="button"
          onClick={onClose}
          className="flex h-10 w-10 items-center justify-center rounded-full border border-white/30 transition hover:rotate-90 hover:bg-white/20"
          aria-label="Close image viewer"
        >
          <X size={18} />
        </button>
      </div>

      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onPrev();
        }}
        className="absolute left-3 top-1/2 z-10 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/30 text-white transition hover:-translate-x-0.5 hover:bg-white/20 sm:left-6 md:flex"
        aria-label="Previous image"
      >
        <ChevronLeft size={20} />
      </button>

      <AnimatePresence mode="wait" custom={dir} initial={false}>
        <motion.figure
          key={image.uid}
          custom={dir}
          variants={slide}
          initial="enter"
          animate="center"
          exit="exit"
          transition={{ type: "spring", stiffness: 260, damping: 28, mass: 0.8 }}
          drag="x"
          dragConstraints={{ left: 0, right: 0 }}
          dragElastic={0.45}
          onDragEnd={handleDragEnd}
          onClick={(e) => e.stopPropagation()}
          className="mb-16 flex max-h-full max-w-5xl cursor-grab flex-col items-center active:cursor-grabbing md:mb-20"
        >
          <img
            src={image.url}
            alt={image.alt}
            draggable={false}
            className="max-h-[68vh] max-w-full select-none object-contain shadow-2xl"
          />
          <figcaption className="mt-5 max-w-lg text-center font-serif text-sm italic leading-6 text-zinc-300">
            {image.caption}
          </figcaption>
        </motion.figure>
      </AnimatePresence>

      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onNext();
        }}
        className="absolute right-3 top-1/2 z-10 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/30 text-white transition hover:translate-x-0.5 hover:bg-white/20 sm:right-6 md:flex"
        aria-label="Next image"
      >
        <ChevronRight size={20} />
      </button>

      {/* thumbnail strip */}
      <div
        className="absolute bottom-4 left-1/2 z-10 flex max-w-[92vw] -translate-x-1/2 gap-2 overflow-x-auto rounded-full bg-white/10 p-2 backdrop-blur"
        onClick={(e) => e.stopPropagation()}
      >
        {items.map((it, i) => (
          <button
            key={it.uid}
            type="button"
            onClick={() => onSelect(it)}
            aria-label={`Show image ${i + 1}`}
            className={`h-9 w-9 shrink-0 overflow-hidden rounded-full transition-all duration-300 md:h-11 md:w-11 ${
              i === index ? "scale-110 ring-2 ring-white" : "opacity-50 hover:opacity-100"
            }`}
          >
            <img src={it.url} alt="" draggable={false} className="h-full w-full object-cover" />
          </button>
        ))}
      </div>
    </motion.div>
  );
}

/* ------------------------------------------------------------------ */
/*  Page                                                               */
/* ------------------------------------------------------------------ */

export default function Wedding() {
  const reduceMotion = useReducedMotion();
  const [selectedImage, setSelectedImage] = useState(null);
  const [dir, setDir] = useState(0);
  const [activeChapter, setActiveChapter] = useState(CATEGORY_META[0].id);
  const [categoriesData, setCategoriesData] = useState(() => buildCategoriesData({}));

  useEffect(() => {
    let active = true;
    api
      .get("/api/home-content")
      .then(({ data }) => {
        const categories = data?.content?.categories;
        if (active && categories) setCategoriesData(buildCategoriesData(categories));
      })
      .catch(() => {
        // Keep the default photos on error.
      });
    return () => {
      active = false;
    };
  }, []);

  // which chapter is under the middle of the viewport: drives the global
  // white <-> black fade, so the background is one continuous surface
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => e.isIntersecting && setActiveChapter(e.target.id));
      },
      { rootMargin: "-45% 0px -50% 0px" },
    );
    categoriesData.forEach((c) => {
      const el = document.getElementById(c.id);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, [categoriesData]);

  const activeIndex = Math.max(0, categoriesData.findIndex((c) => c.id === activeChapter));
  const dark = activeIndex % 2 === 1;

  const allItems = useMemo(
    () => categoriesData.flatMap((category) => category.items),
    [categoriesData],
  );
  const selectedIndex = selectedImage ? allItems.findIndex((item) => item.uid === selectedImage.uid) : -1;

  const openLightbox = useCallback((item) => {
    setDir(0);
    setSelectedImage(item);
  }, []);
  const closeLightbox = useCallback(() => setSelectedImage(null), []);
  const showPrevious = useCallback(() => {
    if (selectedIndex < 0 || allItems.length === 0) return;
    setDir(-1);
    setSelectedImage(allItems[(selectedIndex - 1 + allItems.length) % allItems.length]);
  }, [allItems, selectedIndex]);
  const showNext = useCallback(() => {
    if (selectedIndex < 0 || allItems.length === 0) return;
    setDir(1);
    setSelectedImage(allItems[(selectedIndex + 1) % allItems.length]);
  }, [allItems, selectedIndex]);
  const selectItem = useCallback(
    (item) => {
      const next = allItems.findIndex((it) => it.uid === item.uid);
      setDir(next > selectedIndex ? 1 : -1);
      setSelectedImage(item);
    },
    [allItems, selectedIndex],
  );

  useEffect(() => {
    if (!selectedImage) return undefined;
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
  }, [closeLightbox, selectedImage, showNext, showPrevious]);

  return (
    <div
      data-navbar-theme="light"
      className={`relative overflow-x-clip py-4 transition-colors duration-700 md:py-6 ${
        dark ? "bg-black text-white" : "bg-white text-black"
      }`}
    >
      <Backdrop dark={dark} />
      <ChapterNav categories={categoriesData} activeId={activeChapter} />

      {categoriesData.map((category, categoryIndex) => (
        <Chapter
          key={category.id}
          category={category}
          index={categoryIndex}
          total={categoriesData.length}
          reduce={reduceMotion}
          dark={dark}
          onOpen={openLightbox}
        />
      ))}

      <AnimatePresence>
        {selectedImage && selectedIndex >= 0 && (
          <Lightbox
            key="lightbox"
            image={selectedImage}
            items={allItems}
            index={selectedIndex}
            dir={dir}
            onClose={closeLightbox}
            onPrev={showPrevious}
            onNext={showNext}
            onSelect={selectItem}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
import {
  motion,
  useScroll,
  useTransform,
  useSpring,
  useReducedMotion,
  useMotionValue,
  useMotionValueEvent,
  useMotionTemplate,
} from "framer-motion";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { api } from "../api/client.js";

const DEFAULT_HIGHLIGHTS = [
  {
    tag: "THE ORIGIN",
    title: "Our Beginning",
    text: "What started as a raw passion for visual storytelling has evolved into a dedicated pursuit of capturing the fleeting, honest moments that define a wedding day.",
  },
  {
    tag: "THE BELIEF",
    title: "Our Philosophy",
    text: "We don't just take photographs; we document legacies. Every couple carries a unique frequency of love that deserves to be framed with absolute authenticity and timeless elegance.",
  },
  {
    tag: "THE PROMISE",
    title: "Our Vision",
    text: "Our goal is to create cinematic archives that don't just look beautiful today, but feel profoundly emotional and nostalgic when you look back decades from now.",
  },
];

const IMAGE_BASE =
  "https://images.unsplash.com/photo-1542042161784-26ab9e041e89?auto=format&fit=crop&q=75";
const IMAGE_ALT = "Photography that reflects our studio's visual style";

// Wide screens that are also tall enough for the pinned layout.
// Phones in landscape get the swipe layout.
const DESKTOP_QUERY = "(min-width: 768px) and (min-height: 600px)";
const EASE = [0.22, 1, 0.36, 1];

// A different crop for each chapter
const SHOTS = [
  { scale: 1.05, x: "0%", y: "0%" },
  { scale: 1.3, x: "7%", y: "-5%" },
  { scale: 1.2, x: "-6%", y: "5%" },
];

function subscribe(callback) {
  const media = window.matchMedia(DESKTOP_QUERY);
  media.addEventListener("change", callback);
  return () => media.removeEventListener("change", callback);
}

function useIsDesktop() {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(DESKTOP_QUERY).matches,
    () => false,
  );
}

const pad = (n) => String(n).padStart(2, "0");
const itemKey = (item, index) => `${index}-${item.title}`;

/* ---------- Shared components ---------- */

function StudioImage({ className, sizes }) {
  return (
    <img
      src={`${IMAGE_BASE}&w=1000`}
      srcSet={[480, 768, 1000, 1400]
        .map((w) => `${IMAGE_BASE}&w=${w} ${w}w`)
        .join(", ")}
      sizes={sizes}
      alt={IMAGE_ALT}
      width={1000}
      height={1334}
      loading="lazy"
      decoding="async"
      className={className}
    />
  );
}

function SectionHeading({ className = "" }) {
  return (
    <header className={className}>
      <p className="text-[11px] font-bold uppercase tracking-[0.3em] text-[#80621F]">
        Our Story
      </p>
      <h2 className="mt-2 font-serif text-3xl font-light leading-tight text-gray-900 lg:text-4xl">
        The heart behind the lens
      </h2>
    </header>
  );
}

function ConnectButton({ className = "" }) {
  const reduceMotion = useReducedMotion();

  return (
    <button
      type="button"
      onClick={() =>
        document
          .getElementById("contact")
          ?.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth" })
      }
      className={`group inline-flex min-h-12 items-center justify-center gap-3 text-[11px] font-black uppercase tracking-[0.25em] transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C6A75E] ${className}`}
    >
      <span>Let&apos;s connect</span>
      <span
        aria-hidden="true"
        className="h-[2px] w-8 bg-[#C6A75E] transition-all group-hover:w-12"
      />
    </button>
  );
}

function CardContent({ item, index, total }) {
  return (
    <>
      <div
        aria-hidden="true"
        className="absolute inset-x-6 top-0 h-[2px] bg-gradient-to-r from-transparent via-[#C6A75E] to-transparent"
      />
      <div className="mb-5 flex items-center justify-between gap-3">
        <span className="rounded-full border border-[#C6A75E]/30 bg-[#C6A75E]/10 px-3 py-1 text-[10px] font-bold tracking-[0.18em] text-[#80621F]">
          {item.tag || "HIGHLIGHT"}
        </span>
        <span className="shrink-0 font-serif text-sm italic text-gray-500">
          {pad(index + 1)} / {pad(total)}
        </span>
      </div>
      <h3 className="mb-3 break-words font-serif text-2xl font-light italic leading-tight text-gray-900 lg:text-3xl">
        {item.title}
      </h3>
      <p className="text-[15px] font-light leading-7 text-gray-600 lg:text-base">
        {item.text}
      </p>
    </>
  );
}

/* ---------- Mobile: swipe story ---------- */

function MobileStory({ highlights }) {
  const trackRef = useRef(null);
  const [active, setActive] = useState(0);
  const reduceMotion = useReducedMotion();
  const total = highlights.length;

  const getOffset = (card) => {
    const track = trackRef.current;
    return card.offsetLeft - (track.clientWidth - card.offsetWidth) / 2;
  };

  const handleScroll = () => {
    const track = trackRef.current;
    const distances = Array.from(track.children, (card) =>
      Math.abs(getOffset(card) - track.scrollLeft),
    );
    setActive(distances.indexOf(Math.min(...distances)));
  };

  const goTo = (index) => {
    const track = trackRef.current;
    track.scrollTo({
      left: getOffset(track.children[index]),
      behavior: reduceMotion ? "auto" : "smooth",
    });
  };

  return (
    <section
      data-navbar-theme="light"
      className="overflow-hidden bg-[#fcfcfc] pb-14 text-black"
    >
      <div className="relative h-[55vh] max-h-[460px] min-h-[300px]">
        <StudioImage sizes="100vw" className="h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#fcfcfc] via-transparent to-black/20" />
      </div>

      <div className="relative -mt-16 px-5">
        <SectionHeading className="rounded-2xl bg-white/95 p-5 shadow-lg" />
      </div>

      <ul
        ref={trackRef}
        onScroll={handleScroll}
        aria-label="Our story highlights"
        tabIndex={0}
        className="relative mt-6 flex snap-x snap-mandatory gap-4 overflow-x-auto px-[7.5%] py-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {highlights.map((item, index) => (
          <li
            key={itemKey(item, index)}
            className="relative w-[85%] shrink-0 snap-center rounded-2xl border border-black/10 bg-white p-6 shadow-md"
          >
            <CardContent item={item} index={index} total={total} />
          </li>
        ))}
      </ul>

      {total > 1 && (
        <>
          <div className="mt-2 flex flex-wrap justify-center">
            {highlights.map((item, index) => (
              <button
                key={itemKey(item, index)}
                type="button"
                onClick={() => goTo(index)}
                aria-label={`Show highlight ${index + 1}`}
                aria-current={active === index ? "true" : undefined}
                className="flex h-11 w-11 items-center justify-center focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#80621F]"
              >
                <span
                  className={`h-2 rounded-full transition-all ${
                    active === index ? "w-7 bg-[#80621F]" : "w-2 bg-black/20"
                  }`}
                />
              </button>
            ))}
          </div>
          <p aria-hidden="true" className="text-center text-xs text-gray-500">
            Swipe to explore
          </p>
        </>
      )}

      <div className="mt-6 px-5">
        <ConnectButton className="w-full rounded-full bg-gray-900 px-6 text-white" />
      </div>
    </section>
  );
}

/* ---------- Desktop: Through the Lens ---------- */

function RevealTitle({ text, show }) {
  return (
    <h3 className="font-serif text-3xl font-light italic leading-tight text-gray-900 lg:text-5xl">
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {String(text)
          .split(" ")
          .map((word, i) => (
            <span
              key={`${word}-${i}`}
              className="mr-[0.25em] inline-block overflow-hidden pb-1 pr-1 align-bottom"
            >
              <motion.span
                className="inline-block"
                initial={false}
                animate={{ y: show ? "0%" : "115%" }}
                transition={{
                  duration: 0.65,
                  delay: show ? 0.2 + i * 0.08 : 0,
                  ease: EASE,
                }}
              >
                {word}
              </motion.span>
            </span>
          ))}
      </span>
    </h3>
  );
}

function DeckCard({ item, index, active, total }) {
  const offset = index - active;
  const isPast = offset < 0;
  const isActive = offset === 0;

  return (
    <motion.li
      initial={false}
      animate={
        isPast
          ? {
              x: "-65%",
              y: -90,
              rotateZ: -16,
              rotateY: 40,
              scale: 0.9,
              opacity: 0,
            }
          : {
              x: offset * 18,
              y: offset * 18,
              rotateZ: offset * 2.5,
              rotateY: 0,
              scale: 1 - Math.min(offset, 3) * 0.04,
              opacity: offset > 2 ? 0 : 1 - offset * 0.3,
            }
      }
      transition={{ duration: 0.8, ease: EASE }}
      style={{ zIndex: total - index }}
      aria-current={isActive ? "step" : undefined}
      className={`col-start-1 row-start-1 rounded-sm bg-[#f7f3ea] p-8 shadow-[0_30px_70px_rgba(0,0,0,0.5)] lg:p-10 ${
        isActive ? "" : "pointer-events-none"
      }`}
    >
      <motion.div
        initial={false}
        animate={{ opacity: isActive ? 1 : 0 }}
        transition={{ duration: 0.3 }}
      >
        <div className="mb-5 flex items-center justify-between gap-3">
          <span className="text-[11px] font-bold uppercase tracking-[0.25em] text-[#80621F]">
            {item.tag || "HIGHLIGHT"}
          </span>
          <span className="shrink-0 font-serif text-sm italic text-gray-500">
            Frame {pad(index + 1)}
          </span>
        </div>

        <RevealTitle text={item.title} show={isActive} />

        <motion.div
          aria-hidden="true"
          initial={false}
          animate={{ scaleX: isActive ? 1 : 0 }}
          transition={{ duration: 0.8, delay: isActive ? 0.4 : 0 }}
          className="my-5 h-px w-24 origin-left bg-[#C6A75E]"
        />

        <motion.p
          initial={false}
          animate={{ opacity: isActive ? 1 : 0, y: isActive ? 0 : 18 }}
          transition={{ duration: 0.6, delay: isActive ? 0.5 : 0 }}
          className="text-sm leading-7 text-gray-700 lg:text-base lg:leading-8"
        >
          {item.text}
        </motion.p>
      </motion.div>
    </motion.li>
  );
}

function Viewfinder({ highlights, active, progress }) {
  const item = highlights[active] || highlights[0];
  const shot = SHOTS[active % SHOTS.length];

  // Lens opening
  const radius = useTransform(progress, [0, 0.14], [24, 100]);
  const clipPath = useMotionTemplate`circle(${radius}% at 50% 50%)`;
  const ringRotate = useTransform(progress, [0, 1], [0, 270]);

  // Mouse tilt
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const rotateY = useSpring(useTransform(mouseX, [-0.5, 0.5], [-10, 10]), {
    stiffness: 120,
    damping: 18,
  });
  const rotateX = useSpring(useTransform(mouseY, [-0.5, 0.5], [8, -8]), {
    stiffness: 120,
    damping: 18,
  });

  const handleMove = (event) => {
    if (event.pointerType !== "mouse") return;
    const rect = event.currentTarget.getBoundingClientRect();
    mouseX.set((event.clientX - rect.left) / rect.width - 0.5);
    mouseY.set((event.clientY - rect.top) / rect.height - 0.5);
  };

  const handleLeave = () => {
    mouseX.set(0);
    mouseY.set(0);
  };

  return (
    <div
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      className="col-span-5 h-[68vh] max-h-[620px] [perspective:1200px]"
    >
      <motion.div
        style={{ rotateX, rotateY }}
        className="relative h-full w-full"
      >
        <motion.div
          style={{ clipPath }}
          className="absolute inset-0 overflow-hidden bg-neutral-900"
        >
          <motion.div
            initial={false}
            animate={shot}
            transition={{ duration: 1.4, ease: EASE }}
            className="h-full w-full"
          >
            {/* Uses item.image if your API sends one */}
            <motion.img
              key={`${active}-${item.image || "default"}`}
              src={item.image || `${IMAGE_BASE}&w=1000`}
              alt={IMAGE_ALT}
              decoding="async"
              initial={{ filter: "blur(14px) brightness(0.65)" }}
              animate={{ filter: "blur(0px) brightness(1)" }}
              transition={{ duration: 0.9 }}
              className="h-full w-full object-cover"
            />
          </motion.div>
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/20" />
        </motion.div>

        {/* Soft shutter blink */}
        <motion.div
          key={`shutter-${active}`}
          aria-hidden="true"
          initial={{ opacity: 0.4 }}
          animate={{ opacity: 0 }}
          transition={{ duration: 0.45 }}
          className="pointer-events-none absolute inset-0 bg-black"
        />

        {/* Viewfinder overlay */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          {[
            "left-4 top-4 border-l-2 border-t-2",
            "right-4 top-4 border-r-2 border-t-2",
            "bottom-4 left-4 border-b-2 border-l-2",
            "bottom-4 right-4 border-b-2 border-r-2",
          ].map((position) => (
            <span
              key={position}
              className={`absolute h-8 w-8 border-white/80 ${position}`}
            />
          ))}

          <motion.div
            style={{ rotate: ringRotate }}
            className="absolute left-1/2 top-1/2 -ml-20 -mt-20 h-40 w-40 rounded-full border border-dashed border-[#C6A75E]/70"
          />

          <motion.span
            key={`focus-${active}`}
            initial={{ scale: 1.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.6, ease: EASE }}
            className="absolute left-1/2 top-1/2 -ml-8 -mt-8 h-16 w-16 border border-white/80"
          />

          <p className="absolute bottom-8 left-8 text-[11px] font-bold uppercase tracking-[0.25em] text-white">
            Authentic Storytelling
          </p>
        </div>
      </motion.div>
    </div>
  );
}

function DesktopStory({ highlights }) {
  const containerRef = useRef(null);
  const total = highlights.length;
  const [activeState, setActive] = useState(0);
  const active = Math.min(activeState, total - 1);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start start", "end end"],
  });
  const progress = useSpring(scrollYProgress, {
    stiffness: 90,
    damping: 25,
    restDelta: 0.001,
  });
  const numberX = useTransform(progress, [0, 1], ["8%", "-12%"]);

  const syncActive = (value) => {
    setActive(Math.max(0, Math.min(total - 1, Math.floor(value * total))));
  };

  useMotionValueEvent(scrollYProgress, "change", syncActive);

  // Sync again when API data changes the number of chapters
  useEffect(() => {
    syncActive(scrollYProgress.get());
  }, [total]);

  const goTo = (index) => {
    const element = containerRef.current;
    const top = element.getBoundingClientRect().top + window.scrollY;
    const distance = element.offsetHeight - window.innerHeight;
    window.scrollTo({
      top: top + distance * ((index + 0.5) / total),
      behavior: "smooth",
    });
  };

  return (
    <section
      ref={containerRef}
      data-navbar-theme="dark"
      style={{ height: `${100 + total * 90}vh` }}
      className="relative bg-[#070706] text-white selection:bg-[#C6A75E] selection:text-black"
    >
      <div className="sticky top-0 flex h-screen items-center overflow-hidden px-6 lg:px-10">
        {/* Warm light glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_70%_40%,rgba(198,167,94,0.18),transparent_55%)]"
        />

        {/* Large chapter number */}
        <motion.div
          aria-hidden="true"
          style={{ x: numberX }}
          className="pointer-events-none absolute right-0 top-8 select-none font-serif text-[26vw] italic leading-none text-white/[0.04]"
        >
          <motion.span
            key={active}
            initial={{ opacity: 0, y: 60 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: EASE }}
            className="block"
          >
            {pad(active + 1)}
          </motion.span>
        </motion.div>

        <div className="relative mx-auto grid w-full max-w-6xl grid-cols-12 items-center gap-10 lg:gap-16">
          <Viewfinder
            highlights={highlights}
            active={active}
            progress={progress}
          />

          <div className="col-span-7">
            <p className="text-[11px] font-bold uppercase tracking-[0.35em] text-[#C6A75E]">
              Our Story
            </p>
            <h2 className="mt-2 font-serif text-3xl font-light lg:text-4xl">
              Through the lens
            </h2>

            <ol className="mr-10 mt-8 grid [perspective:1400px]">
              {highlights.map((item, index) => (
                <DeckCard
                  key={itemKey(item, index)}
                  item={item}
                  index={index}
                  active={active}
                  total={total}
                />
              ))}
            </ol>

            {/* Film strip navigation */}
            <div className="mt-12 flex gap-2">
              {highlights.map((item, index) => (
                <button
                  key={itemKey(item, index)}
                  type="button"
                  onClick={() => goTo(index)}
                  aria-label={`Show chapter ${index + 1}: ${item.title}`}
                  aria-current={active === index ? "step" : undefined}
                  className={`relative h-12 min-w-0 flex-1 border-y-4 border-dotted font-serif text-sm italic transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-white ${
                    active === index
                      ? "border-[#C6A75E] text-white"
                      : "border-white/20 text-white/60 hover:text-white"
                  }`}
                >
                  {active === index && (
                    <motion.span
                      layoutId="active-frame"
                      className="absolute inset-0 bg-[#C6A75E]/20"
                    />
                  )}
                  <span className="relative">{pad(index + 1)}</span>
                </button>
              ))}
            </div>

            <ConnectButton className="mt-3 text-white hover:text-[#C6A75E]" />
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------- Desktop with reduced motion ---------- */

function StaticStory({ highlights }) {
  return (
    <section
      data-navbar-theme="light"
      className="bg-[#fcfcfc] px-6 py-24 text-black"
    >
      <div className="mx-auto max-w-5xl">
        <SectionHeading />
        <ol className="mt-10 grid gap-6 md:grid-cols-3">
          {highlights.map((item, index) => (
            <li
              key={itemKey(item, index)}
              className="relative rounded-2xl border border-black/10 bg-white p-6 shadow-md"
            >
              <CardContent
                item={item}
                index={index}
                total={highlights.length}
              />
            </li>
          ))}
        </ol>
        <ConnectButton className="mt-8 text-gray-900" />
      </div>
    </section>
  );
}

/* ---------- Main component ---------- */

export default function AboutSection() {
  const [highlights, setHighlights] = useState(DEFAULT_HIGHLIGHTS);
  const isDesktop = useIsDesktop();
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    let active = true;

    api
      .get("/api/home-content")
      .then(({ data }) => {
        const items = data?.content?.highlights;
        if (!active || !Array.isArray(items)) return;
        const valid = items.filter((item) => item?.title && item?.text);
        if (valid.length > 0) setHighlights(valid);
      })
      .catch(() => {
        // Keep the default cards
      });

    return () => {
      active = false;
    };
  }, []);

  if (!isDesktop) return <MobileStory highlights={highlights} />;
  if (reduceMotion) return <StaticStory highlights={highlights} />;
  return <DesktopStory highlights={highlights} />;
}
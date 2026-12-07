import {
  motion,
  animate,
  useScroll,
  useSpring,
  useTransform,
  useMotionValue,
  useMotionTemplate,
  useMotionValueEvent,
} from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { api } from "../api/client.js";

// Fallback content shown until the API responds (or if it's unreachable),
// so the section never renders empty. Mirrors the site's original slides.
const defaultStory = {
  slide1: {
    eyebrow: "The Visionary",
    heading: "Pradeep Jartarghar",
    text: "Dedicated to capturing raw emotions, timeless traditions, and the singular essence of every couple. Blending high-fashion elegance with unscripted documentary storytelling.",
    image: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=1200&auto=format&fit=crop",
    alt: "Pradeep Jartarghar",
  },
  slide2: {
    text: "Capturing moments that exist between seconds.",
    image: "https://images.unsplash.com/photo-1587271636175-90d58cdad458?q=80&w=1170&auto=format&fit=crop",
    alt: "Wedding celebration detail",
  },
  slide3: {
    text: "Capturing The Kind Of Love That Makes Ordinary Moments Feel Beautiful And Forever.",
    image: "https://images.unsplash.com/photo-1735052712425-f44a4d4b6cd7?q=80&w=1170&auto=format&fit=crop",
    alt: "Wedding portrait",
  },
};

const EASE = [0.22, 1, 0.36, 1];
const pad = (n) => String(n).padStart(2, "0");

// Floating gold dust: [left %, top %, size px, depth (parallax px), float seconds]
const DUST = [
  [6, 18, 3, 120, 6], [14, 72, 2, 260, 8], [22, 40, 4, 180, 7], [31, 84, 2, 340, 9],
  [38, 22, 3, 90, 6.5], [47, 62, 2, 300, 8.5], [55, 12, 4, 210, 7.5], [63, 78, 3, 150, 6],
  [71, 34, 2, 380, 9], [79, 66, 4, 110, 7], [86, 20, 3, 240, 8], [93, 52, 2, 320, 6.5],
  [10, 50, 2, 200, 7], [44, 90, 3, 130, 8], [67, 8, 2, 280, 9], [90, 88, 3, 170, 6],
];

const scrollToContact = () =>
  document.getElementById("contact")?.scrollIntoView({ behavior: "smooth" });

// True below the Tailwind `md` breakpoint (768px).
function useIsMobile() {
  const [isMobile, setIsMobile] = useState(
    typeof window !== "undefined" && window.matchMedia("(max-width: 767px)").matches,
  );
  useEffect(() => {
    // The initial state above already reflects the current viewport; only
    // subsequent changes need to be observed (setState belongs in the listener,
    // not straight in the effect body).
    const mq = window.matchMedia("(max-width: 767px)");
    const onChange = (e) => setIsMobile(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);
  return isMobile;
}

function useAboutStory() {
  const [story, setStory] = useState(defaultStory);
  useEffect(() => {
    let alive = true;
    api
      .get("/api/about-story")
      .then(({ data }) => {
        if (alive && data?.story) {
          setStory({
            slide1: { ...defaultStory.slide1, ...data.story.slide1 },
            slide2: { ...defaultStory.slide2, ...data.story.slide2 },
            slide3: { ...defaultStory.slide3, ...data.story.slide3 },
          });
        }
      })
      .catch(() => {
        // Keep the fallback content on any network/API error.
      });
    return () => {
      alive = false;
    };
  }, []);
  return story;
}

/* ------------------------------------------------------------------ */
/*  Small building blocks                                              */
/* ------------------------------------------------------------------ */

function Dust({ progress, left, top, size, depth, seconds }) {
  const x = useTransform(progress, [0, 1], [0, -depth]);
  return (
    <motion.span
      aria-hidden="true"
      style={{ x, left: `${left}%`, top: `${top}%`, width: size, height: size }}
      className="pointer-events-none absolute"
    >
      <motion.span
        animate={{ y: [0, -18, 0], opacity: [0.25, 0.9, 0.25] }}
        transition={{ duration: seconds, repeat: Infinity, ease: "easeInOut" }}
        className="block h-full w-full rounded-full bg-[#C6A75E] shadow-[0_0_10px_rgba(198,167,94,0.8)]"
      />
    </motion.span>
  );
}

// Words rise out of a mask one after another when they scroll into view.
function WordReveal({ text, className = "", delay = 0 }) {
  return (
    <span className={className}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {String(text)
          .split(" ")
          .map((word, i) => (
            <span
              key={`${word}-${i}`}
              className="mr-[0.25em] inline-block overflow-hidden pb-[0.12em] align-bottom"
            >
              <motion.span
                className="inline-block"
                initial={{ y: "115%", rotate: 5 }}
                whileInView={{ y: "0%", rotate: 0 }}
                viewport={{ margin: "0px -18% 0px -18%" }}
                transition={{ duration: 0.9, delay: delay + i * 0.06, ease: EASE }}
              >
                {word}
              </motion.span>
            </span>
          ))}
      </span>
    </span>
  );
}

function CharReveal({ text, className = "" }) {
  return (
    <span className={className}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {String(text)
          .split(" ")
          .map((word, w) => (
            <span key={`${word}-${w}`} className="mr-[0.25em] inline-block whitespace-nowrap">
              {[...word].map((char, c) => (
                <span key={`${char}-${c}`} className="inline-block overflow-hidden pb-[0.12em] align-bottom">
                  <motion.span
                    className="inline-block"
                    initial={{ y: "115%" }}
                    whileInView={{ y: "0%" }}
                    viewport={{ margin: "0px -20% 0px -20%" }}
                    transition={{ duration: 0.8, delay: 0.15 + (w * 4 + c) * 0.03, ease: EASE }}
                  >
                    {char}
                  </motion.span>
                </span>
              ))}
            </span>
          ))}
      </span>
    </span>
  );
}

function CornerMarks() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-4 z-10">
      <span className="absolute left-0 top-0 h-6 w-6 border-l border-t border-[#C6A75E]/80" />
      <span className="absolute right-0 top-0 h-6 w-6 border-r border-t border-[#C6A75E]/80" />
      <span className="absolute bottom-0 left-0 h-6 w-6 border-b border-l border-[#C6A75E]/80" />
      <span className="absolute bottom-0 right-0 h-6 w-6 border-b border-r border-[#C6A75E]/80" />
    </div>
  );
}

function WorkButton({ className = "" }) {
  return (
    <button
      type="button"
      onClick={scrollToContact}
      className={`group relative inline-flex items-center gap-3 overflow-hidden rounded-full bg-[#C6A75E] font-black uppercase tracking-widest text-black transition-shadow duration-500 hover:shadow-[0_0_40px_rgba(198,167,94,0.45)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C6A75E] ${className}`}
    >
      {/* shine sweep */}
      <span
        aria-hidden="true"
        className="absolute inset-y-0 -left-1/2 w-1/3 -skew-x-12 bg-white/50 opacity-0 transition-all duration-700 group-hover:left-[130%] group-hover:opacity-100"
      />
      <span className="relative z-10">Work With Me</span>
      <span
        aria-hidden="true"
        className="relative z-10 transition-transform duration-500 group-hover:translate-x-1"
      >
        →
      </span>
    </button>
  );
}

/* ------------------------------------------------------------------ */
/*  Desktop slides                                                     */
/* ------------------------------------------------------------------ */

function DesktopSlide1({ story, focus, progress }) {
  const s = story.slide1;
  const ringRotate = useTransform(progress, [0, 1], [0, 360]);
  const imageX = useTransform(focus, [-1, 1], ["-10%", "10%"]);
  const bgWordX = useTransform(focus, [-1, 1], [260, -260]);
  const gray = useTransform(focus, [-0.2, 0.55], [1, 0]);
  const filter = useMotionTemplate`grayscale(${gray})`;
  const ringText = Array(6).fill(`${String(s.eyebrow).toUpperCase()} ✦ `).join("");

  return (
    <div className="relative flex h-screen w-screen flex-none items-center px-16 lg:px-32">
      {/* giant outlined word behind everything */}
      <motion.span
        aria-hidden="true"
        style={{ x: bgWordX, WebkitTextStroke: "1px rgba(198,167,94,0.14)" }}
        className="pointer-events-none absolute left-[8%] top-1/2 -translate-y-1/2 select-none whitespace-nowrap font-serif text-[17vw] italic leading-none text-transparent"
      >
        {s.eyebrow}
      </motion.span>

      <div className="relative mx-auto grid w-full max-w-7xl grid-cols-12 items-center gap-12">
        {/* portrait with a rotating text ring */}
        <div className="relative col-span-5 flex justify-center">
          <div className="relative h-[24vw] w-[24vw] min-h-[260px] min-w-[260px]">
            <motion.div
              aria-hidden="true"
              style={{ rotate: ringRotate }}
              className="absolute -inset-[13%]"
            >
              <svg viewBox="0 0 200 200" className="h-full w-full">
                <defs>
                  <path
                    id="about-ring"
                    d="M100,100 m-88,0 a88,88 0 1,1 176,0 a88,88 0 1,1 -176,0"
                  />
                </defs>
                <text
                  fontSize="8.5"
                  letterSpacing="3"
                  fill="#C6A75E"
                  fillOpacity="0.85"
                  className="font-bold"
                >
                  <textPath href="#about-ring">{ringText}</textPath>
                </text>
              </svg>
            </motion.div>

            {/* orbiting dot */}
            <motion.span
              aria-hidden="true"
              animate={{ rotate: 360 }}
              transition={{ duration: 14, repeat: Infinity, ease: "linear" }}
              className="absolute inset-0"
            >
              <span className="absolute left-1/2 top-0 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#C6A75E] shadow-[0_0_18px_rgba(198,167,94,1)]" />
            </motion.span>

            <div className="absolute inset-0 overflow-hidden rounded-full border border-[#C6A75E]/40 p-2 shadow-[0_0_80px_rgba(198,167,94,0.18)]">
              <div className="h-full w-full overflow-hidden rounded-full">
                <motion.img
                  src={s.image}
                  alt={s.alt || "Pradeep Jartarghar"}
                  style={{ x: imageX, scale: 1.25, filter }}
                  className="h-full w-full object-cover"
                />
              </div>
            </div>
          </div>
        </div>

        {/* words */}
        <div className="col-span-7 flex flex-col justify-center text-left">
          <span className="mb-3 inline-flex items-center gap-3 text-xs font-bold uppercase tracking-[0.5em] text-[#C6A75E]">
            <motion.span
              initial={{ scaleX: 0 }}
              whileInView={{ scaleX: 1 }}
              viewport={{ margin: "0px -15% 0px -15%" }}
              transition={{ duration: 1, ease: EASE }}
              className="h-px w-10 origin-left bg-[#C6A75E]"
            />
            {s.eyebrow}
          </span>

          <h2 className="mb-6 text-5xl font-light leading-[1.05] tracking-tight lg:text-7xl">
            <span className="mr-3 font-serif italic text-[#C6A75E]">Meet</span>
            <CharReveal text={s.heading} />
          </h2>

          <motion.p
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ margin: "0px -15% 0px -15%" }}
            transition={{ duration: 0.9, delay: 0.5, ease: EASE }}
            className="mb-9 max-w-xl text-base font-light leading-relaxed text-neutral-400"
          >
            {s.text}
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ margin: "0px -15% 0px -15%" }}
            transition={{ duration: 0.9, delay: 0.7, ease: EASE }}
          >
            <WorkButton className="px-8 py-4 text-xs" />
          </motion.div>
        </div>
      </div>
    </div>
  );
}

function DesktopSlide2({ story, focus }) {
  const s = story.slide2;
  const imageX = useTransform(focus, [-1, 1], ["9%", "-9%"]);
  const inset = useTransform(focus, [-1, 0, 1], [14, 0, 14]);
  const clipPath = useMotionTemplate`inset(${inset}% ${inset}% ${inset}% ${inset}% round 28px)`;
  const quoteX = useTransform(focus, [-1, 1], [140, -140]);

  return (
    <div className="relative flex h-screen w-screen flex-none items-center px-16 lg:px-32">
      <div className="relative mx-auto w-full max-w-7xl">
        <motion.div
          style={{ clipPath }}
          className="relative h-[72vh] w-full overflow-hidden bg-neutral-900"
        >
          <motion.img
            src={s.image}
            alt={s.alt || "Wedding celebration detail"}
            style={{ x: imageX, scale: 1.25 }}
            className="h-full w-full object-cover opacity-90"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black via-black/10 to-black/40" />
          <CornerMarks />

          <motion.div
            style={{ x: quoteX }}
            className="absolute bottom-14 left-14 max-w-3xl"
          >
            <span
              aria-hidden="true"
              className="block font-serif text-8xl leading-none text-[#C6A75E]/80"
            >
              &ldquo;
            </span>
            <h2 className="-mt-6 font-serif text-5xl italic leading-[1.1] text-white/95 lg:text-6xl">
              <WordReveal text={s.text} />
            </h2>
          </motion.div>
        </motion.div>
      </div>
    </div>
  );
}

function DesktopSlide3({ story, focus }) {
  const s = story.slide3;
  const imageX = useTransform(focus, [-1, 1], ["9%", "-9%"]);
  const inset = useTransform(focus, [-1, 0, 1], [20, 0, 14]);
  const clipPath = useMotionTemplate`inset(${inset}% ${inset}% ${inset}% ${inset}% round 28px)`;
  const ringScale = useTransform(focus, [-1, 0], [0.6, 1]);

  return (
    <div className="relative flex h-screen w-screen flex-none items-center px-16 lg:px-32">
      <div className="relative mx-auto w-full max-w-7xl">
        <motion.div
          style={{ clipPath }}
          className="relative h-[72vh] w-full overflow-hidden bg-neutral-900"
        >
          <motion.img
            src={s.image}
            alt={s.alt || "Wedding portrait"}
            style={{ x: imageX, scale: 1.25 }}
            className="h-full w-full object-cover opacity-80"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-black/50" />
          <CornerMarks />

          <motion.span
            aria-hidden="true"
            style={{ scale: ringScale }}
            className="pointer-events-none absolute left-1/2 top-1/2 h-[46vh] w-[46vh] -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#C6A75E]/30"
          />

          <div className="absolute inset-0 flex items-center justify-center p-16 text-center">
            <h2 className="max-w-4xl font-serif text-4xl font-light leading-snug lg:text-5xl">
              <WordReveal text={s.text} />
            </h2>
          </div>
        </motion.div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Mobile: stylish swipeable card deck with camera-flash celebration  */
/* ------------------------------------------------------------------ */

const DECK_THRESHOLD = 110; // px dragged before a card is dismissed
const DECK_VELOCITY = 500; // px/s flick that also dismisses
const SNAP_BACK = { type: "spring", stiffness: 380, damping: 28 };
// resting "fan" of the cards behind the top one: [rotate deg, x px, y px, scale]
const FAN = [
  [0, 0, 0, 1],
  [5, 14, 16, 0.95],
  [-6, -16, 30, 0.9],
];
const CONFETTI = ["#C6A75E", "#F5E6B8", "#ffffff", "#E8C76A"];

// Camera flash + shutter ring + gold confetti burst, fired when a card is thrown.
function FlashBurst({ dir }) {
  const [pieces] = useState(() =>
    Array.from({ length: 26 }, (_, i) => {
      const angle = (i / 26) * Math.PI * 2 + Math.random() * 0.4;
      const dist = 90 + Math.random() * 130;
      return {
        dx: Math.cos(angle) * dist + dir * 40,
        dy: Math.sin(angle) * dist - 20,
        size: 4 + Math.random() * 6,
        rot: Math.random() * 540 - 270,
        color: CONFETTI[i % CONFETTI.length],
        round: i % 3 === 0,
        delay: Math.random() * 0.06,
      };
    }),
  );

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-40">
      {/* the flash */}
      <motion.div
        initial={{ opacity: 0.95 }}
        animate={{ opacity: 0 }}
        transition={{ duration: 0.55, ease: "easeOut" }}
        className="absolute inset-0 bg-white"
      />
      {/* warm afterglow */}
      <motion.div
        initial={{ opacity: 0.5 }}
        animate={{ opacity: 0 }}
        transition={{ duration: 0.9, ease: "easeOut" }}
        className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(198,167,94,0.6),transparent_65%)]"
      />
      <div className="absolute left-1/2 top-[48%]">
        {/* shutter ring */}
        <motion.span
          initial={{ scale: 0.2, opacity: 0.9 }}
          animate={{ scale: 4.5, opacity: 0 }}
          transition={{ duration: 0.7, ease: "easeOut" }}
          className="absolute -left-12 -top-12 block h-24 w-24 rounded-full border-2 border-[#F5E6B8]"
        />
        {/* confetti / sparkles */}
        {pieces.map((p, i) => (
          <motion.span
            key={i}
            initial={{ x: 0, y: 0, scale: 0, opacity: 1, rotate: 0 }}
            animate={{ x: p.dx, y: p.dy + 60, scale: [0, 1.2, 0.8], opacity: [1, 1, 0], rotate: p.rot }}
            transition={{ duration: 0.95, delay: p.delay, ease: [0.16, 1, 0.3, 1] }}
            style={{
              width: p.size,
              height: p.round ? p.size : p.size * 2.2,
              background: p.color,
              boxShadow: `0 0 10px ${p.color}`,
            }}
            className={`absolute block ${p.round ? "rounded-full" : "rounded-[2px]"}`}
          />
        ))}
      </div>
    </div>
  );
}

function DeckCard({ item, pos, total, onFly, onSwiped }) {
  const x = useMotionValue(0);
  const rotate = useTransform(x, [-240, 0, 240], [-18, 0, 18]);
  const rotateY = useTransform(x, [-240, 0, 240], [14, 0, -14]);
  const imgShift = useTransform(x, [-240, 240], ["7%", "-7%"]);
  const glow = useTransform(x, (v) => Math.min(1, Math.abs(v) / 140));
  const shine = useTransform(x, [-240, 0, 240], ["0%", "50%", "100%"]);
  const shineBg = useMotionTemplate`linear-gradient(115deg, transparent ${shine}, rgba(255,255,255,0.22) calc(${shine} + 8%), transparent calc(${shine} + 16%))`;
  const isTop = pos === 0;
  const flying = useRef(false);
  const [rot, fx, fy, fs] = FAN[Math.min(pos, FAN.length - 1)];

  const fly = (dir) => {
    if (flying.current) return;
    flying.current = true;
    onFly(dir);
    animate(x, dir * window.innerWidth * 1.3, {
      duration: 0.38,
      ease: [0.32, 0.72, 0, 1],
      onComplete: () => {
        onSwiped();
        x.set(0);
        flying.current = false;
      },
    });
  };

  const handleDragEnd = (_, info) => {
    if (info.offset.x > DECK_THRESHOLD || info.velocity.x > DECK_VELOCITY) fly(1);
    else if (info.offset.x < -DECK_THRESHOLD || info.velocity.x < -DECK_VELOCITY) fly(-1);
    else animate(x, 0, SNAP_BACK);
  };

  return (
    // outer: resting fan position (springs when the deck advances)
    <motion.div
      initial={false}
      animate={{ rotate: rot, x: fx, y: fy, scale: fs, opacity: pos > 2 ? 0 : 1 - pos * 0.12 }}
      transition={{ type: "spring", stiffness: 260, damping: 24 }}
      style={{ zIndex: total - pos }}
      className="absolute inset-0"
    >
      {/* inner: the draggable card */}
      <motion.div
        drag={isTop ? "x" : false}
        dragMomentum={false}
        dragElastic={1}
        onDragEnd={handleDragEnd}
        whileTap={isTop ? { scale: 1.03 } : undefined}
        style={{ x, rotate, rotateY, transformPerspective: 900, touchAction: "pan-y" }}
        className={`relative h-full w-full select-none overflow-hidden rounded-[28px] border border-[#C6A75E]/40 bg-neutral-900 shadow-[0_28px_60px_rgba(0,0,0,0.7)] [will-change:transform] ${
          isTop ? "cursor-grab active:cursor-grabbing" : "pointer-events-none"
        }`}
      >
        <motion.img
          src={item.image}
          alt={item.alt}
          draggable={false}
          style={{ x: imgShift, scale: 1.2 }}
          className={`absolute inset-0 h-full w-full object-cover ${item.grayscale ? "grayscale" : ""}`}
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-black/30" />
        {/* moving light sheen while dragging */}
        <motion.div
          aria-hidden="true"
          style={{ backgroundImage: shineBg }}
          className="pointer-events-none absolute inset-0 mix-blend-overlay"
        />
        {/* gold edge glow that builds with the drag */}
        <motion.div
          aria-hidden="true"
          style={{ opacity: glow }}
          className="pointer-events-none absolute inset-0 rounded-[28px] shadow-[inset_0_0_60px_rgba(198,167,94,0.55)]"
        />
        <CornerMarks />

        <span className="absolute right-5 top-5 z-20 rounded-full bg-black/50 px-3 py-1 font-mono text-[10px] tracking-[0.2em] text-[#C6A75E] backdrop-blur">
          {pad(item.n)} / 03
        </span>

        <div className="absolute inset-x-0 bottom-0 z-10 p-6 text-center">{item.content}</div>
      </motion.div>
    </motion.div>
  );
}

function AboutMobile({ story }) {
  const { slide1, slide2, slide3 } = story;
  const [order, setOrder] = useState([0, 1, 2]); // order[0] is the top card
  const [burst, setBurst] = useState(null);

  const items = [
    {
      n: 1,
      image: slide1.image,
      alt: slide1.alt || "Pradeep Jartarghar",
      grayscale: true,
      content: (
        <>
          <span className="mb-1 block text-[10px] font-bold uppercase tracking-[0.4em] text-[#C6A75E]">
            {slide1.eyebrow}
          </span>
          <h2 className="mb-2 text-2xl font-light tracking-tight">
            <span className="mr-2 font-serif italic text-[#C6A75E]">Meet</span>
            {slide1.heading}
          </h2>
          <p className="mb-4 text-xs font-light leading-relaxed text-neutral-300">{slide1.text}</p>
          <WorkButton className="px-6 py-2.5 text-[10px]" />
        </>
      ),
    },
    {
      n: 2,
      image: slide2.image,
      alt: slide2.alt || "Wedding celebration detail",
      content: (
        <>
          <span aria-hidden="true" className="block font-serif text-5xl leading-none text-[#C6A75E]/80">
            &ldquo;
          </span>
          <h2 className="-mt-2 pb-2 font-serif text-xl italic text-white/90">{slide2.text}</h2>
        </>
      ),
    },
    {
      n: 3,
      image: slide3.image,
      alt: slide3.alt || "Wedding portrait",
      content: <h2 className="pb-2 font-serif text-lg font-light leading-snug">{slide3.text}</h2>,
    },
  ];

  const handleFly = (dir) => {
    setBurst({ k: Date.now(), dir });
    if (typeof navigator !== "undefined" && navigator.vibrate) navigator.vibrate(18);
  };
  // Dismissed card goes to the back, so the deck loops forever.
  const handleSwiped = () => setOrder(([first, ...rest]) => [...rest, first]);

  return (
    <section className="relative flex h-[100svh] w-full flex-col items-center justify-center overflow-hidden bg-black px-8 text-white selection:bg-[#C6A75E] selection:text-black md:hidden">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_45%,rgba(198,167,94,0.14)_0%,transparent_65%)]" />

      <p className="relative z-20 mb-5 text-[10px] font-bold uppercase tracking-[0.5em] text-white/40">
        About · The Story
      </p>
      <motion.p
          animate={{ x: [-6, 6, -6] }}
          transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
          className="text-[9px] font-bold uppercase tracking-[0.3em] pb-4 text-[#C6A75E]/80"
        >
          Drag the card left or right
        </motion.p>

      {/* the deck */}
      <div className="relative h-[60svh] w-full max-w-[19rem]">
        {order
          .map((idx, pos) => ({ idx, pos }))
          .sort((a, b) => a.idx - b.idx) // stable DOM order keeps each card mounted
          .map(({ idx, pos }) => (
            <DeckCard
              key={idx}
              item={items[idx]}
              pos={pos}
              total={items.length}
              onFly={handleFly}
              onSwiped={handleSwiped}
            />
          ))}
      </div>

      {/* hint + deck position */}
      <div className="relative z-20 mt-9 flex flex-col items-center gap-3">
        <div className="flex items-center gap-2">
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              className={`block h-1.5 rounded-full bg-[#C6A75E] transition-all duration-300 ${
                order[0] === i ? "w-6 opacity-100" : "w-1.5 opacity-35"
              }`}
            />
          ))}
        </div>
      </div>

      {burst && <FlashBurst key={burst.k} dir={burst.dir} />}
    </section>
  );
}

/* ------------------------------------------------------------------ */
/*  Desktop: scroll-driven horizontal track                            */
/* ------------------------------------------------------------------ */

function AboutDesktop({ story }) {
  const ref = useRef(null);
  const [active, setActive] = useState(0);

  // 1. Scroll progress
  const { scrollYProgress } = useScroll({ target: ref });

  // 2. Responsive fast spring
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 170,
    damping: 24,
    restDelta: 0.0001,
  });

  // 3. Desktop horizontal track
  const desktopX = useTransform(smoothProgress, [0, 1], ["0%", "-66.666%"]);

  // 4. Background
  const background = useTransform(
    smoothProgress,
    [0, 0.5, 1],
    ["#000000", "#080706", "#0c0a07"],
  );

  // How far each slide is from the centre: -1 (arriving) → 0 (centred) → 1 (leaving)
  const focus1 = useTransform(smoothProgress, (v) => v * 2);
  const focus2 = useTransform(smoothProgress, (v) => v * 2 - 1);
  const focus3 = useTransform(smoothProgress, (v) => v * 2 - 2);

  useMotionValueEvent(smoothProgress, "change", (v) => {
    setActive(Math.max(0, Math.min(2, Math.round(v * 2))));
  });

  // Cursor-following glow
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const gx = useSpring(mx, { stiffness: 120, damping: 20 });
  const gy = useSpring(my, { stiffness: 120, damping: 20 });
  const glow = useMotionTemplate`radial-gradient(520px circle at ${gx}px ${gy}px, rgba(198,167,94,0.13), transparent 65%)`;

  const handlePointerMove = (event) => {
    if (event.pointerType !== "mouse") return;
    const rect = event.currentTarget.getBoundingClientRect();
    mx.set(event.clientX - rect.left);
    my.set(event.clientY - rect.top);
  };

  return (
    <motion.section
      ref={ref}
      style={{ background }}
      className="relative h-[320vh] text-white selection:bg-[#C6A75E] selection:text-black"
    >
      <div
        onPointerMove={handlePointerMove}
        className="sticky top-0 flex h-screen items-center overflow-hidden"
      >
        {/* Ambient radial glow */}
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(198,167,94,0.06)_0%,transparent_70%)]" />
        {/* Cursor glow */}
        <motion.div
          aria-hidden="true"
          style={{ backgroundImage: glow }}
          className="pointer-events-none absolute inset-0"
        />

        {/* Gold dust drifting at different depths */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          {DUST.map(([left, top, size, depth, seconds], i) => (
            <Dust
              key={i}
              progress={smoothProgress}
              left={left}
              top={top}
              size={size}
              depth={depth}
              seconds={seconds}
            />
          ))}
        </div>

        {/* Horizontal sliding track */}
        <motion.div className="flex h-full w-[300vw] [will-change:transform]" style={{ x: desktopX }}>
          <DesktopSlide1 story={story} focus={focus1} progress={smoothProgress} />
          <DesktopSlide2 story={story} focus={focus2} />
          <DesktopSlide3 story={story} focus={focus3} />
        </motion.div>

        {/* Desktop chrome: vertical label, counter and progress */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <p className="absolute left-6 top-1/2 origin-left -translate-y-1/2 -rotate-90 whitespace-nowrap text-[10px] font-bold uppercase tracking-[0.5em] text-white/30">
            About · The Story
          </p>

          <div className="absolute bottom-8 left-1/2 flex w-[min(520px,60vw)] -translate-x-1/2 items-center gap-4">
            <span className="font-mono text-[11px] tracking-[0.2em] text-[#C6A75E]">
              {pad(active + 1)}
            </span>
            <div className="relative h-px flex-1 bg-white/15">
              <motion.div
                style={{ scaleX: smoothProgress }}
                className="absolute inset-0 origin-left bg-[#C6A75E]"
              />
              {[0, 50, 100].map((p) => (
                <span
                  key={p}
                  className="absolute top-1/2 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#C6A75E]"
                  style={{ left: `${p}%` }}
                />
              ))}
            </div>
            <span className="font-mono text-[11px] tracking-[0.2em] text-white/40">03</span>
          </div>
        </div>
      </div>
    </motion.section>
  );
}

/* ------------------------------------------------------------------ */
/*  Entry point                                                        */
/* ------------------------------------------------------------------ */

export default function AboutHorizontal() {
  const story = useAboutStory();
  const isMobile = useIsMobile();
  return isMobile ? <AboutMobile story={story} /> : <AboutDesktop story={story} />;
}
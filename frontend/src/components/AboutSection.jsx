import {
  // eslint-disable-next-line no-unused-vars
  motion,
  useScroll,
  useTransform,
  useSpring,
  useMotionValue,
  useReducedMotion,
  useMotionValueEvent,
} from "framer-motion";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { api } from "../api/client.js";

/* ------------------------------------------------------------------ */
/*  Data & constants                                                   */
/* ------------------------------------------------------------------ */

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

const DESKTOP_QUERY = "(min-width: 768px) and (min-height: 600px)";
const EASE = [0.22, 1, 0.36, 1];
const RAD_TO_DEG = 180 / Math.PI;

// Desktop scroll timeline (0 → 1)
const FLIGHT_END = 0.26; // the plane reaches the centre
const OPEN_END = 0.38; // the plane has opened into a flat sheet and is hung up
const FOLD_START = 0.4; // the sheet starts unfolding into chapters
const FOLD_END = 0.9; // fully open

// The flight route in a 1000 x 600 sky. It ends at the centre (500,300).
const FLIGHT_PATH =
  "M -60 500 C 100 540 250 300 380 330 C 520 360 520 120 650 160 C 780 200 700 400 580 360 C 500 335 500 300 500 300";

// The sheet's silhouette: a paper plane (nose up) that morphs into a rectangle.
// Both have 8 points so the browser can blend between them.
const DART =
  "polygon(50% 0%, 50% 0%, 50% 0%, 100% 80%, 58% 94%, 50% 100%, 42% 94%, 0% 80%)";
const RECT =
  "polygon(0% 0%, 50% 0%, 100% 0%, 100% 50%, 100% 100%, 50% 100%, 0% 100%, 0% 50%)";

const STARS = [
  [8, 12], [18, 30], [27, 8], [36, 22], [48, 10], [58, 26],
  [66, 14], [74, 34], [84, 9], [91, 24], [14, 48], [44, 40],
];

const GRAIN =
  "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='220' height='220'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.8' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 .5  0 0 0 0 .4  0 0 0 0 .2  0 0 0 .5 0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>\")";

const pad = (n) => String(n).padStart(2, "0");
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const itemKey = (item, index) => `${index}-${item.title}`;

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

/* ------------------------------------------------------------------ */
/*  Real pendulum physics                                              */
/* ------------------------------------------------------------------ */

// A damped pendulum:  angle'' = -ω₀² · sin(angle) - c · angle'
// Integrated every frame. `kick` adds angular velocity (wind, scroll, a push),
// and the loop sleeps by itself once the swing has died down.
function usePendulum({ freq = 1.9, damping = 0.45, limit = 0.75 } = {}) {
  const angle = useMotionValue(0);
  const omega = useMotionValue(0);
  const state = useRef({ a: 0, w: 0, raf: 0, last: 0 });

  const run = useCallback(() => {
    const st = state.current;
    if (st.raf) return;
    st.last = performance.now();

    const tick = (now) => {
      const dt = Math.min(0.033, (now - st.last) / 1000);
      st.last = now;
      const k = freq * freq;

      for (let i = 0; i < 3; i += 1) {
        const h = dt / 3;
        st.w += (-k * Math.sin(st.a) - damping * st.w) * h;
        st.a += st.w * h;
      }

      // soft stop if it ever swings too wide
      if (st.a > limit) {
        st.a = limit;
        st.w *= -0.3;
      } else if (st.a < -limit) {
        st.a = -limit;
        st.w *= -0.3;
      }

      angle.set(st.a);
      omega.set(st.w);

      if (Math.abs(st.a) < 0.0004 && Math.abs(st.w) < 0.0008) {
        st.a = 0;
        st.w = 0;
        angle.set(0);
        omega.set(0);
        st.raf = 0;
        return;
      }
      st.raf = requestAnimationFrame(tick);
    };

    st.raf = requestAnimationFrame(tick);
  }, [angle, omega, freq, damping, limit]);

  const kick = useCallback(
    (impulse) => {
      state.current.w += impulse;
      run();
    },
    [run],
  );

  const reset = useCallback(() => {
    const st = state.current;
    cancelAnimationFrame(st.raf);
    st.raf = 0;
    st.a = 0;
    st.w = 0;
    angle.set(0);
    omega.set(0);
  }, [angle, omega]);

  useEffect(() => () => cancelAnimationFrame(state.current.raf), []);

  return { angle, omega, kick, reset };
}

/* ------------------------------------------------------------------ */
/*  Shared pieces                                                      */
/* ------------------------------------------------------------------ */

function SectionHeading({ className = "" }) {
  return (
    <header className={className}>
      <p className="text-[11px] font-bold uppercase tracking-[0.3em] text-[#80621F]">
        Our Story
      </p>
      <h2
        data-camera-type
        className="mt-2 font-serif text-3xl font-light leading-tight text-gray-900 lg:text-4xl"
      >
        The heart behind the lens
      </h2>
    </header>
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

// A little origami plane, pointing right, centred on (0,0). Used on mobile.
function PlaneShape() {
  return (
    <g>
      <polygon points="30,0 -26,-22 -10,2" fill="#ffffff" />
      <polygon points="30,0 -10,2 -4,15" fill="#e4dccb" />
      <polygon points="-10,2 -26,-22 -4,15" fill="#cfc5ad" />
      <line x1="30" y1="0" x2="-10" y2="2" stroke="#b9ad92" strokeWidth="0.8" />
    </g>
  );
}

function Pin({ className = "" }) {
  return (
    <span
      aria-hidden="true"
      className={`block h-3.5 w-3.5 rounded-full bg-[radial-gradient(circle_at_30%_30%,#f3e2b3,#C6A75E_55%,#80621F)] shadow-[0_2px_4px_rgba(0,0,0,0.5)] ${className}`}
    />
  );
}

/* ------------------------------------------------------------------ */
/*  Mobile: cards hang from twine and swing on spring physics          */
/* ------------------------------------------------------------------ */

function MobileCard({ item, index, total }) {
  return (
    <motion.li
      initial={{ opacity: 0, y: -50, rotate: index % 2 ? -11 : 11 }}
      whileInView={{ opacity: 1, y: 0, rotate: 0 }}
      viewport={{ once: true, margin: "0px 0px -10% 0px" }}
      transition={{
        opacity: { duration: 0.5 },
        y: { duration: 0.9, ease: EASE },
        // an under-damped spring: it overshoots and swings, then settles
        rotate: { type: "spring", stiffness: 38, damping: 2.4, mass: 1 },
      }}
      drag="x"
      dragSnapToOrigin
      dragElastic={0.5}
      dragTransition={{ bounceStiffness: 110, bounceDamping: 6 }}
      whileDrag={{ rotate: 0 }}
      style={{ transformOrigin: "50% -34px" }}
      className="relative mt-9 cursor-grab touch-pan-y active:cursor-grabbing"
    >
      {/* twine + pin */}
      <span
        aria-hidden="true"
        className="absolute -top-[34px] left-1/2 h-[34px] w-px bg-gradient-to-b from-[#C6A75E]/0 to-[#C6A75E]"
      />
      <Pin className="absolute -top-[7px] left-1/2 z-10 -translate-x-1/2" />

      <div className="relative overflow-hidden bg-[#fbf7ee] p-6 shadow-[0_24px_50px_rgba(0,0,0,0.45)]">
        <div
          aria-hidden="true"
          className="absolute inset-0 opacity-40 mix-blend-multiply"
          style={{ backgroundImage: GRAIN }}
        />
        <div className="relative">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#80621F]">
              {item.tag || "HIGHLIGHT"}
            </span>
            <span
              aria-hidden="true"
              className="font-serif text-5xl italic leading-none text-transparent"
              style={{ WebkitTextStroke: "1px rgba(128,98,31,0.45)" }}
            >
              {pad(index + 1)}
            </span>
          </div>
          <h3 className="mt-1 font-serif text-3xl font-light italic leading-tight text-[#1b160d]">
            {item.title}
          </h3>
          <div aria-hidden="true" className="my-3 h-px w-16 bg-[#C6A75E]" />
          <p className="text-[15px] font-light leading-7 text-[#3a3122]">
            {item.text}
          </p>
          <p className="mt-4 text-right font-mono text-[10px] tracking-[0.2em] text-[#80621F]/70">
            {pad(index + 1)}/{pad(total)}
          </p>
        </div>
      </div>
    </motion.li>
  );
}

function MobileStory({ highlights }) {
  return (
    <section
      data-navbar-theme="dark"
      className="relative overflow-hidden bg-[#0C0A07] px-5 pb-20 pt-16 text-white"
    >
      {STARS.slice(0, 8).map(([x, y], i) => (
        <span
          key={i}
          aria-hidden="true"
          className="absolute h-1 w-1 animate-pulse rounded-full bg-white/70"
          style={{ left: `${x}%`, top: `${y * 0.5}%`, animationDelay: `${i * 0.3}s` }}
        />
      ))}

      {/* the plane flies across once */}
      <motion.svg
        aria-hidden="true"
        viewBox="-30 -26 64 52"
        initial={{ x: "-25vw", y: 40, rotate: 12, opacity: 1 }}
        whileInView={{
          x: "115vw",
          y: [40, -10, 25, -25],
          rotate: [12, -18, 14, -10],
          opacity: [1, 1, 1, 0],
        }}
        viewport={{ once: true }}
        transition={{ duration: 2.6, ease: "easeInOut" }}
        className="pointer-events-none absolute left-0 top-10 z-10 h-8 w-11"
      >
        <PlaneShape />
      </motion.svg>

      <header className="relative mb-6 text-center">
        <p className="text-[11px] font-bold uppercase tracking-[0.3em] text-[#C6A75E]">
          Our Story
        </p>
        <h2
          data-camera-type
          className="mt-2 font-serif text-3xl font-light leading-tight text-white"
        >
          The heart behind the lens
        </h2>
        <p className="mt-3 text-[11px] uppercase tracking-[0.25em] text-white/50">
          Give a card a tug
        </p>
      </header>

      <ul aria-label="Our story highlights" className="relative space-y-4">
        {highlights.map((item, index) => (
          <MobileCard
            key={itemKey(item, index)}
            item={item}
            index={index}
            total={highlights.length}
          />
        ))}
      </ul>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/*  Desktop: Paper Flight — the plane IS the letter, and it hangs      */
/* ------------------------------------------------------------------ */

function PaperFace({ children, shade, back = false, clip }) {
  return (
    <motion.div
      className="absolute inset-0 overflow-hidden bg-[#fbf7ee] [backface-visibility:hidden]"
      style={{
        WebkitBackfaceVisibility: "hidden",
        transform: back ? "rotateY(180deg)" : undefined,
        clipPath: clip,
      }}
    >
      <div
        aria-hidden="true"
        className="absolute inset-0 opacity-40 mix-blend-multiply"
        style={{ backgroundImage: GRAIN }}
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-black"
      />
      {children}
      <motion.div
        aria-hidden="true"
        style={{ opacity: shade }}
        className="pointer-events-none absolute inset-0 bg-black"
      />
    </motion.div>
  );
}

// The shaded wings and centre crease that make the sheet read as a plane.
function PlaneFolds({ keel }) {
  return (
    <motion.svg
      aria-hidden="true"
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      style={{ opacity: keel }}
      className="pointer-events-none absolute inset-0 h-full w-full"
    >
      <polygon points="50,0 100,80 58,94 50,100" fill="rgba(70,50,15,0.28)" />
      <polygon points="50,0 0,80 42,94 50,100" fill="rgba(255,255,255,0.35)" />
      <line x1="50" y1="0" x2="50" y2="100" stroke="rgba(70,50,15,0.45)" strokeWidth="0.6" />
      <line x1="50" y1="0" x2="100" y2="80" stroke="rgba(70,50,15,0.3)" strokeWidth="0.5" />
      <line x1="50" y1="0" x2="0" y2="80" stroke="rgba(70,50,15,0.2)" strokeWidth="0.5" />
    </motion.svg>
  );
}

// One panel of the accordion letter. The next panel is nested inside it and
// hinges off its right edge, so they fold and unfold like real paper. While the
// letter swings, every hinge also flexes a little (the `flex` value), so the
// folds ripple like hanging cloth.
function FoldPanel({ highlights, index, progress, open }) {
  const total = highlights.length;
  const item = highlights[index];
  const span = (FOLD_END - FOLD_START) / Math.max(total - 1, 1);
  const start = FOLD_START + (index - 1) * span;
  const sign = index % 2 === 1 ? 1 : -1;
  const isRoot = index === 0;

  const base = useTransform(
    progress,
    [isRoot ? 0 : start, isRoot ? 1 : start + span],
    [isRoot ? 0 : sign * 168, 0],
  );
  const rotateY = useTransform([base, open.flex], ([b, f]) =>
    isRoot ? b : b + sign * f,
  );
  const shade = useTransform(
    progress,
    [isRoot ? 0 : start, isRoot ? 1 : start + span],
    [isRoot ? 0 : 0.6, 0],
  );

  const style = {
    width: "var(--pw)",
    height: "var(--ph)",
    rotateY,
    transformOrigin: "0% 50%",
    transformStyle: "preserve-3d",
    position: isRoot ? "relative" : "absolute",
    left: isRoot ? undefined : "100%",
    top: isRoot ? undefined : 0,
  };
  // The folded stack stays hidden until the plane has finished opening
  if (index === 1) style.opacity = open.reveal;

  return (
    <motion.div style={style}>
      <PaperFace shade={shade} clip={isRoot ? open.clip : undefined}>
        {isRoot && <PlaneFolds keel={open.keel} />}
        <motion.div
          style={{ opacity: isRoot ? open.content : 1 }}
          className="relative flex h-full flex-col p-5"
        >
          <div className="flex items-start justify-between gap-2">
            <span className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#80621F]">
              {item.tag || "HIGHLIGHT"}
            </span>
            <span
              aria-hidden="true"
              className="font-serif text-5xl italic leading-none text-transparent"
              style={{ WebkitTextStroke: "1px rgba(128,98,31,0.45)" }}
            >
              {pad(index + 1)}
            </span>
          </div>
          <h3 className="mt-2 font-serif text-2xl font-light italic leading-tight text-[#1b160d] lg:text-3xl">
            {item.title}
          </h3>
          <div aria-hidden="true" className="my-3 h-px w-14 bg-[#C6A75E]" />
          <p className="text-[13px] font-light leading-6 text-[#3a3122] lg:text-sm lg:leading-7">
            {item.text}
          </p>
          <p className="mt-auto pt-3 font-mono text-[10px] tracking-[0.2em] text-[#80621F]/70">
            {pad(index + 1)}/{pad(total)}
          </p>
        </motion.div>
      </PaperFace>

      {/* back: plain paper with a wax seal */}
      <PaperFace shade={shade} back>
        <div className="flex h-full items-center justify-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-[#C6A75E]/80 text-xl text-[#fbf7ee] shadow-inner">
            ✦
          </span>
        </div>
      </PaperFace>

      {index < total - 1 && (
        <FoldPanel
          highlights={highlights}
          index={index + 1}
          progress={progress}
          open={open}
        />
      )}
    </motion.div>
  );
}

function SkyLayer({ progress, fill, shift, height, d }) {
  const x = useTransform(progress, [0, 1], [0, -shift]);
  return (
    <motion.svg
      aria-hidden="true"
      viewBox="0 0 1200 300"
      preserveAspectRatio="none"
      style={{
        x,
        height,
        filter: "drop-shadow(0 -8px 14px rgba(0,0,0,0.35))",
      }}
      className="pointer-events-none absolute -left-[15%] bottom-0 w-[130%]"
    >
      <path d={d} fill={fill} />
    </motion.svg>
  );
}

function DesktopStory({ highlights }) {
  const containerRef = useRef(null);
  const svgRef = useRef(null);
  const pathRef = useRef(null);
  const lastProgress = useRef(0);
  const total = highlights.length;

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start start", "end end"],
  });
  const progress = useSpring(scrollYProgress, {
    stiffness: 80,
    damping: 24,
    restDelta: 0.0005,
  });

  // Two pendulums: a side-to-side swing and a swing toward / away from you
  const roll = usePendulum({ freq: 1.9, damping: 0.45 });
  const pitch = usePendulum({ freq: 1.45, damping: 0.4 });
  const hangerRoll = useTransform(roll.angle, (a) => a * RAD_TO_DEG);
  const hangerPitch = useTransform(pitch.angle, (a) => a * RAD_TO_DEG);
  const shadowX = useTransform(roll.angle, (a) => a * 240);
  const shadowScale = useTransform(pitch.angle, (a) => 1 + a * 0.35);

  // The sheet's position while it flies (pixels from the stage centre)
  const flyX = useMotionValue(-2000);
  const flyY = useMotionValue(0);
  const flyRotate = useMotionValue(0);

  // Plane → sheet
  const sheetScale = useTransform(
    progress,
    [0, FLIGHT_END, 0.33, OPEN_END],
    [0.22, 0.22, 1.05, 1],
  );
  const sheetTilt = useTransform(progress, [0, FLIGHT_END, OPEN_END], [52, 52, 0]);
  const open = {
    clip: useTransform(progress, [FLIGHT_END, OPEN_END], [DART, RECT]),
    keel: useTransform(progress, [FLIGHT_END, OPEN_END - 0.04], [1, 0]),
    content: useTransform(progress, [OPEN_END - 0.04, OPEN_END], [0, 1]),
    reveal: useTransform(progress, [OPEN_END - 0.02, OPEN_END], [0, 1]),
    // hinges flex against the swing, like cloth
    flex: useTransform(pitch.omega, (w) => w * 9),
  };

  // Landing ripple and trail
  const ringScale = useTransform(progress, [FLIGHT_END - 0.01, OPEN_END], [0.2, 3.4]);
  const ringOpacity = useTransform(
    progress,
    [FLIGHT_END - 0.01, FLIGHT_END + 0.02, OPEN_END],
    [0, 0.7, 0],
  );
  const trail = useTransform(progress, [0, FLIGHT_END], [0, 1]);
  const trailOpacity = useTransform(progress, [FLIGHT_END, OPEN_END], [1, 0]);

  // Twine lowers from the hook, the pin clips on, a shadow appears on the wall
  const twineScale = useTransform(progress, [OPEN_END - 0.05, OPEN_END], [0, 1]);
  const pinOpacity = useTransform(progress, [OPEN_END - 0.012, OPEN_END], [0, 1]);
  const shadowOpacity = useTransform(progress, [OPEN_END - 0.02, OPEN_END], [0, 0.45]);

  // Accordion: slide left as it opens so the whole letter ends up centred
  const unfold = useTransform(progress, [FOLD_START, FOLD_END], [0, 1]);
  const letterX = useTransform(unfold, [0, 1], ["0%", `${-(total - 1) * 50}%`]);

  const moonY = useTransform(progress, [0, 1], [0, -70]);
  const hintOpacity = useTransform(progress, [0, 0.04], [1, 0]);
  const brushOpacity = useTransform(progress, [0.9, 0.96], [0, 1]);

  const placeSheet = (value) => {
    const svg = svgRef.current;
    const path = pathRef.current;
    if (!svg || !path) return;
    const matrix = svg.getScreenCTM();
    if (!matrix) return;

    const t = clamp01(value / FLIGHT_END);
    const length = path.getTotalLength();
    const d = t * length;
    const a = path.getPointAtLength(Math.max(0, d - 2));
    const b = path.getPointAtLength(Math.min(length, d + 2));
    const p = path.getPointAtLength(d);

    const rect = svg.getBoundingClientRect();
    const screenX = matrix.a * p.x + matrix.c * p.y + matrix.e;
    const screenY = matrix.b * p.x + matrix.d * p.y + matrix.f;
    flyX.set(screenX - (rect.left + rect.width / 2));
    flyY.set(screenY - (rect.top + rect.height / 2));

    // the plane's nose points up in the sheet, so heading + 90°
    let heading = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI + 90;
    heading = ((heading + 540) % 360) - 180;
    const wobble = Math.sin(t * 30) * 7 * (1 - t);
    const settle = clamp01((t - 0.85) / 0.15);
    flyRotate.set((heading + wobble) * (1 - settle));
  };

  useEffect(() => {
    placeSheet(progress.get());
    const onResize = () => placeSheet(progress.get());
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useMotionValueEvent(progress, "change", (value) => {
    placeSheet(value);

    const previous = lastProgress.current;
    lastProgress.current = value;

    // Not hung up yet: keep everything still
    if (value < OPEN_END - 0.02) {
      roll.reset();
      pitch.reset();
      return;
    }

    // The moment it gets hung on the twine, it swings
    if (previous < OPEN_END && value >= OPEN_END) {
      roll.kick(0.9);
      pitch.kick(0.8);
    }

    // Scrolling stirs the air around the letter
    const delta = value - previous;
    pitch.kick(delta * 16);
    roll.kick(delta * 10 * Math.sin(value * 37));
  });

  // Brushing the letter with the cursor pushes it
  const handlePointerMove = (event) => {
    if (event.pointerType !== "mouse" || progress.get() < OPEN_END) return;
    const w = window.innerWidth;
    const h = window.innerHeight;
    const pw = Math.min(320, (w * 0.8) / total);
    const ph = Math.min(h * 0.6, 520);
    const left = w / 2 - (pw * total) / 2;
    const top = h / 2 - ph / 2;
    const { clientX: x, clientY: y } = event;
    if (x < left || x > left + pw * total || y < top || y > top + ph) return;

    const lever = 0.25 + 0.75 * clamp01((y - top) / ph);
    roll.kick(-event.movementX * 0.009 * lever);
    pitch.kick(event.movementY * 0.004 * lever);
  };

  return (
    <section
      ref={containerRef}
      data-navbar-theme="dark"
      style={{ height: `${180 + total * 90}vh` }}
      className="relative bg-black text-white selection:bg-[#C6A75E] selection:text-black"
    >
      <div
        onPointerMove={handlePointerMove}
        className="sticky top-0 h-screen overflow-hidden"
        style={{
          "--pw": `min(320px, calc(80vw / ${total}))`,
          "--ph": "min(60vh, 520px)",
        }}
      >
        {/* night sky */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-black"
        />
        {STARS.map(([x, y], i) => (
          <span
            key={i}
            aria-hidden="true"
            className="absolute h-1 w-1 animate-pulse rounded-full bg-white/70"
            style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${i * 0.35}s` }}
          />
        ))}
        <motion.div
          aria-hidden="true"
          style={{ y: moonY }}
          className="absolute right-[12%] top-[14%] h-24 w-24 rounded-full bg-[#f3e2b3] shadow-[0_0_90px_rgba(243,226,179,0.5)]"
        />

        {/* paper-cut hills, each moving at its own speed */}
        <SkyLayer
          progress={progress}
          fill="#161d33"
          shift={70}
          height="42%"
          d="M0 150 C 150 80 300 210 450 140 S 750 50 900 130 S 1100 190 1200 110 L1200 300 L0 300 Z"
        />
        <SkyLayer
          progress={progress}
          fill="#1d2744"
          shift={150}
          height="32%"
          d="M0 120 C 120 190 280 60 430 130 S 700 210 860 120 S 1100 60 1200 150 L1200 300 L0 300 Z"
        />
        <SkyLayer
          progress={progress}
          fill="#27345a"
          shift={260}
          height="21%"
          d="M0 140 C 180 60 320 200 520 120 S 860 190 1010 110 S 1150 130 1200 100 L1200 300 L0 300 Z"
        />

        {/* progress hairline */}
        <motion.div
          aria-hidden="true"
          style={{ scaleX: progress }}
          className="absolute left-0 top-0 h-[3px] w-full origin-left bg-[#C6A75E]"
        />

        {/* heading (left, so the twine has the middle to itself) */}
        <header className="absolute left-8 top-8 z-20 text-left lg:left-12">
          <p className="text-[10px] font-bold uppercase tracking-[0.35em] text-[#C6A75E]">
            Our Story
          </p>
          <h2
            data-camera-type
            className="mt-1 font-serif text-2xl font-light text-white lg:text-3xl"
          >
            The heart behind the lens
          </h2>
        </header>

        {/* the flight route (the plane itself is the sheet below) */}
        <svg
          ref={svgRef}
          aria-hidden="true"
          viewBox="0 0 1000 600"
          preserveAspectRatio="xMidYMid slice"
          className="pointer-events-none absolute inset-0 z-10 h-full w-full"
        >
          <motion.g style={{ opacity: trailOpacity }}>
            <path
              ref={pathRef}
              d={FLIGHT_PATH}
              fill="none"
              stroke="#C6A75E"
              strokeOpacity="0.25"
              strokeWidth="1.5"
              strokeDasharray="3 9"
              strokeLinecap="round"
            />
            <motion.path
              d={FLIGHT_PATH}
              fill="none"
              stroke="#C6A75E"
              strokeOpacity="0.7"
              strokeWidth="2"
              strokeLinecap="round"
              style={{ pathLength: trail }}
            />
          </motion.g>
        </svg>

        {/* landing ripple */}
        <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
          <motion.span
            aria-hidden="true"
            style={{ scale: ringScale, opacity: ringOpacity }}
            className="block h-48 w-48 rounded-full border border-[#C6A75E]"
          />
        </div>

        {/* soft shadow of the letter on the wall — it slides as the letter swings */}
        <motion.div
          aria-hidden="true"
          style={{
            x: shadowX,
            y: 22,
            scale: shadowScale,
            opacity: shadowOpacity,
            width: `calc(var(--pw) * ${total})`,
            height: "var(--ph)",
            marginLeft: `calc(var(--pw) * ${total} / -2)`,
            marginTop: "calc(var(--ph) / -2)",
            filter: "blur(30px)",
          }}
          className="pointer-events-none absolute left-1/2 top-1/2 z-[5] bg-black"
        />

        {/* fixed hook the twine hangs from */}
        <motion.span
          aria-hidden="true"
          style={{ opacity: pinOpacity }}
          className="absolute left-1/2 top-1.5 z-10 -ml-[7px]"
        >
          <Pin />
        </motion.span>

        {/* The hanging assembly. Its origin is the hook at the top of the stage,
            so everything below it swings as one pendulum. */}
        <div
          className="absolute inset-0 z-10"
          style={{ perspective: 2400 }}
        >
          <motion.div
            style={{
              position: "absolute",
              left: "50%",
              top: 0,
              width: 0,
              height: 0,
              rotateZ: hangerRoll,
              rotateX: hangerPitch,
              transformOrigin: "0px 0px",
              transformStyle: "preserve-3d",
            }}
          >
            {/* twine */}
            <motion.span
              aria-hidden="true"
              style={{
                scaleY: twineScale,
                transformOrigin: "50% 0%",
                height: "calc(50vh - var(--ph) / 2)",
              }}
              className="absolute left-0 top-0 block w-px -translate-x-1/2 bg-gradient-to-b from-[#C6A75E]/40 to-[#C6A75E]"
            />

            {/* the paper: flies as a plane, opens into a sheet, unfolds into the letter */}
            <motion.div
              style={{
                position: "absolute",
                left: 0,
                top: "calc(50vh - var(--ph) / 2)",
                marginLeft: "calc(var(--pw) / -2)",
                x: flyX,
                y: flyY,
                rotateZ: flyRotate,
                rotateX: sheetTilt,
                scale: sheetScale,
                transformStyle: "preserve-3d",
                width: "var(--pw)",
                height: "var(--ph)",
              }}
            >
              <motion.div
                role="group"
                aria-label="Our story, unfolding"
                style={{
                  x: letterX,
                  transformStyle: "preserve-3d",
                  width: "var(--pw)",
                  height: "var(--ph)",
                  position: "relative",
                }}
              >
                <FoldPanel
                  highlights={highlights}
                  index={0}
                  progress={progress}
                  open={open}
                />
              </motion.div>
            </motion.div>

            {/* the pin that clips the twine to the paper */}
            <motion.span
              aria-hidden="true"
              style={{
                opacity: pinOpacity,
                position: "absolute",
                left: -7,
                top: "calc(50vh - var(--ph) / 2 - 8px)",
                transform: "translateZ(10px)",
              }}
            >
              <Pin />
            </motion.span>
          </motion.div>
        </div>

        <motion.p
          aria-hidden="true"
          style={{ opacity: hintOpacity }}
          className="absolute bottom-6 left-1/2 z-20 -translate-x-1/2 text-[10px] uppercase tracking-[0.3em] text-white/60"
        >
          Scroll to send the plane
        </motion.p>
        <motion.p
          aria-hidden="true"
          style={{ opacity: brushOpacity }}
          className="absolute bottom-6 left-1/2 z-20 -translate-x-1/2 text-[10px] uppercase tracking-[0.3em] text-white/60"
        >
          Brush the letter with your cursor
        </motion.p>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/*  Desktop with reduced motion                                        */
/* ------------------------------------------------------------------ */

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
              <CardContent item={item} index={index} total={highlights.length} />
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/*  Main component                                                     */
/* ------------------------------------------------------------------ */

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
  // key remounts the scene if the API returns a different number of chapters
  return <DesktopStory key={highlights.length} highlights={highlights} />;
}
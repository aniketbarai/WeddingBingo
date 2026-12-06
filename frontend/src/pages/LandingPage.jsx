import { useEffect, useRef, useState } from "react";
// eslint-disable-next-line no-unused-vars
import { motion, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform } from "framer-motion";
import { ArrowDown, ArrowUpRight, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";
import { api } from "../api/client.js";
import HomeSocialTab from "../components/HomeSocialTab.jsx";

const DEFAULT_HERO = {
  subtitle: "Luxury wedding photography that tells your timeless love story.",
  ctaLabel: "View Testimonials",
  backgroundImage: "https://ik.imagekit.io/weddingbingo/wb_hero.jpg",
  rotatingPhrases: [
    { text: "the quiet glances", color: "gold" },
    { text: "the loudest laughter", color: "white" },
    { text: "the almost-missed moments", color: "gold" },
    { text: "the way it felt", color: "white" },
  ],
};

const EASE = [0.22, 1, 0.36, 1];

function TypewriterPhrase({ phrases }) {
  const reduceMotion = useReducedMotion();
  const [wordIndex, setWordIndex] = useState(0);
  const [displayedText, setDisplayedText] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);
  const safePhrases = phrases.length ? phrases : DEFAULT_HERO.rotatingPhrases;
  const safeIndex = wordIndex % safePhrases.length;
  const currentPhrase = safePhrases[safeIndex] || DEFAULT_HERO.rotatingPhrases[0];
  const fullText = String(currentPhrase.text || "");

  useEffect(() => {
    if (reduceMotion || !fullText) return undefined;

    const isAtEnd = !isDeleting && displayedText === fullText;
    const isAtStart = isDeleting && displayedText.length === 0;
    const delay = isAtEnd ? 1450 : isAtStart ? 180 : isDeleting ? 26 : 48;
    const timer = window.setTimeout(() => {
      if (isAtEnd) {
        setIsDeleting(true);
      } else if (isAtStart) {
        setIsDeleting(false);
        setWordIndex((current) => (current + 1) % safePhrases.length);
      } else if (isDeleting) {
        setDisplayedText(fullText.slice(0, Math.max(0, displayedText.length - 1)));
      } else {
        setDisplayedText(fullText.slice(0, displayedText.length + 1));
      }
    }, delay);

    return () => window.clearTimeout(timer);
  }, [displayedText, fullText, isDeleting, reduceMotion, safePhrases.length]);

  return (
    <span className="hero-film__phrase-text">
      <span aria-hidden="true" className={currentPhrase.color === "white" ? "text-white" : "text-[#EAD9A7]"}>
        {reduceMotion ? fullText : displayedText}
      </span>
      <span className="sr-only">{fullText}</span>
      {!reduceMotion && <span aria-hidden="true" className="hero-film__caret" />}
    </span>
  );
}

const LandingPage = () => {
  const heroRef = useRef(null);
  const reduceMotion = useReducedMotion();
  const [hero, setHero] = useState(DEFAULT_HERO);
  const [cursorActive, setCursorActive] = useState(false);
  const phraseKey = hero.rotatingPhrases.map((phrase) => phrase.text).join("|");

  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const smoothPointerX = useSpring(pointerX, { stiffness: 90, damping: 24, mass: 0.55 });
  const smoothPointerY = useSpring(pointerY, { stiffness: 90, damping: 24, mass: 0.55 });
  const cursorX = useMotionValue(-200);
  const cursorY = useMotionValue(-200);
  const smoothCursorX = useSpring(cursorX, { stiffness: 180, damping: 24 });
  const smoothCursorY = useSpring(cursorY, { stiffness: 180, damping: 24 });

  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"],
  });
  const imageX = useTransform(smoothPointerX, [-1, 1], [15, -15]);
  const imageY = useTransform(smoothPointerY, [-1, 1], [10, -10]);
  const imageScale = useTransform(scrollYProgress, [0, 1], [1.02, 1.2]);
  const scrollY = useTransform(scrollYProgress, [0, 1], [0, 110]);
  const textY = useTransform(scrollYProgress, [0, 0.8], [0, -70]);
  const textX = useTransform(smoothPointerX, [-1, 1], [-5, 5]);
  const textOpacity = useTransform(scrollYProgress, [0, 0.72], [1, 0]);

  useEffect(() => {
    let active = true;
    api
      .get("/api/home-content")
      .then(({ data }) => {
        const content = data?.content?.hero;
        if (!active || !content) return;
        const phrases = Array.isArray(content.rotatingPhrases)
          ? content.rotatingPhrases.filter(
              (phrase) => typeof phrase?.text === "string" && phrase.text.trim(),
            )
          : [];
        setHero({
          subtitle: content.subtitle || DEFAULT_HERO.subtitle,
          ctaLabel: content.ctaLabel || DEFAULT_HERO.ctaLabel,
          backgroundImage: content.backgroundImage || DEFAULT_HERO.backgroundImage,
          rotatingPhrases: phrases.length ? phrases : DEFAULT_HERO.rotatingPhrases,
        });
      })
      .catch(() => {
        // Keep the default hero content on error.
      });
    return () => {
      active = false;
    };
  }, []);

  const handlePointerMove = (event) => {
    if (reduceMotion || event.pointerType !== "mouse" || !heroRef.current) return;
    const bounds = heroRef.current.getBoundingClientRect();
    const localX = event.clientX - bounds.left;
    const localY = event.clientY - bounds.top;
    pointerX.set((localX / bounds.width) * 2 - 1);
    pointerY.set((localY / bounds.height) * 2 - 1);
    cursorX.set(localX);
    cursorY.set(localY);
    setCursorActive(true);
  };

  const handlePointerLeave = () => {
    setCursorActive(false);
    pointerX.set(0);
    pointerY.set(0);
  };

  const handleScrollTo = (id) => {
    document.getElementById(id)?.scrollIntoView({
      behavior: reduceMotion ? "auto" : "smooth",
    });
  };

  return (
    <section
      ref={heroRef}
      id="home"
      data-navbar-theme="dark"
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className="hero-film hero-grain relative min-h-[100svh] w-full overflow-hidden bg-[#080807] text-white selection:bg-[#EAD9A7] selection:text-black"
    >
      <motion.div style={{ y: scrollY }} className="hero-film__backdrop">
        <motion.img
          style={{ x: imageX, y: imageY, scale: imageScale }}
          src={hero.backgroundImage}
          alt="A couple framed by a geometric sculpture on a beach at sunset"
          width={1920}
          height={1080}
          fetchPriority="high"
          decoding="async"
          initial={{ opacity: 0, filter: "blur(10px)" }}
          animate={{ opacity: 1, filter: "blur(0px)" }}
          transition={{ duration: 1.8, ease: EASE }}
          className="hero-film__image"
        />
      </motion.div>
      <div aria-hidden="true" className="hero-film__shade" />
      <div aria-hidden="true" className="hero-film__light-leak" />

      <div aria-hidden="true" className="hero-film__focus">
        <span className="hero-film__focus-cross hero-film__focus-cross--horizontal" />
        <span className="hero-film__focus-cross hero-film__focus-cross--vertical" />
        <span className="hero-film__focus-dot" />
        <span className="hero-film__focus-label">In focus / In feeling</span>
      </div>

      <div className="hero-film__edge-mark hero-film__edge-mark--left" aria-hidden="true">
        WB — 001
      </div>
      <div className="hero-film__edge-mark hero-film__edge-mark--right" aria-hidden="true">
        DOCUMENTARY · WITH FEELING
      </div>

      <motion.div
        style={{ opacity: textOpacity, y: textY, x: textX }}
        className="hero-film__content relative z-10 mx-auto flex min-h-[100svh] w-full max-w-[1600px] flex-col justify-center px-6 pb-32 pt-32 sm:px-10 sm:pb-36 lg:px-[8vw]"
      >
        <motion.p
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.22, ease: EASE }}
          className="hero-film__eyebrow mb-5 flex items-center gap-3 sm:mb-7"
        >
          <span className="hero-film__live-dot" />
          Wedding Bingo / Stories made to stay
        </motion.p>

        <h1 aria-label="The day you'll feel forever." className="hero-film__title font-serif font-light tracking-[-0.07em]">
          {[
            { text: "The day", className: "hero-film__title-line" },
            { text: "you'll feel", className: "hero-film__title-line hero-film__title-line--indent" },
            { text: "forever.", className: "hero-film__title-line hero-film__title-line--final" },
          ].map((line, index) => (
            <motion.span
              key={line.text}
              initial={{ opacity: 0, y: 56, clipPath: "inset(100% 0 0 0)" }}
              animate={{ opacity: 1, y: 0, clipPath: "inset(0% 0 0 0)" }}
              transition={{ duration: 0.95, delay: 0.28 + index * 0.13, ease: EASE }}
              className={line.className}
            >
              {line.text}
            </motion.span>
          ))}
        </h1>

        <div className="mt-6 flex max-w-[31rem] flex-col gap-4 sm:mt-8 sm:gap-5">
          <p className="max-w-lg text-[13px] font-light leading-relaxed text-white/70 sm:text-base sm:leading-7">
            {hero.subtitle}
          </p>
          <p className="hero-film__phrase-label">
            <Sparkles size={12} strokeWidth={1.5} />
            <span>We keep</span>
            <TypewriterPhrase key={phraseKey} phrases={hero.rotatingPhrases} />
          </p>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.75, delay: 0.74, ease: EASE }}
          className="mt-8 flex flex-wrap items-center gap-3 sm:mt-10 sm:gap-4"
        >
          <Link to="/contact" className="hero-film__cta hero-film__cta--primary">
            Let's talk about your date
            <span className="hero-film__cta-icon"><ArrowUpRight size={16} /></span>
          </Link>
          <button
            type="button"
            onClick={() => handleScrollTo("testimonials")}
            className="hero-film__cta hero-film__cta--secondary group"
          >
            {hero.ctaLabel}
            <ArrowDown size={13} className="transition-transform duration-300 group-hover:translate-y-1" />
          </button>
        </motion.div>

        <div className="hero-film__caption" aria-hidden="true">
          <span>Real people. Real feeling.</span>
          <span className="hero-film__caption-rule" />
          <span>Frame no. 01 — The beginning</span>
        </div>
      </motion.div>

      <div className="hero-film__index" aria-hidden="true">
        <span className="hero-film__index-number">01</span>
        <span className="hero-film__index-line" />
        <span>STORIES THAT STAY</span>
      </div>

      <button
        type="button"
        onClick={() => handleScrollTo("portfolio")}
        aria-label="Scroll to the wedding archive"
        className="hero-film__scroll-cue"
      >
        <span>Enter the archive</span>
        <span className="hero-film__scroll-icon"><ArrowDown size={13} /></span>
      </button>

      <div aria-hidden="true" className="hero-film__ticker">
        <div className="hero-film__ticker-track">
          {[0, 1].map((loop) => (
            <div key={loop} className="hero-film__ticker-group">
              {["UNSCRIPTED LOVE", "THE BEAUTY BETWEEN", "WEDDINGS WITH SOUL", "FOREVER, IN FRAME"].map((label) => (
                <span key={`${loop}-${label}`} className="hero-film__ticker-item">
                  {label}<i />
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      <motion.div
        aria-hidden="true"
        className={`hero-film__cursor${cursorActive ? " is-active" : ""}`}
        style={{ left: smoothCursorX, top: smoothCursorY }}
      >
        <span>FOCUS</span>
      </motion.div>

      <HomeSocialTab />
    </section>
  );
};

export default LandingPage;

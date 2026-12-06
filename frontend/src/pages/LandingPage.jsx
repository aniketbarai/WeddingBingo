import { useEffect, useRef, useState } from "react";
// eslint-disable-next-line no-unused-vars
import { motion, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform } from "framer-motion";
import { ArrowDown, ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";
import { api } from "../api/client.js";
import HomeSocialTab from "../components/HomeSocialTab.jsx";

const DEFAULT_HERO = {
  subtitle: "Luxury wedding photography that tells your timeless love story.",
  ctaLabel: "View Testimonials",
  backgroundImage: "https://ik.imagekit.io/weddingbingo/wb_hero.jpg",
  rotatingPhrases: [
    { text: "One Moment at a Time", color: "gold" },
    { text: "Crafting Unforgettable Stories", color: "white" },
    { text: "Preserving Every Sacred Emotion", color: "gold" },
    { text: "Turning Memories into Pure Art", color: "white" },
    { text: "Framing Your Eternal Romance", color: "gold" },
    { text: "Celebrating Love in Every Detail", color: "white" },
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
    const nextCharacter = fullText.charAt(displayedText.length);
    const typingDelay =
      44 + (displayedText.length % 3) * 8 + (nextCharacter === " " ? 22 : 0) + (/[.,!?;:]/.test(nextCharacter) ? 120 : 0);
    const delay = isAtEnd ? 1500 : isAtStart ? 220 : isDeleting ? 30 : typingDelay;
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
    <span className="mt-2 block min-h-[2.35em] font-serif italic tracking-tight sm:min-h-[1.75em] md:min-h-[1.35em]">
      <span
        aria-hidden="true"
        className={`inline-block transition-colors duration-500 ${
          currentPhrase.color === "white" ? "text-white" : "text-[#EAD9A7]"
        }`}
      >
        {reduceMotion ? fullText : displayedText}
      </span>
      <span className="sr-only">{fullText}</span>
      {!reduceMotion && (
        <motion.span
          aria-hidden="true"
          animate={{ opacity: [1, 0] }}
          transition={{ duration: 0.65, repeat: Infinity, repeatType: "reverse" }}
          className="ml-1 inline-block font-sans font-extralight text-[#C6A75E]"
        >
          |
        </motion.span>
      )}
    </span>
  );
}

function HeroLensModel({ progress, pointerX, pointerY, reduceMotion }) {
  const x = useTransform(pointerX, [-1, 1], [10, -10]);
  const rotateX = useTransform(pointerY, [-1, 1], [8, -8]);
  const rotateY = useTransform(pointerX, [-1, 1], [-9, 9]);
  const rotateZ = useTransform(progress, [0, 1], reduceMotion ? [0, 0] : [-14, 72]);
  const y = useTransform(progress, [0, 1], reduceMotion ? [0, 0] : [0, -42]);
  const scale = useTransform(progress, [0, 1], reduceMotion ? [1, 1] : [1, 0.82]);
  const opacity = useTransform(
    progress,
    [0, 0.68, 1],
    reduceMotion ? [0.48, 0.48, 0.48] : [0.68, 0.48, 0],
  );
  const irisRotate = useTransform(progress, [0, 1], reduceMotion ? [0, 0] : [0, -125]);
  const irisScale = useTransform(progress, [0, 0.55, 1], reduceMotion ? [1, 1, 1] : [1, 1.18, 0.92]);

  return (
    <motion.div
      aria-hidden="true"
      style={{
        x,
        y,
        rotateX,
        rotateY,
        rotateZ,
        scale,
        opacity,
        transformStyle: "preserve-3d",
      }}
      className="hero-lens-stage"
    >
      <div className="hero-lens-housing">
        <span className="hero-lens-machined-ring" />
        <span className="hero-lens-inner-ring" />
        <div className="hero-lens-glass">
          <span className="hero-lens-glass-flare" />
          <motion.div className="hero-lens-iris" style={{ rotate: irisRotate, scale: irisScale }}>
            {Array.from({ length: 6 }, (_, index) => (
              <span
                key={index}
                className="hero-lens-blade"
                style={{ transform: `rotate(${index * 60}deg) translateX(-5%)` }}
              />
            ))}
            <span className="hero-lens-aperture" />
          </motion.div>
        </div>
      </div>
    </motion.div>
  );
}

const LandingPage = () => {
  const heroRef = useRef(null);
  const { scrollY, scrollYProgress: heroScrollProgress } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"],
  });
  const reduceMotion = useReducedMotion();
  const [hero, setHero] = useState(DEFAULT_HERO);
  const phraseKey = hero.rotatingPhrases.map((phrase) => phrase.text).join("|");
  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const smoothPointerX = useSpring(pointerX, { stiffness: 110, damping: 24, mass: 0.5 });
  const smoothPointerY = useSpring(pointerY, { stiffness: 110, damping: 24, mass: 0.5 });
  const lensRotateY = useTransform(smoothPointerX, [-1, 1], [-3.5, 3.5]);
  const lensRotateX = useTransform(smoothPointerY, [-1, 1], [3, -3]);
  const lensX = useTransform(smoothPointerX, [-1, 1], [-4, 4]);
  const lensY = useTransform(smoothPointerY, [-1, 1], [-3, 3]);
  const imageX = useTransform(smoothPointerX, [-1, 1], [16, -16]);
  const imageY = useTransform(smoothPointerY, [-1, 1], [10, -10]);
  const textX = useTransform(smoothPointerX, [-1, 1], [-4, 4]);

  useEffect(() => {
    let active = true;
    api
      .get("/api/home-content")
      .then(({ data }) => {
        const content = data?.content?.hero;
        if (!active || !content) return;
        const phrases = Array.isArray(content.rotatingPhrases)
          ? content.rotatingPhrases.filter((phrase) => typeof phrase?.text === "string" && phrase.text.trim())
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

  const yBg = useTransform(scrollY, [0, 600], reduceMotion ? [0, 0] : [0, 140]);
  const scaleBg = useTransform(scrollY, [0, 600], reduceMotion ? [1, 1] : [1, 1.1]);
  const opacityText = useTransform(scrollY, [0, 420], reduceMotion ? [1, 1] : [1, 0]);
  const yText = useTransform(scrollY, [0, 420], reduceMotion ? [0, 0] : [0, -42]);

  const handleScrollToTestimonials = () => {
    document.getElementById("testimonials")?.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth" });
  };

  const handleScrollDown = () => {
    document.getElementById("portfolio")?.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth" });
  };

  const handleHeroPointerMove = (event) => {
    if (reduceMotion || event.pointerType === "touch" || !heroRef.current) return;
    const rect = heroRef.current.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    pointerX.set(((event.clientX - rect.left) / rect.width) * 2 - 1);
    pointerY.set(((event.clientY - rect.top) / rect.height) * 2 - 1);
  };

  const handleHeroPointerLeave = () => {
    pointerX.set(0);
    pointerY.set(0);
  };

  return (
    <section
      ref={heroRef}
      id="home"
      data-navbar-theme="dark"
      onPointerMove={handleHeroPointerMove}
      onPointerLeave={handleHeroPointerLeave}
      style={{ perspective: 1100 }}
      className="hero-grain relative h-screen min-h-[100dvh] w-full overflow-hidden bg-black selection:bg-[#C6A75E] selection:text-black"
    >
      <motion.div style={{ y: yBg, scale: scaleBg }} className="absolute inset-0 h-full w-full">
        <motion.img
          src={hero.backgroundImage}
          alt="Pre-wedding couple photographed through a diamond frame on a beach at sunset"
          width={1920}
          height={1080}
          fetchPriority="high"
          decoding="async"
          style={{ x: imageX, y: imageY }}
          initial={reduceMotion ? false : { scale: 1.12, opacity: 0, filter: "blur(7px)" }}
          animate={{ scale: 1, opacity: 1, filter: "blur(0px)" }}
          transition={{ duration: reduceMotion ? 0 : 1.8, ease: EASE }}
          className="absolute -left-[5%] -top-[10%] h-[120%] w-[110%] max-w-none object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/45 to-black/65" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_42%,rgba(0,0,0,0.04)_0%,rgba(0,0,0,0.76)_75%)]" />
        <div className="hero-scanline pointer-events-none top-[28%]" />
      </motion.div>

      <div className="pointer-events-none absolute inset-0 z-[1] flex items-center justify-center overflow-hidden">
        <div className="hero-orbit" />
        <div className="hero-ambient h-[52vw] w-[52vw] max-h-[34rem] max-w-[34rem] rounded-full" />
      </div>

      <HeroLensModel
        progress={heroScrollProgress}
        pointerX={smoothPointerX}
        pointerY={smoothPointerY}
        reduceMotion={reduceMotion}
      />

      <motion.div
        aria-hidden="true"
        style={{
          rotateX: lensRotateX,
          rotateY: lensRotateY,
          x: lensX,
          y: lensY,
          transformStyle: "preserve-3d",
        }}
        className="hero-frame"
      >
        <span className="hero-frame__corner hero-frame__corner--tl" />
        <span className="hero-frame__corner hero-frame__corner--tr" />
        <span className="hero-frame__corner hero-frame__corner--bl" />
        <span className="hero-frame__corner hero-frame__corner--br" />
        <span className="absolute left-4 top-4 hidden text-[8px] font-medium uppercase tracking-[0.32em] text-white/60 md:block">
          WB / 01 — The beginning
        </span>
        <span className="absolute bottom-4 right-4 hidden text-[8px] font-medium uppercase tracking-[0.32em] text-white/60 md:block">
          Moments, made timeless
        </span>
      </motion.div>

      <motion.div
        style={{ opacity: opacityText, x: textX, y: yText }}
        className="relative z-10 flex h-full w-full flex-col items-center justify-center px-6 pb-12 pt-16 text-center sm:px-8"
      >
        <motion.p
          initial={reduceMotion ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: reduceMotion ? 0 : 0.75, delay: reduceMotion ? 0 : 0.25, ease: EASE }}
          className="mb-5 flex flex-wrap items-center justify-center gap-x-3 gap-y-2 text-[8px] font-semibold uppercase tracking-[0.3em] text-[#EAD9A7]/90 sm:text-[10px] sm:tracking-[0.42em]"
        >
          <span className="h-px w-7 bg-[#EAD9A7]/60 sm:w-10" />
          Wedding photography · Film · Stories
          <span className="h-px w-7 bg-[#EAD9A7]/60 sm:w-10" />
        </motion.p>

        <motion.h1
          initial={reduceMotion ? false : { opacity: 0, y: 26, filter: "blur(8px)" }}
          animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          transition={{ duration: reduceMotion ? 0 : 1, delay: reduceMotion ? 0 : 0.3, ease: EASE }}
          className="max-w-5xl font-serif text-4xl font-light leading-[0.98] tracking-[-0.045em] text-white sm:text-5xl md:text-7xl lg:text-[5.8rem] xl:text-[6.5rem]"
        >
          Capturing Love,
          <TypewriterPhrase key={phraseKey} phrases={hero.rotatingPhrases} />
        </motion.h1>

        <motion.p
          initial={reduceMotion ? false : { opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: reduceMotion ? 0 : 0.8, delay: reduceMotion ? 0 : 0.55, ease: EASE }}
          className="mt-3 max-w-md text-[13px] font-light leading-relaxed text-white/75 sm:mt-5 sm:max-w-xl sm:text-base md:text-lg"
        >
          {hero.subtitle}
        </motion.p>

        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: reduceMotion ? 0 : 0.8, delay: reduceMotion ? 0 : 0.72, ease: EASE }}
          className="mt-7 flex flex-wrap items-center justify-center gap-3 sm:mt-9 sm:gap-4"
        >
          <button
            type="button"
            data-camera-magnet
            onClick={handleScrollToTestimonials}
            className="group relative inline-flex min-h-12 items-center gap-3 overflow-hidden rounded-full bg-[#EAD9A7] px-6 py-3 text-[9px] font-bold uppercase tracking-[0.22em] text-[#15120c] shadow-[0_12px_40px_rgba(198,167,94,.23)] transition-all duration-500 hover:-translate-y-1 hover:bg-white hover:shadow-[0_18px_50px_rgba(198,167,94,.3)] active:translate-y-0 sm:px-8 sm:text-[10px]"
          >
            <span aria-hidden="true" className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/70 to-transparent transition-transform duration-1000 ease-out group-hover:translate-x-full" />
            <span data-camera-magnet-inner className="relative z-10 inline-flex items-center gap-3">
              <span>{hero.ctaLabel}</span>
              <ArrowUpRight size={15} className="transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </span>
          </button>
          <Link
            to="/gallery"
            data-camera-magnet
            className="group inline-flex min-h-12 items-center gap-2 rounded-full border border-white/25 bg-black/10 px-6 py-3 text-[9px] font-semibold uppercase tracking-[0.22em] text-white/90 backdrop-blur-sm transition-all duration-500 hover:border-[#EAD9A7]/70 hover:bg-white/10 hover:text-[#EAD9A7] sm:px-7 sm:text-[10px]"
          >
            <span data-camera-magnet-inner className="inline-flex items-center gap-2">
              <span>Explore the gallery</span>
              <ArrowUpRight size={14} className="transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </span>
          </Link>
        </motion.div>

        <button
          type="button"
          onClick={handleScrollDown}
          aria-label="Scroll to the portfolio"
          className="group absolute bottom-7 left-1/2 z-10 flex -translate-x-1/2 flex-col items-center gap-2 text-[8px] font-semibold uppercase tracking-[0.35em] text-white/65 transition-colors hover:text-[#EAD9A7] sm:bottom-8"
        >
          <span>Scroll to explore</span>
          <span className="grid size-8 place-items-center rounded-full border border-white/30 bg-black/20 transition-colors group-hover:border-[#EAD9A7]/70 group-hover:bg-[#EAD9A7]/10">
            <motion.span
              animate={reduceMotion ? { y: 0 } : { y: [0, 3, 0] }}
              transition={{ duration: reduceMotion ? 0 : 1.6, repeat: reduceMotion ? 0 : Infinity, ease: "easeInOut" }}
              className="block"
            >
              <ArrowDown size={13} />
            </motion.span>
          </span>
        </button>
      </motion.div>

      <HomeSocialTab />
    </section>
  );
};

export default LandingPage;

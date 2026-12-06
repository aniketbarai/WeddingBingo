
import {
  Instagram,
  Mail,
  ArrowUpRight,
  ShieldCheck,
  MessageCircle,
  Sparkles,
} from "lucide-react";
import { Link } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import { NAV_LINKS } from "../config/navigation";

const SOCIAL_LINKS = [
  {
    name: "Instagram",
    icon: Instagram,
    link: "https://instagram.com/wedding_bingo",
    color: "hover:text-pink-400 hover:border-pink-400/50",
  },
  {
    name: "WhatsApp",
    icon: MessageCircle,
    link: "https://wa.me/919594624646",
    color: "hover:text-emerald-400 hover:border-emerald-400/50",
  },
  {
    name: "Email",
    icon: Mail,
    link: "mailto:hello@weddingbingo.com",
    color: "hover:text-[#C6A75E] hover:border-[#C6A75E]/50",
  },
];

const SERVICE_LINKS = [
  { name: "Wedding Photography", link: "/services/weddingp" },
  { name: "Cinematic Videography", link: "/services/cinematic" },
  { name: "Pre-Wedding Shoots", link: "/services/prewedshoots" },
  { name: "Drone Coverage", link: "/services/droneCover" },
];

const easing = [0.22, 1, 0.36, 1];

export default function Footer() {
  const currentYear = new Date().getFullYear();
  const reduceMotion = useReducedMotion();

  const reveal = (delay = 0) =>
    reduceMotion
      ? {}
      : {
          initial: { opacity: 0, y: 30 },
          whileInView: { opacity: 1, y: 0 },
          viewport: { once: true, amount: 0.15 },
          transition: { duration: 0.8, delay, ease: easing },
        };

  const scrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: reduceMotion ? "auto" : "smooth",
    });
  };

  return (
    <footer className="relative isolate overflow-hidden bg-[#050505] text-white border-t border-white/[0.08]">

      {/* CINEMATIC BACKGROUND */}
      <div className="absolute inset-0 -z-10 pointer-events-none overflow-hidden">
        <motion.div
          animate={
            reduceMotion
              ? {}
              : {
                  x: [0, 35, -20, 0],
                  y: [0, 25, -15, 0],
                  scale: [1, 1.12, 0.95, 1],
                }
          }
          transition={{
            duration: 18,
            repeat: Infinity,
            ease: "easeInOut",
          }}
          className="absolute -top-72 left-[25%] w-[850px] h-[650px] rounded-full bg-[#C6A75E]/[0.075] blur-[160px]"
        />

        <div className="absolute bottom-0 right-[-15%] w-[650px] h-[450px] rounded-full bg-[#C6A75E]/[0.035] blur-[150px]" />

        <div
          className="absolute inset-0 opacity-[0.035]"
          style={{
            backgroundImage:
              "linear-gradient(rgba(255,255,255,0.15) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.15) 1px, transparent 1px)",
            backgroundSize: "100px 100px",
            maskImage:
              "linear-gradient(to bottom, black, transparent 85%)",
          }}
        />

        <span className="absolute -right-10 top-16 font-serif italic text-[28vw] leading-none text-white/[0.018] select-none">
          B
        </span>
      </div>

      <div className="max-w-[1500px] mx-auto px-6 md:px-12 lg:px-16 pt-16 md:pt-24 pb-8 relative z-10">

        {/* BRAND AREA */}
        <motion.div
          {...reveal()}
          className="relative pb-12 md:pb-16 border-b border-white/[0.12]"
        >
          <div className="flex items-center justify-between gap-4 mb-8">
            <div className="flex items-center gap-3">
              <span className="w-8 h-px bg-[#C6A75E]" />
              <span className="text-[9px] uppercase tracking-[0.45em] text-[#C6A75E]">
                Wedding Photography & Films
              </span>
            </div>

            <div className="hidden sm:flex items-center gap-2 text-[9px] uppercase tracking-[0.2em] text-white/35">
              <Sparkles size={12} className="text-[#C6A75E]" />
              Worldwide Coverage
            </div>
          </div>

          {/* OVERSIZED WORDMARK */}
          <div className="relative">
            <h2 className="font-serif font-normal leading-[0.78] tracking-[-0.075em] text-[clamp(4rem,12.5vw,11.5rem)]">
              Wedding
              <span className="block text-right italic text-[#C6A75E] pr-[2%]">
                Bingo<span className="text-white/70">.</span>
              </span>
            </h2>

            <motion.div
              initial={{ scaleX: 0 }}
              whileInView={{ scaleX: 1 }}
              viewport={{ once: true }}
              transition={{
                duration: reduceMotion ? 0 : 1.2,
                delay: 0.3,
                ease: easing,
              }}
              className="absolute bottom-[-20px] left-0 origin-left w-full h-px bg-gradient-to-r from-[#C6A75E]/70 via-white/15 to-transparent"
            />
          </div>

          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-7 mt-12 md:mt-14">
            <p className="max-w-md text-[13px] md:text-sm text-white/40 font-light leading-[1.9]">
              Capturing quiet glances, grand celebrations, and timeless
              narratives of love across the globe. Documenting your legacy
              with unrivaled elegance.
            </p>

            {/* SOCIAL ICONS */}
            <div className="flex items-center gap-3">
              {SOCIAL_LINKS.map((social, index) => {
                const Icon = social.icon;

                return (
                  <motion.a
                    key={social.name}
                    href={social.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={social.name}
                    initial={
                      reduceMotion
                        ? false
                        : { opacity: 0, y: 15 }
                    }
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{
                      delay: 0.15 + index * 0.1,
                      duration: 0.5,
                    }}
                    whileHover={
                      reduceMotion
                        ? undefined
                        : { y: -6, rotate: -7, scale: 1.08 }
                    }
                    whileTap={
                      reduceMotion ? undefined : { scale: 0.92 }
                    }
                    className={`w-12 h-12 flex items-center justify-center rounded-full border border-white/15 bg-white/[0.025] text-white/55 transition-colors duration-300 ${social.color}`}
                  >
                    <Icon size={18} strokeWidth={1.5} />
                  </motion.a>
                );
              })}
            </div>
          </div>
        </motion.div>

        {/* MAIN GRID */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-12 md:gap-8 lg:gap-12 py-14 md:py-16">

          {/* NAVIGATION */}
          <motion.div
            {...reveal(0.05)}
            className="md:col-span-3"
          >
            <div className="flex items-center gap-3 mb-8">
              <span className="text-[9px] text-[#C6A75E] tracking-[0.3em]">
                01
              </span>
              <span className="h-px w-8 bg-white/20" />
              <h4 className="text-[10px] uppercase tracking-[0.3em] text-white/65 font-semibold">
                Navigate
              </h4>
            </div>

            <ul className="space-y-4">
              {NAV_LINKS.filter(
                (item) => item.name !== "Home"
              ).map((item, i) => (
                <li key={item.link}>
                  <Link
                    to={item.link}
                    className="group flex items-center justify-between max-w-[230px] text-[13px] text-white/40 hover:text-white transition-all duration-300"
                  >
                    <span className="group-hover:translate-x-1 transition-transform duration-300">
                      {item.name}
                    </span>

                    <ArrowUpRight
                      size={14}
                      className="opacity-0 -translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 text-[#C6A75E] transition-all duration-300"
                    />
                  </Link>
                </li>
              ))}
            </ul>
          </motion.div>

          {/* STUDIO */}
          <motion.div
            {...reveal(0.12)}
            className="md:col-span-4"
          >
            <div className="flex items-center gap-3 mb-8">
              <span className="text-[9px] text-[#C6A75E] tracking-[0.3em]">
                02
              </span>
              <span className="h-px w-8 bg-white/20" />
              <h4 className="text-[10px] uppercase tracking-[0.3em] text-white/65 font-semibold">
                Studio
              </h4>
            </div>

            <div className="inline-flex items-center gap-2.5 px-3.5 py-2 border border-[#C6A75E]/20 bg-[#C6A75E]/[0.045] rounded-full text-[#C6A75E] text-[10px]">
              <Sparkles size={12} />
              Worldwide Destination Coverage
            </div>

            <p className="text-white/40 text-[13px] font-light leading-relaxed mt-4 mb-8 max-w-xs">
              Documenting love stories locally and globally.
            </p>

            <h4 className="text-[10px] uppercase tracking-[0.3em] text-white/65 font-semibold mb-5">
              Services
            </h4>

            <ul className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-1 gap-y-4 gap-x-5">
              {SERVICE_LINKS.map((item) => (
                <li key={item.link}>
                  <Link
                    to={item.link}
                    className="group inline-flex items-center gap-2 text-[12px] text-white/40 hover:text-white transition-colors duration-300"
                  >
                    {item.name}

                    <ArrowUpRight
                      size={12}
                      className="text-[#C6A75E] opacity-0 group-hover:opacity-100 transition-opacity"
                    />
                  </Link>
                </li>
              ))}
            </ul>
          </motion.div>

          {/* CONTACT */}
          <motion.div
            {...reveal(0.2)}
            className="md:col-span-5"
          >
            <div className="flex items-center gap-3 mb-8">
              <span className="text-[9px] text-[#C6A75E] tracking-[0.3em]">
                03
              </span>
              <span className="h-px w-8 bg-white/20" />
              <h4 className="text-[10px] uppercase tracking-[0.3em] text-white/65 font-semibold">
                Get in touch
              </h4>
            </div>

            <a
              href="mailto:hello@weddingbingo.com"
              className="group inline-flex items-center gap-3"
            >
              <span className="text-[clamp(1.15rem,2.4vw,2rem)] font-serif tracking-tight text-white/70 group-hover:text-[#C6A75E] transition-colors duration-500">
                hello@weddingbingo.com
              </span>

              <ArrowUpRight
                size={20}
                className="text-[#C6A75E] group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform duration-300"
              />
            </a>

            <div className="h-px w-full max-w-sm bg-gradient-to-r from-[#C6A75E]/40 to-transparent mt-5 mb-7" />

            <a
              href="https://wa.me/919594624646"
              target="_blank"
              rel="noopener noreferrer"
              className="group inline-flex items-center gap-3 text-[11px] uppercase tracking-[0.18em] text-white/40 hover:text-[#C6A75E] transition-colors"
            >
              <MessageCircle size={15} />
              WhatsApp
              <ArrowUpRight
                size={13}
                className="group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform"
              />
            </a>
          </motion.div>
        </div>

        {/* BOTTOM BAR */}
        <div className="relative border-t border-white/[0.12] pt-7 flex flex-col-reverse md:flex-row justify-between items-center gap-6">

          <p className="text-[10px] text-white/30 tracking-wide text-center md:text-left">
            © {currentYear} Wedding Bingo. All rights reserved
            <span className="mx-1.5 text-[#C6A75E]/50">•</span>
            Crafted by{" "}
            <a
              href="https://www.linkedin.com/in/aniketbarai"
              target="_blank"
              rel="noopener noreferrer"
              className="text-white/60 hover:text-[#C6A75E] transition-colors underline underline-offset-4 decoration-white/20"
            >
              Aniket Barai
            </a>
          </p>

          <div className="flex items-center gap-7">

            <Link
              to="/admin/login"
              rel="nofollow"
              className="group flex items-center gap-2 text-[9px] text-white/40 hover:text-[#C6A75E] transition-colors uppercase tracking-[0.18em] font-semibold"
            >
              <ShieldCheck
                size={14}
                className="group-hover:text-[#C6A75E] transition-colors"
              />
              Admin Portal
            </Link>

            <span className="w-px h-4 bg-white/10" />

            <button
              onClick={scrollToTop}
              aria-label="Back to top"
              className="group flex items-center gap-3 text-[9px] text-white/40 hover:text-[#C6A75E] transition-colors uppercase tracking-[0.18em] font-semibold"
            >
              Back to Top

              <span className="w-9 h-9 rounded-full border border-white/15 group-hover:border-[#C6A75E]/60 group-hover:bg-[#C6A75E]/[0.07] flex items-center justify-center transition-all duration-300">
                <ArrowUpRight
                  size={15}
                  className="-rotate-45 group-hover:rotate-0 transition-transform duration-300"
                />
              </span>
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}

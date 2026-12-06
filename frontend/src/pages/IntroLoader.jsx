// eslint-disable-next-line no-unused-vars
import { motion } from "framer-motion";

export default function IntroLoader() {
  return (
    <motion.div
      role="status"
      aria-label="Opening Wedding Bingo"
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, y: "-3%", transition: { duration: 0.42, ease: [0.22, 1, 0.36, 1] } }}
      className="fixed inset-0 z-[1000] flex items-center justify-center overflow-hidden bg-[#080807] px-6"
    >
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(198,167,94,0.13),transparent_52%)]" />
      <div className="pointer-events-none absolute inset-0 opacity-[0.1] [background-image:linear-gradient(rgba(255,255,255,.1)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.1)_1px,transparent_1px)] [background-size:72px_72px]" />

      <div className="relative flex w-full max-w-sm flex-col items-center text-center">
        <div className="relative mb-8 grid size-28 place-items-center sm:size-32">
          <motion.span
            aria-hidden="true"
            initial={{ scale: 0.7, rotate: -25, opacity: 0 }}
            animate={{ scale: 1, rotate: 0, opacity: 1 }}
            transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
            className="absolute inset-1 rounded-full border border-[#C6A75E]/25"
          />
          <motion.span
            aria-hidden="true"
            initial={{ rotate: -45, scale: 0.8 }}
            animate={{ rotate: 315, scale: 1 }}
            transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
            className="absolute inset-3 rounded-full border border-dashed border-[#EAD9A7]/55"
          />
          <motion.span
            aria-hidden="true"
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: [0, 1.12, 1], opacity: [0, 1, 1] }}
            transition={{ duration: 0.7, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
            className="grid size-[4.4rem] place-items-center rounded-full border border-[#EAD9A7]/70 bg-[#C6A75E]/10 font-serif text-2xl italic text-[#EAD9A7] shadow-[0_0_45px_rgba(198,167,94,.16)] sm:size-20 sm:text-3xl"
          >
            W<span className="-ml-1 text-white">B</span>
          </motion.span>
          <span className="absolute -right-0.5 top-1/2 size-1.5 -translate-y-1/2 rounded-full bg-[#EAD9A7] shadow-[0_0_12px_#EAD9A7]" />
        </div>

        <motion.p
          initial={{ opacity: 0, y: 12, letterSpacing: "0.16em" }}
          animate={{ opacity: 1, y: 0, letterSpacing: "0.34em" }}
          transition={{ duration: 0.7, delay: 0.2 }}
          className="font-serif text-2xl font-light text-white sm:text-3xl"
        >
          Wedding <span className="italic text-[#C6A75E]">Bingo</span>
        </motion.p>
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.6, delay: 0.45 }}
          className="mt-2 text-[9px] font-medium uppercase tracking-[0.42em] text-white/40"
        >
          Moments, made timeless
        </motion.p>

        <div className="mt-10 h-px w-40 overflow-hidden bg-white/10" aria-hidden="true">
          <motion.span
            initial={{ scaleX: 0, transformOrigin: "left" }}
            animate={{ scaleX: 1 }}
            transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
            className="block h-full bg-gradient-to-r from-[#80621F] via-[#EAD9A7] to-[#80621F]"
          />
        </div>
      </div>
    </motion.div>
  );
}

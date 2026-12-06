import { useEffect, useState } from "react";
// eslint-disable-next-line no-unused-vars
import { motion } from "framer-motion";
import { api } from "../api/client.js";
import { usePageSeo } from "../seo/useSeo";

export default function TestimonialSection({ asPage = false }) {
  // Only claim the full page metadata when this is the /testimonials route,
  // not when the same section is rendered inside the homepage.
  usePageSeo(asPage ? "/testimonials" : null);
  const [testimonials, setTestimonials] = useState([]);
  const [status, setStatus] = useState("loading"); // loading | ready | error

  useEffect(() => {
    let active = true;
    api
      .get("/api/public/testimonials")
      .then(({ data }) => {
        if (active) {
          setTestimonials(data.items || []);
          setStatus("ready");
        }
      })
      .catch(() => {
        if (active) setStatus("error");
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <section
      id="testimonials"
      data-navbar-theme="light"
      className="relative overflow-hidden bg-[#f1ebdf] py-24 text-[#211e19] selection:bg-[#80621f] selection:text-white sm:py-32"
    >
      <div aria-hidden="true" className="pointer-events-none absolute -right-48 top-1/4 size-[34rem] rounded-full border border-[#8c713c]/[.1]" />
      <div aria-hidden="true" className="pointer-events-none absolute -right-24 top-1/4 size-[22rem] rounded-full border border-[#8c713c]/[.1]" />

      <div className="relative z-10 mx-auto mb-12 max-w-[1500px] px-6 sm:mb-16 lg:grid lg:grid-cols-[1.15fr_.85fr] lg:items-end lg:gap-16">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.4 }}
          transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
        >
          <span className="mb-4 flex items-center gap-3 text-[8px] font-semibold uppercase tracking-[0.38em] text-[#80621f] sm:text-[9px]">
            <span className="h-px w-8 bg-[#80621f]/60" />
            Love notes, still in motion
          </span>
          {asPage ? (
            <h1 className="max-w-4xl font-serif text-5xl font-light leading-[0.92] tracking-[-0.055em] sm:text-6xl md:text-7xl lg:text-[6rem]">
              Their words are
              <span className="block pl-8 italic text-[#80621f] sm:pl-14">part of the story.</span>
            </h1>
          ) : (
            <h2 className="max-w-4xl font-serif text-5xl font-light leading-[0.92] tracking-[-0.055em] sm:text-6xl md:text-7xl lg:text-[6rem]">
              Their words are
              <span className="block pl-8 italic text-[#80621f] sm:pl-14">part of the story.</span>
            </h2>
          )}
        </motion.div>
        <p className="mt-6 max-w-md text-sm font-light leading-7 text-[#625b52] sm:text-base lg:mb-2 lg:justify-self-end">
          The camera leaves when the day is done. The feeling of being truly seen stays with you.
        </p>
      </div>

      {/* CONTAINER */}
      <div className="relative z-10 mx-auto max-w-[1500px] px-6">
        {/* SKELETON LOADING GRID */}
        {status === "loading" && (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-12">
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                className={`h-64 animate-pulse rounded-[1.75rem] bg-[#e7dfd0] ${i === 0 ? "lg:col-span-7 lg:row-span-2 lg:h-full" : "lg:col-span-5"}`}
              />
            ))}
          </div>
        )}

        {/* ERROR STATE */}
        {status === "error" && (
          <p className="text-center text-xs uppercase tracking-widest text-slate-400">
            Unable to load testimonials at this time.
          </p>
        )}

        {/* EMPTY STATE */}
        {status === "ready" && testimonials.length === 0 && (
          <p className="text-center text-xs uppercase tracking-widest text-slate-400">
            No testimonials published yet.
          </p>
        )}

        {/* READY STATE - GRID LAYOUT */}
        {status === "ready" && testimonials.length > 0 && (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-12">
            {testimonials.map((item, index) => (
              <motion.div
                key={item._id || `${item.coupleName}-${index}`}
                initial={{ opacity: 0, y: 30, rotateX: 2 }}
                whileInView={{ opacity: 1, y: 0, rotateX: 0 }}
                whileHover={{ y: -5, rotateX: -0.5 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.65, delay: (index % 3) * 0.09, ease: [0.22, 1, 0.36, 1] }}
                style={{ transformPerspective: 1200 }}
                className={`testimonial-card group relative flex h-full flex-col justify-between overflow-hidden rounded-[1.75rem] border border-[#8c713c]/20 p-7 shadow-[0_16px_50px_rgba(65,51,28,.06)] transition-colors duration-500 hover:border-[#80621f]/45 sm:p-9 ${
                  index === 0
                    ? `min-h-[25rem] bg-[#f9f6ef] ${testimonials.length === 1 ? "lg:col-span-12" : "lg:col-span-7 lg:row-span-2"} lg:p-12`
                    : "min-h-[15rem] bg-[#e9e1d2] lg:col-span-5"
                }`}
              >
                <span className="testimonial-card__quote-mark" aria-hidden="true">“</span>
                <div className="relative z-10">
                  <p className="mb-5 text-[7px] font-semibold uppercase tracking-[0.3em] text-[#80621f]/80">
                    Story / {String(index + 1).padStart(2, "0")}
                  </p>
                  <blockquote className={`font-serif italic leading-[1.12] text-[#38332b] transition-colors duration-300 group-hover:text-black ${index === 0 ? "text-2xl sm:text-4xl lg:text-5xl" : "text-lg sm:text-2xl"}`}>
                    “{item.testimonial}”
                  </blockquote>
                </div>

                <div className="relative z-10 mt-8 flex items-center justify-between gap-4 border-t border-[#8c713c]/20 pt-4">
                  <div>
                    <p className="font-serif text-base font-medium tracking-wide text-[#29251f] sm:text-lg">
                      {item.coupleName}
                    </p>
                    <p className="mt-0.5 text-[8px] uppercase tracking-[0.22em] text-[#7a7060]">
                      {item.location || "Client Story"}
                    </p>
                  </div>

                  {item.image ? (
                    <img
                      src={item.image}
                      alt={item.coupleName}
                      className="size-11 rounded-full border border-[#8c713c]/25 object-cover opacity-90 transition-all duration-500 group-hover:scale-110 group-hover:rotate-6 group-hover:opacity-100"
                    />
                  ) : (
                    <div className="grid size-11 place-items-center rounded-full border border-[#8c713c]/25 bg-white/50 font-serif text-sm italic text-[#80621f]">
                      {item.coupleName?.charAt(0) || "★"}
                    </div>
                  )}
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
import { useState } from "react";
import { ChevronDown, Sparkles } from "lucide-react";
// eslint-disable-next-line no-unused-vars
import { motion, useReducedMotion } from "framer-motion";
import { FAQ_DATA } from "../seo/faq";

export default function FAQAccordion() {
  const reduceMotion = useReducedMotion();
  const [openId, setOpenId] = useState(null);

  const toggleAccordion = (id) => {
    setOpenId((current) => (current === id ? null : id));
  };

  return (
    <section
      aria-labelledby="faq-heading"
      data-navbar-theme="light"
      className="relative overflow-hidden bg-[#f6f3ec] px-6 py-20 text-[#2c2723] sm:py-24 md:py-28"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-36 top-1/2 size-[26rem] -translate-y-1/2 rounded-full border border-[#aa8b4c]/10"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-16 top-1/2 size-[18rem] -translate-y-1/2 rounded-full border border-[#aa8b4c]/10"
      />

      <div data-camera-frame="faq" className="relative mx-auto max-w-5xl">
        <motion.header
          initial={reduceMotion ? false : { opacity: 0, y: 22, filter: "blur(5px)" }}
          whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          viewport={{ once: true, amount: 0.6 }}
          transition={{ duration: reduceMotion ? 0 : 0.75, ease: [0.22, 1, 0.36, 1] }}
          className="mb-12 text-center sm:mb-16"
        >
          <p className="mb-4 inline-flex items-center gap-2 text-[9px] font-semibold uppercase tracking-[0.38em] text-[#80621f]">
            <Sparkles size={12} strokeWidth={1.5} />
            A little clarity
          </p>
          <h2
            id="faq-heading"
            data-camera-type
            className="font-serif text-4xl font-light leading-[1.05] tracking-tight sm:text-5xl md:text-6xl"
          >
            Before the <span className="italic text-[#80621f]">big day.</span>
          </h2>
          <p className="mx-auto mt-5 max-w-lg text-sm leading-relaxed text-[#70695f] sm:text-base">
            A few things couples often ask before we begin telling their story.
          </p>
          <div aria-hidden="true" className="editorial-rule mx-auto mt-8 w-24" />
        </motion.header>

        <div className="border-t border-[#8b7548]/30">
          {FAQ_DATA.map((item, index) => {
            const isOpen = openId === item.id;
            const questionId = `faq-question-${item.id}`;
            const answerId = `faq-answer-${item.id}`;

            return (
              <motion.article
                key={item.id}
                initial={reduceMotion ? false : { opacity: 0, y: 22, rotateX: 1.2 }}
                whileInView={{ opacity: 1, y: 0, rotateX: 0 }}
                viewport={{ once: true, amount: 0.45 }}
                transition={{
                  duration: reduceMotion ? 0 : 0.68,
                  delay: reduceMotion ? 0 : (index % 4) * 0.06,
                  ease: [0.22, 1, 0.36, 1],
                }}
                style={{ transformStyle: "preserve-3d", transformPerspective: 1000 }}
                className="border-b border-[#8b7548]/30"
              >
                <h3>
                  <button
                    id={questionId}
                    type="button"
                    onClick={() => toggleAccordion(item.id)}
                    className="group flex min-h-[5.25rem] w-full items-center justify-between gap-6 py-5 text-left focus-visible:outline-[#80621f] sm:py-6"
                    aria-expanded={isOpen}
                    aria-controls={answerId}
                  >
                    <span className="flex items-start gap-4 sm:items-center sm:gap-6">
                      <span className="pt-1 font-serif text-sm italic text-[#9a7a3d] sm:pt-0">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      <span className="font-serif text-xl font-normal leading-snug tracking-tight text-[#2c2723] transition-colors duration-300 group-hover:text-[#80621f] sm:text-2xl lg:text-[1.7rem]">
                        {item.question}
                      </span>
                    </span>
                    <span
                      aria-hidden="true"
                      className={`grid size-9 shrink-0 place-items-center rounded-full border border-[#8b7548]/35 transition-all duration-500 ${
                        isOpen
                          ? "rotate-180 border-[#80621f] bg-[#80621f] text-[#fffaf0]"
                          : "text-[#554c3d] group-hover:border-[#80621f]"
                      }`}
                    >
                      <ChevronDown size={16} strokeWidth={1.5} />
                    </span>
                  </button>
                </h3>

                <div
                  id={answerId}
                  role="region"
                  aria-labelledby={questionId}
                  aria-hidden={!isOpen}
                  className={`grid transition-[grid-template-rows,opacity] duration-500 ease-[cubic-bezier(.22,1,.36,1)] ${
                    isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
                  }`}
                >
                  <div className="overflow-hidden">
                    <p className="max-w-3xl pb-7 pl-9 pr-12 text-sm font-light leading-7 text-[#625b52] sm:pb-8 sm:pl-14 sm:text-base sm:leading-8">
                      {item.answer}
                    </p>
                  </div>
                </div>
              </motion.article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

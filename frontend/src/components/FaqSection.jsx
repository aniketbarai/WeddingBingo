import React, { useState } from 'react';
import { Plus } from 'lucide-react';
import { FAQ_DATA } from "../seo/faq";


export default function FAQAccordion() {
  const [openId, setOpenId] = useState(null);

  const toggleAccordion = (id) => {
    setOpenId(openId === id ? null : id);
  };

  return (
    <div className="min-h-screen bg-white text-[#2C2723] font-serif transition-colors duration-300">
      {/* Brand typography — the webfonts themselves load from index.html */}
      <style>{`
        .font-serif {
          font-family: 'Cormorant Garamond', Georgia, serif;
        }
        .font-sans {
          font-family: 'Plus Jakarta Sans', sans-serif;
        }
        .custom-underline {
          position: relative;
          display: inline-block;
        }
        .custom-underline::after {
          content: '';
          position: absolute;
          left: 0;
          bottom: 2px;
          width: 100%;
          height: 1.2px;
          background: currentColor;
          opacity: 0.5;
        }
      `}</style>

      {/* Main Content Section */}
      <section aria-labelledby="faq-heading" className="max-w-4xl mx-auto px-6 py-20 md:py-28">
        {/* Title Header */}
        <header className="text-center mb-16 md:mb-24">
          <h2 id="faq-heading" className="text-4xl md:text-5xl lg:text-6xl font-light tracking-wide text-[#2C2723]">
            Confused?{" "}
            <span className="italic text-[#6E5F3B] font-normal custom-underline">
              We’ve Got the Answers!
            </span>
          </h2>
        </header>

        {/* Accordion Container */}
        <div className="border-t border-b border-[#6E5F3B] divide-y divide-[#6E5F3B]">
          {FAQ_DATA.map((item) => {
            const isOpen = openId === item.id;

            return (
              <div key={item.id} className="group">
                {/* Accordion Header / Question Button */}
                <button
                  onClick={() => toggleAccordion(item.id)}
                  className="w-full py-6 md:py-7 px-2 text-left flex justify-between items-center space-x-6 cursor-pointer focus:outline-none"
                  aria-expanded={isOpen}
                >
                  <span className="text-xl md:text-2xl lg:text-[1.7rem] font-normal tracking-tight text-[#2C2723] group-hover:translate-x-1.5 transition-transform duration-300">
                    {item.question}
                  </span>

                  {/* Plus / Rotate Icon Container */}
                  <div className="flex-shrink-0 flex items-center justify-center">
                    <span
                      className={`inline-flex items-center justify-center transition-transform duration-500 ease-in-out ${
                        isOpen ? 'rotate-45' : 'rotate-0'
                      }`}
                    >
                      <Plus className="w-6 h-6 stroke-[1.2] text-[#2C2723]" />
                    </span>
                  </div>
                </button>

                {/* Collapsible Answer Block */}
                <div
                  className={`grid transition-all duration-500 ease-in-out ${
                    isOpen
                      ? 'grid-rows-[1fr] opacity-100 pb-7 px-2'
                      : 'grid-rows-[0fr] opacity-0 pb-0 px-2'
                  }`}
                >
                  <div className="overflow-hidden">
                    <p className="font-sans font-light text-sm md:text-base leading-relaxed text-[#5C554E] max-w-2xl">
                      {item.answer}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
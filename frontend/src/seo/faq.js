/**
 * FAQ content used by both the visible homepage accordion (FaqSection) and
 * the FAQPage structured data. One copy keeps the JSON-LD in sync with what
 * a visitor actually sees, which is a requirement for FAQ rich results.
 */
export const FAQ_DATA = [
  {
    id: 1,
    category: "Weddings",
    question: "Why should we choose you?",
    answer:
      "We treat every wedding as a timeless cinematic masterpiece. With over 8 years of experience capturing elite celebrations across 14 countries, our editorial approach blends authentic documentative moments with fine-art portraiture. We don't just take photographs; we craft legacy family heirlooms that evoke emotion for generations.",
  },
  {
    id: 2,
    category: "Weddings",
    question: "How is your work different from others?",
    answer:
      "Our signature aesthetic balances painterly natural lighting with candid emotional depth. Unlike traditional photography teams that construct stiff poses, we work unobtrusively, capturing raw, organic interactions while offering discreet artistic direction during portraits to ensure you look effortlessly luminous.",
  },
  {
    id: 3,
    category: "Logistics",
    question: "Do you cover destination weddings?",
    answer:
      "Absolutely. Over 60% of our annual commissions take place outside our home region—from Italian villas and French châteaux to coastal Mexican estates. We manage all travel, logistical planning, and equipment transportation seamlessly, requiring zero stress on your end.",
  },
  {
    id: 4,
    category: "Logistics",
    question: "How many people will come for my wedding?",
    answer:
      "Our team scale is carefully tailored to your celebration's scope and guest list. A standard multi-day luxury wedding typically features 2 lead photographers, 2 cinematic cinematographers, and 1 dedicated drone operator/assistant to ensure every perspective is captured without feeling intrusive.",
  },
  {
    id: 5,
    category: "Pricing",
    question: "How are your services priced?",
    answer:
      "Every wedding is unique. Our custom collections begin at $6,500 for single-day local celebrations and scale depending on travel scope, multi-day itineraries, custom-bound fine art albums, and drone cinematography. Contact us directly for a bespoke quote tailored precisely to your timeline.",
  },
  {
    id: 6,
    category: "Logistics",
    question: "What are your delivery timelines?",
    answer:
      "You will receive a curated 'Sneak Peek' gallery of 40–60 fully edited high-resolution images within 72 hours of your wedding day to share with loved ones. Your complete online gallery and cinematic film trailer are delivered within 6 to 8 weeks.",
  },
];

/** FAQPage JSON-LD built from the same questions the accordion renders. */
export function faqSchema(base = "") {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "@id": `${base}/#faq`,
    mainEntity: FAQ_DATA.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.answer,
      },
    })),
  };
}

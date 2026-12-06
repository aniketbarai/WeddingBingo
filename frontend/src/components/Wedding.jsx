import { useCallback, useEffect, useMemo, useState, useRef } from "react";
import { ArrowUpRight, ChevronLeft, ChevronRight, X } from "lucide-react";
import { Link } from "react-router-dom";
import { api } from "../api/client.js";

// Category metadata (routing, headings) stays fixed in code — only the
// photos + captions inside each category are admin-editable via
// /api/home-content. These are the fallback photos shown until that loads.
const CATEGORY_META = [
  { id: "wedding", key: "wedding", title: "Wedding", firstLetter: "W", restTitle: "edding", linkTo: "/wedding" },
  { id: "pre-wedding", key: "preWedding", title: "Pre-Wedding", firstLetter: "P", restTitle: "re-Wedding", linkTo: "/pre-wedding" },
  { id: "film", key: "film", title: "Film", firstLetter: "F", restTitle: "ilm", linkTo: "/films" },
];

const DEFAULT_CATEGORY_ITEMS = {
  wedding: [
    {
      image: "https://rachnaniranjan.com/wp-content/uploads/2026/01/Top-Destination-Wedding-Photographer-in-India-International-1.webp",
      alt: "Destination wedding couple portrait",
      caption: "Destination wedding photography, capturing the feeling of every celebration.",
    },
    {
      image: "https://rachnaniranjan.com/wp-content/uploads/2025/01/rachna-niranjan-slide-07.webp",
      alt: "Joyful wedding ceremony moment",
      caption: "Candid wedding moments filled with joy, movement, and emotion.",
    },
  ],
  preWedding: [
    {
      image: "https://rachnaniranjan.com/wp-content/uploads/2025/01/rachna-niranjan-banner-08.webp",
      alt: "Pre-wedding romantic portrait",
      caption: "Timeless pre-wedding frames set against stunning natural landscapes.",
    },
    {
      image: "https://rachnaniranjan.com/wp-content/uploads/2025/01/rachna-niranjan-slide-01.webp",
      alt: "Candid pre-wedding shoot",
      caption: "Intimate and effortless moments shared before the big day.",
    },
  ],
  film: [
    {
      image: "https://rachnaniranjan.com/wp-content/uploads/2025/01/rachna-niranjan-slide-04.webp",
      alt: "Cinematic wedding film frame",
      caption: "Cinematic wedding films brought to life with emotion and atmosphere.",
    },
    {
      image: "https://rachnaniranjan.com/wp-content/uploads/2025/01/rachna-niranjan-slide-05.webp",
      alt: "Storytelling wedding video detail",
      caption: "Documentary-style wedding films preserving your rarest memories.",
    },
  ],
};

const buildCategoriesData = (categoryItems) =>
  CATEGORY_META.map((meta) => ({
    ...meta,
    items: (categoryItems[meta.key]?.length ? categoryItems[meta.key] : DEFAULT_CATEGORY_ITEMS[meta.key]).map((item) => ({
      url: item.image,
      alt: item.alt,
      caption: item.caption,
    })),
  }));

function AnimatedPortfolioCard({ item, index, onClick, tall = false }) {
  const [isVisible, setIsVisible] = useState(false);
  const cardRef = useRef(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          observer.unobserve(entry.target);
        }
      },
      { threshold: 0.1, rootMargin: "0px 0px -20px 0px" }
    );

    if (cardRef.current) {
      observer.observe(cardRef.current);
    }

    return () => observer.disconnect();
  }, []);

  return (
    <button
      ref={cardRef}
      type="button"
      onClick={onClick}
      style={{
        transitionDelay: `${index * 85}ms`,
        transitionTimingFunction: "cubic-bezier(0.22, 1, 0.36, 1)",
      }}
      className={`group relative block w-full overflow-hidden rounded-[1.25rem] border border-black/10 bg-[#ddd3c2] text-left shadow-[0_18px_50px_rgba(37,29,18,.12)] transition-all duration-700 hover:-translate-y-2 hover:shadow-[0_28px_70px_rgba(37,29,18,.2)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#80621f] ${
        isVisible ? "translate-y-0 scale-100 opacity-100" : "translate-y-8 scale-[.97] rotate-1 opacity-0"
      }`}
      aria-label={`Open ${item.alt}`}
    >
      <div className={`relative w-full overflow-hidden ${tall ? "aspect-[4/5]" : "aspect-[16/10]"}`}>
        <img
          src={item.url}
          alt={item.alt}
          className="h-full w-full object-cover transition-transform duration-[1200ms] ease-[cubic-bezier(.22,1,.36,1)] group-hover:scale-[1.07]"
          loading="lazy"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/5 to-black/10 opacity-70 transition-opacity duration-500 group-hover:opacity-100" />
        <span className="absolute left-4 top-4 rounded-full border border-white/35 bg-black/20 px-3 py-1.5 text-[7px] font-semibold uppercase tracking-[0.25em] text-white/85 backdrop-blur-md">
          Frame / {String(index + 1).padStart(2, "0")}
        </span>
        <div className="absolute inset-x-0 bottom-0 flex translate-y-3 items-end justify-between gap-4 p-5 opacity-70 transition-all duration-500 group-hover:translate-y-0 group-hover:opacity-100 sm:p-7">
          <div className="max-w-md">
            <p className="mb-2 text-[7px] font-semibold uppercase tracking-[0.27em] text-[#EAD9A7]">The way it felt</p>
            <p className="font-serif text-xl italic leading-tight text-white sm:text-2xl">{item.caption}</p>
          </div>
          <span className="grid size-10 shrink-0 place-items-center rounded-full border border-white/50 bg-black/25 text-white backdrop-blur-sm transition-transform duration-500 group-hover:rotate-45">
            <ArrowUpRight size={16} />
          </span>
        </div>
      </div>
    </button>
  );
}

export default function Wedding() {
  const [selectedImage, setSelectedImage] = useState(null);
  const [categoriesData, setCategoriesData] = useState(() => buildCategoriesData({}));

  useEffect(() => {
    let active = true;
    api
      .get("/api/home-content")
      .then(({ data }) => {
        const categories = data?.content?.categories;
        if (active && categories) setCategoriesData(buildCategoriesData(categories));
      })
      .catch(() => {
        // Keep the default photos on error.
      });
    return () => {
      active = false;
    };
  }, []);

  const allItems = useMemo(
    () => categoriesData.flatMap((category) => category.items),
    [categoriesData],
  );
  const selectedIndex = selectedImage ? allItems.findIndex((item) => item.url === selectedImage.url) : null;

  const closeLightbox = useCallback(() => setSelectedImage(null), []);
  const showPrevious = useCallback(() => {
    if (selectedIndex === null || allItems.length === 0) return;
    const nextIndex = (selectedIndex - 1 + allItems.length) % allItems.length;
    setSelectedImage(allItems[nextIndex]);
  }, [allItems, selectedIndex]);
  const showNext = useCallback(() => {
    if (selectedIndex === null || allItems.length === 0) return;
    const nextIndex = (selectedIndex + 1) % allItems.length;
    setSelectedImage(allItems[nextIndex]);
  }, [allItems, selectedIndex]);

  useEffect(() => {
    if (!selectedImage) return undefined;
    const onKeyDown = (event) => {
      if (event.key === "Escape") closeLightbox();
      if (event.key === "ArrowLeft") showPrevious();
      if (event.key === "ArrowRight") showNext();
    };
    document.addEventListener("keydown", onKeyDown);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = "";
    };
  }, [closeLightbox, selectedImage, showNext, showPrevious]);

  return (
    <div data-navbar-theme="light" className="relative overflow-hidden bg-[#f1ebdf] px-5 pb-24 text-[#211e19] sm:px-8 sm:pb-32">
      <header className="relative mx-auto max-w-[1500px] px-1 pb-12 pt-20 sm:pb-16 sm:pt-28 lg:grid lg:grid-cols-[1.1fr_.9fr] lg:items-end lg:gap-16">
        <div aria-hidden="true" className="pointer-events-none absolute right-8 top-10 hidden size-48 rounded-full border border-[#a88649]/15 lg:block" />
        <div className="relative">
          <p className="mb-5 flex items-center gap-3 text-[8px] font-semibold uppercase tracking-[0.36em] text-[#80621f] sm:text-[9px]">
            <span className="h-px w-8 bg-[#80621f]/60" />
            The chapters of your story
          </p>
          <h2 className="max-w-4xl font-serif text-5xl font-light leading-[0.9] tracking-[-0.055em] sm:text-6xl md:text-7xl lg:text-[6.6rem]">
            Three chapters.
            <span className="block pl-7 italic text-[#80621f] sm:pl-14">One story.</span>
          </h2>
        </div>
        <p className="mt-7 max-w-md text-sm font-light leading-7 text-[#635b4e] sm:text-base lg:mb-2 lg:justify-self-end">
          Weddings move in chapters: the anticipation, the celebration, and the quiet little moments only you two noticed.
        </p>
      </header>

      <div className="relative mx-auto max-w-[1500px] space-y-20 sm:space-y-28">
        {categoriesData.map((category, categoryIndex) => (
          <section key={category.id} id={category.id} className="border-t border-[#7b6742]/25 pt-7 sm:pt-9">
            <div className="mb-7 grid gap-5 md:mb-9 md:grid-cols-[.9fr_1.1fr] md:items-end">
              <div>
                <p className="mb-2 text-[8px] font-semibold uppercase tracking-[0.32em] text-[#8c713c]">
                  Chapter / {String(categoryIndex + 1).padStart(2, "0")}
                </p>
                <h3 className="font-serif text-4xl font-light leading-none tracking-tight sm:text-5xl lg:text-6xl">
                  <span className="italic">{category.firstLetter}</span>{category.restTitle}
                </h3>
              </div>
              <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
                <p className="max-w-md text-xs font-light leading-6 text-[#6d6559] sm:text-sm">
                  {category.items[0]?.caption || "A collection of moments that felt like you."}
                </p>
                <Link
                  to={category.linkTo}
                  className="group inline-flex w-fit shrink-0 items-center gap-3 rounded-full border border-[#7b6742]/35 py-2 pl-4 pr-2 text-[8px] font-semibold uppercase tracking-[0.2em] text-[#52452f] transition-all duration-500 hover:border-[#80621f] hover:bg-[#80621f] hover:text-[#fffaf0]"
                >
                  Explore chapter
                  <span className="grid size-8 place-items-center rounded-full bg-[#211e19] text-[#f1ebdf] transition-transform duration-500 group-hover:rotate-45 group-hover:bg-[#f1ebdf] group-hover:text-[#211e19]">
                    <ArrowUpRight size={14} />
                  </span>
                </Link>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 sm:gap-5 lg:grid-cols-12 lg:gap-6">
              {category.items.map((item, index) => (
                <div
                  key={item.url}
                  className={`${index % 2 === 0 ? "lg:col-span-7" : "lg:col-span-5 lg:pt-20"}`}
                >
                  <AnimatedPortfolioCard
                    item={item}
                    index={index}
                    tall={index % 2 !== 0}
                    onClick={() => setSelectedImage(item)}
                  />
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>

      {/* Lightbox Modal */}
      {selectedImage && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/95 p-4 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-label="Image viewer"
          onClick={closeLightbox}
        >
          <button
            type="button"
            onClick={closeLightbox}
            className="absolute right-4 top-4 z-10 flex h-9 w-9 items-center justify-center rounded-full border border-white/30 text-white transition hover:bg-white/20"
            aria-label="Close image viewer"
          >
            <X size={18} />
          </button>
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              showPrevious();
            }}
            className="absolute left-3 top-1/2 z-10 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/30 text-white transition hover:bg-white/20 sm:left-6"
            aria-label="Previous image"
          >
            <ChevronLeft size={20} />
          </button>
          <figure className="flex max-h-full max-w-5xl flex-col items-center" onClick={(event) => event.stopPropagation()}>
            <img src={selectedImage.url} alt={selectedImage.alt} className="max-h-[80vh] max-w-full object-contain shadow-2xl" />
            <figcaption className="mt-3 max-w-lg text-center text-xs leading-5 text-zinc-300">{selectedImage.caption}</figcaption>
          </figure>
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              showNext();
            }}
            className="absolute right-3 top-1/2 z-10 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/30 text-white transition hover:bg-white/20 sm:right-6"
            aria-label="Next image"
          >
            <ChevronRight size={20} />
          </button>
        </div>
      )}
    </div>
  );
}
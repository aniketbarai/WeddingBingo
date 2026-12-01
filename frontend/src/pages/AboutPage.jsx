import AboutSection from "../components/AboutSection";
import Footer from "../components/Footer";
import { usePageSeo } from "../seo/useSeo";

/**
 * /about previously rendered the homepage "highlights" section on its own:
 * no heading, no page copy and no footer. This wraps the very same component
 * with a page intro (the studio copy already used in the footer) so the page
 * has one clear H1 and a real description instead of being a fragment of the
 * homepage.
 */
export default function AboutPage() {
  usePageSeo("/about");

  return (
    <>
      <main className="bg-[#050505] text-white">
        <section className="relative overflow-hidden px-6 pb-16 pt-32 text-center sm:pb-20 sm:pt-36">
          <div className="pointer-events-none absolute left-1/2 top-0 h-64 w-[42rem] max-w-full -translate-x-1/2 rounded-full bg-[#C6A75E]/10 blur-[120px]" />
          <div className="relative mx-auto max-w-3xl">
            <p className="text-[10px] font-bold uppercase tracking-[0.5em] text-[#C6A75E]">
              The Studio
            </p>
            <h1 className="mt-5 font-serif text-4xl font-light leading-tight tracking-tight sm:text-5xl md:text-6xl">
              About <span className="italic text-[#C6A75E]">Wedding Bingo</span>
            </h1>
            <p className="mx-auto mt-6 max-w-xl text-sm font-light leading-relaxed text-white/60 sm:text-base">
              Wedding Bingo is a wedding photography and film studio capturing quiet glances, grand
              celebrations and timeless narratives of love across the globe — documenting your
              legacy with unrivaled elegance.
            </p>
            <p className="mx-auto mt-4 max-w-xl text-sm font-light leading-relaxed text-white/45">
              Scroll on for the origin, the belief and the promise behind every set of frames we
              deliver.
            </p>
          </div>
        </section>

        {/* Reused exactly as it appears on the homepage. */}
        <AboutSection />
      </main>
      <Footer />
    </>
  );
}

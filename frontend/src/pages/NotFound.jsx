import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { useSeo } from "../seo/useSeo";
import { SITE } from "../seo/site";

const NOT_FOUND_PAGE = {
  title: "Page not found | Wedding Bingo",
  description:
    "The page you requested does not exist. Browse the wedding gallery, packages and couple stories instead.",
  robots: "noindex, follow",
  canonicalPath: null,
  jsonLd: [],
};

const links = [
  { to: "/gallery", label: "Gallery" },
  { to: "/packages", label: "Packages" },
  { to: "/wedding", label: "Wedding photography" },
  { to: "/films", label: "Wedding films" },
  { to: "/contact", label: "Contact" },
];

export default function NotFound() {
  // Unknown URLs must never be indexed; the static 404.html carries the same
  // directive for visitors who never run JavaScript.
  useSeo(NOT_FOUND_PAGE);

  return (
    <main className="min-h-screen bg-[#050505] px-6 py-32 text-center text-white">
      <p className="text-[10px] font-bold uppercase tracking-[0.5em] text-[#C6A75E]">404</p>
      <h1 className="mt-4 font-serif text-5xl">Page not found.</h1>
      <p className="mx-auto mt-4 max-w-md text-sm text-white/45">
        The page you requested does not exist or has moved. Here are the places most visitors are
        looking for.
      </p>

      <nav aria-label="Helpful links" className="mx-auto mt-10 flex max-w-xl flex-wrap justify-center gap-3">
        {links.map((item) => (
          <Link
            key={item.to}
            to={item.to}
            className="rounded-full border border-white/15 px-5 py-2 text-[10px] font-bold uppercase tracking-[0.25em] text-white/70 transition hover:border-[#C6A75E]/60 hover:text-[#C6A75E]"
          >
            {item.label}
          </Link>
        ))}
      </nav>

      <Link
        to="/"
        className="mt-12 inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.3em] text-[#C6A75E] hover:text-white"
      >
        <ArrowLeft size={14} />
        Back to {SITE.name}
      </Link>
    </main>
  );
}

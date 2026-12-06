import { useState } from "react";
// eslint-disable-next-line no-unused-vars
import { motion } from "framer-motion";
import { ArrowUpRight, Mail, MessageCircle, Send, Sparkles } from "lucide-react";
import toast from "react-hot-toast";
import BASE_URL from "../config";
import { usePageSeo } from "../seo/useSeo";

const initialForm = { name: "", email: "", phone: "", message: "" };
const phonePattern = /^\+?[0-9\s().-]{10,20}$/;
const EASE = [0.22, 1, 0.36, 1];

export default function ContactPage({ asPage = false }) {
  usePageSeo(asPage ? "/contact" : null);
  const [formData, setFormData] = useState(initialForm);
  const [loading, setLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");

  const handleChange = (event) => {
    setStatusMessage("");
    setFormData((current) => ({ ...current, [event.target.name]: event.target.value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const phoneDigits = formData.phone.replace(/\D/g, "");
    if (
      !phonePattern.test(formData.phone.trim()) ||
      phoneDigits.length < 10 ||
      phoneDigits.length > 15 ||
      /^([0-9])\1+$/.test(phoneDigits)
    ) {
      toast.error("Please enter a real phone number with 10–15 digits.");
      return;
    }

    setLoading(true);
    setStatusMessage("");
    try {
      const response = await fetch(`${BASE_URL}/api/send-mail`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message || "We could not send your request.");
      }
      setFormData(initialForm);
      setStatusMessage("Thank you. Your message has been received.");
      toast.success("Your message has been received. We’ll be in touch shortly.");
    } catch (error) {
      const message = error.message || "Something went wrong. Please try again.";
      setStatusMessage(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  const Heading = asPage ? "h1" : "h2";

  return (
    <section
      id="contact"
      data-navbar-theme="dark"
      className="relative isolate flex min-h-screen w-full items-center overflow-hidden bg-[#080807] px-5 py-28 text-[#f4f1ea] sm:px-8 sm:py-32 lg:py-36"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-44 top-1/3 size-[34rem] rounded-full bg-[#C6A75E]/[.08] blur-[110px]"
      />
      <div aria-hidden="true" className="hero-orbit pointer-events-none -right-48 top-1/2" />
      <div
        data-camera-frame="contact"
        className="relative z-10 mx-auto grid w-full max-w-6xl items-center gap-12 lg:grid-cols-[.85fr_1.15fr] lg:gap-20"
      >
        <motion.div
          initial={{ opacity: 0, x: -22 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.8, ease: EASE }}
          className="max-w-xl"
        >
          <p className="mb-5 inline-flex items-center gap-2 text-[9px] font-semibold uppercase tracking-[0.4em] text-[#EAD9A7] sm:text-[10px]">
            <Sparkles size={13} strokeWidth={1.5} />
            Let the story begin
          </p>
          <Heading
            data-camera-type
            className="font-serif text-5xl font-light leading-[0.92] tracking-[-0.04em] sm:text-6xl lg:text-7xl xl:text-[5.4rem]"
          >
            Reserve your <span className="gold-foil-text italic">legacy.</span>
          </Heading>
          <p className="mt-6 max-w-md text-sm font-light leading-7 text-white/60 sm:text-base sm:leading-8">
            Tell us a little about the celebration you are dreaming of. We will listen first, then shape a visual story that feels unmistakably yours.
          </p>

          <div aria-hidden="true" className="editorial-rule mt-8 w-28" />

          <div className="mt-8 space-y-4 text-[10px] font-medium uppercase tracking-[0.2em] text-white/55 sm:text-[11px]">
            <div className="flex items-center gap-3">
              <span className="grid size-9 place-items-center rounded-full border border-[#C6A75E]/25 bg-[#C6A75E]/[.06] text-[#EAD9A7]">
                <MessageCircle size={15} strokeWidth={1.5} />
              </span>
              A thoughtful first conversation
            </div>
            <div className="flex items-center gap-3">
              <span className="grid size-9 place-items-center rounded-full border border-[#C6A75E]/25 bg-[#C6A75E]/[.06] text-[#EAD9A7]">
                <Mail size={15} strokeWidth={1.5} />
              </span>
              Weddings · Elopements · Films
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 24, scale: 0.985 }}
          whileInView={{ opacity: 1, y: 0, scale: 1 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.85, delay: 0.12, ease: EASE }}
          className="relative overflow-hidden rounded-[2rem] p-px shadow-[0_30px_110px_rgba(0,0,0,.45)] sm:rounded-[2.5rem]"
        >
          <div className="contact-foil" aria-hidden="true" />
          <div className="relative rounded-[calc(2rem-1px)] border border-white/[.08] bg-[#0b0b09] p-6 sm:rounded-[calc(2.5rem-1px)] sm:p-9 lg:p-11">
            <div className="mb-8 flex items-start justify-between gap-4 border-b border-white/10 pb-6">
              <div>
                <p className="text-[9px] font-semibold uppercase tracking-[0.35em] text-[#C6A75E]">
                  The first frame
                </p>
                <h3 className="mt-2 font-serif text-2xl font-light sm:text-3xl">
                  Tell us your story.
                </h3>
              </div>
              <span className="pt-1 font-serif text-sm italic text-white/35">01 / 01</span>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6" aria-label="Wedding enquiry">
              <div className="grid gap-6 sm:grid-cols-2">
                <label htmlFor="contact-name" className="block">
                  <span className="mb-2 block text-[9px] font-semibold uppercase tracking-[0.25em] text-white/45">Your name</span>
                  <input
                    type="text"
                    name="name"
                    id="contact-name"
                    autoComplete="name"
                    value={formData.name}
                    required
                    minLength={2}
                    maxLength={100}
                    onChange={handleChange}
                    placeholder="Name or both names"
                    className="w-full border-b border-white/15 bg-transparent py-3 text-sm text-white outline-none transition-colors placeholder:text-white/25 focus:border-[#EAD9A7]"
                  />
                </label>
                <label htmlFor="contact-email" className="block">
                  <span className="mb-2 block text-[9px] font-semibold uppercase tracking-[0.25em] text-white/45">Email address</span>
                  <input
                    type="email"
                    name="email"
                    id="contact-email"
                    autoComplete="email"
                    value={formData.email}
                    required
                    maxLength={254}
                    onChange={handleChange}
                    placeholder="you@example.com"
                    className="w-full border-b border-white/15 bg-transparent py-3 text-sm text-white outline-none transition-colors placeholder:text-white/25 focus:border-[#EAD9A7]"
                  />
                </label>
              </div>

              <label htmlFor="contact-phone" className="block">
                <span className="mb-2 block text-[9px] font-semibold uppercase tracking-[0.25em] text-white/45">Phone number</span>
                <input
                  type="tel"
                  name="phone"
                  id="contact-phone"
                  autoComplete="tel"
                  inputMode="tel"
                  value={formData.phone}
                  required
                  minLength={10}
                  maxLength={20}
                  onChange={handleChange}
                  placeholder="Include your country code if you are abroad"
                  aria-describedby="phone-help"
                  className="w-full border-b border-white/15 bg-transparent py-3 text-sm text-white outline-none transition-colors placeholder:text-white/25 focus:border-[#EAD9A7]"
                />
                <span id="phone-help" className="mt-2 block text-[10px] leading-5 text-white/35">
                  Use a reachable number with 10–15 digits.
                </span>
              </label>

              <label htmlFor="contact-message" className="block">
                <span className="mb-2 block text-[9px] font-semibold uppercase tracking-[0.25em] text-white/45">A note about your day</span>
                <textarea
                  name="message"
                  id="contact-message"
                  rows={3}
                  value={formData.message}
                  required
                  minLength={10}
                  maxLength={2000}
                  onChange={handleChange}
                  placeholder="Date, destination, the little details you are dreaming of…"
                  className="w-full resize-y border-b border-white/15 bg-transparent py-3 text-sm leading-6 text-white outline-none transition-colors placeholder:text-white/25 focus:border-[#EAD9A7]"
                />
              </label>

              {statusMessage && (
                <p
                  role="status"
                  aria-live="polite"
                  className={`text-xs leading-5 ${statusMessage.startsWith("Thank you") ? "text-[#EAD9A7]" : "text-rose-300"}`}
                >
                  {statusMessage}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="group relative inline-flex min-h-14 w-full items-center justify-center gap-3 overflow-hidden rounded-xl bg-[#EAD9A7] px-6 py-4 text-[10px] font-bold uppercase tracking-[0.24em] text-[#17130c] transition-all duration-500 hover:-translate-y-0.5 hover:bg-white disabled:cursor-wait disabled:opacity-55 sm:rounded-2xl"
              >
                <span aria-hidden="true" className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/75 to-transparent transition-transform duration-1000 group-hover:translate-x-full" />
                <span className="relative z-10">{loading ? "Sending your note…" : "Send your enquiry"}</span>
                {loading ? (
                  <span aria-hidden="true" className="relative z-10 size-4 animate-spin rounded-full border border-[#17130c]/30 border-t-[#17130c]" />
                ) : (
                  <Send size={15} className="relative z-10 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                )}
              </button>
            </form>

            <p className="mt-5 flex items-center justify-center gap-2 text-center text-[9px] uppercase tracking-[0.18em] text-white/30">
              <ArrowUpRight size={12} />
              The first frame begins with a conversation
            </p>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

import { useState } from "react";
import {
  AnimatePresence,
  // eslint-disable-next-line no-unused-vars
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from "framer-motion";
import { ArrowRight } from "lucide-react";
import toast from "react-hot-toast";
import BASE_URL from "../config";
import { usePageSeo } from "../seo/useSeo";

const initialForm = { name: "", email: "", phone: "", message: "" };
const phonePattern = /^\+?[0-9\s().-]{10,20}$/;
const EASE = [0.22, 1, 0.36, 1];

const listVariants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.09, delayChildren: 0.15 } },
};
const itemVariants = {
  hidden: { opacity: 0, y: 22 },
  show: { opacity: 1, y: 0, transition: { duration: 0.7, ease: EASE } },
};

/* One simple field: floating label + underline that draws in on focus. */
function Field({ label, id, as: Tag = "input", hint, ...props }) {
  return (
    <motion.div variants={itemVariants} className="relative pt-4">
      <Tag
        id={id}
        placeholder=" "
        {...props}
        className="peer w-full bg-transparent pb-2 pt-3 text-base text-white outline-none"
      />
      <label
        htmlFor={id}
        className="pointer-events-none absolute left-0 top-7 origin-left text-sm text-white/45 transition-all duration-300 peer-focus:-translate-y-5 peer-focus:scale-75 peer-focus:text-[#EAD9A7] peer-[:not(:placeholder-shown)]:-translate-y-5 peer-[:not(:placeholder-shown)]:scale-75"
      >
        {label}
      </label>
      <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-px bg-white/15" />
      <span
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 h-px origin-left scale-x-0 bg-[#EAD9A7] transition-transform duration-500 ease-out peer-focus:scale-x-100"
      />
      {hint && (
        <span
          id={`${id}-hint`}
          className="absolute -bottom-5 left-0 text-[10px] text-white/35 opacity-0 transition-opacity duration-300 peer-focus:opacity-100"
        >
          {hint}
        </span>
      )}
    </motion.div>
  );
}

/* Animated tick shown after a successful send. */
function SuccessPanel({ onReset }) {
  return (
    <motion.div
      key="sent"
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.96 }}
      transition={{ duration: 0.5, ease: EASE }}
      className="flex min-h-[18rem] flex-col items-center justify-center text-center"
      role="status"
      aria-live="polite"
    >
      <svg viewBox="0 0 100 100" className="size-24" fill="none" stroke="#EAD9A7" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        <motion.circle
          cx="50"
          cy="50"
          r="44"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.9, ease: EASE }}
        />
        <motion.path
          d="M30 52 L45 66 L71 36"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.6, delay: 0.7, ease: EASE }}
        />
      </svg>
      <motion.h3
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 1, duration: 0.6, ease: EASE }}
        className="mt-4 font-serif text-3xl font-light"
      >
        Thank you.
      </motion.h3>
      <motion.p
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 1.1, duration: 0.6, ease: EASE }}
        className="mt-2 max-w-xs text-sm font-light leading-6 text-white/55"
      >
        Your message has been received. We’ll be in touch shortly.
      </motion.p>
      <motion.button
        type="button"
        onClick={onReset}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.4 }}
        className="mt-6 text-[10px] font-semibold uppercase tracking-[0.3em] text-[#EAD9A7] underline-offset-8 hover:underline"
      >
        Send another note
      </motion.button>
    </motion.div>
  );
}

export default function ContactPage({ asPage = false }) {
  usePageSeo(asPage ? "/contact" : null);
  const reduceMotion = useReducedMotion();
  const [formData, setFormData] = useState(initialForm);
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");

  // soft gold glow that follows the cursor (mouse only)
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const gx = useSpring(mx, { stiffness: 90, damping: 22 });
  const gy = useSpring(my, { stiffness: 90, damping: 22 });
  const [glowOn, setGlowOn] = useState(false);

  const handlePointerMove = (event) => {
    if (event.pointerType !== "mouse" || reduceMotion) return;
    const rect = event.currentTarget.getBoundingClientRect();
    mx.set(event.clientX - rect.left);
    my.set(event.clientY - rect.top);
    if (!glowOn) setGlowOn(true);
  };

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
      setSent(true);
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
      onPointerMove={handlePointerMove}
      className="relative isolate flex min-h-screen w-full items-center overflow-hidden bg-[#080807] px-4 py-14 text-[#f4f1ea] sm:px-6 sm:py-16"
    >
      {/* fine dot grid that fades out toward the edges */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 opacity-70 [background-image:radial-gradient(rgba(234,217,167,0.16)_1px,transparent_1px)] [background-size:30px_30px] [mask-image:radial-gradient(ellipse_70%_60%_at_60%_50%,black,transparent)]"
      />
      {/* soft top light + dark vignette */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_60%_40%_at_50%_0%,rgba(198,167,94,0.12),transparent),radial-gradient(ellipse_100%_80%_at_50%_100%,rgba(0,0,0,0.6),transparent)]"
      />
      {/* two slow drifting gold orbs */}
      <motion.div
        aria-hidden="true"
        animate={reduceMotion ? undefined : { x: [0, 60, -20, 0], y: [0, -40, 30, 0] }}
        transition={{ duration: 22, repeat: Infinity, ease: "easeInOut" }}
        className="pointer-events-none absolute -left-40 top-1/3 size-[30rem] rounded-full bg-[#C6A75E]/[.09] blur-[110px]"
      />
      <motion.div
        aria-hidden="true"
        animate={reduceMotion ? undefined : { x: [0, -50, 30, 0], y: [0, 40, -30, 0] }}
        transition={{ duration: 26, repeat: Infinity, ease: "easeInOut" }}
        className="pointer-events-none absolute -bottom-40 right-1/4 size-[26rem] rounded-full bg-[#EAD9A7]/[.06] blur-[120px]"
      />
      <motion.div
        aria-hidden="true"
        style={{ x: gx, y: gy }}
        animate={{ opacity: glowOn ? 1 : 0 }}
        transition={{ duration: 0.6 }}
        className="pointer-events-none absolute left-0 top-0 -ml-64 -mt-64 size-[32rem] rounded-full bg-[#C6A75E]/[.11] blur-[110px]"
      />
      {/* slow drifting ring */}
      <motion.div
        aria-hidden="true"
        animate={reduceMotion ? undefined : { rotate: 360 }}
        transition={{ duration: 80, repeat: Infinity, ease: "linear" }}
        className="pointer-events-none absolute -right-56 top-1/2 size-[36rem] -translate-y-1/2 rounded-full border border-dashed border-[#C6A75E]/15"
      />

      <div
        data-camera-frame="contact"
        className="relative z-10 mx-auto grid w-full max-w-5xl items-center gap-8 lg:grid-cols-[1fr_1.05fr] lg:gap-14"
      >
        {/* left: just a heading and one line */}
        <div className="max-w-md">
          <motion.p
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.4 }}
            transition={{ duration: 0.6, ease: EASE }}
            className="mb-3 flex items-center gap-3 text-[10px] font-semibold uppercase tracking-[0.4em] text-[#EAD9A7]"
          >
            <span className="relative flex size-2">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-[#EAD9A7] opacity-60" />
              <span className="relative inline-flex size-2 rounded-full bg-[#EAD9A7]" />
            </span>
            Let the story begin
          </motion.p>

          <Heading
            data-camera-type
            className="font-serif text-5xl font-light leading-[0.95] tracking-[-0.04em] sm:text-6xl lg:text-7xl"
          >
            <motion.span
              className="block"
              initial={{ opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.4 }}
              transition={{ duration: 0.9, ease: EASE }}
            >
              Reserve your
            </motion.span>
            <motion.span
              className="block"
              initial={{ opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.4 }}
              transition={{ duration: 0.9, delay: 0.12, ease: EASE }}
            >
              <span className="gold-foil-text italic">legacy.</span>
            </motion.span>
          </Heading>

          <motion.p
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.4 }}
            transition={{ duration: 0.8, delay: 0.3, ease: EASE }}
            className="mt-4 text-sm font-light leading-7 text-white/60 sm:text-base"
          >
            Tell us about your celebration. We’ll listen first, then shape a story that feels unmistakably yours.
          </motion.p>
        </div>

        {/* right: one clean form */}
        <motion.div
          initial={{ opacity: 0, y: 28 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: 0.9, delay: 0.1, ease: EASE }}
          className="group relative"
        >
          {/* glow behind the card, brighter while you type */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -inset-4 rounded-[3rem] bg-[#C6A75E]/10 opacity-60 blur-3xl transition-opacity duration-700 group-focus-within:opacity-100"
          />
          {/* 1px border: faint ring + a gold light that travels around it */}
          <div className="relative overflow-hidden rounded-[2rem] p-px">
            <div aria-hidden="true" className="absolute inset-0 rounded-[2rem] bg-white/10" />
            <div aria-hidden="true" className="absolute inset-0 flex items-center justify-center">
              <motion.div
                animate={reduceMotion ? undefined : { rotate: 360 }}
                transition={{ duration: 7, repeat: Infinity, ease: "linear" }}
                className="aspect-square w-[220%] shrink-0 [background:conic-gradient(from_0deg,transparent_0deg,transparent_240deg,rgba(198,167,94,0.9)_310deg,#fff6d6_340deg,transparent_360deg)]"
              />
            </div>
            <div className="relative rounded-[calc(2rem-1px)] bg-[#0b0b09] p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] sm:p-7">
          <AnimatePresence mode="wait" initial={false}>
            {sent ? (
              <SuccessPanel
                key="sent"
                onReset={() => {
                  setSent(false);
                  setStatusMessage("");
                }}
              />
            ) : (
              <motion.form
                key="form"
                onSubmit={handleSubmit}
                aria-label="Wedding enquiry"
                variants={listVariants}
                initial="hidden"
                whileInView="show"
                viewport={{ once: true, amount: 0.2 }}
                exit={{ opacity: 0, y: -12, transition: { duration: 0.25 } }}
                className="space-y-2"
              >
                <Field
                  label="Your name"
                  id="contact-name"
                  type="text"
                  name="name"
                  autoComplete="name"
                  value={formData.name}
                  required
                  minLength={2}
                  maxLength={100}
                  onChange={handleChange}
                />
                <Field
                  label="Email address"
                  id="contact-email"
                  type="email"
                  name="email"
                  autoComplete="email"
                  value={formData.email}
                  required
                  maxLength={254}
                  onChange={handleChange}
                />
                <Field
                  label="Phone number"
                  id="contact-phone"
                  type="tel"
                  name="phone"
                  autoComplete="tel"
                  inputMode="tel"
                  value={formData.phone}
                  required
                  minLength={10}
                  maxLength={20}
                  onChange={handleChange}
                  aria-describedby="contact-phone-hint"
                  hint="Add your country code if you are abroad."
                />
                <Field
                  as="textarea"
                  label="Tell us about your day"
                  id="contact-message"
                  name="message"
                  rows={3}
                  value={formData.message}
                  required
                  minLength={10}
                  maxLength={2000}
                  onChange={handleChange}
                />

                <AnimatePresence>
                  {statusMessage && (
                    <motion.p
                      role="status"
                      aria-live="polite"
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      className="overflow-hidden pt-2 text-xs leading-5 text-rose-300"
                    >
                      {statusMessage}
                    </motion.p>
                  )}
                </AnimatePresence>

                <motion.div variants={itemVariants} className="pt-3">
                  <motion.button
                    type="submit"
                    disabled={loading}
                    whileHover={reduceMotion ? undefined : { scale: 1.02 }}
                    whileTap={{ scale: 0.97 }}
                    className="group relative inline-flex min-h-12 w-full items-center justify-center gap-3 overflow-hidden rounded-full bg-[#EAD9A7] px-6 py-3 text-[11px] font-bold uppercase tracking-[0.24em] text-[#17130c] disabled:cursor-wait disabled:opacity-60"
                  >
                    <span
                      aria-hidden="true"
                      className="absolute inset-y-0 -left-1/3 w-1/3 -skew-x-12 bg-white/70 opacity-0 transition-all duration-700 group-hover:left-[120%] group-hover:opacity-100"
                    />
                    <span className="relative z-10">{loading ? "Sending…" : "Send enquiry"}</span>
                    {loading ? (
                      <span
                        aria-hidden="true"
                        className="relative z-10 size-4 animate-spin rounded-full border border-[#17130c]/30 border-t-[#17130c]"
                      />
                    ) : (
                      <ArrowRight
                        size={16}
                        className="relative z-10 transition-transform duration-300 group-hover:translate-x-1"
                      />
                    )}
                  </motion.button>
                </motion.div>
              </motion.form>
            )}
          </AnimatePresence>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
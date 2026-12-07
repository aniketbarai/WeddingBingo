import { useEffect, useRef } from "react";
import { useReducedMotion } from "framer-motion";

const FRAME_MASKS = {
  gallery: "inset(13% 8% 5% round 26px)",
  reel: "inset(8% 9% 8% round 24px)",
  testimonials: "inset(9% 4% 2% round 28px)",
  faq: "inset(7% 3% 2% round 20px)",
  contact: "inset(10% 5% 4% round 30px)",
};

export default function CinematicScrollDirector() {
  const cursorRef = useRef(null);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    if (reduceMotion) return undefined;

    let disposed = false;
    let observer;
    let layoutObserver;
    let refreshFrame = 0;
    let attachNewScenes = false;
    let gsap;
    let ScrollTrigger;
    let cinematicRoot;
    let activeMagnet = null;
    const tweens = new Set();
    const framedElements = new WeakSet();
    const parallaxImages = new WeakSet();
    const progressiveText = new WeakSet();
    const magnetControls = new WeakMap();
    const quickToFunctions = new Set();
    const rememberQuickTween = (quickTo) => {
      if (quickTo) quickToFunctions.add(quickTo);
    };
    let removeListeners = () => {};

    const loadAnimations = async () => {
      try {
        const [gsapModule, scrollTriggerModule] = await Promise.all([
          import("gsap"),
          // gsap ships its plugin files with an uppercase S. Importing
          // "gsap/scrollTrigger" resolves on macOS/Windows (case-insensitive
          // filesystems) but fails on Linux CI/Vercel/Render, which broke the
          // production build. Always use the real filename.
          import("gsap/ScrollTrigger"),
        ]);
        if (disposed) return;

        gsap = gsapModule.gsap || gsapModule.default;
        ScrollTrigger = scrollTriggerModule.ScrollTrigger || scrollTriggerModule.default;
        gsap.registerPlugin(ScrollTrigger);

        const root = document.querySelector("[data-cinematic-root]");
        if (!root) return;
        cinematicRoot = root;

        const isCompact = window.matchMedia("(max-width: 767px)").matches;
        const frameStart = isCompact
          ? "inset(4% 2% 1% round 12px)"
          : "inset(10% 7% 3% round 24px)";

        const attachScrollScenes = () => {
          root.querySelectorAll("[data-camera-frame]").forEach((frame) => {
            if (framedElements.has(frame)) return;
            framedElements.add(frame);
            const mask = isCompact
              ? frameStart
              : FRAME_MASKS[frame.dataset.cameraFrame] || frameStart;
            const tween = gsap.fromTo(
              frame,
              { clipPath: mask },
              {
                clipPath: "inset(0% 0% 0% round 0px)",
                ease: "none",
                scrollTrigger: {
                  trigger: frame,
                  start: "top 94%",
                  end: "top 44%",
                  scrub: isCompact ? 0.45 : 0.85,
                  invalidateOnRefresh: true,
                },
              },
            );
            tweens.add(tween);
          });

          root.querySelectorAll("[data-camera-image]").forEach((image) => {
            if (parallaxImages.has(image)) return;
            parallaxImages.add(image);
            const trigger =
              image.closest("[data-camera-frame]") || image.closest("section") || image;
            const isZoom = image.dataset.cameraImage === "zoom";
            const tween = gsap.fromTo(
              image,
              isZoom
                ? { scale: 1.12, yPercent: 4 }
                : { objectPosition: "50% 62%" },
              {
                ...(isZoom ? { scale: 1.02, yPercent: -3 } : { objectPosition: "50% 38%" }),
                ease: "none",
                scrollTrigger: {
                  trigger,
                  start: "top bottom",
                  end: "bottom top",
                  scrub: isCompact ? 0.45 : 0.9,
                  invalidateOnRefresh: true,
                },
              },
            );
            tweens.add(tween);
          });

          root.querySelectorAll("[data-camera-type]").forEach((text) => {
            if (progressiveText.has(text)) return;
            progressiveText.add(text);
            const tween = gsap.fromTo(
              text,
              { clipPath: "inset(0% 100% 0% 0%)" },
              {
                clipPath: "inset(0% 0% 0% 0%)",
                ease: "none",
                scrollTrigger: {
                  trigger: text,
                  start: "top 92%",
                  end: "top 58%",
                  scrub: 0.6,
                  invalidateOnRefresh: true,
                },
              },
            );
            tweens.add(tween);
          });
        };

        const scheduleRefresh = (includeNewScenes = false) => {
          attachNewScenes ||= includeNewScenes;
          if (refreshFrame) return;
          refreshFrame = window.requestAnimationFrame(() => {
            refreshFrame = 0;
            if (disposed) return;
            if (attachNewScenes) {
              attachNewScenes = false;
              attachScrollScenes();
            }
            ScrollTrigger.refresh();
          });
        };

        const cursor = cursorRef.current;
        const pointerIsFine = window.matchMedia("(pointer: fine)").matches;
        let cursorX;
        let cursorY;
        let cursorScale;

        const getMagnetControls = (magnet) => {
          const mover = magnet.querySelector("[data-camera-magnet-inner]") || magnet;
          let controls = magnetControls.get(mover);
          if (!controls) {
            controls = {
              x: gsap.quickTo(mover, "x", { duration: 0.26, ease: "power3.out" }),
              y: gsap.quickTo(mover, "y", { duration: 0.26, ease: "power3.out" }),
            };
            magnetControls.set(mover, controls);
            rememberQuickTween(controls.x);
            rememberQuickTween(controls.y);
          }
          return controls;
        };

        const resetMagnet = () => {
          if (!activeMagnet) return;
          const controls = getMagnetControls(activeMagnet);
          controls.x(0);
          controls.y(0);
          activeMagnet = null;
        };

        const handlePointerMove = (event) => {
          if (!pointerIsFine || !cursor) return;
          cursorX(event.clientX);
          cursorY(event.clientY);

          const target = event.target instanceof Element ? event.target : null;
          const isInsideScene = target?.closest("[data-cinematic-root]") === root;
          const focusTarget = isInsideScene
            ? target.closest("a, button, [data-camera-focus]")
            : null;
          cursor.classList.toggle("is-visible", Boolean(focusTarget));
          cursor.classList.toggle("is-target", Boolean(focusTarget));
          cursorScale(focusTarget ? 1.18 : 0.76);

          const magnet = target?.closest("[data-camera-magnet]");
          if (activeMagnet && activeMagnet !== magnet) resetMagnet();
          if (!magnet) return;

          activeMagnet = magnet;
          const rect = magnet.getBoundingClientRect();
          const deltaX = (event.clientX - (rect.left + rect.width / 2)) * 0.12;
          const deltaY = (event.clientY - (rect.top + rect.height / 2)) * 0.16;
          const controls = getMagnetControls(magnet);
          controls.x(Math.max(-9, Math.min(9, deltaX)));
          controls.y(Math.max(-7, Math.min(7, deltaY)));
        };

        const handlePointerOut = (event) => {
          if (event.relatedTarget) return;
          cursor?.classList.remove("is-visible", "is-target");
          resetMagnet();
        };

        attachScrollScenes();

        if (cursor && pointerIsFine) {
          root.dataset.cameraCursor = "active";
          gsap.set(cursor, { x: -100, y: -100, scale: 0.76 });
          cursorX = gsap.quickTo(cursor, "x", { duration: 0.22, ease: "power3.out" });
          cursorY = gsap.quickTo(cursor, "y", { duration: 0.22, ease: "power3.out" });
          cursorScale = gsap.quickTo(cursor, "scale", { duration: 0.24, ease: "power3.out" });
          rememberQuickTween(cursorX);
          rememberQuickTween(cursorY);
          rememberQuickTween(cursorScale);
          window.addEventListener("pointermove", handlePointerMove, { passive: true });
          window.addEventListener("pointerout", handlePointerOut, { passive: true });
        }

        observer = new MutationObserver((mutations) => {
          if (!mutations.some((mutation) => mutation.addedNodes.length)) return;
          scheduleRefresh(true);
        });
        observer.observe(root, { childList: true, subtree: true });

        if ("ResizeObserver" in window) {
          layoutObserver = new ResizeObserver(() => scheduleRefresh());
          layoutObserver.observe(root);
        }

        const refresh = () => scheduleRefresh();
        window.addEventListener("load", refresh, { once: true });
        window.addEventListener("resize", refresh, { passive: true });
        scheduleRefresh();

        removeListeners = () => {
          window.removeEventListener("load", refresh);
          window.removeEventListener("resize", refresh);
          window.removeEventListener("pointermove", handlePointerMove);
          window.removeEventListener("pointerout", handlePointerOut);
        };
      } catch (error) {
        if (import.meta.env.DEV) console.error("Cinematic scroll setup failed", error);
      }
    };

    loadAnimations();

    return () => {
      disposed = true;
      if (refreshFrame) window.cancelAnimationFrame(refreshFrame);
      observer?.disconnect();
      layoutObserver?.disconnect();
      cinematicRoot?.removeAttribute("data-camera-cursor");
      removeListeners?.();
      quickToFunctions.forEach((quickTo) => quickTo.tween?.kill());
      tweens.forEach((tween) => {
        tween.scrollTrigger?.kill();
        tween.revert();
      });
    };
  }, [reduceMotion]);

  return (
    <div ref={cursorRef} className="cinematic-focus-cursor" aria-hidden="true">
      <span className="cinematic-focus-cursor__corner cinematic-focus-cursor__corner--tl" />
      <span className="cinematic-focus-cursor__corner cinematic-focus-cursor__corner--tr" />
      <span className="cinematic-focus-cursor__corner cinematic-focus-cursor__corner--bl" />
      <span className="cinematic-focus-cursor__corner cinematic-focus-cursor__corner--br" />
      <span className="cinematic-focus-cursor__center" />
    </div>
  );
}

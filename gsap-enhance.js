/* Uniqueness pass — Galley Proof Press motion.
   Personality: galley strips pulled up from the press, one after
   another, with a crisp stepped ease (no spring, no bounce).
   Safe by design:
   - No GSAP (CDN fail / offline)  -> does nothing, site works as before.
   - prefers-reduced-motion        -> does nothing.
   - Never hides content via CSS; initial states are set by GSAP only,
     and a safety timer clears any hidden state.
   - Transform/opacity only.
   - Never animates the textarea/editor surface, inputs, or the
     studio container, so typing/clicking is never blocked.
   - Idempotent: a second run is a no-op. */
(function () {
  "use strict";
  if (typeof window === "undefined") return;
  if (window.__galleyProofDone) return;
  window.__galleyProofDone = true;

  var gsap = window.gsap;
  if (!gsap) return; // CDN failed: leave the page exactly as it was.
  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  var hasST = typeof window.ScrollTrigger !== "undefined";
  if (hasST) gsap.registerPlugin(window.ScrollTrigger);

  var PULL = "steps(10)"; // crisp press pull, not a smooth glide
  var touched = [];

  function visible(el) {
    var r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  }
  function pick(sel) {
    var list = document.querySelectorAll(sel);
    var out = [];
    for (var i = 0; i < list.length; i++) if (visible(list[i])) out.push(list[i]);
    return out;
  }
  function pullUp(targets, opts) {
    if (!targets.length) return;
    opts = opts || {};
    touched = touched.concat(targets);
    gsap.fromTo(targets,
      { y: 44, autoAlpha: 0 },
      {
        y: 0, autoAlpha: 1,
        duration: opts.duration || 0.55,
        stagger: opts.stagger != null ? opts.stagger : 0.09,
        delay: opts.delay || 0,
        ease: PULL,
        overwrite: true,
        clearProps: "transform,opacity,visibility"
      });
  }

  function run() {
    /* 1. Top rule drops in like the press bed locking. */
    var topbar = document.querySelector(".topbar");
    if (topbar && visible(topbar)) {
      touched.push(topbar);
      gsap.fromTo(topbar,
        { y: -26, autoAlpha: 0 },
        { y: 0, autoAlpha: 1, duration: 0.4, ease: "steps(8)",
          clearProps: "transform,opacity,visibility" });
    }

    /* 2. Hero proof strips pull up sequentially:
       kicker, headline, lede, then the stat blocks. */
    pullUp(pick(".hero .kicker, .hero h1, .hero .lede"),
      { delay: 0.1, stagger: 0.11, duration: 0.6 });
    pullUp(pick(".hero .hstat"),
      { delay: 0.42, stagger: 0.08, duration: 0.5 });

    /* 3. Scroll: index cards and cheat strips pull up in batches.
       The studio/editor is deliberately never a target. */
    if (hasST) {
      var targets = pick(".grid .card, .cheat h2, .cheat-grid > div");
      if (targets.length) {
        touched = touched.concat(targets);
        gsap.set(targets, { y: 44, autoAlpha: 0 });
        window.ScrollTrigger.batch(targets, {
          start: "top 94%",
          once: true,
          onEnter: function (batch) {
            gsap.to(batch, {
              y: 0, autoAlpha: 1, duration: 0.55, stagger: 0.08,
              ease: PULL, overwrite: true,
              clearProps: "transform,opacity,visibility"
            });
          }
        });
      }
    }

    /* Safety net: nothing may stay hidden (layout shift, ST miss). */
    setTimeout(function () {
      touched.forEach(function (el) {
        if (gsap.getProperty(el, "opacity") === 0) {
          gsap.set(el, { clearProps: "transform,opacity,visibility" });
        }
      });
    }, 4000);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", run);
  } else {
    run();
  }
})();

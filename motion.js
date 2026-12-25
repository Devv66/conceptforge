/* ConceptForge motion — premium and quiet.
   One job: gentle staggered rise-in as sections enter the viewport.
   Transform/opacity only, IntersectionObserver driven, no canvas,
   no particles, no marquee, no cursor effects, no rAF loop.
   Decorative only: no app state is read or written. Stands down
   completely for reduced motion, and content stays visible if
   this file never runs. */
(function () {
  "use strict";
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  if (!("IntersectionObserver" in window)) return;

  var targets = document.querySelectorAll(
    ".hero-copy, .snapshot, .kpi-strip, .monitor-head, .monitor-card," +
    " .section-head, .pipeline li, .panel, .trust-card"
  );
  if (!targets.length) return;

  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        entry.target.classList.add("cf-in");
        io.unobserve(entry.target);
      }
    });
  }, { threshold: 0.08, rootMargin: "0px 0px -6% 0px" });

  targets.forEach(function (el, i) {
    /* Stagger only within a small window so late sections never lag. */
    el.style.setProperty("--cf-delay", Math.min(i % 4, 3) * 70 + "ms");
    el.classList.add("cf-rise");
    io.observe(el);
  });

  /* Safety net: anything still hidden after 2.5s is shown, so a
     screenshot or an odd viewport can never capture blank space. */
  setTimeout(function () {
    targets.forEach(function (el) { el.classList.add("cf-in"); });
  }, 2500);
})();

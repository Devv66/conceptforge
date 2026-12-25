/* ConceptForge motion — rich, butter-smooth, quiet.
   Page-load stagger, scroll reveal + scene parallax, card tilt/lift,
   count-up numbers, button magnetism, cursor parallax in the hero,
   and a scroll-progress hairline. Transform/opacity only, one
   shared requestAnimationFrame loop with lerp smoothing and
   cubic-bezier(.22,1,.36,1) easing for timed moves, so motion is
   compositor-only and 120Hz-ready with no layout work per frame.
   Decorative only: no app state is read for decisions or written.
   Stands down completely for reduced motion; coarse pointers lose
   tilt/parallax/magnetism but keep reveals and count-ups; content
   stays visible if this file never runs. */
(function () {
  "use strict";
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduced) return;
  var finePointer = window.matchMedia("(pointer: fine)").matches;
  var EASE = function (t) { /* cubic-bezier(.22,1,.36,1) approximation */
    return 1 - Math.pow(1 - t, 4);
  };
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

  /* ---------- Shared rAF loop: runs only while something moves --- */
  var jobs = new Set();
  var rafId = 0;
  function loop(now) {
    rafId = 0;
    jobs.forEach(function (job) { if (!job(now)) jobs.delete(job); });
    if (jobs.size && !document.hidden) rafId = requestAnimationFrame(loop);
  }
  function kick(job) {
    jobs.add(job);
    if (!rafId && !document.hidden) rafId = requestAnimationFrame(loop);
  }
  document.addEventListener("visibilitychange", function () {
    if (!document.hidden && jobs.size && !rafId) rafId = requestAnimationFrame(loop);
  });

  /* ---------- Page-load stagger ---------- */
  var loadGroups = [
    [".brand-block", "cf-load-left", 0],
    [".rail-nav a", "cf-load-left", 70],
    [".system-card", "cf-load-left", 420],
    [".rail-foot", "cf-load-left", 500],
    [".topbar", "cf-load", 60],
    [".hero-copy > *", "cf-load", 130],
    [".snapshot", "cf-load", 380]
  ];
  loadGroups.forEach(function (group) {
    document.querySelectorAll(group[0]).forEach(function (el, i) {
      el.classList.add(group[1]);
      el.style.setProperty("--cf-delay", (group[2] + i * 80) + "ms");
    });
  });
  requestAnimationFrame(function () {
    requestAnimationFrame(function () { document.body.classList.add("cf-loaded"); });
  });
  /* Once the load stagger lands, strip its classes so parallax and
     tilt own the transform with no transition fighting them. */
  setTimeout(function () {
    document.querySelectorAll(".cf-load, .cf-load-left").forEach(function (el) {
      el.classList.remove("cf-load", "cf-load-left");
      el.style.removeProperty("--cf-delay");
    });
  }, 1900);

  /* ---------- Scroll reveal ---------- */
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          var el = entry.target;
          el.classList.add("cf-in");
          io.unobserve(el);
          /* Free the transform for tilt once the reveal lands. */
          setTimeout(function () {
            el.classList.remove("cf-rise", "cf-in");
            el.style.removeProperty("--cf-delay");
          }, 1250);
        }
      });
    }, { threshold: 0, rootMargin: "0px 0px -6% 0px" });
    document.querySelectorAll(
      ".kpi-strip, .monitor-head, .monitor-card, .section-head," +
      " .pipeline li, .panel, .trust-card, .site-footer"
    ).forEach(function (el, i) {
      el.style.setProperty("--cf-delay", Math.min(i % 4, 3) * 80 + "ms");
      el.classList.add("cf-rise");
      io.observe(el);
    });
    /* Safety net: nothing may stay hidden. */
    setTimeout(function () {
      document.querySelectorAll(".cf-rise").forEach(function (el) {
        if (el.getBoundingClientRect().top < window.innerHeight) el.classList.add("cf-in");
      });
    }, 3000);
  }

  /* ---------- Count-up numbers (exact final text restored) ---------- */
  function countUp(el) {
    var finalText = el.textContent.trim();
    var parts = finalText.split("/").map(function (s) { return parseInt(s, 10); });
    if (parts.some(isNaN) || parts.every(function (n) { return n === 0; })) return;
    var start = 0, DUR = 1100;
    kick(function (now) {
      if (!start) start = now;
      var t = clamp((now - start) / DUR, 0, 1);
      var e = EASE(t);
      el.textContent = parts.map(function (n) { return Math.round(n * e); }).join("/");
      if (t >= 1) { el.textContent = finalText; return false; }
      return true;
    });
  }
  if ("IntersectionObserver" in window) {
    var cio = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) { countUp(entry.target); cio.unobserve(entry.target); }
      });
    }, { threshold: 0.4 });
    /* KPI + monitor numbers already count up in app.js; only the
       static snapshot score is counted here to avoid double tweens. */
    document.querySelectorAll(".snapshot-score .big").forEach(function (el) { cio.observe(el); });
  }

  /* ---------- Scroll: progress hairline + scene parallax ---------- */
  var progress = document.createElement("div");
  progress.className = "cf-scroll-progress";
  progress.setAttribute("aria-hidden", "true");
  document.body.appendChild(progress);

  var heroCopy = document.querySelector(".hero-copy");
  var snapshot = document.querySelector(".snapshot");
  var scrollTarget = window.scrollY || 0;
  var scrollSmooth = scrollTarget;
  function scrollJob() {
    scrollSmooth += (scrollTarget - scrollSmooth) * 0.12;
    if (Math.abs(scrollTarget - scrollSmooth) < 0.05) scrollSmooth = scrollTarget;
    var max = document.documentElement.scrollHeight - window.innerHeight;
    progress.style.transform = "scaleX(" + (max > 0 ? clamp(scrollSmooth / max, 0, 1) : 0) + ")";
    /* Hero scene shift: copy drifts up slower, snapshot faster,
       both fading slightly as the scene leaves. Transform only;
       skipped once the hero is off screen. */
    if (scrollSmooth < window.innerHeight * 1.1) {
      var y = scrollSmooth;
      if (heroCopy) {
        heroCopy.style.transform = "translateY(" + (-y * 0.06) + "px)";
        heroCopy.style.opacity = String(clamp(1 - y / (window.innerHeight * 1.15), 0.25, 1));
      }
      if (snapshot && !snapshot.classList.contains("cf-tilting")) {
        snapshot.style.transform = "translateY(" + (-y * 0.11) + "px)";
      }
    }
    return scrollSmooth !== scrollTarget;
  }
  window.addEventListener("scroll", function () {
    scrollTarget = window.scrollY || 0;
    kick(scrollJob);
  }, { passive: true });
  kick(scrollJob);

  /* ---------- Cursor parallax + card tilt + magnetism ---------- */
  if (finePointer) {
    var pointer = { x: 0, y: 0, tx: 0, ty: 0, seen: false };
    var hero = document.querySelector(".hero");
    function parallaxJob() {
      pointer.x += (pointer.tx - pointer.x) * 0.07;
      pointer.y += (pointer.ty - pointer.y) * 0.07;
      if (heroCopy && scrollSmooth < 40) {
        heroCopy.style.transform =
          "translate3d(" + (pointer.x * -7) + "px," + (pointer.y * -5) + "px,0)";
      }
      return Math.abs(pointer.tx - pointer.x) > 0.001 ||
             Math.abs(pointer.ty - pointer.y) > 0.001;
    }
    if (hero) {
      hero.addEventListener("pointermove", function (ev) {
        pointer.tx = (ev.clientX / window.innerWidth - 0.5) * 2;
        pointer.ty = (ev.clientY / window.innerHeight - 0.5) * 2;
        pointer.seen = true;
        kick(parallaxJob);
      }, { passive: true });
      hero.addEventListener("pointerleave", function () {
        pointer.tx = 0; pointer.ty = 0;
        kick(parallaxJob);
      }, { passive: true });
    }

    /* Tilt/lift: lerp toward the pointer, spring back on leave. */
    document.querySelectorAll(".snapshot, .monitor-card, .pipeline li, .trust-card")
      .forEach(function (card) {
        card.classList.add("cf-tilt");
        var rx = 0, ry = 0, lift = 0, trx = 0, try_ = 0, tlift = 0, active = false;
        function tiltJob() {
          rx += (trx - rx) * 0.14;
          ry += (try_ - ry) * 0.14;
          lift += (tlift - lift) * 0.14;
          card.style.transform =
            "perspective(900px) translateY(" + lift + "px)" +
            " rotateX(" + rx + "deg) rotateY(" + ry + "deg)";
          var settled = Math.abs(trx - rx) < 0.01 && Math.abs(try_ - ry) < 0.01 &&
                        Math.abs(tlift - lift) < 0.05;
          if (settled && !active) {
            card.style.transform = "";
            card.classList.remove("cf-tilting");
            return false;
          }
          return !settled || active;
        }
        card.addEventListener("pointermove", function (ev) {
          var r = card.getBoundingClientRect();
          var px = (ev.clientX - r.left) / r.width - 0.5;
          var py = (ev.clientY - r.top) / r.height - 0.5;
          try_ = px * 5;          /* max 2.5deg each way: halka, premium */
          trx = py * -5;
          tlift = -4;
          active = true;
          card.classList.add("cf-tilting");
          kick(tiltJob);
        }, { passive: true });
        card.addEventListener("pointerleave", function () {
          trx = 0; try_ = 0; tlift = 0; active = false;
          kick(tiltJob);
        }, { passive: true });
      });

    /* Magnetic primary actions: a few px toward the cursor. */
    document.querySelectorAll(".intro-actions .btn-primary").forEach(function (btn) {
      var x = 0, y = 0, tx = 0, ty = 0, active = false;
      function magJob() {
        x += (tx - x) * 0.18;
        y += (ty - y) * 0.18;
        btn.style.transform = "translate3d(" + x + "px," + y + "px,0)";
        var settled = Math.abs(tx - x) < 0.05 && Math.abs(ty - y) < 0.05;
        if (settled && !active) { btn.style.transform = ""; return false; }
        return !settled || active;
      }
      btn.addEventListener("pointermove", function (ev) {
        var r = btn.getBoundingClientRect();
        tx = clamp((ev.clientX - (r.left + r.width / 2)) * 0.16, -5, 5);
        ty = clamp((ev.clientY - (r.top + r.height / 2)) * 0.22, -4, 4);
        active = true;
        kick(magJob);
      }, { passive: true });
      btn.addEventListener("pointerleave", function () {
        tx = 0; ty = 0; active = false;
        kick(magJob);
      }, { passive: true });
    });
  }

  /* ---------- Workspace stage entrance ----------
     app.js re-renders #app-root on every stage change (and on each
     answer). Animate children only when the panel heading changes,
     so answering a question never replays the entrance. */
  var appRoot = document.getElementById("app-root");
  if (appRoot && "MutationObserver" in window) {
    var lastHeading = "";
    var mo = new MutationObserver(function () {
      var panel = appRoot.querySelector(".panel");
      if (!panel) return;
      var heading = panel.querySelector("h2");
      var text = heading ? heading.textContent : "";
      if (text === lastHeading) return;
      lastHeading = text;
      Array.prototype.forEach.call(panel.children, function (child, i) {
        child.style.setProperty("--cf-delay", Math.min(i, 6) * 60 + "ms");
      });
      panel.classList.remove("cf-panel-in");
      void panel.offsetWidth; /* restart the entrance cleanly */
      panel.classList.add("cf-panel-in");
    });
    mo.observe(appRoot, { childList: true });
  }
})();

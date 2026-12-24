/* ConceptForge motion layer.
   A concept constellation behind the hero that leans toward the cursor,
   3D tilt with glare on the instrument cards, magnetic actions, KPI
   counters fed by the real values on the page, scroll parallax and a
   scrollspy rail. Decorative only: no app state is read or written.
   Stands down for reduced motion, coarse pointers and hidden tabs. */
(function () {
  "use strict";
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia("(pointer: fine)").matches;
  var smallScreen = window.matchMedia("(max-width: 760px)").matches;

  /* ---------- Scroll progress trace ---------- */
  var progress = document.createElement("div");
  progress.className = "cf-progress";
  progress.setAttribute("aria-hidden", "true");
  document.body.appendChild(progress);

  /* ---------- Cursor spotlight ---------- */
  var spot = document.createElement("div");
  spot.className = "cf-spotlight";
  spot.setAttribute("aria-hidden", "true");
  document.body.appendChild(spot);

  var pointer = { x: -9999, y: -9999, nx: 0, ny: 0, seen: false };
  var scrollY = window.scrollY || 0;
  var ticking = false;

  function onScroll() {
    scrollY = window.scrollY || 0;
    if (!ticking) { ticking = true; requestAnimationFrame(applyScroll); }
  }
  function applyScroll() {
    ticking = false;
    var max = document.documentElement.scrollHeight - window.innerHeight;
    progress.style.transform = "scaleX(" + (max > 0 ? Math.min(1, scrollY / max) : 0) + ")";
    if (canvas && !reduced) {
      canvas.style.transform = "translateY(" + (scrollY * 0.14) + "px)";
    }
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  applyScroll();

  /* ---------- Hero constellation ---------- */
  var hero = document.querySelector(".hero");
  var canvas = null, ctx = null, nodes = [], pulses = [], rafId = null;
  var heroVisible = true, W = 0, H = 0, dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  var COLORS = ["#37c98c", "#4cc38a", "#d9a441", "#e0785f", "#8fe3bd"];

  function buildNodes() {
    var count = smallScreen ? 30 : 74;
    nodes = [];
    for (var i = 0; i < count; i++) {
      nodes.push({
        x: Math.random() * W, y: Math.random() * H,
        vx: (Math.random() - 0.5) * 0.22, vy: (Math.random() - 0.5) * 0.22,
        r: 1.4 + Math.random() * 2.4,
        c: COLORS[i % COLORS.length],
        depth: 0.35 + Math.random() * 0.65
      });
    }
  }
  function sizeCanvas() {
    if (!canvas || !hero) return;
    var rect = hero.getBoundingClientRect();
    W = rect.width + 40; H = rect.height + 60;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    buildNodes();
  }
  function drawConstellation(now) {
    ctx.clearRect(0, 0, W, H);
    var rect = hero.getBoundingClientRect();
    var px = pointer.x - rect.left + 20, py = pointer.y - rect.top + 30;
    var linkDist = smallScreen ? 92 : 128;
    var i, j, a, b, dx, dy, d;
    for (i = 0; i < nodes.length; i++) {
      a = nodes[i];
      if (!reduced) {
        a.x += a.vx; a.y += a.vy;
        if (a.x < 0 || a.x > W) a.vx *= -1;
        if (a.y < 0 || a.y > H) a.vy *= -1;
        /* Nodes lean toward the cursor: the graph notices you. */
        dx = px - a.x; dy = py - a.y; d = Math.hypot(dx, dy);
        if (pointer.seen && d < 190 && d > 34) {
          a.x += (dx / d) * 0.32 * a.depth;
          a.y += (dy / d) * 0.32 * a.depth;
        }
      }
    }
    ctx.lineWidth = 1;
    for (i = 0; i < nodes.length; i++) {
      for (j = i + 1; j < nodes.length; j++) {
        a = nodes[i]; b = nodes[j];
        dx = a.x - b.x; dy = a.y - b.y; d = dx * dx + dy * dy;
        if (d < linkDist * linkDist) {
          ctx.strokeStyle = "rgba(76,195,138," + (0.24 * (1 - Math.sqrt(d) / linkDist)).toFixed(3) + ")";
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        }
      }
    }
    if (pointer.seen && !reduced) {
      for (i = 0; i < nodes.length; i++) {
        a = nodes[i];
        dx = px - a.x; dy = py - a.y; d = Math.hypot(dx, dy);
        if (d < 210) {
          ctx.strokeStyle = "rgba(143,227,189," + (0.4 * (1 - d / 210)).toFixed(3) + ")";
          ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(a.x, a.y); ctx.stroke();
        }
      }
      var glow = ctx.createRadialGradient(px, py, 0, px, py, 90);
      glow.addColorStop(0, "rgba(55,201,140,0.20)");
      glow.addColorStop(1, "rgba(55,201,140,0)");
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(px, py, 90, 0, Math.PI * 2); ctx.fill();
    }
    for (i = 0; i < nodes.length; i++) {
      a = nodes[i];
      ctx.fillStyle = a.c;
      ctx.globalAlpha = 0.55 + a.depth * 0.45;
      ctx.beginPath(); ctx.arc(a.x, a.y, a.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    /* Click pulses: a repair wave through the graph. */
    pulses = pulses.filter(function (p) { return now - p.t < 900; });
    pulses.forEach(function (p) {
      var age = (now - p.t) / 900;
      ctx.strokeStyle = "rgba(143,227,189," + (0.55 * (1 - age)).toFixed(3) + ")";
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(p.x, p.y, 12 + age * 150, 0, Math.PI * 2); ctx.stroke();
    });
  }
  function loop(now) {
    if (!heroVisible || document.hidden) { rafId = null; return; }
    drawConstellation(now || performance.now());
    rafId = requestAnimationFrame(loop);
  }
  function wake() { if (!rafId && !reduced) rafId = requestAnimationFrame(loop); }

  if (hero) {
    canvas = document.createElement("canvas");
    canvas.className = "cf-constellation";
    canvas.setAttribute("aria-hidden", "true");
    hero.insertBefore(canvas, hero.firstChild);
    ctx = canvas.getContext("2d");
    sizeCanvas();
    if (reduced) { drawConstellation(performance.now()); }
    else {
      wake();
      if ("IntersectionObserver" in window) {
        new IntersectionObserver(function (entries) {
          heroVisible = entries[0].isIntersecting;
          if (heroVisible) wake();
        }, { threshold: 0.02 }).observe(hero);
      }
      document.addEventListener("visibilitychange", function () { if (!document.hidden) wake(); });
      var resizeTimer = null;
      window.addEventListener("resize", function () {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(function () { sizeCanvas(); wake(); }, 180);
      });
      hero.addEventListener("pointerdown", function (e) {
        var rect = hero.getBoundingClientRect();
        pulses.push({ x: e.clientX - rect.left + 20, y: e.clientY - rect.top + 30, t: performance.now() });
        wake();
      });
    }
  }

  /* ---------- Pointer: spotlight, hero parallax, floating chips ---------- */
  var heroCopy = document.querySelector(".hero-copy");
  var snapshot = document.querySelector(".snapshot");
  var chips = [];
  if (snapshot && !smallScreen && !reduced) {
    [["prerequisite", "", "-14px", "auto", "-18px", "auto", 26],
     ["misconception tag", "cf-chip-gap", "auto", "-16px", "38%", "auto", -34],
     ["measured retest", "cf-chip-shaky", "auto", "24px", "auto", "-16px", 20]
    ].forEach(function (spec) {
      var chip = document.createElement("span");
      chip.className = "cf-chip " + spec[1];
      chip.textContent = spec[0];
      chip.setAttribute("aria-hidden", "true");
      chip.style.left = spec[2]; chip.style.right = spec[3];
      chip.style.top = spec[4]; chip.style.bottom = spec[5];
      chip.dataset.depth = spec[6];
      snapshot.appendChild(chip);
      chips.push(chip);
    });
  }

  var smooth = { x: 0, y: 0 };
  function pointerLoop() {
    smooth.x += (pointer.nx - smooth.x) * 0.07;
    smooth.y += (pointer.ny - smooth.y) * 0.07;
    if (heroCopy) {
      heroCopy.style.transform =
        "translate3d(" + (smooth.x * -7) + "px," + (smooth.y * -5) + "px,0)";
    }
    chips.forEach(function (chip, i) {
      var depth = parseFloat(chip.dataset.depth);
      var bob = Math.sin(performance.now() / 1400 + i * 2.1) * 4;
      chip.style.transform =
        "translate3d(" + (smooth.x * depth) + "px," + (smooth.y * depth * 0.7 + bob) + "px,40px)";
    });
    if (Math.abs(pointer.nx - smooth.x) > 0.001 || Math.abs(pointer.ny - smooth.y) > 0.001 || chips.length) {
      requestAnimationFrame(pointerLoop);
    } else { pointerLoop.running = false; }
  }
  function kickPointerLoop() {
    if (!pointerLoop.running) { pointerLoop.running = true; requestAnimationFrame(pointerLoop); }
  }

  if (finePointer && !reduced) {
    document.addEventListener("pointermove", function (e) {
      pointer.x = e.clientX; pointer.y = e.clientY; pointer.seen = true;
      pointer.nx = (e.clientX / window.innerWidth - 0.5) * 2;
      pointer.ny = (e.clientY / window.innerHeight - 0.5) * 2;
      document.body.classList.add("cf-pointer");
      document.documentElement.style.setProperty("--mx", e.clientX + "px");
      document.documentElement.style.setProperty("--my", e.clientY + "px");
      kickPointerLoop();
      wake();
    }, { passive: true });
    document.addEventListener("pointerleave", function () {
      pointer.seen = false;
      document.body.classList.remove("cf-pointer");
    });
  }

  /* ---------- 3D tilt + glare on instrument cards ---------- */
  function addTilt(el, maxDeg) {
    if (!el || !finePointer || reduced) return;
    var raf = null;
    el.addEventListener("pointermove", function (e) {
      var rect = el.getBoundingClientRect();
      var rx = ((e.clientY - rect.top) / rect.height - 0.5) * -2;
      var ry = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      el.style.setProperty("--mx", (e.clientX - rect.left) + "px");
      el.style.setProperty("--my", (e.clientY - rect.top) + "px");
      if (raf) cancelAnimationFrame(raf);
      raf = requestAnimationFrame(function () {
        el.style.transition = "transform 0.12s ease-out";
        el.style.transform = "perspective(1000px) rotateX(" + (rx * maxDeg) +
          "deg) rotateY(" + (ry * maxDeg) + "deg) translateY(-3px)";
      });
    });
    el.addEventListener("pointerleave", function () {
      if (raf) cancelAnimationFrame(raf);
      el.style.transition = "transform 0.65s cubic-bezier(0.22,1,0.36,1)";
      el.style.transform = "";
    });
  }
  addTilt(snapshot, 6);
  document.querySelectorAll(".monitor-card").forEach(function (el) { addTilt(el, 4.5); });
  document.querySelectorAll(".pipeline li").forEach(function (el) { addTilt(el, 5); });
  document.querySelectorAll(".trust-card").forEach(function (el) { addTilt(el, 4); });

  /* ---------- Magnetic actions ---------- */
  function addMagnetic(el, strength) {
    if (!el || !finePointer || reduced) return;
    el.addEventListener("pointermove", function (e) {
      var rect = el.getBoundingClientRect();
      var dx = e.clientX - (rect.left + rect.width / 2);
      var dy = e.clientY - (rect.top + rect.height / 2);
      el.style.transition = "transform 0.15s ease-out";
      el.style.transform = "translate(" + (dx * strength) + "px," + (dy * strength) + "px)";
    });
    el.addEventListener("pointerleave", function () {
      el.style.transition = "transform 0.55s cubic-bezier(0.34,1.56,0.64,1)";
      el.style.transform = "";
    });
  }
  addMagnetic(document.getElementById("start-btn"), 0.22);
  addMagnetic(document.getElementById("sample-btn"), 0.16);

  /* ---------- KPI counters from the real values on the page ---------- */
  function countUp(el) {
    var target = parseInt(el.textContent, 10);
    if (isNaN(target) || target === 0 || reduced) return;
    var start = null, duration = 1100;
    function step(now) {
      if (!start) start = now;
      var t = Math.min(1, (now - start) / duration);
      var eased = 1 - Math.pow(1 - t, 4);
      el.textContent = String(Math.round(target * eased));
      if (t < 1) requestAnimationFrame(step);
      else el.textContent = String(target);
    }
    requestAnimationFrame(step);
  }
  if ("IntersectionObserver" in window) {
    var kpiObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) { countUp(entry.target); kpiObserver.unobserve(entry.target); }
      });
    }, { threshold: 0.6 });
    document.querySelectorAll(".kpi-value").forEach(function (el) { kpiObserver.observe(el); });

    /* Pipeline steps light up in sequence as they arrive. */
    var stepObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          var items = Array.prototype.slice.call(document.querySelectorAll(".pipeline li"));
          items.forEach(function (li, i) {
            setTimeout(function () { li.classList.add("cf-in"); }, reduced ? 0 : i * 160);
          });
          stepObserver.disconnect();
        }
      });
    }, { threshold: 0.35 });
    var pipeline = document.querySelector(".pipeline");
    if (pipeline) stepObserver.observe(pipeline);

    /* Scrollspy for the rail. */
    var navLinks = {};
    document.querySelectorAll(".rail-nav a").forEach(function (a) {
      navLinks[a.getAttribute("href").slice(1)] = a;
    });
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting && navLinks[entry.target.id]) {
          Object.keys(navLinks).forEach(function (k) { navLinks[k].classList.remove("cf-active"); });
          navLinks[entry.target.id].classList.add("cf-active");
        }
      });
    }, { rootMargin: "-38% 0px -55% 0px" });
    ["overview", "workflow", "app", "lab", "trust"].forEach(function (id) {
      var section = document.getElementById(id);
      if (section) spy.observe(section);
    });
  }

  /* ---------- Real-time data reaction: monitor cards pulse on change ---------- */
  if (!reduced && "MutationObserver" in window) {
    ["monitor-pct", "count-secure", "count-shaky", "count-gap"].forEach(function (id) {
      var el = document.getElementById(id);
      if (!el) return;
      var last = el.textContent;
      new MutationObserver(function () {
        if (el.textContent === last) return;
        last = el.textContent;
        el.animate(
          [{ transform: "scale(1.22)", color: "#8fe3bd" }, { transform: "scale(1)" }],
          { duration: 560, easing: "cubic-bezier(0.34,1.56,0.64,1)" }
        );
        var card = el.closest(".monitor-card");
        if (card) card.animate(
          [{ boxShadow: "0 0 0 2px rgba(55,201,140,0.65), 0 26px 54px rgba(0,0,0,0.45)" },
           { boxShadow: "0 18px 44px rgba(0,0,0,0.34)" }],
          { duration: 900, easing: "ease-out" }
        );
      }).observe(el, { childList: true, characterData: true, subtree: true });
    });
  }

})();

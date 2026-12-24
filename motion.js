/* ConceptForge motion layer v2.
   One spring-physics engine drives the whole console:
   - a 3D knowledge-graph constellation fixed behind every scene,
     turning toward the cursor, re-framing and re-colouring on scroll,
     answering clicks with a repair wave through the nodes;
   - a node-and-ring cursor with lag, stretch and magnetic pull;
   - spring tilt with glare on every instrument card (including cards
     the app renders later), magnetic actions, button ripples;
   - headline letters that assemble and lean away from the cursor,
     decode-scramble eyebrows, staggered 3D scroll choreography,
     a giant outlined scene word, scroll-velocity energy in the graph;
   - live instruments pulse when the real engine values change.
   Decorative only: no app state is read for decisions or written.
   Stands down for reduced motion; coarse pointers lose the cursor,
   tilt and magnetism but keep the scroll scene; hidden tabs and
   offscreen work pause; DPR is capped; a frame-rate guard sheds
   particles before it ever sheds smoothness. */
(function () {
  "use strict";
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia("(pointer: fine)").matches;
  var smallScreen = window.matchMedia("(max-width: 760px)").matches;
  var DPR = Math.min(window.devicePixelRatio || 1, smallScreen ? 1.25 : 1.5);

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }

  /* Spring: position + velocity, integrated with real dt. */
  function Spring(value, stiffness, damping) {
    this.x = value; this.v = 0; this.target = value;
    this.k = stiffness; this.c = damping;
  }
  Spring.prototype.step = function (dt) {
    var f = (this.target - this.x) * this.k - this.v * this.c;
    this.v += f * dt;
    this.x += this.v * dt;
    return this.x;
  };
  Spring.prototype.settled = function () {
    return Math.abs(this.target - this.x) < 0.0004 && Math.abs(this.v) < 0.0004;
  };

  /* ---------- Fixed scene layers ---------- */
  var canvas = document.createElement("canvas");
  canvas.className = "cf-scene";
  canvas.setAttribute("aria-hidden", "true");
  document.body.appendChild(canvas);
  var ctx = canvas.getContext("2d");

  var vignette = document.createElement("div");
  vignette.className = "cf-vignette";
  vignette.setAttribute("aria-hidden", "true");
  document.body.appendChild(vignette);

  var ghost = document.createElement("div");
  ghost.className = "cf-ghost";
  ghost.setAttribute("aria-hidden", "true");
  ghost.textContent = "DIAGNOSE";
  document.body.appendChild(ghost);

  var progress = document.createElement("div");
  progress.className = "cf-progress";
  progress.setAttribute("aria-hidden", "true");
  document.body.appendChild(progress);

  var cursorDot = document.createElement("div");
  cursorDot.className = "cf-cursor-dot";
  cursorDot.setAttribute("aria-hidden", "true");
  var cursorRing = document.createElement("div");
  cursorRing.className = "cf-cursor-ring";
  cursorRing.setAttribute("aria-hidden", "true");
  document.body.appendChild(cursorDot);
  document.body.appendChild(cursorRing);
  if (!reduced) document.body.classList.add("cf-scene-on");
  if (finePointer && !reduced) document.body.classList.add("cf-cursor-on");

  /* ---------- Forge ignition intro ---------- */
  if (!reduced) {
    var intro = document.createElement("div");
    intro.className = "cf-intro";
    intro.setAttribute("aria-hidden", "true");
    intro.innerHTML =
      '<div class="cf-intro-inner">' +
      '<svg viewBox="0 0 40 40">' +
      '<line x1="9" y1="9" x2="20" y2="20"/><line x1="31" y1="9" x2="20" y2="20"/>' +
      '<line x1="20" y1="20" x2="9" y2="31"/><line x1="20" y1="20" x2="31" y2="31"/>' +
      '<circle cx="9" cy="9" r="4" fill="#4cc38a"/><circle cx="31" cy="9" r="4" fill="#d9a441"/>' +
      '<circle cx="20" cy="20" r="4.5" fill="#e9f1ec"/>' +
      '<circle cx="9" cy="31" r="4" fill="#e0785f"/><circle cx="31" cy="31" r="4" fill="#4cc38a"/>' +
      "</svg>" +
      '<p class="cf-intro-word">ConceptForge</p></div>';
    document.body.appendChild(intro);
    setTimeout(function () { intro.remove(); }, 1750);
  }

  /* ---------- State ---------- */
  var pointer = { x: innerWidth / 2, y: innerHeight / 2, nx: 0, ny: 0, seen: false, down: false };
  var scrollY = window.scrollY || 0;
  var scrollVel = 0, lastScrollY = scrollY;
  var sceneIndex = 0;               /* 0 overview .. 4 trust */
  var sceneBlend = new Spring(0, 26, 9);
  var rotY = new Spring(0, 30, 10); /* graph yaw from cursor */
  var rotX = new Spring(0, 30, 10); /* graph pitch from cursor */
  var spin = 0, spinVel = 0;        /* scroll throws the graph */
  var cursor = { x: new Spring(pointer.x, 320, 30), y: new Spring(pointer.y, 320, 30),
                 s: new Spring(1, 240, 20) };
  var pulses = [], sparks = [], dust = [];
  var W = 0, H = 0;

  /* Scene palettes: status-colour mix per section. [secure, shaky, gap] weights */
  var SCENES = [
    { word: "DIAGNOSE", mix: [0.62, 0.22, 0.16], zoom: 1.0 },
    { word: "LOCATE",   mix: [0.5, 0.3, 0.2],    zoom: 1.12 },
    { word: "REPAIR",   mix: [0.45, 0.25, 0.3],   zoom: 1.22 },
    { word: "MANIPULATE", mix: [0.55, 0.32, 0.13], zoom: 1.08 },
    { word: "TRUST",    mix: [0.78, 0.14, 0.08],  zoom: 0.94 }
  ];
  var STATUS_RGB = [[76, 195, 138], [217, 164, 65], [224, 120, 95]];

  /* ---------- 3D knowledge graph ---------- */
  var nodes = [], edges = [];
  var nodeBudget = reduced ? 46 : smallScreen ? 56 : 118;

  function buildGraph() {
    nodes = []; edges = [];
    /* Layered prerequisite graph: layers left-to-right in depth,
       jittered sphere so rotation reads as real 3D. */
    var layers = 6;
    for (var i = 0; i < nodeBudget; i++) {
      var layer = i % layers;
      var theta = Math.random() * Math.PI * 2;
      var phi = Math.acos(2 * Math.random() - 1);
      var radius = 0.55 + Math.random() * 0.45;
      nodes.push({
        x: Math.sin(phi) * Math.cos(theta) * radius,
        y: Math.cos(phi) * radius * 0.72,
        z: Math.sin(phi) * Math.sin(theta) * radius,
        layer: layer,
        r: 1.3 + Math.random() * 2.6,
        phase: Math.random() * Math.PI * 2,
        ox: 0, oy: 0, ovx: 0, ovy: 0, /* cursor displacement spring */
        sx: 0, sy: 0, scale: 1, depth: 0
      });
    }
    /* Edges: each node links to its nearest neighbours in the next layer. */
    for (var a = 0; a < nodes.length; a++) {
      var best = [];
      for (var b = 0; b < nodes.length; b++) {
        if (a === b || nodes[b].layer !== (nodes[a].layer + 1) % layers) continue;
        var dx = nodes[a].x - nodes[b].x, dy = nodes[a].y - nodes[b].y, dz = nodes[a].z - nodes[b].z;
        best.push([dx * dx + dy * dy + dz * dz, b]);
      }
      best.sort(function (p, q) { return p[0] - q[0]; });
      for (var k = 0; k < Math.min(2, best.length); k++) edges.push([a, best[k][1]]);
    }
    dust = [];
    var dustCount = reduced ? 0 : smallScreen ? 26 : 64;
    for (var d = 0; d < dustCount; d++) {
      dust.push({ x: Math.random(), y: Math.random(), s: 0.4 + Math.random() * 1.3,
                  v: 0.004 + Math.random() * 0.014, ph: Math.random() * Math.PI * 2 });
    }
  }

  function sizeScene() {
    W = innerWidth; H = innerHeight;
    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  }

  function sceneMix() {
    var t = clamp(sceneBlend.x, 0, SCENES.length - 1);
    var i = Math.floor(t), f = t - i;
    var A = SCENES[i], B = SCENES[Math.min(i + 1, SCENES.length - 1)];
    return {
      mix: [lerp(A.mix[0], B.mix[0], f), lerp(A.mix[1], B.mix[1], f), lerp(A.mix[2], B.mix[2], f)],
      zoom: lerp(A.zoom, B.zoom, f)
    };
  }
  function statusFor(node, mix) {
    var h = ((node.layer * 37 + Math.floor(node.phase * 10)) % 100) / 100;
    if (h < mix[0]) return 0;
    if (h < mix[0] + mix[1]) return 1;
    return 2;
  }

  function drawScene(now, dt) {
    ctx.clearRect(0, 0, W, H);
    var sm = sceneMix();
    var cx = W * (smallScreen ? 0.5 : 0.66);
    var cy = H * 0.46;
    var R = Math.min(W, H) * 0.52 * sm.zoom;
    var yaw = spin + rotY.x + sceneBlend.x * 0.85;
    var pitch = rotX.x + Math.sin(now / 9000) * 0.08;
    var cosY = Math.cos(yaw), sinY = Math.sin(yaw);
    var cosX = Math.cos(pitch), sinX = Math.sin(pitch);
    var i, n;

    /* Ambient dust drifting up through the scene. */
    if (!reduced) {
      ctx.fillStyle = "rgba(143,227,189,0.5)";
      for (i = 0; i < dust.length; i++) {
        var p = dust[i];
        p.y -= p.v * dt * 0.14;
        if (p.y < -0.02) { p.y = 1.02; p.x = Math.random(); }
        var dxp = p.x * W + Math.sin(now / 1600 + p.ph) * 14 + pointer.nx * -18 * p.s;
        ctx.globalAlpha = 0.1 + p.s * 0.13;
        ctx.beginPath(); ctx.arc(dxp, p.y * H, p.s, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    /* Project nodes. */
    for (i = 0; i < nodes.length; i++) {
      n = nodes[i];
      var breathe = reduced ? 1 : 1 + Math.sin(now / 1400 + n.phase) * 0.035;
      var x = n.x * breathe, y = n.y * breathe, z = n.z * breathe;
      var x1 = x * cosY + z * sinY;
      var z1 = -x * sinY + z * cosY;
      var y1 = y * cosX - z1 * sinX;
      var z2 = y * sinX + z1 * cosX;
      var persp = 2.6 / (2.6 + z2);
      n.sx = cx + x1 * R * persp + n.ox;
      n.sy = cy + y1 * R * persp + n.oy;
      n.scale = persp;
      n.depth = clamp((1.1 - z2) / 2.2, 0.12, 1);

      /* Cursor physics: nodes lean in, then spring home with overshoot. */
      if (!reduced && pointer.seen && finePointer) {
        var ddx = pointer.x - n.sx, ddy = pointer.y - n.sy;
        var dist = Math.hypot(ddx, ddy);
        if (dist < 230 && dist > 26) {
          var pull = (1 - dist / 230) * 260 * n.depth;
          n.ovx += (ddx / dist) * pull * dt;
          n.ovy += (ddy / dist) * pull * dt;
        } else if (dist <= 26 && dist > 0.1) {
          n.ovx -= (ddx / dist) * 320 * dt;
          n.ovy -= (ddy / dist) * 320 * dt;
        }
      }
      n.ovx += (-n.ox * 42 - n.ovx * 7.5) * dt;
      n.ovy += (-n.oy * 42 - n.ovy * 7.5) * dt;
      n.ox += n.ovx * dt;
      n.oy += n.ovy * dt;
    }

    /* Edges, depth-faded; energy packets travel a few of them. */
    ctx.lineWidth = 1;
    for (i = 0; i < edges.length; i++) {
      var a = nodes[edges[i][0]], b = nodes[edges[i][1]];
      var alpha = 0.2 * Math.min(a.depth, b.depth);
      if (alpha < 0.015) continue;
      ctx.strokeStyle = "rgba(76,195,138," + alpha.toFixed(3) + ")";
      ctx.beginPath(); ctx.moveTo(a.sx, a.sy); ctx.lineTo(b.sx, b.sy); ctx.stroke();
      if (!reduced && i % 9 === 0) {
        var t = ((now / 2600) + i * 0.137) % 1;
        ctx.fillStyle = "rgba(185,240,212," + (0.75 * Math.min(a.depth, b.depth)).toFixed(3) + ")";
        ctx.beginPath();
        ctx.arc(lerp(a.sx, b.sx, t), lerp(a.sy, b.sy, t), 1.7, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    /* Cursor filaments to nearby concepts. */
    if (!reduced && pointer.seen && finePointer) {
      for (i = 0; i < nodes.length; i++) {
        n = nodes[i];
        var fd = Math.hypot(pointer.x - n.sx, pointer.y - n.sy);
        if (fd < 200) {
          ctx.strokeStyle = "rgba(143,227,189," + (0.34 * (1 - fd / 200) * n.depth).toFixed(3) + ")";
          ctx.beginPath(); ctx.moveTo(pointer.x, pointer.y); ctx.lineTo(n.sx, n.sy); ctx.stroke();
        }
      }
      var glow = ctx.createRadialGradient(pointer.x, pointer.y, 0, pointer.x, pointer.y, 130);
      glow.addColorStop(0, "rgba(55,201,140,0.13)");
      glow.addColorStop(1, "rgba(55,201,140,0)");
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(pointer.x, pointer.y, 130, 0, Math.PI * 2); ctx.fill();
    }

    /* Nodes with halo on the front layer. */
    for (i = 0; i < nodes.length; i++) {
      n = nodes[i];
      var rgb = STATUS_RGB[statusFor(n, sm.mix)];
      var rr = n.r * n.scale * (0.75 + n.depth * 0.55);
      if (n.depth > 0.72) {
        ctx.fillStyle = "rgba(" + rgb[0] + "," + rgb[1] + "," + rgb[2] + ",0.16)";
        ctx.beginPath(); ctx.arc(n.sx, n.sy, rr * 3.1, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = "rgba(" + rgb[0] + "," + rgb[1] + "," + rgb[2] + "," +
        (0.35 + n.depth * 0.65).toFixed(3) + ")";
      ctx.beginPath(); ctx.arc(n.sx, n.sy, rr, 0, Math.PI * 2); ctx.fill();
    }

    /* Click repair waves + cursor sparks. */
    pulses = pulses.filter(function (p) { return now - p.t < 1100; });
    pulses.forEach(function (p) {
      var age = (now - p.t) / 1100;
      var eased = 1 - Math.pow(1 - age, 3);
      [0, 0.16, 0.32].forEach(function (lag) {
        var a2 = clamp(age - lag, 0, 1);
        if (a2 <= 0) return;
        ctx.strokeStyle = "rgba(143,227,189," + (0.5 * (1 - a2)).toFixed(3) + ")";
        ctx.lineWidth = 2 - lag * 3;
        ctx.beginPath(); ctx.arc(p.x, p.y, 14 + eased * 300 * (1 - lag), 0, Math.PI * 2); ctx.stroke();
      });
    });
    sparks = sparks.filter(function (s) { return now - s.t < 750; });
    sparks.forEach(function (s) {
      var age = (now - s.t) / 750;
      s.x += s.vx * dt; s.y += s.vy * dt;
      s.vy -= 26 * dt; s.vx *= 0.985; s.vy *= 0.985;
      ctx.fillStyle = "rgba(185,240,212," + (0.85 * (1 - age)).toFixed(3) + ")";
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r * (1 - age * 0.6), 0, Math.PI * 2); ctx.fill();
    });
  }

  /* ---------- Headline letters ---------- */
  var heroCopy = document.querySelector(".hero-copy");
  var snapshot = document.querySelector(".snapshot");
  var chars = [];
  var h1 = document.querySelector(".hero h1");
  if (h1 && !reduced) {
    var label = h1.textContent.replace(/\s+/g, " ").trim();
    h1.setAttribute("aria-label", label);
    var lines = h1.innerHTML.split(/<br\s*\/?>/i);
    h1.innerHTML = lines.map(function (line) {
      return line.trim().split(/\s+/).map(function (word) {
        return '<span class="cf-word" aria-hidden="true">' +
          word.split("").map(function (ch) {
            return '<span class="cf-char">' + ch + "</span>";
          }).join("") + "</span>";
      }).join(" ");
    }).join("<br>");
    chars = Array.prototype.slice.call(h1.querySelectorAll(".cf-char"));
    chars.forEach(function (el, i) {
      el._spring = new Spring(0, 90, 11);
      el._delay = 620 + i * 26;
      el._born = performance.now();
      el.style.opacity = "0";
    });
  }

  /* Floating depth labels orbiting the snapshot. */
  var chips = [];
  if (snapshot && !smallScreen && !reduced) {
    [["prerequisite", "", "-16px", "auto", "-20px", "auto", 30],
     ["misconception tag", "cf-chip-gap", "auto", "-20px", "36%", "auto", -40],
     ["measured retest", "cf-chip-shaky", "auto", "26px", "auto", "-18px", 24],
     ["dependency order", "", "-22px", "auto", "auto", "14%", -26]
    ].forEach(function (spec, i) {
      var chip = document.createElement("span");
      chip.className = "cf-chip " + spec[1];
      chip.textContent = spec[0];
      chip.setAttribute("aria-hidden", "true");
      chip.style.left = spec[2]; chip.style.right = spec[3];
      chip.style.top = spec[4]; chip.style.bottom = spec[5];
      chip._depth = spec[6]; chip._i = i;
      snapshot.appendChild(chip);
      chips.push(chip);
    });
  }

  /* ---------- Spring tilt + magnetism (delegation: dynamic cards too) ---------- */
  var TILT_SELECTOR = ".snapshot, .monitor-card, .pipeline li, .trust-card, .panel, .kpi";
  var tiltState = new WeakMap();
  var activeTilts = new Set();
  var magnets = new Set();

  function stateFor(el) {
    var s = tiltState.get(el);
    if (!s) {
      s = { rx: new Spring(0, 120, 13), ry: new Spring(0, 120, 13),
            lift: new Spring(0, 120, 14), mx: new Spring(0, 160, 15),
            my: new Spring(0, 160, 15), max: el.classList.contains("snapshot") ? 7 : 5 };
      tiltState.set(el, s);
    }
    return s;
  }
  var MAGNET_SELECTOR = "#start-btn, #sample-btn, .btn-primary";
  if (finePointer && !reduced) {
    document.addEventListener("pointermove", function (e) {
      var tiltEl = e.target.closest ? e.target.closest(TILT_SELECTOR) : null;
      if (tiltEl) {
        var rect = tiltEl.getBoundingClientRect();
        var s = stateFor(tiltEl);
        s.ry.target = ((e.clientX - rect.left) / rect.width - 0.5) * 2 * s.max;
        s.rx.target = ((e.clientY - rect.top) / rect.height - 0.5) * -2 * s.max;
        s.lift.target = -4;
        tiltEl.style.setProperty("--mx", (e.clientX - rect.left) + "px");
        tiltEl.style.setProperty("--my", (e.clientY - rect.top) + "px");
        activeTilts.add(tiltEl);
      }
      var magEl = e.target.closest ? e.target.closest(MAGNET_SELECTOR) : null;
      if (magEl) {
        var mr = magEl.getBoundingClientRect();
        var ms = stateFor(magEl);
        ms.mx.target = (e.clientX - (mr.left + mr.width / 2)) * 0.24;
        ms.my.target = (e.clientY - (mr.top + mr.height / 2)) * 0.24;
        magnets.add(magEl);
      }
    }, { passive: true });
    document.addEventListener("pointerout", function (e) {
      var tiltEl = e.target.closest ? e.target.closest(TILT_SELECTOR) : null;
      if (tiltEl && !(e.relatedTarget && tiltEl.contains(e.relatedTarget))) {
        var s = stateFor(tiltEl);
        s.rx.target = 0; s.ry.target = 0; s.lift.target = 0;
        activeTilts.add(tiltEl);
      }
      var magEl = e.target.closest ? e.target.closest(MAGNET_SELECTOR) : null;
      if (magEl && !(e.relatedTarget && magEl.contains(e.relatedTarget))) {
        var ms = stateFor(magEl);
        ms.mx.target = 0; ms.my.target = 0;
        magnets.add(magEl);
      }
    }, { passive: true });
  }
  function stepTilts(dt) {
    activeTilts.forEach(function (el) {
      var s = stateFor(el);
      s.rx.step(dt); s.ry.step(dt); s.lift.step(dt);
      if (s.rx.settled() && s.ry.settled() && s.lift.settled() &&
          s.rx.target === 0 && s.ry.target === 0) {
        el.style.transform = "";
        activeTilts.delete(el);
      } else {
        el.style.transform = "perspective(1050px) rotateX(" + s.rx.x.toFixed(3) +
          "deg) rotateY(" + s.ry.x.toFixed(3) + "deg) translateY(" + s.lift.x.toFixed(2) + "px)";
      }
    });
    magnets.forEach(function (el) {
      var s = stateFor(el);
      s.mx.step(dt); s.my.step(dt);
      if (s.mx.settled() && s.my.settled() && s.mx.target === 0 && s.my.target === 0) {
        if (!activeTilts.has(el)) el.style.transform = "";
        magnets.delete(el);
      } else if (!activeTilts.has(el)) {
        el.style.transform = "translate(" + s.mx.x.toFixed(2) + "px," + s.my.x.toFixed(2) + "px)";
      }
    });
  }

  /* ---------- Pointer ---------- */
  var lastSpark = 0;
  if (!reduced) {
    document.addEventListener("pointermove", function (e) {
      pointer.x = e.clientX; pointer.y = e.clientY; pointer.seen = true;
      pointer.nx = (e.clientX / innerWidth - 0.5) * 2;
      pointer.ny = (e.clientY / innerHeight - 0.5) * 2;
      rotY.target = pointer.nx * 0.42;
      rotX.target = pointer.ny * -0.3;
      document.documentElement.style.setProperty("--mx", e.clientX + "px");
      document.documentElement.style.setProperty("--my", e.clientY + "px");
      if (finePointer) {
        document.body.classList.add("cf-pointer");
        var now = performance.now();
        if (now - lastSpark > 42 && sparks.length < 90) {
          lastSpark = now;
          sparks.push({ x: e.clientX, y: e.clientY,
            vx: (Math.random() - 0.5) * 46, vy: -14 - Math.random() * 34,
            r: 1 + Math.random() * 1.8, t: now });
        }
        var hot = e.target.closest &&
          e.target.closest("a, button, .option, input, .monitor-card, .pipeline li, .trust-card");
        cursor.s.target = hot ? 1.42 : 1;
      }
      wake();
    }, { passive: true });
    document.addEventListener("pointerleave", function () {
      pointer.seen = false;
      document.body.classList.remove("cf-pointer");
    });
    document.addEventListener("pointerdown", function (e) {
      pointer.down = true;
      cursor.s.target = 0.72;
      pulses.push({ x: e.clientX, y: e.clientY, t: performance.now() });
      /* Shockwave throws nearby nodes outward; springs bring them home. */
      for (var i = 0; i < nodes.length; i++) {
        var n = nodes[i];
        var dx = n.sx - e.clientX, dy = n.sy - e.clientY;
        var d = Math.hypot(dx, dy);
        if (d < 340 && d > 1) {
          var force = (1 - d / 340) * 340 * n.depth;
          n.ovx += (dx / d) * force;
          n.ovy += (dy / d) * force;
        }
      }
      for (var k = 0; k < 14; k++) {
        var ang = (k / 14) * Math.PI * 2 + Math.random() * 0.4;
        sparks.push({ x: e.clientX, y: e.clientY,
          vx: Math.cos(ang) * (60 + Math.random() * 120),
          vy: Math.sin(ang) * (60 + Math.random() * 120),
          r: 1.2 + Math.random() * 1.8, t: performance.now() });
      }
      wake();
    }, { passive: true });
    /* Dragging throws the graph: horizontal drag feeds spin inertia. */
    var dragLastX = null;
    document.addEventListener("pointermove", function (e) {
      if (!pointer.down) { dragLastX = null; return; }
      if (dragLastX !== null) spinVel += (e.clientX - dragLastX) * 0.00045;
      dragLastX = e.clientX;
    }, { passive: true });
    document.addEventListener("pointerup", function () {
      pointer.down = false;
      cursor.s.target = 1;
    }, { passive: true });
  }

  /* Button ripples (visual only, never blocks the click). */
  if (!reduced) {
    document.addEventListener("click", function (e) {
      var btn = e.target.closest ? e.target.closest(".btn, .option, .seg-btn") : null;
      if (!btn) return;
      var rect = btn.getBoundingClientRect();
      var ripple = document.createElement("span");
      ripple.className = "cf-ripple";
      var size = Math.max(rect.width, rect.height) * 2.1;
      ripple.style.width = ripple.style.height = size + "px";
      ripple.style.left = (e.clientX - rect.left) + "px";
      ripple.style.top = (e.clientY - rect.top) + "px";
      btn.appendChild(ripple);
      setTimeout(function () { ripple.remove(); }, 700);
    }, { passive: true });
  }

  /* ---------- Scroll: scenes, velocity energy, parallax ---------- */
  var sectionIds = ["overview", "workflow", "app", "lab", "trust"];
  var navLinks = {};
  document.querySelectorAll(".rail-nav a").forEach(function (a) {
    navLinks[a.getAttribute("href").slice(1)] = a;
  });
  function updateScene() {
    var mid = scrollY + innerHeight * 0.42;
    var idx = 0;
    sectionIds.forEach(function (id, i) {
      var el = document.getElementById(id);
      if (el && el.offsetTop <= mid) idx = i;
    });
    if (idx !== sceneIndex) {
      sceneIndex = idx;
      sceneBlend.target = idx;
      ghost.style.opacity = "0";
      setTimeout(function () {
        ghost.textContent = SCENES[idx].word;
        ghost.style.opacity = "1";
      }, reduced ? 0 : 240);
      Object.keys(navLinks).forEach(function (k) { navLinks[k].classList.remove("cf-active"); });
      if (navLinks[sectionIds[idx]]) navLinks[sectionIds[idx]].classList.add("cf-active");
    }
    var max = document.documentElement.scrollHeight - innerHeight;
    progress.style.transform = "scaleX(" + (max > 0 ? clamp(scrollY / max, 0, 1) : 0) + ")";
  }
  window.addEventListener("scroll", function () {
    scrollY = window.scrollY || 0;
    updateScene();
    wake();
  }, { passive: true });

  /* ---------- Reveal choreography + scramble + counters ---------- */
  var GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#<>/_";
  function scramble(el) {
    if (reduced || el._scrambled) return;
    el._scrambled = true;
    var original = el.textContent;
    var start = performance.now(), duration = 620;
    (function frame(now) {
      var t = clamp((now - start) / duration, 0, 1);
      var keep = Math.floor(original.length * t);
      var out = original.slice(0, keep);
      for (var i = keep; i < original.length; i++) {
        out += original[i] === " " ? " " : GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
      }
      el.textContent = out;
      if (t < 1) requestAnimationFrame(frame);
      else el.textContent = original;
    })(start);
  }
  function countUp(el) {
    var target = parseInt(el.textContent, 10);
    if (isNaN(target) || target === 0 || reduced) return;
    var start = null, duration = 1250;
    function step(now) {
      if (!start) start = now;
      var t = Math.min(1, (now - start) / duration);
      var eased = 1 - Math.pow(1 - t, 4);
      el.textContent = String(Math.round(target * eased));
      if (t < 1) requestAnimationFrame(step);
      else {
        el.textContent = String(target);
        el.animate([{ transform: "scale(1.24)" }, { transform: "scale(1)" }],
          { duration: 480, easing: "cubic-bezier(0.34,1.8,0.64,1)" });
      }
    }
    requestAnimationFrame(step);
  }

  if (!reduced && "IntersectionObserver" in window) {
    var revealTargets = [];
    document.querySelectorAll(
      ".kpi-strip .kpi, .monitor-head, .monitor-card, .section-head, " +
      ".pipeline li, #app, #lab-root, .trust-card"
    ).forEach(function (el) { revealTargets.push(el); });
    revealTargets.forEach(function (el) {
      el.classList.add("cf-reveal");
      var siblings = el.parentElement ? Array.prototype.slice.call(el.parentElement.children) : [el];
      el.style.setProperty("--i", String(Math.min(siblings.indexOf(el), 5)));
      if (el.classList.contains("monitor-card") && siblings.indexOf(el) === 0) el.classList.add("cf-reveal-l");
      if (el.classList.contains("monitor-card") && siblings.indexOf(el) === 2) el.classList.add("cf-reveal-r");
    });
    var revealIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("cf-in");
        revealIO.unobserve(entry.target);
        entry.target.querySelectorAll(".eyebrow").forEach(scramble);
        if (entry.target.classList.contains("kpi")) {
          var v = entry.target.querySelector(".kpi-value");
          if (v) countUp(v);
        }
      });
    }, { threshold: 0.18, rootMargin: "0px 0px -6% 0px" });
    revealTargets.forEach(function (el) { revealIO.observe(el); });
  } else {
    document.querySelectorAll(".kpi-value").forEach(function (el) { el.textContent = el.textContent; });
  }

  /* ---------- Live instruments react to real value changes ---------- */
  if (!reduced && "MutationObserver" in window) {
    ["monitor-pct", "count-secure", "count-shaky", "count-gap", "monitor-answered"].forEach(function (id) {
      var el = document.getElementById(id);
      if (!el) return;
      var last = el.textContent;
      new MutationObserver(function () {
        if (el.textContent === last) return;
        last = el.textContent;
        el.animate(
          [{ transform: "scale(1.26)", color: "#8fe3bd" }, { transform: "scale(1)" }],
          { duration: 580, easing: "cubic-bezier(0.34,1.8,0.64,1)" }
        );
        var card = el.closest(".monitor-card");
        if (card) card.animate(
          [{ boxShadow: "0 0 0 2px rgba(55,201,140,0.7), 0 28px 56px rgba(0,0,0,0.48)" },
           { boxShadow: "0 18px 44px rgba(0,0,0,0.34)" }],
          { duration: 950, easing: "ease-out" }
        );
        pulses.push({ x: innerWidth * 0.66, y: innerHeight * 0.4, t: performance.now() });
        wake();
      }).observe(el, { childList: true, characterData: true, subtree: true });
    });
    /* Lab readouts pop as the model responds. */
    var labRoot = document.getElementById("lab-root");
    if (labRoot) {
      var labLast = {};
      new MutationObserver(function () {
        labRoot.querySelectorAll(".lab-val").forEach(function (el, i) {
          if (labLast[i] === el.textContent) return;
          labLast[i] = el.textContent;
          el.animate([{ transform: "scale(1.3)", color: "#8fe3bd" }, { transform: "scale(1)" }],
            { duration: 420, easing: "cubic-bezier(0.34,1.8,0.64,1)" });
        });
      }).observe(labRoot, { childList: true, characterData: true, subtree: true });
    }
  }

  /* ---------- Master loop with frame-rate guard ---------- */
  var rafId = null, lastNow = 0, frameEMA = 16, guardLevel = 0, guardCooldown = 0;
  var heroVisible = true;
  if ("IntersectionObserver" in window) {
    var hero = document.querySelector(".hero");
    if (hero) new IntersectionObserver(function (entries) {
      heroVisible = entries[0].isIntersecting;
    }, { threshold: 0.02 }).observe(hero);
  }

  function frame(now) {
    rafId = null;
    if (document.hidden) return;
    var dtMs = lastNow ? now - lastNow : 16.7;
    lastNow = now;
    var dt = clamp(dtMs / 1000, 0.001, 0.05);

    /* Frame-rate guard: shed particles, then resolution, never jank. */
    frameEMA = frameEMA * 0.95 + dtMs * 0.05;
    if (!reduced && now > guardCooldown && frameEMA > 27 && guardLevel < 2) {
      guardLevel++;
      guardCooldown = now + 4000;
      if (guardLevel === 1) { nodeBudget = Math.round(nodeBudget * 0.62); buildGraph(); }
      if (guardLevel === 2) { DPR = 1; sizeScene(); }
    }

    /* Scroll velocity throws energy into the graph. */
    var instVel = (scrollY - lastScrollY) / Math.max(dt, 0.008);
    lastScrollY = scrollY;
    scrollVel = lerp(scrollVel, instVel, 0.18);
    spinVel += clamp(scrollVel, -2600, 2600) * 0.0000016;
    spinVel *= Math.pow(0.12, dt); /* strong friction, long glide */
    spin += spinVel * dt * 60 + (reduced ? 0 : dt * 0.045);

    sceneBlend.step(dt);
    rotY.step(dt); rotX.step(dt);
    drawScene(now, dt);
    stepTilts(dt);

    /* Cursor springs: dot tight, ring lagging and stretching. */
    if (finePointer && !reduced) {
      cursor.x.target = pointer.x; cursor.y.target = pointer.y;
      cursor.x.step(dt); cursor.y.step(dt); cursor.s.step(dt);
      var stretch = clamp(Math.hypot(cursor.x.v, cursor.y.v) / 4200, 0, 0.22);
      var ang = Math.atan2(cursor.y.v, cursor.x.v);
      cursorDot.style.transform = "translate(" + pointer.x + "px," + pointer.y + "px)";
      cursorRing.style.transform = "translate(" + cursor.x.x + "px," + cursor.y.x +
        "px) rotate(" + ang + "rad) scale(" + (cursor.s.x * (1 + stretch)).toFixed(3) +
        "," + (cursor.s.x * (1 - stretch * 0.55)).toFixed(3) + ")";
    }

    /* Hero depth: copy and snapshot counter-move; letters lean from cursor. */
    if (!reduced && heroVisible) {
      var heroShift = clamp(scrollY, 0, innerHeight);
      if (heroCopy) {
        heroCopy.style.transform = "translate3d(" + (rotY.x * -16) + "px," +
          (rotX.x * 12 - heroShift * 0.16) + "px,0)";
        heroCopy.style.opacity = String(clamp(1 - heroShift / (innerHeight * 0.85), 0, 1));
      }
      chips.forEach(function (chip) {
        var bob = Math.sin(now / 1300 + chip._i * 2.1) * 5;
        var orbit = Math.cos(now / 2100 + chip._i * 1.7) * 6;
        chip.style.transform = "translate3d(" + (rotY.x * chip._depth + orbit) + "px," +
          (rotX.x * chip._depth * -0.7 + bob) + "px,46px) rotate(" +
          (Math.sin(now / 1700 + chip._i) * 2.4) + "deg)";
      });
      chars.forEach(function (el) {
        var age = now - el._born - el._delay;
        var intro = clamp(age / 620, 0, 1);
        var eased = 1 - Math.pow(1 - intro, 4);
        var lean = 0;
        if (pointer.seen && finePointer && intro >= 1) {
          var rect = el.getBoundingClientRect();
          var d = Math.hypot(pointer.x - (rect.left + rect.width / 2),
                             pointer.y - (rect.top + rect.height / 2));
          lean = clamp(1 - d / 190, 0, 1);
        }
        el._spring.target = lean;
        el._spring.step(dt);
        var s = el._spring.x;
        el.style.opacity = String(eased);
        el.style.transform = "translateY(" + ((1 - eased) * 44 - s * 13).toFixed(2) +
          "px) rotate(" + ((1 - eased) * 9 + s * -7).toFixed(2) + "deg) scale(" +
          (0.72 + eased * 0.28 + s * 0.16).toFixed(3) + ")";
      });
    }

    /* Ghost word drifts against scroll with velocity skew. */
    if (!reduced) {
      var skew = clamp(scrollVel / 320, -7, 7);
      ghost.style.transform = "translateY(calc(-50% + " +
        (-(scrollY % 900) * 0.12).toFixed(1) + "px)) skewY(" + skew.toFixed(2) + "deg)";
    }

    if (!reduced) rafId = requestAnimationFrame(frame);
  }
  function wake() {
    if (!rafId && !document.hidden) {
      lastNow = 0;
      rafId = requestAnimationFrame(frame);
    }
  }

  sizeScene();
  buildGraph();
  updateScene();
  if (reduced) {
    drawScene(performance.now(), 0.016);
  } else {
    wake();
    document.addEventListener("visibilitychange", function () { if (!document.hidden) wake(); });
    var resizeTimer = null;
    window.addEventListener("resize", function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () { sizeScene(); wake(); }, 160);
    });
  }

  /* Deterministic render hook for offline 120fps capture: the capture
     harness freezes rAF/performance.now and steps this clock frame by
     frame, so every captured frame is a genuinely rendered frame. */
  window.__CF_MOTION__ = { wake: wake, version: 2 };
})();

/* v3 reel-100: forge embers with cursor wind, cursor ribbon trail,
   velocity marquee, click forge-burst, heading clip reveals. */
(function () {
  "use strict";
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var fine = window.matchMedia("(pointer: fine)").matches;
  var small = window.matchMedia("(max-width: 760px)").matches;
  var DPR = Math.min(window.devicePixelRatio || 1, 1.5);
  function layer(cls) { var c = document.createElement("canvas"); c.className = cls; c.setAttribute("aria-hidden", "true"); document.body.appendChild(c); return c; }
  var emberC = layer("cf-embers"), ribbonC = layer("cf-ribbon");
  var ex = emberC.getContext("2d"), rx = ribbonC.getContext("2d");
  var W, H, pointer = { x: -999, y: -999, vx: 0 }, trail = [], embers = [];
  function size() { W = innerWidth; H = innerHeight; [emberC, ribbonC].forEach(function (c) { c.width = W * DPR; c.height = H * DPR; c.getContext("2d").setTransform(DPR, 0, 0, DPR, 0, 0); }); }
  size(); addEventListener("resize", size);
  var N = small ? 36 : 90;
  for (var i = 0; i < N; i++) embers.push({ x: Math.random(), y: Math.random(), s: .8 + Math.random() * 2.4, v: .012 + Math.random() * .035, ph: Math.random() * 6.28, hue: Math.random() });
  addEventListener("pointermove", function (e) {
    pointer.vx = e.clientX - pointer.x; pointer.x = e.clientX; pointer.y = e.clientY;
    if (fine) { trail.push({ x: e.clientX, y: e.clientY, t: performance.now() }); if (trail.length > 42) trail.shift(); }
  }, { passive: true });
  addEventListener("pointerdown", function (e) {
    var b = document.createElement("span"); b.className = "cf-burst";
    b.style.left = e.clientX + "px"; b.style.top = e.clientY + "px";
    document.body.appendChild(b); setTimeout(function () { b.remove(); }, 850);
    for (var k = 0; k < 22; k++) embers.push({ x: e.clientX / W, y: e.clientY / H, s: 1 + Math.random() * 2.6, v: .05 + Math.random() * .09, ph: Math.random() * 6.28, hue: Math.random(), burst: 1 });
  }, { passive: true });
  /* Velocity marquee after KPI strip */
  var kpi = document.querySelector(".kpi-strip"), track = null, mx = 0, mdir = 1, lastY = scrollY;
  if (kpi) {
    var m = document.createElement("div"); m.className = "cf-marquee"; m.setAttribute("aria-hidden", "true");
    var words = "DIAGNOSE <b>◆</b> LOCATE THE CAUSE <b>◆</b> REPAIR IN ORDER <b>◆</b> RETEST AND MEASURE <b>◆</b> ";
    m.innerHTML = '<div class="cf-marquee-track"><span>' + words.repeat(3) + '</span><span>' + words.repeat(3) + "</span></div>";
    kpi.after(m); track = m.firstChild;
  }
  addEventListener("scroll", function () { var d = scrollY - lastY; lastY = scrollY; if (Math.abs(d) > 2) mdir = d > 0 ? 1 : -1; mx -= d * 1.6; }, { passive: true });
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("cf-in"); io.unobserve(e.target); } }); }, { threshold: .3 });
    document.querySelectorAll(".section-head").forEach(function (el) { io.observe(el); });
  }
  var last = performance.now();
  (function frame(now) {
    requestAnimationFrame(frame);
    if (document.hidden) { last = now; return; }
    var dt = Math.min((now - last) / 1000, .05); last = now;
    ex.clearRect(0, 0, W, H);
    embers = embers.filter(function (p) { return p.y > -0.03; });
    while (embers.length < N) embers.push({ x: Math.random(), y: 1.02, s: .8 + Math.random() * 2.4, v: .012 + Math.random() * .035, ph: Math.random() * 6.28, hue: Math.random() });
    embers.forEach(function (p) {
      p.y -= p.v * dt * (p.burst ? 2.4 : 1);
      var wind = Math.max(-1, Math.min(1, (pointer.x / W - p.x))) * .006 + pointer.vx * .000004;
      p.x += (Math.sin(now / 900 + p.ph) * .0006 + wind) * (p.burst ? 3 : 1);
      var tw = .35 + .65 * Math.abs(Math.sin(now / 420 + p.ph));
      ex.fillStyle = p.hue > .82 ? "rgba(217,164,65," + (.55 * tw) + ")" : "rgba(143,227,189," + (.5 * tw) + ")";
      ex.beginPath(); ex.arc(p.x * W, p.y * H, p.s * tw, 0, 6.283); ex.fill();
    });
    pointer.vx *= .9;
    rx.clearRect(0, 0, W, H);
    trail = trail.filter(function (p) { return now - p.t < 380; });
    if (trail.length > 1) {
      for (var j = 1; j < trail.length; j++) {
        var a = j / trail.length;
        rx.strokeStyle = "rgba(55,201,140," + (a * .5) + ")";
        rx.lineWidth = a * 3.2; rx.lineCap = "round";
        rx.beginPath(); rx.moveTo(trail[j - 1].x, trail[j - 1].y); rx.lineTo(trail[j].x, trail[j].y); rx.stroke();
      }
    }
    if (track) {
      mx -= mdir * dt * 62;
      var half = track.scrollWidth / 2;
      if (half > 0) { while (mx <= -half) mx += half; while (mx > 0) mx -= half; }
      track.style.transform = "translateX(" + mx.toFixed(1) + "px) skewX(" + (mdir * -2) + "deg)";
    }
  })(last);
  if (window.__CF_MOTION__) window.__CF_MOTION__.version = 3;
})();

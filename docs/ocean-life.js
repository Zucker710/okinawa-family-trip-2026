/* Ambient particle ocean: subtle motion shared by every journal page. */
(() => {
  "use strict";

  const canvas = document.getElementById("ocean-atmosphere");
  if (!canvas) return;

  const ctx = canvas.getContext("2d", { alpha: true });
  if (!ctx) return;

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const smallScreen = () => window.innerWidth < 760;
  const state = {
    width: 0, height: 0, dpr: 1, frame: 0, last: 0, time: 0,
    scroll: 0, scrollTarget: 0, scrollVelocity: 0, lastScroll: 0,
    pointer: { x: -1000, y: -1000, active: false },
    ripples: [], bubbles: [], foam: [], waveDots: [], branches: [],
    animal: [], page: "home", textPoints: [], textUntil: 0
  };

  const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
  const fract = n => n - Math.floor(n);
  const hash = (x, y, seed) => fract(Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453);
  const rand = (min, max) => min + Math.random() * (max - min);

  function makeAnimal(kind) {
    const pts = [];
    const step = smallScreen() ? 0.085 : 0.055;
    for (let y = -0.82; y <= 0.84; y += step) {
      for (let x = -1.12; x <= 1.14; x += step) {
        let inside = false;
        let texture = 0;
        if (kind === "turtle") {
          const shell = (x * x) / 0.34 + (y * y) / 0.27 <= 1;
          const head = ((x + 0.58) * (x + 0.58)) / 0.035 + (y * y) / 0.026 <= 1;
          const flipperA = x < -0.05 && x > -0.88 && Math.abs(y) < (-x - 0.02) * 0.56 + 0.04 && Math.abs(y) > 0.12;
          const flipperB = x > 0.12 && x < 0.83 && Math.abs(y) < (x - 0.08) * 0.48 + 0.05 && Math.abs(y) > 0.12;
          inside = shell || head || flipperA || flipperB;
          texture = shell ? (Math.sin(x * 27) * Math.cos(y * 25) + 1) * 0.5 : 0.22;
          if (shell && Math.abs(Math.sin(x * 13) + Math.cos(y * 17)) > 1.2) texture += 0.32;
        } else if (kind === "ray") {
          const body = (x * x) / 0.12 + (y * y) / 0.19 <= 1;
          const wing = Math.abs(y) <= 0.09 + (1 - Math.abs(x)) * 0.45 && Math.abs(x) <= 1;
          const tail = x > 0.15 && x < 1.1 && Math.abs(y) < 0.035 * (1.1 - x);
          inside = body || wing || tail;
          texture = body ? 0.5 + Math.sin(x * 18 + y * 11) * 0.18 : 0.22;
        } else {
          const body = (x * x) / 0.82 + (y * y) / 0.105 <= 1;
          const tail = x > 0.68 && x < 1.12 && Math.abs(y) < (x - 0.66) * 0.62;
          const dorsal = x > -0.12 && x < 0.16 && y < -0.18 && y > -0.52 + Math.abs(x) * 1.4;
          const pectoral = x > -0.03 && x < 0.48 && Math.abs(y) > 0.22 && Math.abs(y) < 0.55 - (x - 0.2) * 0.25;
          inside = body || tail || dorsal || pectoral;
          const spots = Math.sin(x * 43 + y * 17) * Math.cos(y * 39 - x * 12);
          texture = body ? 0.24 + (spots > 0.05 ? 0.55 : 0.12) : 0.16;
        }
        if (!inside) continue;
        const key = hash(Math.round(x / step), Math.round(y / step), kind.length);
        const density = clamp(0.26 + texture * 0.74 + (Math.abs(y) < 0.12 ? 0.08 : 0), 0.18, 0.94);
        if (key < density) {
          pts.push({
            x, y, texture,
            r: 0.45 + hash(x * 19, y * 19, 4) * (smallScreen() ? 0.8 : 1.05),
            phase: hash(x * 7, y * 7, 2) * Math.PI * 2,
            tail: kind === "whale" && x > 0.68
          });
        }
      }
    }
    return pts;
  }

  function makeTextPoints(label) {
    const off = document.createElement("canvas");
    const octx = off.getContext("2d", { willReadFrequently: true });
    if (!octx) return [];
    off.width = 130;
    off.height = 42;
    octx.clearRect(0, 0, off.width, off.height);
    octx.fillStyle = "#000";
    octx.textAlign = "center";
    octx.textBaseline = "middle";
    octx.font = '600 27px "Noto Serif TC",serif';
    octx.fillText(label, off.width / 2, off.height / 2 + 1);
    const pixels = octx.getImageData(0, 0, off.width, off.height).data;
    const pts = [];
    for (let y = 2; y < off.height; y += 3) {
      for (let x = 2; x < off.width; x += 3) {
        if (pixels[(y * off.width + x) * 4 + 3] > 80) pts.push({ x: x - off.width / 2, y: y - off.height / 2, phase: Math.random() * 6.28 });
      }
    }
    return pts;
  }

  function makeCoral(originX, originY, direction, seed) {
    const result = [];
    const branches = [
      { x: 0, y: 0, angle: -1.18 * direction, length: 54, depth: 3 },
      { x: 0, y: 0, angle: -0.35 * direction, length: 42, depth: 2 },
      { x: 0, y: 0, angle: -1.75 * direction, length: 35, depth: 2 }
    ];
    while (branches.length) {
      const b = branches.pop();
      let x = b.x, y = b.y;
      const count = Math.max(5, Math.round(b.length / 4));
      for (let i = 0; i < count; i++) {
        const t = i / count;
        x += Math.cos(b.angle) * 3.5;
        y += Math.sin(b.angle) * 3.5;
        if (hash(i, b.depth, seed) > 0.22) result.push({ x: originX + x, y: originY + y, r: 0.7 + hash(i, seed, b.depth) * 1.1, phase: hash(i, b.depth, seed + 9) * 6.28 });
        if (b.depth > 0 && i === Math.floor(count * 0.48)) {
          branches.push({ x, y, angle: b.angle - direction * 0.68, length: b.length * 0.57, depth: b.depth - 1 });
          branches.push({ x, y, angle: b.angle + direction * 0.62, length: b.length * 0.52, depth: b.depth - 1 });
        }
      }
    }
    return result;
  }

  function resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    state.width = w;
    state.height = h;
    state.dpr = Math.min(window.devicePixelRatio || 1, smallScreen() ? 1.15 : 1.4);
    canvas.width = Math.round(w * state.dpr);
    canvas.height = Math.round(h * state.dpr);
    canvas.style.width = w + "px";
    canvas.style.height = h + "px";
    ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);

    const bubbleCount = smallScreen() ? 16 : 30;
    state.bubbles = Array.from({ length: bubbleCount }, () => ({
      x: rand(8, w - 8), y: rand(0, h), r: rand(0.7, 2.2),
      speed: rand(0.12, 0.44), drift: rand(-0.18, 0.18), phase: rand(0, 6.28)
    }));
    const dotCount = smallScreen() ? 82 : 150;
    state.waveDots = Array.from({ length: dotCount }, (_, i) => ({
      x: (i / dotCount) * w, offset: rand(-20, 20), phase: rand(0, 6.28), r: rand(0.45, 1.35)
    }));
    state.foam = Array.from({ length: smallScreen() ? 36 : 68 }, () => ({
      x: rand(0, w), offset: rand(-5, 7), phase: rand(0, 6.28), r: rand(0.45, 1.2)
    }));
    state.branches = [
      ...makeCoral(10, h - (smallScreen() ? 136 : 86), 1, 7),
      ...makeCoral(w - 12, h - (smallScreen() ? 135 : 88), -1, 13)
    ];
    state.animal = makeAnimal(state.page === "transport" || state.page === "budget" ? "ray" : state.page === "home" ? "whale" : "turtle");
    draw(0, true);
  }

  function currentPage() {
    const active = document.querySelector(".page.active");
    return active ? active.id.replace("page-", "") : location.hash.replace("#", "") || "home";
  }

  function syncPage() {
    const next = currentPage();
    if (next === state.page) return;
    state.page = next;
    const kind = next === "transport" || next === "budget" ? "ray" : next === "home" ? "whale" : "turtle";
    state.animal = makeAnimal(kind);
    state.textPoints = makeTextPoints(next === "preparation" ? "海風" : next === "food" ? "珊瑚" : "琉球");
    state.textUntil = performance.now() + 1550;
  }

  function drawAnimal(now) {
    if (!state.animal.length) return;
    const mobile = smallScreen();
    const scale = mobile ? 21 : 47;
    const x = state.width - (mobile ? 43 : 78) + Math.sin(now * 0.00034 + state.scroll * 0.001) * (mobile ? 8 : 20);
    const y = state.height - (mobile ? 156 : 92) + Math.sin(now * 0.0005) * 5;
    const angle = Math.sin(now * 0.0002 + state.scroll * 0.001) * 0.07;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.globalAlpha = 0.42;
    for (const p of state.animal) {
      const wag = p.tail ? Math.sin(now * 0.005 + p.phase) * 0.09 : Math.sin(now * 0.0012 + p.phase) * 0.012;
      const px = p.x * scale;
      const py = (p.y + wag) * scale;
      ctx.beginPath();
      ctx.arc(px, py, p.r * (mobile ? 0.72 : 0.88), 0, Math.PI * 2);
      const tone = p.texture > 0.65 ? "20,37,58" : "44,118,134";
      ctx.fillStyle = "rgba(" + tone + "," + (0.28 + p.texture * 0.32) + ")";
      ctx.fill();
    }
    ctx.restore();
  }

  function draw(now, staticFrame) {
    const w = state.width, h = state.height;
    if (!w || !h) return;
    ctx.clearRect(0, 0, w, h);
    const drift = state.scroll * 0.00034;
    const base = h - (smallScreen() ? 112 : 63);

    // A quiet tide line: several offset wave contours with a gentle scroll response.
    for (let layer = 0; layer < 3; layer++) {
      ctx.beginPath();
      const amp = 5 + layer * 4 + Math.min(8, Math.abs(state.scrollVelocity) * 0.04);
      for (let x = 0; x <= w + 4; x += 5) {
        const y = base + layer * 9 + Math.sin(x * 0.009 + now * 0.00034 + drift + layer) * amp
          + Math.sin(x * 0.022 - now * 0.0002 + layer * 2) * 2.6;
        if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = layer === 1 ? "rgba(44,118,134,.15)" : "rgba(20,37,58,.10)";
      ctx.lineWidth = layer === 0 ? 1.15 : 0.8;
      ctx.stroke();
    }

    // Current particles rise and fall along the tide instead of forming a uniform grid.
    for (const p of state.waveDots) {
      const x = (p.x + now * 0.009 * (1 + p.phase * 0.025) + state.scroll * 0.04) % (w + 1);
      const y = base + p.offset + Math.sin(x * 0.012 + now * 0.0005 + p.phase) * 9;
      const shimmer = 0.09 + (Math.sin(now * 0.001 + p.phase) + 1) * 0.055;
      ctx.beginPath();
      ctx.arc(x, y, p.r, 0, 6.283);
      ctx.fillStyle = "rgba(44,118,134," + shimmer + ")";
      ctx.fill();
    }

    // Foam gathers at wave crests; spacing follows the crest rather than a regular pattern.
    for (const p of state.foam) {
      const x = (p.x + now * 0.014 + state.scroll * 0.065) % (w + 1);
      const crest = Math.sin(x * 0.009 + now * 0.00034 + drift);
      if (crest < 0.42) continue;
      const y = base - 4 - crest * 5 + p.offset;
      ctx.beginPath();
      ctx.arc(x, y, p.r, 0, 6.283);
      ctx.fillStyle = "rgba(251,251,248," + (0.30 + crest * 0.24) + ")";
      ctx.fill();
    }

    // A handful of air bubbles with varied drift.
    for (const b of state.bubbles) {
      b.y -= b.speed * (staticFrame ? 0 : 1 + Math.min(1.5, Math.abs(state.scrollVelocity) * 0.02));
      b.x += Math.sin(now * 0.0007 + b.phase) * b.drift;
      if (b.y < -8) { b.y = h + rand(10, 90); b.x = rand(8, w - 8); }
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, 6.283);
      ctx.strokeStyle = "rgba(44,118,134,.19)";
      ctx.lineWidth = 0.8;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(b.x - b.r * 0.28, b.y - b.r * 0.35, 0.55, 0, 6.283);
      ctx.fillStyle = "rgba(251,251,248,.65)";
      ctx.fill();
    }

    // Branching coral is concentrated at the lower corners, leaving the reading column clear.
    ctx.save();
    ctx.globalAlpha = 0.44;
    for (const p of state.branches) {
      const shimmer = 0.20 + (Math.sin(now * 0.001 + p.phase) + 1) * 0.08;
      ctx.beginPath();
      ctx.arc(p.x, p.y + Math.sin(now * 0.0006 + p.phase) * 1.2, p.r, 0, 6.283);
      ctx.fillStyle = "rgba(44,118,134," + shimmer + ")";
      ctx.fill();
    }
    ctx.restore();

    drawAnimal(now);

    // Touch/click makes a circular current; the same points briefly settle into a word.
    for (const r of state.ripples) {
      r.life -= staticFrame ? 0 : 0.016;
      r.radius += staticFrame ? 0 : 1.65;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.radius, 0, 6.283);
      ctx.strokeStyle = "rgba(44,118,134," + Math.max(0, r.life) * 0.20 + ")";
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    state.ripples = state.ripples.filter(r => r.life > 0);

    if (state.textPoints.length && now < state.textUntil) {
      const alpha = clamp((state.textUntil - now) / 1550, 0, 1);
      const cx = clamp(state.width * 0.5, 80, state.width - 80);
      const cy = state.height - (smallScreen() ? 185 : 130);
      for (const p of state.textPoints) {
        const x = cx + p.x * (smallScreen() ? 0.64 : 0.82) + Math.sin(now * 0.002 + p.phase) * 1.2;
        const y = cy + p.y * (smallScreen() ? 0.64 : 0.82);
        ctx.beginPath();
        ctx.arc(x, y, 0.8, 0, 6.283);
        ctx.fillStyle = "rgba(20,37,58," + (alpha * 0.34) + ")";
        ctx.fill();
      }
    } else if (state.textPoints.length) {
      state.textPoints = [];
    }
  }

  function tick(now) {
    if (document.hidden) { state.frame = 0; return; }
    if (now - state.last > 32) {
      const elapsed = Math.max(1, now - state.last);
      state.last = now;
      state.scroll += (state.scrollTarget - state.scroll) * 0.12;
      state.scrollVelocity *= 0.86;
      draw(now, false);
    }
    state.frame = requestAnimationFrame(tick);
  }

  function run() {
    if (reduced.matches || document.hidden) {
      if (state.frame) cancelAnimationFrame(state.frame);
      state.frame = 0;
      draw(0, true);
      return;
    }
    if (!state.frame) state.frame = requestAnimationFrame(tick);
  }

  window.addEventListener("scroll", () => {
    const current = window.scrollY || 0;
    state.scrollVelocity = current - state.lastScroll;
    state.lastScroll = current;
    state.scrollTarget = current;
  }, { passive: true });

  window.addEventListener("pointermove", event => {
    state.pointer.x = event.clientX;
    state.pointer.y = event.clientY;
    state.pointer.active = true;
  }, { passive: true });

  window.addEventListener("pointerdown", event => {
    state.ripples.push({ x: event.clientX, y: event.clientY, radius: 2, life: 1 });
    if (state.ripples.length > 7) state.ripples.shift();
    state.textPoints = makeTextPoints("海風");
    state.textUntil = performance.now() + 1500;
  }, { passive: true });

  window.addEventListener("resize", resize, { passive: true });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && state.frame) {
      cancelAnimationFrame(state.frame);
      state.frame = 0;
    } else run();
  });
  reduced.addEventListener?.("change", run);

  const observer = new MutationObserver(syncPage);
  document.querySelectorAll(".page").forEach(page => observer.observe(page, { attributes: true, attributeFilter: ["class"] }));
  window.addEventListener("hashchange", syncPage);

  state.page = currentPage();
  resize();
  run();
})();

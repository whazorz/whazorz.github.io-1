(() => {
  "use strict";

  const BG_DPR = 1;
  const FG_DPR_CAP = 1;

  const prefersReducedMotion =
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ---------- Layer Stack Setup ----------
  const bgCanvas = document.createElement("canvas");
  bgCanvas.id = "mist-bg-canvas";
  bgCanvas.className = "mist-bg-canvas";
  bgCanvas.setAttribute("aria-hidden", "true");

  const ambientVeil = document.createElement("div");
  ambientVeil.id = "mist-ambient-veil";
  ambientVeil.className = "mist-ambient-veil";
  ambientVeil.setAttribute("aria-hidden", "true");

  document.body.prepend(ambientVeil);
  document.body.prepend(bgCanvas);

  const fgCanvas = document.createElement("canvas");
  fgCanvas.id = "mist-fg-canvas";
  fgCanvas.className = "mist-fg-canvas";
  fgCanvas.setAttribute("aria-hidden", "true");
  document.body.appendChild(fgCanvas);

  const bgCtx = bgCanvas.getContext("2d", { alpha: true });
  const fgCtx = fgCanvas.getContext("2d", { alpha: true });
  if (!bgCtx || !fgCtx) return;
  bgCtx.imageSmoothingEnabled = true;
  bgCtx.imageSmoothingQuality = "high";
  fgCtx.imageSmoothingEnabled = true;
  fgCtx.imageSmoothingQuality = "high";

  // ---------- Viewport & Document State ----------
  let vw = document.documentElement.clientWidth || window.innerWidth;
  let vh = document.documentElement.clientHeight || window.innerHeight;
  let fgDpr = Math.min(window.devicePixelRatio || 1, FG_DPR_CAP);
  let docWidth = document.documentElement.scrollWidth;
  let docHeight = document.documentElement.scrollHeight;

  let sampledSpine = [];
  let uniformMeshSpine = [];
  let obstacles = [];
  let artworkMasks = [];
  let wPlacement = null;
  let layoutDirty = true;

  let simTime = 0;
  let lastTime = performance.now();

  const pointer = {
    x: -9999,
    y: -9999,
    vx: 0,
    vy: 0,
    active: false,
    lastMoveAt: 0
  };

  // ---------- Particle Pools ----------
  const stars = [];
  const outerClouds = [];
  const bgStreams = [];
  const fgWisps = [];
  const ashMotes = [];

  // ---------- Math & Monochrome Smooth Cloud Sprites ----------
  function clamp(v, min, max) {
    return v < min ? min : v > max ? max : v;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function rand(min, max) {
    return min + Math.random() * (max - min);
  }

  function hash2(ix, iy, seed) {
    const n = Math.sin(ix * 127.1 + iy * 311.7 + seed * 74.7) * 43758.5453123;
    return n - Math.floor(n);
  }

  function valueNoise(x, y, seed) {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const fx = x - ix;
    const fy = y - iy;
    const ux = fx * fx * (3 - 2 * fx);
    const uy = fy * fy * (3 - 2 * fy);

    const a = hash2(ix, iy, seed);
    const b = hash2(ix + 1, iy, seed);
    const c = hash2(ix, iy + 1, seed);
    const d = hash2(ix + 1, iy + 1, seed);

    return lerp(lerp(a, b, ux), lerp(c, d, ux), uy);
  }

  function fbm(x, y, seed, octaves = 3) {
    let val = 0;
    let amp = 0.54;
    let freq = 1;
    let norm = 0;
    for (let o = 0; o < octaves; o++) {
      val += amp * valueNoise(x * freq, y * freq, seed + o * 19.3);
      norm += amp;
      freq *= 2.02;
      amp *= 0.46;
    }
    return val / norm;
  }

  function sampleCurl(x, y, t) {
    const s = 0.0022;
    const px = x * s;
    const py = y * s;
    const a = Math.sin(px * 1.4 + t * 0.65) * Math.cos(py * 1.3 - t * 0.52);
    const b = Math.cos(px * 2.1 - py * 1.7 + t * 0.78);

    return {
      vx: Math.cos(py * 1.6 + t * 0.58) * 38 + b * 22,
      vy: Math.sin(px * 1.5 - t * 0.46) * 26 + a * 24
    };
  }

  // Pure monochrome black-and-white Gaussian cloud textures (zero color tint, zero chunks)
  function buildMonoCloudSprite(size, seed, shade) {
    const c = document.createElement("canvas");
    c.width = size;
    c.height = size;
    const ctx = c.getContext("2d");
    if (!ctx) return c;

    const img = ctx.createImageData(size, size);
    const data = img.data;
    const half = size * 0.5;

    for (let y = 0; y < size; y++) {
      const ny = (y - half) / half;
      for (let x = 0; x < size; x++) {
        const nx = (x - half) / half;
        const r2 = nx * nx + ny * ny;
        const idx = (y * size + x) * 4;
        if (r2 >= 1) {
          data[idx + 3] = 0;
          continue;
        }

        const t = 1 - r2;
        const gauss = Math.exp(-3.4 * r2) * t * t;
        const softWave = fbm(nx * 0.95 + 1.8, ny * 0.95 - 1.2, seed, 2);
        const density = gauss * (0.84 + softWave * 0.28);

        let gray;
        if (shade === "bright") {
          gray = Math.round(lerp(156, 212, softWave));
        } else if (shade === "charcoal") {
          gray = Math.round(lerp(72, 118, softWave));
        } else {
          gray = Math.round(lerp(116, 168, softWave));
        }

        data[idx] = gray;
        data[idx + 1] = gray;
        data[idx + 2] = gray;
        data[idx + 3] = Math.round(clamp(density, 0, 1) * 255);
      }
    }

    ctx.putImageData(img, 0, 0);
    return c;
  }

  function initSprites() {
    const cloudMid = [
      buildMonoCloudSprite(128, 2.1, "mid"),
      buildMonoCloudSprite(128, 7.6, "mid")
    ];
    const cloudBright = [
      buildMonoCloudSprite(128, 14.3, "bright"),
      buildMonoCloudSprite(128, 21.8, "bright")
    ];
    const cloudCharcoal = [
      buildMonoCloudSprite(128, 29.4, "charcoal")
    ];

    const ashSpark = document.createElement("canvas");
    ashSpark.width = 18;
    ashSpark.height = 18;
    const ac = ashSpark.getContext("2d");
    if (ac) {
      const g = ac.createRadialGradient(9, 9, 0.2, 9, 9, 9);
      g.addColorStop(0, "rgba(255, 255, 255, 1)");
      g.addColorStop(0.24, "rgba(220, 220, 220, 0.72)");
      g.addColorStop(0.55, "rgba(160, 160, 160, 0.2)");
      g.addColorStop(1, "rgba(140, 140, 140, 0)");
      ac.fillStyle = g;
      ac.fillRect(0, 0, 18, 18);
    }

    const fogBedGlow = document.createElement("canvas");
    fogBedGlow.width = 96;
    fogBedGlow.height = 96;
    const fgc = fogBedGlow.getContext("2d");
    if (fgc) {
      const g = fgc.createRadialGradient(48, 48, 0, 48, 48, 48);
      g.addColorStop(0, "rgba(205, 205, 205, 0.11)");
      g.addColorStop(0.48, "rgba(165, 165, 165, 0.045)");
      g.addColorStop(1, "rgba(140, 140, 140, 0)");
      fgc.fillStyle = g;
      fgc.fillRect(0, 0, 96, 96);
    }

    return {
      cloudMid,
      cloudBright,
      cloudCharcoal,
      ashSpark,
      fogBedGlow
    };
  }

  const sprites = initSprites();

  // ---------- High-Contrast B&W Grunge W Emblem Construction ----------
  function drawFallbackWPath(ctx, size) {
    const u = size / 400;
    ctx.beginPath();
    ctx.moveTo(4 * u, 88 * u);
    ctx.lineTo(66 * u, 88 * u);
    ctx.quadraticCurveTo(84 * u, 88 * u, 98 * u, 102 * u);
    ctx.lineTo(264 * u, 286 * u);
    ctx.quadraticCurveTo(270 * u, 294 * u, 270 * u, 316 * u);
    ctx.lineTo(270 * u, 348 * u);
    ctx.lineTo(14 * u, 98 * u);
    ctx.closePath();

    ctx.moveTo(132 * u, 88 * u);
    ctx.lineTo(192 * u, 88 * u);
    ctx.quadraticCurveTo(212 * u, 88 * u, 224 * u, 102 * u);
    ctx.lineTo(342 * u, 222 * u);
    ctx.lineTo(342 * u, 130 * u);
    ctx.quadraticCurveTo(342 * u, 96 * u, 376 * u, 88 * u);
    ctx.lineTo(398 * u, 88 * u);
    ctx.lineTo(398 * u, 240 * u);
    ctx.quadraticCurveTo(398 * u, 286 * u, 356 * u, 286 * u);
    ctx.quadraticCurveTo(334 * u, 286 * u, 314 * u, 266 * u);
    ctx.closePath();
  }

  function buildGrungyWTexture(maskImg) {
    const size = 400;
    const c = document.createElement("canvas");
    c.width = size;
    c.height = size;
    const ctx = c.getContext("2d");
    if (!ctx) return c;

    // Stark black & white distressed grunge stone/ink surface
    const img = ctx.createImageData(size, size);
    const data = img.data;
    for (let y = 0; y < size; y++) {
      const ny = y / size;
      for (let x = 0; x < size; x++) {
        const nx = x / size;
        const idx = (y * size + x) * 4;

        const base = fbm(nx * 5.6 + 1.9, ny * 5.6 - 0.8, 17.3, 4);
        const fine = fbm(nx * 16.5 - 3.4, ny * 16.5 + 2.7, 43.1, 3);
        const grit = hash2(x * 0.85, y * 0.85, 91.2);
        const scratchA = Math.pow(
          0.5 + 0.5 * Math.sin((nx * 1.1 + ny * 0.88) * 48 + base * 10.5),
          4
        );
        const scratchB = Math.pow(
          0.5 + 0.5 * Math.sin((nx * -0.75 + ny * 1.15) * 36 + fine * 7.2),
          5
        );

        const light = clamp(1.12 - ny * 0.52 - nx * 0.16, 0.54, 1.12);
        const tone = lerp(34, 212, clamp(base * 0.58 + fine * 0.42, 0, 1)) * light;
        const mono = Math.round(clamp(tone + scratchA * 38 - scratchB * 28, 16, 238));

        let alpha = 0.42 + base * 0.6 - scratchA * 0.26 - scratchB * 0.18;
        if (grit > 0.85) alpha -= 0.42;
        if (fine < 0.3) alpha -= 0.2;

        data[idx] = mono;
        data[idx + 1] = mono;
        data[idx + 2] = mono;
        data[idx + 3] = Math.round(clamp(alpha, 0.1, 0.96) * 255);
      }
    }
    ctx.putImageData(img, 0, 0);

    ctx.globalCompositeOperation = "destination-in";
    if (maskImg && maskImg.naturalWidth > 0) {
      ctx.drawImage(maskImg, 0, 0, size, size);
    } else {
      ctx.fillStyle = "#ffffff";
      drawFallbackWPath(ctx, size);
      ctx.fill();
    }

    // Eroded grunge edge breaks into black void
    ctx.globalCompositeOperation = "destination-out";
    ctx.globalAlpha = 0.3;
    ctx.drawImage(sprites.cloudMid[0], -45, 205, 250, 250);
    ctx.drawImage(sprites.cloudMid[1], 205, -35, 240, 240);

    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 1;
    return c;
  }

  let grungyWCanvas = buildGrungyWTexture(null);
  const wLogoImg = new Image();
  wLogoImg.onload = () => {
    grungyWCanvas = buildGrungyWTexture(wLogoImg);
  };
  wLogoImg.src = "logo.png";

  // ---------- S-Curve Layout Extraction & Uniform 3D Mesh Spine ----------
  function catmullRom(p0, p1, p2, p3, t) {
    const t2 = t * t;
    const t3 = t2 * t;
    return {
      x:
        0.5 *
        (2 * p1.x +
          (-p0.x + p2.x) * t +
          (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 +
          (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
      y:
        0.5 *
        (2 * p1.y +
          (-p0.y + p2.y) * t +
          (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 +
          (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3)
    };
  }

  function computeSpineNodes(points) {
    const out = [];
    let totalLen = 0;
    const cumLen = [0];
    for (let i = 1; i < points.length; i++) {
      totalLen += Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y);
      cumLen.push(totalLen);
    }
    totalLen = Math.max(1, totalLen);

    for (let i = 0; i < points.length; i++) {
      const prev = points[Math.max(0, i - 1)];
      const next = points[Math.min(points.length - 1, i + 1)];
      const dx = next.x - prev.x;
      const dy = next.y - prev.y;
      const len = Math.max(0.001, Math.hypot(dx, dy));
      const tx = dx / len;
      const ty = dy / len;
      out.push({
        x: points[i].x,
        y: points[i].y,
        tx,
        ty,
        nx: -ty,
        ny: tx,
        s: cumLen[i] / totalLen
      });
    }
    return { nodes: out, cumLen, totalLen };
  }

  function buildSampledSpine(controlPoints) {
    if (controlPoints.length < 2) return { dense: [], uniform: [] };
    const pts = [
      controlPoints[0],
      ...controlPoints,
      controlPoints[controlPoints.length - 1]
    ];
    const raw = [];
    const subSteps = 16;

    for (let i = 1; i < pts.length - 2; i++) {
      for (let s = 0; s < subSteps; s++) {
        raw.push(catmullRom(pts[i - 1], pts[i], pts[i + 1], pts[i + 2], s / subSteps));
      }
    }
    raw.push(controlPoints[controlPoints.length - 1]);

    const { nodes: dense, cumLen, totalLen } = computeSpineNodes(raw);

    // Resample to arc-length uniform ~28px steps for crisp 3D wireframe mesh quads
    const stepDist = 28;
    const count = Math.max(20, Math.round(totalLen / stepDist));
    const uniformPts = [];
    let cursor = 0;
    for (let k = 0; k <= count; k++) {
      const targetLen = (k / count) * totalLen;
      while (cursor < cumLen.length - 2 && cumLen[cursor + 1] < targetLen) {
        cursor++;
      }
      const segLen = Math.max(0.001, cumLen[cursor + 1] - cumLen[cursor]);
      const frac = clamp((targetLen - cumLen[cursor]) / segLen, 0, 1);
      uniformPts.push({
        x: lerp(raw[cursor].x, raw[cursor + 1].x, frac),
        y: lerp(raw[cursor].y, raw[cursor + 1].y, frac)
      });
    }
    const { nodes: uniform } = computeSpineNodes(uniformPts);

    // Smooth mesh normals across neighboring uniform slices to prevent inner-corner folds on bends
    for (let pass = 0; pass < 5; pass++) {
      const prevNx = uniform.map(n => n.nx);
      const prevNy = uniform.map(n => n.ny);
      for (let i = 1; i < uniform.length - 1; i++) {
        const sx = prevNx[i - 1] * 0.25 + prevNx[i] * 0.5 + prevNx[i + 1] * 0.25;
        const sy = prevNy[i - 1] * 0.25 + prevNy[i] * 0.5 + prevNy[i + 1] * 0.25;
        const len = Math.max(0.001, Math.hypot(sx, sy));
        uniform[i].nx = sx / len;
        uniform[i].ny = sy / len;
      }
    }

    return { dense, uniform };
  }

  function rectInDoc(el, sx, sy) {
    if (!el) return null;
    const r = el.getBoundingClientRect();
    if (r.width < 4 || r.height < 4) return null;
    return {
      left: r.left + sx,
      right: r.right + sx,
      top: r.top + sy,
      bottom: r.bottom + sy,
      width: r.width,
      height: r.height,
      cx: r.left + sx + r.width * 0.5,
      cy: r.top + sy + r.height * 0.5
    };
  }

  function isVisibleBlock(el) {
    return Boolean(el && !el.hidden && el.offsetParent !== null);
  }

  function syncSFlowLayout() {
    layoutDirty = false;
    const sx = window.scrollX;
    const sy = window.scrollY;
    docWidth = document.documentElement.scrollWidth;
    docHeight = document.documentElement.scrollHeight;

    const nextObstacles = [];
    const nextArtworkMasks = [];

    function registerObstacle(el, pad = 10, strength = 1) {
      const r = rectInDoc(el, sx, sy);
      if (!r) return null;
      nextObstacles.push({
        left: r.left - pad,
        right: r.right + pad,
        top: r.top - pad,
        bottom: r.bottom + pad,
        cx: r.cx,
        cy: r.cy,
        rx: r.width * 0.5 + pad,
        ry: r.height * 0.5 + pad,
        strength
      });
      return r;
    }

    const heroRect = registerObstacle(document.querySelector(".hero-centerpiece"), 14, 1.2);
    const wAnchorRect = rectInDoc(document.querySelector(".hero-w-anchor"), sx, sy);
    const introRect = rectInDoc(document.querySelector(".showcase-intro"), sx, sy);
    const bestEl = document.getElementById("best-works-block");
    const archiveEl = document.getElementById("archive-works-block");
    const styleEl = document.getElementById("style-flow-section");
    const bestRect = isVisibleBlock(bestEl) ? rectInDoc(bestEl, sx, sy) : null;
    const archiveRect = isVisibleBlock(archiveEl) ? rectInDoc(archiveEl, sx, sy) : null;
    const styleRect = isVisibleBlock(styleEl) ? registerObstacle(styleEl, 10, 0.96) : null;
    const ratesRect = rectInDoc(document.querySelector(".rates-panel"), sx, sy);
    const formRect = registerObstacle(document.querySelector(".form-panel"), 12, 1.1);
    const footerRect = rectInDoc(document.querySelector(".site-footer"), sx, sy);

    document.querySelectorAll(".gallery-section .gallery-card").forEach(card => {
      if (!isVisibleBlock(card)) return;
      registerObstacle(card, 6, 0.72);
      const thumb = card.querySelector(".gallery-thumb");
      const tr = rectInDoc(thumb, sx, sy);
      if (tr) nextArtworkMasks.push(tr);
    });

    document.querySelectorAll(".style-flow-grid .style-flow-thumb").forEach(thumb => {
      if (!isVisibleBlock(thumb)) return;
      const tr = rectInDoc(thumb, sx, sy);
      if (tr) nextArtworkMasks.push(tr);
    });

    document.querySelectorAll(".rate-item, .commission-notes, .direct-contact-box, .fs-panel-surface").forEach(panel => {
      if (!isVisibleBlock(panel)) return;
      registerObstacle(panel, 8, 0.85);
    });

    const containerEl = document.querySelector(".gallery-s-flow") || document.querySelector(".container");
    const cRect = rectInDoc(containerEl, sx, sy) || {
      left: 24,
      right: Math.max(320, docWidth - 24),
      cx: docWidth * 0.5
    };

    const wayPoints = [];
    let nextWPlacement = null;
    const isFullscreenStudio = document.body.classList.contains("request-fullscreen-page");

    if (isFullscreenStudio) {
      const totalH = Math.max(vh, docHeight);
      nextWPlacement = {
        x: vw * 0.78,
        y: totalH * 0.36,
        size: clamp(Math.min(vw * 0.3, totalH * 0.44), 170, 360),
        alpha: 0.22
      };
      wayPoints.push({ x: vw * 0.12, y: -110 });
      wayPoints.push({ x: vw * 0.24, y: totalH * 0.24 });
      wayPoints.push({ x: vw * 0.76, y: totalH * 0.58 });
      wayPoints.push({ x: vw * 0.42, y: totalH * 0.86 });
      wayPoints.push({ x: vw * 0.54, y: totalH + 120 });
    } else if (vw > 900 && heroRect) {
      if (wAnchorRect) {
        const wSize = clamp(Math.min(wAnchorRect.width * 0.94, 420), 250, 420);
        nextWPlacement = {
          x: wAnchorRect.cx,
          y: wAnchorRect.cy,
          size: wSize,
          alpha: 0.82
        };
        wayPoints.push({ x: nextWPlacement.x - wSize * 0.22, y: -130 });
        wayPoints.push({ x: nextWPlacement.x - wSize * 0.08, y: Math.max(20, nextWPlacement.y - wSize * 0.36) });
        wayPoints.push({ x: nextWPlacement.x + wSize * 0.04, y: nextWPlacement.y + wSize * 0.02 });
        wayPoints.push({ x: nextWPlacement.x + wSize * 0.12, y: nextWPlacement.y + wSize * 0.34 });
      } else {
        const rightFlankX = clamp(
          heroRect.right + (cRect.right - heroRect.right) * 0.52,
          heroRect.right + 72,
          cRect.right - 36
        );
        wayPoints.push({ x: rightFlankX + 36, y: -130 });
        wayPoints.push({ x: rightFlankX, y: heroRect.top + heroRect.height * 0.44 });
      }

      if (bestRect) {
        const leftChannelX = clamp(
          bestRect.left - (bestRect.left - cRect.left) * 0.52,
          cRect.left + 28,
          bestRect.left - 48
        );
        const heroEndBottom = Math.max(
          heroRect.bottom,
          nextWPlacement ? nextWPlacement.y + nextWPlacement.size * 0.34 : heroRect.bottom
        );
        wayPoints.push({
          x: lerp(heroRect.cx, leftChannelX, 0.55),
          y: (heroEndBottom + (introRect ? introRect.top : bestRect.top)) * 0.52
        });
        wayPoints.push({ x: leftChannelX, y: bestRect.top + bestRect.height * 0.35 });
        wayPoints.push({ x: leftChannelX + 18, y: bestRect.bottom - 30 });

        if (archiveRect) {
          const rightChannelX = clamp(
            archiveRect.right + (cRect.right - archiveRect.right) * 0.52,
            archiveRect.right + 48,
            cRect.right - 28
          );
          wayPoints.push({ x: cRect.cx + 10, y: (bestRect.bottom + archiveRect.top) * 0.5 });
          wayPoints.push({ x: rightChannelX, y: archiveRect.top + archiveRect.height * 0.36 });
          wayPoints.push({ x: rightChannelX - 18, y: archiveRect.bottom - 24 });
        }
      } else if (archiveRect) {
        const introLeftX = introRect
          ? clamp(introRect.left - (introRect.left - cRect.left) * 0.52, cRect.left + 28, introRect.left - 44)
          : cRect.left + 120;
        const rightChannelX = clamp(
          archiveRect.right + (cRect.right - archiveRect.right) * 0.52,
          archiveRect.right + 48,
          cRect.right - 28
        );

        wayPoints.push({ x: introLeftX, y: introRect ? introRect.cy : heroRect.bottom + 90 });
        wayPoints.push({ x: cRect.cx, y: (heroRect.bottom + archiveRect.top) * 0.68 });
        wayPoints.push({ x: rightChannelX, y: archiveRect.top + archiveRect.height * 0.42 });
        wayPoints.push({ x: rightChannelX - 20, y: archiveRect.bottom - 20 });
      }

      const styleLeftChannelX = styleRect
        ? clamp(styleRect.left - (styleRect.left - cRect.left) * 0.52, cRect.left + 28, styleRect.left - 48)
        : null;

      if (styleRect) {
        const prevBottom = archiveRect
          ? archiveRect.bottom
          : bestRect
          ? bestRect.bottom
          : heroRect.bottom;
        wayPoints.push({ x: cRect.cx + 10, y: (prevBottom + styleRect.top) * 0.5 });
        wayPoints.push({ x: styleLeftChannelX, y: styleRect.top + styleRect.height * 0.34 });
        wayPoints.push({ x: styleLeftChannelX + 24, y: styleRect.bottom - 20 });
      }

      if (ratesRect && formRect) {
        const canyonX = (formRect.right + ratesRect.left) * 0.5;
        if (styleRect) {
          wayPoints.push({
            x: lerp(styleLeftChannelX + 24, canyonX, 0.56),
            y: (styleRect.bottom + Math.max(formRect.top, ratesRect.top)) * 0.5
          });
        } else {
          wayPoints.push({ x: lerp(canyonX, ratesRect.left, 0.4), y: Math.max(ratesRect.top - 64, formRect.top - 150) });
        }
        wayPoints.push({ x: canyonX, y: formRect.top + 30 });
        wayPoints.push({ x: canyonX, y: Math.min(ratesRect.bottom, formRect.bottom) - 16 });
        wayPoints.push({
          x: lerp(canyonX, ratesRect.cx, 0.45),
          y: Math.max(ratesRect.bottom, formRect.bottom) + 42
        });
      }

      const endY = footerRect ? Math.max(footerRect.bottom + 80, docHeight + 120) : docHeight + 120;
      wayPoints.push({ x: cRect.cx - 48, y: endY });
    } else {
      if (heroRect) {
        nextWPlacement = {
          x: heroRect.cx,
          y: heroRect.cy,
          size: clamp(vw * 0.64, 200, 310),
          alpha: 0.34
        };
      }
      const totalH = Math.max(vh, docHeight);
      const steps = Math.max(6, Math.round(totalH / 280));
      const amp = clamp(vw * 0.3, 68, 220);
      for (let i = 0; i <= steps; i++) {
        const frac = i / steps;
        const wave = Math.sin(frac * Math.PI * 3.1 + 0.4);
        wayPoints.push({
          x: vw * 0.5 + wave * amp,
          y: frac * totalH
        });
      }
    }

    wPlacement = nextWPlacement;
    obstacles = nextObstacles;
    artworkMasks = nextArtworkMasks;
    const built = buildSampledSpine(wayPoints);
    sampledSpine = built.dense;
    uniformMeshSpine = built.uniform;
  }

  function findClosestSpineNode(x, y, hintIdx) {
    const n = sampledSpine.length;
    if (n === 0) return null;

    if (typeof hintIdx === "number" && hintIdx >= 0 && hintIdx < n) {
      const start = Math.max(0, hintIdx - 12);
      const end = Math.min(n - 1, hintIdx + 16);
      let bestIdx = hintIdx;
      let bestDist = Infinity;
      for (let i = start; i <= end; i++) {
        const dx = x - sampledSpine[i].x;
        const dy = y - sampledSpine[i].y;
        const d2 = dx * dx + dy * dy;
        if (d2 < bestDist) {
          bestDist = d2;
          bestIdx = i;
        }
      }
      return { idx: bestIdx, node: sampledSpine[bestIdx], dist: Math.sqrt(bestDist) };
    }

    let bestIdx = 0;
    let bestDist = Infinity;
    for (let i = 0; i < n; i++) {
      const dx = x - sampledSpine[i].x;
      const dy = y - sampledSpine[i].y;
      const d2 = dx * dx + dy * dy;
      if (d2 < bestDist) {
        bestDist = d2;
        bestIdx = i;
      }
    }
    return { idx: bestIdx, node: sampledSpine[bestIdx], dist: Math.sqrt(bestDist) };
  }

  function getSpineRangeForViewport() {
    if (!sampledSpine.length) return { minIdx: 0, maxIdx: 0 };
    const sy = window.scrollY;
    const minY = sy - 260;
    const maxY = sy + vh + 260;

    let minIdx = sampledSpine.length - 1;
    let maxIdx = 0;
    let found = false;

    for (let i = 0; i < sampledSpine.length; i++) {
      const py = sampledSpine[i].y;
      if (py >= minY && py <= maxY) {
        if (i < minIdx) minIdx = i;
        if (i > maxIdx) maxIdx = i;
        found = true;
      }
    }

    if (!found) return { minIdx: 0, maxIdx: sampledSpine.length - 1 };
    return { minIdx, maxIdx };
  }

  // ---------- Particle Spawners ----------
  function spawnStar() {
    const shade = Math.random() < 0.55 ? 255 : 205;
    return {
      x: rand(0, Math.max(vw, docWidth)),
      y: rand(0, Math.max(vh, docHeight)),
      r: rand(0.65, 1.7),
      alpha: rand(0.22, 0.7),
      phase: rand(0, Math.PI * 2),
      twinkleSpeed: rand(0.7, 2.2),
      color: `rgba(${shade}, ${shade}, ${shade},`
    };
  }

  function spawnOuterCloud(staggerAge = false) {
    const sy = window.scrollY;
    const x = rand(-80, Math.max(vw, docWidth) + 80);
    const y = rand(sy - 260, sy + vh + 260);
    const isBright = Math.random() < 0.35;
    const pool = isBright ? sprites.cloudBright : sprites.cloudMid;
    const life = rand(6.5, 11.0);

    return {
      sprite: pool[Math.floor(Math.random() * pool.length)],
      x,
      y,
      vx: rand(-18, 18),
      vy: rand(12, 28),
      scale: rand(440, 740),
      stretchX: rand(1.02, 1.28),
      stretchY: rand(0.92, 1.15),
      rot: rand(0, Math.PI * 2),
      baseAlpha: isBright ? rand(0.07, 0.13) : rand(0.08, 0.14),
      age: staggerAge ? rand(0, life * 0.85) : 0,
      life
    };
  }

  function spawnBgStream(staggerAge = false) {
    if (!sampledSpine.length) return null;
    const range = getSpineRangeForViewport();
    const idx = Math.round(rand(range.minIdx, range.maxIdx));
    const node = sampledSpine[idx];

    const spread = vw > 900 ? rand(-220, 220) : rand(-130, 130);
    const roll = Math.random();
    let pool = sprites.cloudMid;
    let baseAlpha = rand(0.13, 0.21);
    if (roll < 0.32) {
      pool = sprites.cloudBright;
      baseAlpha = rand(0.09, 0.16);
    } else if (roll > 0.78) {
      pool = sprites.cloudCharcoal;
      baseAlpha = rand(0.14, 0.24);
    }

    const life = rand(5.0, 8.6);
    const speed = rand(54, 102);

    return {
      sprite: pool[Math.floor(Math.random() * pool.length)],
      spineIdx: idx,
      x: node.x + node.nx * spread,
      y: node.y + node.ny * spread,
      vx: node.tx * speed,
      vy: node.ty * speed,
      lateralOffset: spread,
      scale: rand(320, 540),
      stretchX: rand(1.06, 1.34),
      stretchY: rand(0.88, 1.12),
      rot: Math.atan2(node.ty, node.tx),
      speed,
      baseAlpha,
      age: staggerAge ? rand(0, life * 0.85) : 0,
      life
    };
  }

  function spawnFgWisp(staggerAge = false) {
    if (!sampledSpine.length) return null;
    const range = getSpineRangeForViewport();
    const idx = Math.round(rand(range.minIdx, range.maxIdx));
    const node = sampledSpine[idx];

    const spread = vw > 900 ? rand(-155, 155) : rand(-95, 95);
    const isBright = Math.random() < 0.35;
    const pool = isBright ? sprites.cloudBright : sprites.cloudMid;
    const life = rand(4.2, 7.2);
    const speed = rand(66, 118);

    return {
      sprite: pool[Math.floor(Math.random() * pool.length)],
      spineIdx: idx,
      x: node.x + node.nx * spread,
      y: node.y + node.ny * spread,
      vx: node.tx * speed,
      vy: node.ty * speed,
      lateralOffset: spread,
      scale: rand(240, 410),
      stretchX: rand(1.06, 1.32),
      stretchY: rand(0.9, 1.12),
      rot: Math.atan2(node.ty, node.tx),
      speed,
      baseAlpha: isBright ? rand(0.065, 0.125) : rand(0.08, 0.145),
      age: staggerAge ? rand(0, life * 0.85) : 0,
      life
    };
  }

  function spawnAshMote(staggerAge = false, customX, customY, customVx, customVy) {
    if (!sampledSpine.length) return null;
    let x = customX;
    let y = customY;
    let idx = 0;
    let tx = 0;
    let ty = 1;

    if (x === undefined || y === undefined) {
      const range = getSpineRangeForViewport();
      idx = Math.round(rand(range.minIdx, range.maxIdx));
      const node = sampledSpine[idx];
      const spread = rand(-130, 130);
      x = node.x + node.nx * spread;
      y = node.y + node.ny * spread;
      tx = node.tx;
      ty = node.ty;
    } else {
      const nearest = findClosestSpineNode(x, y);
      if (nearest) {
        idx = nearest.idx;
        tx = nearest.node.tx;
        ty = nearest.node.ty;
      }
    }

    const life = rand(2.4, 4.6);
    return {
      spineIdx: idx,
      x,
      y,
      vx: customVx !== undefined ? customVx : tx * rand(36, 72) + rand(-14, 14),
      vy: customVy !== undefined ? customVy : ty * rand(28, 58) - rand(10, 24),
      size: rand(1.6, 3.6),
      alpha: rand(0.32, 0.74),
      flickerPhase: rand(0, Math.PI * 2),
      flickerSpeed: rand(4.0, 9.0),
      age: staggerAge && customX === undefined ? rand(0, life * 0.85) : 0,
      life
    };
  }

  function initPools() {
    const areaFactor = clamp((vw * vh) / (1360 * 840), 0.55, 1.15);
    const targetStars = Math.round((prefersReducedMotion ? 40 : 80) * clamp(docHeight / 2000, 0.8, 2.0));
    const targetOuter = Math.round((prefersReducedMotion ? 10 : 18) * areaFactor);
    const targetBgStreams = Math.round((prefersReducedMotion ? 22 : 48) * areaFactor);
    const targetFgWisps = Math.round((prefersReducedMotion ? 16 : 32) * areaFactor);
    const targetMotes = Math.round((prefersReducedMotion ? 10 : 26) * areaFactor);

    stars.length = 0;
    outerClouds.length = 0;
    bgStreams.length = 0;
    fgWisps.length = 0;
    ashMotes.length = 0;

    for (let i = 0; i < targetStars; i++) {
      stars.push(spawnStar());
    }
    for (let i = 0; i < targetOuter; i++) {
      outerClouds.push(spawnOuterCloud(true));
    }
    for (let i = 0; i < targetBgStreams; i++) {
      const p = spawnBgStream(true);
      if (p) bgStreams.push(p);
    }
    for (let i = 0; i < targetFgWisps; i++) {
      const p = spawnFgWisp(true);
      if (p) fgWisps.push(p);
    }
    for (let i = 0; i < targetMotes; i++) {
      const p = spawnAshMote(true);
      if (p) ashMotes.push(p);
    }
  }

  // ---------- Obstacle & Pointer Forces ----------
  function computeObstacleDeflection(x, y, vx, vy) {
    let fx = 0;
    let fy = 0;
    for (let i = 0; i < obstacles.length; i++) {
      const ob = obstacles[i];
      if (x < ob.left - 40 || x > ob.right + 40 || y < ob.top - 40 || y > ob.bottom + 40) {
        continue;
      }
      const dx = (x - ob.cx) / ob.rx;
      const dy = (y - ob.cy) / ob.ry;
      const d2 = dx * dx + dy * dy;
      if (d2 < 1.35 && d2 > 0.001) {
        const dist = Math.sqrt(d2);
        const push = (1.35 - dist) * 95 * ob.strength;
        const nx = dx / dist;
        const ny = dy / dist;
        const cross = nx * vy - ny * vx;
        const sign = cross >= 0 ? 1 : -1;
        fx += nx * push + -ny * sign * push * 0.78;
        fy += ny * push + nx * sign * push * 0.78;
      }
    }
    return { fx, fy };
  }

  function computeArtworkAttenuation(x, y) {
    let minFactor = 1;
    for (let i = 0; i < artworkMasks.length; i++) {
      const m = artworkMasks[i];
      if (x >= m.left && x <= m.right && y >= m.top && y <= m.bottom) {
        const edgeDist = Math.min(x - m.left, m.right - x, y - m.top, m.bottom - y);
        const fade = clamp(1 - edgeDist / 26, 0.14, 0.85);
        if (fade < minFactor) minFactor = fade;
      }
    }
    return minFactor;
  }

  function computePointerForce(x, y) {
    if (!pointer.active) return { fx: 0, fy: 0 };
    const dx = x - pointer.x;
    const dy = y - pointer.y;
    const dist = Math.hypot(dx, dy);
    const radius = 175;
    if (dist > radius || dist < 1) return { fx: 0, fy: 0 };

    const falloff = 1 - dist / radius;
    const nx = dx / dist;
    const ny = dy / dist;
    return {
      fx: nx * falloff * 120 + pointer.vx * falloff * 0.25 - ny * falloff * 44,
      fy: ny * falloff * 120 + pointer.vy * falloff * 0.25 + nx * falloff * 44
    };
  }

  function isNearViewport(y, margin = 340) {
    const sy = window.scrollY;
    return y >= sy - margin && y <= sy + vh + margin;
  }

  // ---------- Simulation Step ----------
  function stepFlowEntity(p, dt, useObstacles, usePointer, attractGain = 0.55) {
    const nearest = findClosestSpineNode(p.x, p.y, p.spineIdx);
    if (!nearest) return;
    p.spineIdx = nearest.idx;
    const node = nearest.node;

    const curl = sampleCurl(p.x, p.y, simTime);
    const targetX = node.x + node.nx * p.lateralOffset;
    const targetY = node.y + node.ny * p.lateralOffset;

    let ax = node.tx * p.speed + (targetX - p.x) * attractGain + curl.vx;
    let ay = node.ty * p.speed + (targetY - p.y) * attractGain + curl.vy;

    if (useObstacles) {
      const def = computeObstacleDeflection(p.x, p.y, p.vx, p.vy);
      ax += def.fx;
      ay += def.fy;
    }

    if (usePointer) {
      const pf = computePointerForce(p.x, p.y);
      ax += pf.fx;
      ay += pf.fy;
    }

    p.vx = lerp(p.vx, ax, clamp(dt * 3.6, 0, 1));
    p.vy = lerp(p.vy, ay, clamp(dt * 3.6, 0, 1));

    p.x += p.vx * dt;
    p.y += p.vy * dt;
  }

  function stepSimulation(dt) {
    const motionScale = prefersReducedMotion ? 0.42 : 1;
    const effDt = dt * motionScale;
    simTime += effDt;

    if (pointer.active && performance.now() - pointer.lastMoveAt > 240) {
      pointer.vx *= 0.9;
      pointer.vy *= 0.9;
      if (Math.hypot(pointer.vx, pointer.vy) < 4) pointer.active = false;
    }

    for (let i = 0; i < stars.length; i++) {
      stars[i].phase += stars[i].twinkleSpeed * effDt;
    }

    for (let i = 0; i < outerClouds.length; i++) {
      const n = outerClouds[i];
      n.age += effDt;
      const curl = sampleCurl(n.x * 0.65, n.y * 0.65, simTime * 0.8);
      n.vx = lerp(n.vx, curl.vx * 0.55, clamp(effDt * 1.8, 0, 1));
      n.vy = lerp(n.vy, curl.vy * 0.55 + 16, clamp(effDt * 1.8, 0, 1));
      n.x += n.vx * effDt;
      n.y += n.vy * effDt;
      n.rot = lerp(n.rot, Math.atan2(n.vy, n.vx), clamp(effDt * 0.8, 0, 1));

      if (n.age >= n.life || !isNearViewport(n.y, 560)) {
        outerClouds[i] = spawnOuterCloud(false);
      }
    }

    for (let i = 0; i < bgStreams.length; i++) {
      const c = bgStreams[i];
      c.age += effDt;
      stepFlowEntity(c, effDt, false, false, 0.55);
      c.rot = lerp(c.rot, Math.atan2(c.vy, c.vx), clamp(effDt * 3.0, 0, 1));

      if (c.age >= c.life || !isNearViewport(c.y, 440)) {
        const replacement = spawnBgStream(false);
        if (replacement) bgStreams[i] = replacement;
      }
    }

    for (let i = 0; i < fgWisps.length; i++) {
      const w = fgWisps[i];
      w.age += effDt;
      stepFlowEntity(w, effDt, true, true, 0.58);
      w.rot = lerp(w.rot, Math.atan2(w.vy, w.vx), clamp(effDt * 3.4, 0, 1));

      if (w.age >= w.life || !isNearViewport(w.y, 380)) {
        const replacement = spawnFgWisp(false);
        if (replacement) fgWisps[i] = replacement;
      }
    }

    for (let i = 0; i < ashMotes.length; i++) {
      const e = ashMotes[i];
      e.age += effDt;
      e.flickerPhase += e.flickerSpeed * effDt;

      const nearest = findClosestSpineNode(e.x, e.y, e.spineIdx);
      const curl = sampleCurl(e.x * 1.2, e.y * 1.2, simTime * 1.2);
      const def = computeObstacleDeflection(e.x, e.y, e.vx, e.vy);
      const pf = computePointerForce(e.x, e.y);

      let ax = curl.vx * 1.1 + def.fx * 1.1 + pf.fx * 1.4;
      let ay = curl.vy * 1.0 - 18 + def.fy * 1.1 + pf.fy * 1.4;

      if (nearest) {
        e.spineIdx = nearest.idx;
        ax += nearest.node.tx * 42;
        ay += nearest.node.ty * 42;
      }

      e.vx = lerp(e.vx, ax, clamp(effDt * 3.2, 0, 1));
      e.vy = lerp(e.vy, ay, clamp(effDt * 3.2, 0, 1));
      e.x += e.vx * effDt;
      e.y += e.vy * effDt;

      if (e.age >= e.life || !isNearViewport(e.y, 340)) {
        const replacement = spawnAshMote(false);
        if (replacement) ashMotes[i] = replacement;
      }
    }
  }

  // ---------- 3D Perspective Waveform Grid Mesh along S-Flow ----------
  function renderWaveformMesh(ctx, cullTop, cullBottom) {
    const n = uniformMeshSpine.length;
    if (n < 3) return;

    const cols = vw > 900 ? 13 : 9;
    const halfWidth = vw > 900 ? 195 : 112;
    const waveSpeedA = prefersReducedMotion ? 0.8 : 2.5;
    const waveSpeedB = prefersReducedMotion ? 1.2 : 3.9;
    const waveSpeedC = prefersReducedMotion ? 0.5 : 1.4;

    // Collect contiguous visible slice range with 2-node margin
    let iStart = -1;
    let iEnd = -1;
    for (let i = 0; i < n; i++) {
      const y = uniformMeshSpine[i].y;
      if (y >= cullTop - 90 && y <= cullBottom + 90) {
        if (iStart === -1) iStart = i;
        iEnd = i;
      }
    }
    if (iStart === -1 || iEnd - iStart < 2) return;

    const rows = iEnd - iStart + 1;
    const vxGrid = new Float32Array(rows * cols);
    const vyGrid = new Float32Array(rows * cols);
    const vzGrid = new Float32Array(rows * cols);

    for (let r = 0; r < rows; r++) {
      const pt = uniformMeshSpine[iStart + r];
      const s = pt.s;
      for (let c = 0; c < cols; c++) {
        const u = (c / (cols - 1)) * 2 - 1;
        const baseLat = u * halfWidth;
        const bx = pt.x + pt.nx * baseLat;
        const by = pt.y + pt.ny * baseLat * 0.44;

        const wA = Math.sin(s * 34 - simTime * waveSpeedA + u * 2.2);
        const wB = Math.cos(s * 58 - simTime * waveSpeedB - u * 3.1);
        const wC = Math.sin(s * 18 - simTime * waveSpeedC);

        let ptrLift = 0;
        if (pointer.active) {
          const dxp = bx - pointer.x;
          const dyp = by - pointer.y;
          const d2p = dxp * dxp + dyp * dyp;
          if (d2p < 36000) {
            const distP = Math.sqrt(d2p);
            ptrLift = Math.sin(distP * 0.055 - simTime * 8) * (1 - distP / 190) * 24;
          }
        }

        const env = 1 - u * u * 0.56;
        const z = (wA * 24 + wB * 12 + wC * 10 + ptrLift) * env;
        const idx = r * cols + c;
        vxGrid[idx] = bx + pt.nx * (z * 0.28);
        vyGrid[idx] = by - z * 0.92;
        vzGrid[idx] = z;
      }
    }

    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    // 1. Transverse 3D Grid Ribs (cross-sectional wave profiles)
    for (let r = 0; r < rows; r++) {
      const rowOffset = r * cols;
      let avgZ = 0;
      for (let c = 0; c < cols; c++) {
        avgZ += vzGrid[rowOffset + c];
      }
      avgZ /= cols;
      const crestBoost = clamp((avgZ + 22) / 48, 0, 1);

      ctx.beginPath();
      ctx.moveTo(vxGrid[rowOffset], vyGrid[rowOffset]);
      for (let c = 1; c < cols; c++) {
        ctx.lineTo(vxGrid[rowOffset + c], vyGrid[rowOffset + c]);
      }
      ctx.strokeStyle = `rgba(255, 255, 255, ${0.065 + crestBoost * 0.13})`;
      ctx.lineWidth = 0.75;
      ctx.stroke();
    }

    // 2. Longitudinal 3D Flow Curves (traveling along the S-movement curve)
    const centerCol = Math.floor(cols / 2);
    for (let c = 0; c < cols; c++) {
      const u = (c / (cols - 1)) * 2 - 1;
      const edgeFade = 1 - Math.abs(u) * 0.72;
      const isCenter = c === centerCol;

      ctx.beginPath();
      ctx.moveTo(vxGrid[c], vyGrid[c]);
      for (let r = 1; r < rows; r++) {
        ctx.lineTo(vxGrid[r * cols + c], vyGrid[r * cols + c]);
      }
      ctx.strokeStyle = isCenter
        ? "rgba(255, 255, 255, 0.34)"
        : `rgba(245, 245, 245, ${0.075 + edgeFade * 0.15})`;
      ctx.lineWidth = isCenter ? 1.25 : 0.82;
      ctx.stroke();
    }

    // 3. Crisp Wireframe Vertex Glints along 3D Wave Peaks
    ctx.fillStyle = "rgba(255, 255, 255, 0.42)";
    for (let r = 0; r < rows; r += 2) {
      const rowOffset = r * cols;
      for (let c = 1; c < cols - 1; c += 2) {
        const idx = rowOffset + c;
        if (vzGrid[idx] > 14) {
          ctx.fillRect(vxGrid[idx] - 0.9, vyGrid[idx] - 0.9, 1.8, 1.8);
        }
      }
    }
  }

  // ---------- Fast Matrix-Blitted Rendering ----------
  function lifeAlphaCurve(age, life) {
    const frac = clamp(age / Math.max(0.1, life), 0, 1);
    return Math.pow(Math.sin(frac * Math.PI), 0.55);
  }

  function drawRotatedSprite(ctx, sprite, x, y, w, h, rot, sx, sy, scaleX, scaleY) {
    const cos = Math.cos(rot);
    const sin = Math.sin(rot);
    ctx.setTransform(
      cos * scaleX,
      sin * scaleY,
      -sin * scaleX,
      cos * scaleY,
      (x - sx) * scaleX,
      (y - sy) * scaleY
    );
    ctx.drawImage(sprite, -w * 0.5, -h * 0.5, w, h);
  }

  function renderBackgroundMist() {
    const scaleX = vw > 0 ? bgCanvas.width / vw : BG_DPR;
    const scaleY = vh > 0 ? bgCanvas.height / vh : BG_DPR;
    bgCtx.setTransform(scaleX, 0, 0, scaleY, 0, 0);
    bgCtx.clearRect(0, 0, vw, vh);

    const sx = window.scrollX;
    const sy = window.scrollY;
    const cullTop = sy - 460;
    const cullBottom = sy + vh + 460;

    bgCtx.translate(-sx, -sy);

    // 0. Monochrome Star/Dust Field
    for (let i = 0; i < stars.length; i++) {
      const st = stars[i];
      if (st.y < cullTop || st.y > cullBottom) continue;
      const tw = 0.52 + 0.48 * Math.sin(st.phase);
      bgCtx.fillStyle = `${st.color} ${st.alpha * tw})`;
      bgCtx.beginPath();
      bgCtx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
      bgCtx.fill();
    }

    // 1. Monochrome Grunge W Emblem behind the smoke & 3D waveform mesh
    if (wPlacement && grungyWCanvas) {
      const wy = wPlacement.y;
      const ws = wPlacement.size;
      if (wy + ws * 0.6 >= cullTop && wy - ws * 0.6 <= cullBottom) {
        bgCtx.globalCompositeOperation = "screen";
        bgCtx.globalAlpha = 0.24;
        bgCtx.drawImage(
          sprites.fogBedGlow,
          wPlacement.x - ws * 0.72,
          wy - ws * 0.65,
          ws * 1.44,
          ws * 1.3
        );

        bgCtx.globalCompositeOperation = "source-over";
        bgCtx.globalAlpha = wPlacement.alpha;
        bgCtx.drawImage(grungyWCanvas, wPlacement.x - ws * 0.5, wy - ws * 0.5, ws, ws);
      }
    }

    // 2. Feathered Monochrome Fog Bed along the S-Spine
    if (sampledSpine.length > 1) {
      const fogR = vw > 900 ? 290 : 190;
      bgCtx.globalCompositeOperation = "source-over";
      for (let i = 0; i < sampledSpine.length; i += 2) {
        const pt = sampledSpine[i];
        if (pt.y < cullTop || pt.y > cullBottom) continue;
        bgCtx.globalAlpha = 0.28;
        bgCtx.drawImage(sprites.fogBedGlow, pt.x - fogR, pt.y - fogR, fogR * 2, fogR * 2);
      }
    }

    // 3. Smooth Ambient Outer-Void Monochrome Clouds
    for (let i = 0; i < outerClouds.length; i++) {
      const n = outerClouds[i];
      if (n.y < cullTop || n.y > cullBottom) continue;
      const alpha = n.baseAlpha * lifeAlphaCurve(n.age, n.life);
      if (alpha <= 0.004) continue;

      bgCtx.globalCompositeOperation = "source-over";
      bgCtx.globalAlpha = alpha;
      drawRotatedSprite(
        bgCtx,
        n.sprite,
        n.x,
        n.y,
        n.scale * n.stretchX,
        n.scale * n.stretchY,
        n.rot,
        sx,
        sy,
        scaleX,
        scaleY
      );
    }

    // 4. Thick Smooth Monochrome S-Channel Cloud Streams
    for (let i = 0; i < bgStreams.length; i++) {
      const c = bgStreams[i];
      if (c.y < cullTop || c.y > cullBottom) continue;
      const alpha = c.baseAlpha * lifeAlphaCurve(c.age, c.life);
      if (alpha <= 0.004) continue;

      bgCtx.globalCompositeOperation = "source-over";
      bgCtx.globalAlpha = alpha;
      drawRotatedSprite(
        bgCtx,
        c.sprite,
        c.x,
        c.y,
        c.scale * c.stretchX,
        c.scale * c.stretchY,
        c.rot,
        sx,
        sy,
        scaleX,
        scaleY
      );
    }

    // 5. 3D Waveform Grid Mesh representing the site's S-flow of movement
    bgCtx.setTransform(scaleX, 0, 0, scaleY, -sx * scaleX, -sy * scaleY);
    bgCtx.globalCompositeOperation = "screen";
    bgCtx.globalAlpha = 1;
    renderWaveformMesh(bgCtx, sy - 120, sy + vh + 120);

    bgCtx.globalAlpha = 1;
    bgCtx.globalCompositeOperation = "source-over";
  }

  function renderForegroundMist() {
    const scaleX = vw > 0 ? fgCanvas.width / vw : fgDpr;
    const scaleY = vh > 0 ? fgCanvas.height / vh : fgDpr;
    fgCtx.setTransform(scaleX, 0, 0, scaleY, 0, 0);
    fgCtx.clearRect(0, 0, vw, vh);

    const sx = window.scrollX;
    const sy = window.scrollY;
    const cullTop = sy - 260;
    const cullBottom = sy + vh + 260;

    // 1. Thick Smooth Foreground Cloud Veils gliding over W, Mesh & UI Edges
    for (let i = 0; i < fgWisps.length; i++) {
      const w = fgWisps[i];
      if (w.y < cullTop || w.y > cullBottom) continue;

      const fade = lifeAlphaCurve(w.age, w.life);
      const artMask = computeArtworkAttenuation(w.x, w.y);
      const alpha = w.baseAlpha * fade * artMask;
      if (alpha <= 0.004) continue;

      fgCtx.globalCompositeOperation = "source-over";
      fgCtx.globalAlpha = alpha;
      drawRotatedSprite(
        fgCtx,
        w.sprite,
        w.x,
        w.y,
        w.scale * w.stretchX,
        w.scale * w.stretchY,
        w.rot,
        sx,
        sy,
        scaleX,
        scaleY
      );
    }

    // 2. Monochrome Ash & Spark Motes
    fgCtx.setTransform(scaleX, 0, 0, scaleY, -sx * scaleX, -sy * scaleY);
    fgCtx.globalCompositeOperation = "screen";
    for (let i = 0; i < ashMotes.length; i++) {
      const e = ashMotes[i];
      if (e.y < cullTop || e.y > cullBottom) continue;

      const fade = lifeAlphaCurve(e.age, e.life);
      const flicker = 0.62 + 0.38 * Math.sin(e.flickerPhase);
      const artMask = computeArtworkAttenuation(e.x, e.y);
      const alpha = e.alpha * fade * flicker * (0.35 + 0.65 * artMask);
      if (alpha <= 0.01) continue;

      fgCtx.globalAlpha = alpha;
      fgCtx.drawImage(
        sprites.ashSpark,
        e.x - e.size,
        e.y - e.size,
        e.size * 2,
        e.size * 2
      );
    }

    fgCtx.globalAlpha = 1;
    fgCtx.globalCompositeOperation = "source-over";
  }

  // ---------- Resize, Observers & Pointer Events ----------
  function resizeCanvases() {
    const rect = fgCanvas.getBoundingClientRect();
    vw = rect.width || document.documentElement.clientWidth || window.innerWidth;
    vh = rect.height || document.documentElement.clientHeight || window.innerHeight;
    fgDpr = Math.min(window.devicePixelRatio || 1, FG_DPR_CAP);

    bgCanvas.width = Math.max(1, Math.round(vw * BG_DPR));
    bgCanvas.height = Math.max(1, Math.round(vh * BG_DPR));
    fgCanvas.width = Math.max(1, Math.round(vw * fgDpr));
    fgCanvas.height = Math.max(1, Math.round(vh * fgDpr));

    layoutDirty = true;
  }

  function markLayoutDirty() {
    layoutDirty = true;
  }

  function handlePointerMove(e) {
    const now = performance.now();
    const px = e.clientX + window.scrollX;
    const py = e.clientY + window.scrollY;
    const dt = Math.max(0.016, (now - pointer.lastMoveAt) / 1000);

    if (pointer.lastMoveAt > 0) {
      pointer.vx = clamp((px - pointer.x) / dt, -520, 520);
      pointer.vy = clamp((py - pointer.y) / dt, -520, 520);
    }

    pointer.x = px;
    pointer.y = py;
    pointer.active = true;
    pointer.lastMoveAt = now;

    if (!prefersReducedMotion && Math.hypot(pointer.vx, pointer.vy) > 190 && Math.random() < 0.18) {
      const idx = Math.floor(Math.random() * ashMotes.length);
      if (ashMotes[idx]) {
        const spark = spawnAshMote(
          false,
          px + rand(-14, 14),
          py + rand(-14, 14),
          pointer.vx * 0.22 + rand(-22, 22),
          pointer.vy * 0.22 - rand(12, 32)
        );
        if (spark) ashMotes[idx] = spark;
      }
    }
  }

  window.addEventListener("resize", resizeCanvases);
  window.addEventListener("pointermove", handlePointerMove, { passive: true });
  document.addEventListener("transitionend", markLayoutDirty, { passive: true });

  if (typeof MutationObserver !== "undefined") {
    const mo = new MutationObserver(markLayoutDirty);
    [
      document.getElementById("gallery"),
      document.getElementById("request"),
      document.querySelector(".fs-wizard-form")
    ].forEach(el => {
      if (!el) return;
      mo.observe(el, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ["hidden"]
      });
    });
  }

  if (typeof ResizeObserver !== "undefined") {
    const ro = new ResizeObserver(entries => {
      for (let i = 0; i < entries.length; i++) {
        if (entries[i].target === fgCanvas) {
          resizeCanvases();
        }
      }
      markLayoutDirty();
    });
    ro.observe(document.body);
    ro.observe(fgCanvas);
  }

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(markLayoutDirty).catch(() => {});
  }

  const lightboxEl = document.getElementById("lightbox");

  function tick(now) {
    requestAnimationFrame(tick);

    if (document.hidden) {
      lastTime = now;
      return;
    }

    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;

    if (lightboxEl && !lightboxEl.hidden) {
      const sx = vw > 0 ? fgCanvas.width / vw : fgDpr;
      const sy = vh > 0 ? fgCanvas.height / vh : fgDpr;
      fgCtx.setTransform(sx, 0, 0, sy, 0, 0);
      fgCtx.clearRect(0, 0, vw, vh);
      return;
    }

    if (layoutDirty) {
      syncSFlowLayout();
      if (!bgStreams.length) initPools();
    }

    stepSimulation(dt);
    renderBackgroundMist();
    renderForegroundMist();
  }

  resizeCanvases();
  syncSFlowLayout();
  initPools();
  requestAnimationFrame(tick);
})();

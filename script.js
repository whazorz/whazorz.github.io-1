(() => {
  "use strict";

  const CONTACT_EMAIL = "whazorz.design@gmail.com";
  const IMAGES_DIR = "images";
  const IMAGE_EXT_RE = /\.(png|jpe?g|webp|gif|avif|svg|bmp|jfif|tiff?)$/i;

  // Fallback list used only when directory listing and GitHub API are unavailable (e.g., file:// or offline)
  const FALLBACK_IMAGE_FILES = [
    "logo1.jpg",
    "logo2.png",
    "logo3.jpg",
    "logo4.jpg",
    "logo5.jpg",
    "poster13.jpg",
    "poster14.jpg",
    "poster15.png",
    "poster16.jpg",
    "profile2.jpg",
    "profile3.jpg"
  ];

  // Curated showcase metadata for portfolio works (new images in images/ still auto-load cleanly)
  const WORK_CATALOG = {
    "poster13.jpg": {
      title: "Etheral — Case à Chocs",
      category: "Poster / Event Key Visual",
      group: "poster",
      best: true,
      order: 1
    },
    "poster14.jpg": {
      title: "Etheral — Chrome Horizon",
      category: "3D Visual & Poster",
      group: "poster",
      best: true,
      order: 2
    },
    "poster15.png": {
      title: "Endo Skeleton — Etap 6",
      category: "3D Chrome Typography Poster",
      group: "poster",
      best: true,
      order: 3
    },
    "poster16.jpg": {
      title: "bNTGO — Iridescent Edition",
      category: "Illustration & Poster",
      group: "poster",
      best: true,
      order: 4
    },
    "profile2.jpg": {
      title: "Ice Anchor — Chrome Relief",
      category: "3D Visual Artwork",
      group: "brand",
      best: true,
      order: 5
    },
    "logo1.jpg": {
      title: "Horrrribles — Crimson Crest",
      category: "Brand Emblem & Texture",
      group: "brand",
      best: true,
      order: 6
    },
    "logo2.png": {
      title: "Aiggy — Liquid Sphere",
      category: "3D Brand Mark",
      group: "brand",
      best: false,
      order: 7
    },
    "profile3.jpg": {
      title: "Fracture — Radial Geometry",
      category: "Geometric Identity",
      group: "brand",
      best: false,
      order: 8
    },
    "logo5.jpg": {
      title: "Xerozen (XZ)",
      category: "Brand Mark",
      group: "brand",
      best: false,
      order: 9
    },
    "logo3.jpg": {
      title: "Monogram S",
      category: "Minimal Brand Mark",
      group: "brand",
      best: false,
      order: 10
    },
    "logo4.jpg": {
      title: "Monogram YP",
      category: "Minimal Brand Mark",
      group: "brand",
      best: false,
      order: 11
    }
  };

  const TYPE_METADATA = {
    poster: { label: "Poster / Flyer", typical: "€20 – €50", defaultBudget: "25 - 50" },
    logo: { label: "Logo / Brand Mark", typical: "€35 – €90", defaultBudget: "50 - 100" },
    banner: { label: "Banner / Visual Art", typical: "€10 – €25", defaultBudget: "15 - 25" },
    custom: { label: "Custom Pack", typical: "€100+", defaultBudget: "100+" },
    artist: {
      label: "Artist's Choice (Whazorz Recommends Format)",
      typical: "Open — Whazorz recommends format & rate",
      defaultBudget: "artist"
    }
  };

  const DIRECTION_METADATA = {
    "Direct with You": {
      hint: "Direct specs, concrete feedback & exact instructions",
      placeholder:
        "Describe exact requirements: format/dimensions, text or dates, color rules, layout priorities, and direct instructions."
    },
    "In Abstract": {
      hint: "Open mood, raw feeling & experimental artistic freedom",
      placeholder:
        "Share a mood, song/track, raw words, atmosphere, or let me interpret what moves people into an abstract visual..."
    },
    "Artist's Choice": {
      hint: "Whazorz decides between direct specs & abstract freedom",
      placeholder:
        "Optional: leave direction wide open or drop any constraints — Whazorz chooses the creative approach."
    }
  };

  const PAGE_TITLES = {
    1: "Identity",
    2: "Visual Flow",
    3: "What Moves",
    4: "Anatomy",
    5: "Send Brief"
  };

  const STYLE_FLOW_PRESETS = [
    {
      id: "wireframe-pulse",
      badge: "GRID FLOW",
      flowName: "Wireframe Pulse Flow",
      flowMove: "Hypnotic terrain grid depth & underground club rhythm",
      shortMove: "Hypnotic terrain depth & club rhythm",
      file: "poster13.jpg"
    },
    {
      id: "liquid-chrome",
      badge: "BIO-CHROME",
      flowName: "Liquid Chrome Fracture",
      flowMove: "Sculptural molten metal & razor vector momentum",
      shortMove: "Sculptural metal & razor momentum",
      file: "poster15.png"
    },
    {
      id: "monolith-drift",
      badge: "HORIZON",
      flowName: "Monolith Horizon Drift",
      flowMove: "Dystopian vastness & chrome silhouette gravity",
      shortMove: "Dystopian scale & chrome gravity",
      file: "poster14.jpg"
    },
    {
      id: "iridescent-slash",
      badge: "REFRACTION",
      flowName: "Iridescent Slash Motion",
      flowMove: "Sharp diagonal tension cutting through fluid color refraction",
      shortMove: "Diagonal cut & prism tension",
      file: "poster16.jpg"
    },
    {
      id: "glacial-surge",
      badge: "RELIEF",
      flowName: "Glacial Steel Surge",
      flowMove: "Frosted metallic coils & raw atmospheric impact",
      shortMove: "Frosted coils & tactile relief punch",
      file: "profile2.jpg"
    },
    {
      id: "nocturnal-sigil",
      badge: "SIGIL GRIT",
      flowName: "Nocturnal Sigil Grit",
      flowMove: "Raw jagged emblem emerging with underground edge",
      shortMove: "Jagged emblem & dark texture edge",
      file: "logo1.jpg"
    },
    {
      id: "radial-vortex",
      badge: "GEOMETRY",
      flowName: "Radial Kinetic Vortex",
      flowMove: "Concentric fractured rings radiating pulsing geometric motion",
      shortMove: "Optical rings & pulsing balance",
      file: "profile3.jpg"
    },
    {
      id: "glossy-flux",
      badge: "MOLTEN GLOSS",
      flowName: "Glossy Sphere Flux",
      flowMove: "Molten liquid sphere shedding chrome mass & pure focus",
      shortMove: "Molten specular weight & clarity",
      file: "logo2.png"
    }
  ];

  // DOM References
  const bestWorksBlock = document.getElementById("best-works-block");
  const bestWorksGrid = document.getElementById("best-works-grid");
  const bestWorksCountEl = document.getElementById("best-works-count");
  const archiveWorksBlock = document.getElementById("archive-works-block");
  const archiveRuleLabel = document.getElementById("archive-rule-label");
  const galleryGrid = document.getElementById("portfolio-gallery");
  const galleryCountEl = document.getElementById("gallery-count");
  const filterTabs = document.querySelectorAll("#gallery-filters .choice-pill");
  const filterCountEls = document.querySelectorAll("#gallery-filters .filter-count");

  const lightbox = document.getElementById("lightbox");
  const lightboxBackdrop = document.getElementById("lightbox-backdrop");
  const lightboxImg = document.getElementById("lightbox-img");
  const lightboxIndex = document.getElementById("lightbox-index");
  const lightboxTitle = document.getElementById("lightbox-title");
  const lbPrev = document.getElementById("lb-prev");
  const lbNext = document.getElementById("lb-next");
  const lbClose = document.getElementById("lb-close");
  const lbRequest = document.getElementById("lb-request");

  const styleFlowGrid = document.getElementById("style-flow-grid");
  let styleFlowCards = [];
  const styleFlowStatus = document.getElementById("style-flow-status");
  const styleFlowStatusText = document.getElementById("style-flow-status-text");
  const styleGotopageBtn = document.getElementById("style-gotopage-btn");
  const jumpToSmolderBtn = document.getElementById("jump-to-smolder-btn");
  const openFullscreenFormBtn = document.getElementById("open-fullscreen-form-btn");
  const launchPageLinks = document.querySelectorAll(".launch-page-link");
  const launchActiveFlowEl = document.getElementById("launch-active-flow");
  const launchFlowImgEl = document.getElementById("launch-flow-img");
  const launchFlowNameEl = document.getElementById("launch-flow-name");

  const selectedStyleChip = document.getElementById("selected-style-chip");
  const selectedStyleImg = document.getElementById("selected-style-img");
  const selectedStyleNameEl = document.getElementById("selected-style-name");
  const selectedStyleMoveEl = document.getElementById("selected-style-move");
  const clearStyleBtn = document.getElementById("clear-style-btn");
  const flowArtistBtn = document.getElementById("flow-artist-btn");
  const designFlowInput = document.getElementById("design-flow");
  const selectedStyleFileInput = document.getElementById("selected-style-file");

  const wizardPageBadge = document.getElementById("wizard-page-badge");
  const wizardProgressFill = document.getElementById("wizard-progress-fill");
  const gotopageTabs = document.querySelectorAll("#wizard-gotopage-nav .gotopage-tab");
  const wizardPages = document.querySelectorAll("#contact-form .wizard-page");
  const fsPrevBtn = document.getElementById("fs-prev-btn");
  const fsNextBtn = document.getElementById("fs-next-btn");
  const liveFlowBadge = document.getElementById("live-flow-badge");
  const liveApproachBadge = document.getElementById("live-approach-badge");

  const directionPills = document.querySelectorAll("#direction-pills .approach-pill");
  const briefDirectionInput = document.getElementById("brief-direction");
  const directionHint = document.getElementById("direction-hint");

  const moveImpulsePills = document.querySelectorAll("#move-impulse-pills .interview-card");
  const moveImpulseInput = document.getElementById("move-impulse-input");
  const impulseHint = document.getElementById("impulse-hint");
  const moveRhythmPills = document.querySelectorAll("#move-rhythm-pills .choice-pill");
  const moveRhythmInput = document.getElementById("move-rhythm-input");
  const rhythmHint = document.getElementById("rhythm-hint");
  const intensityControlBox = document.getElementById("intensity-control-box");
  const moveIntensityInput = document.getElementById("move-intensity");
  const intensityReadout = document.getElementById("intensity-readout");
  const intensityArtistBtn = document.getElementById("intensity-artist-btn");
  const sensorySeedInput = document.getElementById("sensory-seed");

  const anatomyMaterialPills = document.querySelectorAll("#anatomy-materials .choice-pill");
  const materialsHint = document.getElementById("materials-hint");
  const anatomyLeadPills = document.querySelectorAll("#anatomy-hierarchy .choice-pill");
  const anatomyLeadInput = document.getElementById("anatomy-lead-input");

  const dossierIdentityEl = document.getElementById("dossier-identity");
  const dossierFlowEl = document.getElementById("dossier-flow");
  const dossierMoveEl = document.getElementById("dossier-move");
  const dossierAnatomyEl = document.getElementById("dossier-anatomy");
  const anatomyNarrativeEl = document.getElementById("anatomy-narrative");

  const rateItems = document.querySelectorAll(".rate-item");
  const typePills = document.querySelectorAll("#type-pills .choice-pill");
  const budgetPills = document.querySelectorAll("#budget-pills .choice-pill");
  const designTypeInput = document.getElementById("design-type");
  const customBudgetInput = document.getElementById("custom-budget");
  const liveBudgetBadge = document.getElementById("live-budget-badge");
  const rateHint = document.getElementById("rate-hint");

  const contactForm = document.getElementById("contact-form");
  const clientNameInput = document.getElementById("client-name");
  const clientEmailInput = document.getElementById("client-email");
  const projectBriefInput = document.getElementById("project-brief");
  const formFeedback = document.getElementById("form-feedback");
  const formErrorBanner = document.getElementById("form-error-banner");
  const copyEmailBtn = document.getElementById("copy-email-btn");

  let galleryItems = [];
  let visibleItems = [];
  let activeFilter = "all";
  let currentColCount = getColumnCount();
  let currentBestColCount = getBestColumnCount();
  let lightboxPos = 0;
  let currentFormPage = 1;
  const visitedPages = new Set([1]);
  let selectedMaterials = ["Liquid Chrome Metal", "Smoke & Glow Haze"];
  let isArtistFlow = false;
  let isArtistIntensity = false;

  // ---------- Folder Discovery & Image Loading ----------
  function getColumnCount() {
    const w = window.innerWidth;
    if (w <= 480) return 1;
    if (w <= 760) return 2;
    if (w <= 1100) return 3;
    return 4;
  }

  function getBestColumnCount() {
    const w = window.innerWidth;
    if (w <= 480) return 1;
    if (w <= 900) return 2;
    return 3;
  }

  function enrichWorkMeta(relPath) {
    const leaf = relPath.split("/").pop() || relPath;
    const known = WORK_CATALOG[relPath] || WORK_CATALOG[leaf];
    if (known) {
      return { ...known };
    }
    const isPoster = /poster|flyer/i.test(leaf);
    const isProfile = /profile|banner/i.test(leaf);
    const cleanTitle = leaf
      .replace(/\.[^.]+$/, "")
      .replace(/[-_]+/g, " ")
      .replace(/\b\w/g, c => c.toUpperCase());
    return {
      title: cleanTitle,
      category: isPoster ? "Poster Design" : isProfile ? "Visual Artwork" : "Brand Mark",
      group: isPoster ? "poster" : "brand",
      best: false,
      order: 99
    };
  }

  function safeDecode(str) {
    try {
      return decodeURIComponent(str);
    } catch {
      return str;
    }
  }

  function buildImageSrc(relPath) {
    const encoded = relPath
      .split("/")
      .filter(Boolean)
      .map(encodeURIComponent)
      .join("/");
    return `${IMAGES_DIR}/${encoded}`;
  }

  async function listFromLocalDirectory(subPath = "", visited = new Set()) {
    const cleanSub = subPath.replace(/^\/+/, "");
    if (visited.has(cleanSub)) return [];
    visited.add(cleanSub);

    const dirUrl = cleanSub ? `${IMAGES_DIR}/${cleanSub}` : `${IMAGES_DIR}/`;

    try {
      const res = await fetch(dirUrl, { cache: "no-store" });
      if (!res.ok) return cleanSub ? [] : null;
      const contentType = res.headers.get("content-type") || "";
      if (!contentType.includes("text/html")) return cleanSub ? [] : null;

      const html = await res.text();
      const doc = new DOMParser().parseFromString(html, "text/html");
      const anchors = Array.from(doc.querySelectorAll("a[href]"));
      const files = [];
      const subDirs = [];

      anchors.forEach(a => {
        const rawHref = (a.getAttribute("href") || "").trim();
        if (!rawHref || rawHref.startsWith("?") || rawHref.startsWith("#")) return;
        if (rawHref === "../" || rawHref === "./" || rawHref === "/") return;

        const cleanHref = rawHref.split("?")[0].split("#")[0];
        if (!cleanHref) return;

        // Ignore links climbing outside /images/
        if (cleanHref.startsWith("/") && !cleanHref.startsWith(`/${IMAGES_DIR}/`)) return;
        if (cleanHref.includes("..")) return;

        const isDir = cleanHref.endsWith("/");
        let relName = cleanHref;

        if (relName.startsWith(`/${IMAGES_DIR}/`)) {
          relName = relName.slice(IMAGES_DIR.length + 2);
        } else {
          const leaf = relName.split("/").filter(Boolean).pop() || "";
          relName = cleanSub ? `${cleanSub}${leaf}${isDir ? "/" : ""}` : `${leaf}${isDir ? "/" : ""}`;
        }

        relName = safeDecode(relName).replace(/^\/+/, "");
        if (!relName) return;

        if (isDir) {
          const normalizedDir = relName.endsWith("/") ? relName : `${relName}/`;
          if (!visited.has(normalizedDir)) subDirs.push(normalizedDir);
        } else if (IMAGE_EXT_RE.test(relName) && !files.includes(relName)) {
          files.push(relName);
        }
      });

      if (subDirs.length) {
        const nestedLists = await Promise.all(
          subDirs.map(dir => listFromLocalDirectory(dir, visited))
        );
        nestedLists.forEach(list => {
          if (Array.isArray(list)) {
            list.forEach(item => {
              if (!files.includes(item)) files.push(item);
            });
          }
        });
      }

      return files;
    } catch {
      return cleanSub ? [] : null;
    }
  }

  async function listFromGitHubRepo() {
    if (!location.protocol.startsWith("http")) return null;
    try {
      const host = location.hostname.toLowerCase();
      let owner = "whazorz";
      let repo = "whazorz.github.io";

      if (host.endsWith(".github.io")) {
        owner = host.split(".")[0] || owner;
        const seg = location.pathname.split("/").filter(Boolean)[0];
        repo = seg && !seg.includes(".") ? seg : `${owner}.github.io`;
      }

      const treeUrl = `https://api.github.com/repos/${owner}/${repo}/git/trees/HEAD?recursive=1`;
      const res = await fetch(treeUrl, {
        headers: { Accept: "application/vnd.github+json" },
        cache: "no-store"
      });
      if (!res.ok) return null;

      const data = await res.json();
      if (!data || !Array.isArray(data.tree)) return null;

      const prefix = `${IMAGES_DIR}/`;
      return data.tree
        .filter(
          entry =>
            entry.type === "blob" &&
            typeof entry.path === "string" &&
            entry.path.startsWith(prefix) &&
            IMAGE_EXT_RE.test(entry.path)
        )
        .map(entry => entry.path.slice(prefix.length));
    } catch {
      return null;
    }
  }

  async function discoverFolderFilenames() {
    // 1. Live directory listing (Python http.server, Live Server, Apache/Nginx autoindex), including subfolders
    const dirFiles = await listFromLocalDirectory();
    if (dirFiles !== null) return dirFiles;

    // 2. GitHub Pages repository recursive folder listing
    const ghFiles = await listFromGitHubRepo();
    if (ghFiles !== null) return ghFiles;

    // 3. Offline / file:// fallback (each candidate still validated by image load)
    return FALLBACK_IMAGE_FILES;
  }

  function probeImage(relPath) {
    return new Promise(resolve => {
      const src = buildImageSrc(relPath);
      const img = new Image();
      img.onload = () => {
        if (img.naturalWidth > 0 && img.naturalHeight > 0) {
          resolve({
            file: relPath,
            src,
            ratio: img.naturalHeight / img.naturalWidth,
            ...enrichWorkMeta(relPath)
          });
        } else {
          resolve(null);
        }
      };
      img.onerror = () => resolve(null);
      img.src = src;
    });
  }

  function createGalleryCard(item, visibleIdx, isFeatured) {
    const figure = document.createElement("figure");
    figure.className = isFeatured ? "gallery-card is-featured" : "gallery-card";
    figure.tabIndex = 0;
    figure.setAttribute("role", "button");
    figure.setAttribute("aria-label", `Preview ${item.title} (${item.category})`);

    const thumb = document.createElement("div");
    thumb.className = "gallery-thumb";
    thumb.style.aspectRatio = `1 / ${item.ratio}`;

    const img = document.createElement("img");
    img.src = item.src;
    img.alt = `${item.title} — ${item.category}`;
    img.decoding = "async";
    img.addEventListener("error", () => {
      galleryItems = galleryItems.filter(entry => entry.file !== item.file);
      renderGallery();
    });

    thumb.appendChild(img);
    figure.appendChild(thumb);

    if (isFeatured) {
      const caption = document.createElement("figcaption");
      caption.className = "featured-caption";

      const topRow = document.createElement("div");
      topRow.className = "featured-caption-top";

      const titleEl = document.createElement("strong");
      titleEl.className = "featured-title";
      titleEl.textContent = item.title;

      const badgeEl = document.createElement("span");
      badgeEl.className = "featured-badge";
      badgeEl.textContent = "BEST WORK";

      topRow.appendChild(titleEl);
      topRow.appendChild(badgeEl);

      const metaRow = document.createElement("div");
      metaRow.className = "featured-caption-meta";

      const catEl = document.createElement("span");
      catEl.textContent = item.category;

      const zoomEl = document.createElement("span");
      zoomEl.className = "featured-view";
      zoomEl.innerHTML = "View &nearr;";

      metaRow.appendChild(catEl);
      metaRow.appendChild(zoomEl);

      caption.appendChild(topRow);
      caption.appendChild(metaRow);
      figure.appendChild(caption);
    } else {
      const overlay = document.createElement("div");
      overlay.className = "gallery-overlay";

      const titleTag = document.createElement("span");
      titleTag.className = "gallery-card-title";
      titleTag.textContent = item.title;

      const zoomTag = document.createElement("span");
      zoomTag.className = "gallery-card-zoom";
      zoomTag.innerHTML = "View &nearr;";

      overlay.appendChild(titleTag);
      overlay.appendChild(zoomTag);
      figure.appendChild(overlay);
    }

    const openHandler = () => openLightbox(visibleIdx);
    figure.addEventListener("click", openHandler);
    figure.addEventListener("keydown", e => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        openHandler();
      }
    });

    return figure;
  }

  function renderMasonryInto(container, items, colCount, startVisibleIdx, featuredFn) {
    if (!container) return;
    container.innerHTML = "";

    const columns = [];
    const colHeights = new Array(colCount).fill(0);

    for (let c = 0; c < colCount; c++) {
      const col = document.createElement("div");
      col.className = "masonry-column";
      columns.push(col);
      container.appendChild(col);
    }

    items.forEach((item, idx) => {
      let shortestIdx = 0;
      for (let c = 1; c < colCount; c++) {
        if (colHeights[c] < colHeights[shortestIdx]) {
          shortestIdx = c;
        }
      }
      const isFeatured = featuredFn(item);
      const card = createGalleryCard(item, startVisibleIdx + idx, isFeatured);
      columns[shortestIdx].appendChild(card);
      colHeights[shortestIdx] += item.ratio + (isFeatured ? 0.24 : 0.08);
    });
  }

  function updateFilterCounts() {
    const counts = {
      all: galleryItems.length,
      best: galleryItems.filter(i => i.best).length,
      poster: galleryItems.filter(i => i.group === "poster").length,
      brand: galleryItems.filter(i => i.group === "brand").length
    };
    filterCountEls.forEach(el => {
      const key = el.dataset.countFor;
      if (key && typeof counts[key] === "number") {
        el.textContent = `(${counts[key]})`;
      }
    });
  }

  function renderGallery() {
    if (!galleryGrid) return;
    currentColCount = getColumnCount();
    currentBestColCount = getBestColumnCount();

    updateFilterCounts();

    const sortWorks = (a, b) =>
      a.order - b.order || a.file.localeCompare(b.file, undefined, { numeric: true, sensitivity: "base" });

    const bestItems = galleryItems.filter(i => i.best).sort(sortWorks);
    const otherItems = galleryItems.filter(i => !i.best).sort(sortWorks);

    if (!galleryItems.length) {
      if (bestWorksBlock) bestWorksBlock.hidden = true;
      if (archiveWorksBlock) archiveWorksBlock.hidden = false;
      if (galleryCountEl) galleryCountEl.textContent = "0 WORKS";
      galleryGrid.innerHTML = `<div class="gallery-empty">No images loaded in <code>images/</code>.</div>`;
      visibleItems = [];
      return;
    }

    if (activeFilter === "all") {
      const hasBest = bestItems.length > 0;
      if (bestWorksBlock) bestWorksBlock.hidden = !hasBest;
      if (bestWorksCountEl) {
        bestWorksCountEl.textContent = bestItems.length === 1 ? "1 FEATURED WORK" : `${bestItems.length} FEATURED WORKS`;
      }
      if (hasBest && bestWorksGrid) {
        renderMasonryInto(bestWorksGrid, bestItems, currentBestColCount, 0, () => true);
      }

      const hasOther = otherItems.length > 0;
      if (archiveWorksBlock) archiveWorksBlock.hidden = !hasOther;
      if (archiveRuleLabel) archiveRuleLabel.textContent = "MORE SELECTED WORKS";
      if (galleryCountEl) {
        galleryCountEl.textContent = otherItems.length === 1 ? "1 WORK" : `${otherItems.length} WORKS`;
      }
      if (hasOther) {
        renderMasonryInto(galleryGrid, otherItems, currentColCount, bestItems.length, () => false);
      }

      visibleItems = [...bestItems, ...otherItems];
      return;
    }

    if (activeFilter === "best") {
      if (bestWorksBlock) bestWorksBlock.hidden = false;
      if (archiveWorksBlock) archiveWorksBlock.hidden = true;
      if (bestWorksCountEl) {
        bestWorksCountEl.textContent = bestItems.length === 1 ? "1 FEATURED WORK" : `${bestItems.length} FEATURED WORKS`;
      }
      if (bestWorksGrid) {
        renderMasonryInto(bestWorksGrid, bestItems, currentBestColCount, 0, () => true);
      }
      visibleItems = [...bestItems];
      return;
    }

    const filtered = galleryItems.filter(i => i.group === activeFilter).sort(sortWorks);
    if (bestWorksBlock) bestWorksBlock.hidden = true;
    if (archiveWorksBlock) archiveWorksBlock.hidden = false;
    if (archiveRuleLabel) {
      archiveRuleLabel.textContent =
        activeFilter === "poster" ? "POSTERS & EVENT KEY VISUALS" : "LOGOS, EMBLEMS & 3D VISUALS";
    }
    if (galleryCountEl) {
      galleryCountEl.textContent = filtered.length === 1 ? "1 WORK" : `${filtered.length} WORKS`;
    }
    renderMasonryInto(galleryGrid, filtered, currentColCount, 0, item => item.best);
    visibleItems = [...filtered];
  }

  filterTabs.forEach(tab => {
    tab.addEventListener("click", () => {
      const nextFilter = tab.dataset.filter || "all";
      if (nextFilter === activeFilter) return;
      activeFilter = nextFilter;
      filterTabs.forEach(btn => {
        const active = btn.dataset.filter === activeFilter;
        btn.classList.toggle("active", active);
        btn.setAttribute("aria-selected", String(active));
      });
      renderGallery();
    });
  });

  async function initGalleryFromFolder() {
    if (!galleryGrid && !bestWorksGrid) return;
    const candidates = await discoverFolderFilenames();
    const uniqueSorted = [...new Set(candidates)].sort((a, b) =>
      a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" })
    );

    if (!uniqueSorted.length) {
      galleryItems = [];
      renderGallery();
      return;
    }

    const loaded = [];
    let renderScheduled = null;
    let remaining = uniqueSorted.length;

    const flushRender = () => {
      renderScheduled = null;
      galleryItems = [...loaded];
      renderGallery();
      if (bestWorksCountEl && remaining > 0) {
        bestWorksCountEl.textContent = `${galleryItems.filter(i => i.best).length} FEATURED · LOADING…`;
      }
    };

    await Promise.all(
      uniqueSorted.map(relPath =>
        probeImage(relPath).then(result => {
          remaining -= 1;
          if (result) loaded.push(result);
          if (remaining === 0) {
            if (renderScheduled) clearTimeout(renderScheduled);
            flushRender();
          } else if (!renderScheduled && loaded.length > 0) {
            renderScheduled = setTimeout(flushRender, 160);
          }
        })
      )
    );
  }

  window.addEventListener("resize", () => {
    const nextCount = getColumnCount();
    const nextBestCount = getBestColumnCount();
    if (nextCount !== currentColCount || nextBestCount !== currentBestColCount) {
      renderGallery();
    }
  });

  // ---------- Lightbox ----------
  function updateLightboxView() {
    const item = visibleItems[lightboxPos];
    if (!item) return;
    const total = String(visibleItems.length).padStart(2, "0");
    const pos = String(lightboxPos + 1).padStart(2, "0");

    lightboxImg.src = item.src;
    lightboxImg.alt = `${item.title} — ${item.category}`;
    lightboxIndex.textContent = `${pos} / ${total}`;
    if (lightboxTitle) {
      lightboxTitle.textContent = `${item.title} · ${item.category}`;
    }
  }

  function openLightbox(index) {
    if (!lightbox || !visibleItems.length) return;
    lightboxPos = (index + visibleItems.length) % visibleItems.length;
    updateLightboxView();
    lightbox.hidden = false;
    document.body.style.overflow = "hidden";
    lbClose.focus();
  }

  function closeLightbox() {
    if (!lightbox || lightbox.hidden) return;
    lightbox.hidden = true;
    lightboxImg.src = "";
    document.body.style.overflow = "";
  }

  function stepLightbox(delta) {
    if (!visibleItems.length) return;
    lightboxPos = (lightboxPos + delta + visibleItems.length) % visibleItems.length;
    updateLightboxView();
  }

  lbPrev?.addEventListener("click", () => stepLightbox(-1));
  lbNext?.addEventListener("click", () => stepLightbox(1));
  lbClose?.addEventListener("click", closeLightbox);
  lightboxBackdrop?.addEventListener("click", closeLightbox);

  document.addEventListener("keydown", e => {
    if (!lightbox || lightbox.hidden) return;
    if (e.key === "Escape") closeLightbox();
    if (e.key === "ArrowLeft") stepLightbox(-1);
    if (e.key === "ArrowRight") stepLightbox(1);
  });

  lbRequest?.addEventListener("click", () => {
    const item = visibleItems[lightboxPos];
    closeLightbox();
    if (!item) {
      window.location.href = "request.html";
      return;
    }
    const matchingPreset = STYLE_FLOW_PRESETS.find(preset => preset.file === item.file);
    const params = new URLSearchParams();
    if (matchingPreset) {
      params.set("style", matchingPreset.id);
      params.set("page", "3");
    } else {
      params.set("page", "2");
    }
    params.set("ref", `Reference artwork: ${item.title} (${IMAGES_DIR}/${item.file})`);
    window.location.href = `request.html?${params.toString()}`;
  });

  // ---------- Picture Style Cards & Multi-Page URL Handoff ----------
  let activeFlowId = "";

  function buildRequestUrl(overrides = {}) {
    const params = new URLSearchParams();
    const styleId = overrides.style !== undefined ? overrides.style : activeFlowId;
    if (styleId) params.set("style", styleId);
    if (overrides.page) params.set("page", String(overrides.page));
    if (overrides.type) params.set("type", overrides.type);
    if (overrides.budget) params.set("budget", overrides.budget);
    if (overrides.ref) params.set("ref", overrides.ref);
    const qs = params.toString();
    return qs ? `request.html?${qs}` : "request.html";
  }

  function syncLaunchpadLinks() {
    const targetUrl = buildRequestUrl(activeFlowId ? { page: 3 } : {});
    if (jumpToSmolderBtn) jumpToSmolderBtn.href = buildRequestUrl(activeFlowId ? { page: 3 } : { page: 1 });
    if (openFullscreenFormBtn) openFullscreenFormBtn.href = targetUrl;
    if (styleGotopageBtn) styleGotopageBtn.href = buildRequestUrl({ page: 3 });

    launchPageLinks.forEach(link => {
      const pNum = link.dataset.launchPage || "1";
      link.href = buildRequestUrl({ page: pNum });
    });
  }

  function renderStyleFlowCards() {
    if (!styleFlowGrid) return;
    const frag = document.createDocumentFragment();
    STYLE_FLOW_PRESETS.forEach(preset => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "style-flow-card";
      btn.dataset.flowId = preset.id;
      btn.dataset.flowName = preset.flowName;
      btn.dataset.flowMove = preset.flowMove;
      btn.dataset.styleFile = preset.file;
      btn.setAttribute("aria-pressed", "false");

      const thumb = document.createElement("div");
      thumb.className = "style-flow-thumb";

      const img = document.createElement("img");
      img.src = `${IMAGES_DIR}/${preset.file}`;
      img.alt = `${preset.flowName} preview`;
      img.loading = "lazy";

      const badge = document.createElement("span");
      badge.className = "style-flow-badge";
      badge.textContent = preset.badge;

      thumb.appendChild(img);
      thumb.appendChild(badge);

      const meta = document.createElement("div");
      meta.className = "style-flow-meta";

      const strong = document.createElement("strong");
      strong.textContent = preset.flowName;

      const sub = document.createElement("span");
      sub.textContent = preset.shortMove;

      const action = document.createElement("span");
      action.className = "style-flow-action";
      action.dataset.actionLabel = "";
      action.textContent = "+ Choose Flow";

      meta.appendChild(strong);
      meta.appendChild(sub);
      meta.appendChild(action);

      btn.appendChild(thumb);
      btn.appendChild(meta);
      btn.addEventListener("click", () => {
        selectStyleFlowCard(btn, { toggleIfActive: true });
      });
      frag.appendChild(btn);
    });
    styleFlowGrid.innerHTML = "";
    styleFlowGrid.appendChild(frag);
    styleFlowCards = Array.from(styleFlowGrid.querySelectorAll(".style-flow-card"));
  }

  function updateTelemetryBadges() {
    if (liveFlowBadge) {
      const flowTxt = isArtistFlow ? "Artist's Choice" : designFlowInput?.value.trim() || "Open";
      liveFlowBadge.textContent = `Flow: ${flowTxt}`;
    }
    if (liveApproachBadge && briefDirectionInput) {
      const dir = briefDirectionInput.value;
      const approachTxt =
        dir === "In Abstract" ? "Abstract" : dir === "Artist's Choice" ? "Artist's Choice" : "Direct";
      liveApproachBadge.textContent = `Approach: ${approachTxt}`;
    }
  }

  function setArtistFlowMode(active, { clearInput = false, skipRefresh = false } = {}) {
    isArtistFlow = Boolean(active);
    flowArtistBtn?.classList.toggle("active", isArtistFlow);
    flowArtistBtn?.setAttribute("aria-pressed", String(isArtistFlow));

    if (isArtistFlow) {
      activeFlowId = "";
      styleFlowCards.forEach(card => {
        card.classList.remove("is-selected");
        card.setAttribute("aria-pressed", "false");
        const badge = card.querySelector("[data-action-label]");
        if (badge) badge.textContent = "+ Choose Flow";
      });
      if (selectedStyleFileInput) selectedStyleFileInput.value = "";
      if (selectedStyleChip) selectedStyleChip.hidden = true;
      if (styleGotopageBtn) styleGotopageBtn.hidden = true;
      if (launchActiveFlowEl) launchActiveFlowEl.hidden = true;
      if (designFlowInput) designFlowInput.value = "Artist's Choice";
    } else if (clearInput && designFlowInput) {
      designFlowInput.value = "";
    }

    if (!skipRefresh) {
      syncLaunchpadLinks();
      updateTelemetryBadges();
      refreshWizardIndicators();
      refreshAnatomicalDossier();
    }
  }

  function clearStyleFlowSelection(clearInput = false) {
    activeFlowId = "";
    setArtistFlowMode(false, { clearInput: false, skipRefresh: true });
    styleFlowCards.forEach(card => {
      card.classList.remove("is-selected");
      card.setAttribute("aria-pressed", "false");
      const badge = card.querySelector("[data-action-label]");
      if (badge) badge.textContent = "+ Choose Flow";
    });
    if (selectedStyleFileInput) selectedStyleFileInput.value = "";
    if (clearInput && designFlowInput) designFlowInput.value = "";
    if (selectedStyleChip) selectedStyleChip.hidden = true;
    if (styleGotopageBtn) styleGotopageBtn.hidden = true;
    if (launchActiveFlowEl) launchActiveFlowEl.hidden = true;
    if (styleFlowStatus) styleFlowStatus.classList.remove("has-selection");
    if (styleFlowStatusText) {
      styleFlowStatusText.innerHTML =
        "Select a picture style above to lock its Design Flow before entering <strong>Smolder Your Own Design</strong>.";
    }
    syncLaunchpadLinks();
    updateTelemetryBadges();
    refreshWizardIndicators();
    refreshAnatomicalDossier();
  }

  function selectStyleFlowCard(card, { toggleIfActive = true } = {}) {
    if (!card) return;
    if (toggleIfActive && card.classList.contains("is-selected")) {
      clearStyleFlowSelection(true);
      return;
    }

    setArtistFlowMode(false, { skipRefresh: true });
    activeFlowId = card.dataset.flowId || "";
    const flowName = card.dataset.flowName || "";
    const flowMove = card.dataset.flowMove || "";
    const styleFile = card.dataset.styleFile || "";
    const previewImgSrc = card.querySelector("img")?.getAttribute("src") || "";

    styleFlowCards.forEach(c => {
      const isTarget = c === card;
      c.classList.toggle("is-selected", isTarget);
      c.setAttribute("aria-pressed", String(isTarget));
      const badge = c.querySelector("[data-action-label]");
      if (badge) badge.textContent = isTarget ? "✓ Flow Locked" : "+ Choose Flow";
    });

    if (designFlowInput) designFlowInput.value = flowName;
    if (selectedStyleFileInput) selectedStyleFileInput.value = styleFile;

    if (selectedStyleChip && selectedStyleImg && selectedStyleNameEl && selectedStyleMoveEl) {
      selectedStyleImg.src = previewImgSrc;
      selectedStyleImg.alt = `${flowName} thumbnail`;
      selectedStyleNameEl.textContent = flowName;
      selectedStyleMoveEl.textContent = flowMove;
      selectedStyleChip.hidden = false;
    }

    if (launchActiveFlowEl && launchFlowImgEl && launchFlowNameEl) {
      launchFlowImgEl.src = previewImgSrc;
      launchFlowImgEl.alt = `${flowName} preview`;
      launchFlowNameEl.textContent = `${flowName} — ${flowMove}`;
      launchActiveFlowEl.hidden = false;
    }

    if (styleFlowStatus && styleFlowStatusText) {
      styleFlowStatus.classList.add("has-selection");
      styleFlowStatusText.textContent = `Design Flow locked: ${flowName} — ${flowMove}`;
    }
    if (styleGotopageBtn) {
      styleGotopageBtn.hidden = false;
    }

    syncLaunchpadLinks();
    updateTelemetryBadges();
    refreshWizardIndicators();
    refreshAnatomicalDossier();
  }

  flowArtistBtn?.addEventListener("click", () => {
    if (isArtistFlow) {
      setArtistFlowMode(false, { clearInput: true });
    } else {
      setArtistFlowMode(true);
    }
  });

  clearStyleBtn?.addEventListener("click", () => {
    clearStyleFlowSelection(true);
    designFlowInput?.focus();
  });

  designFlowInput?.addEventListener("input", () => {
    const typed = designFlowInput.value.trim();
    const activeCard = styleFlowCards.find(c => c.classList.contains("is-selected"));
    if (activeCard && typed !== (activeCard.dataset.flowName || "")) {
      clearStyleFlowSelection(false);
    }
    if (isArtistFlow && typed !== "Artist's Choice") {
      setArtistFlowMode(false, { skipRefresh: true });
    }
    updateTelemetryBadges();
    refreshWizardIndicators();
    refreshAnatomicalDossier();
  });

  // ---------- Interactive Fullscreen Gotopage Wizard & Interview Controls ----------
  function refreshWizardIndicators() {
    const nameOk = Boolean(clientNameInput?.value.trim());
    const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clientEmailInput?.value.trim() || "");
    const flowOk = isArtistFlow || Boolean(designFlowInput?.value.trim());

    gotopageTabs.forEach(tab => {
      const pageNum = Number(tab.dataset.gotopage);
      let isComplete = visitedPages.has(pageNum) && pageNum !== currentFormPage;
      if (pageNum === 1) isComplete = nameOk && emailOk;
      if (pageNum === 2) isComplete = flowOk;
      tab.classList.toggle("is-complete", isComplete);
      tab.classList.toggle("is-active", pageNum === currentFormPage);
      if (pageNum === currentFormPage) {
        tab.setAttribute("aria-current", "step");
      } else {
        tab.removeAttribute("aria-current");
      }
    });
  }

  function updateBottomDockControls(pageNum) {
    if (fsPrevBtn) {
      fsPrevBtn.disabled = pageNum <= 1;
      fsPrevBtn.textContent = pageNum > 1 ? `← Page ${pageNum - 1}` : "← Previous";
    }
    if (fsNextBtn) {
      if (pageNum < 5) {
        fsNextBtn.textContent = `Page ${pageNum + 1}: ${PAGE_TITLES[pageNum + 1]} →`;
      } else {
        fsNextBtn.textContent = "Send to Whazorz →";
      }
    }
  }

  function goToFormPage(pageNum) {
    if (!wizardPages.length) return;
    const targetPage = Math.max(1, Math.min(5, Number(pageNum) || 1));
    currentFormPage = targetPage;
    visitedPages.add(targetPage);

    wizardPages.forEach(sec => {
      const num = Number(sec.dataset.formPage);
      const isActive = num === targetPage;
      sec.hidden = !isActive;
      sec.classList.toggle("is-active", isActive);
    });

    if (wizardPageBadge) {
      wizardPageBadge.textContent = `Page 0${targetPage} / 05 · ${PAGE_TITLES[targetPage]}`;
    }
    if (wizardProgressFill) {
      wizardProgressFill.style.width = `${targetPage * 20}%`;
    }
    if (formErrorBanner) {
      formErrorBanner.hidden = true;
    }

    updateBottomDockControls(targetPage);
    refreshWizardIndicators();
    refreshAnatomicalDossier();

    const fsStage = document.querySelector(".fs-stage");
    if (fsStage) fsStage.scrollTop = 0;
  }

  fsPrevBtn?.addEventListener("click", () => {
    if (currentFormPage > 1) goToFormPage(currentFormPage - 1);
  });

  fsNextBtn?.addEventListener("click", () => {
    if (currentFormPage < 5) {
      goToFormPage(currentFormPage + 1);
    } else if (contactForm) {
      if (typeof contactForm.requestSubmit === "function") {
        contactForm.requestSubmit();
      } else {
        contactForm.dispatchEvent(new Event("submit", { cancelable: true, bubbles: true }));
      }
    }
  });

  document.addEventListener("click", e => {
    const targetBtn = e.target.closest("[data-gotopage]");
    if (!targetBtn) return;
    const pageTarget = Number(targetBtn.dataset.gotopage);
    if (pageTarget >= 1 && pageTarget <= 5) {
      goToFormPage(pageTarget);
    }
  });

  document.addEventListener("keydown", e => {
    if (!wizardPages.length) return;
    const tag = document.activeElement?.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
    if (e.key === "ArrowRight" && currentFormPage < 5) {
      goToFormPage(currentFormPage + 1);
    } else if (e.key === "ArrowLeft" && currentFormPage > 1) {
      goToFormPage(currentFormPage - 1);
    }
  });

  clientNameInput?.addEventListener("input", () => {
    refreshWizardIndicators();
    refreshAnatomicalDossier();
  });

  clientEmailInput?.addEventListener("input", () => {
    refreshWizardIndicators();
    refreshAnatomicalDossier();
  });

  function selectBriefDirection(mode) {
    const meta = DIRECTION_METADATA[mode];
    if (!meta) return;

    directionPills.forEach(pill => {
      const active = pill.dataset.direction === mode;
      pill.classList.toggle("active", active);
      pill.setAttribute("aria-checked", String(active));
    });

    if (briefDirectionInput) briefDirectionInput.value = mode;
    if (directionHint) directionHint.textContent = meta.hint;
    if (projectBriefInput) {
      projectBriefInput.placeholder =
        mode === "In Abstract"
          ? "Optional: share exact text, sizes, or keep it purely abstract — your emotional anatomy speaks for itself."
          : mode === "Artist's Choice"
            ? "Optional: leave specs open for Whazorz or add must-have titles, dates, or dimensions."
            : "Optional: add exact titles, dates, dimensions, or links — the interview already constructs your spec.";
    }
    updateTelemetryBadges();
    refreshAnatomicalDossier();
  }

  directionPills.forEach(pill => {
    pill.addEventListener("click", () => {
      selectBriefDirection(pill.dataset.direction);
    });
  });

  moveImpulsePills.forEach(pill => {
    pill.addEventListener("click", () => {
      const val = pill.dataset.impulse || "";
      moveImpulsePills.forEach(p => {
        const active = p === pill;
        p.classList.toggle("active", active);
        p.setAttribute("aria-checked", String(active));
      });
      if (moveImpulseInput) moveImpulseInput.value = val;
      if (impulseHint) impulseHint.textContent = pill.dataset.desc || "";
      refreshAnatomicalDossier();
    });
  });

  moveRhythmPills.forEach(pill => {
    pill.addEventListener("click", () => {
      const val = pill.dataset.rhythm || "";
      moveRhythmPills.forEach(p => {
        const active = p === pill;
        p.classList.toggle("active", active);
        p.setAttribute("aria-checked", String(active));
      });
      if (moveRhythmInput) moveRhythmInput.value = val;
      if (rhythmHint) rhythmHint.textContent = pill.dataset.desc || "";
      refreshAnatomicalDossier();
    });
  });

  function getIntensityLabel(val) {
    if (val <= 35) return `${val}% · Whisper Restraint`;
    if (val <= 70) return `${val}% · Charged Smolder`;
    return `${val}% · Full Shockwave`;
  }

  function setArtistIntensity(active) {
    isArtistIntensity = Boolean(active);
    intensityArtistBtn?.classList.toggle("active", isArtistIntensity);
    intensityArtistBtn?.setAttribute("aria-pressed", String(isArtistIntensity));
    intensityControlBox?.classList.toggle("is-artist-managed", isArtistIntensity);
    if (intensityReadout) {
      const val = Number(moveIntensityInput?.value || 65);
      intensityReadout.textContent = isArtistIntensity
        ? "Artist's Choice · Whazorz calibrates force"
        : getIntensityLabel(val);
    }
    refreshAnatomicalDossier();
  }

  intensityArtistBtn?.addEventListener("click", () => {
    setArtistIntensity(!isArtistIntensity);
  });

  moveIntensityInput?.addEventListener("input", () => {
    if (isArtistIntensity) {
      isArtistIntensity = false;
      intensityArtistBtn?.classList.remove("active");
      intensityArtistBtn?.setAttribute("aria-pressed", "false");
      intensityControlBox?.classList.remove("is-artist-managed");
    }
    const val = Number(moveIntensityInput.value || 65);
    if (intensityReadout) intensityReadout.textContent = getIntensityLabel(val);
    refreshAnatomicalDossier();
  });

  sensorySeedInput?.addEventListener("input", refreshAnatomicalDossier);
  projectBriefInput?.addEventListener("input", refreshAnatomicalDossier);

  function syncMaterialButtons() {
    anatomyMaterialPills.forEach(btn => {
      const active = selectedMaterials.includes(btn.dataset.material);
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-pressed", String(active));
    });
    if (materialsHint) {
      if (selectedMaterials[0] === "Artist's Choice") {
        materialsHint.textContent = "Selected: Artist's Choice (Whazorz chooses surface textures)";
      } else {
        materialsHint.textContent = selectedMaterials.length
          ? `Selected: ${selectedMaterials.join(" + ")}`
          : "Pick 1 or 2 dominant surface materials";
      }
    }
    refreshAnatomicalDossier();
  }

  anatomyMaterialPills.forEach(btn => {
    btn.addEventListener("click", () => {
      const mat = btn.dataset.material;
      if (!mat) return;
      if (mat === "Artist's Choice") {
        selectedMaterials = ["Artist's Choice"];
      } else {
        const concrete = selectedMaterials.filter(m => m !== "Artist's Choice");
        if (concrete.includes(mat)) {
          if (concrete.length > 1) {
            selectedMaterials = concrete.filter(m => m !== mat);
          } else {
            selectedMaterials = concrete;
          }
        } else {
          selectedMaterials = [...concrete.slice(-1), mat];
        }
      }
      syncMaterialButtons();
    });
  });

  anatomyLeadPills.forEach(btn => {
    btn.addEventListener("click", () => {
      const lead = btn.dataset.lead || "";
      anatomyLeadPills.forEach(p => {
        const active = p === btn;
        p.classList.toggle("active", active);
        p.setAttribute("aria-checked", String(active));
      });
      if (anatomyLeadInput) anatomyLeadInput.value = lead;
      refreshAnatomicalDossier();
    });
  });

  function compileAnatomicalSpec() {
    const name = clientNameInput?.value.trim() || "Unspecified Client";
    const email = clientEmailInput?.value.trim() || "Not entered yet";
    const briefDirection = briefDirectionInput?.value.trim() || "Direct with You";
    const designFlow = isArtistFlow ? "Artist's Choice" : designFlowInput?.value.trim() || "";
    const styleRefFile = isArtistFlow ? "" : selectedStyleFileInput?.value.trim() || "";
    const activeStyleCard = isArtistFlow
      ? null
      : document.querySelector("#style-flow-grid .style-flow-card.is-selected");
    const styleMoveCue = activeStyleCard?.dataset.flowMove || "";

    const moveImpulse = moveImpulseInput?.value.trim() || "Magnetic Stillness";
    const moveRhythm = moveRhythmInput?.value.trim() || "Slow Smolder";
    const moveIntensity = Number(moveIntensityInput?.value || 65);
    const forceLabel = isArtistIntensity
      ? "Artist's Choice (Whazorz calibrates force)"
      : getIntensityLabel(moveIntensity);
    const sensorySeed = sensorySeedInput?.value.trim() || "";

    const materialsStr = selectedMaterials.length
      ? selectedMaterials.join(" + ")
      : "Monochrome Contrast";
    const anatomyLead = anatomyLeadInput?.value.trim() || "Type Anchors Frame";
    const designType = designTypeInput?.value.trim() || "Poster / Flyer";
    const budgetText = getSelectedBudgetText();
    const notes = projectBriefInput?.value.trim() || "";

    const flowDisplay = isArtistFlow
      ? "Artist's Choice (Whazorz Curates Flow)"
      : designFlow
        ? styleRefFile
          ? `${designFlow} (${IMAGES_DIR}/${styleRefFile})`
          : designFlow
        : "Open Custom Visual Gravity";

    const isArtistType = /^Artist's Choice/i.test(designType);
    const typePhrase = isArtistType
      ? "Create an artist-selected format visual piece"
      : `Build a ${designType}`;
    const modePhrase =
      briefDirection === "In Abstract"
        ? "through an abstract-first collaboration"
        : briefDirection === "Artist's Choice"
          ? "with artist-led direction"
          : "through a direct brief collaboration";
    const styleCueClause = styleMoveCue ? ` — channeling "${styleMoveCue.toLowerCase()}"` : "";
    const flowPhrase = isArtistFlow
      ? "with visual gravity & atmosphere curated by Whazorz"
      : `rooted in ${flowDisplay}${styleCueClause}`;
    const impulsePhrase =
      moveImpulse === "Artist's Choice"
        ? "an artist-chosen visceral first strike"
        : moveImpulse.toLowerCase();
    const rhythmPhrase =
      moveRhythm === "Artist's Choice"
        ? "artist-calibrated pacing"
        : `a ${moveRhythm.toLowerCase()}`;
    const intensityPhrase = isArtistIntensity
      ? "artist-calibrated psychological force"
      : getIntensityLabel(moveIntensity);
    const seedClause = sensorySeed ? `, anchored around "${sensorySeed}"` : "";
    const matPhrase =
      materialsStr === "Artist's Choice"
        ? "artist-selected surface materials & textures"
        : materialsStr;
    const leadPhrase =
      anatomyLead === "Artist's Choice"
        ? "artist-determined focal hierarchy leading the composition"
        : `${anatomyLead.toLowerCase()} leading the composition`;
    const budgetClause =
      budgetText === "Artist's Choice"
        ? "Budget: Open / Artist quotes scope"
        : `Budget scope: ${budgetText}`;
    const notesClause = notes ? ` | Added specifications: ${notes.replace(/\s+/g, " ")}` : "";

    const narrative =
      `${typePhrase} ${modePhrase}, ${flowPhrase}. ` +
      `Engineered to move viewers via ${impulsePhrase} paced as ${rhythmPhrase} at ${intensityPhrase}${seedClause}. ` +
      `Anatomical surface & structure: ${matPhrase}, with ${leadPhrase} (${budgetClause})${notesClause}.`;

    return {
      name,
      email,
      briefDirection,
      designFlow,
      isArtistFlow,
      styleRefFile,
      styleMoveCue,
      flowDisplay,
      moveImpulse,
      moveRhythm,
      moveIntensity,
      isArtistIntensity,
      forceLabel,
      sensorySeed,
      materialsStr,
      anatomyLead,
      designType,
      budgetText,
      notes,
      narrative
    };
  }

  function refreshAnatomicalDossier() {
    if (!dossierIdentityEl) return;
    const spec = compileAnatomicalSpec();
    dossierIdentityEl.textContent = `${spec.name} (${spec.email}) · ${spec.briefDirection}`;
    dossierFlowEl.textContent = spec.styleMoveCue
      ? `${spec.flowDisplay} — ${spec.styleMoveCue}`
      : spec.flowDisplay;
    dossierMoveEl.textContent = `${spec.moveImpulse} · ${spec.moveRhythm} · ${spec.forceLabel}${spec.sensorySeed ? ` · Spark: "${spec.sensorySeed}"` : ""}`;
    const typeStr = /^Artist's Choice/i.test(spec.designType) ? "Artist's Choice Format" : spec.designType;
    const budgetStr = spec.budgetText === "Artist's Choice" ? "Open Quote" : spec.budgetText;
    dossierAnatomyEl.textContent = `${typeStr} (${budgetStr}) · ${spec.materialsStr} · Lead: ${spec.anatomyLead}`;
    if (anatomyNarrativeEl) anatomyNarrativeEl.textContent = spec.narrative;
  }

  // ---------- Overall Budget & Design Type Sync ----------
  function formatBudgetDisplay(rawValue) {
    const val = rawValue.trim();
    if (!val) return "Flexible";
    if (/^artist/i.test(val)) return "Artist's Choice";
    if (val.includes("€") || /eur/i.test(val)) return val;
    if (val.includes("-")) {
      const parts = val.split("-").map(p => `€${p.trim()}`);
      return parts.join(" – ");
    }
    return `€${val}`;
  }

  function getSelectedBudgetText() {
    const customVal = customBudgetInput.value.trim();
    if (customVal) return formatBudgetDisplay(customVal);

    const activePill = document.querySelector("#budget-pills .choice-pill.active");
    return activePill ? formatBudgetDisplay(activePill.dataset.budget) : "Flexible";
  }

  function updateBudgetBadge() {
    if (liveBudgetBadge) {
      liveBudgetBadge.textContent = `Budget: ${getSelectedBudgetText()}`;
    }
    refreshAnatomicalDossier();
  }

  function selectBudgetPreset(budgetKey) {
    budgetPills.forEach(pill => {
      const active = pill.dataset.budget === budgetKey;
      pill.classList.toggle("active", active);
      pill.setAttribute("aria-checked", String(active));
    });
    customBudgetInput.value = "";
    updateBudgetBadge();
  }

  function selectDesignType(typeKey, syncBudget = true) {
    const meta = TYPE_METADATA[typeKey];
    if (!meta) return;

    typePills.forEach(pill => {
      const active = pill.dataset.type === typeKey;
      pill.classList.toggle("active", active);
      pill.setAttribute("aria-checked", String(active));
    });

    rateItems.forEach(item => {
      item.classList.toggle("is-active", item.dataset.selectType === typeKey);
    });

    designTypeInput.value = meta.label;
    if (rateHint) {
      rateHint.textContent =
        typeKey === "artist" ? meta.typical : `Typical for ${meta.label}: ${meta.typical}`;
    }

    if (syncBudget && !customBudgetInput.value.trim()) {
      selectBudgetPreset(meta.defaultBudget);
    }
    refreshAnatomicalDossier();
  }

  typePills.forEach(pill => {
    pill.addEventListener("click", () => {
      selectDesignType(pill.dataset.type, true);
    });
  });

  budgetPills.forEach(pill => {
    pill.addEventListener("click", () => {
      selectBudgetPreset(pill.dataset.budget);
    });
  });

  customBudgetInput?.addEventListener("input", () => {
    const hasCustom = customBudgetInput.value.trim().length > 0;
    if (hasCustom) {
      budgetPills.forEach(p => {
        p.classList.remove("active");
        p.setAttribute("aria-checked", "false");
      });
    } else if (!document.querySelector("#budget-pills .choice-pill.active")) {
      const activeType = document.querySelector("#type-pills .choice-pill.active")?.dataset.type || "poster";
      selectBudgetPreset(TYPE_METADATA[activeType].defaultBudget);
    }
    updateBudgetBadge();
  });

  rateItems.forEach(item => {
    item.addEventListener("click", () => {
      const typeKey = item.dataset.selectType || "poster";
      const budgetKey = item.dataset.selectBudget || "25 - 50";
      if (contactForm) {
        selectDesignType(typeKey, false);
        selectBudgetPreset(budgetKey);
        goToFormPage(4);
      } else {
        window.location.href = buildRequestUrl({ type: typeKey, budget: budgetKey, page: 4 });
      }
    });
  });

  // ---------- Clipboard Helper ----------
  async function copyToClipboard(text, btn, defaultText, successText = "Copied!") {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
      } else {
        const helper = document.createElement("textarea");
        helper.value = text;
        helper.style.position = "fixed";
        helper.style.opacity = "0";
        document.body.appendChild(helper);
        helper.select();
        document.execCommand("copy");
        helper.remove();
      }
      if (btn) {
        btn.textContent = successText;
        setTimeout(() => {
          btn.textContent = defaultText;
        }, 2000);
      }
    } catch {
      if (btn) btn.textContent = CONTACT_EMAIL;
    }
  }

  copyEmailBtn?.addEventListener("click", () => {
    copyToClipboard(CONTACT_EMAIL, copyEmailBtn, "Copy Email", "Copied!");
  });

  // ---------- Contact Form -> whazorz.design@gmail.com ----------
  function showFormError(message, focusEl) {
    const targetBanner = formErrorBanner || formFeedback;
    if (!targetBanner) return;
    targetBanner.hidden = false;
    targetBanner.className = "form-feedback fs-global-feedback is-error";
    targetBanner.innerHTML = `
      <span class="feedback-title">Please complete Page 1 details</span>
      <p class="feedback-desc" style="margin:0;">${message}</p>
    `;
    if (focusEl) focusEl.focus();
  }

  function applyQueryParams() {
    if (!contactForm) return;
    const params = new URLSearchParams(window.location.search);
    const styleId = params.get("style");
    const typeKey = params.get("type");
    const budgetVal = params.get("budget");
    const refText = params.get("ref");
    const pageParam = Number(params.get("page"));

    if (styleId === "artist-choice") {
      setArtistFlowMode(true);
    } else if (styleId) {
      const match = styleFlowCards.find(c => c.dataset.flowId === styleId);
      if (match) selectStyleFlowCard(match, { toggleIfActive: false });
    }
    if (typeKey && TYPE_METADATA[typeKey]) {
      selectDesignType(typeKey, !budgetVal);
    }
    if (budgetVal) {
      const matchedPreset = Array.from(budgetPills).find(p => p.dataset.budget === budgetVal);
      if (matchedPreset) {
        selectBudgetPreset(budgetVal);
      } else if (customBudgetInput) {
        customBudgetInput.value = budgetVal;
        budgetPills.forEach(p => {
          p.classList.remove("active");
          p.setAttribute("aria-checked", "false");
        });
        updateBudgetBadge();
      }
    }
    if (refText && projectBriefInput && !projectBriefInput.value.includes(refText)) {
      projectBriefInput.value = refText;
    }

    const startPage = pageParam >= 1 && pageParam <= 5 ? pageParam : 1;
    goToFormPage(startPage);
  }

  contactForm?.addEventListener("submit", e => {
    e.preventDefault();

    const name = clientNameInput.value.trim();
    const email = clientEmailInput.value.trim();

    if (!name) {
      goToFormPage(1);
      showFormError("Enter your name or studio name on Page 1.", clientNameInput);
      return;
    }

    const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    if (!emailValid) {
      goToFormPage(1);
      showFormError("Enter a valid reply email address on Page 1.", clientEmailInput);
      return;
    }

    const spec = compileAnatomicalSpec();
    const subject = `[Smolder Design] ${spec.designType}${spec.designFlow ? ` · ${spec.designFlow}` : ""} — ${spec.moveImpulse} (${spec.budgetText})`;

    const bodyLines = [
      "=== 01 · CLIENT SIGNAL & APPROACH ===",
      `Name: ${spec.name}`,
      `Reply Email: ${spec.email}`,
      `Creative Approach: ${spec.briefDirection}`,
      "",
      "=== 02 · VISUAL FLOW GRAVITY ===",
      `Design Flow (What Moves): ${spec.designFlow || "Open / Intuitive"}`,
      ...(spec.styleMoveCue ? [`Movement Feel: ${spec.styleMoveCue}`] : []),
      ...(spec.styleRefFile ? [`Selected Picture Style: ${IMAGES_DIR}/${spec.styleRefFile}`] : []),
      "",
      "=== 03 · EMOTIONAL MOVE CIRCUMSTANCES ===",
      `First 0.5s Strike: ${spec.moveImpulse}`,
      `Pacing & Rhythm: ${spec.moveRhythm}`,
      `Psychological Force: ${spec.forceLabel}`,
      ...(spec.sensorySeed ? [`Sensory Spark: ${spec.sensorySeed}`] : []),
      "",
      "=== 04 · DESIGN ANATOMY & SCOPE ===",
      `Dominant Materials: ${spec.materialsStr}`,
      `Focal Lead Priority: ${spec.anatomyLead}`,
      `Design Type: ${spec.designType}`,
      `Overall Budget Rate: ${spec.budgetText}`,
      ...(spec.notes ? ["", "Added Notes & References:", spec.notes] : []),
      "",
      "=== ARTIST EXECUTION DIRECTIVE ===",
      spec.narrative
    ];
    const body = bodyLines.join("\n");

    const encodedSubject = encodeURIComponent(subject);
    const encodedBody = encodeURIComponent(body);
    const mailtoUrl = `mailto:${CONTACT_EMAIL}?subject=${encodedSubject}&body=${encodedBody}`;
    const gmailUrl = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(CONTACT_EMAIL)}&su=${encodedSubject}&body=${encodedBody}`;

    const hiddenLink = document.createElement("a");
    hiddenLink.href = mailtoUrl;
    hiddenLink.style.display = "none";
    document.body.appendChild(hiddenLink);
    hiddenLink.click();
    hiddenLink.remove();

    formFeedback.hidden = false;
    formFeedback.className = "form-feedback is-success";
    formFeedback.innerHTML = `
      <span class="feedback-title">Anatomical Smolder brief prepared for ${CONTACT_EMAIL}</span>
      <p class="feedback-desc">
        Every interview response and movement spec has been anatomically structured for Whazorz. Open your mail app, compose in Gmail, or copy the full dossier below.
      </p>
      <div class="dispatch-actions">
        <a class="dispatch-btn primary" href="${mailtoUrl}">Open Email App</a>
        <a class="dispatch-btn" href="${gmailUrl}" target="_blank" rel="noopener noreferrer">Open in Gmail &nearr;</a>
        <button type="button" class="dispatch-btn" id="copy-request-btn">Copy Anatomical Brief</button>
      </div>
    `;

    const copyRequestBtn = document.getElementById("copy-request-btn");
    copyRequestBtn?.addEventListener("click", () => {
      const fullCopy = `To: ${CONTACT_EMAIL}\nSubject: ${subject}\n\n${body}`;
      copyToClipboard(fullCopy, copyRequestBtn, "Copy Anatomical Brief", "Copied to Clipboard!");
    });
  });

  // ---------- Init ----------
  renderStyleFlowCards();
  syncLaunchpadLinks();
  initGalleryFromFolder();

  if (contactForm) {
    selectDesignType("poster", true);
    selectBriefDirection("Direct with You");
    syncMaterialButtons();
    applyQueryParams();
  }
})();

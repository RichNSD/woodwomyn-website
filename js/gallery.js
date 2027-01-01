// Builds the gallery from photos/gallery.json. To add a photo, add an entry there;
// nothing in this file or index.html needs to change. "thumb" and "web" can be
// paths in this repo or full URLs, so the photos can move elsewhere later.
(async function () {
  "use strict";

  let photos;
  try {
    const response = await fetch("/photos/gallery.json", { cache: "no-cache" });
    if (!response.ok) throw new Error(response.status);
    photos = (await response.json()).photos;
  } catch (err) {
    console.error("Could not load the gallery:", err);
    document.getElementById("gallery-error").hidden = false;
    return;
  }
  if (!photos.length) return;

  const srcOf = (path) => new URL(path, `${location.origin}/`).href;
  const label = (p, i) => p.title || p.alt || `Photo ${i + 1}`;

  /* ---------- Grid ---------- */

  const fragment = document.createDocumentFragment();
  photos.forEach((p, i) => {
    const link = document.createElement("a");
    link.className = "tile";
    link.href = srcOf(p.web);
    link.style.setProperty("--ratio", (p.w / p.h).toFixed(4));
    link.addEventListener("click", (e) => {
      if (e.ctrlKey || e.metaKey || e.shiftKey) return; // let people open a new tab
      e.preventDefault();
      open(i);
    });

    const img = document.createElement("img");
    img.loading = "lazy";
    img.decoding = "async";
    img.width = p.w;
    img.height = p.h;
    img.alt = p.alt || label(p, i);
    img.src = srcOf(p.thumb);

    link.appendChild(img);
    fragment.appendChild(link);
  });
  document.getElementById("gallery-grid").appendChild(fragment);

  /* ---------- Viewer ---------- */

  const viewer = document.getElementById("viewer");
  const viewerImg = document.getElementById("viewer-img");
  const count = document.getElementById("viewer-count");
  const title = document.getElementById("viewer-title");
  let current = -1;
  let pushedHistory = false;

  const wrap = (i) => (i + photos.length) % photos.length;
  const hashFor = (i) => `#photo-${photos[i].id}`;
  const indexFromHash = () => photos.findIndex((p) => location.hash === `#photo-${p.id}`);

  function show(i) {
    current = wrap(i);
    const p = photos[current];

    // Show the already-loaded thumbnail right away, then swap in the sharp version
    viewerImg.width = p.w;
    viewerImg.height = p.h;
    viewerImg.src = srcOf(p.thumb);
    viewerImg.alt = p.alt || label(p, current);
    const sharp = new Image();
    sharp.onload = () => {
      if (photos[current] === p) viewerImg.src = sharp.src;
    };
    sharp.src = srcOf(p.web);

    count.textContent = `${current + 1} of ${photos.length}`;
    title.textContent = p.title || "";

    // Warm up the neighbors so arrows and swipes feel instant
    [current - 1, current + 1].forEach((n) => { new Image().src = srcOf(photos[wrap(n)].web); });

    if (!viewer.open) {
      viewer.showModal();
      document.documentElement.classList.add("viewer-open");
    }
  }

  function hide() {
    if (viewer.open) viewer.close();
    document.documentElement.classList.remove("viewer-open");
    current = -1;
  }

  // The viewer gets its own history entry, so the phone's Back button closes it
  // instead of leaving the site.
  function open(i) {
    history.pushState(null, "", hashFor(i));
    pushedHistory = true;
    show(i);
  }

  function step(delta) {
    show(current + delta);
    history.replaceState(null, "", hashFor(current));
  }

  function close() {
    if (pushedHistory) {
      history.back(); // popstate does the hiding
    } else {
      history.replaceState(null, "", location.pathname + location.search);
      hide();
    }
  }

  window.addEventListener("popstate", () => {
    const i = indexFromHash();
    if (i < 0) {
      pushedHistory = false;
      hide();
    } else {
      show(i);
    }
  });

  document.getElementById("viewer-close").addEventListener("click", close);
  document.getElementById("viewer-prev").addEventListener("click", () => step(-1));
  document.getElementById("viewer-next").addEventListener("click", () => step(1));

  viewer.addEventListener("cancel", (e) => {
    e.preventDefault(); // Esc key: close through history like everything else
    close();
  });

  document.addEventListener("keydown", (e) => {
    if (!viewer.open) return;
    if (e.key === "ArrowLeft") step(-1);
    if (e.key === "ArrowRight") step(1);
  });

  // Tapping the dark area around the photo closes it
  document.getElementById("viewer-stage").addEventListener("click", (e) => {
    if (e.target === e.currentTarget) close();
  });

  // Swipe left/right to move between photos (ignored while pinch-zoomed)
  let touchStart = null;
  viewer.addEventListener("touchstart", (e) => {
    touchStart = e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null;
  }, { passive: true });
  viewer.addEventListener("touchend", (e) => {
    if (!touchStart || (window.visualViewport && window.visualViewport.scale > 1.05)) return;
    const dx = e.changedTouches[0].clientX - touchStart.x;
    const dy = e.changedTouches[0].clientY - touchStart.y;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) step(dx < 0 ? 1 : -1);
    touchStart = null;
  });

  // Opening a link to a specific photo goes straight to it
  const start = indexFromHash();
  if (start >= 0) show(start);
})();

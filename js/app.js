/* =========================================================
   KETINE v2 — interactions
   ========================================================= */
(function () {
  "use strict";

  const doc = document;
  const reducedMQ = window.matchMedia("(prefers-reduced-motion: reduce)");
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  let prefersReduced = reducedMQ.matches;
  const lerp = (a, b, n) => (1 - n) * a + n * b;

  // Re-init if the OS reduced-motion preference changes mid-session.
  const onMQChange = () => { if (reducedMQ.matches !== prefersReduced) location.reload(); };
  if (reducedMQ.addEventListener) reducedMQ.addEventListener("change", onMQChange);
  else if (reducedMQ.addListener) reducedMQ.addListener(onMQChange);

  /* ---------- Loader ---------- */
  const loader = doc.getElementById("loader");
  const dismissLoader = () => {
    if (loader) loader.classList.add("is-done");
    doc.body.classList.add("loaded"); // triggers hero word entrance
  };
  window.addEventListener("load", () => setTimeout(dismissLoader, 800));
  // Safety net (JS/CSS both guarantee the loader can't trap the page)
  setTimeout(dismissLoader, 3400);

  /* ---------- Year ---------- */
  const yearEl = doc.getElementById("year");
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  /* ---------- Nav scroll state ---------- */
  const nav = doc.getElementById("nav");
  const onScroll = () => { if (nav) nav.classList.toggle("is-scrolled", window.scrollY > 40); };
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  /* ---------- Mobile menu (accessible) ---------- */
  const burger = doc.getElementById("burger");
  const mobileMenu = doc.getElementById("mobileMenu");
  if (burger && mobileMenu) {
    const links = mobileMenu.querySelectorAll("a");
    const setOpen = (open) => {
      mobileMenu.classList.toggle("is-open", open);
      burger.setAttribute("aria-expanded", String(open));
      mobileMenu.setAttribute("aria-hidden", String(!open));
      if (open && links[0]) links[0].focus();
    };
    burger.addEventListener("click", () => setOpen(!mobileMenu.classList.contains("is-open")));
    links.forEach((a) => a.addEventListener("click", () => setOpen(false)));
    doc.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && mobileMenu.classList.contains("is-open")) { setOpen(false); burger.focus(); }
    });
  }

  /* ---------- Reveal on scroll (stagger follows DOM order) ---------- */
  const reveals = doc.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && !prefersReduced) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const el = entry.target;
          const sibs = el.parentElement
            ? [...el.parentElement.children].filter((c) => c.classList.contains("reveal"))
            : [el];
          const idx = Math.max(0, sibs.indexOf(el));
          setTimeout(() => el.classList.add("is-in"), Math.min(idx, 5) * 90);
          io.unobserve(el);
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -8% 0px" }
    );
    reveals.forEach((el) => io.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add("is-in"));
  }

  /* ---------- Count-up numbers (unit rendered in accent) ---------- */
  const counters = doc.querySelectorAll("[data-count]");
  const render = (el, n, suffix) => {
    el.innerHTML = n + (suffix ? '<span class="u">' + suffix + "</span>" : "");
  };
  const runCount = (el) => {
    const target = parseFloat(el.dataset.count) || 0;
    const suffix = el.dataset.suffix || "";
    if (prefersReduced) { render(el, target, suffix); return; }
    const dur = 1400;
    const start = performance.now();
    const step = (now) => {
      const p = Math.min((now - start) / dur, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      render(el, Math.round(target * eased), suffix);
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  if ("IntersectionObserver" in window) {
    const cio = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) { runCount(entry.target); cio.unobserve(entry.target); }
        });
      },
      { threshold: 0.6 }
    );
    counters.forEach((el) => cio.observe(el));
  } else {
    counters.forEach((el) => render(el, el.dataset.count, el.dataset.suffix || ""));
  }

  /* ---------- Desktop-only pointer effects ---------- */
  if (finePointer && !prefersReduced) {
    // Only now hide the native cursor — if this code never runs, the OS cursor stays.
    doc.documentElement.classList.add("custom-cursor");

    const cursor = doc.querySelector(".cursor");
    const dot = doc.querySelector(".cursor__dot");
    const ring = doc.querySelector(".cursor__ring");
    let mx = window.innerWidth / 2, my = window.innerHeight / 2;
    let rx = mx, ry = my;

    window.addEventListener("mousemove", (e) => {
      mx = e.clientX; my = e.clientY;
      if (dot) { dot.style.left = mx + "px"; dot.style.top = my + "px"; }
    });
    window.addEventListener("mousedown", () => cursor && cursor.classList.add("is-down"));
    window.addEventListener("mouseup", () => cursor && cursor.classList.remove("is-down"));

    const ringLoop = () => {
      rx = lerp(rx, mx, 0.18); ry = lerp(ry, my, 0.18);
      if (ring) { ring.style.left = rx + "px"; ring.style.top = ry + "px"; }
      requestAnimationFrame(ringLoop);
    };
    ringLoop();

    doc.querySelectorAll("[data-cursor]").forEach((el) => {
      const mode = el.getAttribute("data-cursor");
      el.addEventListener("mouseenter", () => cursor && cursor.classList.add(mode === "view" ? "is-view" : "is-hover"));
      el.addEventListener("mouseleave", () => cursor && cursor.classList.remove("is-hover", "is-view"));
    });

    /* Magnetic buttons */
    doc.querySelectorAll(".magnetic").forEach((el) => {
      const strength = 0.35;
      el.addEventListener("mousemove", (e) => {
        const r = el.getBoundingClientRect();
        const x = e.clientX - (r.left + r.width / 2);
        const y = e.clientY - (r.top + r.height / 2);
        el.style.transform = `translate(${x * strength}px, ${y * strength}px)`;
      });
      el.addEventListener("mouseleave", () => { el.style.transform = ""; });
    });

    /* 3D tilt cards */
    doc.querySelectorAll(".tilt").forEach((el) => {
      const max = 10; // deg
      el.addEventListener("mousemove", (e) => {
        const r = el.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width;
        const py = (e.clientY - r.top) / r.height;
        el.style.transform = `perspective(900px) rotateX(${(0.5 - py) * max}deg) rotateY(${(px - 0.5) * max}deg) translateZ(6px)`;
        el.style.setProperty("--mx", px * 100 + "%");
        el.style.setProperty("--my", py * 100 + "%");
      });
      el.addEventListener("mouseleave", () => { el.style.transform = ""; });
    });
  }

  /* ---------- Smooth-scroll for in-page anchors ---------- */
  doc.querySelectorAll('a[href^="#"]').forEach((a) => {
    a.addEventListener("click", (e) => {
      const id = a.getAttribute("href");
      if (id.length < 2) return;
      const target = doc.querySelector(id);
      if (!target) return;
      e.preventDefault();
      target.scrollIntoView({ behavior: prefersReduced ? "auto" : "smooth", block: "start" });
    });
  });
})();

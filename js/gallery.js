/* =========================================================
   KETINE v2 — Work & Photography galleries + lightbox
   Media is streamed from the live v1 host (posters/photos on
   GitHub Pages, videos from the GitHub Release).
   Runs synchronously (placed after the DOM containers, before
   app.js) so app.js can wire cursor/reveal on the rendered tiles.
   ========================================================= */
(function () {
  "use strict";

  const PAGE = "https://ketinemedia.github.io/";
  const REL = "https://github.com/KetineMedia/ketinemedia.github.io/releases/download/media/";
  const poster = (v) => PAGE + "assets/poster/" + v + ".jpg";
  const video = (v) => REL + v + ".mp4";
  const thumb = (u) => PAGE + "assets/thumb/" + u + ".jpg";
  const full = (u) => PAGE + "assets/img/" + u + ".jpg";
  const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");

  /* ---------- Data ---------- */
  const VIDEOS = [
    { key: "film", cat: "Film", t: "HUFLIT — 30 Năm Đoàn TNCS", v: "video_huflit" },
    { key: "film", cat: "Film", t: "Nam Anh — Rock Vocalist", v: "video_03" },
    { key: "film", cat: "Film", t: "AI in Finance Education", v: "video_21" },
    { key: "film", cat: "Film", t: "Team & Culture", v: "video_13" },
    { key: "film", cat: "Film", t: "Brand Montage", v: "video_15" },
    { key: "film", cat: "Film", t: "Year-End Celebration", v: "video_09" },
    { key: "film", cat: "Film", t: "On Stage — Live", v: "video_19" },
    { key: "motion", cat: "Motion", t: "Telox", v: "video_16" },
    { key: "motion", cat: "Motion", t: "Yolover", v: "video_20" },
    { key: "motion", cat: "Motion", t: "Abera — Ampoule", v: "video_17" },
    { key: "motion", cat: "Motion", t: "6.6 Campaign", v: "video_06" },
    { key: "motion", cat: "Motion", t: "Diode Laser — Tech", v: "video_04" },
    { key: "motion", cat: "Motion", t: "IFRS Toàn Diện", v: "video_08" },
    { key: "motion", cat: "Motion", t: "SAPP — Feature", v: "video_11" },
    { key: "motion", cat: "Motion", t: "Brand Explainer", v: "video_01" },
    { key: "motion", cat: "Motion", t: "English Barrier", v: "video_22" },
    { key: "motion", cat: "Motion", t: "SAPP", v: "video_18" },
    { key: "short", cat: "Short-form", t: "Growth Tools", v: "video_24" },
    { key: "short", cat: "Short-form", t: "Timeline Animation", v: "video_12" },
    { key: "short", cat: "Short-form", t: "Vietnam Airlines", v: "video_10" },
    { key: "short", cat: "Short-form", t: "Business Model", v: "video_05" },
    { key: "short", cat: "Short-form", t: "Skincare Social", v: "video_07" },
    { key: "short", cat: "Short-form", t: "Abera — Gift Set", v: "video_02" },
    { key: "short", cat: "Short-form", t: "Data Service", v: "video_14" },
    { key: "short", cat: "Short-form", t: "Vùng 3", v: "video_23" },
  ];

  // 13 photography sets, grouped exactly like the v1 albums
  const ALBUMS = [
    { ix: "01", cat: "fashion event", tag: "FASHION | EVENT", ids: ["U8","U23","U56","U0","U51","U7","U129","U58","U69","U12","U116","U66"] },
    { ix: "02", cat: "fashion event", tag: "FASHION | EVENT", ids: ["U110","U77","U108","U31","U91"] },
    { ix: "03", cat: "event", tag: "EVENT", ids: ["U67","U95","U82","U32","U25","U24","U30"] },
    { ix: "04", cat: "event", tag: "EVENT", ids: ["U119","U2","U40","U28","U134","U88","U96","U9","U29","U136","U5","U34","U11"] },
    { ix: "05", cat: "commercial education", tag: "COMMERCIAL | EDUCATION", ids: ["U74","U132","U64","U16","U26","U15","U89","U93","U125","U61","U62","U55","U106","U72"] },
    { ix: "06", cat: "fashion event", tag: "FASHION | EVENT", ids: ["U111","U37","U105","U43","U109","U84","U124","U42","U130","U41","U47"] },
    { ix: "07", cat: "fashion event", tag: "FASHION | EVENT", ids: ["U120","U76","U133","U73","U113","U50","U112","U127","U36","U27","U80","U44"] },
    { ix: "08", cat: "event", tag: "EVENT", ids: ["U20","U123","U122","U39","U114","U126","U33"] },
    { ix: "09", cat: "event commercial", tag: "EVENT | COMMERCIAL", ids: ["U10","U81","U17","U1","U94","U104","U63","U97","U117","U53","U107","U90","U13"] },
    { ix: "10", cat: "event", tag: "EVENT", ids: ["U71","U86","U60","U101","U92","U45","U48","U4","U85"] },
    { ix: "11", cat: "fashion event", tag: "FASHION | EVENT", ids: ["U19","U18","U49","U59","U118","U38","U75"] },
    { ix: "12", cat: "event commercial", tag: "EVENT | COMMERCIAL", ids: ["U22","U78","U35","U65","U128","U3","U6","U14","U99"] },
    { ix: "13", cat: "event yep", tag: "EVENT | YEP", ids: ["U98","U135","U131","U46","U54","U70","U57","U79","U100","U121","U83","U102"] },
  ];

  /* ---------- Render video tiles ---------- */
  const workGrid = document.getElementById("workGrid");
  if (workGrid) {
    workGrid.innerHTML = VIDEOS.map((d) => `
      <button class="tile" type="button" data-kind="video" data-key="${d.key}" data-v="${d.v}" data-cursor="view"
              aria-label="Play video: ${esc(d.t)} (${esc(d.cat)})">
        <span class="tile__media"><img src="${poster(d.v)}" alt="" loading="lazy" decoding="async"></span>
        <span class="tile__play" aria-hidden="true"></span>
        <span class="tile__meta">
          <span class="tile__cat">${esc(d.cat)}</span>
          <span class="tile__title">${esc(d.t)}</span>
        </span>
      </button>`).join("");
  }

  /* ---------- Render photography albums ---------- */
  const photoAlbums = document.getElementById("photoAlbums");
  let photoTotal = 0;
  if (photoAlbums) {
    photoAlbums.innerHTML = ALBUMS.map((a) => {
      const cells = a.ids.map((u, i) => `
        <button class="pcell" type="button" data-cursor="view"
                data-full="${full(u)}" data-title="${esc(a.tag)} · Set ${a.ix} — ${i + 1}/${a.ids.length}"
                aria-label="View photo ${i + 1} of ${a.ids.length} in set ${a.ix} (${esc(a.tag)})">
          <img src="${thumb(u)}" alt="" loading="lazy" decoding="async"></button>`).join("");
      photoTotal += a.ids.length;
      return `
        <div class="album reveal" data-cat="${a.cat}">
          <div class="album__head">
            <span class="album__ix">${a.ix}</span>
            <span class="album__tag">${esc(a.tag)}</span>
            <span class="album__meta">${a.ids.length} photos</span>
            <span class="album__line"></span>
          </div>
          <div class="photo-grid">${cells}</div>
        </div>`;
    }).join("");
    const pc = document.getElementById("photoCount");
    const ac = document.getElementById("albumCount");
    if (pc) pc.textContent = photoTotal;
    if (ac) ac.textContent = ALBUMS.length;
  }

  /* ---------- Filters (scoped per section) ---------- */
  const workTabs = [...document.querySelectorAll("#work .tab")];
  const photoTabs = [...document.querySelectorAll("#photography .tab")];
  const syncTabs = (tabs, f) => tabs.forEach((x) => {
    const on = (x.dataset.filter || x.dataset.pfilter) === f;
    x.classList.toggle("is-active", on);
    x.setAttribute("aria-pressed", String(on));
  });

  const applyWorkFilter = (f) => {
    workGrid && workGrid.querySelectorAll(".tile").forEach((t) => {
      t.style.display = f === "all" || t.dataset.key === f ? "" : "none";
    });
    syncTabs(workTabs, f);
  };
  const applyPhotoFilter = (f) => {
    photoAlbums && photoAlbums.querySelectorAll(".album").forEach((al) => {
      al.style.display = f === "all" || al.dataset.cat.split(" ").indexOf(f) !== -1 ? "" : "none";
    });
    syncTabs(photoTabs, f);
  };
  workTabs.forEach((t) => t.addEventListener("click", () => applyWorkFilter(t.dataset.filter)));
  photoTabs.forEach((t) => t.addEventListener("click", () => applyPhotoFilter(t.dataset.pfilter)));

  // Hero chips → jump to the matching set (href handles the smooth scroll)
  document.querySelectorAll(".hero__chips [data-goto]").forEach((ch) => {
    ch.addEventListener("click", () => {
      const g = ch.dataset.goto;
      if (g === "photography") applyPhotoFilter("all");
      else applyWorkFilter(g);
    });
  });

  /* ---------- Lightbox ---------- */
  const lb = document.getElementById("lb");
  const stage = lb && lb.querySelector(".lb__stage");
  const counter = lb && lb.querySelector(".lb__count");
  let list = [];
  let index = 0;
  let opener = null;

  const stopVideo = () => {
    if (!stage) return;
    const v = stage.querySelector("video");
    if (v) { v.pause(); v.removeAttribute("src"); v.load(); }
  };
  const renderStage = () => {
    if (!stage) return;
    stopVideo();
    const item = list[index];
    if (!item) return;
    if (item.kind === "video") {
      stage.innerHTML = `<video src="${item.src}" poster="${item.poster}" controls autoplay playsinline preload="metadata"></video>`;
    } else {
      stage.innerHTML = `<img src="${item.src}" alt="${esc(item.title)}" decoding="async">`;
    }
    if (counter) counter.textContent = (index + 1) + " / " + list.length;
    if (lb) lb.setAttribute("aria-label", item.title || "Media viewer");
  };
  const openLightbox = (collection, i, fromEl) => {
    if (!lb || !collection.length) return;
    list = collection; index = i; opener = fromEl || null;
    renderStage();
    lb.classList.add("is-open");
    lb.setAttribute("aria-hidden", "false");
    document.body.classList.add("no-scroll");
    document.documentElement.classList.add("lb-open"); // hand control to the native cursor
    const closeBtn = lb.querySelector(".lb__close");
    if (closeBtn) closeBtn.focus();
  };
  const closeLightbox = () => {
    if (!lb) return;
    stopVideo();
    lb.classList.remove("is-open");
    lb.setAttribute("aria-hidden", "true");
    document.body.classList.remove("no-scroll");
    document.documentElement.classList.remove("lb-open");
    if (stage) stage.innerHTML = "";
    if (opener && opener.focus) opener.focus();
  };
  const step = (dir) => {
    if (!list.length) return;
    index = (index + dir + list.length) % list.length;
    renderStage();
  };

  // Video tiles → play, cycling within the currently-visible (filtered) reel
  if (workGrid) {
    workGrid.addEventListener("click", (e) => {
      const tile = e.target.closest(".tile");
      if (!tile) return;
      const visible = [...workGrid.querySelectorAll(".tile")].filter((t) => t.style.display !== "none");
      const items = visible.map((t) => {
        const d = VIDEOS.find((x) => x.v === t.dataset.v);
        return { kind: "video", src: video(d.v), poster: poster(d.v), title: d.cat + " — " + d.t };
      });
      openLightbox(items, Math.max(0, visible.indexOf(tile)), tile);
    });
  }

  // Photo cells → enlarge, cycling within the currently-visible sets
  if (photoAlbums) {
    photoAlbums.addEventListener("click", (e) => {
      const cell = e.target.closest(".pcell");
      if (!cell) return;
      const visible = [...photoAlbums.querySelectorAll(".pcell")].filter((c) => {
        const al = c.closest(".album");
        return al && al.style.display !== "none";
      });
      const items = visible.map((c) => ({ kind: "image", src: c.dataset.full, title: c.dataset.title }));
      openLightbox(items, Math.max(0, visible.indexOf(cell)), cell);
    });
  }

  if (lb) {
    lb.querySelector(".lb__close").addEventListener("click", closeLightbox);
    lb.querySelector(".lb__prev").addEventListener("click", () => step(-1));
    lb.querySelector(".lb__next").addEventListener("click", () => step(1));
    lb.addEventListener("click", (e) => { if (e.target === lb) closeLightbox(); });
    document.addEventListener("keydown", (e) => {
      if (!lb.classList.contains("is-open")) return;
      if (e.key === "Escape") closeLightbox();
      else if (e.key === "ArrowLeft") step(-1);
      else if (e.key === "ArrowRight") step(1);
    });
  }
})();

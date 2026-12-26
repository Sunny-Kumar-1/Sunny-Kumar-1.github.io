/**
 * Dual-theme resume engine:
 *   Light -> Frieren Misty Sanctuary
 *   Dark  -> Moonlit Blossom Citadel
 */
(function () {
  "use strict";

  const profile = window.SITE_PROFILE || {};
  const THEME_KEY = "resume_theme";
  const MOTION_KEY = "resume_motion";

  const prefersReduced =
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let motionEnabled = !prefersReduced;
  try {
    const savedMotion = localStorage.getItem(MOTION_KEY);
    if (savedMotion === "on") motionEnabled = true;
    if (savedMotion === "off") motionEnabled = false;
  } catch (e) {}

  let activeProjectCategory = "All";
  let lastFocusedEl = null;
  let projectsData = Array.isArray(profile.projects) ? [...profile.projects] : [];

  const $ = (id) => document.getElementById(id);

  function safeUrl(url, fallback) {
    if (!url || typeof url !== "string") return fallback || "#";
    const trimmed = url.trim();
    if (/^(https?:\/\/|mailto:|\.{0,2}\/)/i.test(trimmed)) return trimmed;
    return fallback || "#";
  }

  function escapeHtml(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  /* ---- Theme Engine ---- */
  function getTheme() {
    return document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
  }

  function applyTheme(theme, persist = false) {
    const mode = theme === "dark" ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", mode);

    const meta = $("metaThemeColor");
    if (meta) meta.setAttribute("content", mode === "dark" ? "#0B132B" : "#FAFBFB");

    const label = $("themeLabel");
    if (label) label.textContent = mode === "dark" ? "Light" : "Night";

    const eyebrow = $("heroEyebrow");
    if (eyebrow) {
      eyebrow.textContent =
        mode === "dark"
          ? profile.eyebrowDark || "01 · Introduction · Moonlit Edition"
          : profile.eyebrowLight || "01 · Introduction · Morning Edition";
    }

    const quoteEl = $("themeQuote");
    if (quoteEl) {
      const q =
        mode === "dark"
          ? profile.quotes?.dark || "Calm moonlight over enduring craft."
          : profile.quotes?.light || "Quiet stillness reveals the clearest path.";
      quoteEl.textContent = `“${q}”`;
    }

    if (persist) {
      try {
        localStorage.setItem(THEME_KEY, mode);
      } catch (e) {}
    }

    initParticles();
  }

  function initThemeDefault() {
    var param = null;
    try {
      param = new URLSearchParams(window.location.search).get("theme");
    } catch (e) {}
    if (param === "light" || param === "dark") {
      applyTheme(param, false);
      return;
    }
    let saved = null;
    try {
      saved = localStorage.getItem(THEME_KEY);
    } catch (e) {}
    if (saved === "light" || saved === "dark") {
      applyTheme(saved, false);
    } else if (profile.defaultTheme === "light" || profile.defaultTheme === "dark") {
      applyTheme(profile.defaultTheme, false);
    } else {
      const sysDark =
        window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
      applyTheme(sysDark ? "dark" : "light", false);
    }

    if (window.matchMedia) {
      const mq = window.matchMedia("(prefers-color-scheme: dark)");
      const handler = (ev) => {
        try {
          if (!localStorage.getItem(THEME_KEY)) {
            applyTheme(ev.matches ? "dark" : "light", false);
          }
        } catch (e) {}
      };
      if (mq.addEventListener) mq.addEventListener("change", handler);
    }
  }

  /* ---- Motion Toggle ---- */
  function syncMotionUi() {
    document.body.classList.toggle("motion-paused", !motionEnabled);
    const btn = $("motionToggle");
    const lbl = $("motionLabel");
    if (btn) btn.setAttribute("aria-pressed", String(motionEnabled));
    if (lbl) lbl.textContent = motionEnabled ? "Calm" : "Still";
  }

  /* ---- Profile Hydration ---- */
  function hydrateProfile() {
    const name = profile.name || "Your Name";
    document.title = `${name} — Introduction & Resume`;

    $("brandName").textContent = name;
    $("heroName").textContent = name;
    $("heroRole").textContent = profile.role || "Software Engineer";
    $("heroSummary").textContent = profile.summary || "";
    $("aboutExtended").textContent = profile.aboutExtended || "";
    $("availabilityTag").textContent = profile.availability || "Available";
    $("contactEmailText").textContent = profile.email || "hello@yourname.dev";
    $("footerCopy").textContent = `© ${new Date().getFullYear()} ${name} · ${profile.location || ""}`.replace(/\s·\s$/, "");

    const gh = safeUrl(profile.githubUrl);
    const li = safeUrl(profile.linkedinUrl);
    const kg = safeUrl(profile.kaggleUrl);
    const cr = safeUrl(profile.credlyUrl);
    ["heroGithubLink", "contactGithub"].forEach((id) => {
      const el = $(id);
      if (el) el.href = gh;
    });
    ["heroLinkedinLink", "contactLinkedin"].forEach((id) => {
      const el = $(id);
      if (el) el.href = li;
    });
    ["heroKaggleLink", "contactKaggle"].forEach((id) => {
      const el = $(id);
      if (el) el.href = kg;
    });
    ["heroCredlyLink", "contactCredly", "credlyProfileLink"].forEach((id) => {
      const el = $(id);
      if (el) el.href = cr;
    });

    // Optional direct PDF link inside resume modal
    const pdfBtn = $("directPdfLink");
    if (pdfBtn && profile.resumePdfUrl) {
      pdfBtn.href = safeUrl(profile.resumePdfUrl);
      pdfBtn.hidden = false;
    }

    // Stats
    const statsEl = $("heroStats");
    statsEl.innerHTML = (profile.stats || [])
      .map(
        (s) =>
          `<div class="stat-item"><b>${escapeHtml(s.value)}</b><span>${escapeHtml(s.label)}</span></div>`
      )
      .join("");

    // Experience ledger
    const expEl = $("experienceList");
    expEl.innerHTML = (profile.experience || [])
      .map((item) => {
        const bullets = (item.highlights || [])
          .map((pt) => `<li>${escapeHtml(pt)}</li>`)
          .join("");
        return `
          <article class="ledger-item">
            <div class="ledger-period">${escapeHtml(item.period)}</div>
            <div>
              <h3 class="ledger-role">${escapeHtml(item.role)}</h3>
              <div class="ledger-org">${escapeHtml(item.org)}${item.location ? " · " + escapeHtml(item.location) : ""}</div>
              ${bullets ? `<ul class="ledger-points">${bullets}</ul>` : ""}
            </div>
            ${item.tag ? `<span class="ledger-tag">${escapeHtml(item.tag)}</span>` : ""}
          </article>
        `;
      })
      .join("");

    // Education
    const eduEl = $("educationList");
    eduEl.innerHTML = (profile.education || [])
      .map(
        (ed) => `
        <div class="edu-item">
          <b>${escapeHtml(ed.degree)}</b>
          <div class="edu-org">${escapeHtml(ed.institution)}</div>
          <div class="edu-meta">${escapeHtml(ed.period)}${ed.note ? " · " + escapeHtml(ed.note) : ""}</div>
        </div>
      `
      )
      .join("");

    // Skills
    const skillsEl = $("skillsGrid");
    skillsEl.innerHTML = (profile.skills || [])
      .map(
        (group) => `
        <article class="skill-card reveal">
          <h3 class="skill-group-title">${escapeHtml(group.group)}</h3>
          <div class="skill-chips">
            ${(group.items || [])
              .map(
                (sk, i) =>
                  `<span class="skill-chip${i < 2 ? " hl" : ""}">${escapeHtml(sk)}</span>`
              )
              .join("")}
          </div>
        </article>
      `
      )
      .join("");

    renderProjectFilters();
    renderProjects();
    renderCertifications();
    renderKaggleStrip();
    renderPrintableCv();
  }

  /* ---- Verified Certifications (Credly / Badgr) ---- */
  function renderCertifications() {
    const grid = $("certsGrid");
    if (!grid) return;
    const certs = Array.isArray(profile.certifications) ? profile.certifications : [];
    grid.innerHTML = certs
      .map(
        (c) => `
        <article class="cert-card reveal">
          <div class="cert-top">
            <span class="cert-seal" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                <circle cx="12" cy="9" r="5"/>
                <path d="M9 13.5L8 21l4-2.2L16 21l-1-7.5"/>
              </svg>
            </span>
            <span class="cert-cat">${escapeHtml(c.category || c.platform || "Verified")}</span>
          </div>
          <h3 class="cert-title">${escapeHtml(c.title)}</h3>
          <div class="cert-issuer">${escapeHtml(c.issuer)}</div>
          <div class="cert-date">Issued ${escapeHtml(c.issued)}${c.expiry ? " · " + escapeHtml(c.expiry) : ""}</div>
          ${
            c.verifyUrl
              ? `<a class="cert-verify" href="${escapeHtml(safeUrl(c.verifyUrl))}" target="_blank" rel="noopener noreferrer">Verify Credential ↗</a>`
              : ""
          }
        </article>`
      )
      .join("");
  }

  /* ---- Kaggle Profile Snapshot Strip ---- */
  function renderKaggleStrip() {
    const el = $("kaggleStrip");
    const k = profile.kaggle;
    if (!el || !k) return;
    const badgeChips = (k.featuredBadges || [])
      .map((b) => `<span class="kaggle-badge-chip">${escapeHtml(b)}</span>`)
      .join("");
    el.innerHTML = `
      <div>
        <div class="kaggle-head">
          <h3 class="kaggle-title">Kaggle · @${escapeHtml(k.handle)}</h3>
          <span class="kaggle-tier">${escapeHtml(k.tier || "")}</span>
        </div>
        <p class="kaggle-motto">“${escapeHtml(k.motto || "")}” — ${escapeHtml(k.competition)}: Private Score <b>${escapeHtml(k.score)}</b> (${escapeHtml(k.version)} · ${escapeHtml(k.views)}).</p>
        <div class="featured-actions">
          <a class="btn-ghost" href="${escapeHtml(safeUrl(k.url))}" target="_blank" rel="noopener noreferrer">Kaggle Profile ↗</a>
          <a class="link-underline" style="align-self:center;" href="${escapeHtml(safeUrl(k.notebookUrl))}" target="_blank" rel="noopener noreferrer">Notebook: ${escapeHtml(k.notebookTitle)} ↗</a>
        </div>
      </div>
      <div class="kaggle-badges">
        <span class="kaggle-badge-chip count">${escapeHtml(k.totalBadges)} Kaggle Badges</span>
        ${badgeChips}
      </div>
    `;
  }

  /* ---- Projects & Filtering ---- */
  function getCategories() {
    const set = new Set(["All"]);
    projectsData.forEach((p) => {
      if (p.category) set.add(p.category);
    });
    return Array.from(set);
  }

  function renderProjectFilters() {
    const bar = $("projectFilters");
    const cats = getCategories();
    bar.innerHTML = cats
      .map(
        (cat) => `
        <button type="button" role="tab" aria-selected="${cat === activeProjectCategory}"
          class="filter-pill${cat === activeProjectCategory ? " active" : ""}"
          data-cat="${escapeHtml(cat)}">${escapeHtml(cat)}</button>`
      )
      .join("");

    bar.querySelectorAll(".filter-pill").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeProjectCategory = btn.getAttribute("data-cat") || "All";
        renderProjectFilters();
        renderProjects();
      });
    });
  }

  function renderProjects() {
    const slot = $("featuredProjectSlot");
    const grid = $("projectsGrid");
    const filtered =
      activeProjectCategory === "All"
        ? projectsData
        : projectsData.filter((p) => p.category === activeProjectCategory);

    // Highlight the featured Kaggle+GitHub project inside the spotlight banner when visible
    const featured = filtered.find((p) => p.featured);
    const rest = featured ? filtered.filter((p) => p !== featured) : filtered;

    if (slot) {
      if (featured) {
        const k = profile.kaggle || {};
        const fIdx = projectsData.indexOf(featured);
        slot.hidden = false;
        slot.innerHTML = `
          <article class="featured-card">
            <div>
              <div class="featured-eyebrow">★ Featured · ${escapeHtml(featured.category || "ML")} · ${escapeHtml(featured.year || "")}</div>
              <h3 class="featured-title">${escapeHtml(featured.title)}</h3>
              <div class="featured-sub">${escapeHtml(featured.subtitle || "")}</div>
              <p class="featured-summary">${escapeHtml(featured.summary || "")}</p>
              <div class="proj-stack">${(featured.stack || []).map((t) => `<span>${escapeHtml(t)}</span>`).join("")}</div>
              <div class="featured-actions">
                ${featured.liveUrl ? `<a class="btn-primary" href="${escapeHtml(safeUrl(featured.liveUrl))}" target="_blank" rel="noopener noreferrer">${escapeHtml(featured.liveLabel || "Live Demo ↗")}</a>` : ""}
                ${featured.repoUrl ? `<a class="btn-ghost" href="${escapeHtml(safeUrl(featured.repoUrl))}" target="_blank" rel="noopener noreferrer">GitHub Repo ↗</a>` : ""}
                <button type="button" class="link-underline" style="align-self:center;" data-feat-idx="${fIdx}">Full details →</button>
              </div>
            </div>
            <div class="featured-aside">
              <div>
                <span class="featured-score">${escapeHtml(k.score || featured.metric || "")}</span>
                <span class="featured-score-label">Home Credit Private Score · ${escapeHtml(k.version || "")}</span>
              </div>
              <div class="featured-meta-list">
                <div><b>Views</b>${escapeHtml(k.views || "—")}</div>
                <div><b>Runtime</b>${escapeHtml(k.runtime || "—")}</div>
                <div><b>License</b>${escapeHtml(k.license || "Apache 2.0")}</div>
                <div><b>Language</b>Python</div>
              </div>
            </div>
          </article>`;
        const dBtn = slot.querySelector("[data-feat-idx]");
        if (dBtn) {
          dBtn.addEventListener("click", () => openProjectModal(featured, dBtn));
        }
      } else {
        slot.hidden = true;
        slot.innerHTML = "";
      }
    }

    grid.innerHTML = rest
      .map((p) => {
        const originalIdx = projectsData.indexOf(p);
        return `
          <button type="button" class="project-card reveal in" data-proj-idx="${originalIdx}">
            <div class="proj-meta">
              <span>${escapeHtml(p.category || "Project")}</span>
              <span>${escapeHtml(p.year || "")}</span>
            </div>
            <h3 class="proj-title">${escapeHtml(p.title)}</h3>
            <div class="proj-sub">${escapeHtml(p.subtitle || "")}</div>
            <p class="proj-summary">${escapeHtml(p.summary || "")}</p>
            <div class="proj-stack">
              ${(p.stack || []).slice(0, 4).map((t) => `<span>${escapeHtml(t)}</span>`).join("")}
            </div>
            <span class="proj-cta">View details →</span>
          </button>
        `;
      })
      .join("");

    grid.querySelectorAll(".project-card").forEach((card) => {
      card.addEventListener("click", () => {
        const idx = Number(card.getAttribute("data-proj-idx"));
        if (!Number.isNaN(idx) && projectsData[idx]) {
          openProjectModal(projectsData[idx], card);
        }
      });
    });
  }

  /* ---- Optional Live Public GitHub Repo Sync ---- */
  async function syncGithubReposIfEnabled() {
    if (!profile.enableLiveGithubSync || !profile.githubUsername) return;
    try {
      const url = `https://api.github.com/users/${encodeURIComponent(profile.githubUsername)}/repos?sort=updated&per_page=6`;
      const res = await fetch(url, { headers: { Accept: "application/vnd.github+json" } });
      if (!res.ok) return;
      const repos = await res.json();
      const filtered = repos.filter((r) => !r.fork).slice(0, 6);
      if (!filtered.length) return;
      projectsData = filtered.map((r) => ({
        title: r.name,
        subtitle: r.language || "Open Source Repository",
        category: r.language || "Open Source",
        year: r.updated_at ? String(r.updated_at).slice(0, 4) : "",
        stack: [r.language, r.stargazers_count ? `★ ${r.stargazers_count}` : null].filter(Boolean),
        summary: r.description || "Public repository hosted on GitHub.",
        highlights: [
          `Updated ${r.updated_at ? new Date(r.updated_at).toLocaleDateString() : "recently"}`,
          `Default branch: ${r.default_branch || "main"}`
        ],
        liveUrl: r.homepage || "",
        repoUrl: r.html_url
      }));
      renderProjectFilters();
      renderProjects();
      renderPrintableCv();
    } catch (e) {
      // Silently keep curated projects from data/profile.js
    }
  }

  /* ---- Printable ATS-Clean CV Renderer ---- */
  function renderPrintableCv() {
    const cv = $("printableCv");
    const cleanEmail = profile.email && !String(profile.email).includes("example.com") ? profile.email : "";
    const linksLine = [cleanEmail, profile.location, profile.githubUrl, profile.linkedinUrl, profile.kaggleUrl, profile.credlyUrl]
      .filter(Boolean)
      .join(" · ");

    const certsHtml = (profile.certifications || [])
      .map(
        (c) => `
        <div class="cv-entry">
          <div class="cv-entry-top">
            <span>${escapeHtml(c.title)} — ${escapeHtml(c.issuer)}</span>
            <span>${escapeHtml(c.issued)}</span>
          </div>
          <div class="cv-skills-line">${escapeHtml(c.verifyUrl || "")}${c.expiry ? " · " + escapeHtml(c.expiry) : ""}</div>
        </div>`
      )
      .join("");

    cv.innerHTML = `
      <div class="cv-header">
        <h2>${escapeHtml(profile.name || "Sunny Kumar")}</h2>
        <div class="cv-role">${escapeHtml(profile.role || "")}</div>
        <div class="cv-links">${escapeHtml(linksLine)}</div>
      </div>

      <div class="cv-section">
        <h3>Summary</h3>
        <p class="cv-skills-line">${escapeHtml(profile.summary || "")}</p>
      </div>

      <div class="cv-section">
        <h3>Selected Projects &amp; Kaggle</h3>
        ${projectsData
          .slice(0, 5)
          .map(
            (p) => `
          <div class="cv-entry">
            <div class="cv-entry-top">
              <span>${escapeHtml(p.title)} — ${escapeHtml(p.subtitle || "")}</span>
              <span>${escapeHtml(p.year || "")}</span>
            </div>
            <p class="cv-skills-line">${escapeHtml(p.summary || "")} (${escapeHtml((p.stack || []).join(", "))})</p>
          </div>`
          )
          .join("")}
      </div>

      ${certsHtml ? `<div class="cv-section"><h3>Certifications</h3>${certsHtml}</div>` : ""}

      <div class="cv-section">
        <h3>Technical Skills</h3>
        ${(profile.skills || [])
          .map(
            (g) =>
              `<p class="cv-skills-line"><b>${escapeHtml(g.group)}:</b> ${escapeHtml((g.items || []).join(", "))}</p>`
          )
          .join("")}
      </div>

      <div class="cv-section">
        <h3>Experience</h3>
        ${(profile.experience || [])
          .map(
            (e) => `
          <div class="cv-entry">
            <div class="cv-entry-top">
              <span>${escapeHtml(e.role)}</span>
              <span>${escapeHtml(e.period)}</span>
            </div>
            <div class="cv-entry-org">${escapeHtml(e.org)}${e.location ? " · " + escapeHtml(e.location) : ""}</div>
            <ul>${(e.highlights || []).map((pt) => `<li>${escapeHtml(pt)}</li>`).join("")}</ul>
          </div>`
          )
          .join("")}
      </div>

      <div class="cv-section">
        <h3>Education</h3>
        ${(profile.education || [])
          .map(
            (ed) => `
          <div class="cv-entry">
            <div class="cv-entry-top">
              <span>${escapeHtml(ed.degree)}</span>
              <span>${escapeHtml(ed.period)}</span>
            </div>
            <div class="cv-entry-org">${escapeHtml(ed.institution)}${ed.note ? " · " + escapeHtml(ed.note) : ""}</div>
          </div>`
          )
          .join("")}
      </div>
    `;
  }

  /* ---- Modals ---- */
  function openModal(modalEl, triggerEl) {
    lastFocusedEl = triggerEl || document.activeElement;
    modalEl.hidden = false;
    document.body.style.overflow = "hidden";
    const closeBtn = modalEl.querySelector("[data-close-modal]");
    if (closeBtn) closeBtn.focus();
  }

  function closeAllModals() {
    ["projectModal", "resumeModal"].forEach((id) => {
      const m = $(id);
      if (m) m.hidden = true;
    });
    document.body.style.overflow = "";
    if (lastFocusedEl && typeof lastFocusedEl.focus === "function") {
      lastFocusedEl.focus();
      lastFocusedEl = null;
    }
  }

  function openProjectModal(proj, triggerEl) {
    $("projModalMeta").textContent = `${proj.category || "Project"}${proj.year ? " · " + proj.year : ""}`;
    $("projModalTitle").textContent = proj.title || "Project";

    const links = [];
    if (proj.liveUrl) {
      links.push(`<a class="btn-primary" href="${escapeHtml(safeUrl(proj.liveUrl))}" target="_blank" rel="noopener noreferrer">${escapeHtml(proj.liveLabel || "Live Demo ↗")}</a>`);
    }
    if (proj.repoUrl) {
      links.push(`<a class="btn-ghost" href="${escapeHtml(safeUrl(proj.repoUrl))}" target="_blank" rel="noopener noreferrer">Source Code ↗</a>`);
    }

    $("projModalBody").innerHTML = `
      <p style="color:var(--accent-alt);font-weight:500;margin-bottom:8px;">${escapeHtml(proj.subtitle || "")}</p>
      <p>${escapeHtml(proj.summary || "")}</p>
      ${
        proj.highlights && proj.highlights.length
          ? `<ul class="modal-highlights">${proj.highlights.map((h) => `<li>${escapeHtml(h)}</li>`).join("")}</ul>`
          : ""
      }
      <div class="proj-stack">${(proj.stack || []).map((t) => `<span>${escapeHtml(t)}</span>`).join("")}</div>
      ${links.length ? `<div class="modal-links">${links.join("")}</div>` : ""}
    `;
    openModal($("projectModal"), triggerEl);
  }

  /* ---- Toast ---- */
  let toastTimer = null;
  function showToast(msg) {
    const el = $("toast");
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 2400);
  }

  /* ---- Live Local Clock ---- */
  function updateClock() {
    const el = $("liveClock");
    if (!el) return;
    try {
      const time = new Date().toLocaleTimeString("en-GB", {
        timeZone: profile.timezone || "Asia/Kolkata",
        hour12: false
      });
      el.textContent = `${time} ${profile.timezoneLabel || "IST"}`.trim();
    } catch (e) {
      el.textContent = new Date().toLocaleTimeString("en-GB", { hour12: false });
    }
  }

  /* ---- Calm Ambient Particle Engine (mobile-optimized, no URL-bar reset flicker) ---- */
  const canvas = $("ambientCanvas");
  const ctx = canvas.getContext("2d");
  let particles = [];
  let rafId = null;
  let lastCanvasW = 0;
  let canvasW = 0;
  let canvasH = 0;

  function resizeCanvas(force = false) {
    const nextW = window.innerWidth;
    const nextH = window.innerHeight;
    // Ignore mobile address-bar vertical-only height changes so petals never flash/reset mid-scroll
    if (!force && lastCanvasW && Math.abs(nextW - lastCanvasW) < 12 && nextW <= 960) {
      return;
    }
    lastCanvasW = nextW;
    canvasW = nextW;
    canvasH = nextH;
    const isMobile = nextW <= 960;
    const dpr = isMobile ? 1 : Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.max(1, Math.round(nextW * dpr));
    canvas.height = Math.max(1, Math.round(nextH * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function initParticles() {
    resizeCanvas(true);
    const count = canvasW < 640 ? 12 : 24;
    particles = Array.from({ length: count }, () => ({
      x: Math.random() * canvasW,
      y: Math.random() * canvasH,
      r: 2 + Math.random() * 4.2,
      vx: (Math.random() - 0.35) * 0.42,
      vy: 0.2 + Math.random() * 0.4,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 0.02,
      alpha: 0.24 + Math.random() * 0.38
    }));
  }

  function drawFrame() {
    ctx.clearRect(0, 0, canvasW, canvasH);
    if (motionEnabled && !document.hidden) {
      const isDark = getTheme() === "dark";
      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy * 0.6;
        p.rot += p.vrot;
        if (p.y > canvasH + 16) {
          p.y = -12;
          p.x = Math.random() * canvasW;
        }
        if (p.x > canvasW + 16) p.x = -12;
        if (p.x < -16) p.x = canvasW + 12;

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = isDark ? (p.r > 4.2 ? "#F2D4FC" : "#C98EDF") : "#7FA4AA";
        ctx.beginPath();
        ctx.ellipse(0, 0, p.r * 1.15, p.r * 0.46, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
    rafId = requestAnimationFrame(drawFrame);
  }

  /* ---- Scroll Progress & Silky GPU Backdrop Handling (no <html> CSS var thrashing!) ---- */
  const backdropEl = $("heroBackdrop");
  const progressBarEl = $("scrollProgress");
  let stableViewportH = window.innerHeight || 800;

  function isMobileLayout() {
    return window.innerWidth <= 960;
  }

  function updateScrollEffects() {
    const scrollTop = window.scrollY || document.documentElement.scrollTop;
    const docH = document.documentElement.scrollHeight - window.innerHeight;
    const pct = docH > 0 ? Math.min(100, (scrollTop / docH) * 100) : 0;
    if (progressBarEl) progressBarEl.style.width = `${pct.toFixed(1)}%`;

    if (!backdropEl) return;

    if (isMobileLayout()) {
      // Mobile: backdrop uses position:absolute to slide natively 1:1 with the page at 60/120fps.
      // Only toggle animation pause once scrolled well past the hero to save battery & GPU.
      backdropEl.style.opacity = "";
      backdropEl.classList.toggle("is-hidden", scrollTop > stableViewportH * 1.25);
      return;
    }

    // Desktop: smoothstep fade directly on the GPU-promoted backdrop element (zero style recalc on <html>)
    const fadeRange = Math.max(stableViewportH * 1.15, 560);
    const t = Math.max(0, Math.min(1, scrollTop / fadeRange));
    const eased = t * t * (3 - 2 * t);
    const fadeVal = Math.max(0, 1 - eased);
    backdropEl.style.opacity = fadeVal.toFixed(3);
    backdropEl.classList.toggle("is-hidden", fadeVal <= 0.02);
  }

  let scrollTicking = false;
  function onScroll() {
    if (scrollTicking) return;
    scrollTicking = true;
    requestAnimationFrame(() => {
      updateScrollEffects();
      scrollTicking = false;
    });
  }

  function setupObservers() {
    const reveals = Array.from(document.querySelectorAll(".reveal"));
    if ("IntersectionObserver" in window) {
      const deferThreshold = window.innerHeight * 1.1;
      const toObserve = [];
      reveals.forEach((el) => {
        if (el.getBoundingClientRect().top >= deferThreshold) {
          el.classList.add("reveal-deferred");
          toObserve.push(el);
        }
      });

      if (toObserve.length) {
        const revealObs = new IntersectionObserver(
          (entries) => {
            entries.forEach((entry) => {
              if (entry.isIntersecting) {
                entry.target.classList.add("in");
                revealObs.unobserve(entry.target);
              }
            });
          },
          { threshold: 0.05, rootMargin: "0px 0px 40px 0px" }
        );
        toObserve.forEach((el) => revealObs.observe(el));
      }
    }

    const navLinks = document.querySelectorAll("[data-nav]");
    const spyObs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const id = entry.target.id;
            navLinks.forEach((a) =>
              a.classList.toggle("active", a.getAttribute("data-nav") === id)
            );
          }
        });
      },
      { rootMargin: "-40% 0px -50% 0px", threshold: 0.01 }
    );
    document.querySelectorAll(".section-spy").forEach((sec) => spyObs.observe(sec));
  }

  /* ---- Events ---- */
  function bindEvents() {
    $("themeToggle").addEventListener("click", () => {
      const next = getTheme() === "dark" ? "light" : "dark";
      applyTheme(next, true);
      showToast(next === "dark" ? "Moonlit Blossom Citadel" : "Frieren Misty Sanctuary");
    });

    $("motionToggle").addEventListener("click", () => {
      motionEnabled = !motionEnabled;
      try {
        localStorage.setItem(MOTION_KEY, motionEnabled ? "on" : "off");
      } catch (e) {}
      syncMotionUi();
      showToast(motionEnabled ? "Calm motion enabled" : "Calm motion paused");
    });

    ["openResumeBtnTop", "openResumeBtnHero", "openResumeBtnSection", "openResumeBtnFooter", "openResumeBtnMobile"].forEach(
      (id) => {
        const el = $(id);
        if (el) el.addEventListener("click", () => openModal($("resumeModal"), el));
      }
    );

    $("printResumeBtn").addEventListener("click", () => window.print());

    $("copyEmailBtn").addEventListener("click", async () => {
      const email = profile.email || "hello@yourname.dev";
      try {
        await navigator.clipboard.writeText(email);
        showToast("Email copied: " + email);
      } catch (e) {
        window.location.href = `mailto:${email}`;
      }
    });

    document.querySelectorAll("[data-close-modal]").forEach((btn) => {
      btn.addEventListener("click", closeAllModals);
    });
    ["projectModal", "resumeModal"].forEach((id) => {
      $(id).addEventListener("click", (e) => {
        if (e.target === $(id)) closeAllModals();
      });
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeAllModals();
    });

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", () => {
      if (Math.abs(window.innerWidth - lastCanvasW) >= 12 || window.innerWidth > 960) {
        stableViewportH = window.innerHeight || stableViewportH;
      }
      resizeCanvas(false);
      updateScrollEffects();
    }, { passive: true });
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden && !rafId) rafId = requestAnimationFrame(drawFrame);
    });
  }

  /* ---- Boot ---- */
  hydrateProfile();
  initThemeDefault();
  syncMotionUi();
  bindEvents();
  setupObservers();
  updateClock();
  setInterval(updateClock, 1000);
  updateScrollEffects();
  initParticles();
  rafId = requestAnimationFrame(drawFrame);
  syncGithubReposIfEnabled();
})();

(() => {
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const htmlEl = document.documentElement;

  /* -------------------------------------------------------------
     1. Single-symbol Light / Dark theme toggle (Day <-> Night Bridge)
  ------------------------------------------------------------- */
  const themeToggle = document.getElementById("themeToggle");

  function applyTheme(theme) {
    const clean = theme === "dark" ? "dark" : "light";
    htmlEl.dataset.theme = clean;
    try {
      localStorage.setItem("tf_theme", clean);
    } catch {}
    themeToggle?.setAttribute(
      "aria-label",
      clean === "dark" ? "Switch to light mode" : "Switch to dark mode"
    );
  }

  applyTheme(htmlEl.dataset.theme || "light");
  themeToggle?.addEventListener("click", () => {
    const next = htmlEl.dataset.theme === "dark" ? "light" : "dark";
    applyTheme(next);
  });

  /* -------------------------------------------------------------
     2. Floating topbar transition, active nav & right-side page dots
  ------------------------------------------------------------- */
  const topbar = document.getElementById("topbar");
  const navLinks = [...document.querySelectorAll(".nav-pill a[data-nav]")];
  const pageDots = [...document.querySelectorAll(".page-dot[data-dot]")];
  const snapSections = [...document.querySelectorAll(".snap-section[id]")];

  function onScroll() {
    topbar?.classList.toggle("is-scrolled", window.scrollY > window.innerHeight * 0.25);
    const marker = window.scrollY + window.innerHeight * 0.45;
    let activeId = "hello";
    for (const sec of snapSections) {
      if (marker >= sec.offsetTop) activeId = sec.id;
    }
    navLinks.forEach((a) => {
      a.classList.toggle("is-active", a.dataset.nav === activeId);
    });
    pageDots.forEach((dot) => {
      dot.classList.toggle("is-active", dot.dataset.dot === activeId);
    });
  }

  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll, { passive: true });
  onScroll();

  /* -------------------------------------------------------------
     3. Calm scroll reveals (instant on narrow mobile so tall sections never stall)
  ------------------------------------------------------------- */
  const reveals = document.querySelectorAll(".reveal");
  if (prefersReducedMotion || window.innerWidth <= 680) {
    reveals.forEach((el) => el.classList.add("is-visible"));
  } else {
    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const delay = Number(entry.target.dataset.delay || 0);
          window.setTimeout(() => entry.target.classList.add("is-visible"), delay);
          obs.unobserve(entry.target);
        });
      },
      { threshold: 0.01, rootMargin: "0px 0px -8px 0px" }
    );
    reveals.forEach((el) => obs.observe(el));
  }

  /* -------------------------------------------------------------
     4. Project Category Filters (reset carousel scroll on mobile)
  ------------------------------------------------------------- */
  const filterChips = [...document.querySelectorAll(".filter-chip")];
  const workGrid = document.querySelector(".work-grid");
  const workCards = [...document.querySelectorAll(".work-grid .work-card")];

  filterChips.forEach((btn) => {
    btn.addEventListener("click", () => {
      const filter = btn.dataset.filter;
      filterChips.forEach((b) => b.classList.toggle("is-active", b === btn));
      workCards.forEach((card) => {
        const tags = (card.dataset.tags || "").split(" ");
        const visible = filter === "all" || tags.includes(filter);
        card.classList.toggle("is-hidden", !visible);
        if (visible) card.classList.add("is-visible");
      });
      if (workGrid) workGrid.scrollTo({ left: 0, behavior: "smooth" });
    });
  });
})();

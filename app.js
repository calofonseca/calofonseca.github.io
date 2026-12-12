(() => {
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const htmlEl = document.documentElement;

  /* -------------------------------------------------------------
     1. Light / Dark theme pill (triggers Day <-> Night Porto Bridge)
  ------------------------------------------------------------- */
  const themeButtons = [...document.querySelectorAll("[data-theme-set]")];

  function applyTheme(theme) {
    const clean = theme === "dark" ? "dark" : "light";
    htmlEl.dataset.theme = clean;
    try {
      localStorage.setItem("tf_theme", clean);
    } catch {}
    themeButtons.forEach((btn) => {
      btn.setAttribute("aria-pressed", String(btn.dataset.themeSet === clean));
    });
  }

  applyTheme(htmlEl.dataset.theme || "light");
  themeButtons.forEach((btn) => {
    btn.addEventListener("click", () => applyTheme(btn.dataset.themeSet));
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
    const marker = window.scrollY + window.innerHeight * 0.42;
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
     3. Calm scroll reveals
  ------------------------------------------------------------- */
  const reveals = document.querySelectorAll(".reveal");
  if (prefersReducedMotion) {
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
      { threshold: 0.12, rootMargin: "0px 0px -24px 0px" }
    );
    reveals.forEach((el) => obs.observe(el));
  }

  /* -------------------------------------------------------------
     4. Horizontal Interactive Command Line
  ------------------------------------------------------------- */
  const outputEl = document.getElementById("terminalOutput");
  const formEl = document.getElementById("terminalForm");
  const inputEl = document.getElementById("terminalInput");
  const cmdChips = [...document.querySelectorAll(".cmd-chip")];

  const COMMANDS = {
    whoami: [
      "Tiago Fonseca (Porto, Portugal · UTC+0 · EU citizen)",
      "AI systems engineer, RL researcher and technical lead.",
      "PhD in Informatics Engineering at FEUP (final stage, thesis under review).",
      "Led up to 7 researchers and engineers at SoftCPS (ISEP / INESC TEC).",
      "Supervised 25 BSc/MSc theses and taught 325 students at ISEP."
    ],
    work: [
      "batuta       -> async FastAPI + PostgreSQL + MCP job orchestrator (K8s, Blackwell, SLURM)",
      "citylearn    -> LF Energy open-source RL benchmark (666 stars, 20k+ 6m PyPI downloads)",
      "algorithms   -> PyTorch TI-MARL, MADDPG, MATD3, Transformer RL and MILP oracles",
      "energaize_ui -> Apache-2.0 React 18 / TypeScript operations console",
      "production   -> 6 async FastAPI microservices, 4 RabbitMQ brokers, ONNX + fail-safe"
    ],
    stack: [
      "ml & rl   -> Python 3.11+, PyTorch, Gymnasium, TI-MARL, MPC/MILP, ONNX Runtime",
      "systems   -> async FastAPI, PostgreSQL, RabbitMQ, Docker, Kubernetes, SLURM, MLflow, MCP",
      "frontend  -> TypeScript, React 18",
      "quality   -> pytest (1,654 checks in CityLearn), strict mypy, ruff, GitHub Actions, Linear"
    ],
    papers: [
      "19 peer-reviewed publications · 287 citations (Google Scholar)",
      "[2026] CityLearn v3 (arXiv:2609.21570)",
      "[2025] Control of Renewable Energy Communities using AI (IEEE ETFA)",
      "[2025] EVLearn: Electric Vehicle Simulation in CityLearn (Energy Informatics 8)",
      "[2024] EnergAIze: MADDPG for Vehicle-to-Grid Management (IEEE SmartGridComm)"
    ],
    help: [
      "Available commands: whoami, work, stack, papers, cv, theme, clear"
    ]
  };

  let typingTimer = null;

  function appendLine(text, cls) {
    if (!outputEl) return;
    const p = document.createElement("p");
    p.className = `term-line ${cls}`;
    p.textContent = text;
    outputEl.appendChild(p);
    outputEl.scrollTop = outputEl.scrollHeight;
  }

  function runCommand(rawCmd, replace = false) {
    const cmd = rawCmd.trim().toLowerCase();
    if (!cmd || !outputEl) return;
    if (typingTimer) {
      window.clearTimeout(typingTimer);
      typingTimer = null;
    }

    if (cmd === "clear") {
      outputEl.innerHTML = "";
      appendLine("Type a command or click a shortcut above (try whoami or help).", "term-muted");
      cmdChips.forEach((c) => c.classList.remove("is-active"));
      return;
    }

    if (cmd === "theme") {
      const next = htmlEl.dataset.theme === "dark" ? "light" : "dark";
      applyTheme(next);
      appendLine(`$ ${cmd}`, "term-cmd");
      appendLine(`Switched theme to ${next}.`, "term-out");
      return;
    }

    if (cmd === "cv") {
      appendLine(`$ ${cmd}`, "term-cmd");
      appendLine("Opening CV_Tiago_Fonseca.pdf in a new tab...", "term-out");
      window.open("./CV_Tiago_Fonseca.pdf", "_blank", "noopener");
      return;
    }

    if (replace) {
      outputEl.innerHTML = "";
    }

    cmdChips.forEach((c) => c.classList.toggle("is-active", c.dataset.cmd === cmd));
    appendLine(`$ ${cmd}`, "term-cmd");

    const lines = COMMANDS[cmd];
    if (!lines) {
      appendLine(`Command not found: ${cmd}. Try help.`, "term-muted");
      return;
    }

    if (prefersReducedMotion) {
      lines.forEach((line) => appendLine(line, "term-out"));
      return;
    }

    let i = 0;
    function step() {
      if (i >= lines.length) return;
      appendLine(lines[i], "term-out");
      i += 1;
      typingTimer = window.setTimeout(step, 50);
    }
    step();
  }

  cmdChips.forEach((chip) => {
    chip.addEventListener("click", () => {
      const cmd = chip.dataset.cmd;
      runCommand(cmd, cmd !== "clear");
    });
  });

  formEl?.addEventListener("submit", (e) => {
    e.preventDefault();
    const val = inputEl?.value || "";
    if (!val.trim()) return;
    runCommand(val, false);
    inputEl.value = "";
  });

  runCommand("whoami", true);

  /* -------------------------------------------------------------
     5. Project Category Filters
  ------------------------------------------------------------- */
  const filterChips = [...document.querySelectorAll(".filter-chip")];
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
    });
  });
})();

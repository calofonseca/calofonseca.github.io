(() => {
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* -------------------------------------------------------------
     1. Theme toggle & mobile menu
  ------------------------------------------------------------- */
  const htmlEl = document.documentElement;
  const themeToggle = document.getElementById("themeToggle");
  const savedTheme = localStorage.getItem("tf-theme");
  if (savedTheme === "light" || savedTheme === "dark") {
    htmlEl.setAttribute("data-theme", savedTheme);
  }

  themeToggle?.addEventListener("click", () => {
    const next = htmlEl.getAttribute("data-theme") === "dark" ? "light" : "dark";
    htmlEl.setAttribute("data-theme", next);
    localStorage.setItem("tf-theme", next);
    drawDispatchChart(true);
  });

  const mobileMenuBtn = document.getElementById("mobileMenuBtn");
  const mainNav = document.getElementById("mainNav");
  mobileMenuBtn?.addEventListener("click", () => {
    const open = mainNav.classList.toggle("is-open");
    mobileMenuBtn.setAttribute("aria-expanded", String(open));
  });
  mainNav?.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      mainNav.classList.remove("is-open");
      mobileMenuBtn?.setAttribute("aria-expanded", "false");
    });
  });

  /* -------------------------------------------------------------
     2. Scroll progress, sticky header, chapter rail & timeline fill
  ------------------------------------------------------------- */
  const scrollProgress = document.getElementById("scrollProgress");
  const siteHeader = document.getElementById("siteHeader");
  const railDots = [...document.querySelectorAll(".rail-dot")];
  const navLinks = [...document.querySelectorAll(".main-nav a[data-nav]")];
  const chapterSections = [...document.querySelectorAll("section[data-chapter]")];
  const timeline = document.getElementById("timeline");
  const timelineFill = document.getElementById("timelineFill");

  let activeSectionId = "intro";

  function updateScrollState() {
    const scrollY = window.scrollY;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const pct = docHeight > 0 ? Math.min(100, Math.max(0, (scrollY / docHeight) * 100)) : 0;
    if (scrollProgress) scrollProgress.style.width = `${pct}%`;
    siteHeader?.classList.toggle("is-scrolled", scrollY > 18);

    const mid = scrollY + window.innerHeight * 0.36;
    for (const sec of chapterSections) {
      const top = sec.offsetTop;
      const bottom = top + sec.offsetHeight;
      if (mid >= top && mid < bottom) {
        activeSectionId = sec.id;
        break;
      }
    }

    railDots.forEach((dot) => {
      dot.classList.toggle("is-active", dot.dataset.section === activeSectionId);
    });
    navLinks.forEach((link) => {
      link.classList.toggle("is-active", link.dataset.nav === activeSectionId);
    });

    if (timeline && timelineFill) {
      const rect = timeline.getBoundingClientRect();
      const viewH = window.innerHeight;
      const progress = Math.min(1, Math.max(0, (viewH * 0.72 - rect.top) / Math.max(1, rect.height)));
      timelineFill.style.height = `${progress * 100}%`;
    }
  }

  window.addEventListener("scroll", updateScrollState, { passive: true });
  window.addEventListener("resize", updateScrollState, { passive: true });
  updateScrollState();

  /* Keyboard chapter stepping (J / K) */
  document.addEventListener("keydown", (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const tag = (event.target?.tagName || "").toLowerCase();
    if (tag === "input" || tag === "textarea" || tag === "select") return;
    if (event.key !== "j" && event.key !== "k") return;

    const idx = chapterSections.findIndex((s) => s.id === activeSectionId);
    const nextIdx = event.key === "j"
      ? Math.min(chapterSections.length - 1, idx + 1)
      : Math.max(0, idx - 1);
    chapterSections[nextIdx]?.scrollIntoView({ behavior: prefersReducedMotion ? "auto" : "smooth" });
  });

  /* -------------------------------------------------------------
     3. Reveal observer & animated numeric counters
  ------------------------------------------------------------- */
  const reveals = document.querySelectorAll(".reveal");
  if (prefersReducedMotion) {
    reveals.forEach((el) => el.classList.add("is-visible"));
  } else {
    const revealObs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const delay = Number(entry.target.dataset.delay || 0);
          window.setTimeout(() => entry.target.classList.add("is-visible"), delay);
          revealObs.unobserve(entry.target);
        });
      },
      { threshold: 0.14, rootMargin: "0px 0px -36px 0px" }
    );
    reveals.forEach((el) => revealObs.observe(el));
  }

  function animateCounter(el) {
    const target = parseFloat(el.dataset.count || "0");
    const decimals = Number(el.dataset.decimals || 0);
    const suffix = el.dataset.suffix || "";
    if (prefersReducedMotion) {
      el.textContent = formatMetric(target, decimals, suffix);
      return;
    }
    const duration = 1150;
    const start = performance.now();
    function tick(now) {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      el.textContent = formatMetric(target * eased, decimals, suffix);
      if (t < 1) requestAnimationFrame(tick);
      else el.textContent = formatMetric(target, decimals, suffix);
    }
    requestAnimationFrame(tick);
  }

  function formatMetric(val, decimals, suffix) {
    const rounded = decimals > 0 ? val.toFixed(decimals) : Math.round(val).toLocaleString("en-US");
    return `${rounded}${suffix}`;
  }

  const counterEls = document.querySelectorAll("[data-count]");
  const counterObs = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        animateCounter(entry.target);
        counterObs.unobserve(entry.target);
      });
    },
    { threshold: 0.4 }
  );
  counterEls.forEach((el) => counterObs.observe(el));

  /* -------------------------------------------------------------
     4. Spotlight mouse tracking on cards
  ------------------------------------------------------------- */
  document.querySelectorAll(".spotlight-card").forEach((card) => {
    card.addEventListener("pointermove", (e) => {
      const rect = card.getBoundingClientRect();
      card.style.setProperty("--mx", `${e.clientX - rect.left}px`);
      card.style.setProperty("--my", `${e.clientY - rect.top}px`);
    });
  });

  /* -------------------------------------------------------------
     5. Hero terminal rotator
  ------------------------------------------------------------- */
  const terminalEl = document.getElementById("terminalRotator");
  const terminalCommands = [
    "deploy --policy ti-marl.onnx --sites 37",
    "citylearn eval --causality strict --sites 400",
    "batuta submit --slurm deucalion --mlflow",
    "pytest tests/ --strict-mypy # 1654 passed"
  ];
  let cmdIdx = 0;
  if (terminalEl && !prefersReducedMotion) {
    window.setInterval(() => {
      cmdIdx = (cmdIdx + 1) % terminalCommands.length;
      terminalEl.style.opacity = "0";
      window.setTimeout(() => {
        terminalEl.textContent = terminalCommands[cmdIdx];
        terminalEl.style.opacity = "1";
      }, 220);
    }, 3600);
  }

  /* -------------------------------------------------------------
     6. Hero Live Energy Grid Canvas (60fps semantic network)
  ------------------------------------------------------------- */
  const gridCanvas = document.getElementById("gridCanvas");
  if (gridCanvas) {
    const ctx = gridCanvas.getContext("2d");
    const nodeSpecs = [
      { id: "pv", label: "SOLAR PV", rx: 0.14, ry: 0.24, color: "#f59e0b" },
      { id: "bat", label: "BATTERY", rx: 0.32, ry: 0.72, color: "#10b981" },
      { id: "ev", label: "EV FLEET", rx: 0.56, ry: 0.18, color: "#38bdf8" },
      { id: "rl", label: "TI-MARL", rx: 0.52, ry: 0.52, color: "#10b981" },
      { id: "safe", label: "FAIL-SAFE", rx: 0.74, ry: 0.36, color: "#38bdf8" },
      { id: "homes", label: "37 HOMES", rx: 0.88, ry: 0.72, color: "#f59e0b" },
      { id: "grid", label: "LIVE GRID", rx: 0.18, ry: 0.84, color: "#38bdf8" }
    ];
    const edges = [
      [0, 3], [0, 1], [1, 3], [2, 3], [3, 4], [4, 5], [1, 6], [6, 3], [2, 4], [5, 1]
    ];
    const pulses = edges.map((edge, idx) => ({
      from: edge[0],
      to: edge[1],
      t: (idx * 0.17) % 1,
      speed: 0.0024 + (idx % 4) * 0.00055
    }));

    const mouse = { x: -999, y: -999 };
    window.addEventListener("pointermove", (e) => {
      const rect = gridCanvas.getBoundingClientRect();
      mouse.x = e.clientX - rect.left;
      mouse.y = e.clientY - rect.top;
    }, { passive: true });

    let w = 0;
    let h = 0;
    function resizeHeroCanvas() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = gridCanvas.clientWidth;
      h = gridCanvas.clientHeight;
      gridCanvas.width = Math.max(1, Math.floor(w * dpr));
      gridCanvas.height = Math.max(1, Math.floor(h * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resizeHeroCanvas();
    window.addEventListener("resize", resizeHeroCanvas, { passive: true });

    function drawHeroFrame(time) {
      ctx.clearRect(0, 0, w, h);
      const isLight = htmlEl.getAttribute("data-theme") === "light";

      const pts = nodeSpecs.map((n, i) => {
        const driftX = prefersReducedMotion ? 0 : Math.sin(time * 0.00055 + i * 1.4) * 12;
        const driftY = prefersReducedMotion ? 0 : Math.cos(time * 0.00048 + i * 1.1) * 10;
        let x = n.rx * w + driftX;
        let y = n.ry * h + driftY;
        const dx = x - mouse.x;
        const dy = y - mouse.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 170 && dist > 1) {
          const push = ((170 - dist) / 170) * 16;
          x += (dx / dist) * push;
          y += (dy / dist) * push;
        }
        return { ...n, x, y };
      });

      // Draw edges
      edges.forEach(([aIdx, bIdx]) => {
        const a = pts[aIdx];
        const b = pts[bIdx];
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        const mx = (a.x + b.x) * 0.5;
        const my = (a.y + b.y) * 0.5 - 18;
        ctx.quadraticCurveTo(mx, my, b.x, b.y);
        ctx.strokeStyle = isLight ? "rgba(15, 23, 42, 0.09)" : "rgba(148, 163, 184, 0.14)";
        ctx.lineWidth = 1.2;
        ctx.stroke();
      });

      // Draw animated energy packets along curves
      pulses.forEach((p) => {
        if (!prefersReducedMotion) {
          p.t = (p.t + p.speed) % 1;
        }
        const a = pts[p.from];
        const b = pts[p.to];
        const mx = (a.x + b.x) * 0.5;
        const my = (a.y + b.y) * 0.5 - 18;
        const inv = 1 - p.t;
        const px = inv * inv * a.x + 2 * inv * p.t * mx + p.t * p.t * b.x;
        const py = inv * inv * a.y + 2 * inv * p.t * my + p.t * p.t * b.y;

        ctx.beginPath();
        ctx.arc(px, py, 2.7, 0, Math.PI * 2);
        ctx.fillStyle = a.color;
        ctx.shadowColor = a.color;
        ctx.shadowBlur = 10;
        ctx.fill();
        ctx.shadowBlur = 0;
      });

      // Draw semantic nodes
      pts.forEach((p) => {
        ctx.beginPath();
        ctx.arc(p.x, p.y, 4.5, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.fill();

        ctx.beginPath();
        ctx.arc(p.x, p.y, 11, 0, Math.PI * 2);
        ctx.strokeStyle = isLight ? "rgba(15, 23, 42, 0.1)" : "rgba(148, 163, 184, 0.2)";
        ctx.lineWidth = 1;
        ctx.stroke();

        ctx.font = "600 10px 'JetBrains Mono', monospace";
        ctx.fillStyle = isLight ? "rgba(15, 23, 42, 0.45)" : "rgba(226, 232, 240, 0.42)";
        ctx.fillText(p.label, p.x + 15, p.y + 3);
      });

      if (!prefersReducedMotion) {
        requestAnimationFrame(drawHeroFrame);
      }
    }

    requestAnimationFrame(drawHeroFrame);
  }

  /* -------------------------------------------------------------
     7. Interactive 4-Stage Architecture Pipeline
  ------------------------------------------------------------- */
  const stages = [
    {
      kicker: "STAGE 01 · CAUSAL SIMULATION & BENCHMARKING",
      title: "Stress-testing policies before touching live hardware.",
      summary: "Before any agent reaches a physical inverter or EV charger, we validate it under realistic equipment limits, sensor faults and non-leakage causal time steps against exact mathematical baselines.",
      points: [
        "Lead maintainer of LF Energy CityLearn (666 stars, 229 forks, 20,000+ six-month PyPI downloads), authoring EVLearn and launching v3 across 21+ releases.",
        "Built a 400-site multi-year synthetic renewable energy community generator in PyArrow and Parquet to test generalisation across buildings, solar PV, batteries and EVs.",
        "Enforced strict non-leakage causality and 1,654 automated pytest checks while benchmarking RL policies directly against MPC, MILP and heuristic controllers."
      ],
      specs: [
        { label: "PRIMARY REPOSITORY", value: "citylearn-project/CityLearn (MIT · LF Energy)" },
        { label: "VERIFICATION", value: "1,654 pytest checks · PyArrow & Parquet loaders" },
        { label: "BASELINES", value: "MPC, weekly MILP oracles and rule-based controllers" }
      ]
    },
    {
      kicker: "STAGE 02 · DISTRIBUTED TRAINING & COMPUTE ORCHESTRATION",
      title: "Reconfigurable Multi-Agent RL across heterogeneous clusters.",
      summary: "Real energy communities change continuously as households add chargers, batteries or sensors. We train permutation-invariant policies and orchestrate experiments cleanly across local and national supercomputing hardware.",
      points: [
        "Authored the SoftCPS Algorithms suite (390+ commits and 50+ PRs in the past year) with entity-token attention TI-MARL for zero-shot transfer across changing asset sets, plus MADDPG, MATD3 and Transformer agents.",
        "Built Batuta (async FastAPI, PostgreSQL, web console and MCP server) to schedule and monitor containerised PyTorch workloads across local servers, NVIDIA Blackwell GPUs, a Jetson Kubernetes cluster and Portugal's EuroHPC Deucalion supercomputer.",
        "Won the Deucalion supercomputing allocation and unified experiment logging, parameter sweeps and ONNX model export tracking in MLflow."
      ],
      specs: [
        { label: "REPOSITORIES", value: "Algorithms · Batuta (FastAPI, PostgreSQL, MCP)" },
        { label: "COMPUTE TARGETS", value: "Blackwell GPUs · Jetson K8s · EuroHPC SLURM" },
        { label: "EXPORT TARGET", value: "Deterministic ONNX models tracked in MLflow" }
      ]
    },
    {
      kicker: "STAGE 03 · PRODUCTION SERVING & DETERMINISTIC SAFETY",
      title: "Isolated microservices and hard pre-dispatch guardrails.",
      summary: "Live energy dispatch cannot stall when an analytics query runs, nor can a neural network send an unsafe setpoint to physical hardware. Serving, telemetry and pre-dispatch safety checks therefore run as isolated production services.",
      points: [
        "Split a shared legacy backend into six Dockerised async FastAPI microservices backed by dedicated PostgreSQL databases and four RabbitMQ brokers so analytics never stall live control.",
        "Engineered 27 live telemetry collectors spanning EV chargers, solar inverters and smart meters alongside solar and load forecasting pipelines.",
        "Paired the ONNX Runtime inference service (energAIze Inference) with deterministic pre-dispatch safety verification and rule-based fallback (energAIze Fail-Safe)."
      ],
      specs: [
        { label: "SERVING STACK", value: "ONNX Runtime · async FastAPI · Docker (x86 / ARM64)" },
        { label: "MESSAGING & DATA", value: "6 microservices · PostgreSQL · 4 RabbitMQ brokers" },
        { label: "OPERATIONS UI", value: "Apache-2.0 React 18 / TypeScript console (energAIze UI)" }
      ]
    },
    {
      kicker: "STAGE 04 · LIVE FIELD DEPLOYMENTS",
      title: "Measured savings in live European energy communities.",
      summary: "Research only counts when it survives noisy telemetry, partner integrations and daily physical operation. Both European deployments run in live environments with industrial and consortium partners.",
      points: [
        "OPEVA (in production): PyTorch multi-agent RL deployed with an EV-charging partner across an office (19 chargers, 446 kW), a solar-equipped factory, stationary batteries and nine homes, cutting average monthly electricity costs by 12.8% and raising renewable energy use by about 7%.",
        "DEMFLEX (live pilot): Scaled entity-token attention TI-MARL across 37 live residential homes with zero-shot transfer across equipment configurations, ONNX serving and pre-dispatch fail-safe checks.",
        "Led AI tasks across both European projects, co-wrote the approved DEMFLEX proposal, integrated on site and presented results at international consortium reviews."
      ],
      specs: [
        { label: "OPEVA OUTCOME", value: "-12.8% monthly electricity cost · +7% renewable energy use" },
        { label: "DEMFLEX SCALE", value: "37 live residential homes · zero-shot asset transfer" },
        { label: "TEAM LEADERSHIP", value: "Up to 7 full-time researchers and engineers" }
      ]
    }
  ];

  let currentStage = 0;
  const stageNodes = [...document.querySelectorAll(".pipeline-node")];
  const stageContent = document.getElementById("stageContent");
  const stageDots = document.getElementById("stageDots");
  const prevStageBtn = document.getElementById("prevStageBtn");
  const nextStageBtn = document.getElementById("nextStageBtn");

  function renderStage(index) {
    currentStage = (index + stages.length) % stages.length;
    const s = stages[currentStage];

    stageNodes.forEach((btn, i) => {
      const active = i === currentStage;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-selected", String(active));
    });

    if (stageContent) {
      stageContent.style.animation = "none";
      void stageContent.offsetWidth;
      stageContent.style.animation = "";
      stageContent.innerHTML = `
        <div>
          <p class="mono-kicker">${s.kicker}</p>
          <h3 class="stage-heading">${s.title}</h3>
          <p class="stage-summary">${s.summary}</p>
          <ul class="stage-points">
            ${s.points.map((pt) => `<li>${pt}</li>`).join("")}
          </ul>
        </div>
        <div class="stage-spec-box">
          ${s.specs.map((sp) => `
            <div class="spec-row">
              <span class="telemetry-label">${sp.label}</span>
              <span class="spec-value">${sp.value}</span>
            </div>
          `).join("")}
        </div>
      `;
    }

    if (stageDots) {
      stageDots.innerHTML = stages
        .map((_, i) => `<span class="stage-dot ${i === currentStage ? "is-active" : ""}"></span>`)
        .join("");
    }
  }

  stageNodes.forEach((btn) => {
    btn.addEventListener("click", () => renderStage(Number(btn.dataset.stage)));
  });
  prevStageBtn?.addEventListener("click", () => renderStage(currentStage - 1));
  nextStageBtn?.addEventListener("click", () => renderStage(currentStage + 1));
  renderStage(0);

  /* -------------------------------------------------------------
     8. Interactive 24-Hour Community Dispatch Simulator
  ------------------------------------------------------------- */
  const dispatchCanvas = document.getElementById("dispatchCanvas");
  const segButtons = [...document.querySelectorAll(".seg-btn")];
  const failSafeToggle = document.getElementById("failSafeToggle");
  const evSurgeToggle = document.getElementById("evSurgeToggle");

  const kpiCost = document.getElementById("kpiCost");
  const kpiCostDelta = document.getElementById("kpiCostDelta");
  const kpiPeak = document.getElementById("kpiPeak");
  const kpiSolar = document.getElementById("kpiSolar");
  const kpiViolations = document.getElementById("kpiViolations");
  const kpiGuardStatus = document.getElementById("kpiGuardStatus");

  const LIMIT_KW = 42.0;
  const BASE_LOAD = [12, 11, 10, 10, 11, 13, 17, 22, 24, 21, 19, 18, 18, 19, 20, 22, 26, 31, 35, 36, 33, 27, 20, 15];
  const SOLAR_PV  = [0, 0, 0, 0, 0, 0, 1, 5, 12, 20, 27, 32, 34, 33, 29, 23, 15, 7, 2, 0, 0, 0, 0, 0];
  const TARIFF    = [0.11, 0.10, 0.10, 0.09, 0.10, 0.12, 0.16, 0.21, 0.23, 0.19, 0.15, 0.13, 0.12, 0.13, 0.15, 0.18, 0.24, 0.31, 0.36, 0.35, 0.30, 0.23, 0.17, 0.13];

  const EV_NAIVE  = [0, 0, 0, 0, 0, 0, 0, 0, 2, 3, 2, 0, 0, 0, 0, 2, 5, 12, 18, 16, 11, 6, 2, 0];
  const EV_RBC    = [0, 0, 0, 0, 0, 0, 0, 0, 3, 5, 6, 7, 7, 5, 4, 2, 3, 8, 12, 10, 5, 2, 0, 0];
  const EV_MARL   = [5, 6, 6, 6, 4, 2, 0, 0, 2, 5, 9, 11, 12, 10, 7, 3, 0, 0, 0, 0, 1, 2, 4, 4];

  const BAT_RBC   = [0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 5, 7, 8, 6, 4, 0, -4, -6, -7, -6, -4, -2, 0, 0];
  const BAT_MARL  = [4, 5, 5, 4, 2, 0, 0, -3, -2, 2, 5, 6, 6, 5, 4, 1, -5, -10, -13, -12, -8, -4, 0, 2];

  let simMode = "marl";
  let currentSeries = new Array(24).fill(20);
  let targetSeries = new Array(24).fill(20);
  let simAnimId = null;

  function computeScenario(mode, failSafe, evSurge) {
    const surge = evSurge ? [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,3,8,11,10,6,2,0,0] : new Array(24).fill(0);
    const ev = mode === "naive" ? EV_NAIVE : mode === "rbc" ? EV_RBC : EV_MARL;
    const bat = mode === "naive" ? new Array(24).fill(0) : mode === "rbc" ? BAT_RBC : BAT_MARL;

    const net = [];
    let cost = 0;
    let totalSolar = 0;
    let usedSolar = 0;
    let violations = 0;
    let clippedSteps = 0;

    for (let h = 0; h < 24; h++) {
      let grossDemand = BASE_LOAD[h] + ev[h] + (mode === "marl" ? surge[h] * 0.35 : surge[h]) + bat[h];
      // For MARL under surge, shift deferred surge charging into overnight valley
      if (mode === "marl" && evSurge && h >= 0 && h <= 5) {
        grossDemand += 4.3;
      }
      let gridImport = grossDemand - SOLAR_PV[h];

      if (failSafe && gridImport > LIMIT_KW) {
        gridImport = LIMIT_KW;
        clippedSteps += 1;
      }

      if (gridImport > LIMIT_KW + 0.05) {
        violations += 1;
      }

      const clampedImport = Math.max(-8, gridImport);
      net.push(clampedImport);

      const exportPrice = TARIFF[h] * 0.35;
      if (clampedImport >= 0) {
        cost += clampedImport * TARIFF[h];
      } else {
        cost += clampedImport * exportPrice;
      }

      totalSolar += SOLAR_PV[h];
      usedSolar += Math.min(SOLAR_PV[h], Math.max(0, grossDemand));
    }

    const peak = Math.max(...net);
    const solarPct = totalSolar > 0 ? Math.round((usedSolar / totalSolar) * 100) : 0;
    return { net, cost, peak, solarPct, violations, clippedSteps };
  }

  function updateSimulation(instant = false) {
    const failSafe = Boolean(failSafeToggle?.checked);
    const evSurge = Boolean(evSurgeToggle?.checked);
    const baseline = computeScenario("naive", false, evSurge);
    const result = computeScenario(simMode, failSafe, evSurge);

    targetSeries = result.net;
    const savingsPct = baseline.cost > 0 ? ((result.cost - baseline.cost) / baseline.cost) * 100 : 0;

    if (kpiCost) kpiCost.textContent = `€${result.cost.toFixed(2)}`;
    if (kpiCostDelta) {
      if (simMode === "naive" && !failSafe) {
        kpiCostDelta.textContent = "Reference uncontrolled baseline";
      } else {
        kpiCostDelta.textContent = `${savingsPct <= 0 ? "" : "+"}${savingsPct.toFixed(1)}% vs uncontrolled`;
      }
    }
    if (kpiPeak) {
      kpiPeak.textContent = `${result.peak.toFixed(1)} kW`;
      kpiPeak.className = result.peak > LIMIT_KW + 0.05 ? "accent-rose" : "accent-sky";
    }
    if (kpiSolar) kpiSolar.textContent = `${result.solarPct}%`;
    if (kpiViolations) {
      kpiViolations.textContent = `${result.violations} ${result.violations === 1 ? "hour" : "hours"}`;
      kpiViolations.className = result.violations > 0 ? "accent-rose" : "accent-emerald";
    }
    if (kpiGuardStatus) {
      if (result.violations > 0) {
        kpiGuardStatus.textContent = "Transformer limit exceeded";
      } else if (result.clippedSteps > 0) {
        kpiGuardStatus.textContent = `Fail-safe clipped ${result.clippedSteps} peak ${result.clippedSteps === 1 ? "step" : "steps"}`;
      } else {
        kpiGuardStatus.textContent = "Within grid limits across all 24h";
      }
    }

    if (instant || prefersReducedMotion) {
      currentSeries = [...targetSeries];
      drawDispatchChart();
      return;
    }

    const startSeries = [...currentSeries];
    const startTime = performance.now();
    const duration = 420;
    if (simAnimId) cancelAnimationFrame(simAnimId);

    function animateStep(now) {
      const t = Math.min(1, (now - startTime) / duration);
      const ease = 1 - Math.pow(1 - t, 3);
      currentSeries = startSeries.map((v, i) => v + (targetSeries[i] - v) * ease);
      drawDispatchChart();
      if (t < 1) simAnimId = requestAnimationFrame(animateStep);
    }
    simAnimId = requestAnimationFrame(animateStep);
  }

  function drawDispatchChart(recalcSize = false) {
    if (!dispatchCanvas) return;
    const ctx = dispatchCanvas.getContext("2d");
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = dispatchCanvas.clientWidth || 900;
    const height = dispatchCanvas.clientHeight || 320;

    if (recalcSize || dispatchCanvas.width !== Math.floor(width * dpr)) {
      dispatchCanvas.width = Math.floor(width * dpr);
      dispatchCanvas.height = Math.floor(height * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    const isLight = htmlEl.getAttribute("data-theme") === "light";
    const pad = { top: 22, right: 48, bottom: 34, left: 48 };
    const cw = width - pad.left - pad.right;
    const ch = height - pad.top - pad.bottom;

    const minKw = -10;
    const maxKw = 65;
    const xAt = (h) => pad.left + (h / 23) * cw;
    const yAt = (kw) => pad.top + ch - ((kw - minKw) / (maxKw - minKw)) * ch;
    const yTariff = (p) => pad.top + ch - (p / 0.42) * ch;

    // Horizontal grid lines
    const gridColor = isLight ? "rgba(15, 23, 42, 0.08)" : "rgba(148, 163, 184, 0.12)";
    const labelColor = isLight ? "#64748b" : "#8090a4";
    ctx.font = "500 11px 'JetBrains Mono', monospace";

    [0, 15, 30, 45, 60].forEach((kw) => {
      const y = yAt(kw);
      ctx.beginPath();
      ctx.moveTo(pad.left, y);
      ctx.lineTo(width - pad.right, y);
      ctx.strokeStyle = gridColor;
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.fillStyle = labelColor;
      ctx.textAlign = "right";
      ctx.fillText(`${kw}kW`, pad.left - 8, y + 4);
    });

    // Hour axis labels
    ctx.textAlign = "center";
    [0, 4, 8, 12, 16, 20, 23].forEach((hr) => {
      ctx.fillStyle = labelColor;
      ctx.fillText(`${String(hr).padStart(2, "0")}:00`, xAt(hr), height - 10);
    });

    // Solar PV filled curve
    ctx.beginPath();
    ctx.moveTo(xAt(0), yAt(0));
    SOLAR_PV.forEach((v, i) => ctx.lineTo(xAt(i), yAt(v)));
    ctx.lineTo(xAt(23), yAt(0));
    ctx.closePath();
    const solarGrad = ctx.createLinearGradient(0, yAt(36), 0, yAt(0));
    solarGrad.addColorStop(0, "rgba(245, 158, 11, 0.30)");
    solarGrad.addColorStop(1, "rgba(245, 158, 11, 0.02)");
    ctx.fillStyle = solarGrad;
    ctx.fill();

    ctx.beginPath();
    SOLAR_PV.forEach((v, i) => (i === 0 ? ctx.moveTo(xAt(i), yAt(v)) : ctx.lineTo(xAt(i), yAt(v))));
    ctx.strokeStyle = "#f59e0b";
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // Dynamic Tariff dashed line
    ctx.save();
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    TARIFF.forEach((p, i) => (i === 0 ? ctx.moveTo(xAt(i), yTariff(p)) : ctx.lineTo(xAt(i), yTariff(p))));
    ctx.strokeStyle = isLight ? "#059669" : "#10b981";
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.restore();

    // Right tariff indicator
    ctx.fillStyle = isLight ? "#059669" : "#10b981";
    ctx.textAlign = "left";
    ctx.fillText("€0.36", width - pad.right + 6, yTariff(0.36) + 4);
    ctx.fillText("€0.10", width - pad.right + 6, yTariff(0.10) + 4);

    // Transformer limit line
    const limitY = yAt(LIMIT_KW);
    ctx.save();
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.moveTo(pad.left, limitY);
    ctx.lineTo(width - pad.right, limitY);
    ctx.strokeStyle = "#fb7185";
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.restore();

    // Net Grid Import filled area
    ctx.beginPath();
    ctx.moveTo(xAt(0), yAt(0));
    currentSeries.forEach((v, i) => ctx.lineTo(xAt(i), yAt(v)));
    ctx.lineTo(xAt(23), yAt(0));
    ctx.closePath();
    const importGrad = ctx.createLinearGradient(0, yAt(55), 0, yAt(0));
    importGrad.addColorStop(0, "rgba(56, 189, 248, 0.34)");
    importGrad.addColorStop(1, "rgba(56, 189, 248, 0.03)");
    ctx.fillStyle = importGrad;
    ctx.fill();

    // Net Grid Import stroke
    ctx.beginPath();
    currentSeries.forEach((v, i) => (i === 0 ? ctx.moveTo(xAt(i), yAt(v)) : ctx.lineTo(xAt(i), yAt(v))));
    ctx.strokeStyle = isLight ? "#0284c7" : "#38bdf8";
    ctx.lineWidth = 2.8;
    ctx.stroke();

    // Highlight violation points above transformer limit
    currentSeries.forEach((v, i) => {
      if (v > LIMIT_KW + 0.05) {
        ctx.beginPath();
        ctx.arc(xAt(i), yAt(v), 4.8, 0, Math.PI * 2);
        ctx.fillStyle = "#fb7185";
        ctx.fill();
      }
    });
  }

  segButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      simMode = btn.dataset.mode;
      segButtons.forEach((b) => b.classList.toggle("is-active", b === btn));
      updateSimulation(false);
    });
  });

  failSafeToggle?.addEventListener("change", () => updateSimulation(false));
  evSurgeToggle?.addEventListener("change", () => updateSimulation(false));
  window.addEventListener("resize", () => drawDispatchChart(true), { passive: true });
  updateSimulation(true);

  /* -------------------------------------------------------------
     9. Project Category Filters
  ------------------------------------------------------------- */
  const filterBtns = [...document.querySelectorAll(".filter-btn")];
  const projectCards = [...document.querySelectorAll(".project-card")];

  filterBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const filter = btn.dataset.filter;
      filterBtns.forEach((b) => b.classList.toggle("is-active", b === btn));
      projectCards.forEach((card) => {
        const tags = (card.dataset.tags || "").split(" ");
        const show = filter === "all" || tags.includes(filter);
        card.classList.toggle("is-hidden", !show);
        if (show) {
          card.classList.add("is-visible");
        }
      });
    });
  });

  /* Year stamp */
  const yearNow = document.getElementById("yearNow");
  if (yearNow) yearNow.textContent = String(new Date().getFullYear());
})();

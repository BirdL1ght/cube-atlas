/* Cube Atlas — static app, no framework, no build step. */
(() => {
  "use strict";

  const DATA = window.CUBE_DATA;
  if (!DATA) {
    document.body.innerHTML = "<p style='padding:40px;font-family:sans-serif'>数据未加载，请确认 assets/js/data.js 存在。</p>";
    return;
  }

  const SECTIONS = DATA.sections;
  const SECTION_ORDER = ["beginner", "f2l", "oll", "pll", "c2layer", "c2face"];
  const SECTION_LABEL = {
    beginner: "层先法", f2l: "F2L", oll: "OLL", pll: "PLL",
    c2layer: "二阶 · 层先", c2face: "二阶 · 面先",
  };
  const SECTION_EYEBROW = {
    beginner: "3×3 · BEGINNER LAYER BY LAYER",
    f2l: "3×3 · CFOP / FIRST TWO LAYERS",
    oll: "3×3 · CFOP / ORIENT LAST LAYER",
    pll: "3×3 · CFOP / PERMUTE LAST LAYER",
    c2layer: "2×2 · LAYER METHOD",
    c2face: "2×2 · FACE-FIRST / ORTEGA",
  };
  const NAV_PARENT = {
    beginner: "beginner", f2l: "f2l", oll: "f2l", pll: "f2l",
    c2layer: "c2layer", c2face: "c2layer", cheatsheet: "cheatsheet",
  };
  const THEME_KEY = "cube-atlas-theme";
  const LEARNED_KEY = "cube-atlas-learned-v1";

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const escapeHtml = (s) => String(s).replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[c]));
  const norm = (s) => String(s).toLowerCase().replace(/\s+/g, "");
  const prettyAlg = (s) => s.replace(/'/g, "′");

  const state = {
    section: "beginner",
    group: "all",
    query: "",
    hideLearned: false,
    sheetCat: "all",
    sheetQuery: "",
    paletteIndex: 0,
    paletteResults: [],
    focusKey: null,
  };

  let learned = new Set();
  try {
    const raw = JSON.parse(localStorage.getItem(LEARNED_KEY) || "[]");
    if (Array.isArray(raw)) learned = new Set(raw.filter((x) => typeof x === "string"));
  } catch { /* storage may be unavailable */ }

  const cardKey = (sectionKey, item) => `${sectionKey}:${item.id}`;

  const ALL_CARDS = SECTION_ORDER.flatMap((sectionKey) =>
    SECTIONS[sectionKey].cases.map((item) => ({ section: sectionKey, item, key: cardKey(sectionKey, item) }))
  );

  const sectionMeta = {
    beginner: { nav: "beginner", index: "01", en: "Beginner" },
    f2l: { nav: "f2l", index: "02", en: "F2L" },
    oll: { nav: "f2l", index: "03", en: "OLL" },
    pll: { nav: "f2l", index: "04", en: "PLL" },
    c2layer: { nav: "c2layer", index: "05", en: "2×2 Layer" },
    c2face: { nav: "c2layer", index: "06", en: "2×2 Face-first" },
  };

  /* ------------------------------------------------------------------ */
  /* Boot                                                               */
  /* ------------------------------------------------------------------ */
  function init() {
    const themeParam = new URLSearchParams(location.search).get("theme");
    applyTheme(themeParam || localStorage.getItem(THEME_KEY) || "dark", false);
    fillCube();
    renderMethodCards();
    renderTabs();
    bindGlobal();
    routeFromHash();
    updateProgressUI();
  }

  function fillCube() {
    $$(".cube-face").forEach((face) => {
      face.innerHTML = "<i></i>".repeat(9);
    });
  }

  /* ------------------------------------------------------------------ */
  /* Theme                                                              */
  /* ------------------------------------------------------------------ */
  function applyTheme(theme, persist = true) {
    const next = theme === "light" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", next === "light" ? "#f3efe6" : "#080d18");
    if (persist) localStorage.setItem(THEME_KEY, next);
  }

  /* ------------------------------------------------------------------ */
  /* Home                                                               */
  /* ------------------------------------------------------------------ */
  const ICONS = {
    layers: '<svg viewBox="0 0 24 24"><path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="m3 12 9 5 9-5"/><path d="m3 16 9 5 9-5"/></svg>',
    bolt: '<svg viewBox="0 0 24 24"><path d="M13 2 4 14h7l-1 8 9-12h-7l1-8Z"/></svg>',
    grid: '<svg viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>',
    orbit: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.5 8.5c1.2 2 .9 4.6-.8 6.3-2.3 2.3-6.4 2.3-8.7 0"/><path d="M4.5 15.5c-1.2-2-.9-4.6.8-6.3 2.3-2.3 6.4-2.3 8.7 0"/></svg>',
  };

  const METHODS = [
    { section: "beginner", title: "入门层先法", en: "LAYER BY LAYER", accent: "gold", icon: ICONS.layers,
      desc: "从底面十字到顶层归位，10 条公式完成第一次复原。", count: SECTIONS.beginner.cases.length, unit: "条公式" },
    { section: "f2l", title: "CFOP 全套", en: "F2L · OLL · PLL", accent: "teal", icon: ICONS.bolt,
      desc: "41 条 F2L、57 条 OLL、21 条 PLL，按家族分组逐个击破。", count: 119, unit: "条公式" },
    { section: "c2layer", title: "二阶 · 层先法", en: "2×2 LAYER", accent: "coral", icon: ICONS.grid,
      desc: "先完整还原一层，再做顶面 OLL 与顶层 PLL。", count: SECTIONS.c2layer.cases.length, unit: "条公式" },
    { section: "c2face", title: "二阶 · 面先法", en: "2×2 FACE-FIRST", accent: "blue", icon: ICONS.orbit,
      desc: "先还原一个面，再同时处理上下两层朝向，最后 PBL。", count: SECTIONS.c2face.cases.length, unit: "条公式" },
  ];

  function renderMethodCards() {
    const grid = $("#method-grid");
    grid.innerHTML = METHODS.map((m) => `
      <a class="method-card" href="#/${m.section}" data-accent="${m.accent}">
        <span class="method-icon">${m.icon}</span>
        <h3>${m.title}</h3>
        <p>${m.desc}</p>
        <div class="method-foot">
          <span class="method-count">${String(m.count).padStart(2, "0")} ${m.unit}</span>
          <span class="method-arrow"><svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg></span>
        </div>
      </a>`).join("");
  }

  /* ------------------------------------------------------------------ */
  /* Routing                                                            */
  /* ------------------------------------------------------------------ */
  function routeFromHash() {
    const raw = location.hash.replace(/^#\/?/, "").replace(/\/$/, "");
    if (raw === "cheatsheet") {
      showView("cheatsheet");
      setActiveNav("cheatsheet");
      renderSheet();
      window.scrollTo({ top: 0, behavior: "instant" });
      return;
    }
    if (raw === "timer") {
      showView("timer");
      setActiveNav("timer");
      document.title = "测速台 · Cube Atlas";
      window.dispatchEvent(new Event("cube:timer-enter"));
      window.scrollTo({ top: 0, behavior: "instant" });
      return;
    }
    if (SECTIONS[raw]) {
      showView("library");
      if (state.section !== raw) {
        state.section = raw;
        state.group = "all";
        state.query = "";
      }
      renderLibrary();
      setActiveNav(NAV_PARENT[raw] || raw);
      window.scrollTo({ top: 0, behavior: "instant" });
      return;
    }
    showView("home");
    setActiveNav("home");
    document.title = "Cube Atlas · 魔方公式图鉴";
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  function showView(name) {
    $$(".view").forEach((v) => { v.hidden = v.dataset.view !== name; });
  }

  function setActiveNav(nav) {
    $$("[data-nav]").forEach((a) => a.classList.toggle("is-active", a.dataset.nav === nav));
  }

  function navigate(hash) {
    if (location.hash === hash) routeFromHash();
    else location.hash = hash;
  }

  /* ------------------------------------------------------------------ */
  /* Library                                                            */
  /* ------------------------------------------------------------------ */
  function renderTabs() {
    const tabs = $("#section-tabs");
    tabs.innerHTML = SECTION_ORDER.map((key, i) => {
      const count = SECTIONS[key].cases.length;
      return `<button type="button" role="tab" data-section="${key}" aria-selected="false">
        ${SECTION_LABEL[key]} <small>${count}</small>
      </button>`;
    }).join("") + `<button type="button" data-section="cheatsheet" role="tab" aria-selected="false">速查表 <small>150</small></button>`;
    tabs.addEventListener("click", (event) => {
      const btn = event.target.closest("[data-section]");
      if (!btn) return;
      const target = btn.dataset.section;
      navigate(`#/${target}`);
    });
  }

  function renderLibrary() {
    const section = SECTIONS[state.section];
    const meta = sectionMeta[state.section];
    $("#crumb-current").textContent = section.title;
    $("#lib-eyebrow").textContent = SECTION_EYEBROW[state.section];
    $("#lib-title").textContent = section.title;
    $("#lib-desc").textContent = section.desc;
    document.title = `${section.title} · Cube Atlas`;

    $$("#section-tabs button").forEach((btn) => {
      const on = btn.dataset.section === state.section;
      btn.classList.toggle("is-active", on);
      btn.setAttribute("aria-selected", String(on));
    });

    const groups = [...new Set(section.groups || [])];
    const groupNames = section.groupNames || {};
    const chips = ["all", ...groups];
    $("#group-chips").innerHTML = chips.map((g) =>
      `<button type="button" data-group="${g}" class="${state.group === g ? "is-active" : ""}">${g === "all" ? "全部" : escapeHtml(groupNames[g] || g)}</button>`
    ).join("");
    $("#group-chips").onclick = (event) => {
      const btn = event.target.closest("[data-group]");
      if (!btn) return;
      state.group = btn.dataset.group;
      renderLibrary();
    };

    $("#section-search").value = state.query;
    $("#hide-learned").checked = state.hideLearned;
    renderCards();
    updateProgressUI();
  }

  function filteredCases() {
    const section = SECTIONS[state.section];
    const q = norm(state.query);
    return section.cases.filter((item) => {
      if (state.group !== "all" && item.group !== state.group) return false;
      if (state.hideLearned && learned.has(cardKey(state.section, item))) return false;
      if (!q) return true;
      return norm(`${item.id} ${item.code || ""} ${item.name} ${item.alg} ${item.note || ""}`).includes(q);
    });
  }

  function renderCards() {
    const items = filteredCases();
    const grid = $("#case-grid");
    const section = SECTIONS[state.section];
    const groupNames = section.groupNames || {};
    grid.innerHTML = items.map((item) => {
      const key = cardKey(state.section, item);
      const isLearned = learned.has(key);
      return `
        <article class="case-card ${isLearned ? "is-learned" : ""}" data-key="${escapeHtml(key)}" data-id="${escapeHtml(item.id)}">
          <div class="case-media">
            <span class="case-code">${escapeHtml(item.code || item.id)}</span>
            <button class="learn-btn" type="button" data-learn="${escapeHtml(key)}" aria-label="${isLearned ? "取消已学" : "标记为已学"}" aria-pressed="${isLearned}">${isLearned ? "✓" : "＋"}</button>
            <button class="case-play" type="button" data-play="${escapeHtml(key)}" aria-label="播放 ${escapeHtml(item.name)} 的三维转动演示">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>演示
            </button>
            <img src="${escapeHtml(item.img)}" alt="${escapeHtml(item.code || item.id)} ${escapeHtml(item.name)} 图解" title="点击查看 3D 转动演示" loading="lazy" decoding="async">
          </div>
          <div class="case-body">
            <div class="case-kicker"><i></i>${escapeHtml(groupNames[item.group] || item.group || "案例")}</div>
            <h3>${escapeHtml(item.name)}</h3>
            <button class="alg" type="button" data-copy="${escapeHtml(item.alg)}" title="点击复制公式">
              ${escapeHtml(prettyAlg(item.alg))}
              <svg class="copy-ico" viewBox="0 0 24 24"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h8"/></svg>
            </button>
            <p class="case-note">${escapeHtml(item.note || item.tip || "")}</p>
            <div class="case-foot">
              <span>${item.moves} MOVES</span>
              ${item.slot ? `<span class="slot-badge">${escapeHtml(item.slot)}</span>` : `<span class="verified">✓ 引擎校验</span>`}
            </div>
          </div>
        </article>`;
    }).join("");

    $("#empty-state").hidden = items.length > 0;
    $("#result-count").textContent = `${items.length} 条公式`;
    const filterParts = [];
    if (state.group !== "all") filterParts.push(groupNames[state.group] || state.group);
    if (state.query) filterParts.push(`“${state.query}”`);
    if (state.hideLearned) filterParts.push("只看未学");
    $("#active-filter").textContent = filterParts.length ? `筛选：${filterParts.join(" · ")}` : "";

    if (state.focusKey) {
      const target = grid.querySelector(`[data-key="${CSS.escape(state.focusKey)}"]`);
      if (target) {
        target.classList.add("is-flash");
        requestAnimationFrame(() => target.scrollIntoView({ block: "center", behavior: "smooth" }));
        setTimeout(() => target.classList.remove("is-flash"), 1800);
      }
      state.focusKey = null;
    }
  }

  /* ------------------------------------------------------------------ */
  /* Progress                                                           */
  /* ------------------------------------------------------------------ */
  function saveLearned() {
    try { localStorage.setItem(LEARNED_KEY, JSON.stringify([...learned])); } catch { /* ignore */ }
  }

  function toggleLearned(key) {
    if (learned.has(key)) learned.delete(key);
    else learned.add(key);
    saveLearned();
    updateProgressUI();
    const card = document.querySelector(`[data-key="${CSS.escape(key)}"]`);
    if (card) {
      const on = learned.has(key);
      card.classList.toggle("is-learned", on);
      const btn = card.querySelector("[data-learn]");
      if (btn) {
        btn.textContent = on ? "✓" : "＋";
        btn.setAttribute("aria-pressed", String(on));
        btn.setAttribute("aria-label", on ? "取消已学" : "标记为已学");
      }
      if (state.hideLearned) renderCards();
    }
  }

  function sectionProgress(sectionKey) {
    const cards = SECTIONS[sectionKey].cases;
    const done = cards.filter((item) => learned.has(cardKey(sectionKey, item))).length;
    return { done, total: cards.length, pct: cards.length ? Math.round((done / cards.length) * 100) : 0 };
  }

  function updateProgressUI() {
    const total = ALL_CARDS.length;
    const done = ALL_CARDS.filter((c) => learned.has(c.key)).length;
    const pct = total ? Math.round((done / total) * 100) : 0;

    const ring = $("#ring");
    if (ring) {
      ring.style.setProperty("--p", pct);
      $("#ring-label").textContent = `${pct}%`;
    }
    const libLearned = $("#lib-learned");
    if (libLearned) {
      const current = sectionProgress(state.section);
      libLearned.textContent = `${current.done} / ${current.total}`;
    }
    const railPct = $("#rail-progress-pct");
    if (railPct) railPct.textContent = `${pct}%`;
    const railBar = $("#rail-progress-bar");
    if (railBar) railBar.style.width = `${pct}%`;
    const rail = $("#rail-sections");
    if (rail) {
      rail.innerHTML = SECTION_ORDER.map((key) => {
        const p = sectionProgress(key);
        return `<div class="rail-row"><span>${SECTION_LABEL[key]}</span><span class="bar"><i style="width:${p.pct}%"></i></span><b>${p.done}/${p.total}</b></div>`;
      }).join("");
    }
    const hint = $("#rail-hint");
    if (hint) {
      hint.textContent = done === 0
        ? "勾选卡片右上角的 ✓，进度会保存在本机。"
        : done === total ? "全部完成。去练计时吧，记得回来复习。" : `已掌握 ${done} 条，还剩 ${total - done} 条。`;
    }
  }

  /* ------------------------------------------------------------------ */
  /* Cheatsheet                                                         */
  /* ------------------------------------------------------------------ */
  const SHEET_CATS = [
    { key: "all", label: "全部" },
    { key: "beginner", label: "三阶 · 层先" },
    { key: "f2l", label: "F2L" },
    { key: "oll", label: "OLL" },
    { key: "pll", label: "PLL" },
    { key: "c2layer", label: "二阶 · 层先" },
    { key: "c2face", label: "二阶 · 面先" },
  ];

  function renderSheet() {
    $("#sheet-chips").innerHTML = SHEET_CATS.map((c) =>
      `<button type="button" data-sheet-cat="${c.key}" class="${state.sheetCat === c.key ? "is-active" : ""}">${c.label}</button>`
    ).join("");
    $("#sheet-search").value = state.sheetQuery;
    const q = norm(state.sheetQuery);
    const rows = ALL_CARDS.filter(({ section, item }) => {
      if (state.sheetCat !== "all" && section !== state.sheetCat) return false;
      if (!q) return true;
      return norm(`${item.id} ${item.code || ""} ${item.name} ${item.alg} ${SECTIONS[section].title} ${SECTION_LABEL[section]}`).includes(q);
    });
    $("#sheet-body").innerHTML = rows.map(({ section, item }) => `
      <tr data-copy="${escapeHtml(item.alg)}">
        <td class="sheet-cat">${escapeHtml(SECTION_LABEL[section])}</td>
        <td class="sheet-id">${escapeHtml(item.code || item.id)}</td>
        <td class="sheet-name">${escapeHtml(item.name)}</td>
        <td class="sheet-alg" title="点击复制">${escapeHtml(prettyAlg(item.alg))}</td>
        <td class="sheet-moves">${item.moves}</td>
      </tr>`).join("");
    $("#sheet-empty").hidden = rows.length > 0;
    $("#sheet-chips").onclick = (event) => {
      const btn = event.target.closest("[data-sheet-cat]");
      if (!btn) return;
      state.sheetCat = btn.dataset.sheetCat;
      renderSheet();
    };
  }

  /* ------------------------------------------------------------------ */
  /* Copy / toast                                                       */
  /* ------------------------------------------------------------------ */
  let toastTimer;
  function toast(message) {
    const el = $("#toast");
    if (!el) return;
    el.textContent = message;
    el.classList.add("is-on");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("is-on"), 1700);
  }

  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand("copy"); } catch { /* ignore */ }
      ta.remove();
    }
    toast(`已复制  ${text}`);
  }

  /* ------------------------------------------------------------------ */
  /* Command palette                                                    */
  /* ------------------------------------------------------------------ */
  function openPalette() {
    const palette = $("#palette");
    palette.hidden = false;
    const input = $("#palette-query");
    input.value = "";
    state.paletteIndex = 0;
    renderPalette("");
    setTimeout(() => input.focus(), 20);
  }

  function closePalette() {
    $("#palette").hidden = true;
  }

  function renderPalette(query) {
    const q = norm(query);
    const results = ALL_CARDS.filter(({ section, item }) => {
      if (!q) return true;
      return norm(`${item.id} ${item.code || ""} ${item.name} ${item.alg} ${SECTIONS[section].title} ${SECTION_LABEL[section]}`).includes(q);
    }).slice(0, 24);
    state.paletteResults = results;
    state.paletteIndex = Math.min(state.paletteIndex, Math.max(0, results.length - 1));
    const box = $("#palette-results");
    if (!results.length) {
      box.innerHTML = '<div class="palette-empty">没有找到匹配公式，试试 “OLL 27” 或 “T perm”。</div>';
      return;
    }
    box.innerHTML = results.map(({ section, item, key }, i) => `
      <button type="button" class="palette-item ${i === state.paletteIndex ? "is-selected" : ""}" data-key="${escapeHtml(key)}" data-section="${section}">
        <span class="pid">${escapeHtml(item.code || item.id)}</span>
        <span class="pname">${escapeHtml(item.name)}<small>${escapeHtml(SECTIONS[section].title)}</small></span>
        <span class="palg">${escapeHtml(prettyAlg(item.alg))}</span>
      </button>`).join("");
    const selected = box.querySelector(".is-selected");
    if (selected) selected.scrollIntoView({ block: "nearest" });
  }

  function choosePalette(key, section) {
    closePalette();
    state.section = section;
    state.group = "all";
    state.query = "";
    state.hideLearned = false;
    state.focusKey = key;
    const target = `#/${section}`;
    if (location.hash === target) {
      showView("library");
      renderLibrary();
      setActiveNav(NAV_PARENT[section] || section);
      window.scrollTo({ top: 0, behavior: "instant" });
    } else {
      location.hash = target;
    }
  }

  /* ------------------------------------------------------------------ */
  /* Events                                                             */
  /* ------------------------------------------------------------------ */
  function bindGlobal() {
    $(".theme-toggle").addEventListener("click", () => {
      applyTheme(document.documentElement.dataset.theme === "light" ? "dark" : "light");
    });

    window.addEventListener("hashchange", routeFromHash);

    $("#case-grid").addEventListener("click", (event) => {
      const learn = event.target.closest("[data-learn]");
      if (learn) { toggleLearned(learn.dataset.learn); return; }
      const copy = event.target.closest("[data-copy]");
      if (copy) { copyText(copy.dataset.copy); return; }
      const card = event.target.closest(".case-card");
      if (!card) return;
      const play = event.target.closest("[data-play]");
      const media = event.target.closest(".case-media");
      if (play || media) {
        const entry = ALL_CARDS.find((c) => c.key === card.dataset.key);
        if (!entry) return;
        window.dispatchEvent(new CustomEvent("cube:play-formula", {
          detail: {
            ...entry.item,
            section: entry.section,
            sectionTitle: SECTIONS[entry.section].title,
          },
        }));
        return;
      }
      const entry = ALL_CARDS.find((c) => c.key === card.dataset.key);
      if (entry) copyText(entry.item.alg);
    });

    $("#section-search").addEventListener("input", (event) => {
      state.query = event.target.value;
      renderCards();
      updateProgressUI();
    });
    $("#hide-learned").addEventListener("change", (event) => {
      state.hideLearned = event.target.checked;
      renderCards();
    });
    $("#clear-filters").addEventListener("click", () => {
      state.group = "all";
      state.query = "";
      state.hideLearned = false;
      renderLibrary();
    });
    $("#reset-progress").addEventListener("click", () => {
      if (!learned.size) { toast("还没有学习记录"); return; }
      if (!confirm("确定要清除全部学习进度吗？此操作不可撤销。")) return;
      learned.clear();
      saveLearned();
      renderLibrary();
      toast("学习进度已重置");
    });

    $("#sheet-body").addEventListener("click", (event) => {
      const row = event.target.closest("[data-copy]");
      if (row) copyText(row.dataset.copy);
    });
    $("#sheet-search").addEventListener("input", (event) => {
      state.sheetQuery = event.target.value;
      renderSheet();
    });

    $(".search-trigger").addEventListener("click", openPalette);
    $("#palette").addEventListener("click", (event) => {
      if (event.target.closest("[data-close-palette]")) closePalette();
      const item = event.target.closest(".palette-item");
      if (item) choosePalette(item.dataset.key, item.dataset.section);
    });
    $("#palette-query").addEventListener("input", (event) => {
      state.paletteIndex = 0;
      renderPalette(event.target.value);
    });

    document.addEventListener("keydown", (event) => {
      const paletteOpen = !$("#palette").hidden;
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        paletteOpen ? closePalette() : openPalette();
        return;
      }
      if (paletteOpen) {
        if (event.key === "Escape") { event.preventDefault(); closePalette(); return; }
        if (event.key === "ArrowDown" || event.key === "ArrowUp") {
          event.preventDefault();
          const n = state.paletteResults.length;
          if (!n) return;
          state.paletteIndex = (state.paletteIndex + (event.key === "ArrowDown" ? 1 : -1) + n) % n;
          renderPalette($("#palette-query").value);
          return;
        }
        if (event.key === "Enter") {
          event.preventDefault();
          const picked = state.paletteResults[state.paletteIndex];
          if (picked) choosePalette(picked.key, picked.section);
        }
        return;
      }
      if (event.target.matches("input, textarea, select")) return;
      if (event.key === "/" && !event.ctrlKey && !event.metaKey) {
        event.preventDefault();
        if (!$("#view-cheatsheet").hidden) $("#sheet-search").focus();
        else if (!$("#view-library").hidden) $("#section-search").focus();
        else openPalette();
      }
      if (event.key === "j" || event.key === "k") {
        if ($("#view-library").hidden) return;
        const cards = [...$$("#case-grid .case-card")];
        if (!cards.length) return;
        const current = cards.findIndex((c) => c.dataset.key === state.focusKey);
        const next = Math.max(0, Math.min(cards.length - 1, (current < 0 ? (event.key === "j" ? -1 : 0) : current) + (event.key === "j" ? 1 : -1)));
        state.focusKey = cards[next].dataset.key;
        cards[next].classList.add("is-flash");
        cards[next].scrollIntoView({ block: "center", behavior: "smooth" });
        setTimeout(() => cards[next].classList.remove("is-flash"), 1400);
      }
    });
  }

  init();
})();

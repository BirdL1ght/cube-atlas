/* Cube Atlas — 3x3 speedcubing timer */
(() => {
  "use strict";

  const view = document.getElementById("view-timer");
  const canvas = document.getElementById("timer-canvas");
  if (!view || !canvas) return;

  const STORAGE_KEY = "cube-atlas-timer-v1";
  const SCRAMBLE_LENGTH = 20;
  const IDENTITY = [1, 0, 0, 0, 1, 0, 0, 0, 1];
  const FACES = ["R", "L", "U", "D", "F", "B"];
  const AXIS = { R: "x", L: "x", U: "y", D: "y", F: "z", B: "z" };

  const $ = (selector) => document.querySelector(selector);

  const els = {
    scramble: $("#timer-scramble"),
    scrambleLength: $("#timer-scramble-length"),
    display: $("#timer-display"),
    status: $("#timer-status"),
    live: $("#timer-live-label"),
    caption: $("#timer-caption"),
    start: $("#timer-start"),
    clear: $("#timer-clear"),
    fresh: $("#timer-new"),
    copy: $("#timer-copy"),
    clock: $("#timer-clock-card"),
    sessionCount: $("#timer-session-count"),
    count: $("#timer-count"),
    best: $("#timer-best"),
    ao10: $("#timer-ao10"),
    ao10Note: $("#timer-ao10-note"),
    history: $("#timer-history"),
    historyMeta: $("#timer-history-meta"),
  };

  const state = {
    phase: "idle",
    startedAt: 0,
    elapsed: 0,
    lastResult: null,
    tokens: [],
    solves: loadSolves(),
    raf: 0,
    engine: null,
    copyTimer: 0,
  };

  function loadSolves() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
      if (!Array.isArray(raw)) return [];
      return raw
        .map((item) => {
          if (typeof item === "number") return { time: item, scramble: "", at: 0 };
          if (!item || typeof item !== "object") return null;
          return {
            time: Number(item.time),
            scramble: typeof item.scramble === "string" ? item.scramble : "",
            at: Number(item.at) || 0,
          };
        })
        .filter((item) => item && Number.isFinite(item.time) && item.time > 0 && item.time < 3600)
        .slice(-100);
    } catch {
      return [];
    }
  }

  function saveSolves() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.solves.slice(-100)));
    } catch {
      /* storage may be unavailable */
    }
  }

  function formatTime(seconds) {
    if (!Number.isFinite(seconds) || seconds < 0) return "—";
    if (seconds >= 60) {
      const minutes = Math.floor(seconds / 60);
      const rest = seconds - minutes * 60;
      return `${minutes}:${rest.toFixed(2).padStart(5, "0")}`;
    }
    return seconds.toFixed(2);
  }

  function mean(values) {
    return values.reduce((sum, value) => sum + value, 0) / values.length;
  }

  function rollingAverage(endIndex) {
    const start = Math.max(0, endIndex - 9);
    const slice = state.solves.slice(start, endIndex + 1);
    return slice.length === 10 ? mean(slice.map((item) => item.time)) : null;
  }

  function bestTime() {
    return state.solves.length ? Math.min(...state.solves.map((item) => item.time)) : null;
  }

  function isActive() {
    return Boolean(view) && !view.hidden;
  }

  /* ------------------------------------------------------------------ */
  /* Scramble + cube                                                    */
  /* ------------------------------------------------------------------ */
  function randomScramble() {
    const tokens = [];
    let previousFace = "";
    let previousAxis = "";
    let guard = 0;
    while (tokens.length < SCRAMBLE_LENGTH && guard < 300) {
      guard += 1;
      const face = FACES[Math.floor(Math.random() * FACES.length)];
      if (face === previousFace || AXIS[face] === previousAxis) continue;
      const suffix = ["", "'", "2"][Math.floor(Math.random() * 3)];
      tokens.push(face + suffix);
      previousFace = face;
      previousAxis = AXIS[face];
    }
    return tokens;
  }

  function ensureEngine() {
    if (state.engine) return state.engine;
    if (!window.CubeMotion || !window.CubeMotion.CubeEngine) return null;
    state.engine = new window.CubeMotion.CubeEngine(canvas, {
      scale: 0.13,
      center: 0.5,
    });
    state.engine.setView(IDENTITY);
    return state.engine;
  }

  function applyScramble() {
    const engine = ensureEngine();
    if (!engine) return;
    engine.setOrder(3);
    engine.setView(IDENTITY);
    engine.reset();
    for (const token of state.tokens) engine.apply(token);
    engine.render();
  }

  function drawCube() {
    applyScramble();
    if (state.engine) {
      window.requestAnimationFrame(() => {
        state.engine.resize();
        state.engine.render();
      });
    }
  }

  function newScramble() {
    if (state.phase === "running") return;
    state.tokens = randomScramble();
    els.scramble.textContent = state.tokens.join(" ");
    els.scrambleLength.textContent = `${state.tokens.length} MOVES`;
    drawCube();
    updateControls();
  }

  /* ------------------------------------------------------------------ */
  /* Timer                                                              */
  /* ------------------------------------------------------------------ */
  function renderDisplay(seconds) {
    els.display.textContent = formatTime(seconds);
  }

  function tick(now) {
    if (state.phase !== "running") return;
    const seconds = (now - state.startedAt) / 1000;
    renderDisplay(seconds);
    state.raf = window.requestAnimationFrame(tick);
  }

  function startTimer() {
    if (state.phase === "running") return;
    if (!state.tokens.length) newScramble();
    state.phase = "running";
    state.lastResult = null;
    state.elapsed = 0;
    state.startedAt = performance.now();
    renderDisplay(0);
    updateUI();
    state.raf = window.requestAnimationFrame(tick);
  }

  function recordResult(seconds) {
    state.solves.push({
      time: seconds,
      scramble: state.tokens.join(" "),
      at: Date.now(),
    });
    if (state.solves.length > 100) state.solves = state.solves.slice(-100);
    saveSolves();
    renderStats();
  }

  function stopTimer() {
    if (state.phase !== "running") return;
    window.cancelAnimationFrame(state.raf);
    const seconds = Math.max(0, (performance.now() - state.startedAt) / 1000);
    state.phase = "idle";
    state.elapsed = seconds;
    state.lastResult = seconds;
    recordResult(seconds);
    renderDisplay(seconds);
    newScramble();
    updateUI();
  }

  function abortRun() {
    if (state.phase !== "running") return;
    window.cancelAnimationFrame(state.raf);
    state.phase = "idle";
    state.elapsed = 0;
    state.lastResult = null;
    renderDisplay(0);
    updateUI();
  }

  function toggleTimer() {
    if (state.phase === "running") stopTimer();
    else startTimer();
  }

  /* ------------------------------------------------------------------ */
  /* UI                                                                 */
  /* ------------------------------------------------------------------ */
  function updateControls() {
    const running = state.phase === "running";
    els.fresh.disabled = running;
    els.clear.disabled = running;
    els.history.querySelectorAll(".timer-del").forEach((button) => {
      button.disabled = running;
    });
    els.start.textContent = running
      ? "停止并记录"
      : state.lastResult === null
        ? "开始计时"
        : "开始下一把";
  }

  function updateUI() {
    const running = state.phase === "running";
    const done = !running && state.lastResult !== null;
    els.clock.classList.toggle("is-running", running);
    els.clock.classList.toggle("is-done", done);
    els.status.textContent = running ? "计时中" : done ? "已记录" : "准备就绪";
    els.live.textContent = running ? "LIVE" : done ? "DONE" : "READY";
    els.caption.textContent = running
      ? "专注复原，按空格停止并记录"
      : done
        ? `本次 ${formatTime(state.lastResult)} · 下一把打乱已就绪`
        : "按空格开始计时";
    updateControls();
  }

  function renderStats() {
    const count = state.solves.length;
    const best = bestTime();
    const recent = state.solves.slice(-10);
    const ao10 = recent.length === 10 ? mean(recent.map((item) => item.time)) : null;

    els.sessionCount.textContent = String(count);
    els.count.textContent = String(count);
    els.best.textContent = best === null ? "—" : formatTime(best);
    els.ao10.textContent = ao10 === null ? "—" : formatTime(ao10);
    els.ao10Note.textContent = ao10 === null
      ? `还差 ${Math.max(0, 10 - count)} 次`
      : "最近 10 次";

    renderHistory(best);
  }

  function renderHistory(best) {
    const rows = state.solves.slice(-12).reverse();
    els.historyMeta.textContent = state.solves.length > 12 ? "最近 12 次" : `共 ${state.solves.length} 次`;
    if (!rows.length) {
      els.history.innerHTML = '<li class="timer-empty">还没有成绩。按空格开始第一把。</li>';
      return;
    }
    els.history.innerHTML = rows.map((item) => {
      const index = state.solves.indexOf(item);
      const numericIndex = index < 0 ? state.solves.length : index + 1;
      const ao = rollingAverage(index);
      const bestClass = best !== null && Math.abs(item.time - best) < 0.0001 ? " is-best" : "";
      const scramble = item.scramble ? ` title="打乱：${escapeAttr(item.scramble)}"` : "";
      return `<li${scramble}>
        <span class="timer-index">#${String(numericIndex).padStart(2, "0")}</span>
        <span class="timer-result${bestClass}">${formatTime(item.time)}</span>
        <span class="timer-history-ao">${ao === null ? "ao10 —" : `ao10 ${formatTime(ao)}`}</span>
        <button class="timer-del" type="button" data-index="${index}" title="删除这条成绩" aria-label="删除第 ${numericIndex} 次成绩">×</button>
      </li>`;
    }).join("");
  }

  function escapeAttr(value) {
    return String(value).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
  }

  /* ------------------------------------------------------------------ */
  /* Events                                                             */
  /* ------------------------------------------------------------------ */
  function enter() {
    if (!isActive()) return;
    ensureEngine();
    if (!state.tokens.length) newScramble();
    window.requestAnimationFrame(() => {
      if (!isActive() || !state.engine) return;
      state.engine.resize();
      state.engine.render();
    });
    updateUI();
    renderStats();
  }

  async function copyScramble() {
    const text = state.tokens.join(" ");
    if (!text) return;
    let copied = false;
    try {
      await navigator.clipboard.writeText(text);
      copied = true;
    } catch {
      const temp = document.createElement("textarea");
      temp.value = text;
      temp.style.position = "fixed";
      temp.style.opacity = "0";
      document.body.appendChild(temp);
      temp.select();
      copied = document.execCommand("copy");
      temp.remove();
    }
    const label = els.copy.textContent;
    els.copy.textContent = copied ? "已复制" : "复制失败";
    window.clearTimeout(state.copyTimer);
    state.copyTimer = window.setTimeout(() => { els.copy.textContent = label; }, 1200);
  }

  function clearScores() {
    if (state.phase === "running" || !state.solves.length) return;
    if (!window.confirm("清空所有测速成绩？此操作不可撤销。")) return;
    state.solves = [];
    state.lastResult = null;
    state.elapsed = 0;
    renderDisplay(0);
    saveSolves();
    renderStats();
    updateUI();
  }

  function deleteSolve(index) {
    if (state.phase === "running") return;
    if (!Number.isInteger(index) || index < 0 || index >= state.solves.length) return;
    const wasLatest = index === state.solves.length - 1;
    state.solves.splice(index, 1);
    if (wasLatest || !state.solves.length) {
      state.lastResult = null;
      state.elapsed = 0;
      renderDisplay(0);
    }
    saveSolves();
    renderStats();
    updateUI();
  }

  els.start.addEventListener("click", () => {
    toggleTimer();
    els.start.blur();
  });

  els.fresh.addEventListener("click", () => {
    if (state.phase === "running") return;
    newScramble();
    els.fresh.blur();
  });

  els.copy.addEventListener("click", () => {
    copyScramble();
    els.copy.blur();
  });

  els.clear.addEventListener("click", () => {
    clearScores();
    els.clear.blur();
  });

  els.history.addEventListener("click", (event) => {
    const button = event.target.closest(".timer-del");
    if (!button) return;
    deleteSolve(Number(button.dataset.index));
  });

  document.addEventListener("keydown", (event) => {
    if (!isActive()) return;
    if (event.code !== "Space" && event.key !== " ") return;
    if (event.repeat || event.metaKey || event.ctrlKey || event.altKey) return;
    const target = event.target;
    if (target && target.closest("input, textarea, select, button, a, [contenteditable='true']")) return;
    event.preventDefault();
    toggleTimer();
  });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden && state.phase === "running") abortRun();
  });

  window.addEventListener("hashchange", () => {
    if (isActive()) enter();
    else abortRun();
  });

  window.addEventListener("cube:timer-enter", enter);

  // Initial deep-link support: app.js runs before timer.js.
  if (location.hash.replace(/^#\/?/, "").replace(/\/$/, "") === "timer") {
    enter();
  }

  renderDisplay(0);
  renderStats();
  updateUI();
})();

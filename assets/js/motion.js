/*
 * Cube Atlas — interactive 3D formula player.
 * Vanilla canvas renderer: keeps 26 cubies, animates outer-layer turns.
 */
(function () {
  "use strict";

  const canvas = document.getElementById("motion-canvas");
  if (!canvas) return;

  /* ------------------------------------------------------------------ */
  /* Cube model                                                         */
  /* ------------------------------------------------------------------ */
  const COLORS = {
    U: "#f4c542",
    D: "#f2f5fa",
    F: "#3f7fd6",
    B: "#38b98b",
    R: "#e45b5b",
    L: "#e78a43",
  };

  const COLOR_LETTER = {
    U: COLORS.U, D: COLORS.D, F: COLORS.F, B: COLORS.B, R: COLORS.R, L: COLORS.L,
    Y: COLORS.U, W: COLORS.D, G: COLORS.F, O: COLORS.L,
  };

  const HALF = 0.46;
  const STICKER_SCALE = 0.84;
  const STICKER_LIFT = HALF * (1 - STICKER_SCALE) + 0.006;

  // Local vertices for each face, ordered around the face.
  const FACES = [
    { key: "U", n: [0, 1, 0], v: [[-HALF, HALF, -HALF], [HALF, HALF, -HALF], [HALF, HALF, HALF], [-HALF, HALF, HALF]] },
    { key: "D", n: [0, -1, 0], v: [[-HALF, -HALF, -HALF], [-HALF, -HALF, HALF], [HALF, -HALF, HALF], [HALF, -HALF, -HALF]] },
    { key: "F", n: [0, 0, 1], v: [[-HALF, -HALF, HALF], [HALF, -HALF, HALF], [HALF, HALF, HALF], [-HALF, HALF, HALF]] },
    { key: "B", n: [0, 0, -1], v: [[HALF, -HALF, -HALF], [-HALF, -HALF, -HALF], [-HALF, HALF, -HALF], [HALF, HALF, -HALF]] },
    { key: "R", n: [1, 0, 0], v: [[HALF, -HALF, -HALF], [HALF, -HALF, HALF], [HALF, HALF, HALF], [HALF, HALF, -HALF]] },
    { key: "L", n: [-1, 0, 0], v: [[-HALF, -HALF, HALF], [-HALF, -HALF, -HALF], [-HALF, HALF, -HALF], [-HALF, HALF, HALF]] },
  ];

  const MOVE_INFO = {
    R: { axis: 0, dir: -1, layers: [1], label: "右层", view: "从右侧看" },
    L: { axis: 0, dir: 1, layers: [-1], label: "左层", view: "从左侧看" },
    U: { axis: 1, dir: -1, layers: [1], label: "顶层", view: "从上方看" },
    D: { axis: 1, dir: 1, layers: [-1], label: "底层", view: "从下方看" },
    F: { axis: 2, dir: -1, layers: [1], label: "前层", view: "从正面看" },
    B: { axis: 2, dir: 1, layers: [-1], label: "后层", view: "从背面看" },
    r: { axis: 0, dir: -1, layers: [1, 0], label: "右两层", view: "从右侧看" },
    l: { axis: 0, dir: 1, layers: [-1, 0], label: "左两层", view: "从左侧看" },
    u: { axis: 1, dir: -1, layers: [1, 0], label: "上两层", view: "从上方看" },
    d: { axis: 1, dir: 1, layers: [-1, 0], label: "下两层", view: "从下方看" },
    f: { axis: 2, dir: -1, layers: [1, 0], label: "前两层", view: "从正面看" },
    b: { axis: 2, dir: 1, layers: [-1, 0], label: "后两层", view: "从背面看" },
    M: { axis: 0, dir: 1, layers: [0], label: "中层", view: "从右侧看" },
    E: { axis: 1, dir: 1, layers: [0], label: "中层", view: "从下方看" },
    S: { axis: 2, dir: -1, layers: [0], label: "中层", view: "从正面看" },
    x: { axis: 0, dir: -1, layers: [-1, 0, 1], label: "整体", view: "从右侧看" },
    y: { axis: 1, dir: -1, layers: [-1, 0, 1], label: "整体", view: "从上方看" },
    z: { axis: 2, dir: -1, layers: [-1, 0, 1], label: "整体", view: "从正面看" },
  };

  const IDENTITY = () => [[1, 0, 0], [0, 1, 0], [0, 0, 1]];

  function matMul(a, b) {
    const out = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
    for (let i = 0; i < 3; i += 1) {
      for (let j = 0; j < 3; j += 1) {
        out[i][j] = a[i][0] * b[0][j] + a[i][1] * b[1][j] + a[i][2] * b[2][j];
      }
    }
    return out;
  }

  function matVec(m, v) {
    return [
      m[0][0] * v[0] + m[0][1] * v[1] + m[0][2] * v[2],
      m[1][0] * v[0] + m[1][1] * v[1] + m[1][2] * v[2],
      m[2][0] * v[0] + m[2][1] * v[1] + m[2][2] * v[2],
    ];
  }

  function rotationMatrix(axis, angle) {
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    if (axis === 0) return [[1, 0, 0], [0, c, -s], [0, s, c]];
    if (axis === 1) return [[c, 0, s], [0, 1, 0], [-s, 0, c]];
    return [[c, -s, 0], [s, c, 0], [0, 0, 1]];
  }

  function roundVec(v) {
    return v.map((n) => (Math.abs(n) < 0.001 ? 0 : Math.round(n * 2) / 2));
  }

  function roundMatrix(m) {
    return m.map((row) => row.map((n) => (Math.abs(n) < 0.001 ? 0 : Math.round(n))));
  }

  function parseMove(token) {
    const base = token[0];
    const suffix = token.slice(1);
    const info = MOVE_INFO[base];
    if (!info || !/^(|'|2)$/.test(suffix)) throw new Error("Unsupported move: " + token);
    const turns = suffix === "'" ? -1 : suffix === "2" ? 2 : 1;
    return {
      token,
      base,
      info,
      axis: info.axis,
      layers: info.layers,
      angle: info.dir * (Math.PI / 2) * turns,
    };
  }

  /**
   * Normalize the many ways people write a formula.
   * Parentheses, brackets, commas, Chinese punctuation and smart primes
   * should not make a valid formula unreadable.
   */
  function parseFormula(raw) {
    const cleaned = String(raw || "")
      .replace(/[()[\]{}（）]/g, " ")
      .replace(/[，,；;、]/g, " ")
      .replace(/[’‘′]/g, "'")
      .replace(/\s+/g, " ")
      .trim();
    if (!cleaned) throw new Error("Empty formula");
    const tokens = cleaned.split(" ");
    tokens.forEach(parseMove);
    return tokens;
  }

  function invertAlgorithm(tokens) {
    return tokens.slice().reverse().map((token) => {
      if (token.endsWith("2")) return token;
      if (token.endsWith("'")) return token.slice(0, -1);
      return token + "'";
    });
  }

  function describeToken(token) {
    const info = MOVE_INFO[token[0]];
    const suffix = token.slice(1);
    if (!info) return "";
    const direction = suffix === "2" ? "180°" : suffix === "'" ? "逆时针 90°" : "顺时针 90°";
    return info.label + " · " + info.view + "，" + direction;
  }

  class CubeEngine {
    constructor(canvas, options = {}) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.n = options.n || 3;
      this.scaleFactor = options.scale || 0.142;
      this.centerRatio = options.center || 0.48;
      this.view = IDENTITY();
      this.cubies = [];
      this.turn = null;
      this.busy = false;
      this.w = 0;
      this.h = 0;
      this.reset();
      this.resize = this.resize.bind(this);
      if ("ResizeObserver" in window) {
        this.observer = new ResizeObserver(this.resize);
        this.observer.observe(canvas.parentElement || canvas);
      }
      window.addEventListener("resize", this.resize);
      this.resize();
    }

    setOrder(n) {
      this.n = n === 2 ? 2 : 3;
      this.reset();
    }

    setView(flat) {
      this.view = Array.isArray(flat) && flat.length === 9
        ? [flat.slice(0, 3), flat.slice(3, 6), flat.slice(6, 9)]
        : IDENTITY();
    }

    reset() {
      this.animId = (this.animId || 0) + 1;
      this.cubies = [];
      const values = this.n === 2 ? [-0.5, 0.5] : [-1, 0, 1];
      for (const x of values) {
        for (const y of values) {
          for (const z of values) {
            const colors = {};
            for (const face of FACES) {
              const axis = face.n[0] ? 0 : face.n[1] ? 1 : 2;
              const sign = face.n[axis];
              const p = [x, y, z];
              if (Math.abs(p[axis] - sign * (this.n === 2 ? 0.5 : 1)) < 0.01) {
                colors[face.key] = COLORS[face.key];
              }
            }
            this.cubies.push({ pos: [x, y, z], orient: IDENTITY(), colors });
          }
        }
      }
      this.turn = null;
      this.busy = false;
    }

    loadSetup(setup) {
      this.reset();
      if (!setup) return;
      for (const cubie of this.cubies) cubie.colors = {};
      const n = this.n;
      const edge = n === 2 ? 0.5 : 1;
      const cell = (i) => i - (n - 1) / 2;
      for (const face of FACES) {
        const grid = setup[face.key];
        if (!grid || grid.length !== n * n) continue;
        for (let r = 0; r < n; r += 1) {
          for (let c = 0; c < n; c += 1) {
            const a = cell(c);
            const b = cell(r);
            let pos;
            if (face.key === "U") pos = [a, edge, b];
            else if (face.key === "D") pos = [a, -edge, -b];
            else if (face.key === "F") pos = [a, -b, edge];
            else if (face.key === "B") pos = [-a, -b, -edge];
            else if (face.key === "R") pos = [edge, -b, -a];
            else pos = [-edge, -b, a];
            const colorKey = grid[r * n + c];
            if (!colorKey || colorKey === "?") continue;
            const cubie = this.cubies.find((item) =>
              Math.abs(item.pos[0] - pos[0]) < 0.01 &&
              Math.abs(item.pos[1] - pos[1]) < 0.01 &&
              Math.abs(item.pos[2] - pos[2]) < 0.01
            );
            if (cubie) cubie.colors[face.key] = COLOR_LETTER[colorKey] || colorKey;
          }
        }
      }
    }

    isLayer(cubie, move) {
      return move.layers.some((layer) => {
        const value = this.n === 2 ? layer * 0.5 : layer;
        return Math.abs(cubie.pos[move.axis] - value) < 0.01;
      });
    }

    isSolved() {
      const faces = new Map();
      for (const cubie of this.cubies) {
        for (const face of FACES) {
          const color = cubie.colors[face.key];
          if (!color) continue;
          const normal = matVec(cubie.orient, face.n).map((v) => Math.round(v));
          const key = normal.join(",");
          if (!faces.has(key)) faces.set(key, new Set());
          faces.get(key).add(color);
        }
      }
      return faces.size === 6 && [...faces.values()].every((set) => set.size === 1);
    }

    apply(token) {
      const move = parseMove(token);
      const selected = this.cubies.filter((c) => this.isLayer(c, move));
      this.commit(move, selected);
    }

    commit(move, selected) {
      const m = rotationMatrix(move.axis, move.angle);
      for (const cubie of selected) {
        cubie.pos = roundVec(matVec(m, cubie.pos));
        cubie.orient = roundMatrix(matMul(m, cubie.orient));
      }
    }

    animate(token, duration) {
      if (this.busy) return Promise.resolve(false);
      const move = parseMove(token);
      const selected = this.cubies.filter((c) => this.isLayer(c, move));
      const animId = ++this.animId;
      this.busy = true;
      if (!duration) {
        this.commit(move, selected);
        this.busy = false;
        this.render();
        return Promise.resolve(true);
      }
      return new Promise((resolve) => {
        const start = performance.now();
        this.turn = { move, selected, angle: 0 };
        const frame = (now) => {
          if (animId !== this.animId) {
            this.turn = null;
            this.busy = false;
            this.render();
            resolve(false);
            return;
          }
          const raw = Math.min(1, (now - start) / duration);
          const eased = raw < 0.5 ? 4 * raw * raw * raw : 1 - Math.pow(-2 * raw + 2, 3) / 2;
          this.turn.angle = move.angle * eased;
          this.render();
          if (raw < 1) {
            requestAnimationFrame(frame);
          } else {
            this.commit(move, selected);
            this.turn = null;
            this.busy = false;
            this.render();
            resolve(true);
          }
        };
        requestAnimationFrame(frame);
      });
    }

    displayed(cubie) {
      if (!this.turn || !this.turn.selected.includes(cubie)) return cubie;
      const m = rotationMatrix(this.turn.move.axis, this.turn.angle);
      return {
        pos: matVec(m, cubie.pos),
        orient: matMul(m, cubie.orient),
        colors: cubie.colors,
      };
    }

    resize() {
      const rect = this.canvas.getBoundingClientRect();
      const w = Math.max(1, Math.round(rect.width));
      const h = Math.max(1, Math.round(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = Math.round(w * dpr);
      this.canvas.height = Math.round(h * dpr);
      this.w = w;
      this.h = h;
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.render();
    }

    render() {
      const ctx = this.ctx;
      if (!ctx || !this.w || !this.h) return;
      const w = this.w;
      const h = this.h;
      const cx = w / 2;
      const cy = h * this.centerRatio;
      const view = this.view;
      const scale = Math.min(w, h) * this.scaleFactor * (this.n === 2 ? 1.45 : 1);
      const project = (v) => {
        const p = matVec(view, v);
        return {
          x: cx + (p[0] - p[2]) * 0.866 * scale,
          y: cy + (p[0] + p[2]) * 0.5 * scale - p[1] * scale,
        };
      };

      ctx.clearRect(0, 0, w, h);
      ctx.save();
      ctx.translate(cx, cy + scale * 2.55);
      ctx.scale(1, 0.28);
      const shadow = ctx.createRadialGradient(0, 0, 2, 0, 0, scale * 2.6);
      shadow.addColorStop(0, "rgba(0,0,0,.36)");
      shadow.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = shadow;
      ctx.beginPath();
      ctx.arc(0, 0, scale * 2.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      const items = this.cubies.map((cubie) => {
        const d = this.displayed(cubie);
        const p = matVec(view, d.pos);
        return { cubie: d, depth: p[0] + p[1] + p[2] };
      }).sort((a, b) => a.depth - b.depth);

      for (const item of items) this.drawCubie(ctx, item.cubie, project);
    }

    drawCubie(ctx, cubie, project) {
      for (const face of FACES) {
        const normal = matVec(this.view, matVec(cubie.orient, face.n));
        if (normal[0] + normal[1] + normal[2] <= 0.025) continue;
        const verts = face.v.map((v) => project([
          cubie.pos[0] + matVec(cubie.orient, v)[0],
          cubie.pos[1] + matVec(cubie.orient, v)[1],
          cubie.pos[2] + matVec(cubie.orient, v)[2],
        ]));
        roundedPolygon(ctx, verts, 4);
        ctx.fillStyle = "#0a1322";
        ctx.fill();
        ctx.strokeStyle = "rgba(2,6,12,.75)";
        ctx.lineWidth = 1;
        ctx.stroke();

        const color = cubie.colors[face.key];
        if (!color) continue;
        const stickerVerts = face.v.map((v) => {
          const local = [
            v[0] * STICKER_SCALE + face.n[0] * STICKER_LIFT,
            v[1] * STICKER_SCALE + face.n[1] * STICKER_LIFT,
            v[2] * STICKER_SCALE + face.n[2] * STICKER_LIFT,
          ];
          const world = matVec(cubie.orient, local);
          return project([
            cubie.pos[0] + world[0],
            cubie.pos[1] + world[1],
            cubie.pos[2] + world[2],
          ]);
        });
        roundedPolygon(ctx, stickerVerts, 3);
        ctx.fillStyle = color;
        ctx.fill();
        ctx.strokeStyle = "#07101e";
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }
    }
  }

  function roundedPolygon(ctx, pts, radius) {
    if (!pts.length) return;
    ctx.beginPath();
    const n = pts.length;
    for (let i = 0; i < n; i += 1) {
      const prev = pts[(i - 1 + n) % n];
      const curr = pts[i];
      const next = pts[(i + 1) % n];
      const v1 = unit({ x: prev.x - curr.x, y: prev.y - curr.y });
      const v2 = unit({ x: next.x - curr.x, y: next.y - curr.y });
      const a = { x: curr.x + v1.x * radius, y: curr.y + v1.y * radius };
      const b = { x: curr.x + v2.x * radius, y: curr.y + v2.y * radius };
      if (i === 0) ctx.moveTo(a.x, a.y);
      else ctx.lineTo(a.x, a.y);
      ctx.quadraticCurveTo(curr.x, curr.y, b.x, b.y);
    }
    ctx.closePath();
  }

  function unit(v) {
    const len = Math.hypot(v.x, v.y) || 1;
    return { x: v.x / len, y: v.y / len };
  }

  /* ------------------------------------------------------------------ */
  /* Demo controller                                                    */
  /* ------------------------------------------------------------------ */
  const DEMOS = [
    {
      id: "right-hand",
      title: "右手公式",
      tokens: ["R", "U", "R'", "U'"],
      note: "层先法最常用的右手插入手法。先摆好对应局面，播放后会回到复原状态。",
    },
    {
      id: "left-hand",
      title: "左手公式",
      tokens: ["L'", "U'", "L", "U"],
      note: "右手公式的镜像。左层逆时针起手，适合处理左侧的角块与棱块。",
    },
    {
      id: "cross",
      title: "顶层十字",
      tokens: ["F", "R", "U", "R'", "U'", "F'"],
      note: "把顶层黄色棱块拼成十字。注意 F 和 F' 是前层，不要和顶层 U 混淆。",
    },
    {
      id: "fish",
      title: "小鱼",
      tokens: ["R", "U", "R'", "U", "R", "U2", "R'"],
      note: "入门 OLL 的小鱼公式。U2 要连转 180°，中间不要停顿。",
    },
    {
      id: "single-r",
      title: "单步 R",
      tokens: ["R"],
      note: "最基础的一步：从右侧看，右层顺时针转 90°。R' 就是反方向。",
      solvedStart: true,
    },
  ];

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const engine = new CubeEngine(canvas);
  const refs = {
    tabs: document.getElementById("motion-tabs"),
    title: document.getElementById("motion-demo-title"),
    alg: document.getElementById("motion-demo-alg"),
    note: document.getElementById("motion-demo-note"),
    count: document.getElementById("motion-count"),
    bar: document.getElementById("motion-bar"),
    steps: document.getElementById("motion-steps"),
    current: document.getElementById("motion-current"),
    currentNote: document.getElementById("motion-current-note"),
    status: document.getElementById("motion-status"),
    play: document.getElementById("motion-play"),
    prev: document.getElementById("motion-prev"),
    next: document.getElementById("motion-next"),
    reset: document.getElementById("motion-reset"),
    speed: document.getElementById("motion-speed"),
    live: document.getElementById("motion-live"),
    customForm: document.getElementById("motion-custom"),
    customInput: document.getElementById("motion-input"),
    customGo: document.getElementById("motion-custom-play"),
    customHint: document.getElementById("motion-custom-hint"),
  };

  const PLAY_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>';
  const PAUSE_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h4v14H7zM13 5h4v14h-4z"/></svg>';
  const CUSTOM_HINT = "支持括号与中文标点，例如 (R U')(R U) / R U R' U2 / r M x。";

  let demo = DEMOS[0];
  let prep = invertAlgorithm(demo.tokens);
  let index = 0;
  let playing = false;
  let speed = 1;
  let runId = 0;
  let autoPlayed = false;

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
  }

  function duration(token) {
    if (reduceMotion.matches) return 0;
    const base = token.endsWith("2") ? 640 : 500;
    return base / speed;
  }

  function seek(nextIndex) {
    engine.reset();
    for (const token of prep) engine.apply(token);
    for (let i = 0; i < nextIndex; i += 1) engine.apply(demo.tokens[i]);
    index = nextIndex;
    engine.render();
    renderUI();
  }

  function selectDemo(nextDemo) {
    if (engine.busy) return;
    runId += 1;
    playing = false;
    demo = nextDemo;
    prep = demo.solvedStart ? [] : invertAlgorithm(demo.tokens);
    index = 0;
    engine.reset();
    for (const token of prep) engine.apply(token);
    engine.render();
    if (demo.id !== "custom") {
      refs.customHint.textContent = CUSTOM_HINT;
      refs.customHint.classList.remove("is-error");
    }
    renderUI();
  }

  function playCustom(raw) {
    if (engine.busy) return;
    let tokens;
    try {
      tokens = parseFormula(raw);
    } catch (error) {
      const detail = error.message === "Empty formula"
        ? "先输入一条公式，例如 R U R' U'。"
        : "无法识别“" + error.message.replace("Unsupported move: ", "") + "”，请检查字母和后缀。";
      refs.customHint.textContent = detail;
      refs.customHint.classList.add("is-error");
      refs.customInput.focus();
      return;
    }
    if (tokens.length > 40) {
      refs.customHint.textContent = "公式太长了，先输入 40 步以内的片段。";
      refs.customHint.classList.add("is-error");
      refs.customInput.focus();
      return;
    }
    const next = {
      id: "custom",
      title: "自定义公式",
      tokens,
      note: "从复原态开始，按顺序执行你输入的公式；播放结束会停在这条公式的结果。",
      solvedStart: true,
    };
    selectDemo(next);
    refs.customInput.value = tokens.join(" ");
    refs.customHint.textContent = "共 " + tokens.length + " 步，正在从复原态演示。";
    refs.customHint.classList.remove("is-error");
    window.setTimeout(() => {
      if (!playing && !engine.busy) togglePlay();
    }, 80);
  }

  function setPlaying(next) {
    playing = next;
    renderUI();
  }

  async function togglePlay() {
    if (playing) {
      setPlaying(false);
      return;
    }
    if (engine.busy) return;
    if (index >= demo.tokens.length) {
      seek(0);
    }
    const myRun = ++runId;
    setPlaying(true);
    while (playing && myRun === runId && index < demo.tokens.length) {
      const token = demo.tokens[index];
      renderUI();
      await engine.animate(token, duration(token));
      if (myRun !== runId) return;
      index += 1;
      renderUI();
    }
    if (myRun === runId) setPlaying(false);
  }

  async function stepForward() {
    if (engine.busy || index >= demo.tokens.length) return;
    playing = false;
    const token = demo.tokens[index];
    renderUI();
    await engine.animate(token, duration(token));
    index += 1;
    renderUI();
  }

  function stepBack() {
    if (engine.busy) return;
    playing = false;
    seek(Math.max(0, index - 1));
  }

  function resetDemo() {
    if (engine.busy) return;
    playing = false;
    seek(0);
  }

  function renderUI() {
    const tokens = demo.tokens;
    refs.title.textContent = demo.title;
    refs.alg.textContent = tokens.join(" ");
    refs.note.textContent = demo.note;
    refs.count.textContent = index + " / " + tokens.length;
    refs.bar.style.width = tokens.length ? (index / tokens.length) * 100 + "%" : "0%";

    refs.steps.innerHTML = tokens.map((token, i) => {
      const cls = i < index ? "is-done" : i === index ? "is-current" : "";
      return '<span class="motion-step ' + cls + '">' + escapeHtml(token) + "</span>";
    }).join("");

    if (index < tokens.length) {
      refs.current.textContent = tokens[index];
      refs.currentNote.textContent = describeToken(tokens[index]);
    } else {
      refs.current.textContent = "✓";
      refs.currentNote.textContent = "本段演示完成，可从头再看一次。";
    }

    refs.play.innerHTML = (playing ? PAUSE_ICON : PLAY_ICON) + "<span>" +
      (playing ? "暂停" : index >= tokens.length ? "再播一次" : "播放") + "</span>";
    refs.prev.disabled = engine.busy || index === 0;
    refs.next.disabled = engine.busy || index >= tokens.length;
    refs.reset.disabled = engine.busy;
    refs.play.disabled = false;
    refs.customGo.disabled = engine.busy;
    refs.status.textContent = playing ? "播放中" : index >= tokens.length ? "已完成" : "准备就绪";

    refs.tabs.querySelectorAll(".motion-tab").forEach((tab) => {
      const active = tab.dataset.demo === demo.id;
      tab.classList.toggle("is-active", active);
      tab.setAttribute("aria-pressed", active ? "true" : "false");
      tab.disabled = engine.busy;
    });
    refs.speed.querySelectorAll("button").forEach((button) => {
      button.classList.toggle("is-active", Number(button.dataset.speed) === speed);
    });

    refs.live.textContent = index < tokens.length
      ? demo.title + "，下一步 " + tokens[index] + "，" + describeToken(tokens[index])
      : demo.title + " 演示完成";

    if (demo.id === "custom") {
      const base = "共 " + tokens.length + " 步";
      refs.customHint.textContent = index >= tokens.length
        ? base + "，演示完成。"
        : playing ? base + "，正在从复原态演示。" : base + "，点击播放从复原态演示。";
      refs.customHint.classList.remove("is-error");
    }
  }

  function buildTabs() {
    refs.tabs.innerHTML = DEMOS.map((item) =>
      '<button type="button" class="motion-tab" data-demo="' + item.id + '" aria-pressed="false">' +
      escapeHtml(item.title) + "</button>"
    ).join("");
    refs.tabs.addEventListener("click", (event) => {
      const button = event.target.closest(".motion-tab");
      if (!button || button.disabled) return;
      const next = DEMOS.find((item) => item.id === button.dataset.demo);
      if (next) selectDemo(next);
    });
  }

  buildTabs();
  refs.play.addEventListener("click", togglePlay);
  refs.prev.addEventListener("click", stepBack);
  refs.next.addEventListener("click", stepForward);
  refs.reset.addEventListener("click", resetDemo);
  refs.speed.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-speed]");
    if (!button) return;
    speed = Number(button.dataset.speed) || 1;
    renderUI();
  });

  refs.customForm.addEventListener("submit", (event) => {
    event.preventDefault();
    playCustom(refs.customInput.value);
  });

  // --------------------------------------------------------------------
  // Per-formula player (library cards -> modal)
  // --------------------------------------------------------------------
  const formulaModal = document.getElementById("formula-modal");
  const formulaRefs = formulaModal ? {
    canvas: document.getElementById("formula-canvas"),
    close: document.getElementById("formula-close"),
    status: document.getElementById("formula-status"),
    code: document.getElementById("formula-code"),
    title: document.getElementById("formula-title"),
    desc: document.getElementById("formula-desc"),
    alg: document.getElementById("formula-alg"),
    count: document.getElementById("formula-count"),
    bar: document.getElementById("formula-bar"),
    steps: document.getElementById("formula-steps"),
    current: document.getElementById("formula-current"),
    currentNote: document.getElementById("formula-current-note"),
    play: document.getElementById("formula-play"),
    prev: document.getElementById("formula-prev"),
    next: document.getElementById("formula-next"),
    reset: document.getElementById("formula-reset"),
    speed: document.getElementById("formula-speed"),
  } : null;

  let formulaEngine = formulaRefs ? new CubeEngine(formulaRefs.canvas, { scale: 0.11, center: 0.54 }) : null;
  let formulaTokens = [];
  let formulaSetup = null;
  let formulaView = null;
  let formulaOrder = 3;
  let formulaIndex = 0;
  let formulaPlaying = false;
  let formulaSpeed = 1;
  let formulaRun = 0;
  let formulaLastFocus = null;
  let formulaAutoTimer = 0;
  let formulaOpen = false;

  function formulaDuration(token) {
    if (reduceMotion.matches) return 0;
    const base = token.endsWith("2") ? 620 : 460;
    return base / formulaSpeed;
  }

  function renderFormula() {
    if (!formulaRefs) return;
    const total = formulaTokens.length;
    formulaRefs.count.textContent = formulaIndex + " / " + total;
    formulaRefs.bar.style.setProperty("--progress", total ? (formulaIndex / total) * 100 + "%" : "0%");
    formulaRefs.steps.innerHTML = formulaTokens.map((token, i) => {
      const cls = i < formulaIndex ? "is-done" : i === formulaIndex ? "is-current" : "";
      return '<span class="formula-step ' + cls + '">' + escapeHtml(token) + "</span>";
    }).join("");

    if (formulaIndex < total) {
      formulaRefs.current.textContent = formulaTokens[formulaIndex];
      formulaRefs.currentNote.textContent = describeToken(formulaTokens[formulaIndex]);
    } else {
      formulaRefs.current.textContent = "✓";
      formulaRefs.currentNote.textContent = "本段演示完成，可从头再看一次。";
    }

    formulaRefs.play.innerHTML = (formulaPlaying ? PAUSE_ICON : PLAY_ICON) + "<span>" +
      (formulaPlaying ? "暂停" : formulaIndex >= total ? "再播一次" : "播放") + "</span>";
    formulaRefs.prev.disabled = formulaEngine.busy || formulaIndex === 0;
    formulaRefs.next.disabled = formulaEngine.busy || formulaIndex >= total;
    formulaRefs.reset.disabled = formulaEngine.busy;
    formulaRefs.status.textContent = formulaPlaying ? "播放中" : formulaIndex >= total && total ? "已完成" : "准备就绪";
    formulaRefs.speed.querySelectorAll("button").forEach((button) => {
      button.classList.toggle("is-active", Number(button.dataset.formulaSpeed) === formulaSpeed);
    });
  }

  function seekFormula(nextIndex) {
    if (!formulaEngine) return;
    formulaEngine.setOrder(formulaOrder);
    formulaEngine.setView(formulaView);
    if (formulaSetup) {
      formulaEngine.loadSetup(formulaSetup);
    } else {
      formulaEngine.reset();
      for (const token of invertAlgorithm(formulaTokens)) formulaEngine.apply(token);
    }
    for (let i = 0; i < nextIndex; i += 1) formulaEngine.apply(formulaTokens[i]);
    formulaIndex = nextIndex;
    formulaEngine.render();
    renderFormula();
  }

  function openFormula(detail) {
    if (!formulaRefs || !detail) return;
    let tokens;
    try {
      tokens = parseFormula(detail.alg);
    } catch (error) {
      console.warn("Cannot play formula:", detail.alg, error);
      return;
    }
    if (!tokens.length) return;
    window.clearTimeout(formulaAutoTimer);
    formulaRun += 1;
    formulaPlaying = false;
    formulaTokens = tokens;
    formulaSetup = detail.setup || null;
    formulaView = detail.view || null;
    formulaOrder = detail.n === 2 ? 2 : 3;
    formulaIndex = 0;
    formulaSpeed = 1;
    formulaOpen = true;
    formulaLastFocus = document.activeElement;

    formulaRefs.code.textContent = (detail.code || detail.id || "FORMULA") + (detail.sectionTitle ? " · " + detail.sectionTitle : "");
    formulaRefs.title.textContent = detail.name || "公式演示";
    formulaRefs.desc.textContent = detail.note || detail.tip || "从初始局面开始，跟着每一步看清转动方向。";
    formulaRefs.alg.textContent = tokens.join(" ");
    formulaModal.hidden = false;
    document.body.classList.add("is-modal-open");
    formulaEngine.resize();
    seekFormula(0);
    requestAnimationFrame(() => {
      formulaEngine.resize();
      formulaEngine.render();
      formulaRefs.close.focus({ preventScroll: true });
    });

    formulaAutoTimer = window.setTimeout(() => {
      if (reduceMotion.matches) return;
      if (formulaOpen && !formulaPlaying && !formulaEngine.busy) toggleFormulaPlay();
    }, 480);
  }

  function closeFormula() {
    if (!formulaRefs || !formulaOpen) return;
    formulaOpen = false;
    formulaRun += 1;
    formulaPlaying = false;
    window.clearTimeout(formulaAutoTimer);
    formulaModal.hidden = true;
    document.body.classList.remove("is-modal-open");
    formulaEngine.reset();
    formulaEngine.render();
    if (formulaLastFocus && typeof formulaLastFocus.focus === "function") {
      formulaLastFocus.focus({ preventScroll: true });
    }
  }

  function toggleFormulaPlay() {
    if (!formulaRefs) return;
    if (formulaPlaying) {
      formulaPlaying = false;
      formulaRun += 1;
      renderFormula();
      return;
    }
    if (formulaEngine.busy || !formulaTokens.length) return;
    if (formulaIndex >= formulaTokens.length) seekFormula(0);
    const run = ++formulaRun;
    formulaPlaying = true;
    renderFormula();
    (async () => {
      while (formulaPlaying && run === formulaRun && formulaIndex < formulaTokens.length) {
        const token = formulaTokens[formulaIndex];
        renderFormula();
        const ok = await formulaEngine.animate(token, formulaDuration(token));
        if (run !== formulaRun) return;
        if (!ok) break;
        formulaIndex += 1;
        renderFormula();
      }
      if (run === formulaRun) {
        formulaPlaying = false;
        renderFormula();
      }
    })();
  }

  async function stepFormula() {
    if (!formulaRefs || formulaEngine.busy || formulaIndex >= formulaTokens.length) return;
    formulaPlaying = false;
    formulaRun += 1;
    renderFormula();
    const ok = await formulaEngine.animate(formulaTokens[formulaIndex], formulaDuration(formulaTokens[formulaIndex]));
    if (!ok) return;
    formulaIndex += 1;
    renderFormula();
  }

  function formulaBack() {
    if (!formulaRefs || formulaEngine.busy) return;
    formulaPlaying = false;
    formulaRun += 1;
    seekFormula(Math.max(0, formulaIndex - 1));
  }

  function formulaReset() {
    if (!formulaRefs || formulaEngine.busy) return;
    formulaPlaying = false;
    formulaRun += 1;
    seekFormula(0);
  }

  if (formulaRefs) {
    window.addEventListener("cube:play-formula", (event) => openFormula(event.detail));
    formulaRefs.close.addEventListener("click", closeFormula);
    formulaModal.addEventListener("click", (event) => {
      if (event.target.closest("[data-formula-close]")) closeFormula();
    });
    formulaRefs.play.addEventListener("click", toggleFormulaPlay);
    formulaRefs.prev.addEventListener("click", formulaBack);
    formulaRefs.next.addEventListener("click", stepFormula);
    formulaRefs.reset.addEventListener("click", formulaReset);
    formulaRefs.speed.addEventListener("click", (event) => {
      const button = event.target.closest("button[data-formula-speed]");
      if (!button) return;
      formulaSpeed = Number(button.dataset.formulaSpeed) || 1;
      renderFormula();
    });
    document.addEventListener("keydown", (event) => {
      if (!formulaOpen) return;
      if (event.key === "Escape") {
        event.preventDefault();
        closeFormula();
        return;
      }
      if (event.key === " " && !event.target.closest("button")) {
        event.preventDefault();
        toggleFormulaPlay();
      } else if (event.key === "ArrowRight" && !event.target.closest("input, button")) {
        event.preventDefault();
        stepFormula();
      } else if (event.key === "ArrowLeft" && !event.target.closest("input, button")) {
        event.preventDefault();
        formulaBack();
      }
    });
    window.addEventListener("hashchange", closeFormula);
    document.addEventListener("visibilitychange", () => {
      if (document.hidden && formulaPlaying) {
        formulaPlaying = false;
        formulaRun += 1;
        renderFormula();
      }
    });
  }

  window.CubeMotion = {
    CubeEngine,
    parseFormula,
    openFormula,
    closeFormula,
  };

  // Start with the first demo prepared, then play it once when scrolled into view.
  selectDemo(DEMOS[0]);
  if ("IntersectionObserver" in window && !reduceMotion.matches) {
    const observer = new IntersectionObserver((entries) => {
      if (autoPlayed || !entries.some((entry) => entry.isIntersecting)) return;
      autoPlayed = true;
      window.setTimeout(() => {
        if (!playing && !engine.busy) togglePlay();
      }, 700);
    }, { threshold: 0.45 });
    observer.observe(document.querySelector(".motion-shell"));
  }

  // Do not keep animating when the user leaves the home view or the tab.
  function pauseForHidden() {
    if (document.getElementById("view-home") && document.getElementById("view-home").hidden && playing) {
      setPlaying(false);
    }
  }
  window.addEventListener("hashchange", pauseForHidden);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && playing) setPlaying(false);
  });
  reduceMotion.addEventListener("change", () => {
    if (reduceMotion.matches && playing) setPlaying(false);
  });
})();

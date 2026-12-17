// The Connection

const store = (k, v) => {
  try { return v === undefined ? sessionStorage.getItem(k) : sessionStorage.setItem(k, v); }
  catch { return null; }
};
if (store("experience") === "true") document.documentElement.classList.add("resume");

// Settings

const TOTAL = 84, GROUP_SIZE = 8, GROUPS = 3, ACTIVE = GROUP_SIZE * GROUPS;
const CLUMPS = 5, CLUMP_SIZE = 8, RANGE = 88, RANGE_SQ = RANGE * RANGE;
const BREAK_DIST = 340, BREAK_DIST_SQ = BREAK_DIST * BREAK_DIST;
const CLICK = 180, CLICK_SQ = CLICK * CLICK, FORCE = 2.6;
const SPEED = 7, SPEED_SQ = SPEED * SPEED;
const QUOTE_TIME = 100;
const FADE = 1000, WAIT = 1000, QUIET = 0.7, LOUD = 1, TOUCH = 0.3, TOUCH_COOLDOWN = 90;
const MARGIN = 80, PADDING = 12, TAU = Math.PI * 2;
const SHAPES = ["circle", "square", "triangle"];
const FORMATIONS = ["web", "transit", "tree", "spiral", "clusters"];
const BG_BEIGE = "#FFFAEA";
const BG_BLACK = "#10100F";
const BG_BLACK_RGB = [16, 16, 15];
const BG_BEIGE_RGB = [255, 250, 234];
const MUTED_MID = [128, 126, 121];
const ELEMENT_COLORS = [
  [255, 95, 1],
  [75, 34, 100],
  [0, 89, 34]
];

const quotes = [
  "- --- / .-.. . .- ...- . / -. --- / --- -. . / -... . .... .. -. -..",
  ".-- . / -- ..- ... - / .-. . .- -.-. .... / - .... --- ... . / ..-. ..- .-. - .... . ... - / -... . .... .. -. -.. / ..-. .. .-. ... -",
  "⠞⠕ ⠇⠑⠁⠧⠑ ⠝⠕ ⠕⠝⠑ ⠃⠑⠓⠊⠝⠙",
  " ⠺⠑ ⠍⠥⠎⠞ ⠗⠑⠁⠉⠓ ⠞⠓⠕⠎⠑ ⠋⠥⠗⠞⠓⠑⠎⠞ ⠃⠑⠓⠊⠝",
  "01110100 01101111 00100000 01101100 01100101 01100001 01110110 01100101 00100000 01101110 01101111 00100000 01101111 01101110 01100101 00100000 01100010 01100101 01101000 01101001 01101110 01100100",
  "01110111 01100101 00100000 01101101 01110101 01110011 01110100 00100000 01110010 01100101 01100001 01100011 01101000 00100000 01110100 01101000 01101111 01110011 01100101 00100000 01100110 01110101 01110010 01110100 01101000 01100101 01110011 01110100 00100000 01100010 01100101 01101000 01101001 01101110 01100100 00100000 01100110 01101001 01110010 01110011 01110100"
];
const fonts = ["Arial", "Verdana", "Georgia", "Courier New", "Trebuchet MS", "Times New Roman", "Helvetica"];

let particles = [], links = [], grid;
let paletteRgb = ELEMENT_COLORS, desatPaletteCss = [];
let font, size, colour, quote, quoteX, quoteY;
let formation = "clusters", shapeClock = 0, rightBgFade = 0, connectGrowth = 0, allAligned = false, alignProgress = 0, alignCellStep = 100;
let experienceStarted = false, lastTouchAt = 0;

function rnd(a, b) { return b === undefined ? Math.random() * a : a + Math.random() * (b - a); }
function distSq(ax, ay, bx, by) { return (ax - bx) * (ax - bx) + (ay - by) * (ay - by); }
function toRgba(rgb, a) { return `rgba(${rgb[0] | 0},${rgb[1] | 0},${rgb[2] | 0},${a.toFixed(3)})`; }
function randomRgb() { return paletteRgb[(Math.random() * paletteRgb.length) | 0]; }
function clamp(v, max) { return v < 0 ? 0 : v > max ? max : v; }
function gridMargin() { return windowWidth > 1100 ? MARGIN : windowWidth > 700 ? 32 : 16; }
function applyDensity() { pixelDensity(windowWidth <= 1100 ? Math.min(displayDensity(), 2) : 1); }
function updateDesatColors() {
  desatPaletteCss = ELEMENT_COLORS.map(rgb =>
    toRgba([rgb[0] * 0.36 + MUTED_MID[0] * 0.64, rgb[1] * 0.36 + MUTED_MID[1] * 0.64, rgb[2] * 0.36 + MUTED_MID[2] * 0.64], 0.54)
  );
}
updateDesatColors();

// Audio & UI

const ambiences = [1, 2, 3, 4, 5, 6].map(n => `../designed-sounds/ambience ${n}.wav`);
const ambChoices = ambiences.filter(f => f !== store("ambience"));
const ambSrc = ambChoices[(Math.random() * ambChoices.length) | 0];
store("ambience", ambSrc);

function makeAudio(src, loop = false, volume = 1, poolSize = 1) {
  const s = { pool: [], idx: 0, ok: true };
  s.pool = Array.from({ length: poolSize }, () => {
    const a = new Audio(src);
    a.loop = loop;
    a.preload = "auto";
    a.volume = volume;
    a.addEventListener("error", () => { s.ok = false; }, { once: true });
    return a;
  });
  s.audio = s.pool[0];
  return s;
}

const touchSfx = makeAudio("../designed-sounds/particles touch.wav", false, TOUCH, 4);
const mouseSfx = makeAudio("../designed-sounds/mouse.wav", false, 1);
const ambience = makeAudio(ambSrc, true, QUIET);
let ambienceReady = false;

const setAmbience = vol => {
  ambience.audio.volume = ambSrc.includes("5.wav") ? 0.4 : ambSrc.includes("6.wav") ? 0.2 : vol;
};
setAmbience(QUIET);

function playSfx(s, cooldown = 0) {
  if (!s.ok) return;
  if (cooldown) {
    const now = performance.now();
    if (now - lastTouchAt < cooldown) return;
    lastTouchAt = now;
  }
  const a = s.pool[s.idx];
  s.idx = (s.idx + 1) % s.pool.length;
  try { a.currentTime = 0; } catch {}
  a.play()?.catch(err => { if (err?.name === "NotSupportedError") s.ok = false; });
}

function playAmbience() {
  if (!ambience.ok || (ambienceReady && !ambience.audio.paused)) return;
  ambience.audio.play()?.then(() => { ambienceReady = true; }).catch(() => { ambienceReady = false; });
}

function resumeAmbience() {
  if (!ambience.ok || (ambienceReady && !ambience.audio.paused)) return;
  setAmbience(store("experience") === "true" || experienceStarted ? LOUD : QUIET);
  playAmbience();
}

ambience.audio.addEventListener("canplay", playAmbience, { once: true });
window.addEventListener("pageshow", resumeAmbience);

function togglePanel(panel, btn, open) {
  panel.classList.toggle("open", open);
  panel.setAttribute("aria-hidden", String(!open));
  btn.setAttribute("aria-expanded", String(open));
}

function initUI() {
  const el = id => document.getElementById(id);
  const landing = el("landing"), info = el("info"), panel = el("panel"), start = el("start"), close = el("close");

  ["pointerdown", "pointerup", "mousedown", "touchstart", "keydown", "click"].forEach(ev =>
    document.addEventListener(ev, resumeAmbience)
  );

  // Standalone editor mode.
  if (!landing || !start) {
    experienceStarted = true;
    setAmbience(LOUD);
    playAmbience();
    return;
  }

  start.onclick = () => {
    playSfx(mouseSfx);
    store("experience", "true");
    landing.classList.add("hidden");
    experienceStarted = true;
    shapeClock = 0;
    setAmbience(LOUD);
    playAmbience();
  };

  if (info && panel) {
    info.onclick = () => { playSfx(mouseSfx); togglePanel(panel, info, !panel.classList.contains("open")); };
    info.ondblclick = panel.ondblclick = () => togglePanel(panel, info, false);
    if (close) close.onclick = () => togglePanel(panel, info, false);
  }

  if (store("experience") === "true") {
    experienceStarted = true;
    landing.classList.add("hidden");
    setAmbience(LOUD);
  } else {
    landing.classList.add("ready");
  }
  playAmbience();
}

document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", initUI, { once: true }) : initUI();

// Grid

class SpatialGrid {
  constructor(cellSize) {
    this.inv = 1 / cellSize;
    this.cols = this.rows = 0;
    this.buckets = [];
    this.used = [];
  }

  rebuild(items, w, h) {
    for (let i = 0; i < this.used.length; i++) this.buckets[this.used[i]].length = 0;
    this.used.length = 0;
    this.cols = Math.max(1, Math.ceil(w * this.inv));
    this.rows = Math.max(1, Math.ceil(h * this.inv));
    while (this.buckets.length < this.cols * this.rows) this.buckets.push([]);

    for (let i = 0; i < items.length; i++) {
      const p = items[i];
      const idx = clamp((p.pos.y * this.inv) | 0, this.rows - 1) * this.cols + clamp((p.pos.x * this.inv) | 0, this.cols - 1);
      const b = this.buckets[idx];
      if (!b.length) this.used.push(idx);
      b.push(p);
    }
  }

  query(p, cb) {
    const cx = clamp((p.pos.x * this.inv) | 0, this.cols - 1), cy = clamp((p.pos.y * this.inv) | 0, this.rows - 1);
    const x0 = Math.max(0, cx - 1), x1 = Math.min(this.cols - 1, cx + 1);
    const y0 = Math.max(0, cy - 1), y1 = Math.min(this.rows - 1, cy + 1);
    for (let y = y0; y <= y1; y++) {
      for (let x = x0, row = y * this.cols; x <= x1; x++) {
        const b = this.buckets[row + x];
        for (let i = 0; i < b.length; i++) cb(p, b[i]);
      }
    }
  }
}

// Setup

function setup() {
  applyDensity();
  createCanvas(windowWidth, windowHeight);
  strokeCap(ROUND);
  grid = new SpatialGrid(RANGE + 10);
  chooseTheme();
  makeParticles();
  document.addEventListener("fullscreenchange", () => setTimeout(windowResized, 50));
}

function windowResized() {
  applyDensity();
  resizeCanvas(windowWidth, windowHeight);
  if (allAligned) assignAlignedGrid(false);
  else for (let i = 0; i < particles.length; i++) particles[i].bounce();
}

function particleScale() {
  const raw = 1 + connectGrowth * 0.55;
  return allAligned ? Math.min(raw, Math.max(0.75, alignCellStep / 68)) : raw;
}

function bridgeGridComponents(gridRows, rows, cols) {
  const parent = Array.from({ length: particles.length }, (_, i) => i);
  const find = x => (parent[x] === x ? x : (parent[x] = find(parent[x])));
  const unite = (a, b) => {
    const ra = find(a), rb = find(b);
    if (ra !== rb) { parent[ra] = rb; return true; }
    return false;
  };
  for (let i = 0; i < links.length; i++) unite(links[i].a.id, links[i].b.id);

  const addBridge = (a, b) => {
    a.activate(); b.activate();
    if (!a.neighbors.has(b.id)) {
      a.neighbors.add(b.id); b.neighbors.add(a.id);
      links.push(createLink(a, b, {
        weightTier: "medium",
        patternType: "solid",
        weak: false,
        pathType: "straight",
        growDelay: shapeClock,
        growDur: 40
      }));
    }
  };

  // Collect orthogonal grid neighbor pairs so bridges align cleanly along the grid.
  const pairs = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const a = gridRows[r][c];
      if (!a) continue;
      if (c + 1 < cols && gridRows[r][c + 1]) pairs.push([a, gridRows[r][c + 1]]);
      if (r + 1 < rows && gridRows[r + 1][c]) pairs.push([a, gridRows[r + 1][c]]);
    }
  }
  // Shuffle pairs lightly so bridging links distribute organically across the grid.
  for (let i = pairs.length - 1; i > 0; i--) {
    const j = (Math.random() * (i + 1)) | 0;
    [pairs[i], pairs[j]] = [pairs[j], pairs[i]];
  }

  for (let i = 0; i < pairs.length; i++) {
    const [a, b] = pairs[i];
    if (unite(a.id, b.id)) addBridge(a, b);
  }

  // Guarantee every single particle has at least 2 visible orthogonal grid connections at the end.
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const a = gridRows[r][c];
      if (!a) continue;
      const adj = [];
      if (c + 1 < cols && gridRows[r][c + 1]) adj.push(gridRows[r][c + 1]);
      if (r + 1 < rows && gridRows[r + 1][c]) adj.push(gridRows[r + 1][c]);
      if (c - 1 >= 0 && gridRows[r][c - 1]) adj.push(gridRows[r][c - 1]);
      if (r - 1 >= 0 && gridRows[r - 1][c]) adj.push(gridRows[r - 1][c]);
      let adjLinks = 0;
      for (let k = 0; k < adj.length; k++) if (a.neighbors.has(adj[k].id)) adjLinks++;
      for (let k = 0; k < adj.length && adjLinks < 2; k++) {
        if (!a.neighbors.has(adj[k].id)) { addBridge(a, adj[k]); adjLinks++; }
      }
    }
  }
}

function assignAlignedGrid(bridgeNetwork = false) {
  const gm = gridMargin();
  const padX = Math.max(48, width * 0.06);
  const padY = Math.max(48, height * 0.075);
  const left = gm + padX, right = Math.max(left + 40, width - gm - padX);
  const top = gm + padY, bottom = Math.max(top + 40, height - gm - padY);
  const innerW = right - left, innerH = bottom - top;

  let cols = 12, rows = 7;
  if (innerW >= innerH * 1.9) { cols = 14; rows = 6; }
  else if (innerW >= innerH) { cols = 12; rows = 7; }
  else if (innerH >= innerW * 1.9) { cols = 6; rows = 14; }
  else { cols = 7; rows = 12; }

  const stepX = cols > 1 ? innerW / (cols - 1) : 0;
  const stepY = rows > 1 ? innerH / (rows - 1) : 0;
  alignCellStep = Math.min(stepX || innerW, stepY || innerH);

  const byY = particles.slice().sort((a, b) => a.pos.y - b.pos.y);
  const gridRows = [];
  for (let r = 0; r < rows; r++) {
    const rowSlice = byY.slice(r * cols, (r + 1) * cols).sort((a, b) => a.pos.x - b.pos.x);
    gridRows.push(rowSlice);
    for (let c = 0; c < rowSlice.length; c++) {
      const p = rowSlice[c];
      p.targetX = cols > 1 ? left + c * stepX : (left + right) * 0.5;
      p.targetY = rows > 1 ? top + r * stepY : (top + bottom) * 0.5;
      p.crossing = false;
      p.side = p.targetX < width * 0.5 ? 0 : 1;
      p.rot = ((p.rot % TAU) + TAU) % TAU;
      if (p.rot > Math.PI) p.rot -= TAU;
    }
  }
  if (bridgeNetwork) bridgeGridComponents(gridRows, rows, cols);
}

function chooseTheme() {
  paletteRgb = ELEMENT_COLORS;
  updateDesatColors();
  font = random(fonts);
  chooseQuote();
}

function chooseQuote() {
  quote = random(quotes);
  size = rnd(40, 70);
  const r1 = randomRgb();
  colour = color(r1[0], r1[1], r1[2], 24);
  quoteX = rnd(width * 0.2, width * 0.8);
  quoteY = rnd(height * 0.2, height * 0.8);
}

function makeParticles() {
  const fChoices = FORMATIONS.filter(f => f !== store("formation"));
  formation = fChoices[(Math.random() * fChoices.length) | 0];
  store("formation", formation);
  shapeClock = 0;
  rightBgFade = 0;
  connectGrowth = 0;
  allAligned = false;
  alignProgress = 0;

  particles = Array.from({ length: TOTAL }, (_, i) => new Particle(i < ACTIVE, i));
  links = [];

  const showcase = [
    ["thick","straight","solid",0,0], ["thin","straight","solid",0,0],
    ["thick","straight","dotted",0,0], ["thin","straight","dotted",0,0],
    ["thick","straight","broken",0,0], ["thin","straight","broken",0,0],
    ["medium","straight","solid",0,0], ["medium","straight","dotted",0,0],
    ["thin","straight","solid",1,0], ["thick","straight","broken",1,0],
    ["thick","straight","solid",1,1], ["thick","straight","broken",0,1],
    ["medium","straight","solid",0,1], ["thin","straight","dotted",1,1]
  ];
  let idx = 0;
  const cx = width * 0.25, cy = height * 0.5;
  const usable = Math.min(width * 0.5 - gridMargin() * 0.7, height - gridMargin() * 2);

  const placeNode = (i, x, y, speed = 0.06, group = 0, revealAt = 0) => {
    const p = particles[i], va = rnd(TAU), vs = rnd(speed * 0.5, speed);
    p.side = 0;
    p.crossing = false;
    p.initialGroup = group;
    p.revealAt = revealAt;
    p.activate();
    p.pos.set(x, y);
    p.bounce();
    p.prevX = p.pos.x; p.prevY = p.pos.y;
    p.vel.set(Math.cos(va) * vs, Math.sin(va) * vs);
  };

  const addEdge = (a, b, extra = null) => {
    if (a.neighbors.has(b.id) || distSq(a.pos.x, a.pos.y, b.pos.x, b.pos.y) > BREAK_DIST_SQ * 0.92) return;
    const [weightTier, pathType, patternType, weak, combo] = showcase[idx++ % showcase.length];
    a.activate(); b.activate();
    a.neighbors.add(b.id); b.neighbors.add(a.id);
    a.maxDegree = Math.max(a.maxDegree, a.neighbors.size + 2);
    b.maxDegree = Math.max(b.maxDegree, b.neighbors.size + 2);
    links.push(createLink(a, b, {
      weightTier: extra?.weightTier || weightTier,
      pathType: extra?.pathType || pathType,
      patternType: extra?.patternType || patternType,
      weak: typeof extra?.weak === "boolean" ? extra.weak : !!weak,
      combo: typeof extra?.combo === "boolean" ? extra.combo : !!combo,
      flow: !!extra?.flow,
      growDelay: extra?.growDelay || 0,
      growDur: extra?.growDur || 0
    }));
  };

  if (formation === "web") {
    // Radial spider web on the beige side.
    const unit = Math.min(200, Math.max(70, usable * 0.42)), spin = rnd(TAU);
    const rings = [[0, 1, 0], [1, 5, unit * 0.36], [6, 8, unit * 0.7], [14, 10, unit]];
    for (const [start, count, r] of rings) {
      for (let k = 0; k < count; k++) {
        const a = spin + (TAU * k) / count + (r ? rnd(-0.1, 0.1) : 0);
        const rad = r ? r + rnd(-unit * 0.04, unit * 0.04) : rnd(0, 6);
        placeNode(start + k, cx + Math.cos(a) * rad, cy + Math.sin(a) * rad, 0.055);
      }
    }
    for (let k = 0; k < 5; k++) addEdge(particles[0], particles[1 + k], { pathType: "straight" });
    for (let r = 1; r < rings.length; r++) {
      const [s, n] = rings[r];
      for (let k = 0; k < n; k++) addEdge(particles[s + k], particles[s + ((k + 1) % n)]);
    }
    for (let k = 0; k < 8; k++) addEdge(particles[1 + ((k * 5 / 8) | 0)], particles[6 + k]);
    for (let k = 0; k < 10; k++) addEdge(particles[6 + ((k * 8 / 10) | 0)], particles[14 + k]);
  } else if (formation === "transit") {
    // Intersecting map lines with animated pulses.
    const spanX = Math.min(220, Math.max(70, usable * 0.45)), spanY = Math.min(210, Math.max(90, usable * 0.45));
    const lines = [
      Array.from({ length: 8 }, (_, k) => {
        const t = k / 7 - 0.5;
        return [cx + t * spanX * 1.8, cy + (k < 3 ? -0.22 : k < 5 ? 0 : 0.22) * spanY + rnd(-8, 8)];
      }),
      Array.from({ length: 8 }, (_, k) => {
        const t = k / 7 - 0.5;
        return [cx + t * spanX * 1.45, cy - t * spanY * 1.55 + rnd(-8, 8)];
      }),
      Array.from({ length: 8 }, (_, k) => {
        const t = k / 7 - 0.5;
        return [cx + Math.sin(t * 2.4) * spanX * 0.55, cy + t * spanY * 1.85 + rnd(-8, 8)];
      })
    ];
    for (let l = 0; l < 3; l++) {
      for (let k = 0; k < 8; k++) placeNode(l * 8 + k, lines[l][k][0], lines[l][k][1], 0.05);
      for (let k = 0; k < 7; k++) addEdge(particles[l * 8 + k], particles[l * 8 + k + 1], { pathType: "straight", flow: true });
    }
    addEdge(particles[3], particles[11], { pathType: "straight", flow: true });
    addEdge(particles[4], particles[19], { pathType: "straight", flow: true });
    addEdge(particles[12], particles[20], { pathType: "straight", flow: true });
  } else if (formation === "tree") {
    // Branching tree growing upward from root.
    const h = Math.min(320, Math.max(150, usable * 0.7)), step = Math.min(105, h * 0.27);
    const coords = Array(ACTIVE), treeEdges = [];
    coords[0] = [cx, cy + h * 0.48, 0];
    coords[1] = [cx + rnd(-8, 8), cy + h * 0.48 - step, 0];
    treeEdges.push([0, 1, 0]);
    let nextId = 2;
    const branch = (parent, ang, len, depth, count) => {
      for (let b = 0; b < count && nextId < ACTIVE; b++) {
        const id = nextId++;
        const spreadAng = ang + (count === 1 ? rnd(-0.2, 0.2) : (b / (count - 1) - 0.5) * 0.9 + rnd(-0.12, 0.12));
        const d = len * rnd(0.85, 1.1);
        coords[id] = [coords[parent][0] + Math.sin(spreadAng) * d, coords[parent][1] - Math.cos(spreadAng) * d, depth];
        treeEdges.push([parent, id, depth]);
      }
    };
    branch(1, 0, step * 0.9, 1, 3);
    for (let p = 2; p <= 4; p++) branch(p, (p - 3) * 0.48, step * 0.82, 2, 2);
    for (let p = 5; p <= 10; p++) branch(p, (p - 7.5) * 0.15, step * 0.74, 3, 2);
    for (let p = 11; nextId < ACTIVE && p < nextId; p++) branch(p, rnd(-0.6, 0.6), step * 0.62, 4, 1);
    for (let i = 0; i < ACTIVE; i++) {
      const [x, y, depth] = coords[i];
      placeNode(i, x, y, 0.045, 0, depth * 18);
    }
    for (const [a, b, depth] of treeEdges) {
      addEdge(particles[a], particles[b], {
        weightTier: depth <= 1 ? "thick" : depth === 2 ? "medium" : "thin",
        growDelay: depth * 18,
        growDur: 28
      });
    }
  } else if (formation === "spiral") {
    // Two-arm spiral constellation.
    const maxR = Math.min(200, Math.max(70, usable * 0.42)), spin = rnd(TAU);
    for (let arm = 0; arm < 2; arm++) {
      for (let k = 0; k < 12; k++) {
        const t = (k + 0.6) / 12, a = spin + arm * Math.PI + t * Math.PI * 2.1, r = t * maxR;
        placeNode(arm * 12 + k, cx + Math.cos(a) * r, cy + Math.sin(a) * r, 0.06);
      }
      for (let k = 0; k < 11; k++) {
        addEdge(particles[arm * 12 + k], particles[arm * 12 + k + 1], { flow: k % 2 === 0 });
      }
    }
    for (let k = 0; k < 5; k++) addEdge(particles[k], particles[12 + k]);
  } else {
    // Classic 3 central clusters on the beige side.
    const spread = Math.min(130, usable * 0.28);
    const centers = [[-0.08, -0.07], [0.01, 0.09], [0.08, -0.06]].map(([ox, oy]) => ({
      x: cx + width * ox + rnd(-width * 0.015, width * 0.015),
      y: cy + height * oy + rnd(-height * 0.025, height * 0.025)
    }));
    for (let i = 0; i < ACTIVE; i++) {
      const g = (i / GROUP_SIZE) | 0, k = i % GROUP_SIZE;
      const angle = (TAU * k) / GROUP_SIZE + rnd(-0.28, 0.28);
      const d = k === 0 ? rnd(8, 22) : rnd(spread * 0.35, spread);
      placeNode(i, centers[g].x + Math.cos(angle) * d, centers[g].y + Math.sin(angle) * d, 0.14, g);
    }
    for (let g = 0; g < GROUPS; g++) {
      const start = g * GROUP_SIZE, hub = particles[start];
      for (let k = 1; k < GROUP_SIZE; k++) {
        const n = particles[start + k];
        const next = particles[start + (k === GROUP_SIZE - 1 ? 1 : k + 1)];
        const opp = particles[start + (((k + 3) % (GROUP_SIZE - 1)) + 1)];
        addEdge(n, next);
        if (k % 2 === 1) addEdge(hub, n);
        if (k % 3 === 0) addEdge(n, opp);
      }
    }
    for (let g = 0; g < GROUPS - 1; g++) {
      let bestA, bestB, bestD = BREAK_DIST_SQ * 0.8;
      const sA = g * GROUP_SIZE, sB = (g + 1) * GROUP_SIZE;
      for (let i = sA; i < sA + GROUP_SIZE; i++) {
        for (let j = sB; j < sB + GROUP_SIZE; j++) {
          const d = distSq(particles[i].pos.x, particles[i].pos.y, particles[j].pos.x, particles[j].pos.y);
          if (d < bestD) { bestD = d; bestA = particles[i]; bestB = particles[j]; }
        }
      }
      if (bestA && bestB) addEdge(bestA, bestB);
    }
  }

  // Desaturated clumps on the black right side.
  let next = ACTIVE;
  const rxMin = width * 0.5 + Math.min(70, width * 0.08);
  const rxMax = Math.max(rxMin + 20, width - Math.min(70, width * 0.08));
  const ryMin = Math.min(80, height * 0.14), ryMax = Math.max(ryMin + 20, height - ryMin);
  for (let i = 0; i < CLUMPS && next < TOTAL; i++) {
    const cx2 = rnd(rxMin, rxMax), cy2 = rnd(ryMin, ryMax);
    const amt = rnd(5, CLUMP_SIZE + 1) | 0;
    for (let j = 0; j < amt && next < TOTAL; j++) {
      const p = particles[next++], a = rnd(TAU), d = rnd(18, 76);
      p.side = 1;
      p.pos.set(cx2 + Math.cos(a) * d, cy2 + Math.sin(a) * d);
      p.bounce();
      p.prevX = p.pos.x; p.prevY = p.pos.y;
    }
  }
}

function draw() {
  const ctx = drawingContext, midX = width * 0.5;
  let connectedCount = 0;
  for (let i = 0; i < particles.length; i++) if (particles[i].connected) connectedCount++;
  const extraConnected = Math.max(0, connectedCount - ACTIVE);
  const connectRatio = clamp(extraConnected / Math.max(1, TOTAL - ACTIVE), 1);
  connectGrowth += (connectRatio - connectGrowth) * 0.04;

  if (!allAligned && experienceStarted && connectedCount >= TOTAL) {
    allAligned = true;
    alignProgress = 0;
    assignAlignedGrid(true);
  }
  if (allAligned && alignProgress < 1) {
    alignProgress = Math.min(1, alignProgress + 0.009);
  }

  const targetFade = Math.pow(clamp(extraConnected / ((TOTAL - ACTIVE) * 0.58), 1), 0.85);
  rightBgFade += (targetFade - rightBgFade) * 0.045;

  const rr = (BG_BLACK_RGB[0] + (BG_BEIGE_RGB[0] - BG_BLACK_RGB[0]) * rightBgFade) | 0;
  const rg = (BG_BLACK_RGB[1] + (BG_BEIGE_RGB[1] - BG_BLACK_RGB[1]) * rightBgFade) | 0;
  const rb = (BG_BLACK_RGB[2] + (BG_BEIGE_RGB[2] - BG_BLACK_RGB[2]) * rightBgFade) | 0;

  ctx.fillStyle = BG_BEIGE;
  ctx.fillRect(0, 0, midX, height);
  ctx.fillStyle = `rgb(${rr},${rg},${rb})`;
  ctx.fillRect(midX, 0, width - midX, height);
  drawQuote();

  for (let i = 0; i < particles.length; i++) particles[i].move();
  if (experienceStarted) {
    shapeClock++;
    if (!allAligned) {
      grid.rebuild(particles, width, height);
      for (let i = 0; i < particles.length; i++) particles[i].wasConn = particles[i].connected;
      for (let i = 0; i < particles.length; i++) {
        if (particles[i].wasConn) particles[i].connect(grid);
      }
    }
  }
  updateAndDrawLinks(ctx);
  drawParticles(ctx);
}

function drawQuote() {
  if (frameCount && frameCount % QUOTE_TIME === 0) chooseQuote();
  push();
  textAlign(CENTER, CENTER);
  textFont(font);
  textSize(size);
  const gm = gridMargin(), lw = textWidth(quote), minX = lw / 2 + gm, maxX = width - minX;
  quoteX = minX >= maxX ? width / 2 : constrain(quoteX, minX, maxX);
  quoteY = constrain(quoteY, size + gm, height - size - gm);
  fill(colour);
  text(quote, quoteX, quoteY);
  pop();
}

function createBrokenSpans() {
  const spans = [];
  for (let cur = rnd(0.08); cur < 0.92; ) {
    const end = Math.min(1, cur + rnd(0.1, 0.28));
    if (end - cur > 0.06) spans.push([cur, end]);
    cur = end + rnd(0.08, 0.2);
  }
  return spans.length ? spans : [[0, 0.35], [0.6, 1]];
}

function createLinkStyle(baseRgb, opts = null) {
  const tier = opts?.weightTier, r = Math.random(), pr = Math.random();
  const weight = tier === "thin" ? rnd(0.8, 1.35)
    : tier === "medium" ? rnd(1.8, 2.7)
    : tier === "thick" ? rnd(3.6, 5.4)
    : r < 0.42 ? rnd(0.8, 1.35) : r < 0.74 ? rnd(1.8, 2.7) : rnd(3.6, 5.4);
  const pathType = "straight";
  const patternType = opts?.patternType || (pr < 0.34 ? "dotted" : pr < 0.66 ? "broken" : "solid");
  const isWeak = typeof opts?.weak === "boolean" ? opts.weak : Math.random() < 0.2;

  return {
    weight, dotRadius: Math.max(1.15, weight * 0.64), pathType, patternType, isWeak, rgb: baseRgb,
    cssColor: toRgba(baseRgb, isWeak ? rnd(0.46, 0.62) : rnd(0.78, 1.0)),
    freq: 2, amp: 0, phase: 0, phaseSpeed: 0, dotStep: rnd(8, 15),
    spans: patternType === "broken" ? createBrokenSpans() : null
  };
}

function createLink(a, b, preset = null) {
  const linkRgb = Math.random() < 0.5 ? a.rgb : b.rgb;
  const primary = createLinkStyle(linkRgb, preset);
  let secondary = null;
  if (preset ? preset.combo : Math.random() < 0.34) {
    secondary = createLinkStyle(randomRgb(), {
      weightTier: primary.weight > 3 ? "thin" : "medium",
      weak: !primary.isWeak
    });
    if (secondary.patternType === primary.patternType) {
      secondary.patternType = primary.patternType === "dotted" ? "broken" : "dotted";
      if (secondary.patternType === "broken" && !secondary.spans) secondary.spans = createBrokenSpans();
    }
  }
  return {
    a, b, primary, secondary, age: 0, evolveAt: rnd(360, 960) | 0,
    growDelay: preset?.growDelay || 0, growDur: preset?.growDur || 0,
    flow: !!preset?.flow || Math.random() < 0.16,
    flowOffset: Math.random(), flowSpeed: rnd(0.005, 0.011) * (Math.random() < 0.5 ? 1 : -1)
  };
}

function updateAndDrawLinks(ctx) {
  if (!links.length) return;
  ctx.lineCap = ctx.lineJoin = "round";
  let write = 0;
  for (let i = 0; i < links.length; i++) {
    const l = links[i], ax = l.a.pos.x, ay = l.a.pos.y, bx = l.b.pos.x, by = l.b.pos.y;
    const dx = bx - ax, dy = by - ay, dSq = dx * dx + dy * dy;
    const isLastLink = l.a.side === l.b.side && (l.a.neighbors.size <= 1 || l.b.neighbors.size <= 1);
    const keepLifeline = l.a.crossing || l.b.crossing || (isLastLink && dSq <= BREAK_DIST_SQ * 2.25);
    if (!allAligned && !keepLifeline && dSq > BREAK_DIST_SQ) {
      l.a.neighbors.delete(l.b.id);
      l.b.neighbors.delete(l.a.id);
      continue;
    }
    const dist = Math.sqrt(dSq);
    if (!allAligned && ++l.age % l.evolveAt === 0 && Math.random() < 0.38) {
      l.primary = createLinkStyle(l.primary.rgb, { weak: dist > BREAK_DIST * 0.78 && Math.random() < 0.5 });
    }
    const progress = l.growDur > 0 ? clamp((shapeClock - l.growDelay) / l.growDur, 1) : 1;
    if (progress > 0) {
      const flowT = l.flow ? (((frameCount * l.flowSpeed + l.flowOffset) % 1) + 1) % 1 : -1;
      drawLayer(ctx, l.primary, ax, ay, dx, dy, dist, progress, flowT);
      if (l.secondary) drawLayer(ctx, l.secondary, ax, ay, dx, dy, dist, progress, -1);
    }
    links[write++] = l;
  }
  links.length = write;
}

const squiggleOffset = (s, t, phase) => Math.sin(t * s.freq * Math.PI + phase) * s.amp * Math.sin(t * Math.PI);

function drawLayer(ctx, s, ax, ay, dx, dy, dist, progress = 1, flowT = -1) {
  if (dist < 1 || progress <= 0) return;
  const nx = -dy / dist, ny = dx / dist, phase = s.phase + frameCount * s.phaseSpeed;

  if (s.patternType === "dotted") {
    ctx.fillStyle = s.cssColor;
    const steps = Math.max(3, (dist / s.dotStep) | 0), r = s.dotRadius;
    ctx.beginPath();
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      if (t > progress) break;
      const off = s.pathType === "squiggly" ? squiggleOffset(s, t, phase) : 0;
      const px = ax + dx * t + nx * off, py = ay + dy * t + ny * off;
      ctx.moveTo(px + r, py); ctx.arc(px, py, r, 0, TAU);
    }
    ctx.fill();
  } else {
    ctx.strokeStyle = s.cssColor;
    ctx.lineWidth = s.weight;
    ctx.beginPath();
    const spans = s.patternType === "solid" ? [[0, 1]] : s.spans;
    for (let i = 0; i < spans.length; i++) {
      const t0 = spans[i][0], t1 = Math.min(spans[i][1], progress);
      if (t1 <= t0) continue;
      if (s.pathType === "straight") {
        ctx.moveTo(ax + dx * t0, ay + dy * t0);
        ctx.lineTo(ax + dx * t1, ay + dy * t1);
      } else {
        const steps = Math.max(4, Math.min(16, (dist * (t1 - t0) / 10) | 0));
        for (let j = 0; j <= steps; j++) {
          const t = t0 + ((t1 - t0) * j) / steps, off = squiggleOffset(s, t, phase);
          const px = ax + dx * t + nx * off, py = ay + dy * t + ny * off;
          j === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
        }
      }
    }
    ctx.stroke();
  }

  // Solid flat traveling pulse along active map/network lines.
  if (flowT >= 0 && flowT <= progress) {
    const off = s.pathType === "squiggly" ? squiggleOffset(s, flowT, phase) : 0;
    const fx = ax + dx * flowT + nx * off, fy = ay + dy * flowT + ny * off;
    const pr = Math.max(2.6, s.weight * 1.15);
    ctx.fillStyle = toRgba(s.rgb, 1);
    ctx.beginPath(); ctx.arc(fx, fy, pr, 0, TAU); ctx.fill();
  }
}

function drawRoundedSquare(ctx, cx, cy, r, rot) {
  const s = r * 0.92, cr = s * 0.42;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);
  ctx.beginPath();
  ctx.moveTo(-s + cr, -s);
  ctx.lineTo(s - cr, -s);
  ctx.quadraticCurveTo(s, -s, s, -s + cr);
  ctx.lineTo(s, s - cr);
  ctx.quadraticCurveTo(s, s, s - cr, s);
  ctx.lineTo(-s + cr, s);
  ctx.quadraticCurveTo(-s, s, -s, s - cr);
  ctx.lineTo(-s, -s + cr);
  ctx.quadraticCurveTo(-s, -s, -s + cr, -s);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawRoundedTriangle(ctx, cx, cy, r, rot) {
  const rad = r * 1.28, round = 0.28;
  const pts = [0, 1, 2].map(i => {
    const a = rot - Math.PI / 2 + (TAU * i) / 3;
    return [cx + Math.cos(a) * rad, cy + Math.sin(a) * rad];
  });
  ctx.beginPath();
  for (let i = 0; i < 3; i++) {
    const prev = pts[(i + 2) % 3], cur = pts[i], next = pts[(i + 1) % 3];
    const ax = cur[0] + (prev[0] - cur[0]) * round, ay = cur[1] + (prev[1] - cur[1]) * round;
    const bx = cur[0] + (next[0] - cur[0]) * round, by = cur[1] + (next[1] - cur[1]) * round;
    i === 0 ? ctx.moveTo(ax, ay) : ctx.lineTo(ax, ay);
    ctx.quadraticCurveTo(cur[0], cur[1], bx, by);
  }
  ctx.closePath();
  ctx.fill();
}

function drawParticles(ctx) {
  for (let c = 0; c < desatPaletteCss.length; c++) {
    ctx.fillStyle = desatPaletteCss[c];
    ctx.beginPath();
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      if (!p.connected || shapeClock < p.revealAt) {
        if (p.colorIdx === c) {
          const targetR = p.baseSize * 0.48;
          p.displayR = p.displayR < 0 ? targetR : p.displayR + (targetR - p.displayR) * 0.09;
          const r = p.displayR;
          ctx.moveTo(p.pos.x + r, p.pos.y); ctx.arc(p.pos.x, p.pos.y, r, 0, TAU);
        }
      }
    }
    ctx.fill();
  }

  const scale = particleScale();
  for (let i = 0; i < particles.length; i++) {
    const p = particles[i], deg = p.neighbors.size;
    if (!p.connected || shapeClock < p.revealAt) continue;
    const bloom = p.revealAt ? clamp((shapeClock - p.revealAt) / 20, 1) : 1;
    const targetR = (p.baseSize + Math.min(deg, 5) * 1.45) * 0.78 * scale * bloom;
    p.displayR = p.displayR < 0 ? targetR : p.displayR + (targetR - p.displayR) * 0.09;
    const r = p.displayR;
    ctx.fillStyle = p.coreCss;
    if (p.shape === "square") drawRoundedSquare(ctx, p.pos.x, p.pos.y, r, p.rot);
    else if (p.shape === "triangle") drawRoundedTriangle(ctx, p.pos.x, p.pos.y, r, p.rot);
    else { ctx.beginPath(); ctx.arc(p.pos.x, p.pos.y, r, 0, TAU); ctx.fill(); }
  }
}

// Particles

function mousePressed(event) {
  resumeAmbience();
  const t = event?.target;
  if (!experienceStarted || (t?.closest && t.closest("#landing, #info, #panel"))) return;
  playSfx(mouseSfx);

  if (allAligned) {
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      const dSq = distSq(p.pos.x, p.pos.y, mouseX, mouseY);
      if (dSq > CLICK_SQ) continue;
      const d = Math.sqrt(dSq) || 1;
      const f = (1 - d / CLICK) * FORCE * 1.4;
      p.vel.x += ((p.pos.x - mouseX) / d) * f;
      p.vel.y += ((p.pos.y - mouseY) / d) * f;
    }
    return;
  }

  const midX = width * 0.5;
  const clickedSide = mouseX < midX ? 0 : 1;

  if (clickedSide === 1) {
    // Normal radial push force on the dark side (never pulls particles backwards to the bright side).
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      if (p.side !== 1 || p.crossing) continue;
      const dSq = distSq(p.pos.x, p.pos.y, mouseX, mouseY);
      if (dSq > CLICK_SQ) continue;
      const d = Math.sqrt(dSq) || 1;
      const f = (1 - d / CLICK) * FORCE;
      p.vel.x += ((p.pos.x - mouseX) / d) * f;
      p.vel.y += ((p.pos.y - mouseY) / d) * f;
    }
    return;
  }

  const candidates = [];
  for (let i = 0; i < particles.length; i++) {
    const p = particles[i];
    if (p.side !== 0 || p.crossing) continue;
    candidates.push({ p, dSq: distSq(p.pos.x, p.pos.y, mouseX, mouseY) });
  }
  if (!candidates.length) return;
  candidates.sort((a, b) => a.dSq - b.dSq);
  const near = candidates.filter(c => c.dSq <= CLICK_SQ).slice(0, 4);
  const picked = near.length ? near : candidates.filter(c => c.dSq <= 57600).slice(0, 1);

  // Gentle radial ripple on nearby particles that stay on the bright side.
  const pickedSet = new Set(picked.map(c => c.p));
  for (let i = 0; i < candidates.length; i++) {
    const { p, dSq } = candidates[i];
    if (dSq > CLICK_SQ || pickedSet.has(p)) continue;
    const d = Math.sqrt(dSq) || 1;
    const f = (1 - d / CLICK) * FORCE;
    p.vel.x += ((p.pos.x - mouseX) / d) * f;
    p.vel.y += ((p.pos.y - mouseY) / d) * f;
  }
  if (!picked.length) return;

  // Aim toward isolated desaturated nodes on the dark side so sent particles reach them reliably.
  const targets = [];
  for (let i = 0; i < particles.length; i++) {
    const q = particles[i];
    if (q.side === 1 && !q.connected) {
      targets.push({ q, dSq: distSq(q.pos.x, q.pos.y, mouseX, mouseY) });
    }
  }
  targets.sort((a, b) => a.dSq - b.dSq);

  for (let i = 0; i < picked.length; i++) {
    const p = picked[i].p;
    const targetNode = targets.length ? targets[i % targets.length].q : null;
    const anchorX = targetNode ? targetNode.pos.x : width * 0.75;
    const anchorY = targetNode ? targetNode.pos.y : height * 0.5;
    p.crossing = true;
    p.side = 1;
    p.initialGroup = -1;
    p.revealAt = 0;
    p.homing = true;
    p.homeX = anchorX;
    p.homeY = anchorY;
    p.homeFrames = 0;
    const dx = anchorX - p.pos.x, dy = anchorY - p.pos.y;
    const dist = Math.hypot(dx, dy) || 1;
    const spd = rnd(2.8, 3.6);
    const fan = (i - (picked.length - 1) * 0.5) * 0.25;
    const vx = Math.max(1.4, (dx / dist) * spd);
    const vy = (dy / dist) * spd + fan + rnd(-0.15, 0.15);
    p.vel.set(vx, vy);
  }
}

class Particle {
  constructor(active, id = particles.length) {
    const midX = width * 0.5;
    this.side = active ? 0 : 1;
    this.crossing = false;
    const x = active
      ? rnd(PADDING, Math.max(PADDING + 4, midX - PADDING))
      : rnd(Math.min(width - PADDING - 4, midX + PADDING), Math.max(midX + PADDING, width - PADDING));
    const y = rnd(PADDING, Math.max(PADDING, height - PADDING));
    const va = rnd(TAU), vs = rnd(0.08, 0.35);
    this.pos = createVector(x, y);
    this.prevX = x; this.prevY = y;
    this.vel = createVector(Math.cos(va) * vs, Math.sin(va) * vs);
    this.id = id;
    this.isolated = !active;
    this.connected = false;
    this.initialGroup = active ? (this.id / GROUP_SIZE) | 0 : -1;
    this.maxDegree = Math.random() < 0.18 ? 6 : rnd(3, 6) | 0;
    this.baseSize = rnd(10, 14.5);
    this.displayR = -1;
    this.colorIdx = (Math.random() * ELEMENT_COLORS.length) | 0;
    this.rgb = ELEMENT_COLORS[this.colorIdx].slice();
    this.coreCss = toRgba(this.rgb, 1);
    this.shape = "circle";
    this.rot = rnd(TAU);
    this.revealAt = 0;
    this.homing = false;
    this.homeX = 0;
    this.homeY = 0;
    this.homeFrames = 0;
    this.nextConnectAt = 0;
    this.neighbors = new Set();
  }

  activate() {
    if (!this.connected) {
      this.shape = SHAPES[(Math.random() * SHAPES.length) | 0];
    }
    this.isolated = false;
    this.connected = true;
  }

  move() {
    this.prevX = this.pos.x; this.prevY = this.pos.y;
    if (allAligned) {
      const ease = alignProgress * alignProgress * (3 - 2 * alignProgress);
      const pull = 0.003 + ease * 0.015;
      const maxSpd = 2.0 + ease * 3.0;
      let vx = (this.vel.x + (this.targetX - this.pos.x) * pull) * 0.88;
      let vy = (this.vel.y + (this.targetY - this.pos.y) * pull) * 0.88;
      const mSq = vx * vx + vy * vy;
      if (mSq > maxSpd * maxSpd) {
        const inv = maxSpd / Math.sqrt(mSq);
        vx *= inv; vy *= inv;
      }
      this.vel.set(vx, vy);
      this.pos.x += vx;
      this.pos.y += vy;
      this.rot += (0 - this.rot) * (0.024 + ease * 0.04);
      return;
    }
    const curSq = this.vel.x * this.vel.x + this.vel.y * this.vel.y;
    const damp = this.crossing || this.homing ? 0.992 : curSq > 0.36 ? 0.986 : 0.995;
    let vx = this.vel.x * damp;
    let vy = this.vel.y * damp;

    if (this.homing) {
      this.homeFrames++;
      const dx = this.homeX - this.pos.x, dy = this.homeY - this.pos.y;
      const d = Math.hypot(dx, dy);
      if (d > 1) {
        vx += (dx / d) * 0.14;
        vy += (dy / d) * 0.14;
      }
      if ((this.pos.x >= width * 0.5 + 18 && d <= RANGE * 0.65) || this.homeFrames > 260) {
        this.homing = false;
      }
    } else if (this.crossing) {
      if (this.side === 0 && vx > -0.95) vx -= 0.06;
      else if (this.side === 1 && vx < 0.95) vx += 0.06;
    } else if (curSq <= 0.36 && Math.random() < 0.08) {
      const turn = (Math.random() - 0.5) * 0.36, c = Math.cos(turn), s = Math.sin(turn);
      [vx, vy] = [vx * c - vy * s, vx * s + vy * c];
    }

    const mSq = vx * vx + vy * vy;
    if (mSq > SPEED_SQ) {
      const inv = SPEED / Math.sqrt(mSq);
      vx *= inv; vy *= inv;
    } else if (mSq < 0.015) {
      const a = rnd(TAU);
      vx += Math.cos(a) * 0.04; vy += Math.sin(a) * 0.04;
    }
    this.vel.set(vx, vy);
    this.pos.x += vx; this.pos.y += vy;
    this.bounce();
  }

  // Particle outer size.
  wallRadius() {
    const deg = this.neighbors.size;
    return this.connected ? (this.baseSize + Math.min(deg, 5) * 1.45) * 0.92 * particleScale() : this.baseSize * 0.52;
  }

  // Keep particles inside their side and bounce back.
  bounce() {
    const r = this.wallRadius(), midX = width * 0.5;
    const maxY = Math.max(r, height - r);

    if (this.side === 0) {
      const rightWall = Math.max(r, midX - r);
      if (this.pos.x <= r) { this.pos.x = r; this.vel.x = Math.max(Math.abs(this.vel.x) * 0.9, 0.12); }
      else if (this.crossing) {
        if (this.pos.x < rightWall) this.crossing = false;
      } else if (this.pos.x >= rightWall) {
        this.pos.x = rightWall;
        this.vel.x = -Math.max(Math.abs(this.vel.x) * 0.9, 0.12);
      }
    } else {
      const leftWall = Math.min(width - r, midX + r), rightWall = Math.max(leftWall, width - r);
      if (this.pos.x >= rightWall) { this.pos.x = rightWall; this.vel.x = -Math.max(Math.abs(this.vel.x) * 0.9, 0.12); }
      else if (this.crossing) {
        if (this.pos.x > leftWall) this.crossing = false;
      } else if (this.pos.x <= leftWall) {
        this.pos.x = leftWall;
        this.vel.x = Math.max(Math.abs(this.vel.x) * 0.9, 0.12);
      }
    }

    if (this.pos.y <= r) { this.pos.y = r; this.vel.y = Math.max(Math.abs(this.vel.y) * 0.9, 0.12); }
    else if (this.pos.y >= maxY) { this.pos.y = maxY; this.vel.y = -Math.max(Math.abs(this.vel.y) * 0.9, 0.12); }
  }

  connect(spatialGrid) {
    if (this.wasConn) spatialGrid.query(this, tryConnectPair);
  }
}

function tryConnectPair(a, b) {
  const midX = width * 0.5;
  // Desaturated particles cannot connect with each other; at least one must already have a connection.
  if (!a.wasConn && !b.wasConn) return;

  const bothConnected = a.wasConn && b.wasConn;
  const capA = bothConnected ? a.maxDegree + 2 : Infinity;
  const capB = bothConnected ? b.maxDegree + 2 : Infinity;
  if (
    a === b || a.side !== b.side ||
    shapeClock < a.nextConnectAt || shapeClock < b.nextConnectAt ||
    (a.side === 0 ? a.pos.x >= midX || b.pos.x >= midX : a.pos.x < midX || b.pos.x < midX) ||
    a.neighbors.size >= capA || b.neighbors.size >= capB ||
    (a.initialGroup >= 0 && b.initialGroup >= 0 && a.initialGroup !== b.initialGroup) ||
    a.neighbors.has(b.id)
  ) return;

  const ax = a.pos.x, ay = a.pos.y, bx = b.pos.x, by = b.pos.y;
  const pax = a.prevX, pay = a.prevY, pbx = b.prevX, pby = b.prevY;
  if (
    distSq(ax, ay, bx, by) > RANGE_SQ && distSq(pax, pay, bx, by) > RANGE_SQ &&
    distSq(ax, ay, pbx, pby) > RANGE_SQ && distSq(pax, pay, pbx, pby) > RANGE_SQ
  ) return;

  const origin = a.wasConn ? a : b;
  const target = origin === a ? b : a;
  const targetWasConn = target.wasConn;
  a.activate(); b.activate();
  a.neighbors.add(b.id); b.neighbors.add(a.id);
  origin.nextConnectAt = shapeClock + 16;
  target.nextConnectAt = shapeClock + (targetWasConn ? 16 : 30);
  links.push(createLink(origin, target, { growDelay: shapeClock - 1, growDur: 34 }));
  playSfx(touchSfx, TOUCH_COOLDOWN);
}
